// Shared board definition helper for parameterized 3-variant Byrne mathematical boards.
// Exposes variant 0 directly on the board object for backwards compatibility while attaching
// `variantCount` and `makeVariant(idx)` for live "New numbers" switching in engine/board.js.

export function pickPreset(presets, variantIndex = 0) {
  const list = Array.isArray(presets) && presets.length ? presets : [{}];
  const idx = ((Math.floor(Number(variantIndex) || 0) % list.length) + list.length) % list.length;
  return list[idx];
}

export function defineBoard(meta, buildVariant, variantCount = 3) {
  const count = Math.max(1, Math.floor(Number(variantCount) || 1));
  const base = buildVariant(0);
  return {
    ...meta,
    ...base,
    variantCount: count,
    makeVariant(index = 0) {
      const idx = ((Math.floor(Number(index) || 0) % count) + count) % count;
      return { ...meta, ...buildVariant(idx) };
    },
  };
}
