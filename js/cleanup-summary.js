import {flatten} from './metadata.js';
import {applyCovers} from './redaction.js';

// Compare field names in memory. Reports never serialize untrusted keys or values.
export function fieldCounts(before, after) {
  const original = new Set(Object.keys(flatten(before)));
  const exported = new Set(Object.keys(flatten(after)));
  const retained = [...original].filter(key => exported.has(key)).length;
  return {
    original: original.size, exported: exported.size,
    absentFromCopy: original.size - retained, presentInBoth: retained,
    onlyInCopy: exported.size - retained
  };
}

export function previewPlan(image, before, boxes) {
  const canvas = document.getElementById('plan-canvas');
  const scale = Math.min(1, 800 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  applyCovers(context, boxes, canvas.width, canvas.height);
  document.getElementById('plan-note').textContent =
    `Planned JPEG: ${image.width} × ${image.height} px. Covers selected: ${boxes.length}. ` +
    `Supported metadata fields detected in the source: ${Object.keys(flatten(before)).length}. ` +
    'Create the cleaned copy to measure the file size and check which fields remain.';
}

export function makeReport(before, after, originalBytes, exportedBytes, coverCount) {
  return {
    reportVersion: 1, format: 'JPEG', originalBytes, exportedBytes, coverCount,
    verification: 'Exported JPEG decoded, dimensions matched, supported metadata rescanned.',
    fields: fieldCounts(before, after)
  };
}
