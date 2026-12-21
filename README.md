# AutoLoad

**Progressive Overload for Hevy.** AutoLoad is an independent Hevy companion built on the Hevy API. Set your Training 1RM and target intensity ramp; AutoLoad pre-calculates every set, rep, and bar weight and advances your rolling Hevy routine after each session.

Built for the Hevy Labs **Utility** category. AutoLoad is not affiliated with Hevy.

## What it does

- Uses **Phased Undulating Periodization**: `% of 1RM = Rep Max %(reps) × Relative Intensity`, then `Target Weight = % of 1RM × Training 1RM`.
- Applies a Rep Max chart (`1: 100%` … `10: 75%`) and rounds to a configurable increment (default round-up to 5 lb or 2.5 kg).
- Wires **Prilepin's Chart** into the generator and shows in-zone / optimal / under / over volume.
- Ships a **13-Week Phased Strength Peak** (RI 82% → 97%, deloads on weeks 4, 8, 12, Week 13 1RM test) and a **Custom Phased Block** for 4–8 week strength maintenance (default RI 80% → 92%, optional deload and 1RM test).
- Connects with Hevy OAuth, prefills Training 1RMs from recent working sets, and matches a curated set of compound 1RM lifts across every Hevy exercise-template page.
- Lets you keep one combined rolling routine or split lifts across workout days. Accessories stay optional and off by default.
- Advances those routines from `workout.created` webhooks, with a manual **Advance / Sync Next Week** fallback. Accessories already on the Hevy routine are preserved.
- Includes **Interactive Demo** so the full flow works before OAuth credentials exist.

## Local development

```bash
npm install
cp .env.example .env.local
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and tap **Try Interactive Demo**.

## Hevy app registration

1. Open **Developer setup** in the app. Copy the live OAuth Redirect URI (`/api/auth/hevy/callback`) and Webhook URL (`/api/webhooks/hevy`).
2. Create an OAuth app at [developers.hevy.com](https://developers.hevy.com).
3. Set `HEVY_CLIENT_ID` and `HEVY_CLIENT_SECRET`.
4. Request scopes: `read-workout`, `read-routine`, `modify-routine`, `read-exercise`, `read-body-measurement`, `read-profile`.

Tokens are stored encrypted in SQLite. Refresh tokens are single-use. The app never aggregates data across users and never deletes Hevy routines or folders.

## Railway

1. Create a Railway service from this repo.
2. Mount a persistent volume at `/data`.
3. Set `DATABASE_PATH=/data/autoload.db`.
4. Set `NEXT_PUBLIC_APP_URL` to the public Railway URL.
5. Add Hevy OAuth credentials after the first deploy.
6. Healthcheck path: `/api/health`.

The production server binds to `0.0.0.0` and respects `PORT`.

## Scripts

- `npm test` — engine and webhook unit tests, including 13-week peak target weights
- `npm run build` — production build
- `npm start` — serve the production build on `0.0.0.0:$PORT`
