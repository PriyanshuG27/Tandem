# Tandem on Vercel

Use this version if you want your own deployment. It runs independently of ChatGPT Sites. Pick one deployment for both people. No AI key required.

## Windows setup

1. Extract the ZIP. Open a terminal in the folder containing package.json with Node.js 22.14 or later installed.
2. Run `npx.cmd --yes vercel@latest login` then `npx.cmd --yes vercel@latest link`. Create a new project in your account, select this folder and keep the build settings in vercel.json.
3. In the Vercel dashboard open that project's Storage tab. Connect a fresh Neon Postgres database from Marketplace. Review the plan before confirming. Check that Production has DATABASE_URL with the pooled TLS connection string. The database user must be able to create a table. Use a separate database for this project.
4. Generate two keys locally with `node -e "for(let i=0;i<2;i++) console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Save them in a password manager. Add TANDEM_KEY_1 and TANDEM_KEY_2 as separate sensitive Production environment variables in Vercel. Each must be different and at least 24 characters. Never put these values in Git, URLs or chat here.
5. Run `npx.cmd --yes vercel@latest deploy --prod`. Open the production HTTPS link. The app creates tandem_learners on first sign-in. If configuration is missing, correct the variables and redeploy.
6. Use key 1 yourself. Give only key 2 to your friend privately along with the production URL. Each key always opens its own profile. To revoke a lost key replace that same variable and redeploy. Profile & data includes Sign out. Sessions last 30 days. Use separate browser profiles on shared devices.
7. If you already studied locally, export JSON from Profile & data there. Import your own file once in your new profile before pairing. Import replaces progress. Chat stays in its original room.
8. Choose Invite partner, enter your name and create a code. Your friend opens Invite partner, enters their name and the code and selects Join room. Check Together after logging an attempt. Each person can see progress and times. Approach and C++ appear after both log an attempt. Notes remain private.

The static lessons and sign-in page are publicly accessible to anyone with the URL. Keys protect study data and API access. The project administrator controls both keys and the database. No automatic LeetCode sync. Never commit .env files or personal backups.

## Checks

Run npm test and npm run build. Tests use an in-memory SQLite stand-in for the PostgreSQL query adapter. Verify on Vercel by signing in from two browsers, joining a room, logging a practice attempt and reloading both views. If your partner sees a Vercel access prompt, check production deployment protection and grant access as needed.
