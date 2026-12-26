import assert from 'node:assert/strict';
import { zoomForBladeCount } from '../src/zoom.js';

assert.equal(zoomForBladeCount(4), 1);
assert.ok(zoomForBladeCount(0) > zoomForBladeCount(4), 'losing the ring zooms inward');
assert.ok(zoomForBladeCount(20) < zoomForBladeCount(4), 'gaining blades eases outward');
assert.ok(zoomForBladeCount(60) < zoomForBladeCount(20));
assert.equal(zoomForBladeCount(100), 0.65, 'zoom-out is capped');
assert.equal(zoomForBladeCount(-4), 1.15, 'zoom-in is capped');
console.log('zoom tests passed');
