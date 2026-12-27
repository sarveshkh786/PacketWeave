# PacketWeave

**One image, every portal.** Prepare one photo, signature or scan for up to eight application forms. PacketWeave finds shared files, explains conflicting rules and checks whether the attachment you picked is the one you intended. Runs on your computer without an account or API key.

## Try the release

Download **PacketWeave.html** from the release and open it in Chrome or Edge. The demo runs offline. If starting from this repository, run `npm run release` with Node.js 20+ and open `dist/PacketWeave.html`. No install is needed to build. For module development use `npm start` and open http://127.0.0.1:4173.

## A 60-second demo

1. Start with the synthetic sunset. Four fictional portals collapse into two verified files. Follow the coloured connections and open **Why 2 files?** to see why one cannot work.
2. Preview the square file. White side margins preserve the full frame. Download the pack and extract it. The CSV names the correct attachment for each destination. The JSON receipt preserves exact constraints, file lengths and SHA-256 digests.
3. Rename the first JPEG. Use **Check an existing file against these rules**. PacketWeave recognises the bytes, reports which destinations pass and explains failures for the others.
4. Set the first destination’s maximum size to 0.001 kB. Observe the incomplete state and disabled ZIP. Reset the demo.
5. For a real application, choose **New set**, enter the first portal’s requirements, then add others. Click the sunset or drop your own image. Verify preview and rules before submission. **Save rules** keeps a reusable JSON file without image data.

## What makes this useful

A one-at-a-time resizer leaves the applicant to figure out reuse and remember which copy belongs where. PacketWeave solves that assignment explicitly. The demo reduces four separate exports to two. This is a synthetic comparison against making one file per destination. No user productivity claim is implied.

The **Proven minimum** badge appears only when verified files attain the exact lower bound. The encoder has a finite search budget. A missing match can reflect that budget. [Engineering review](docs/03-review.md) covers the proof, limits and trade-offs. All portals in the demo are fictional. Use current instructions and check identity, readability and framing yourself.

## Verify from source

On Ubuntu with Node 20+, npm and unzip, run the following commands.

```sh
npm ci
npx playwright install --with-deps chromium
npm run verify
```

The browser suite builds the standalone file and exercises it directly. Set CHROME_PATH to use a compatible local Chromium instead. GitHub Actions repeats these checks on pushes and pull requests and archives the tested HTML and checksum. Playwright is a development dependency only.

[Codex Evidence Pack](evidence/Codex-Evidence-Pack.md) · [Agent instructions](AGENTS.md) · [Discovery](docs/01-understand.md) · [Plan](docs/02-plan.md)
