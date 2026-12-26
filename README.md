# Yash Sharma — Portfolio

A portfolio drawn with a red and blue pencil: paper, graphite and one hand-drawn portrait. Built with React 18, Vite, TypeScript, Tailwind CSS v4, Framer Motion and Lenis.

## Features

- Automatic intro: the YΛSH wordmark is written letter by letter, the tagline acts itself out (a system of logic builds itself, fails, and is eaten by pixel bugs together with the wordmark), then a double-ended pencil drafts the page exactly where the hero shows it: graphite for the portrait and the name, then the red end for the disc behind the figure. One bug gets away and walks down the Journey timeline and ends up in the footer. Plays once per session and is skipped for reduced motion and links to a section
- Coloured sections are shaded in with pencil strokes while scrolling (`src/components/ui/ShadeEdge.tsx`), and choosing a project hatches in the skills it used
- Bug hunt: five bugs roam the page and can be fixed with a click; every miss makes them faster (`src/lib/bugHunt.ts`, `src/lib/roam.ts`, `src/components/ui/Bug.tsx`). They stand still for reduced motion. The first bug to come into view says "Catch me if you can!"
- Sound: background music and pencil, stamp and bug sounds, with a button in the menu bar (`src/lib/sound.ts`)
- Hero, editorial About, and a tech arsenal that shows where each tool was used
- 3D project orbit: arrows, arrow keys or swipe, with a details dialog and GitHub links
- Books, a scroll-drawn timeline, and a live GitHub feed
- Passing thoughts: short lines that appear one at a time in empty parts of the page. Edit them in `src/components/thoughts/thoughts.ts`; pace and look are the `T` constant in `RandomThoughts.tsx`
- Contact form (Formspree if configured, otherwise a prefilled email draft)
- PIXEL, the AI chat (Groq, `openai/gpt-oss-120b`): streamed, resume-grounded answers, with an offline fallback. Beside it, a 3D map of projects and tools (`src/components/chat/KnowledgeMap.tsx`, links from `usedIn` in `data.ts`) lights up what is being asked and can be pressed to ask
- Easter egg: Konami code (↑↑↓↓←→←→BA) or type `/matrix`
- Light and dark theme (remembered)
- Accessibility: landmarks, skip link, focus styles, focus-trapped dialogs, `prefers-reduced-motion` support
- SEO: meta and Open Graph tags, JSON-LD `Person` schema, sitemap, robots.txt

## Project structure

```text
public/
  Yash_resume.pdf                       downloaded by "Download resume"
  books/                                book cover
  images/                               portrait (two sizes), project screenshots
  audio/                                background music, the sound of a caught bug
  icon.svg  icon-*.png  og-image.png  robots.txt  sitemap.xml
scripts/portrait-assets.cjs             makes the portrait cutout and the pencil strokes
src/
  data.ts                 ← ALL content: profile, links, projects, skills, books…
  index.css               design tokens (colours, type), shared styles
  App.tsx                 page composition
  assets/portrait-strokes.json          strokes the intro pencil follows
  lib/                    scroll (Lenis), github (feed), chatEngine, chatPrompt
  hooks/                  useLenis, useActiveSection, useTheme, useEasterEgg, useDialog
  components/
    intro/  brand/  layout/  ui/  effects/
    sections/             Hero, About, Arsenal, Projects (+ ProjectArt, ProjectModal), Books,
                          Journey, GithubActivity, Contact (+ ContactForm)
    thoughts/             RandomThoughts and its list of lines
    chat/                 ChatWidget, useChat, KnowledgeMap + map (3D map of the work), Threads (WebGL lines)
```

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## Environment variables

Copy `.env.example` to `.env.local` (gitignored) for local development, and set the same variables in your host for production:

| Variable | Purpose |
| --- | --- |
| `GROQ_API_KEY` | Powers PIXEL, the AI chat (server-side only; never sent to the browser). Get one at https://console.groq.com/keys. Without it, the chat answers from `data.ts` in offline mode. |
| `GROQ_MODEL` | Optional. Defaults to `openai/gpt-oss-120b`. |
| `VITE_FORMSPREE_ENDPOINT` | Optional. Formspree form URL (e.g. `https://formspree.io/f/abcdwxyz`). Without it, the form opens a prefilled email draft. |
| `VITE_CHAT_ENDPOINT` | Optional. Overrides the chat endpoint (defaults to `/api/chat`). |

### How the AI chat works

`src/components/chat/useChat.ts` → `src/lib/chatEngine.ts` → `POST /api/chat` → `server/chat.ts` → Groq, streamed back token by token.

- The system prompt is generated from `data.ts` (`src/lib/chatPrompt.ts`), so the AI only knows what the site says. Update `data.ts` and the chat stays in sync.
- `server/chat.ts` caps message length, history and reply tokens, and rate-limits each IP (20 requests / 10 min, best effort).
- If the endpoint is missing, unconfigured, rate-limited or down, the widget falls back to offline keyword answers; the header shows which mode is active.
- The same handler runs in `npm run dev` (Vite middleware), on Vercel (`api/chat.ts`) and on Netlify (`netlify/functions/chat.ts`). `npm run preview` has no API, so the chat runs offline there.

### Live GitHub feed

The GitHub section calls the public GitHub API from the visitor's browser: the latest commits across the 3 most recently pushed repos, plus the recently updated repos. No token is needed. Results are cached for 10 minutes per tab to stay under GitHub's 60-requests-per-hour limit for anonymous visitors. Edit `src/lib/github.ts` to change what's shown.

## Deploy

### GitHub Pages (current setup)
Live at **https://yash-portfolio-nine-liart.vercel.app/** (Vercel deploys every push to `main`). `.github/workflows/deploy.yml` also builds a GitHub Pages copy, where the chat runs offline.

1. One-time: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main` and watch the **Actions** tab; the site updates when the "Deploy Portfolio" run finishes.

The workflow builds with `BASE_PATH=/Yash-Portfolio/` (the site lives under the repo name) and `VITE_CHAT_OFFLINE=true`. GitHub Pages only serves static files, so the AI chat can't run there and answers in offline mode. Never put `GROQ_API_KEY` in a `VITE_` variable or GitHub Pages build: it would be published in the browser bundle. For the live AI chat, deploy to Vercel or Netlify instead (below). Files in `public/` must be referenced through `asset()` from `data.ts` so they resolve under the base path.

### Vercel
1. Push the repo to GitHub, then **Add New → Project** in Vercel and import it.
2. Framework preset: **Vite** (build `npm run build`, output `dist`). Vercel picks up `api/chat.ts` automatically.
3. Under **Settings → Environment Variables**, add `GROQ_API_KEY` (and any optional variables), then **Deploy**.

### Netlify
1. **Add new site → Import an existing project** and pick the repo.
2. Build command `npm run build`, publish directory `dist`. Netlify picks up `netlify/functions/chat.ts` automatically.
3. Add `GROQ_API_KEY` (and any optional variables) under **Site configuration → Environment variables**, then deploy.

**After the first deploy**, replace `https://yash-sharma-portfolio.vercel.app` with your real domain in `index.html` (canonical, `og:*`, JSON-LD), `public/sitemap.xml` and `public/robots.txt`.

## Customization

| What | Where |
| --- | --- |
| Text, links, projects, skills, books, education | `src/data.ts` |
| Project repo links and screenshots | `projects[].repo` / `projects[].shots` in `data.ts` |
| Amazon link / book covers | `books[]` in `data.ts`; covers live in `public/books/` |
| Resume | replace `public/Yash_resume.pdf` (keep the name, or change `profile.resume`) |
| Background music | replace `public/audio/background.mp3` with a track you may use publicly (`profile.musicStart` is the second it starts from), or set `profile.music` in `data.ts` to `null` for none. Music, pencil and stamp sounds are off until a visitor turns them on, and the choice is remembered. The bug sounds (set in `profile.bugSounds`; the laugh is generated, the catch is `kill.mp3`) always play on a miss or a catch. Volumes are in `src/lib/sound.ts` |
| Colours (light, dark, stage) | CSS variables at the top of `src/index.css` |
| Fonts | Google Fonts link in `index.html` + `--font-*` in `src/index.css` |
| Intro timing | the `T` constant at the top of `src/components/intro/Intro.tsx`, and `SCENE` in `scene.ts` for the film behind the tagline |
| Intro drawings and bugs | `src/components/intro/blueprint.ts` and `creatures.ts` |
| Your portrait | `npm i --no-save sharp`, then run `scripts/portrait-assets.cjs` (usage at the top of the file). It rebuilds both image sizes and the pencil strokes |
| Social preview image | `public/og-image.png` (1200×630, includes the photo) |
