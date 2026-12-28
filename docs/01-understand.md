# Understand — problem and discovery
**Working title:** PacketWeave. **Decision:** image submissions (photos, signatures, scans), not PDFs or portal automation.

A student or job applicant often has one original image but several application websites that ask for inconsistent dimensions, formats and file sizes. Repeated crop/compress cycles make it easy to lose the original and upload the wrong variant. These are plausible personas and workflows, not claimed personal interviews.

## Desk research (27 December 2026)
- [Toolerwork India document upload guide](https://www.toolerwork.com/resources/india-document-upload-size-guide): requirements vary between forms; retain originals.
- [Lokd College scholarship instructions](https://www.lokdcollegeonline.co.in/upload/notice/1698997169Combined%20Merit%20Scholarship%20%20Minority%20Girls%E2%80%99%20Scholarship.pdf): examples of distinct photo and signature dimensions and limits.
- [Appliory document checker](https://www.appliory.tech/tool?template=scholarship): in-browser document rule checker; privacy and validation alone are not novel.
- [FormReady](https://formready.zooshan.com/make-file-compliant): generates and verifies a single compliant upload against a set of rules. Our different hypothesis: optimize reuse across destinations, explain incompatibilities, and export routing evidence.
- [ImageTo20KB](https://imageto20kb.in/blog/photo-upload-checklist-for-private-jobs-and-online-admissions/): checklist-driven compress/resize workflow.

Search did not establish absolute worldwide novelty. No competitor code, design, assets, or proprietary interface was copied. Demonstration portals are entirely fictitious.

## Hypothesis and evaluation
For one image needed by several destinations, merge compatible requirement windows, then encode and independently verify actual bytes. Minimize distinct generated variants rather than treating each destination independently. Success: 4 synthetic destinations needing only 2 distinct files, every actual file tested against assigned constraints, conflict explanations visible and a downloadable routing manifest. The separate-file baseline is explicitly a theoretical comparison, not measured user time saved.

**Scope:** Technical conformance only. Content (face framing, legibility, identity, official acceptance) requires humans. No sensitive input retained.
