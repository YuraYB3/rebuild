# RE:BUILD

A personal environment for rebuilding knowledge, skills, curiosity and confidence. It holds a library of 71 written lessons (Flutter, English, psychology and general knowledge), spaced repetition, notes, a planner that adapts to your energy, and honest statistics. It works offline, installs as an app, and syncs privately between devices.

**Stack:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui-style components on Radix, Supabase, Dexie (IndexedDB), Recharts, FSRS. No paid APIs.

## How it works

The device keeps a full copy of your data in IndexedDB, and the interface reads and writes only there. That is why everything is instant and works offline. After you sign in, a sync engine keeps the copy in step with Supabase.

```
content/            Lessons in Markdown. Add a file here to add a lesson.
content/uk/         Ukrainian versions of lessons, and the names of categories
scripts/            Builds the lesson catalogue and icons, checks the environment
src/app/            Routes. All pages are static and hold no personal data
src/features/       One folder per area: dashboard, lesson, planner, review, notes…
src/lib/db/         Local database, starting data and the only functions that write
src/lib/sync/       Pull, push and conflict rules
src/lib/            Planner, statistics, spaced repetition, backup
supabase/migrations Database tables, sync rules and Row Level Security
public/sw.js        Service worker for offline use
tests/              Unit tests and browser tests
```

When the same item was changed on two devices, the newer edit wins. A note that was edited in both places is kept twice, and a completed lesson never becomes incomplete.

## 1. Local setup

You need Node.js 22 or newer.

```bash
git clone https://github.com/YuraYB3/rebuild.git
cd rebuild
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase values the app runs fully on the device, without sign-in. The service worker runs only in a production build (`npm run build && npm start`).

| Command | What it does |
| --- | --- |
| `npm run typecheck`, `npm run lint` | Static checks |
| `npm test` | Unit tests: planner, statistics, repetition, backup, sync conflicts |
| `npm run test:e2e` | Browser tests against a running production build. The options are at the top of `tests/e2e/flows.mjs` |
| `npm run check:env` | Checks the environment. It also runs before every build |

## 2. Environment variables

```bash
cp .env.example .env.local
```

| Name | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase, Project Settings, Data API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase, Project Settings, API Keys, the **publishable** key |

Both are made to be public. Row Level Security protects the data. The app needs no secret key, and the build stops if it finds one in these variables. `.env` files are ignored by Git.

## 3. Supabase setup

1. Create a project at https://supabase.com/dashboard.
2. Create the tables (next section).
3. Open **Authentication, URL Configuration**. Set **Site URL** to your Vercel address, and add these **Redirect URLs**:
   - `https://YOUR-APP.vercel.app/**`
   - `http://localhost:3000/**`
4. Open your app, choose **Settings, Sign in or create an account**, and confirm the email.
5. When your own account exists, open **Authentication, Sign In / Providers** and turn off **Allow new users to sign up**. The app is then only yours.

Free Supabase projects pause after a period without activity. Your data stays on your devices, and sync continues after you restore the project in the dashboard.

## 4. Database initialization

Either open **SQL Editor** in Supabase, paste `supabase/migrations/20261229000000_initial_schema.sql`, and run it once. Or use the CLI:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

This makes 11 tables. Each one lets a signed-in person reach only their own rows, and gives signed-out visitors no access. The lessons, words and suggestions come with the app, so there is nothing to seed in the database.

## 5. GitHub repository

For a copy of your own, create an empty repository at https://github.com/new, then:

```bash
git remote set-url origin https://github.com/YOU/rebuild.git
git push -u origin main
```

The repository holds code and lessons only. Your notes and progress are never in it.

## 6. Deploy to Vercel

1. Open https://vercel.com/new and sign in with GitHub.
2. Import the `rebuild` repository. Vercel recognises Next.js, so keep the build settings.
3. Under **Environment Variables**, add the two values from section 2.
4. Press **Deploy**.
5. Put the address you get into Supabase, as in section 3, step 3.

`NEXT_PUBLIC_` values are built into the app. After you change one, deploy again.

## 7. Automatic deployments

Every push to `main` goes to production. Every other branch gets its own preview address. To go back to an earlier version, open **Deployments** in Vercel, choose it, and press **Promote to Production** or **Instant Rollback**.

Installed apps pick up a new version on the next start and offer to reload.

## 8. Install on a phone or computer

- **iPhone or iPad:** open the address in Safari, tap **Share**, then **Add to Home Screen**.
- **Android:** open it in Chrome, tap the menu, then **Add to Home screen** or **Install app**.
- **Computer:** in Chrome or Edge, press the install icon in the address bar.

Sign in once inside the installed app. On iPhone, it keeps its data separately from Safari.

The main pages and every lesson you open work offline. **Settings, Offline** downloads all lessons. What you write offline stays on the device, and the badge in the sidebar shows how many changes are waiting to sync.

## 9. Backup and restore

- **Settings, Backup, Export everything** saves a JSON file with all your data. Voice recordings are not in it. They stay on the device that made them.
- **Import a backup** offers two ways. **Merge** adds what is missing and keeps the newer version of each item. **Replace** makes everything match the file, on all signed-in devices.
- The app also keeps a restore point for each of the last seven days of use. It makes one more before each restore, so a restore can be undone.

## Adding a lesson

Copy a file in `content/<area>/`, change the fields at the top, and write. `npm run content` checks every file and says what is missing.

RE:BUILD is a learning tool. The psychology lessons don't replace professional help.

## Languages

The interface is in English and Ukrainian. It follows the browser at first, and Settings has a switch. In code, write `tr("English text")` and add the Ukrainian text to `src/lib/i18n/uk.ts`. `npm test` fails when one is missing.

A lesson becomes bilingual with a file of the same name in `content/uk/<area>/`. It needs `title`, `summary` and the quiz in the same order, without the answer numbers. Flutter and English lessons stay in English on purpose.

## Tests, games and interview questions

| File | What it feeds |
| --- | --- |
| `src/data/flutter-tests.ts` | The Flutter test, together with the lesson quizzes |
| `src/data/interview.ts` | Random interview questions with answers |
| `src/data/grammar-tests.ts` | The grammar test and the word order game |

The other English games use your vocabulary. Which questions come up more often is remembered on each device and is not synced.
