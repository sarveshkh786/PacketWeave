# Plan — architecture and acceptance criteria

1. Validate each requirement: unique label/id, supported format(s), nonnegative byte window, positive bounded pixel windows.
2. Intersect each subset. An empty format, dimension or size intersection proves members cannot share a variant. A feasible intersection is necessary, not sufficient.
3. Solve exact minimum partition via memoized bitmask DP; at most eight destinations. Reuse a candidate if it verifies all members.
4. Encode with contain/white padding (no crop/stretch), bounded dimension and JPEG-quality search, PNG support. Never artificially inflate bytes. Preserve originals. Decode each output and inspect magic bytes, actual dimensions and size.
5. Use exact set cover over verified candidate catalog. A full cover equal to the structural lower bound certifies optimal count; otherwise report best verified count with bounded-search disclaimer; partial outputs cannot be exported as a complete pack.
6. Present route matrix, why rules cannot share, image preview, bytes and dimensions; export ZIP with variant files, machine-readable receipt + CSV routing. Show human review for content.
7. Save non-sensitive rule sets manually via JSON import/export; no localStorage, uploads or background requests.
8. Reproducible tests, local runnable release and Git history; browser regression and CI.

## Acceptance
- Four demo rules produce two variants; one incompatible pair explains pixel conflict.
- Contradictory windows rejected before encoding, unsupported/corrupt/large files fail closed.
- Changing rule/image invalidates prior results. Clear clears private bytes from app state (downloaded files remain).
- Output blob independently checked. No failed or incomplete pack marked ready.
- Exact optimizer tested against exhaustive independent oracle; zip integrity and Chromium end-to-end exercise.
- Responsive desktop/mobile, keyboard usable; no network requests except static app serving.
