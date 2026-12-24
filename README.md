<p align="center">
  <a href="https://tandemspace.vercel.app"><img src="public/tandem.png" width="88" height="88" alt="Tandem logo: two connected pixel-art computers"></a>
</p>

<h1 align="center">Tandem</h1>

<p align="center">
  A private DSA study desk for two partners who practice on their own schedules.
</p>

<p align="center">
  <a href="https://tandemspace.vercel.app"><strong>Open Tandem</strong></a>
  &nbsp;·&nbsp;
  <a href="#see-it-in-action">Watch the demos</a>
  &nbsp;·&nbsp;
  <a href="#deploy-your-own">Deploy your own</a>
</p>

<p align="center">
  <strong>515 problems</strong> &nbsp;·&nbsp; <strong>90-day roadmap</strong> &nbsp;·&nbsp; <strong>Browser C++ visualiser</strong>
</p>

<a href="https://tandemspace.vercel.app"><img src="docs/media/dashboard.webp" alt="Tandem dashboard showing the current study day, daily goal, adaptive practice queue, and weekly activity"></a>

## The study loop

1. **Solve on your own.** Open a problem from the roadmap or today’s adaptive plan. Start the timer, try it on LeetCode, and use progressive hints when you need them.
2. **Compare once you’ve both tried it.** Save your approach and optional C++ solution. Tandem reveals the paired solutions once both partners have logged an attempt on that problem.
3. **Come back from memory.** Use the review queue, cold re-solves, and timed mocks to check what stuck. Record recurring mistakes in your private journal.

## See it in action

### Follow a reference solution as it runs

Enter a custom input, then step through the actual execution. The visualiser shows arrays, trees, graphs, and other structures alongside plain-language explanations.

![Animated walkthrough of a C++ solution inverting a binary tree, with its child links changing as the trace advances](docs/media/tree-trace.gif)

### Compare two independent attempts

Syntax-highlighted diffs align both versions line by line. Tandem also estimates time and auxiliary space from the saved C++ on your device, explains the trade-offs, and flags bounds it cannot infer reliably.

![Animated partner comparison showing a nested-loop solution and a prefix-hash solution, then expanding their complexity analysis](docs/media/solution-review.gif)

### Plan a week of practice together

Use the roadmap to choose which patterns to study. The Together view shows shared progress, weekly goals, recurring availability, and activity even when your study times differ.

<table>
  <tr>
    <td width="50%"><strong>Curriculum roadmap</strong></td>
    <td width="50%"><strong>Partner workspace</strong></td>
  </tr>
  <tr>
    <td><a href="docs/media/roadmap.webp"><img src="docs/media/roadmap.webp" alt="Light theme roadmap with expandable topic phases and per-day progress"></a></td>
    <td><a href="docs/media/together.webp"><img src="docs/media/together.webp" alt="Together workspace with a shared weekly goal, both partners’ study availability, and activity history"></a></td>
  </tr>
</table>

<sub>All previews were captured with local demo accounts and sample study data.</sub>

## Start a space

1. Open [Tandem](https://tandemspace.vercel.app), choose **Create space**, and save your personal **T2 recovery code** somewhere private. You can also download it as a text file.
2. Send your partner the **six-character invitation**. It works once and expires after 30 minutes. Your partner chooses **Join space** and saves their own recovery code.
3. Compare safety codes through a trusted separate channel. Each partner enters the code shown on the other device to verify the connection.

Use **Recover** on the sign-in screen when you need to unlock your account in a new browser session or on another device.

### Privacy and offline use

- **Encrypted in the browser.** Personal progress, notes, and code use encrypted storage. Partner sharing uses a separate room key established after you verify each other’s safety codes. Journal entries and confidence ratings stay in your personal state.
- **Study offline after the first online visit.** The browser caches public app assets and saves encrypted study data and drafts locally. Edits sync when your connection returns and the session is valid. If another device updated the same profile, Tandem preserves your draft for review.
- **Keep your recovery code and exports private.** The recovery code unlocks your data, and downloaded progress backups are decrypted files. Clearing browser storage can remove unsynced work.

<details>
<summary>Encryption design and trust boundaries</summary>

Tandem generates a random 256-bit recovery secret. HKDF-SHA-256 derives separate authentication and key-wrapping material. The server stores a hash of the authentication proof. Browser Web Crypto uses AES-256-GCM with fresh 96-bit IVs and authenticated context for the profile, data type, and revision.

Short invitations are rate-limited rendezvous codes. Each browser contributes a P-256 ECDH public key, while the private keys stay in encrypted vaults. Partners verify a 64-bit safety code directly before publishing shared content. The server checks opaque problem tags to determine when to return encrypted solutions.

PostgreSQL also stores operational metadata, including identifiers, timestamps, session hashes, ciphertext sizes, and opaque problem tags. Content protection depends on trusted devices and legitimate application code. Losing your recovery code and access to unlocked devices prevents recovery of the encrypted data. Replacing the recovery code re-encrypts personal data with a fresh key and revokes other active sessions.

</details>

## Deploy your own

| Requirement | Configuration |
| --- | --- |
| Runtime | Node.js 26.x, as specified in [package.json](package.json) |
| Hosting | A Vercel project using the committed [vercel.json](vercel.json) |
| Database | A dedicated PostgreSQL database, such as Neon, with a pooled TLS connection string |

1. Import this repository into Vercel. The build command and output directory come from the repository configuration.
2. Add the connection string as **`DATABASE_URL`** in the Vercel environment you deploy to. The database role needs permission to create and update the app’s tables and indexes.
3. Deploy. Tandem creates or upgrades the tables as needed. Verify **Create space**, **Join space**, and **Recover** in separate browser profiles.

### Build and test

```bash
npm install
npm test
npm run build
```

The build writes the static app and generated curriculum to `dist/`. The tests cover all 515 custom-input adapters, encrypted profiles and partner sharing, recovery, offline saves, code diffs, and complexity estimates. They use an in-memory database for the API checks.

<details>
<summary>Rebuild the C++ visualiser after editing reference solutions</summary>

Install the Python packages `tree-sitter` and `tree-sitter-cpp`. Extract the [WASI SDK 20](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-20), set `WASI_SDK` to its directory, and run:

```bash
npm run build:traces
npm run build
```

The visualiser executes instrumented reference solutions in a browser WebAssembly worker with bounded memory and run time. The trace build compares the instrumented output with the uninstrumented solutions.

</details>

<details>
<summary>Upgrade an older Tandem profile</summary>

Open the app while authenticated and select **Upgrade private storage**. If signed out, choose **Recover → Upgrade a previous code**. Keep `TANDEM_KEY_1` and `TANDEM_KEY_2` configured while profiles that still depend on them are migrating.

Save the new T2 recovery code before completing the upgrade. The upgrade disables the old credential and disconnects existing partners, who can pair again with a fresh invitation. Previously issued TI2 invitations and existing TI2 paired spaces remain supported. Legacy records are readable in the database until their owners upgrade. Historic backups, snapshots, and exports can still contain earlier plaintext.

</details>
