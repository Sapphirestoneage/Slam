# vendor/read: the code that reads a picture of a paper

The SLAM app reads a picture of a pay stub, a W-2, a statement or a tax form on the person's own device
(`app/js/screens/docs/docs-photo.js`). These files are copies kept here so that nothing is fetched from another site.
The page loads them only when a picture is chosen. They are not changed. To update one, copy the same file from a
newer release of its npm package and run `node tools/e2e/csp.cjs` and `node tools/e2e/read_picture.cjs` on a picture.

| File | What it is | From (npm) | License |
|------|------------|------------|---------|
| `tesseract.esm.min.js` | Starts the reader and talks to its worker | tesseract.js 7.0.0, `dist/` | Apache-2.0 (`LICENSE-tesseract.js.md`) |
| `worker.min.js` | The worker the reading runs in | tesseract.js 7.0.0, `dist/` | Apache-2.0 (it bundles small MIT and BSD parts, named in its first lines) |
| `tesseract-core-simd-lstm.wasm.js` | The Tesseract reading engine, compiled (WebAssembly), for phones and computers from about 2021 on | tesseract.js-core 7.0.0 | Apache-2.0 (`LICENSE-tesseract.js-core.txt`) |
| `tesseract-core-lstm.wasm.js` | The same engine for an older device | tesseract.js-core 7.0.0 | Apache-2.0 |
| `eng.traineddata.gz` | What English print looks like (the `4.0.0_best_int` set) | @tesseract.js-data/eng 1.0.0 | Apache-2.0 (the tessdata project; the npm package is MIT) |
| `libheif-bundle.mjs` | Opens an iPhone HEIC picture in a browser that cannot | libheif-js 1.23.7, `libheif-wasm/` | LGPL-3.0 (`LICENSE-libheif-js.txt`, `LICENSE-libheif.txt`) |

Sizes: about 3.9 MB for each engine file (a device fetches one of the two), 2.95 MB for the English data, 0.18 MB
for the two tesseract.js files, 2.0 MB for the HEIC reader (fetched only for a HEIC file the browser cannot open).
