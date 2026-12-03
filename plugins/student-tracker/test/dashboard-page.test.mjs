import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildDashboard } from '../scripts/build-dashboard.mjs';
import { archiveOf } from '../dashboard/derive.mjs';

const published = fs.readFileSync(new URL('../dashboard/index.html', import.meta.url), 'utf8');

test('the published page is built from the current sources (run `npm run build`)', () => {
  assert.equal(published, buildDashboard());
});

test('the page never reads raw Entries; the personal records it reads only for the open Trainee', () => {
  assert.doesNotMatch(published, /['"`]entries['"`/]/);
  assert.ok(published.includes("db.collection('sensitive').where('trainee', '==', tid)"));
});

test('the page makes no outside request: no link, script src or @import', () => {
  assert.doesNotMatch(published, /<link\b|<script[^>]*\bsrc=|@import|https?:\/\//);
});

test('the page has no <title>, so the publish title "מעקב חניכים · <Cycle>" names it', () => {
  assert.doesNotMatch(published, /<title>/i);
});

test('the page writes only its drafts (inbox/), never the record itself', () => {
  const writes = published.split('\n').filter((line) => /\.(set|update|delete|add|acquire)\(/.test(line));
  assert.ok(writes.length, 'the + button saves and deletes drafts');
  for (const line of writes) assert.match(line, /db\.collection\('inbox'\)/, line.trim());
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
