# Thailand 2026 rules

A website where people name problems in Thailand, pitch solutions, and score them together.

The people working on this are new to coding or not programmers, and use the project to learn. They design and
decide; the AI plans, explains, builds and checks. This file is the one rules file; `CLAUDE.md` only points here.

## Source of truth and repo hygiene
- **Source of truth:** live `app/`, `components/`, `lib/`, `drizzle/`, `git`, worktrees, and GitHub Issues/PRs. Verify state from them rather than prose docs.
- Put tasks, build plans, and checklists in GitHub Issues and PRs; put disposable worker briefs, logs, and scratch in `.worker/` (git-ignored).
- Do not commit new plans, audits, trackers, status logs, or handovers.
- Do reversible code, test, and doc work without human-blocker checklists, asking only for the choices and gates below.

## Known so far
- Runs on each person's computer (`npm run dev`) and on Cloudflare (see Preview). Hosting setup and reasons: `docs/cloudflare.md`.

## Talking
- Plain words, short. Explain any technical word in one line the first time it comes up in a session.
- No repeating the question, no announcing next steps, no closing recap.
- Always say what to do and why, the risks, what wasn't checked, and which decisions are ours.
- When you do something new (start the preview, commit, install a package), explain once what it does and why.
- Summaries: one bold verdict line, then a table with one row per item in the order to act on it, then what you need
  from us.

## Choices
- Anything visitors see (look, wording, features, who can post): ask.
- Architecture (framework, database, login, where data lives): give 2–3 options in a table with plain-words
  trade-offs (cost, effort, how easy to change later, how well it moves to Cloudflare), recommend one, and let us pick.
- Small technical details: decide, and say what you picked in one line.

## Skills (`.claude/skills/`)
| Skill | Use it for |
|---|---|
| `/kickoff` | **Start here in the first session.** Interviews you about the site and records decisions in a GitHub Issue. |
| `/lean` | Keeps notes, plans and code short. |
| `/find-the-cause` | Something is broken: find why before fixing. |
| `/brief-compliance-check` | Before calling a feature done: check it against the brief. |
| `/frontend-design` | Make pages look designed, not generic: type, colour, layout. |
| `/ux-copy` | Write buttons, empty-page messages and error text. |
| `/accessibility-review` | Check the site works for people with poor eyesight or who use only a keyboard. |
| `/grammar-check` | Proofread site text. |
| `/retro` | End of a big session: suggest small rule updates. |

## Preview
- **Local:** when there's something to see, start the dev server and give the full address (e.g.
  `http://localhost:3000`) on its own line, plus how to stop it.
- **Online:** every push to a branch other than `main` builds a preview at
  `https://<branch>-thailand-2600-preview.rathtakrit.workers.dev` in about 3 minutes. Merging into `main` updates the live
  site, `https://thailand2600.com`. The exact preview link is in the "Workers Builds: thailand-2600-preview" check on the PR
  (open its details); use that one if the branch name has capitals or symbols.
- The live site is open to everyone. Previews ask for an email code first (Cloudflare Access): only the two of us can open
  them, and the code lasts 24 hours.
  Test on a phone too.
- **Every PR starts with its test link**, as the first line of the description:
  `**Test link:** https://<branch>-thailand-2600-preview.rathtakrit.workers.dev`. Before calling a PR ready, check that
  the "Workers Builds: thailand-2600-preview" check passed and the page works at that link.
- Previews have their own database and upload store (`env.preview` in `wrangler.jsonc`), so test posts there never reach the
  live site. All previews share that one copy.
- A PR that adds a migration in `drizzle/` needs `npm run db:migrate` run twice: on the preview database so its preview works,
  then on the live one just before merging (`docs/cloudflare.md`). Say so at the top of the PR, and run it only with our OK.

## Never
- Commit secrets: keys, tokens, passwords or `.env` files. This repo is public: every file and commit can be read
  by anyone, forever.
- Put real people's personal details in code, test data or commits. Make people up.
- Choose a framework, database or host without asking (see Choices).
- Install tools or create accounts without asking first.
- Delete something git can't bring back without showing it and getting a clear yes.
- Turn on Next.js `cacheComponents` (PPR) or ship dev-only server engines (like PGlite) into the Cloudflare Worker bundle without checking `npm run cf:build` warnings and Worker size.

## Always
- Keep it small: the fewest files, packages and settings that do the job (`/lean`).
- Before saying something works, check it in the running preview.
- After changing Worker code, caches, or database pooling, test simultaneous page loads and an early-canceled request on the running preview instead of trusting one healthy browser tab.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
