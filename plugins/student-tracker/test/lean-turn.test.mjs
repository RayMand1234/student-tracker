// A log turn that costs little: start lists no Entries, the lean read gives the card, Mind page and
// Evidence in one go, and one record-entry (Mind edits and the alert included) plans straight
// from that snapshot, with no line per listed document in the versions list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openStore, editMind } from '../lib/store.mjs';
import { runOperation } from '../lib/operations.mjs';
import { planOperation, readsFor } from '../lib/plan.mjs';
import { boot } from '../lib/boot.mjs';
import { NOW, seededRand, fixture, fetchReads, applyPlan, planDir } from './fixtures/plan-seam.mjs';

const MARK = '[פרט אישי — בתיק]';
const clock = { now: () => NOW, rand: seededRand(5) };

const entry = (noa, extra = '') => `--- entry
דיברתי עם נועה, שוב נתקעה שעה על באג בלי לשאול אף אחד. ההורים שלה מתגרשים.
--- evidence ${noa} talk 2026-10-30
+topics: דיבאג
דיברתי עם נועה, שוב נתקעה שעה על באג בלי לשאול אף אחד. ההורים שלה מתגרשים.
--- snapshot ${noa}
נתקעת לבד על באגים; הגירושים של ההורים מעיבים.
--- next-talk ${noa}
לברר מה עוצר אותה מלבקש עזרה | מה עבר לך בראש בשעה שנתקעת? | נתקעה לבד 3 פעמים
לשמוע איך היא מחזיקה בבית | איך עוברים עלייך הימים בבית? | ההורים מתגרשים — שיחה 30/10
--- mind ${noa}
+ דפוסים חוזרים: נתקעת על באג בלי לבקש עזרה — 3 פעמים (21/10, 28/10, 30/10)
+ אישי ורקע: ההורים מתגרשים — שיחה 30/10
${extra}`;

test('Mind edits add, drop and set bullets by section, and start a page that has none', () => {
  const page = editMind(null, 'נועה', ['+ דפוסים חוזרים: נתקעת בלי לבקש עזרה — 2 פעמים (21/10, 28/10)', '+ אישי ורקע: אחות לוחמת — 6/7', '= תמונה: חזקה בצוות, נסגרת כשקשה.']);
  assert.equal(page, '# נועה\n\n## דפוסים חוזרים\n- נתקעת בלי לבקש עזרה — 2 פעמים (21/10, 28/10)\n\n## אישי ורקע\n- אחות לוחמת — 6/7\n\n## תמונה\nחזקה בצוות, נסגרת כשקשה.');
  const counted = editMind(page, 'נועה', ['- דפוסים חוזרים: נתקעת בלי לבקש', '+ דפוסים חוזרים: נתקעת בלי לבקש עזרה — 3 פעמים (21/10, 28/10, 30/10)']);
  assert.match(counted, /## דפוסים חוזרים\n- נתקעת בלי לבקש עזרה — 3 פעמים \(21\/10, 28\/10, 30\/10\)\n\n## אישי ורקע\n- אחות לוחמת — 6\/7/);
  assert.equal(editMind(counted, 'נועה', []), counted, 'no edit leaves the page as it is');
  assert.doesNotMatch(editMind(page, 'נועה', ['- אישי ורקע: אחות']), /אישי ורקע/, 'a section left empty goes');
  assert.throws(() => editMind(page, 'נועה', ['- דפוסים חוזרים: לא קיים']), /0 bullets of "דפוסים חוזרים" start with "לא קיים"[\s\S]*נתקעת/);
  assert.throws(() => editMind(page, 'נועה', ['just a line']), /a Mind edit is/);
});

test('the lean read gives the card, the Mind page and the Evidence with its personal parts back in place', () => {
  const { store, id } = fixture();
  const noa = id['נועה'];
  // An Entry of an earlier version, its personal sentence kept apart.
  store.recordEntry({
    text: 'דיברתי עם נועה על הפרויקט. אבא שלה בבית חולים.',
    evidence: [{ trainee: noa, kind: 'talk', date: '2026-10-28', excerpt: `דיברתי עם נועה על הפרויקט. ${MARK}`, topics: ['פרויקט'], sensitive: [{ category: 'family', excerpt: 'אבא שלה בבית חולים.' }] }],
  });
  const lean = store.readTrainee(noa, { lean: true });
  assert.deepEqual(Object.keys(lean), ['card', 'mind', 'evidence']);
  assert.equal(lean.mind, null);
  assert.deepEqual(lean.evidence.map(({ id: _, ...e }) => e), [{ kind: 'talk', date: '2026-10-28', excerpt: 'דיברתי עם נועה על הפרויקט. אבא שלה בבית חולים.', topics: ['פרויקט'], closes: [] }]);
  assert.deepEqual(store.readTrainee(noa, { lean: true, since: '2026-10-29' }).evidence, []);
});

test('record-entry edits the Mind page and brings the alert with it; a refused edit writes nothing', () => {
  const { dataDir, id } = fixture();
  const noa = id['נועה'];
  const store = openStore({ dataDir, ...clock });
  const r = runOperation(store, 'record-entry', { input: entry(noa, `--- alert ${noa}\nנתקעת בלי לבקש עזרה\n`) });
  assert.deepEqual([r.alert.kind, r.alert.name, r.alert.theme, r.more], ['pattern', 'נועה', 'נתקעת בלי לבקש עזרה', 0]);
  const { card, mind } = store.readTrainee(noa, { lean: true });
  assert.match(mind, /^# נועה\n\n## דפוסים חוזרים\n- נתקעת על באג בלי לבקש עזרה — 3 פעמים/);
  assert.match(mind, /## אישי ורקע\n- ההורים מתגרשים — שיחה 30\/10$/);
  assert.equal(card.snapshot.text, 'נתקעת לבד על באגים; הגירושים של ההורים מעיבים.', 'a personal detail is no reason to refuse a Snapshot');
  assert.equal(card.nextTalk.questions.length, 2);

  const before = store.readTrainee(noa).evidence.length;
  assert.throws(() => runOperation(store, 'record-entry', { input: entry(noa).replace('+ אישי ורקע: ההורים', '- אישי ורקע: אין כזה') }), /0 bullets of "אישי ורקע"/);
  assert.equal(store.readTrainee(noa).evidence.length, before, 'nothing written');
  assert.equal('alert' in runOperation(store, 'record-entry', { input: entry(noa).replace(/--- mind[\s\S]*$/, '') }), false, 'no alert block, no alert taken');
});

test('start gives the roster without the cards, asks for no list of Entries, and takes the alert only when asked', () => {
  const { dataDir, id } = fixture();
  const store = openStore({ dataDir, ...clock });
  store.recordEntry({ text: 'דיברתי עם נועה', evidence: [{ trainee: id['נועה'], kind: 'talk', date: '2026-10-29', excerpt: 'דיברתי עם נועה' }] });
  const plain = runOperation(store, 'start');
  assert.deepEqual(plain.team.find((t) => t.name === 'נועה'), { id: id['נועה'], name: 'נועה', active: true, lastTalk: '2026-10-29', status: null, evalStage: null });
  assert.equal('alert' in plain, false);
  const asked = runOperation(store, 'start', { alert: true });
  assert.deepEqual([asked.alert, asked.more], [null, 0], 'the Cycle started today: nothing is due yet');
  assert.ok(!readsFor({ op: 'start' }).some((r) => r.action === 'list' && r.collection === 'entries'), 'only the Entries left at writing are asked for');
});

// The versions list as the instructions have it: a line per read, and a version only for a get.
function leanVersions(file) {
  let get = false;
  const kept = fs.readFileSync(file, 'utf8').split('\n').filter((line) => {
    if (line.startsWith('{')) get = JSON.parse(line).action === 'get';
    return line.startsWith('{') || get || line.startsWith('next_cursor');
  });
  fs.writeFileSync(file, kept.join('\n'));
}

test('a log turn on the artifact backend: one round of reads, then record-entry plans straight from the snapshot', () => {
  const { dataDir, root, id } = fixture();
  const noa = id['נועה'];
  openStore({ dataDir, ...clock }).recordEntry({ text: 'נועה נתקעה על באג', evidence: [{ trainee: noa, kind: 'note', date: '2026-10-28', excerpt: 'נועה נתקעה על באג' }] });
  const reads = [...readsFor({ op: 'start' }), ...readsFor({ op: 'read-trainee', args: [noa], lean: true })];
  const s = fetchReads(root, reads);
  leanVersions(s.versions);
  const lean = planOperation({ snapshot: s.dir, versions: s.versions, out: planDir(), op: 'read-trainee', args: [noa], lean: true, now: () => NOW });
  assert.equal(lean.result.evidence.length, 1);
  assert.deepEqual(lean.batches, []);

  const plan = planOperation({ snapshot: s.dir, versions: s.versions, out: planDir(), op: 'record-entry', input: entry(noa, '--- alert\n'), ...clock });
  assert.equal(plan.batches.length, 1, 'the Entry, its records, the card, the Mind page and the alert mark go in one batch');
  assert.equal(plan.result.alert, null);
  applyPlan(root, plan.batches);
  const after = openStore({ dataDir }).readTrainee(noa, { lean: true });
  assert.equal(after.evidence.length, 2);
  assert.match(after.mind, /ההורים מתגרשים/);
  assert.equal(after.card.lastTalk, '2026-10-30');
});

test('the log route is printed whole by one boot call, with today\'s date and only the parts of the files it passes through', () => {
  const dir = fs.mkdtempSync(`${process.env.TEMP ?? '/tmp'}/st-boot-`);
  fs.writeFileSync(`${dir}/cycles.json`, JSON.stringify({ current: 'https://claude.ai/artifact/X', archived: [] }));
  const log = boot({ dataDir: dir, route: 'log' });
  assert.match(log, /^Route loaded: log\nToday: \d{4}-\d\d-\d\d \w+day$/m);
  for (const part of ['## Agent Assessments', '## Next-Talk lines', '## Editing', '`--- mind <tid>`']) assert.ok(log.includes(part), part);
  for (const rest of ['## Outside an Entry', '## Building pages', '"תדרג מחדש את X"', '<!-- more -->']) assert.ok(!log.includes(rest), rest);
  assert.ok(boot({ dataDir: dir, route: 'store/record' }).includes('## Outside an Entry'));
  assert.ok(boot({ dataDir: dir, route: 'assess' }).includes('"תדרג מחדש את X"'));
});
