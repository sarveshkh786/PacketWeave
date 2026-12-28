# PacketWeave

**The photo can meet every upload limit and still belong to someone else.**

[Try the swap test](https://sarveshkh786.github.io/PacketWeave/#swap) · [Prepare a pack](https://sarveshkh786.github.io/PacketWeave/) · [Download the offline release](https://github.com/sarveshkh786/PacketWeave/releases/tag/v2.0.0) · [Codex Evidence Pack](evidence/Codex-Evidence-Pack.md)

An applicant takes two files to a shared computer. A different photo in Downloads has the same filename, format, dimensions and exact byte count. Every technical check passes. PacketWeave checks the selected bytes against a reference the applicant kept.

## Try it in under a minute

1. **Open Swap test.** Both illustrated PNG portraits measure 144 × 180 pixels and 78,013 bytes. Click **Use the correct file**. Download the test files to compare them independently.
2. **Select Prepare.** The fictional forms share two files. Open **Why 2 files?** to see which rules force the split. Add a real photo, signature or scan only when ready.
3. **Download pack** and extract the ZIP. Save a second copy of the receipt separately from the photos via **Verify files**.
4. **Switch computers.** Open the trusted offline checker from the pack, or [load the separate receipt](https://sarveshkh786.github.io/PacketWeave/#verify) in a new session. Select both images. Rename one and try again. Replace one with another file to see exactly what is missing.

## What the ZIP contains

| Item | Purpose |
| --- | --- |
| variant-01.jpg and similar | Verified images shared across compatible destinations |
| check.html | Small offline checker with the expected digests, file details and destination labels. Contains no photos. |
| receipt.json | Exact rules, route assignments, byte counts and full SHA-256 references for the second computer |
| routing.csv | One row per destination for a human to follow |

The checker compares every digit of each digest. A modified reference can mislead you. Use a separate trusted copy, open HTML only from sources you trust and inspect the photo yourself. Metadata, recipient identity, face framing, DPI and official acceptance are outside the guarantee. A recompressed copy will register as changed even if it looks the same. The app does not contact portals.

## Paste explicit rules

Open **Paste rules**. Use one line per destination, as in the sample below. Review the interpreted ranges before replacing the current set.

```text
Scholarship: JPEG, 320–440 x 400–540 px, 10–65 KB
Internship: JPG 360 x 480 px, max 55 KB
Fellowship: JPG/PNG 600 x 600 px, up to 100 KiB
```

These names and limits are fictional. KB means 1,000 bytes and KiB means 1,024 bytes. Unsupported conditions require manual review. The importer accepts a limited grammar rather than arbitrary prose. Start **New set** to replace the examples. Use one original at a time, up to 20 MB and 20 megapixels. White margins preserve framing.

## What we measured

On 96 deliberately balanced synthetic comparisons, checking both filename and image properties produced 24 false acceptances and 24 false rejections. The receipt comparison produced neither in this set. The construction is designed to expose a known ambiguity. It does not measure typical applicant error rates. [Reproduce the experiment](scripts/benchmark.mjs) or inspect the [raw counts](evidence/benchmark.json).

A separate exact planner intersects up to eight destinations and computes a lower bound. After a bounded encoding search, it decodes and verifies candidates and finds a minimum cover over those actual files. Only a complete result reaching the lower bound earns **Proven minimum**. [Read the proof and limitations](docs/03-review.md).

## Build, test and record

Use Node.js 20+ with npm. The app and offline checker have no runtime packages. For development run `npm start` at [localhost](http://127.0.0.1:4173). To build the standalone release without installing anything else, run `npm run release` and open dist/PacketWeave.html.

On Ubuntu 24.04 with unzip installed, the full suite runs as follows.

```sh
npm ci
npx playwright install --with-deps chromium
npm run verify
```

To use an existing compatible Chromium, set CHROME_PATH. Run `npm run demo` with FFmpeg and libx264 installed for the captioned 1080p replay. GitHub Actions exercises the suite and archives the standalone build and checksum. Test artifacts use fictional illustrations only.

[Development instructions](AGENTS.md) · [Design decisions](docs/04-handoff.md) · [Independent trial protocol](docs/05-field-test.md) · [Workflow runs](https://github.com/sarveshkh786/PacketWeave/actions)
