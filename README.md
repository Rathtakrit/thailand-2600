<h1 align="center">
  <img src="public/thailand-2600.svg" width="360" alt="Thailand 2600">
</h1>

<p align="center">
  <strong>What would you change about Thailand by B.E. 2600 (2057)?</strong><br>
  Name a problem, propose a solution, and see how other people would improve it.
</p>

<p align="center">
  <a href="#run-locally">Run locally</a> ·
  <a href="#optional-setup">Optional setup</a> ·
  <a href="#project-guide">Project guide</a> ·
  <a href="#checks-and-previews">Checks and previews</a>
</p>

## Explore the site

- **Find a problem.** Browse all 77 provinces on the map or filter problems by topic.
- **Pitch a solution.** Add a picture, drawing, or 3D model. Browse illustrated pitches in the Solutions gallery.
- **Review an idea.** Leave a comment, like a pitch, or score it across six criteria. When an AI review is available, it counts as three votes and each person’s review counts as one.

The interface is available in Thai and English. You can switch languages in the header.

## Run locally

Use Node.js 24 and npm. From the project folder, install the project dependencies on the first run, then start the site.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Press **Ctrl+C** in the terminal to stop the site. On later visits, just run `npm run dev`.

With the default local settings, the app creates a database with example problems and solutions in `.data/pglite/`. Uploads go to `.data/uploads/`. You can explore the examples without setting up external services.

## Optional setup

Copy `.env.example` to `.env.local` if you need local settings. Keep credentials out of Git and restart the site after making changes.

### Sign-in

For development, choose **Local test account** and enter a made-up name. Set `AUTH_SECRET` to a private random value for sign-in sessions. The local account option is disabled in production.

| Provider | Create | Local callback URL |
| --- | --- | --- |
| [LINE](https://developers.line.biz/) | LINE Login channel | `http://localhost:3000/api/auth/callback/line` |
| [Google](https://console.cloud.google.com/) | OAuth client | `http://localhost:3000/api/auth/callback/google` |

For a hosted site, replace `http://localhost:3000` with the site address. A callback is where the provider sends visitors after sign-in.

### AI reviews and translation

Set `AI_API_KEY` to your DeepSeek API key to enable automatic reviews of new pitches and on-demand translation. Without it, translation links stay hidden and new pitches receive no AI score.

The judge and translator default to `AI_BASE_URL=https://api.deepseek.com` and `AI_MODEL=deepseek-flash`. Override these only for a trusted OpenAI-compatible service that supports JSON output.

| Setting | Default per person in 24 hours |
| --- | --- |
| `JUDGE_DAILY_LIMIT` | 5 reviews |
| `TRANSLATE_DAILY_LIMIT` | 30 translations |

### Database changes

The local database applies updates automatically. To use a separate PostgreSQL database, set `DATABASE_URL`. After editing the [schema](lib/db/schema.ts), run `npm run db:generate` and review the new SQL in [drizzle/](drizzle/).

> [!IMPORTANT]
> Online previews and the live site share a database and uploads. Get the owners’ approval before running `npm run db:migrate` against the shared database. The command applies pending changes to the database selected by `DATABASE_URL` in your shell.

## Project guide

| To change | Start here |
| --- | --- |
| Pages and forms | [Routes](app/) · [Form actions](app/actions.ts) · [Components](components/) |
| Thai and English text | [Interface text](lib/content.ts) · [About page](lib/about.ts) |
| Branding | [Header and README banner](public/thailand-2600.svg) · [Full logo](public/logo.svg) · [Tab icon](public/tab-icon.svg) · [16, 32 and 48 px icons](app/favicon.ico) |
| Province map | [Province data](lib/provinces.ts) · [3D map](components/Map3D.tsx) |
| Sign-in and reports | [Sign-in](auth.ts) · [Moderator access](lib/moderation.ts) · [Reports](app/moderate/) |
| Reviews | [AI instructions](lib/ai.ts) · [Limits](lib/judge.ts) · [Scoring](lib/scoring.ts) |
| Data and uploads | [Database](lib/db/) · [Queries](lib/queries.ts) · [Files](lib/files.ts) · [Storage](lib/storage.ts) |

## Checks and previews

Run `npm run check` before submitting a change. It checks code style and types, runs the tests, and builds the site.

Cloudflare builds a preview for each branch pushed to GitHub. Open **Workers Builds** on the pull request to find its test link. Access requires an approved email address. Merging into `main` updates the [live site](https://thailand2600.rathtakrit.com).

See [AGENTS.md](AGENTS.md) for the team’s working agreements and [GitHub Issues](https://github.com/Rathtakrit/thailand-2600/issues) for current work.
