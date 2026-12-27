# Engineering review

## Why the number in the badge is defensible

With eight destinations there are at most 255 nonempty subsets. Intersect allowed formats and inclusive width, height and byte intervals. Any successful collection of files induces a partition by assigning each destination to one passing file. Every block must have a nonempty intersection. Thus the minimum such partition size is a lower bound even for encoders we never try. For each remaining mask, take the first bit, try every compatible block containing it, and recurse on the difference. This considers every possible placement of that bit. The empty mask costs zero.

Encoded images can satisfy additional rules. Measure actual dimensions after decoding, sniff format, count bytes, and construct a coverage mask per file. The second recurrence removes all bits covered by a candidate. It allows overlapping sets. A full cover meeting the lower bound proves minimum count. Otherwise the result is only optimal within the tested catalogue. If a destination is unreachable, retain previews but disable the complete ZIP.

A smallest example where a tempting grouping fails has width ranges [1,2], [2,3], [3,4], [1,1]. Sharing width 2 between the first two leaves two incompatible singletons. Widths 1 and 3 suffice. See the final solver regression.

## Risks reviewed and decisions

- Mixed-up originals and stale outputs. An edit invalidates generation, revokes previews and disables export. Source replacement closes the prior bitmap. One in-progress canvas operation may finish. Cancellation is checked between attempts. Existing-file checks distinguish exact byte identity from satisfying the same technical constraints.
- Input ambiguity. Unique names and IDs, strict bounds and explicit decimal kB avoid ambiguous routing. Imported fields are allowlisted. User strings are escaped in markup. ZIP entry names are internal constants. CSV text fields beginning with formula markers receive an apostrophe.
- Confidentiality. The app uses no server APIs or persistent browser storage. A report may expose destinations and linkable image digests. Keep saved files private. Clear does not erase downloaded files or guarantee memory erasure.
- Overclaiming. The solver samples at most five dimension choices per window, ten JPEG qualities and PNG, up to 32 distinct windows plus singleton fallbacks. Very narrow byte windows can be missed. Dimensions cap at 2400 per axis. Inputs cap at 20 million bytes and 20 megapixels. Pixel checks happen after browser decode, so avoid untrusted decompression-heavy images. Browser versions can change encoded bytes.
- Quality. A technically valid low-quality JPEG, enlarged signature or white margin may fail manual inspection. Inspect previews. No face detection, DPI checks, content validation, cropping or official portal integration. Supply one master per session and separate photos from signatures.
- Validation gap. Chromium was tested locally. Safari, Firefox, physical phones and real admissions workflows were not tested. No interviews, time-saved estimates or worldwide novelty claims.
