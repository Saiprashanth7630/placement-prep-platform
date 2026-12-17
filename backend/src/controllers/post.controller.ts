import type { NextFunction, Request, Response } from 'express';
import { getPublishedPosts } from '../services/post.service';
import { listPostsQuerySchema } from '../validators/post.validator';

export async function listPosts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listPostsQuerySchema.parse(req.query);
    const posts = await getPublishedPosts(query);
    res.status(200).json({ posts });
  } catch (error) {
    next(error);
  }
}
