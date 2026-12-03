// Boxes use percentages so the preview and the full-resolution export line up.
export function applyCovers(context, boxes, width, height) {
  context.fillStyle = '#172420';
  for (const box of boxes) {
    const left = Math.floor(box.x * width / 100);
    const top = Math.floor(box.y * height / 100);
    const right = Math.ceil((box.x + box.width) * width / 100);
    const bottom = Math.ceil((box.y + box.height) * height / 100);
    context.fillRect(left, top, right - left, bottom - top);
  }
}

export function createEditor(onChange) {
  const canvas = document.getElementById('cover-canvas');
  const controls = document.getElementById('cover-controls');
  const undo = document.getElementById('undo-cover');
  const message = document.getElementById('cover-status');
  let bitmap, start, draft, boxes = [];

  function paint() {
    const context = canvas.getContext('2d');
    if (!bitmap) return;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    applyCovers(context, draft ? [...boxes, draft] : boxes, canvas.width, canvas.height);
  }
  function update() {
    undo.disabled = boxes.length === 0;
    message.textContent = boxes.length + (boxes.length === 1 ? ' cover' : ' covers') + ' applied.';
    paint();
    onChange();
  }
  function location(event) {
    const bounds = canvas.getBoundingClientRect();
    const percent = fraction => Math.max(0, Math.min(100, fraction * 100));
    return {x: percent((event.clientX - bounds.left) / bounds.width),
            y: percent((event.clientY - bounds.top) / bounds.height)};
  }
  canvas.onpointerdown = event => {
    if (!bitmap || controls.disabled || !event.isPrimary || event.button !== 0) return;
    start = location(event);
    canvas.setPointerCapture(event.pointerId);
  };
  function measure(event) {
    const end = location(event);
    return {x: Math.min(start.x,end.x), y: Math.min(start.y,end.y),
            width: Math.abs(start.x-end.x), height: Math.abs(start.y-end.y)};
  }
  canvas.onpointermove = event => {
    if (!start || !event.isPrimary) return;
    draft = measure(event);
    paint();
  };
  canvas.onpointerup = event => {
    if (!start || !event.isPrimary) return;
    const box = measure(event);
    if (box.width > 0 && box.height > 0) boxes.push(box);
    start = draft = null;
    update();
  };
  canvas.onpointercancel = () => { start = draft = null; paint(); };
  document.getElementById('add-cover').onclick = () => {
    const box = {};
    for (const key of ['x','y','width','height']) {
      const input = document.getElementById('cover-' + key);
      if (!input.reportValidity()) return;
      box[key] = input.valueAsNumber;
    }
    if (box.x + box.width > 100 || box.y + box.height > 100) {
      message.textContent = 'The box extends past the edge. Reduce its width or height.';
      return;
    }
    boxes.push(box);
    update();
  };
  undo.onclick = () => { boxes.pop(); update(); };
  return {
    cover(box) {
      if (!bitmap || controls.disabled) return;
      const {x,y,width,height}=box;
      boxes.push({x,y,width,height});
      update();
    },
    get boxes() { return boxes.slice(); },
    setImage(image) {
      bitmap = image;
      start = draft = null;
      boxes = [];
      const scale = image ? Math.min(1, 1000 / Math.max(image.width,image.height)) : 0;
      canvas.width = image ? Math.max(1, Math.round(image.width * scale)) : 0;
      canvas.height = image ? Math.max(1, Math.round(image.height * scale)) : 0;
      undo.disabled = true;
      message.textContent = '0 covers applied.';
      paint();
    }
  };
}
