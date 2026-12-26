import assert from 'node:assert/strict';
import { VISUAL_CHAPTERS, chapterForArea, sealProgress, isMoonSealRestored, SEAL_COUNT } from '../src/story.js';

assert.equal(VISUAL_CHAPTERS.length, SEAL_COUNT);
assert.deepEqual(VISUAL_CHAPTERS.map((chapter) => chapter.sigil), ['sakura', 'snow', 'jade', 'flame']);
assert.equal(chapterForArea(0).sigil, 'sakura');
assert.equal(chapterForArea(4).sigil, chapterForArea(0).sigil);
assert.equal(chapterForArea(-1).sigil, chapterForArea(3).sigil);
assert.equal(sealProgress(0), 0);
assert.equal(sealProgress(3), 3);
assert.equal(sealProgress(4), 4);
assert.equal(sealProgress(9), 4);
assert.equal(isMoonSealRestored(3), false);
assert.equal(isMoonSealRestored(4), true);
console.log('story tests passed');
