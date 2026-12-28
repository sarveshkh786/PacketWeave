# PacketWeave — contributor and agent contract

## Goal
Reduce repeated manual image preparation for multi-portal applications without uploading private files. Treat portal rules as user-supplied, never official guarantees.

## Navigation
- `src/solver.js`: pure constraint validation, intersections, partition and cover algorithms.
- `src/encode.js`: browser-only image inspection, transformation and verification.
- `src/archive.js`: deterministic uncompressed ZIP writer and manifest.
- `src/app.js`: UI state and safe rendering.
- `tests/`: Node tests and Chromium smoke tests.
- `docs/`, `evidence/`: decisions, measured results and provenance.

## Non-negotiable boundaries
No remote APIs, analytics, secrets, private documents, third-party scripts, or persistence of masters. Never silently crop or stretch, append fake bytes, mark an unverified output as compliant, or claim official acceptance. A shared variant is valid only when all numeric rules pass on its actual decoded blob. Separate theoretical optimum from encoder feasibility. Limit to eight requirements and bounded image sizes. No forged model/stage logs.

## Working agreement
Run `npm test` and `npm run test:browser` before release. Use small descriptive commits, document assumptions and update tests with changed behavior. Use high reasoning for constraint and privacy design, lower effort for routine formatting where selectable; record only observed model/effort metadata. Keep UI keyboard accessible, responsive and explicit about errors. No runtime dependencies.
