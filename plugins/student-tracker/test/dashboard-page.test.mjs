import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildDashboard } from '../scripts/build-dashboard.mjs';
import { archiveOf } from '../dashboard/derive.mjs';

const published = fs.readFileSync(new URL('../dashboard/index.html', import.meta.url), 'utf8');

test('the published page is built from the current sources (run `npm run build`)', () => {
  assert.equal(published, buildDashboard());
});

// The one record write the page makes: a Commander Rating from the sliders (writeRating).
const RATING_WRITES = [
  /db\.doc\(`entries\/\$\{eid\}`\)\.set\(/,
  /db\.doc\(`trainees\/\$\{tid\}\/evidence\/\$\{ev\}`\)\.set\(/,
  /db\.doc\(`trainees\/\$\{tid\}\/assessments\/\$\{as\}`\)\.set\(/,
  /db\.doc\(`trainees\/\$\{tid\}`\)\.update\(\{ skills \}\)/,
];
const ratingWrite = (line) => RATING_WRITES.some((re) => re.test(line));

test('the page never reads raw Entries (it only writes the one for a manual Rating); the personal records it reads only for the open Trainee', () => {
  assert.doesNotMatch(published.split('\n').filter((line) => !ratingWrite(line)).join('\n'), /['"`]entries['"`/]/);
  assert.ok(published.includes("db.collection('sensitive').where('trainee', '==', tid)"));
});

test('the page makes no outside request: no link, script src or @import', () => {
  assert.doesNotMatch(published, /<link\b|<script[^>]*\bsrc=|@import|https?:\/\//);
});

test('the page has no <title>, so the publish title "מעקב חניכים · <Cycle>" names it', () => {
  assert.doesNotMatch(published, /<title>/i);
});

test('the page writes only its drafts (inbox/) and a manual Rating (writeRating), nothing else of the record', () => {
  const writes = published.split('\n').filter((line) => /\.(set|update|delete|add|acquire)\(/.test(line));
  assert.ok(writes.length, 'the + button saves and deletes drafts');
  for (const line of writes) assert.ok(/db\.collection\('inbox'\)/.test(line) || ratingWrite(line), line.trim());
  assert.equal(writes.filter(ratingWrite).length, RATING_WRITES.length, 'the Rating is written as an Entry, Evidence, Assessment and card patch');
});

test('the + button types a draft anywhere and dictates only where the viewer can', () => {
  assert.match(published, /id="add-open"/);
  assert.match(published, /claude\.use\('dictation'\)/);
  assert.match(published, /status: 'new'/);
});

test('an archived Cycle\'s page says so: the read-only "מחזור בארכיון" banner', () => {
  assert.match(published, /מחזור בארכיון/);
});

test('an archived Cycle is shown frozen on the day it was archived; a live one is not archived', () => {
  assert.deepEqual(archiveOf({ name: 'הצהובים', archived: true, archivedAt: '2026-10-30T09:15:00+02:00' }), { day: '2026-10-30' });
  assert.deepEqual(archiveOf({ name: 'הצהובים', archived: true }), { day: null }, 'archived, day unknown');
  assert.equal(archiveOf({ name: 'הכתומים', archived: false }), null);
  assert.equal(archiveOf(undefined), null);
});

test('every section of the page is a dropdown, and one button opens or closes them all', () => {
  assert.match(published, /const sect = \(id, title, teaser, body/);
  assert.match(published, /data-all="open"/);
  assert.match(published, /data-all="close"/);
  // The overview's lanes, the panel and the Trainee page build their sections only through sect().
  for (const id of ["lane-", "part('next'", "part('skills'", "'f-next'", "'f-skills'", "'f-tests'", "'f-mind'", "'f-tl'"]) assert.ok(published.includes(id), id);
});

test('the page is built for a phone: no sideways scroll, 44px targets, a 16px base, a show-more timeline', () => {
  assert.match(published, /html, body \{ overflow-x: clip; \}/);
  assert.match(published, /\.chip \{ min-height: 44px;/);
  assert.match(published, /details\.sec > summary \{[^}]*min-height: 56px/);
  assert.match(published, /\.tile \{[^}]*min-height: 84px/);
  assert.match(published, /font-size: 16px; line-height: 1\.5;/);
  assert.match(published, /data-more="1"/);
  assert.doesNotMatch(published, /overflow-x: auto; overscroll-behavior-x: contain/, 'the lane no longer scrolls sideways');
});

test('a Trainee with a single test score still gets the tests section on their page', () => {
  assert.match(published, /const testsSect = \(p\) => \(p\.tests\.length\b/);
  assert.doesNotMatch(published, /p\.tests\.length < 2/);
});
