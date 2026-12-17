# Placement Prep Platform: Build Plan

> Give this file to Antigravity at the start of every session. Follow it strictly. Build **one phase at a time**, and do not start the next phase until I confirm the current one works.

## 1. Project summary

A personal blog and resource website for campus placement preparation, supporting my Instagram/YouTube content.

- **Public visitors** can read round guides, company experiences, blog posts, and AI news.
- **Logged-in users** (Google sign-in) can also download resources.
- **Admin (me)** manages all content and sees user and download analytics.

Goals: real users, real content, and a full-stack project for my resume.

## 2. Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js (App Router) + TypeScript + Tailwind CSS |
| Backend | Node.js + Express + TypeScript (separate server) |
| Database | MySQL |
| ORM | Prisma |
| Auth | Google OAuth (ID token verified on backend) + JWT in httpOnly cookie |
| Validation | zod |
| Security middleware | helmet, cors (allowlist), express-rate-limit, cookie-parser |
| File storage | Local `uploads/` in dev; cloud object storage (e.g. Cloudinary or S3-compatible) in production |
| Deployment | Frontend on Vercel; backend + managed MySQL on a Node host |

Only **one** backend and **one** database. The admin panel lives inside the same Next.js app under `/admin`, and is protected by role.

## 2.1 Folder structure

```
placement-platform/
├── PLAN.md
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx                  # Home
│   │   │   ├── placement/[round]/page.tsx
│   │   │   ├── companies/page.tsx
│   │   │   ├── companies/[slug]/page.tsx
│   │   │   ├── resources/page.tsx
│   │   │   ├── futurescope/page.tsx
│   │   │   ├── blog/[slug]/page.tsx
│   │   │   ├── login/page.tsx
│   │   │   └── admin/                    # role-protected
│   │   ├── components/                   # layout, ui, sections
│   │   ├── lib/api.ts                    # fetch wrapper (credentials: include)
│   │   └── providers/AuthProvider.tsx
├── backend/
│   ├── prisma/schema.prisma
│   ├── src/
│   │   ├── server.ts
│   │   ├── config/env.ts                 # validated env vars
│   │   ├── middleware/                   # auth, requireAdmin, rateLimit, errorHandler
│   │   ├── routes/                       # one file per resource
│   │   ├── controllers/
│   │   ├── services/
│   │   └── validators/                   # zod schemas
│   └── uploads/                          # dev only
└── .gitignore                            # must include .env files
```

## 3. Database schema (Prisma)

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  USER
  ADMIN
}

enum PostType {
  BLOG
  AI_NEWS
}

enum CompanyType {
  PRODUCT
  SERVICE
  STARTUP
  OTHER
}

model User {
  id          Int        @id @default(autoincrement())
  googleId    String     @unique
  email       String     @unique
  name        String
  avatarUrl   String?
  role        Role       @default(USER)
  createdAt   DateTime   @default(now())
  lastLoginAt DateTime   @default(now())
  downloads   Download[]
}

model Round {
  id         Int        @id @default(autoincrement())
  slug       String     @unique        // oa, gd, technical, hr
  name       String
  summary    String     @db.Text
  content    String     @db.LongText   // markdown
  orderIndex Int        @default(0)
  published  Boolean    @default(true)
  resources  Resource[]
  updatedAt  DateTime   @updatedAt
}

model Company {
  id          Int                 @id @default(autoincrement())
  slug        String              @unique
  name        String
  logoUrl     String?
  type        CompanyType         @default(OTHER)
  summary     String              @db.Text
  published   Boolean             @default(true)
  experiences CompanyExperience[]
  createdAt   DateTime            @default(now())
}

model CompanyExperience {
  id         Int      @id @default(autoincrement())
  companyId  Int
  company    Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  title      String
  roundsInfo String   @db.LongText   // markdown: rounds and pattern
  questions  String?  @db.LongText   // markdown
  tips       String?  @db.Text
  difficulty Int      @default(3)    // 1-5
  year       Int?
  createdAt  DateTime @default(now())
  @@index([companyId])
}

model Resource {
  id            Int        @id @default(autoincrement())
  title         String
  description   String     @db.Text
  category      String                // DSA, Aptitude, Resume, HR ...
  fileUrl       String
  roundId       Int?
  round         Round?     @relation(fields: [roundId], references: [id], onDelete: SetNull)
  requiresLogin Boolean    @default(true)
  published     Boolean    @default(true)
  createdAt     DateTime   @default(now())
  downloads     Download[]
  @@index([roundId])
}

model Download {
  id         Int      @id @default(autoincrement())
  userId     Int
  resourceId Int
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  resource   Resource @relation(fields: [resourceId], references: [id], onDelete: Cascade)
  createdAt  DateTime @default(now())
  @@index([userId])
  @@index([resourceId])
}

model Post {
  id          Int      @id @default(autoincrement())
  slug        String   @unique
  type        PostType @default(BLOG)
  title       String
  excerpt     String?  @db.Text
  content     String   @db.LongText   // markdown
  coverUrl    String?
  sourceUrl   String?                 // for AI_NEWS: link to original
  published   Boolean  @default(false)
  publishedAt DateTime?
  createdAt   DateTime @default(now())
  @@index([type, published])
}
```

## 4. API design (all under `/api`)

**Conventions:** JSON in/out. Validate every body/query/param with zod. Errors use the shape `{ "error": "message" }` with proper status codes. Admin routes use the `requireAuth` then `requireAdmin` middleware, and the role is read from the verified JWT/DB, **never from the client**.

| Phase | Method + route | Access |
|---|---|---|
| 1 | `POST /auth/google` (verify ID token, upsert user, set cookie) | public, rate-limited |
| 1 | `GET /auth/me` | logged in |
| 1 | `POST /auth/logout` | logged in |
| 3 | `GET /rounds`, `GET /rounds/:slug` | public |
| 3 | `POST/PUT/DELETE /admin/rounds` | admin |
| 4 | `GET /companies?search=&type=`, `GET /companies/:slug` | public |
| 4 | `POST/PUT/DELETE /admin/companies`, `/admin/companies/:id/experiences` | admin |
| 5 | `GET /resources?category=&roundId=` | public (list), metadata only |
| 5 | `GET /resources/:id/download` (log download, return file) | logged in if `requiresLogin` |
| 5 | `POST/PUT/DELETE /admin/resources` (file upload via multer) | admin |
| 6 | `GET /admin/stats/overview` (total users, total downloads, new users 7/30 days) | admin |
| 6 | `GET /admin/stats/signups?range=` (signups per day) | admin |
| 6 | `GET /admin/stats/top-resources` | admin |
| 6 | `GET /admin/users` (paginated) | admin |
| 7 | `GET /posts?type=`, `GET /posts/:slug` | public |
| 7 | `POST/PUT/DELETE /admin/posts` | admin |

## 5. Build phases

Each phase includes **frontend and backend together**, and must run end to end before moving on.

### Phase 0: Foundation
- Create folder structure, TypeScript configs, linting.
- Backend: Express skeleton with helmet, cors allowlist, cookie-parser, json body limit, central error handler, `/api/health`.
- Validated env loader (fail fast if a variable is missing).
- Prisma schema from section 3, first migration, and a seed script (4 rounds: OA, GD, Technical, HR).
- Frontend: Tailwind setup, root layout, Navbar (Home, Placement Prep dropdown, Companies, Resources, Futurescope, Login), Footer, dark/light theme.
- **Done when:** both apps start, `/api/health` responds, DB is migrated and seeded, navbar renders.

### Phase 1: Auth
- Google sign-in button, which sends the ID token to `POST /auth/google`.
- Backend verifies the token with `google-auth-library`, upserts the user, and issues a JWT in an httpOnly, secure, sameSite cookie.
- `AuthProvider` on the frontend, navbar shows avatar and logout when logged in.
- Middleware: `requireAuth`, `requireAdmin`.
- Admin role is set **manually in the database**, never via any API.
- **Done when:** login, logout, and refresh persistence work, and a non-admin gets 403 on an admin route.

### Phase 2: Home page
- Hero with my photo, name, one-line hook, and a CTA button.
- About me, purpose of the site (what visitors can expect), YouTube and Instagram links.
- Latest posts strip and rounds quick links (from the API, with graceful empty states).
- **Done when:** the page is responsive and looks good on mobile first (most traffic will come from Instagram).

### Phase 3: Placement Prep (rounds)
- Dropdown in the navbar populated from `/rounds`.
- One reusable page template: what it is, what is tested, how to prepare, common mistakes, related resources.
- Markdown rendering for `content`.
- **Done when:** all four rounds show real content from the DB.

### Phase 4: Companies
- Card grid with search and a type filter.
- Company page with experience entries (rounds, questions, tips, difficulty).
- Admin CRUD for companies and experiences (basic forms are fine for now).
- **Done when:** I can add a company from the admin UI and see it on the public site.

### Phase 5: Resources
- Resource list with category filter.
- Download requires login when `requiresLogin` is true; every download is logged to `Download`.
- Admin upload with file type and size limits (e.g. PDF/ZIP/DOCX only, max 10 MB).
- **Done when:** a logged-out user is prompted to sign in, and a logged-in download creates a `Download` row.

### Phase 6: Admin panel
- `/admin` layout, visible only to the `ADMIN` role (checked both in UI and API).
- Dashboard: total users, signups per day chart, total downloads, top resources.
- Users table (name, email, joined, last login), paginated.
- Consolidate the content management screens from phases 3 to 5 in one place.
- **Done when:** the numbers match what is in the database.

### Phase 7: Futurescope (AI news)
- Page listing `AI_NEWS` posts as cards with source links.
- Admin form to add posts manually.
- Optional later: scheduled RSS ingestion, always linking back to the original source.

### Phase 8: Deployment and launch
- Production env vars, CORS allowlist set to the real frontend domain, secure cookies.
- Managed MySQL, run `prisma migrate deploy`.
- SEO basics: page titles, meta descriptions, Open Graph tags, sitemap.
- Add the site link to Instagram and YouTube bios.

## 6. Security checklist (verify at the end of every phase)

- [ ] Admin checks happen on the **backend**; hiding UI is not enough
- [ ] All inputs validated with zod; Prisma used (no raw string-built SQL)
- [ ] Rate limits on `/auth/*` and `/admin/*`
- [ ] JWT in httpOnly + secure + sameSite cookie; never in localStorage
- [ ] `.env` files are gitignored; no secrets in code or commits
- [ ] CORS only allows the known frontend origin
- [ ] File uploads restricted by type and size; filenames sanitized
- [ ] Markdown content is sanitized before rendering (prevent XSS)
- [ ] Error responses never leak stack traces in production

## 7. Rules for Antigravity

1. Read this file before starting any task.
2. Work on **one phase per session**, and list the files you plan to create or change before writing code.
3. Do not change the schema, stack, or folder structure without asking me first.
4. Never hardcode secrets; use environment variables and update `.env.example`.
5. Keep code typed (no `any` unless justified), and keep controllers thin and logic in services.
6. After each phase, give me exact commands to run and a short manual test checklist.
7. Do not add features that are not in this plan.

## 8. Environment variables

**backend/.env.example**
```
PORT=5000
NODE_ENV=development
DATABASE_URL=mysql://USER:PASSWORD@localhost:3306/placement_platform
JWT_SECRET=change-me
JWT_EXPIRES_IN=7d
GOOGLE_CLIENT_ID=
FRONTEND_URL=http://localhost:3000
```

**frontend/.env.example**
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
```
