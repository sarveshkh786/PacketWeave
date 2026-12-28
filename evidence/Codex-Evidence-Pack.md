# PacketWeave | Codex Evidence Pack

27 December 2026 · Release 1.0.0 · Solo project with Codex assistance

## Judge walkthrough

Open PacketWeave.html locally. The map routes four destinations to two image files. Inspect **Why 2 files?**, download and extract the ZIP, rename either JPEG and check it with **Check an existing file**. It will identify the exact variant and show which other portals reject its dimensions. Try a one-byte limit to see the app refuse a complete export.

## Lifecycle record

The brief names the endpoints Understand and Automate. The six middle headings below are a working mapping. The evidence comes from the repository and local execution. Commit identifiers can be inspected with git show in the restored repository.

| Stage | Codex contribution and decision | Evidence |
|---|---|---|
| Understand | Framed repeated application uploads as a routing problem. Compared single-destination workflows and chose synthetic rules to avoid stale official claims. | caf677b · docs/01-understand.md, AGENTS.md |
| Plan | Separated theoretical compatibility from actual encoding. Defined incomplete-pack behaviour and an independent test oracle. | 1d03f8d · docs/02-plan.md |
| Build | Implemented partition and cover solvers, browser encoding, archive writer, routing diagram, and digest check for renamed files. | b703d99, b469d12, 6c21af7 · src/ |
| Test | Generated deterministic cases, compared against independent enumeration, then checked the actual ZIP, hashes and decoded dimensions through Chromium and unzip. | bd38663 · tests/ and evidence/verification.txt |
| Debug | Found that JS bitwise coercion could admit 2^32 as a mask. Added an explicit upper bound and regression. Reduced stale image risk by resolving the source before the generation check. | b8cfc74 · src/solver.js, src/app.js and tests/solver.test.js |
| Review | Examined unreadable outputs, privacy, export handling, ambiguous labels and the distinction between minimum count and search feasibility. Documented residual risks. | 7dc337d · docs/03-review.md |
| Ship | Built a standalone HTML file with no runtime packages. Tested it using a file URL. Included source, history bundle and offline release. | scripts/release.mjs, README.md and release digest below |
| Automate | Defined CI on push, pull request and manual dispatch, with a read-only token, timeout and downloadable build. Ran its verification command locally. Remote CI pending publication. | 0a8560f · .github/workflows/verify.yml |

## Model and effort discipline

This completion session used Codex based on GPT-6. The runtime did not expose a selectable reasoning-effort setting or per-call effort telemetry. The three inherited commits through b703d99 identify Codex as author but contain no reliable model or effort metadata. Their specific settings are unknown. No alternate model runs, token counts or manually set effort levels are claimed.

| Work | Choice and reason | Observable check |
|---|---|---|
| Constraint design and review | Focus model attention on proof obligations and adversarial examples. A greedy grouping can waste files. | Four-interval counterexample and proof in the review |
| Implementation and debugging | Use Codex for edits across UI, model and tests. Use a real browser for execution. | Diffs and actual release tests |
| Repetitive evaluation | Delegate enumeration, CRC, hashing, formatting and packaging to deterministic tools. | Fixed seed 20261227, command log and release digest |
| Runtime | No inference requests. Keep personal image bytes local and results independently measurable. | Browser test recorded zero HTTP(S) requests |

The work was driven by the supplied solo challenge brief. This is a retrospective record of artifacts and outcomes, not a reconstructed transcript. Workshop eligibility, exact stage labels and any required native session exports should be checked against the organizer’s own materials.

## Reproduction and measured outcome

Run npm ci, install Playwright Chromium with dependencies, then npm run verify on Linux with unzip. The captured run used Node 24.24.0, Playwright 1.56.1 and a local Chromium 158.0.8127.0 executable selected via CHROME_PATH. The system Chromium launcher pointed to a missing binary, so the test used a separate headless Chromium. See evidence/verification.txt.

- Eight Node tests passed. Two use 300 seeded comparisons each. The first varies widths and formats against a bucket-assignment oracle. The second checks candidate masks against exhaustive combinations.
- Four fictional destination rules yielded two files. The 360 × 480 JPEG measured 22,459 bytes and the 600 × 600 JPEG measured 33,795 bytes. Other browser encoders may differ. The four-file baseline assumes one export per form.
- Browser checks included ZIP integrity, receipt digests, a renamed image, invalid windows, partial coverage, PNG, corrupt data, text escaping, clearing, fresh rules and 360-pixel layout.
- Standalone release SHA-256 is 8d8f132c72aa916c40a98a912f71524b850594f57660295ec477df60cf835ee2.

No live submissions, user interviews, contest score or exclusive originality claim. Technical compliance cannot establish identity, visual quality or official acceptance.
