// The link for the slide (the front door of SLAM the Game) is PUBLIC_URL of js/site/config.js plus /game/. The QR tool
// (tools/qr_slam.py) reads it there and writes docs/qr-slam.png and game/data/qr.js; the game's DOOR_LINK reads
// game/data/qr.js; docs/LAUNCH-LINK.md names it in words. They must be the
// same, and the picture must be a PNG of at least 1000 pixels. The read-back of the picture is in the tool
// (python3 tools/qr_slam.py --check): it needs OpenCV, which this test does not ask for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE } from '../js/site/config.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url));
const doc = read('docs/LAUNCH-LINK.md').toString();
const door = read('game/account/door.js').toString();
const tool = read('tools/qr_slam.py').toString();

test('the link for the slide is the public address of the config, in the doc, in the game and in the QR tool', () => {
  const inDoc = (doc.match(/\*\*The link:\*\* (\S+)/) || [])[1];
  assert.equal(inDoc, `${SITE.PUBLIC_URL}/game/`, 'docs/LAUNCH-LINK.md names PUBLIC_URL of js/site/config.js');
  assert.match(door, /const DOOR_LINK = window\.QR_URL;/, 'the game reads it from data/qr.js');
  assert.match(tool, /^LINK = public_url\(\) \+ "\/game\/"$/m, 'the QR tool reads it from the config');
  const page = read('game/index.html').toString();
  assert.ok(page.indexOf('data/qr.js') < page.indexOf('account/door.js'), 'data/qr.js loads before the front door reads it');
  assert.ok(read('docs/RELEASE.md').toString().includes(inDoc), 'docs/RELEASE.md names the same public link');
});

test('the QR code inside the game (Me, Share the game) holds the same link, and no retired address', () => {
  const qr = read('game/data/qr.js').toString();
  const inDoc = (doc.match(/\*\*The link:\*\* (\S+)/) || [])[1];
  assert.equal((qr.match(/window\.QR_URL = "([^"]+)"/) || [])[1], inDoc, 'game/data/qr.js');
  assert.doesNotMatch(qr, /claude\.ai/, 'not the retired copy');
  assert.match(qr, /viewBox="0 0 41 41"/, '33 modules and a white edge of 4 on each side');
  assert.match(tool, /def game\(\)/, 'the tool makes this file');
  const ui = read('game/screens/ui-sheets.js').toString(); // the sheets were in screens/ui.js until Dec 11 2026
  const sheet = ui.slice(ui.indexOf('function shareSheet'), ui.indexOf('function backupSheet'));
  assert.ok(sheet.length > 100, 'the Share sheet is found');
  assert.doesNotMatch(sheet, /claude\.ai|private|locked/, 'the sheet no longer speaks of a locked page');
  assert.match(sheet, /Point a phone camera at the code, or send the address\./);
});

test('docs/qr-slam.png is a square PNG, at least 1000 pixels wide, made by the tool', () => {
  const png = read('docs/qr-slam.png');
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'a PNG file');
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  assert.ok(w >= 1000, `width ${w}`);
  assert.equal(w, h, 'square');
  assert.match(tool, /QUIET = 4\b/, 'the white edge is 4 modules');
  assert.match(tool, /fill_color="black", back_color="white"/, 'dark on white');
  assert.match(tool, /docs", "qr-slam\.png"/, 'the tool writes this file');
});

test('the landing screen uses the shared blank FIRE sheet button, and has no second copy of the link', () => {
  assert.doesNotMatch(door, /docs\.google\.com/, 'the link is in game/features/firelink.js only');
  assert.match(door, /fireBlankButton\(\{ button: "door-sheet", line: "door-tiny" \}\)/);
});
