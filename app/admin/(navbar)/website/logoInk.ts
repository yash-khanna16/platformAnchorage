// Turns any logo into a calm picture in one tone: black ink on clear ground, without its margins.
// The pages choose the tone (lighter ink by day, turned round at night), so logos of every colour
// stand together quietly.

export type Ink = { src: string; width: number; height: number };

const LARGEST = { width: 480, height: 160 };

/** null when nothing can be seen on the picture, or when it is one plain area. */
export async function logoInk(file: Blob): Promise<Ink | null> {
  const drawn = await draw(file);
  if (!drawn) return null;
  const { data, width, height } = drawn;
  const strength = strengthOf(data, width, height);
  const box = edges(strength, width, height);
  if (!box) return null;

  const ink = canvasOf(box.width, box.height);
  const picture = ink.context.createImageData(box.width, box.height);
  let covered = 0;
  for (let y = 0; y < box.height; y++) {
    for (let x = 0; x < box.width; x++) {
      const value = strength[(y + box.top) * width + x + box.left];
      picture.data[(y * box.width + x) * 4 + 3] = Math.round(value * 255);
      covered += value;
    }
  }
  if (covered / (box.width * box.height) > 0.97) return null;
  ink.context.putImageData(picture, 0, 0);

  const small = shrink(ink.canvas, Math.min(1, LARGEST.width / box.width, LARGEST.height / box.height));
  inFewTones(small);
  // Safari can't write WebP and makes a PNG of it.
  return { src: small.toDataURL("image/webp", 0.9), width: small.width, height: small.height };
}

// Sixteen strengths of ink look the same at this size, and the file is a third as heavy.
function inFewTones(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d") as CanvasRenderingContext2D;
  const picture = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let at = 3; at < picture.data.length; at += 4) picture.data[at] = Math.round(picture.data[at] / 17) * 17;
  context.putImageData(picture, 0, 0);
}

// Large enough that thin lines survive, small enough for an old phone.
async function draw(file: Blob) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const [own, high] = [image.naturalWidth, image.naturalHeight];
    // A drawing (SVG) can be drawn at any size, a photo gets no better when it grows.
    const scale = Math.min(1440 / own, 960 / high, file.type === "image/svg+xml" ? Infinity : 1);
    const [width, height] = [Math.round(own * scale), Math.round(high * scale)];
    const { context } = canvasOf(width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);
    return { data: context.getImageData(0, 0, width, height).data, width, height };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// How far every point is from the ground the logo stands on: 0 is ground, 1 is full ink.
function strengthOf(data: Uint8ClampedArray, width: number, height: number): Float32Array {
  const count = width * height;
  const ground = groundOf(data, width, height);
  const far = new Float32Array(count);
  const steps = new Uint32Array(256);
  for (let i = 0; i < count; i++) {
    const clear = 1 - data[i * 4 + 3] / 255;
    let sum = 0;
    for (let part = 0; part < 3; part++) {
      const away = (data[i * 4 + part] * (1 - clear) + ground[part] * clear - ground[part]) / 255;
      sum += away * away;
    }
    far[i] = Math.sqrt(sum / 3);
    steps[Math.min(255, Math.round(far[i] * 255))]++;
  }
  // Full ink is the tone that the strongest twentieth of the logo has, not one stray point.
  let seen = 0;
  for (let step = 21; step < 256; step++) seen += steps[step];
  let full = 255;
  for (let left = seen / 20; full > 21 && (left -= steps[full]) > 0; ) full--;
  for (let i = 0; i < count; i++) {
    const value = Math.min(1, far[i] / (full / 255));
    // The faint noise of a photo is ground, and light colours get enough ink to be read.
    far[i] = value < 0.1 ? 0 : Math.min(1, ((value - 0.1) / 0.9) ** 0.7);
  }
  return far;
}

// The colour the logo stands on. On clear ground that is white, or black for a logo made for dark
// pages: then its outline is light. On a filled ground it is the colour along the edge.
function groundOf(data: Uint8ClampedArray, width: number, height: number): number[] {
  const seen = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] >= 128;
  const edge: number[][] = [[], [], []];
  let [outline, light, border, filled] = [0, 0, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      const onEdge = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      if (onEdge) border++;
      if (!seen(x, y)) continue;
      if (onEdge) {
        filled++;
        edge.forEach((part, index) => part.push(data[at + index]));
      }
      if (seen(x - 1, y) && seen(x + 1, y) && seen(x, y - 1) && seen(x, y + 1)) continue;
      outline++;
      if (data[at] * 0.299 + data[at + 1] * 0.587 + data[at + 2] * 0.114 > 200) light++;
    }
  }
  if (filled > border * 0.9) return edge.map((part) => part.sort((one, other) => one - other)[part.length >> 1]);
  return light > outline / 2 ? [0, 0, 0] : [255, 255, 255];
}

function edges(strength: Float32Array, width: number, height: number) {
  let [left, right, top, bottom] = [width, -1, height, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (strength[y * width + x] < 0.2) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < left ? null : { left, top, width: right - left + 1, height: bottom - top + 1 };
}

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D };
}

// By halves, because one large step loses thin lines in some browsers.
function shrink(from: HTMLCanvasElement, scale: number): HTMLCanvasElement {
  const [width, height] = [Math.max(1, Math.round(from.width * scale)), Math.max(1, Math.round(from.height * scale))];
  let current = from;
  while (current.width / 2 > width) current = step(current, Math.ceil(current.width / 2), Math.ceil(current.height / 2));
  return current.width === width && current.height === height ? current : step(current, width, height);
}

function step(from: HTMLCanvasElement, width: number, height: number) {
  const { canvas, context } = canvasOf(width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(from, 0, 0, width, height);
  return canvas;
}
