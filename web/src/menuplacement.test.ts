import test from 'node:test';
import assert from 'node:assert';

const BOUNDS = { top: 50, bottom: 800, left: 12, right: 378 };
const MENU = { width: 320, height: 200 };
const GAP = 6;

const pillAt = (left: number, top: number, width = 100, height = 24) => ({
  left,
  right: left + width,
  top,
  bottom: top + height,
});

test('the menu opens below a centred pill, centred on it', () => {
  const result = MenuPlacement.compute({ anchor: pillAt(145, 50), bounds: BOUNDS, menu: MENU, gap: GAP });
  assert.deepStrictEqual(result, { side: 'below', left: 35, edge: 80, maxHeight: 720, originX: 160 });
});

test('a pill near the left edge keeps the menu on screen and grows from the pill', () => {
  const result = MenuPlacement.compute({ anchor: pillAt(12, 50), bounds: BOUNDS, menu: MENU, gap: GAP });
  assert.strictEqual(result.left, 12);
  assert.strictEqual(result.originX, 50);
});

test('a pill near the right edge keeps the menu on screen and grows from the pill', () => {
  const result = MenuPlacement.compute({ anchor: pillAt(278, 300), bounds: BOUNDS, menu: MENU, gap: GAP });
  assert.strictEqual(result.left, 58);
  assert.strictEqual(result.originX, 270);
});

test('a pill near the bottom opens the menu above it', () => {
  const result = MenuPlacement.compute({ anchor: pillAt(145, 700), bounds: BOUNDS, menu: MENU, gap: GAP });
  assert.strictEqual(result.side, 'above');
  assert.strictEqual(result.edge, 694);
  assert.strictEqual(result.maxHeight, 644);
});

test('the menu stays below when it fits even if there is more room above', () => {
  const result = MenuPlacement.compute({ anchor: pillAt(145, 500), bounds: BOUNDS, menu: MENU, gap: GAP });
  assert.strictEqual(result.side, 'below');
  assert.strictEqual(result.maxHeight, 270);
});

test('when neither side fits, the side with more room wins', () => {
  const tall = { width: 320, height: 1000 };
  assert.strictEqual(MenuPlacement.compute({ anchor: pillAt(145, 300), bounds: BOUNDS, menu: tall, gap: GAP }).side, 'below');
  assert.strictEqual(MenuPlacement.compute({ anchor: pillAt(145, 600), bounds: BOUNDS, menu: tall, gap: GAP }).side, 'above');
});

test('a menu wider than the bounds is narrowed to fit', () => {
  const result = MenuPlacement.compute({ anchor: pillAt(145, 50), bounds: BOUNDS, menu: { width: 500, height: 100 }, gap: GAP });
  assert.strictEqual(result.left, 12);
});
