import { PostType } from '@prisma/client';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import cron from 'node-cron';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { AppError, errorHandler, notFoundHandler } from './middleware/errorHandler';
import apiRoutes from './routes';
import { isIngestionInProgress, runNewsIngestion } from './services/newsIngest';

const app = express();
app.set('trust proxy', 1); 
const allowedOrigins = env.FRONTEND_URL.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError('Not allowed by CORS', 403));
    },
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

function buildCronExpression(intervalHours: number): string {
  if (intervalHours >= 24) {
    return '0 0 * * *';
  }
  return `0 */${intervalHours} * * *`;
}

function startNewsCronIfEnabled(): void {
  if (!env.ENABLE_CRON) {
    return;
  }

  const expression = buildCronExpression(env.INGEST_INTERVAL_HOURS);
  console.log(
    `News ingestion cron enabled (${expression}, every ${env.INGEST_INTERVAL_HOURS}h)`
  );

  cron.schedule(expression, () => {
    if (isIngestionInProgress()) {
      return;
    }
    void runNewsIngestion()
      .then((summary) => {
        console.log('Scheduled news ingestion completed:', summary);
      })
      .catch((error) => {
        console.error('Scheduled news ingestion failed:', error);
      });
  });

  setTimeout(() => {
    void (async () => {
      try {
        const count = await prisma.post.count({
          where: { type: PostType.AI_NEWS },
        });
        if (count === 0 && !isIngestionInProgress()) {
          const summary = await runNewsIngestion();
          console.log('Initial news ingestion completed:', summary);
        }
      } catch (error) {
        console.error('Initial news ingestion failed:', error);
      }
    })();
  }, 3000);
}

app.listen(env.PORT, () => {
  console.log(`Backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  startNewsCronIfEnabled();
});
