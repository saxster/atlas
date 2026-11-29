// engine/sprite-strip.js — Pure-leaf distance-calibrated horizontal sprite-strip math & Canvas2D painter.
// Locks walk stride or rolling wheel angular displacement to frame index with zero foot-slip or wheel-slip.
// Zero Three.js dependencies.

function wrapIndex(raw, frameCount) {
  const n = Math.max(1, Math.floor(Number(frameCount) || 1));
  if (n <= 1) return 0;
  return ((Math.round(raw) % n) + n) % n;
}

/** Walk-cycle frame index locked to traveled distance / strideLengthPx (zero foot-slip). */
export function strideFrameIndex(distancePx, strideLengthPx, frameCount) {
  const stride = Number(strideLengthPx);
  if (!Number.isFinite(stride) || stride <= 0) return 0;
  const dist = Number(distancePx) || 0;
  return wrapIndex((dist / stride) * frameCount, frameCount);
}

/** Rolling-wheel frame index locked to arc distance / (2π * radiusPx) (zero slip). */
export function wheelFrameIndex(distancePx, radiusPx, frameCount) {
  const r = Number(radiusPx);
  if (!Number.isFinite(r) || r <= 0) return 0;
  const circumference = 2 * Math.PI * r;
  const dist = Number(distancePx) || 0;
  return wrapIndex((dist / circumference) * frameCount, frameCount);
}

/** Discrete pose-swap frame index clamped to [0, frameCount - 1]. */
export function poseSwapFrameIndex(poseIndex, frameCount) {
  const n = Math.max(1, Math.floor(Number(frameCount) || 1));
  const idx = Math.floor(Number(poseIndex) || 0);
  return Math.max(0, Math.min(n - 1, idx));
}

/** Computes source rectangle in a horizontal sprite strip for frameIndex. */
export function spriteSourceRect(frameIndex, frameWidth, frameHeight, frameCount) {
  const idx = wrapIndex(frameIndex, frameCount);
  return {
    sx: idx * frameWidth,
    sy: 0,
    sw: frameWidth,
    sh: frameHeight,
  };
}

/** Draws a single frame from a horizontal sprite strip onto a 2D canvas context. */
export function drawSpriteFrame(ctx, image, {
  frameIndex = 0,
  frameCount = 1,
  frameWidth = 128,
  frameHeight = 128,
  dx = 0,
  dy = 0,
  dw = frameWidth,
  dh = frameHeight,
} = {}) {
  if (!ctx || !image) return null;
  const rect = spriteSourceRect(frameIndex, frameWidth, frameHeight, frameCount);
  ctx.drawImage(image, rect.sx, rect.sy, rect.sw, rect.sh, dx, dy, dw, dh);
  return rect;
}
