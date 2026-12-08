import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { haloCanvasSize } from '../lib/halo-canvas-size.ts';

test('adaptive tiers resize the halo backing store without changing its CSS geometry', () => {
  const high = haloCanvasSize(1440, 900, 2, 1);
  const balanced = haloCanvasSize(1440, 900, 2, 0.84);
  const lightweight = haloCanvasSize(1440, 900, 2, 0.68);
  assert.deepEqual(high, { width: 2160, height: 1350 });
  assert.deepEqual(lightweight, { width: 1555, height: 972 });
  assert.ok(high.width * high.height > balanced.width * balanced.height);
  assert.ok(balanced.width * balanced.height > lightweight.width * lightweight.height);
  assert.deepEqual(haloCanvasSize(1440, 900, 2, 1), high);
});

test('a quality change invokes the existing canvas resize without rebuilding particles', () => {
  const source = readFileSync(new URL('../components/silver-particle-halo.tsx', import.meta.url), 'utf8');
  const dashboard = readFileSync(new URL('../components/mosaic-dashboard.tsx', import.meta.url), 'utf8');
  assert.match(source, /adaptiveScaleRef\.current = adaptiveScale\s+resizeRef\.current\?\.\(\)/);
  assert.match(source, /resizeRef\.current = resize/);
  assert.match(source, /resizeRef\.current = null/);
  assert.match(source, /haloCanvasSize\(width, height, window\.devicePixelRatio/);
  assert.match(dashboard, /<MemoHalo[^>]+adaptiveScale=\{Math\.min\(adaptiveQuality\.scale, graphicsMode === 'efficiency' \? 0\.68 : 1\)\}/);
});
