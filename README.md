# Paycheck Split

A mobile-first budgeting web app that splits every paycheck into percentage buckets the moment it arrives, then tracks what is left in each one.

**Live app:** https://paycheck-split-iota.vercel.app

Most budget apps think in months and categories. People paid weekly or bi-weekly, like students and shift workers, think in paychecks. Paycheck Split is built around that.

| Onboarding | Dashboard | Log paycheck | CSV import | Reports |
| --- | --- | --- | --- | --- |
| ![Onboarding](docs/screenshots/onboarding.png) | ![Dashboard](docs/screenshots/dashboard.png) | ![Log paycheck](docs/screenshots/paycheck.png) | ![CSV import](docs/screenshots/import.png) | ![Reports](docs/screenshots/reports.png) |

## Features

- **Paycheck split:** log a paycheck and see it split across buckets instantly, with leftover cents sent to a Buffer bucket so totals always match.
- **Templates:** start from a 6-bucket split (55 / 15 / 14 / 10 / 5 / 1), 50/30/20, or blank. Rename, recolor, reorder and re-weight buckets any time; the split must total 100% to save.
- **History stays correct:** past paychecks keep the split they were saved with when you change percentages.
- **Expenses:** log spending against a bucket and see what will be left before you save, with a warning when a bucket would go negative.
- **Move money** between buckets, with a record of each transfer.
- **Dashboard:** total left, income vs spent this month, per-bucket progress and low-balance alerts.
- **Reports:** month switcher, 6-month income vs spending chart, spending by category, per-bucket totals.
- **CSV import:** upload a bank export, map the columns once (the mapping is remembered), review rows, and skip likely duplicates and money-in rows by default.
- **Activity:** search and filter every transaction; tap to edit or delete.
- **Your data:** export to CSV (opens in Excel), full JSON backup and restore, delete everything.
- **Installable PWA:** add it to your phone's home screen; it works offline.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, TypeScript, React Router |
| Styling | Tailwind CSS v4 |
| Build | Vite, vite-plugin-pwa (service worker + manifest) |
| CSV | Papa Parse |
| Tests | Vitest |
| CI | GitHub Actions: lint, test, build |
| Hosting | Vercel |

Money is stored as integer cents and percentages as basis points (5500 = 55%), so totals never drift from floating-point rounding.

## Data and privacy

Version 1 stores everything in the browser's localStorage on your device. Nothing is sent to a server. Clearing site data deletes it, so use **Settings → Download full backup** now and then. Cloud sync with sign-in (Supabase) is planned for the next release.

## Run it locally

```bash
npm install
npm run dev
```

Other scripts:

```bash
npm test
npm run lint
npm run build
npm run preview
```

## Project structure

```
src/
  lib/          split math, balances, CSV parsing, export, state (reducer + localStorage)
  pages/        Dashboard, Onboarding, AddTransaction, Buckets, Reports, ImportCsv, Activity, Transfer, Settings
  components/   shared UI and icons
```

## Roadmap

- Supabase sign-in and cloud sync across devices
- Goals with target amounts and dates
- Recurring bills
- Dark mode
- Bank sync

## Process

Built following a full SDLC: requirements gathering and competitor analysis, a requirements specification (user stories, functional and non-functional requirements, use cases), system design, UI mockups, then implementation with automated tests and CI.
