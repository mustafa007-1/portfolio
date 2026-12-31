// The page must not point at files that are missing, and the demo must say sensible things.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe } from '../js/describe.js';
import { parseDateTime, parseAmount } from '../js/parser.js';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const css = readFileSync(new URL('style.css', root), 'utf8');
const now = new Date('2026-12-17T10:00:00'); // a Thursday
const say = (sentence) => Object.fromEntries(describe(sentence, now, parseDateTime, parseAmount));

test('every file the page uses exists', () => {
  const used = [...html.matchAll(/(?:src|srcset|href)="((?:assets|js)\/[^"]+|style\.css)"/g), ...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
  for (const [, film] of html.matchAll(/data-film="(\w+)"/g)) used.push(`assets/${film}-ad.mp4`, `assets/${film}.webp`);
  assert.ok(used.length > 15);
  for (const file of used) assert.ok(existsSync(new URL(file, root)), file);
});

test('every script the page loads exists, and every 3D object has a shape', () => {
  const scene = readFileSync(new URL('js/scene.js', root), 'utf8');
  for (const name of ['main', 'scene', 'depth']) {
    const code = readFileSync(new URL(`js/${name}.js`, root), 'utf8');
    for (const [, file] of code.matchAll(/(?:from |import\()'(\.[^']+)'/g)) assert.ok(existsSync(new URL(file, new URL('js/', root))), file);
  }
  const { three } = JSON.parse(html.match(/<script type="importmap">(.+?)<\/script>/)[1]).imports;
  assert.ok(existsSync(new URL(three, root)));
  assert.ok(existsSync(new URL(html.match(/data-photo="([^"]+)"/)[1], root)));
  for (const [, thing] of html.matchAll(/data-thing="(\w+)"/g)) assert.ok(thing === 'portrait' || scene.includes(`  ${thing}() {`), thing);
});

test('every link inside the page has a target', () => {
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.match(html, new RegExp(`id="${id}"`), id);
});

test('people can reach me on WhatsApp, and no number or email is written on the page', () => {
  const main = readFileSync(new URL('js/main.js', root), 'utf8');
  assert.equal(html.match(/href="https:\/\/wa\.me\/923075367326"/g).length, 2);
  assert.match(main, /https:\/\/wa\.me\/923075367326/);
  assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), /\+?92[ -]?3\d\d|\b03\d\d[ -]?\d{7}/);
  assert.doesNotMatch(html + main, /mailto:|@gmail/);
  for (const [, icon] of html.matchAll(/<use href="#([^"]+)"/g)) assert.ok(html.includes(`<symbol id="${icon}"`), icon);
});

test('the demo explains a sentence', () => {
  assert.deepEqual(say('kal shaam 5 se 7 baje class'), { When: 'Tomorrow, Friday 18 December, 5:00 pm to 7:00 pm', What: 'class' });
  assert.deepEqual(say('har mahine ki 5 ko kiraya 25 hazar'), { When: 'Tuesday 5 January 2027', Repeats: 'Every month', Amount: 'Rs 25,000', What: 'kiraya' });
  assert.deepEqual(say('dhai ghante baad chai'), { When: 'Today, Thursday 17 December, 12:30 pm', What: 'chai' });
  assert.deepEqual(say('bijli ka bill sadhe teen hazar'), { Amount: 'Rs 3,500', What: 'bijli ka bill' });
  assert.ok('Nothing found' in say('salam'));
  assert.ok('Waiting' in say('  '));
});
