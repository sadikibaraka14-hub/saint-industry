const CURSIVE_S =
  "M87.9 19.4 L86.9 18.7 L85.6 17.6 L83.9 16.2 L82.0 14.6 L79.9 12.9 L77.5 11.2 L75.0 9.9 L72.4 8.9 L69.7 8.0 L66.8 7.2 L63.8 6.6 L60.7 6.2 L57.5 6.0 L54.4 6.0 L51.3 6.2 L48.1 6.7 L44.9 7.3 L41.6 8.2 L38.4 9.3 L35.3 10.7 L32.3 12.4 L29.5 14.4 L26.8 16.7 L24.4 19.1 L22.2 21.7 L20.2 24.3 L18.4 26.9 L16.9 29.6 L15.7 32.4 L14.7 35.3 L13.9 38.4 L13.6 41.6 L13.6 44.9 L14.2 48.4 L15.4 51.8 L17.1 54.8 L19.0 57.5 L21.3 59.8 L23.7 61.9 L26.3 63.8 L29.2 65.4 L32.6 66.8 L36.1 67.8 L39.3 68.5 L42.3 68.9 L45.0 69.3 L47.3 69.7 L49.6 70.2 L52.4 70.9 L55.2 71.5 L57.9 72.1 L60.3 72.8 L62.3 73.3 L63.7 73.9 L64.7 74.3 L65.7 75.0 L66.7 75.8 L67.6 76.6 L68.2 77.4 L68.7 78.1 L69.1 78.5 L69.3 78.8 L69.4 79.6 L69.4 80.7 L69.1 82.1 L68.7 83.5 L68.1 84.8 L67.4 86.1 L66.5 87.2 L65.1 88.5 L63.2 89.9 L61.0 91.2 L58.6 92.4 L56.2 93.5 L53.8 94.3 L51.5 94.9 L49.0 95.3 L46.3 95.5 L43.5 95.5 L40.7 95.4 L38.0 95.1 L35.6 94.7 L33.4 94.1 L31.2 92.9 L29.0 91.4 L26.9 89.7 L25.0 88.0 L23.3 86.6 L22.0 85.5 L18.0 90.5 L19.2 91.4 L20.8 92.8 L22.8 94.6 L25.1 96.5 L27.7 98.3 L30.4 100.1 L33.1 101.6 L36.1 102.8 L39.1 103.7 L42.4 104.5 L45.7 105.1 L49.1 105.5 L52.5 105.6 L55.9 105.4 L59.3 104.9 L62.7 104.1 L66.1 103.1 L69.4 101.8 L72.5 100.3 L75.5 98.5 L78.2 96.4 L80.6 93.9 L82.6 91.2 L84.2 88.3 L85.5 85.2 L86.4 82.0 L86.8 78.6 L86.6 75.1 L85.8 71.7 L84.6 68.6 L83.0 65.7 L81.0 63.0 L78.8 60.5 L76.2 58.3 L73.1 56.2 L69.8 54.6 L66.6 53.3 L63.4 52.3 L60.3 51.4 L57.5 50.7 L54.8 49.9 L51.7 49.1 L48.5 48.5 L45.5 48.0 L43.0 47.6 L40.9 47.2 L39.4 46.8 L38.5 46.4 L37.4 45.9 L36.3 45.1 L35.3 44.4 L34.5 43.8 L34.0 43.2 L33.7 42.9 L33.6 42.8 L33.4 42.5 L33.2 41.9 L33.2 40.9 L33.3 39.7 L33.5 38.4 L33.9 37.0 L34.4 35.5 L35.2 33.8 L36.2 31.9 L37.5 30.0 L38.8 28.2 L40.3 26.5 L41.7 25.0 L43.1 23.8 L44.8 22.6 L46.8 21.5 L49.0 20.5 L51.3 19.6 L53.7 18.8 L56.0 18.2 L58.2 17.7 L60.5 17.4 L63.0 17.2 L65.4 17.2 L67.9 17.3 L70.2 17.6 L72.3 17.9 L74.2 18.3 L76.1 19.0 L78.1 20.0 L79.9 21.2 L81.5 22.5 L83.0 23.7 L84.1 24.6 Z";

const BLOCK_A = "M118 96 L146 22 H164 L192 96 H174 L168 78 H142 L136 96 Z M147 64 H163 L155 40 Z";
const BLOCK_I = "M206 22 H224 V96 H206 Z";
const BLOCK_N = "M238 96 V22 H256 L286 70 V22 H304 V96 H286 L256 48 V96 Z";
const BLOCK_T = "M318 22 H392 V38 H364 V96 H346 V38 H318 Z";

export const SAINT_WORDMARK_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 408 120" role="img" aria-label="Saint">
  <g fill="currentColor" transform="translate(4 6)">
    <path d="${CURSIVE_S}"/>
    <path fill-rule="evenodd" d="${BLOCK_A}"/>
    <path d="${BLOCK_I}"/>
    <path d="${BLOCK_N}"/>
    <path d="${BLOCK_T}"/>
  </g>
</svg>
`.trim();

export function saintWordmarkMarkup(): string {
  return SAINT_WORDMARK_SVG;
}

export function mountSaintWordmark(target: HTMLElement): void {
  target.replaceChildren();
  const wrap = document.createElement("span");
  wrap.className = "saint-wordmark";
  const parsed = new DOMParser().parseFromString(SAINT_WORDMARK_SVG, "image/svg+xml");
  const svg = parsed.documentElement;
  if (svg) wrap.append(document.importNode(svg, true));
  target.append(wrap);
}

export function drawSaintWordmark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color = "#d2e0f0",
): void {
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  const scale = Math.min(width / 408, height / 120);
  ctx.translate((width - 408 * scale) / 2, (height - 120 * scale) / 2);
  ctx.scale(scale, scale);
  ctx.translate(4, 6);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(CURSIVE_S));
  ctx.fill(new Path2D(BLOCK_A), "evenodd");
  ctx.fill(new Path2D(BLOCK_I));
  ctx.fill(new Path2D(BLOCK_N));
  ctx.fill(new Path2D(BLOCK_T));
  ctx.restore();
}

export function saintLogoTexture(width = 1024, height = 300): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) drawSaintWordmark(ctx, width, height, "#e8f1fa");
  return canvas;
}

export function saintCoinTexture(size = 256): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(size * 0.38, size * 0.32, size * 0.08, size * 0.5, size * 0.5, size * 0.5);
  gradient.addColorStop(0, "#d2e0f0");
  gradient.addColorStop(0.45, "#8d97a4");
  gradient.addColorStop(1, "#363c46");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = size * 0.035;
  ctx.stroke();
  const mark = document.createElement("canvas");
  mark.width = size;
  mark.height = size;
  const markCtx = mark.getContext("2d");
  if (markCtx) {
    drawSaintWordmark(markCtx, size, size, "#121418");
    ctx.drawImage(mark, size * 0.08, size * 0.36, size * 0.84, size * 0.28);
  }
  return canvas;
}