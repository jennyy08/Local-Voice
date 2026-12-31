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

Report publication runs in the existing HTTP function, `moderateContent`.
Configure the Firebase secret `OPENAI_MOD_KEY` before deploying and verify
`VITE_MODERATION_FUNCTION_URL` points to that function. Run `npm ci` in
`functions/`, then run `npm test --prefix functions` from the project root.
Run `npm test`, `npm run test:rules` and `npm run build` before release.

Coordinate the release in a submission maintenance window. Compare console rules
with the local files first and preserve any unrelated live changes. Deploy the
Firestore and Storage rules first, then the rebuilt function, then the Vercel
frontend. Older clients cannot submit once the rules change. Refresh the page
after release. If moderation is unavailable, keep the rules in place.

### Publishing and deleting reports

Deploy the built `moderateContent` HTTPS function and the `removeReportPhoto`
Firestore delete trigger. Merging the web branch alone cannot update Firebase.
The old function responds with HTTP 200 and a moderation verdict. Only HTTP 201
with a non-empty report ID acknowledges publication. Never restore browser writes
to work around an older endpoint.

Build the functions before deploying from the project root. Check the selected
project, bucket, existing secret binding and Firestore region before release.

```sh
npm run build --prefix functions
firebase deploy --only functions:moderateContent,functions:removeReportPhoto
```

The deletion trigger runs in the Firestore region after an authorized deletion.
It retries failed deletes, tolerates missing files, and targets only
`reports/{reportId}.jpg`. A report's photo URL is never taken as a deletion path.
Legacy objects with unrelated filenames and reports deleted before rollout
require a separate ownership audit. The integration test checks that another
guest is denied, then that deleting as the author removes the file and the old
photo URL returns 404.

## Report publication
- The server verifies Firebase ID tokens, including guest tokens. Only the
  function creates reports and writes photos. The client waits for a 201 with a report ID.
- New reports require an explicit public map pin. The function sends title,
  description, location text and optional re-encoded photo for moderation.
  Rejected or unavailable checks leave the draft on the device. No review queue.
- JPEG, PNG and WebP input is limited to 5 MiB. The server strips metadata
  and checks the same JPEG it publishes. Existing images are still readable.
- Daily limits apply per Firebase UID (3 publications, 15 attempts, UTC).
  Anonymous IDs do not establish unique people.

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
This preview supports reading and admin updates. To submit in demo mode, start
the Functions and Storage emulators too. Demo mode always selects the loopback
function URL, even if a production URL is configured. Production builds ignore
the emulator switch.

### Private report submission test

Use Node 22, Firebase CLI and Java 21 with dependencies installed in both the
root and `functions/`. Stop other local Firebase emulators before running this
test. Provide an authorized moderation credential via the Functions emulator's
ignored `functions/.secret.local` file (variable `OPENAI_MOD_KEY`). Keep this
file private and remove it after testing. The test uses synthetic text and a
generated crossing image, including a threatening fixture to verify rejection.
It calls the real moderation service and keeps Auth, Firestore, Functions and
Storage on localhost in the disposable `demo-localvoice` project.

```bash
LOCALVOICE_LIVE_MODERATION_TEST=true npm run test:submission
```

The suite verifies anonymous sign-in, rules, rejection without publication,
the signed-out live feed, image retrieval and EXIF removal, and concurrent
submissions at the daily limit. It expects an empty, unseeded emulator suite.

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

## Resident support and flags

Each Firebase UID can support a report once, withdraw that support, and flag
the post once. Private records under `residents/{uid}/support/{reportId}` and
`residents/{uid}/flags/{reportId}` change atomically with their public counters.
A new anonymous identity has its own history. Treat totals as activity, not
verified counts of distinct people.

Publish the new rules and frontend in the same maintenance window as report
submission. Older clients cannot change counters on their own. Existing totals
are retained as a baseline. Previous activity had no trusted individual records,
so old votes cannot be withdrawn and previous supporters may support again.


## Finding City services before posting

The map starts in Ottawa. Device location is optional and only centres the map.
Search sends the entered street address to the City’s address locator on demand.
Selecting a match sets a draft pin. Map clicks use OpenStreetMap Nominatim to
suggest a label. Changing the pin or label clears public confirmation. The City
ward lookup sends the selected coordinates to Ottawa only on request. Residents
can open the category-specific City service and councillor links without posting.
These links do not file a 311 ticket.

The submission function targets Node 22. Run `npm ci --prefix functions` and
`npm test --prefix functions` before releasing the runtime change.


## Ottawa photograph

[Rideau Canal at sunset in Ottawa](https://commons.wikimedia.org/wiki/File:Rideau_Canal_at_sunset_in_Ottawa.jpg)
by Hayden Soloviev, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Resized and converted to WebP. The homepage crops it responsively.
