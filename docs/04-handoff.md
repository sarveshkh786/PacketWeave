# The file that passes every rule

## Understand • 28 December 2026

An applicant prepares a photograph at home, then submits it on a shared computer. A sibling's file with the same name and dimensions is in Downloads. Another copy went through a chat app. A third was renamed. Which one belongs in each field? This is an engineering hypothesis and test scenario. No participant interviews have been conducted.

[UploadSahi](https://chromewebstore.google.com/detail/uploadsahi/ilbieehldnmmcnofgmenpaffppacagjk) describes detection and repair beside upload fields. [CorrectForm](https://correctform.in/tools/check-photo) describes exam-specific technical checks. [SarkariPixel](https://www.sarkaripixel.in/) covers batch resizing. These are descriptions from the vendors. There is no claim to have tested the products or established uniqueness.

Our test is different. After closing the original tab, can a second computer detect an otherwise valid substitution using only a trusted reference? A technical validator alone has insufficient information. The first release already hashed each output but compared a single candidate only with current, in-memory results.

## Plan

1. Treat a verified variant as the unit of reuse. One digest can cover several destinations. Recompute coverage for imported receipts. Reject unknown schemas, mismatched mappings, duplicate file IDs and contradictory claims.
2. Keep the trusted receipt separate from the images when possible. Include a small portable offline check page in each archive. A digest establishes byte equality to a reference. It cannot authenticate the issuer, establish identity, prove ownership, detect an untrustworthy reference, or judge readability.
3. Check a batch without relying on filenames. Show renamed, changed, duplicate, missing and extra items. Count distinct matches. All present plus any wrong file still needs attention. Bound bytes, count and asynchronous work. Clear any active private previews and release references on reset.
4. Make the error reproducible with two synthetic portraits and a real encoder. Demonstrate the false positive and repair in two actions. A typed-rule importer must reject uncertain text and require review before changing rules.
5. Evaluate on deterministic synthetic cases and compare filename, technical and digest checks. Test the actual downloaded offline checker after a fresh navigation. Exercise keyboard access, narrow screens, and network isolation. No claims about humans based on generated fixtures.
6. Preserve the previously published v1.0.0 commits. Development branches from its immutable tag because the execution workspace cannot fetch the published main branch. The remote CI change from 43f9e8c is mirrored locally. Reconcile against public main without a force push.
