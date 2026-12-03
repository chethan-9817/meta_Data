# Photo Privacy Detective architecture

Photo Privacy Detective runs in a single browser tab. A static server delivers HTML, styles, JavaScript, sample images and the bundled exifr parser. When someone chooses a personal JPEG, the browser passes a local `File` to the application. Inspection, editing and export all happen on the device.

## From JPEG to download

```mermaid
flowchart TD
    input["Selected JPEG or bundled sample"] --> validate["Check bytes, dimensions and file size"]
    validate --> bitmap["Decode oriented pixels"]
    bitmap --> scan["Scan original in a worker"]
    scan --> cards["Show metadata findings"]
    cards --> export["Draw pixels to export canvas"]
    cards --> boxes["Add optional covers"]
    boxes --> export
    export --> blob["Encode a new JPEG"]
    blob --> verify["Validate, decode and rescan output"]
    verify -->|Success| download["Show comparison, preview and download"]
    verify -->|Failure| error["Show verification error"]
```

## Code map

| File or directory | Responsibility |
| --- | --- |
| `index.html`, `css/` | Define the inspection, editing and verification screens and their responsive light theme. |
| `js/app.js` | Handles file selection, drag and drop, samples, busy controls and the current download. Coordinates both scans. |
| `js/metadata.js` | Checks JPEG markers and resource limits, starts a worker per scan and groups returned tags for display. |
| `js/parser-worker.js`, `vendor/exifr/` | Run exifr in a module worker. Return grouped metadata or a parser error. |
| `js/redaction.js` | Records rectangle positions as percentages and paints opaque covers on the preview and export canvases. |
| `js/cleaner.js` | Uses `createImageBitmap` to apply image orientation, draws pixels and covers at full resolution, then requests a JPEG Blob at quality 0.92. |
| `js/ui.js` | Renders findings, explanations and a field-by-field comparison using text nodes. |
| `assets/`, `tests/` | Supply the sample photo, practice certificate, edge-case fixtures, automated checks and optional local server. |

## What happens to a practice certificate

1. The app loads the bundled certificate and follows the same validation and scan path as a selected photo. The validator checks the JPEG bytes before decoding and enforces limits of 15 MiB, 24 million pixels and 8,000 pixels per side.
2. The worker reads supported tags such as camera model, capture date and GPS. A successful scan can return none of those fields. The name printed on the certificate is still part of its pixels.
3. The user places a rectangle over the name. The editor stores its coordinates as percentages so a box drawn on a scaled preview covers the same area on the full-size export.
4. The cleaner draws the oriented image and any covers onto a fresh canvas and encodes the result. The original file stays available in its original form.
5. The app validates the new Blob, decodes it to check the displayed dimensions and scans that same Blob. The comparison includes fields detected in either file, including standard JPEG fields that may remain. The preview and download both point to this verified Blob.

## Failures and resource lifetime

- If a metadata worker fails or exceeds ten seconds, the app reports a scan error. A failed original scan disables cleaning. A failed export check leaves the download unavailable.
- Adding or undoing a cover invalidates the previous download. The user creates a fresh export to include the edit.
- Replacing or clearing a photo closes its bitmap and revokes the preview and download URLs. Each worker terminates after its scan or timeout.
- The verification checks supported metadata and image dimensions. The user reviews the exported preview to confirm that covers conceal every intended detail.

For setup and supported formats, see the [README](README.md). For the checks that exercise these paths, see the [testing guide](TESTING.md).

## Visible privacy review

After decoding, `js/visible-review.js` draws an oriented preview up to 960 pixels on its longest side and transfers its pixel buffer to a separate worker. `js/visible-worker.js` checks for frontal faces and a QR code using local jsfeat and jsQR bundles. `js/text-regions.js` groups contrasting strokes into candidate text lines. The worker returns region types and percentage coordinates. QR payloads stay inside the worker. A visual scan failure or 15-second timeout leaves manual review available.

The review numbers the regions on the preview. Choosing **Cover area** passes a rectangle to the existing cover editor. Only accepted or manually drawn covers are painted onto the exported JPEG.
