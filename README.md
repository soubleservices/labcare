# LabCare

LabCare is a responsive laboratory inventory and operations app built with React, TypeScript, Vite, Firebase Authentication, and Cloud Firestore.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set the Firebase web app configuration values. These are client configuration values, not service-account credentials.
3. Enable Email/Password and Anonymous sign-in in Firebase Authentication. Add your deployed site domain under **Authentication → Settings → Authorized domains**. Enable Google sign-in only if it is configured for the project. Email/password accounts must verify their email before accessing the workspace; Firebase sends the verification link and the app continues after verification. Anonymous sign-in is used only for the read-only sample workspace.
4. Run `npm run dev`.

For temporary guest access, set `VITE_GUEST_MODE=true`. In Netlify, set it under **Site configuration → Environment variables** and redeploy. This opens the bundled, read-only sample workspace; anyone who can visit the site can access this sample data. To restore normal login, set `VITE_GUEST_MODE=false` (or remove it) and redeploy. Firebase client configuration also has a fallback for the configured project, so the Netlify environment variables are optional unless you want to override it.

Create an adult administrator account from the sign-in screen, then use onboarding to create the school and first laboratory workspace.

## Firebase security

Firestore and Storage security rules are in `firestore.rules` and `storage.rules`, and `firebase.json` points Firebase CLI to them. Select the intended Firebase project, review the rules, then deploy them with:

```sh
firebase deploy --only firestore:rules,storage
```

The rules require verified email claims for school and Storage access (unverified users can only access their own user profile), and enforce active school membership, role-based writes, tenant scoping, non-negative quantities, and image-only uploads below 5 MB. Validate them against the target Firebase project and emulator before production deployment.

## Available modules

- Dashboard and inventory with search, filters, pagination, CSV export, item details, retirement, and audit history.
- Equipment issue and return with transactional stock updates.
- Consumables with add, use, restock, and low-stock status.
- Maintenance scheduling and completion.
- Reports based on workspace records.
- Team roles and pending invitation records.
- Workspace settings, browser notification preferences, and data export.

Team invitation records do not send email or implement invitation acceptance; that needs a trusted server-side invitation service. Equipment image uploads and notification delivery are also not wired to backend services yet.

## Checks

- `npm run build`
- `npm run lint`
