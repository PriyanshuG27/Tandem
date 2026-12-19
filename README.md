# Tandem on Vercel

Tandem is a private study desk for two partners per space. Multiple independent spaces can share one installation.

## Deployment

1. Import the GitHub repository into Vercel. Keep the build settings in vercel.json and the Node.js version from package.json.
2. Create a dedicated PostgreSQL database in Neon (an existing Neon project is fine). Copy the pooled TLS connection string into the Vercel Production environment variable DATABASE_URL. Use a database role that can create and update tables and indexes.
3. Deploy or redeploy. The application creates and updates its tables automatically.
4. Open the deployment. Select Create space and enter a display name. Save the personal recovery code in a password manager and share only the one-time invitation code with your partner.
5. Your partner selects Join space, enters their name and the invitation, then saves their own recovery code. To sign in from a new device, choose Recover and enter the personal recovery code.
6. The Profile & data menu offers sign-out, recovery code replacement, and personal progress import/export. Replacing the recovery code revokes other active sessions. The prior code becomes invalid. Keep exported backups private.
7. If you previously used TANDEM_KEY_1 or TANDEM_KEY_2, an existing profile can be converted once by entering its old key in Recover while the corresponding Vercel environment variable remains configured. Save the replacement code, then remove the old variables once both existing users have migrated. New spaces only require DATABASE_URL.

## Privacy

The static sign-in page and lessons are public. Each study profile receives a random 256-bit personal recovery code. Recovery codes, random session credentials, and 128-bit one-time invitations are stored as hashes. Sessions expire after 30 days, are revocable, and use secure HTTP-only cookies. Invitation and recovery codes should be shared only through private channels and never committed to Git.

Partner access is restricted to the active pair. Progress and time are shared; approaches and code become visible after both partners record an attempt. Notes remain private. Chat is scoped to the current room. Leaving keeps each person's own progress and notes; pairing with a new partner shares progress with that partner. Database administrators with access to the database can read stored study data. This application uses TLS and access control; study data is not end-to-end encrypted.

## Checks

Run npm test and npm run build. Tests exercise the PostgreSQL query adapter using an in-memory SQLite stand-in. After deploying, verify create, join, recovery, and logout in separate browser profiles.
