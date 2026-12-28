# PacketWeave 2.0.0 · Codex Evidence Pack

28 December 2026 · Solo development with Codex

[Live swap test](https://sarveshkh786.github.io/PacketWeave/#swap) · [Public project](https://github.com/sarveshkh786/PacketWeave) · [Release](https://github.com/sarveshkh786/PacketWeave/releases/tag/v2.0.0) · [CI history](https://github.com/sarveshkh786/PacketWeave/actions)

## The 48-second demonstration

Two fictional portraits are both called photo.png. Each is 144 × 180 pixels, stored as PNG, exactly 78,013 bytes. The same size and pixel checks pass. Their actual SHA-256 fingerprints disagree. Use the correct file and the reference matches. Then follow four application destinations to just two images. Download the ZIP, close the app and repeat the check using its standalone checker.

**Judging question.** After the original tab is gone, can a second computer distinguish the right image under a new name from the wrong image under the expected name? A trusted reference makes that possible. This project cannot verify a person's identity, approve an application or authenticate a maliciously replaced reference.

## What changed after the first critique

The first release prepared files and checked a single image while the original tab was open. The review identified overlap with existing resizers, limited evidence and a lack of user data. The second cycle focused on cross-device handoff. The ZIP now carries a data-only receipt and a portable offline checker. The original receipt format is still readable. A separate text importer requires human review before changing rules. An interactive, reproducible substitution test makes the failure visible.

## Lifecycle and traceability

Stage names below map the endpoints and criteria in the brief. The six intermediate labels are a working interpretation. Each ID is a real Git commit. Inspect with git show and the path listed.

| Stage | Work, decision and check | Evidence |
| --- | --- | --- |
| Understand | Inspected the existing app, checked competing tools and isolated the shared-computer error. Distinguished an engineering hypothesis from user evidence. | caf677b, eaeafd9 · docs/01-understand.md, docs/04-handoff.md |
| Plan | Preserve exact minimum proof, support trusted v1 receipts and separate technical fit from byte identity. Set acceptance cases before the second build. | 1d03f8d, eaeafd9 · docs/02-plan.md, AGENTS.md |
| Build | Wrote the portable checker and batch classifier, two uncompressed PNG specimens, explicit instruction grammar and interactive routes. | 5aa4c73, 4a8713e, 12b5555 · src/handoff.js, src/specimen.js, src/ruletext.js, src/app.js |
| Test | Compared the optimizer to exhaustive oracles. Inflated the exported PNGs independently with Node zlib. Exercised the actual downloaded checker in a separate browser context. | bd38663, 3f723c8 · tests/solver.test.js, tests/transfer.mjs |
| Debug | Fixed overflowing candidate masks and stale source handling in v1. Reproduced an accessible-name mismatch on the source control and removed the overriding label in v2. Corrected runner incompatibility with Playwright. | b8cfc74, 43f9e8c on public main, 9b3f8c3, 6376bb0 · tests/accessibility.mjs |
| Review | Audited how untrusted labels enter HTML, bounded file count and total bytes, kept private photos out of the checker and added a digest-specific script policy for the standalone release. | 7dc337d, 5aa4c73, 6376bb0 · docs/03-review.md, tests/handoff.test.js, scripts/release.mjs |
| Ship | Retained the first tag and built a single-file second release, a separately downloadable evidence record and a 1080p replay. | v1.0.0, v2.0.0 · scripts/release.mjs, scripts/demo.mjs |
| Automate | CI runs on pushes, pull requests and dispatch. One command repeats tests and benchmarks. A second command recreates a captioned demonstration with the real UI. | 0a8560f, 6376bb0, 8ecfd64 · .github/workflows/verify.yml, package.json |

## Codex use and reasoning-effort discipline

**Observed.** This work used Codex based on GPT-6. The session exposed no selectable reasoning-effort level, per-call effort report, alternate-model run record or reliable token and cost breakdown. The three inherited foundation commits through b703d99 do not identify their model settings. No high/medium/low setting, model switch or token saving is claimed. This is an artifact-based record, not a native model telemetry export.

| Problem | How effort was allocated | Observable outcome |
| --- | --- | --- |
| Product direction | Used web research to check whether resizing and rule recognition already existed. Concentrated design work on the handoff failure. | Sourced alternatives and explicit limits in docs/04-handoff.md |
| Exactness | Used Codex to reason about the lower bound and counterexamples. Assigned repetitive comparisons to deterministic JS. | 300 random partition comparisons and 300 cover comparisons against exhaustive oracles |
| Failure reproduction | Designed equal-byte portraits using stored RGB scanlines. Used the browser encoder and an independent Node decoder as checks. | 70,210 differing raw RGB channel values in the captured local run |
| Quality and iteration | Read diagnostics, reproduced issues, made targeted edits and reran checks. Used a scripted browser for regression and axe-core for accessibility. | One initial label mismatch and zero automated findings in five rescanned views |
| Delivery | Used browser controls for GitHub publishing when local Git transport was unavailable. Kept the application offline and model-free at runtime. | Preserved v1 history, repeatable publication checks, testable ZIP and HTML |

The developer request was to improve a working submission after a critical judging review. Deliverables and dates are from real work. No fictional interviews, time savings, simulated model changes or backdated commits are included.

## Measurements and baselines

The handoff experiment used 24 image dimensions and two distinct fictional portraits per dimension. The four cases were correct, renamed correct, same-name substitution and renamed substitution. Ground truth comes from which source image generated each file. The target is exact copy recognition. A changed encoding is intentionally outside the positive class.

| Method | Accept correct | Accept wrong | Reject correct | Reject wrong |
| --- | ---: | ---: | ---: | ---: |
| Filename | 24 | 24 | 24 | 24 |
| Format, width, height and exact size | 48 | 48 | 0 | 0 |
| Both checks together | 24 | 24 | 24 | 24 |
| Trusted receipt and digest | 48 | 0 | 0 | 48 |

This is a deliberately difficult balanced fixture set. These counts are not estimates of everyday error rates. They do not demonstrate adversarial tamper resistance.

A separate 300-set planning comparison with seed 24601 included 1,837 fictional destinations. One file per destination requires 1,837 files. Greedy grouping gives 1,265 groups. Exact partitioning gives 1,252 groups, winning strictly in 13 cases. These are structural counts before encoding. The UI claims minimum only if the encoded files attain the bound.

## Reproduce

Run npm ci, npx playwright install --with-deps chromium and npm run verify with Node 20+ and unzip on Ubuntu 24.04. Run npm run demo with FFmpeg for the replay. The saved local test transcript uses Chromium 158.0.8127.0 through CHROME_PATH. Browser encoders can yield different JPEG byte lengths. The static HTML release can be opened directly in Chrome or Edge. See evidence/verification-v2.txt and evidence/benchmark.json. The original record is preserved in evidence/v1-record.md.

**Remaining evidence gaps.** No real applicant study, official acceptance check, physical phone test, or native effort export. The proposed study in docs/05-field-test.md explains how to collect consent-based feedback without private images. Eligibility, workshop date, deadline and any additional evidence format are controlled by the organizer.
