# Photo Privacy Detective

Discover what your photos reveal. A college project built with HTML, CSS and vanilla JavaScript. It reads metadata inside a JPEG, explains it, creates a new JPEG from the pixels, then scans the actual exported file before enabling download.

## Run locally

With Git and Node.js installed, run these commands in PowerShell.

```powershell
git clone https://github.com/chethan-9817/meta_Data.git
cd meta_Data
node tests/serve.cjs
```

Open [Photo Privacy Detective](http://127.0.0.1:5501). Keep the terminal open while using the app and press Ctrl+C to stop the server. If you already have the project, run only the last command from its folder.

## Run in VS Code with Live Server

1. Clone this repository or download and extract its ZIP. Find the folder containing `index.html`.
2. In VS Code, choose **File > Open Folder** and select that folder.
3. Install **Live Server** by Ritwick Dey if you do not already have it.
4. Right-click `index.html` and select **Open with Live Server**.
5. Choose a JPEG or click **Try a sample**, make your guesses, then **Inspect sample & reveal**.
6. Click **Create cleaned copy**. Review the before/after table, then **Download cleaned copy**.

No npm install or build is needed. Opening the HTML by double-clicking is not supported: browsers restrict module workers and local file requests under file://.

## Project documentation

- [Architecture](ARCHITECTURE.md) explains the browser modules and follows one image from selection to verified download.
- [College project guide (PDF)](Photo-Privacy-Detective-Project-Guide.pdf) introduces the problem, technology stack and project workflow.
- [Testing guide](TESTING.md) describes the fixtures, browser checks and verification limits.

Run the two command-line test suites from the project folder with Node.js 26.

```powershell
node tests/node-checks.mjs
node tests/covers.mjs
```

While the local server is running, open the [browser test page](http://127.0.0.1:5501/tests/browser.html) to exercise the interface and canvas export.

## How it works

- HTML gives the page its headings, inputs, results and download control.
- CSS provides the responsive light layout with teal controls, visible keyboard focus and reduced-motion support.
- `js/app.js` coordinates the user flow and releases image resources on reset.
- `js/metadata.js` validates JPEG signatures and marker structure, checks size/dimensions before decoding, and starts a worker.
- `js/parser-worker.js` uses the locally supplied exifr parser. Heavy metadata work runs away from the main UI, with a 10-second timeout.
- `js/cleaner.js` decodes the JPEG with its recorded EXIF orientation and draws the oriented pixels to canvas. `toBlob()` produces a new JPEG at quality setting 0.92.
- `js/ui.js` displays values with `textContent`, so filenames and metadata cannot inject HTML.
- Verification decodes and validates the new Blob, checks dimensions, and parses it again. The table includes every detected field from either scan. Remaining format metadata is reported rather than hidden. If inspection fails, cleaning is disabled; if export verification fails, download is unavailable.

## Formats and limits

JPEG input and JPEG output only. Baseline and progressive JPEG are accepted. PNG, WebP, GIF, HEIC, RAW and unusual JPEG encodings are unsupported. Content is checked, so renaming a PNG to .jpg does not work; a real JPEG with an unusual filename can still work.

Limit: 15 MiB, 24 million pixels and 8,000 pixels per side. Images exceeding these limits must be resized externally. There is no automatic downscaling. EXIF orientations 5–8 swap the stored width and height to preserve intended display dimensions. JPEG does not support transparency; transparent formats are rejected rather than silently flattened.

Use a modern browser supporting module workers, createImageBitmap and canvas JPEG export. Browser decoding can tolerate some damaged compressed data: structural validation is a practical check, not a complete JPEG conformance proof.

## Privacy and limitations

Image contents stay inside the browser. The application has no uploads, analytics, remote fonts, maps, API calls or persistent photo storage. The sample and parser source are static local files. Object URLs and decoded bitmaps are released when replacing/clearing a photo. Parser workers are terminated after each scan or timeout. Busy controls prevent concurrent selections from mixing results.

EXIF, GPS, XMP, IPTC, ICC and JFIF fields supported by exifr are scanned. Proprietary MakerNotes, arbitrary JPEG comments, unknown tags, steganography and every possible hidden-data technique are outside the verification claim. An unknown/unsupported field is not proof that information is absent. Card “Not found” means none of that card's recognized fields was returned; the additional table exposes other supported fields. Parser failures are shown separately. Dates stay as stored strings and no timezone is invented.

JPEG re-encoding removes common embedded metadata by writing new pixels, but can change file size, compression artifacts, quality and color rendering. It is not byte-identical or lossless. Standard JPEG/JFIF format fields can remain. The original is untouched. Faces, signs, addresses and ID cards remain visible. Some sharing apps already remove metadata. No detected metadata does not guarantee anonymity.

## Sample and dependency attribution

The landscape is an original programmatically drawn illustration created for this project, not a personal photograph. `tests/make_fixtures.py` reproduces it using Pillow (development only). Synthetic data: Make **Demo Camera Co.**, Model **Detective One**, Software **Privacy Lab 1.0**, capture time **2025:01:15 10:30:00** with no timezone, ISO **200**, exposure **1/125 s**, aperture **f/2.8**, flash **off**, GPS **0° N, 0° E** (ocean, not a person's location). No password is included. These constants are independent of the browser parser and checked with Pillow's numeric EXIF tags.

Runtime dependency: **exifr 7.1.3**, Mike Kovarik, MIT license. Official source and current documentation: https://github.com/MikeKovarik/exifr . The complete source modules are vendored under `vendor/exifr` at commit `6cbf6e921688faf7723e1f2e0b9e672d1f0aa21c`; the original license is retained. No CDN is contacted at runtime. Source modules are used instead of a minified distribution so the dependency is locally available and inspectable. Documentation reviewed 1 December 2026, including `reviveValues`, `silentErrors`, segment options and worker usage.

See `TESTING.md` for executed checks and remaining verification limits.

## Shared certificates and visible covers

Choose **Try a practice certificate** to open a fictional JPEG with a visible name and ID. Its missing camera fields are expected. On any inspected JPEG, open **Cover visible details**. Drag over the information or enter position and size as percentages and choose **Add cover**. Undo removes the most recent box. Export after the last edit and inspect the output preview. Each cover is drawn on the full-size, oriented pixels before JPEG encoding. The app does not identify text or QR codes automatically.

## Review visible clues before posting

After a JPEG decodes, a local worker checks an oriented preview (up to 960 px on its longest side) for frontal faces, a QR code and horizontal text-like regions. Numbered outlines match the explanations in the review list. Choose **Cover area** to add an opaque cover to your export, or draw a larger box in the editor. Undo is available there. A suggestion by itself changes no pixels. Inspect the exported preview before sharing.

The scanner cannot identify people or determine the meaning of printed words. Names, signs, plates and document IDs are examples to look for inside possible text. Repeated textures can trigger a suggestion. Distant faces, small or rotated text, multiple codes, reflections and landmarks can be missed. Only the first decoded QR code is reported. The interface does not display, navigate to or retain QR payloads. Visual checks work independently of EXIF.

Local dependencies in vendor/visible are jsfeat and its BBF frontal-face cascade (inspirit/jsfeat, commit 4c7b336bbeeb26e6cd4cdf3c7d414abe273846f3, MIT) and jsQR (cozmo/jsQR, commit 8e6a036beafa7053dd44b1b76ac578d22b1b3311, Apache 2.0). License texts are bundled beside the scripts. Text-region grouping is implemented in js/text-regions.js.

## Cleanup plan and verification report

Open **Preview cleanup plan** to inspect the planned output dimensions and selected covers. After creating a cleaned copy, download the JSON verification report beside the JPEG. Counts are computed from both actual scans. A field present in both scans may have a different value. Editing a cover invalidates the previous report. The preview and report are browser-only adaptations inspired by the dry-run and JSON reporting workflows in [Metadata Cleaner](https://github.com/sandy-sp/metadata-cleaner).

## Audio and PDF workspace

Open **Clean an audio file or PDF document** on the home screen (or visit `/files.html`). Processing is local and limited to 20 MiB per file. Audio supports integer PCM WAV and standard Layer III MP3 frames. The cleaner rebuilds PCM WAV with its format and samples, or removes leading ID3v2 and trailing ID3v1 tags from MP3. It re-parses the exported bytes and compares the audio payload before offering a download. Unsupported layouts, including other trailing MP3 tag formats, are rejected. Speech and in-frame encoder data remain.

PDFs support up to 20 pages. Choose a page, drag or enter a cover, and use Rotate or Undo as needed. Covers use fractions of each displayed page. A clockwise turn maps a rectangle to (1 - top - height, left, height, width). The viewport honors the source crop and rotation. Export renders reviewed pages (up to 1,800 pixels on the longer edge), paints covers into the pixels, and writes a fresh image-only PDF. The copy loses searchability, digital signatures, attachments, interactive forms and accessibility structure. Review all pages for rendering differences. Password-protected PDFs are unsupported.

The verifier reopens the PDF, checks page count and dimensions, checks for supported document metadata and selectable text, renders every page and samples the center of sufficiently large covers. Standard document properties and XMP presence are inspected on input. Bundled renderer: Mozilla PDF.js 4.10.38 (Apache-2.0), in vendor/pdfjs, from the versioned cdnjs distribution. It runs locally with dynamic code evaluation disabled. The photo-specific detection tools remain available in the JPEG workspace.
