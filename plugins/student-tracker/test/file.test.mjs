// The dashboard's two views (the team home and one Trainee's page) and the timeline, as the
// derivation module hands them to the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  teamHome, traineePage, skillsView, testScores, mindSections, firstPattern, inlinePersonal, unmasked, nextTalkItem, cycleWeek,
  timeline, talkColor, DEFAULT_TALK, MARK,
} from '../dashboard/derive.mjs';

const SKILLS = JSON.parse(fs.readFileSync(new URL('../data/skills.json', import.meta.url), 'utf8'));
const PRESET = JSON.parse(fs.readFileSync(new URL('../data/preset.json', import.meta.url), 'utf8'));
const TODAY = '2026-10-06';

const card = (id, skills = {}, extra = {}) => ({
  id, name: id, active: true, left: null, status: null, evalStage: null, lastTalk: null,
  snapshot: null, items: [], followups: [], nextTalk: null, skills, ...extra,
});
const noa = card('t-1', {
  'learn.independence': { a: [['2026-09-03', 2, 'agent'], ['2026-09-20', 4, 'agent']], n: 2 },
  'impl.debugging': { a: [['2026-08-01', 3, 'agent'], ['2026-09-25', 1, 'commander']], n: 3 },
  'inter.teamwork': { a: [['2026-08-10', 4, 'agent']], n: 1 },
});
const MIND = '# נועה\nעודכן 30/10\n\n## דפוסים חוזרים\n- נתקעת בלי לבודד — 3 פעמים\n\n## אישי ורקע\n- (רגיש) אבא בבית חולים — 28/10\n- אחות בת 21\n\n## סתירות ושאלות פתוחות\n- ⚠ אמרה קל מול 3 שעות — לברר\n\n## ריק\n';

test('a Mind page becomes one card per section, with personal and open-contradiction bullets marked', () => {
  const s = mindSections(MIND);
  assert.deepEqual(s.map((x) => x.title), ['דפוסים חוזרים', 'אישי ורקע', 'סתירות ושאלות פתוחות']);
  assert.deepEqual(s[1].bullets, [
    { text: 'אבא בבית חולים — 28/10', personal: true, warn: false },
    { text: 'אחות בת 21', personal: false, warn: false },
  ]);
  assert.equal(s[2].bullets[0].warn, true);
  assert.equal(firstPattern(MIND), 'נתקעת בלי לבודד — 3 פעמים');
  assert.equal(firstPattern('# נועה\n\n## חוזקות\n- x'), null);
  assert.deepEqual(mindSections(null), []);
});

test('a personal sentence cut out of an old Evidence is put back where its marker stands', () => {
  const sensitive = [
    { id: 'e-1-10', record: 'evidence', in: 'e-1-1', excerpt: 'שלישי.', retracted: false },
    { id: 'e-1-2', record: 'evidence', in: 'e-1-1', excerpt: 'ההורים מתגרשים.', retracted: false },
    { id: 'e-1-3', record: 'evidence', in: 'e-1-1', excerpt: 'בוטל', retracted: true },
    { id: 'e-9-2', record: 'evidence', in: 'e-9-1', excerpt: 'של אחר', retracted: false },
    { id: 'f-2', record: 'followup', text: 'לבדוק איך בבית', retracted: false },
  ];
  assert.deepEqual(inlinePersonal(`דיברנו. ${MARK} ואז ${MARK}`, 'e-1-1', sensitive), [
    { text: 'דיברנו. ', personal: false }, { text: 'ההורים מתגרשים.', personal: true },
    { text: ' ואז ', personal: false }, { text: 'שלישי.', personal: true },
  ]);
  // One marker for two cut sentences shows both; a marker nothing resolves stays.
  assert.deepEqual(inlinePersonal(MARK, 'e-1-1', sensitive), [{ text: 'ההורים מתגרשים. שלישי.', personal: true }]);
  assert.deepEqual(inlinePersonal(`א ${MARK}`, 'e-2-1', sensitive), [{ text: 'א ', personal: false }, { text: MARK, personal: false }]);
  assert.deepEqual(inlinePersonal('בלי סימון', 'e-1-1', sensitive), [{ text: 'בלי סימון', personal: false }]);
  assert.deepEqual(unmasked({ id: 'f-2', text: MARK }, sensitive), { text: 'לבדוק איך בבית', personal: true });
  assert.deepEqual(unmasked({ id: 'f-3', text: MARK }, sensitive), { text: MARK, personal: false });
  assert.deepEqual(unmasked({ id: 'f-1', text: 'גלוי' }, sensitive), { text: 'גלוי', personal: false });
});

test('a next-Talk item splits into its goal, the question to ask and what it rests on; an old plain question stays whole', () => {
  assert.deepEqual(nextTalkItem('לבסס דיבאג | מה עשית אחרת? | נתקעה 3 פעמים'), { goal: 'לבסס דיבאג', question: 'מה עשית אחרת?', basis: 'נתקעה 3 פעמים' });
  assert.deepEqual(nextTalkItem('מטרה | שאלה'), { goal: 'מטרה', question: 'שאלה', basis: null });
  assert.deepEqual(nextTalkItem('איך הולך בצוות?'), { goal: null, question: 'איך הולך בצוות?', basis: null });
});

test('the Cycle week counts from the start date', () => {
  assert.equal(cycleWeek('2026-09-01', '2026-09-07'), 1);
  assert.equal(cycleWeek('2026-09-01', '2026-09-08'), 2);
  assert.equal(cycleWeek(undefined, TODAY), 1);
});

test('team home: Trainees by Talk urgency with Snapshot, first pattern and open Follow-ups; who had a Talk in the last 7 days', () => {
  const cards = [
    card('t-1', {}, { name: 'נועה', lastTalk: '2026-10-04', snapshot: { text: 'מתקדמת.' }, followups: [{ id: 'f-1', text: 'x', date: TODAY }], status: { value: 'good', by: 'agent', reason: 'r' } }),
    card('t-2', {}, { name: 'דני', lastTalk: '2026-09-29', evalStage: 'רף מקס' }),
    card('t-3', {}, { name: 'מאיה' }),
    card('t-4', {}, { name: 'יואב', active: false, left: { date: '2026-09-20' } }),
  ];
  const h = teamHome(cards, { talk: DEFAULT_TALK, today: TODAY, minds: { 't-1': MIND } });
  assert.deepEqual(h.cards.map((c) => [c.name, c.days]), [['מאיה', null], ['דני', 7], ['נועה', 2]]);
  assert.deepEqual(h.week, { done: 1, total: 3, missing: ['מאיה', 'דני'] });
  const n = h.cards[2];
  assert.deepEqual([n.snapshot, n.pattern, n.followups, n.status.label], ['מתקדמת.', 'נתקעת בלי לבודד — 3 פעמים', 1, 'במסלול']);
  assert.deepEqual(n.color, talkColor(2, DEFAULT_TALK));
  assert.deepEqual([h.cards[0].pattern, h.cards[1].evalStage], [null, 'רף מקס']);
  assert.deepEqual(h.left, ['יואב']);
});

test('Skills: only rated ones, per Stage with its mean and change vs 4 weeks ago; a summary; the rest counted as not rated', () => {
  const v = skillsView(noa, { skills: SKILLS, today: TODAY });
  assert.deepEqual(v.groups.map((g) => g.id), ['learn', 'impl', 'inter']);
  const [learn, impl, inter] = v.groups;
  assert.deepEqual(learn.rated.map((k) => [k.name, k.rating.score, k.rating.trend]), [['עצמאות', 4, 1]]);
  assert.deepEqual(learn.rated[0].earlier, [2]); // the Assessments before the one that is the Rating now
  // A Commander Rating still wins over a newer agent one: that newer score is not "earlier".
  const cmd = skillsView({ ...noa, skills: { ...noa.skills, 'learn.independence': { a: [['2026-09-01', 3, 'agent'], ['2026-09-03', 2, 'commander'], ['2026-09-20', 4, 'agent']], n: 3 } } }, { skills: SKILLS, today: TODAY });
  assert.deepEqual([cmd.groups[0].rated[0].rating.score, cmd.groups[0].rated[0].earlier], [2, [3]]);
  assert.deepEqual(v.coverage, { rated: 3, total: SKILLS.groups.flatMap((g) => g.skills).length, stale: 1 });
  assert.deepEqual([learn.mean, learn.delta], [4, 2]);
  assert.deepEqual([impl.mean, impl.delta], [1, -2]);
  assert.deepEqual([inter.mean, inter.delta, inter.rated[0].rating.stale], [4, 0, true]);
  assert.deepEqual(v.summary, { weakest: ['יכולות דיבאג'], strongest: ['עצמאות', 'עבודת צוות'], falling: ['יכולות דיבאג'] });
  const total = SKILLS.groups.flatMap((g) => g.skills).length;
  assert.equal(v.unrated.length, total - 3);
  // Nothing rated: no groups, no summary. A Stage first rated this month has no baseline.
  assert.deepEqual([skillsView(card('t-9'), { skills: SKILLS, today: TODAY }).groups, skillsView(card('t-9'), { skills: SKILLS, today: TODAY }).summary], [[], null]);
  assert.equal(skillsView(card('t-9', { 'plan.many-ideas': { a: [['2026-10-01', 3, 'agent']], n: 1 } }), { skills: SKILLS, today: TODAY }).groups[0].delta, null);
  // An archived Skill shows while rated and is not counted as missing; one the framework lacks shows as the marker.
  const skills = structuredClone(SKILLS);
  skills.groups[0].skills[0].archived = true;
  const odd = { ...noa, skills: { ...noa.skills, 'impl.c-zz99': { a: [['2026-10-01', 3, 'agent']], n: 1 } } };
  const w = skillsView(odd, { skills, today: TODAY });
  assert.equal(w.unrated.length, total - 4);
  assert.deepEqual(w.groups.at(-1).rated.map((k) => [k.name, k.rating.score]), [[MARK, 3]]);
});

test('Test scores: the scored, live Tests in date order', () => {
  const e = (id, date, extra) => ({ id, kind: 'test', date, excerpt: 'x', retracted: false, ...extra });
  assert.deepEqual(testScores([
    e('e-2', '2026-09-20', { test: 'City', score: 92 }), e('e-1', '2026-09-10', { test: 'FOV', score: '70' }),
    e('e-3', '2026-09-21', { test: 'DB1' }), e('e-4', '2026-09-22', { test: 'X', score: 50, retracted: true }),
    { id: 'e-5', kind: 'talk', date: '2026-09-23', score: 5, retracted: false },
  ]), [{ id: 'e-1', name: 'FOV', score: 70, date: '2026-09-10' }, { id: 'e-2', name: 'City', score: 92, date: '2026-09-20' }]);
  assert.deepEqual(testScores(null), []);
});

const pageOf = (c, extra = {}) => traineePage(c, { skills: SKILLS, preset: PRESET, teams: [], evidence: [], changes: [], today: TODAY, talk: DEFAULT_TALK, ...extra });

test('the Trainee page header: Status, evaluation tag, days-since-Talk colour, Snapshot, Project teams; no chip for one who left', () => {
  const p = pageOf({
    ...noa, name: 'נועה', lastTalk: '2026-10-01', evalStage: 'רף מקס',
    status: { value: 'concern', by: 'commander', reason: 'נכנסה לרף', at: '' },
    snapshot: { text: 'מתקדמת.', at: '2026-10-01T10:00:00+03:00' },
  }, { teams: [{ id: 'tm-1', project: 'padens', name: 'בנק א', members: ['t-1'] }, { id: 'tm-2', project: 'gone', name: 'זוג 3', members: ['t-1'] }, { id: 'tm-3', project: 'padens', name: 'אחר', members: ['t-2'] }] });
  assert.deepEqual([p.name, p.days, p.color, p.evalStage, p.left], ['נועה', 5, talkColor(5, DEFAULT_TALK), 'רף מקס', null]);
  assert.deepEqual(p.status, { value: 'concern', label: 'דורש טיפול', by: 'commander', reason: 'נכנסה לרף' });
  assert.equal(p.snapshot.text, 'מתקדמת.');
  assert.deepEqual(p.teams, [`${MARK} · זוג 3`, 'Padens · בנק א']);
  const g = pageOf(card('t-3', {}, { active: false, left: { date: '2026-09-20', how: 'transfer', reason: 'עבר מסלול' } }));
  assert.deepEqual([g.days, g.color, g.left], [null, null, { date: '2026-09-20', how: 'transfer', reason: 'עבר מסלול' }]);
});

test('the Trainee page: next-Talk items, Follow-ups and items in full (old masked ones resolved), the Mind, the timeline with personal parts inlined, Status history apart', () => {
  const sensitive = [
    { id: 'f-2', record: 'followup', text: 'לבדוק איך בבית', retracted: false },
    { id: 'i-3', record: 'item', text: 'לספר כשקשה', retracted: false },
    { id: 'e-1-2', record: 'evidence', in: 'e-1-1', excerpt: 'ההורים מתגרשים.', retracted: false },
  ];
  const p = pageOf({
    ...noa,
    nextTalk: { questions: ['מטרה | שאלה | בסיס', 'שאלה ישנה?'] },
    followups: [{ id: 'f-1', text: 'לבדוק את הרקורסיה', date: '2026-09-20' }, { id: 'f-2', text: MARK, date: '2026-09-21' }],
    items: [
      { id: 'i-1', kind: 'improve', text: 'לתכנן על דף', by: 'commander', date: '2026-09-10' },
      { id: 'i-2', kind: 'keep', text: 'שואלת שאלות', by: 'agent', date: '2026-09-11' },
      { id: 'i-3', kind: 'improve', text: MARK, by: 'agent', date: '2026-09-12' },
    ],
  }, {
    sensitive, mind: MIND,
    evidence: [{ id: 'e-1-1', kind: 'talk', date: '2026-09-10', excerpt: `דיברנו. ${MARK}`, at: '2026-09-10T10:00:00+03:00', retracted: false }],
    changes: [{ id: 'c-1', type: 'status', at: '2026-09-30T09:00:00+03:00', by: 'commander', from: null, to: 'watch', reason: 'שבוע בלי הגשות', retracted: false }],
  });
  assert.deepEqual(p.next, [{ goal: 'מטרה', question: 'שאלה', basis: 'בסיס' }, { goal: null, question: 'שאלה ישנה?', basis: null }]);
  assert.deepEqual(p.followups.map((f) => [f.text, f.personal, f.date]), [['לבדוק את הרקורסיה', false, '2026-09-20'], ['לבדוק איך בבית', true, '2026-09-21']]);
  assert.deepEqual(p.items.improve.map((i) => [i.text, i.by, i.personal]), [['לתכנן על דף', 'commander', false], ['לספר כשקשה', 'agent', true]]);
  assert.deepEqual(p.items.keep.map((i) => i.text), ['שואלת שאלות']);
  assert.equal(p.mind.length, 3);
  assert.deepEqual(p.timeline.entries.map((e) => [e.id, e.parts]), [['e-1-1', [{ text: 'דיברנו. ', personal: false }, { text: 'ההורים מתגרשים.', personal: true }]]]);
  assert.deepEqual(p.history.map((e) => [e.id, e.to, e.by]), [['c-1', 'במעקב', 'commander']]);
  // Still loading: unknown, not empty. No Mind page yet: null.
  const q = pageOf(noa, { evidence: null, changes: null, mind: undefined });
  assert.deepEqual([q.timeline, q.history, q.mind, q.tests], [null, null, undefined, []]);
  assert.equal(pageOf(noa, { mind: null }).mind, null);
});

const ev = (id, kind, date, excerpt, extra = {}) => ({ id, kind, date, excerpt, at: `${date}T10:00:00+03:00`, retracted: false, ...extra });
const change = (id, type, at, extra = {}) => ({ id, type, at, by: 'agent', retracted: false, ...extra });

test('the timeline: live Evidence and Status changes, newest first, with each kind\'s label', () => {
  const evidence = [
    ev('e-1-1', 'talk', '2026-09-10', 'דיברנו על הדיבאג'),
    ev('e-2-1', 'test', '2026-09-20', 'קיבלה 85 בתרץ', { test: 'Goldstar', score: 85, self: 'היה קל' }),
    ev('e-3-1', 'project-observation', '2026-09-25', 'מובילה בצוות', { project: 'padens' }),
    ev('e-4-1', 'code-review', '2026-09-26', 'קוד מסודר', { test: 'Goldstar' }),
    ev('e-5-1', 'note', '2026-09-27', 'בוטל', { retracted: true }),
    ev('e-6-1', 'project-observation', '2026-09-28', 'עבדה לבד', { project: 'gone' }),
  ];
  const changes = [
    change('e-3-5', 'status', '2026-09-25T12:00:00+03:00', { from: null, to: 'good', reason: 'מתקדמת' }),
    change('c-1', 'status', '2026-09-30T09:00:00+03:00', { by: 'commander', from: 'good', to: 'watch', reason: 'שבוע בלי הגשות' }),
    change('e-3-6', 'snapshot', '2026-09-25T12:00:00+03:00', { text: 'תמונה' }),
    change('e-4-5', 'status', '2026-09-26T12:00:00+03:00', { from: 'good', to: 'concern', reason: 'בוטל', retracted: true }),
  ];
  const t = timeline(evidence, changes, { preset: PRESET });
  assert.deepEqual(t.entries.map((e) => [e.id, e.date, e.label]), [
    ['c-1', '2026-09-30', 'שינוי סטטוס'],
    ['e-6-1', '2026-09-28', 'תצפית פרויקט'],
    ['e-4-1', '2026-09-26', 'סקד'],
    ['e-3-5', '2026-09-25', 'שינוי סטטוס'],
    ['e-3-1', '2026-09-25', 'תצפית פרויקט'],
    ['e-2-1', '2026-09-20', 'תרץ'],
    ['e-1-1', '2026-09-10', 'שיחה'],
  ]);
  const by = Object.fromEntries(t.entries.map((e) => [e.id, e]));
  assert.deepEqual([by['c-1'].text, by['c-1'].from, by['c-1'].to, by['c-1'].by], ['שבוע בלי הגשות', 'במסלול', 'במעקב', 'commander']);
  assert.deepEqual([by['e-3-5'].from, by['e-3-5'].to, by['e-3-5'].by], [null, 'במסלול', 'agent']);
  assert.equal(by['e-2-1'].text, 'קיבלה 85 בתרץ');
  assert.equal(by['e-2-1'].detail, 'Goldstar · 85 · לדבריו/ה: היה קל');
  assert.equal(by['e-4-1'].detail, 'Goldstar');
  assert.equal(by['e-3-1'].detail, 'Padens');
  assert.equal(by['e-6-1'].detail, MARK);
  assert.equal(by['e-1-1'].detail, null);
});

test('the timeline filters by kind; the chips list the kinds present, with counts', () => {
  const evidence = [ev('e-1-1', 'talk', '2026-09-10', 'א'), ev('e-2-1', 'talk', '2026-09-12', 'ב'), ev('e-3-1', 'goal', '2026-09-13', 'ג')];
  const changes = [change('c-1', 'status', '2026-09-30T09:00:00+03:00', { by: 'commander', from: null, to: 'good', reason: 'x' })];
  const all = timeline(evidence, changes, { preset: PRESET });
  assert.deepEqual(all.kinds, [{ kind: 'talk', label: 'שיחה', count: 2 }, { kind: 'goal', label: 'שאיפות', count: 1 }, { kind: 'status', label: 'שינוי סטטוס', count: 1 }]);
  assert.deepEqual(timeline(evidence, changes, { preset: PRESET, kind: 'talk' }).entries.map((e) => e.id), ['e-2-1', 'e-1-1']);
  assert.deepEqual(timeline(evidence, changes, { preset: PRESET, kind: 'status' }).entries.map((e) => e.id), ['c-1']);
  // A kind no longer present (its Evidence was retracted) shows everything rather than nothing.
  assert.equal(timeline(evidence, changes, { preset: PRESET, kind: 'test' }).entries.length, 4);
  // Not loaded yet: unknown, not empty. Changes still loading: the Evidence shows meanwhile.
  assert.equal(timeline(null, changes, { preset: PRESET }), null);
  assert.deepEqual(timeline(evidence, null, { preset: PRESET }).entries.map((e) => e.id), ['e-3-1', 'e-2-1', 'e-1-1']);
});
