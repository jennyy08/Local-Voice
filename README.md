# LocalVoice

LocalVoice is a civic-tech web app for Ottawa residents to report local issues, explore municipal resources, and better understand how city government works. Reports are shared in a real-time community feed with map pins, voting, and photo uploads.

## Features
- Real-time community report feed (synced via Firestore)
- Interactive map with location pins for each report
- Photo upload support (with HEIC-to-JPEG conversion for iPhones)
- Content moderation (text + image) via OpenAI's moderation API
- Voting and flagging system for community prioritization
- Municipal contact directory with 311 integration
- Dark mode support
- Rate limiting (3 reports/day per user)
- Anonymous authentication (no sign-up friction)

## Tech Stack
- **Frontend:** React + TypeScript, Vite, Tailwind CSS
- **Backend:** Firebase (Firestore, Storage, Auth, Cloud Functions)
- **Moderation:** OpenAI omni-moderation-latest (via Firebase Cloud Function)
- **Map:** Leaflet + OpenStreetMap
- **Icons:** lucide-react

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` or create a `.env` file with your Firebase config:
   ```
   VITE_FIREBASE_API_KEY="..."
   VITE_FIREBASE_AUTH_DOMAIN="..."
   VITE_FIREBASE_PROJECT_ID="..."
   VITE_FIREBASE_STORAGE_BUCKET="..."
   VITE_FIREBASE_MESSAGING_SENDER_ID="..."
   VITE_FIREBASE_APP_ID="..."
   VITE_MODERATION_FUNCTION_URL="..."
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Deploying Cloud Functions

The moderation function lives in `functions/` and requires Node 20.

```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

Set the OpenAI API key as a Firebase secret (never stored in code):
```bash
firebase functions:secrets:set OPENAI_MOD_KEY
```

## Security
- OpenAI API key stored server-side via Firebase Secrets
- Cloud Function verifies Firebase ID tokens before processing
- Firestore rules enforce authentication for all writes
- Storage rules restrict uploads to image files only (max 10MB)
- Rate limiting prevents spam (3 reports/day per user)

## Deploying Rules

```bash
firebase deploy --only firestore:rules,storage
```

## Inspiration
This project was shaped around the idea of making civic participation feel approachable, useful, and local.

## Report timelines and following

Open a report to read its public timeline. **Follow** replaces Save and keeps the
report in the Following view. Existing saved reports migrate automatically.
A **New update** badge appears when a followed report has an unseen update;
opening its loaded timeline marks that revision read. Votes do not trigger badges.
Following and read state are saved in this browser, not in an account. Clearing
browser storage removes them. This version does not send email or push notifications.
Followed reports remain accessible even when they fall outside the newest 200 reports.

Sign in with an existing LocalVoice admin account using **Admin** in the footer,
open a report, and use **Publish a community update**. A message is required even
when changing status. Updates are immutable public entries attributed to LocalVoice
admins, saved atomically with the report status and notification revision. They are
not official city responses and do not submit requests to 311. Existing reports
show their creation date and explain when earlier status history is unavailable.
Changes made directly in the Firebase console do not create timeline entries.

### Deploy this feature

Deploy the Firestore rules before publishing the frontend:

```bash
firebase deploy --only firestore:rules
npm run build
```

Then deploy the frontend through the project's normal Vercel workflow. No new API
key, Cloud Function, or Firestore composite index is required. The rules add
`reports/{reportId}/updates/{updateId}`. Public reads require an existing parent;
only existing admins can create events, and clients cannot edit/delete events.
Deleting a report hides its events but does not recursively delete the subcollection.

### Tests and isolated local preview

Use Node 22.18+ (or Node 24) for the tests. Rules tests also require the Firebase CLI
and Java 21+:

```bash
npm test
npm run test:rules
```

For a preview that never uses production Firebase data, run these in separate
terminals:

```bash
firebase emulators:start --project demo-localvoice --config firebase.emulators.json --only firestore,auth
```

```bash
node tests/seed-demo.mjs
VITE_USE_FIREBASE_EMULATORS=true npm run dev
```

The seed script creates example reports and an emulator-only admin:
`admin@localvoice.test` / `local-demo-only`. Use it only in the local demo.
This preview covers timelines/following/admin updates; uploads and AI moderation
are not part of the demo. The emulator switch is ignored in production builds.

## Civic guidance inside reports

Each report includes **What can I do next?**, with curated guidance for Roads,
Lighting, Waste, Parks, Graffiti, and Snow & Ice (plus a general fallback).
Residents can open the relevant Ottawa reporting directory, expand preparation
tips and a short civic explanation, or jump directly to **After You Report** in
Learn. External links never submit or transmit the report. Resolved reports use
wording that acknowledges their status.

Maintain the category guidance and official URLs in `src/data/civicGuidance.ts`.
Review the linked City pages before changing the reviewed date. Preparation tips
are suggestions from LocalVoice, not official form requirements. This feature
uses no AI calls, analytics, additional database writes, or new credentials.

## Ottawa Learn page

`/learn` is a public civic literacy page linked from the header and homepage.
Topics have shareable URLs, for example `/learn?topic=participate`; browser Back
and direct loads are supported by the existing Vercel SPA rewrite. Report guidance
opens `/learn?topic=report`. No additional Firebase deployment is needed for Learn.

Content and official sources live in `src/data/learnSections.ts`. The displayed
review date is an editorial date: update it only after checking the sources again.
The October 12, 2026 review covered Ottawa’s 311 directory and tracking, ward finder,
committee participation instructions, Engage Ottawa, budget basics and the budget
guide, plus Canada.ca’s government responsibilities overview. Budget guide references
use explanatory material, not draft spending figures. Recheck procedural deadlines
and links when updating a lesson.
