import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mergeConfig } from '../src/sim.js';

const config = JSON.parse(readFileSync(new URL('../game_config.json', import.meta.url), 'utf8'));
assert.equal(config.boss.time, 180, 'first arena has at least a three-minute boss lead-in');
assert.equal(config.boss.every, 240, 'later arenas last about four minutes before the next boss');
assert.equal(config.boss.awakenAfter, 45, 'the second boss form gets a visible recovery window');
assert.equal(mergeConfig({}).boss.time, config.boss.time);
assert.equal(mergeConfig({}).boss.every, config.boss.every);
assert.equal(mergeConfig({}).boss.awakenAfter, config.boss.awakenAfter);
console.log('round pacing tests passed');
