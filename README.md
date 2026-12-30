# Shrunken Head PDF

Make PDFs smaller in your web browser. They are compressed on your own device, so we never see your files.

You add PDFs from your device or Google Drive, compare three compression levels, and save the smaller copies.

The live app is at [shrunken.afterdarkdesigns.co.uk](https://shrunken.afterdarkdesigns.co.uk).

Google sign-in (Firebase) and Google Drive switch on once the settings in [SETUP-GOOGLE.md](SETUP-GOOGLE.md) are filled in. Without them, the app still compresses files from your device.

## Running it on your computer

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install      # download the libraries listed in package.json
npm run dev      # start a local development server
```

Then open the address it prints (usually http://localhost:5173).

Other commands:

- `npm run build` checks the TypeScript and builds the finished site into `dist/`.
- `npm run preview` serves that built site locally, to check it before deploying.
- `npm run lint` looks for common mistakes in the code.

## How it works

| Piece | What it does |
| --- | --- |
| **Vite** | The development server and build tool. It bundles the code into files a browser can load. |
| **React** | Builds the page out of components (`src/components/`). Each one is a function that returns what should appear on screen. |
| **TypeScript** | JavaScript with types, so mistakes like a misspelt property are caught before the code runs. |
| **Ghostscript (WebAssembly)** | Does the compression. Ghostscript is a C program; [`@okathira/ghostpdl-wasm`](https://www.npmjs.com/package/@okathira/ghostpdl-wasm) compiles it to WebAssembly so it runs in the browser. |
| **Web Worker** | `src/compress/gs.worker.ts` runs Ghostscript on a separate thread, so the page stays responsive while a file compresses. |
| **pdf.js** | Checks each file opens (and spots password protection) and draws the pages in the preview pane. |

The compression levels map to Ghostscript presets:

| Compression level | Ghostscript setting |
| --- | --- |
| Smallest file | `-dPDFSETTINGS=/screen` |
| Balanced | `-dPDFSETTINGS=/ebook` |
| Best quality | `-dPDFSETTINGS=/printer` |

**Convert to greyscale** (a tickbox per file, plus one for all files) remakes the three levels with Ghostscript's `-sColorConversionStrategy=Gray -dProcessColorModel=/DeviceGray`. Greyscale is on by default and can be turned off. The greyscale versions are made once for each file, then kept.

A compression level that saves less than 5% is labelled "Saves less than 5%" and cannot be chosen.

### Where things are

```
src/
  App.tsx                 the page: adding files, the file list, the preview
  state.ts                all app data and the actions that change it
  save.ts                 saving the smaller copies on the device
  compress/
    levels.ts             the three levels and size limits
    gs.worker.ts          the Web Worker that runs Ghostscript
    compressor.ts         sends files to the worker one at a time
  pdf/pdfjs.ts            pdf.js setup: opening and checking PDFs
  google/                 sign-in, Google Drive and feedback
  kit/                    shared pieces used in every After Dark Designs app
  components/             the pieces of the page
```

## Accessibility

The app aims for WCAG 2.2 AAA: 7:1 text contrast, everything usable by keyboard, a clear focus ring, 44px minimum button size, screen-reader labels, spoken updates when a file starts, finishes or fails, and no animation when your system asks for reduced motion.

## Limits

- Files over 50 MB show a "may take a few minutes" note.
- Files over 400 MB are refused, because the browser's WebAssembly memory (2 GB) can't hold the original and three compressed copies.
- Password-protected PDFs can't be compressed. Remove the password first.

## Licence

Shrunken Head PDF is free software under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0). If you run a modified version for other people over a network, you must offer them its source code.

It includes Ghostscript, Copyright © 2025 Artifex Software, Inc. All rights reserved. Ghostscript is licensed under the AGPL-3.0. pdf.js is licensed under the Apache License 2.0. See [NOTICE](NOTICE).
