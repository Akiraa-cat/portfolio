# Portfolio Concept

Nuxt 4 portfolio with a server-side Spotify API route.

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

Add the three Spotify values to `.env`. Never place them in client-side files.

## Neon database and admin CMS

Set the following values in `.env`:

```env
DATABASE_URL=postgresql://...
ADMIN_PASSWORD=...
ADMIN_SESSION_SECRET=...
```

Create the admin password interactively without adding it to shell history:

```bash
npm run admin:password
```

Create the database tables:

```bash
npm run db:migrate
```

Open `/admin` to manage projects, films, certificates, and gallery items.
The schema is stored in `database/schema.sql`.

Gallery categories are stored as a separate relation. Create categories from the
**Gallery Categories** tab before adding gallery items; each item references a
category by UUID.

Uploaded images are written to `public/images` using these folders:

- `project`
- `certificate`
- `film`
- `gallery/work`
- `gallery/organization`
- `gallery/life`

Film uploads automatically use `L-` or `P-` prefixes. Vercel's filesystem is
ephemeral, so use repository-managed files for production images; database paths
can still point to those files in `public/images`.

## Production image storage

For persistent uploads on Vercel, create an ImgBB API key and configure it
server-side:

```env
IMGBB_API_KEY=...
```

When `IMGBB_API_KEY` is set, the admin upload endpoint sends files to ImgBB and
stores the returned image URL in Neon. Local development without the key falls
back to `public/images`; production requires the key. Keep it private and do
not expose it through a `NUXT_PUBLIC_` variable. ImgBB has upload and service
constraints, so it should not be treated as unlimited storage. External HTTPS
image URLs can also be pasted directly without uploading.

## Vercel

Import the repository in Vercel and configure these environment variables:

- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `SPOTIFY_REFRESH_TOKEN`
- `IMGBB_API_KEY`

The project uses the Vercel Nitro preset and serves `/api/spotify` as a serverless route.

## Asset folders

Place the portfolio images in these paths:

- `public/images/school/high-school.jpg`
- `public/images/school/university.jpg`
- `public/images/school/self-learning.jpg`
- `public/images/project/neon-city-{1,2,3}.jpg`
- `public/images/project/mystic-coffee-{1,2,3}.jpg`
- `public/images/project/portal-portfolio-{1,2,3}.jpg`
- `public/images/certificate/{web-development,ui-ux,creative-coding,three-js,brand-design,motion-design}.jpg`
- `public/images/gallery/work/{team,workspace,night-code}.jpg`
- `public/images/gallery/organization/{mountain,road,lake}.jpg`
- `public/images/gallery/life/{weekend-ride,street-photo,portrait-day}.jpg`

The existing `public/docs/cv.pdf` is a placeholder; replace it with the real CV.
