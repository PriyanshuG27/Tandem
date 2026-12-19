# Tandem on Vercel

Tandem is a private study desk for two partners per space. Multiple independent spaces can share one installation.

## Deployment

1. Import the GitHub repository into Vercel. Keep the build settings in vercel.json and the Node.js version from package.json.
2. Create a dedicated PostgreSQL database in Neon. Copy the pooled TLS connection string into the Vercel Production environment variable DATABASE_URL. Use a database role that can create and update tables and indexes.
3. Deploy or redeploy. The application creates and updates its tables automatically.
4. Open the deployment. Select Create space and enter a display name. Save the T2 personal recovery code in a password manager before creating the profile. Share only the TI2 one-time invitation code with your partner.
5. Your partner selects Join space, enters their name and the invitation, and saves their own recovery code. Choose Recover to unlock study data on a new device or browser tab.
6. The Profile & data menu offers sign-out, recovery code replacement, and personal progress import/export. Replacing the recovery code re-encrypts the private data with a fresh key and revokes other active sessions. Downloaded backups are decrypted files; keep them private.

## Upgrading from an older account

Existing profiles must open the application while authenticated and select Upgrade private storage. If signed out, select Recover and then Upgrade a previous code to sign in with the previous recovery code. Profiles that still use TANDEM_KEY_1 or TANDEM_KEY_2 can use the same upgrade option while those variables are configured.

The browser encrypts the existing progress, notes, display name, code, and personal chat history and creates a new T2 recovery code. Save it before completing the upgrade. The previous credential is disabled. The upgrade disconnects existing partners so they can exchange a fresh TI2 encrypted invitation. Remove the old fixed-key environment variables after both legacy users migrate.

Legacy records remain readable in the database until their owner upgrades. Old database backups, snapshots, or previously exported copies may still contain historic plaintext. The app cannot erase those copies.

## End-to-end encryption

- The browser generates random 256-bit recovery and invitation secrets. HKDF-SHA-256 derives independent authentication and encryption material. The server receives authentication proofs and stores only their hashes.
- Browser Web Crypto uses AES-256-GCM with a fresh 96-bit IV for each encryption and authenticates the profile, data type, and revision. Personal content is encrypted with a random personal key; that key and the room key are stored in an encrypted vault wrapped with the recovery-derived key.
- Partner summaries and per-problem solutions use a separate room key derived from the invitation. Private notes and personal backups are excluded from sharing. Chat is scoped to the current room. The server checks matching opaque problem tags before returning encrypted solutions, preserving the attempt-before-reveal rule. Leaving clears shared content; new invitations derive a new room key.
- The server keeps profile and room identifiers, timestamps, authentication/session hashes, ciphertext lengths, and opaque problem tags to authorize and synchronize records. It cannot decrypt the encrypted names, progress, notes, code, or chat from PostgreSQL contents alone. TLS and secure session cookies remain required.
- Keep both secret codes private. Losing a recovery code and all unlocked devices means losing access to the encrypted data. A trusted browser and the legitimate application code are needed. An attacker controlling a device, its browser, or the application code delivered to it can compromise encryption. Previously copied data or keys cannot be revoked retroactively.

The static sign-in page and lessons are public. New accounts require only DATABASE_URL.

## Checks

Run npm test and npm run build. Tests exercise browser Web Crypto, the PostgreSQL adapter using an in-memory SQLite stand-in, encrypted data isolation, authenticated decryption, invitation rotation, partner reveal rules, recovery, and legacy conversion. Verify create, join, private notes, recovery, and logout in separate browser profiles after deploying.
