# Tandem on Vercel

Tandem is a private study desk for two partners per space. Multiple independent spaces can share one installation.

## Deployment

1. Import the GitHub repository into Vercel. Keep the build settings in vercel.json and the Node.js version from package.json.
2. Create a dedicated PostgreSQL database in Neon. Copy the pooled TLS connection string into the Vercel Production environment variable DATABASE_URL. Use a database role that can create and update tables and indexes.
3. Deploy or redeploy. The application creates and updates its tables automatically.
4. Open the deployment. Select Create space and enter a display name. Save the T2 personal recovery code in a password manager or download the private recovery text file before creating the profile. Share the six-character one-time invitation with your partner; it expires after 30 minutes.
5. Your partner selects Join space, enters their name and invitation, and saves their own recovery code. Both partners compare the safety codes directly and enter the code shown on the other device to verify their encrypted connection. Choose Recover to unlock study data on a new device or browser tab.
6. The Profile & data menu offers sign-out, recovery code replacement, and personal progress import/export. Replacing the recovery code re-encrypts the private data with a fresh key and revokes other active sessions. Downloaded backups are decrypted files; keep them private.

## Upgrading from an older account

Existing profiles must open the application while authenticated and select Upgrade private storage. If signed out, select Recover and then Upgrade a previous code to sign in with the previous recovery code. Profiles that still use TANDEM_KEY_1 or TANDEM_KEY_2 can use the same upgrade option while those variables are configured.

The browser encrypts the existing progress, notes, display name, code, and personal chat history and creates a new T2 recovery code. Save it before completing the upgrade. The previous credential is disabled. The upgrade disconnects existing partners so they can exchange a fresh invitation. Remove the old fixed-key environment variables after both legacy users migrate. Existing TI2 invitations and paired spaces remain compatible.

Legacy records remain readable in the database until their owner upgrades. Old database backups, snapshots, or previously exported copies may still contain historic plaintext. The app cannot erase those copies.

## End-to-end encryption

- The browser generates a random 256-bit recovery secret. HKDF-SHA-256 derives independent authentication and encryption material. The server receives the authentication proof and stores its hash. Six-character invitations are rate-limited, single-use rendezvous codes with a 30-minute expiry.
- Browser Web Crypto uses AES-256-GCM with a fresh 96-bit IV for each encryption and authenticates the profile, data type, and revision. Personal content is encrypted with a random personal key; that key and the room key are stored in an encrypted vault wrapped with the recovery-derived key.
- For a short invitation, both browsers generate independent P-256 ECDH key pairs and derive a separate room key. The database stores the public keys; the private keys stay in each encrypted vault. Each device requires direct comparison of a 64-bit safety code before publishing shared content. A short invitation alone cannot decrypt any study data. Previously issued TI2 invitations retain their original independent high-entropy key derivation.
- Private notes and personal backups are excluded from partner sharing. Chat is scoped to the current room. The server checks matching opaque problem tags before returning encrypted solutions, preserving the attempt-before-reveal rule. Leaving clears shared content; new invitations establish a new room key.
- The server keeps profile and room identifiers, timestamps, authentication/session hashes, ciphertext lengths, and opaque problem tags to authorize and synchronize records. It cannot decrypt the encrypted names, progress, notes, code, or chat from PostgreSQL contents alone. TLS and secure session cookies remain required.
- Keep recovery codes and downloaded recovery files private. Losing a recovery code and all unlocked devices means losing access to the encrypted data. Compare safety codes through a trusted separate channel to detect substituted public keys. A trusted browser and the legitimate application code are needed. An attacker controlling a device, its browser, or the application code delivered to it can compromise encryption. Previously copied data or keys cannot be revoked retroactively.

The static sign-in page and lessons are public. New accounts require only DATABASE_URL.

## Study workspace and offline use

Today includes a daily practice plan that combines due reviews, weak patterns and the selected curriculum day. Set a daily target or rebuild the plan when you want fresh recommendations. Review intervals adapt to your result, confidence and previous attempts. The private mistake journal, confidence, daily plan and resume position are included in your encrypted personal state and backups.

Together shows the year-long activity heatmap, individual and shared streaks, weekly recaps, weekly question targets and recurring study availability. Shared weaknesses come from the progress both partners already share. Goals and availability are scoped to the current room. Journal entries and personal confidence scores stay private.

Open the study desk online once on a device to prepare offline use. The service worker caches public app assets and lessons; the browser stores encrypted profile snapshots and pending encrypted changes in IndexedDB. You can open the desk offline and unlock a cached profile using your T2 recovery code. Changes sync automatically when the connection returns and the session is valid. If another device changed the same profile while you were offline, Tandem preserves the encrypted draft and asks you to review or export it instead of overwriting it. Room setup, recovery rotation, and server sign-out require a connection.

The recovery code is still required after a new offline browser session. Keep the downloaded recovery file private. Clearing browser storage removes local offline content and any unsynced drafts.

## Checks

Run npm test and npm run build. Tests exercise browser Web Crypto, the PostgreSQL adapter using an in-memory SQLite stand-in, encrypted data isolation, authenticated decryption, invitation rotation, partner reveal rules, recovery, and legacy conversion. Verify create, join, private notes, recovery, and logout in separate browser profiles after deploying.


## Browser C++ visualiser

All 515 published solutions have small editable example inputs. The local runner executes instrumented C++ in an isolated WebAssembly worker, with a bounded memory and run time. The lesson checkpoints and sample outputs are generated from actual execution. Once loaded, the runner can also run without a connection.

`npm test` exercises every adapter and additional custom inputs. The WebAssembly binary and generated examples are committed for Vercel builds. To rebuild them after changing a reference solution, install Python's `tree-sitter` and `tree-sitter-cpp` packages, extract the [WASI SDK](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-20), set `WASI_SDK` to its directory, and run `npm run build:traces`. This also compares the instrumented output against uninstrumented solutions.
