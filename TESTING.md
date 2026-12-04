# Verification record — 1 December 2026

## Executed and passed

`node tests/node-checks.mjs` ran successfully with Node.js 26.13.0. Checks use the same exifr configuration as the application, with independently specified expected values:

- Sample Make, Model, ISO, aperture, exposure and exact capture string.
- GPS zero coordinates are retained as real values, not mistaken for missing values.
- Missing timezone stays missing.
- JPEG dimensions 960 × 640.
- No-EXIF fixture contains no detected camera or GPS fields.
- All eight orientation fixtures have their independently assigned numeric EXIF tags.
- Corrupt, unsupported-content, oversized-dimension, oversized-file and empty inputs rejected.
- Real JPEG bytes accepted regardless of filename extension.

`python tests/make_fixtures.py` ran successfully with Pillow 13.0.0. It independently read the sample's numeric EXIF tags, verified the expected device/time/GPS and image size, and confirmed the no-EXIF fixture has no EXIF.

JavaScript syntax checks were run for the application and test modules. Static review confirmed that UI values use textContent, photos are not written to storage, and the application's only fetch is for the local demo image. Local worker imports are the only parser dependencies. CSP restricts network connections to the same origin. This is source-level evidence, not a browser network capture.

## Browser verification blocked in this environment

The static Node server started and printed its listening URL. The available in-app browser repeatedly failed to connect to loopback preview URLs; the alternate managed runtime was also unavailable. Therefore the following have NOT been verified here and should not be described as passed:

- Browser canvas output, output reinspection, download and opening the downloaded file.
- Visual orientation/mirroring and oriented dimensions after export.
- Sample challenge and repeated selection/reset through the rendered interface.
- Keyboard operation, actual mobile rendering and assistive-technology announcements.
- Browser network traffic during a complete workflow.
- Forced parser-timeout/export-failure UI behavior.

These workflows are implemented, but this environment could not certify the application end to end.

## Reproduce browser checks

1. Start the project with VS Code Live Server.
2. Open `tests/browser.html` through the same server. Wait for “Completed” and inspect every line; any FAIL needs investigation.
3. The browser suite checks the sample, no-EXIF case, actual exported bytes, and all eight EXIF orientations against independent red/green/blue/yellow corner arrangements. It checks JPEG segment markers independently of exifr for leftover APP1, APP13 and comment segments in exports. It also checks malformed/oversized inputs, actual download Blob decoding, challenge/results controls, a 390px iframe, hostile filenames, repeated selection and reset.
4. The resource check covers observed main-document resource URLs only. Open browser DevTools > Network and enable Preserve log. Perform sample, personal-file selection, clean and download. Expect static same-origin GET requests for application files and worker modules; no POST/PUT, remote requests or photo/metadata payloads. Worker imports can appear separately.
5. Manually download `cleaned-photo.jpg`, open it in an image viewer, and select that downloaded file in the app. It should decode, have intended orientation, and show no sample EXIF fields. Standard JFIF fields may remain.
6. Use only Tab, Shift+Tab, Space and Enter to operate Choose Photo, sample guesses, reveal, details, clean, download and reset. Focus must stay visible. Test at 390px and desktop width; inspect long metadata and filenames. Try reduced-motion settings and a screen reader's status announcements.
7. To exercise failures, temporarily block `parser-worker.js` in DevTools, then choose a JPEG. Expect an error rather than “Not found.” Restore the request before the next test. Interrupt worker loading during export to verify that download remains hidden on a failed scan.

The fixtures are synthetic and safe to share. Pillow is only needed to regenerate fixtures, and Node is only needed for optional development checks/server. Neither is an application dependency.

## Light theme and certificate update

Executed the existing Node metadata suite and `node tests/covers.mjs`. Both passed. The latter checks the practice certificate, opaque fill, empty cover list and cover coordinates at export resolution. Pillow independently decoded the 1000 × 650 practice JPEG and confirmed it has no EXIF. The packaging check verified control IDs, unique markup IDs, assets and ZIP integrity.

For an end-to-end check, open the practice certificate, cover its name, create a cleaned copy and inspect the downloaded JPEG. Undo the cover and confirm the previous download disappears until another export. Try the same flow using the percent inputs and Tab. Browser rendering and export remain unverified in this environment.

## Visible privacy review

Ran python tests/check-visible.py against the actual worker scripts using decoded image pixels. A plain gray image yielded zero findings. An independently generated QR code was located at its expected coordinates. Generated lettering and text on the bundled practice certificate were localized at their expected positions. Existing metadata and cover-coordinate tests passed. These are functional checks on synthetic images, not measured real-world precision or recall. Frontal-face accuracy and the new UI-to-download flow have not been verified in a browser.

## Audio, PDF and coordinate checks

Run `python tests/check-formats.py` with Node 22+, @napi-rs/canvas available to Node and Python packages Pillow, PyMuPDF and imageio-ffmpeg. The test generates synthetic tagged audio and a two-page PDF, runs the application's parser/renderer/exporter with a native canvas test adapter, and independently checks the result with PyMuPDF and FFmpeg. Verified a cropped, already-rotated page with an additional quarter turn, target cover pixels, unchanged second-page content, preserved physical dimensions, absent source text/metadata and identical decoded audio. Also checked normalized pointer coordinates at two display sizes and rejected changed audio payloads. These automated format and geometry tests do not establish full browser UI compatibility.
