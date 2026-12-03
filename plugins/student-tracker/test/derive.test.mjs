// Dashboard derivation module. Expected colours are the anchor stops from the dashboard
// prototype (ticket 08), or hand-interpolated between two of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { talkColor, daysSince, talkCircles, groupTrend, teamSeries, overview, rhythm } from '../dashboard/derive.mjs';

const SKILLS = JSON.parse(fs.readFileSync(new URL('../data/skills.json', import.meta.url), 'utf8'));

const GREEN = 'hsl(140 55% 38%)';
const LIME = 'hsl(78 62% 42%)';
const AMBER = 'hsl(38 88% 48%)';
const RED = 'hsl(6 72% 46%)';
const DEEP = 'hsl(355 70% 30%)';
const DEFAULT = { target: 10, yellow: 10, red: 14 };
const EARLY = { target: 7, yellow: 10, red: 14 };

test('circle colour sits on its anchors: green at 0, lime at target, amber at yellow, red at +7, deep red from +14', () => {
  assert.equal(talkColor(0, EARLY).bg, GREEN);
  assert.equal(talkColor(7, EARLY).bg, LIME);
  assert.equal(talkColor(10, EARLY).bg, AMBER);
  assert.equal(talkColor(17, EARLY).bg, RED);
  assert.equal(talkColor(24, EARLY).bg, DEEP);
  assert.equal(talkColor(90, EARLY).bg, DEEP);
});

test('no Talk yet is the deepest red', () => {
  assert.equal(talkColor(null, DEFAULT).bg, DEEP);
});

test('when target and yellow threshold are the same day, amber wins there', () => {
  assert.equal(talkColor(10, DEFAULT).bg, AMBER);
  // halfway from green (140 55 38) to amber (38 88 48)
  assert.equal(talkColor(5, DEFAULT).bg, 'hsl(89 72% 43%)');
});

test('between red and deep red the hue wraps through 0 instead of sweeping back through green', () => {
  // 5/7 of the way from red (6 72 46) to deep red (-5 70 30)
  assert.equal(talkColor(22, DEFAULT).bg, 'hsl(358 71% 35%)');
});

test('the scale moves with the Commander’s settings', () => {
  const strict = { target: 5, yellow: 7, red: 10 };
  assert.equal(talkColor(5, strict).bg, LIME);
  assert.equal(talkColor(7, strict).bg, AMBER);
  assert.equal(talkColor(14, strict).bg, RED);
  assert.equal(talkColor(21, strict).bg, DEEP);
});

// WCAG 2 contrast, computed independently of the module.
function contrast(ink, bg) {
  const [h, s, l] = bg.match(/hsl\((\d+) (\d+)% (\d+)%\)/).slice(1).map(Number);
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const ch = (n) => { const k = (n + h / 30) % 12; return l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  const hex = ink.match(/[0-9a-f]{2}/gi).map((x) => parseInt(x, 16) / 255);
  const lum = ([r, g, b]) => [r, g, b].map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [lum(hex), lum([ch(0), ch(8), ch(4)])].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test('circle text keeps at least 4.5:1 contrast on every day of the scale', () => {
  for (const settings of [DEFAULT, EARLY]) {
    for (let d = 0; d <= 30; d++) {
      const { bg, ink } = talkColor(d, settings);
      assert.ok(contrast(ink, bg) >= 4.5, `day ${d}: ${ink} on ${bg} is ${contrast(ink, bg).toFixed(2)}:1`);
    }
  }
  assert.equal(talkColor(null, DEFAULT).ink, '#ffffff');
});

test('days since the last Talk count calendar days, across a clock change', () => {
  assert.equal(daysSince('2026-10-30', '2026-10-30'), 0);
  assert.equal(daysSince('2026-10-20', '2026-10-30'), 10);
  assert.equal(daysSince('2026-10-24', '2026-10-27'), 3); // Israel leaves summer time on 25/10
  assert.equal(daysSince(null, '2026-10-30'), null);
  assert.equal(daysSince('2026-10-31', '2026-10-30'), 0);
});

test('circles: one per active Trainee, reddest first, no-Talk first of all; those who left listed apart', () => {
  const cards = [
    { id: 't-a', name: 'נועה', active: true, lastTalk: '2026-10-28' },
    { id: 't-b', name: 'דני', active: true, lastTalk: '2026-10-10', evalStage: 'רף מקס' },
    { id: 't-c', name: 'מאיה', active: true, lastTalk: null },
    { id: 't-d', name: 'יואב', active: false, left: { date: '2026-10-01', reason: 'העברה' }, lastTalk: '2026-09-01' },
    { id: 't-e', name: 'אור', active: true, lastTalk: '2026-10-28' },
  ];
  const { circles, left } = talkCircles(cards, DEFAULT, '2026-10-30');

  assert.deepEqual(circles.map((c) => [c.name, c.days]), [['מאיה', null], ['דני', 20], ['אור', 2], ['נועה', 2]]);
  assert.equal(circles[0].color.bg, DEEP);
  assert.equal(circles[1].evalStage, 'רף מקס');
  assert.deepEqual(left, ['יואב']);
});

// Cycle starts Tue 2026-09-01; today Tue 2026-10-06 = week 6, so the week ends are 09-07 … 10-05, today.
const START = '2026-09-01';
const TODAY = '2026-10-06';
const person = (id, skills, extra = {}) => ({ id, name: id, active: true, left: null, status: null, evalStage: null, lastTalk: null, followups: [], nextTalk: null, skills, ...extra });

test('group trend: each group mean now, its mean at the last week ends, and the change across them', () => {
  const noa = person('t-1', {
    'learn.independence': { a: [['2026-09-03', 2, 'agent'], ['2026-09-20', 4, 'agent']], n: 2 },
    'impl.debugging': { a: [['2026-09-10', 3, 'agent'], ['2026-09-25', 1, 'commander']], n: 3 },
  });
  const t = groupTrend(noa, { skills: SKILLS, start: START, today: TODAY });
  assert.deepEqual(t.map((g) => g.id), ['learn', 'problem', 'plan', 'impl', 'inter']);
  assert.deepEqual(t[0].series, [2, 2, 4, 4, 4, 4]);
  assert.deepEqual([t[0].mean, t[0].change], [4, 2]);
  assert.deepEqual(t[3].series, [null, 3, 3, 1, 1, 1]);
  assert.deepEqual([t[3].mean, t[3].change], [1, -2]); // from the first rated week of the window
  assert.deepEqual([t[2].mean, t[2].change], [null, null]);
  // Only the last `weeks` weeks; a group first rated in the latest of them has no change yet.
  const late = person('t-2', { 'learn.depth': { a: [['2026-10-06', 3, 'agent']], n: 1 } });
  const l = groupTrend(late, { skills: SKILLS, start: START, today: TODAY, weeks: 2 })[0];
  assert.deepEqual([l.series, l.mean, l.change], [[null, 3], 3, null]);
});

test('team series: the Trainee and the active team per Cycle week, the 28-day change, and the team mean now', () => {
  const noa = person('t-1', { 'learn.independence': { a: [['2026-09-03', 2, 'agent'], ['2026-09-20', 4, 'agent']], n: 2 } });
  const dani = person('t-2', { 'learn.independence': { a: [['2026-09-10', 2, 'agent']], n: 1 } });
  const gone = person('t-3', { 'learn.independence': { a: [['2026-09-03', 5, 'agent']], n: 1 } }, { active: false, left: { date: '2026-09-10' } });
  const s = teamSeries(noa, { cards: [noa, dani, gone], skills: SKILLS, start: START, today: TODAY });
  assert.deepEqual(s.weeks, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(s.me, [2, 2, 4, 4, 4, 4]);
  assert.deepEqual(s.team, [2, 2, 3, 3, 3, 3]); // those who left are not in the team line
  assert.deepEqual(s.average, { now: 4, delta: 2, team: 3 }); // 2 on 09-08, 4 now
  // One who left still gets their own line, and nothing rated is null, not zero.
  const g = teamSeries(gone, { cards: [noa, gone], skills: SKILLS, start: START, today: TODAY });
  assert.deepEqual([g.me[0], g.average.delta], [5, 0]);
  assert.deepEqual(teamSeries(person('t-9', {}), { cards: [], skills: SKILLS, start: START, today: TODAY }).average, { now: null, delta: null, team: null });
});

test('overview: lanes by Status with a tile each, the header counts, those who left by name', () => {
  const st = (value) => ({ value, by: 'agent', reason: 'x', at: '' });
  const cards = [
    person('t-1', { 'learn.independence': { a: [['2026-09-03', 4, 'agent']], n: 1 } }, { name: 'נועה', status: st('good'), lastTalk: '2026-10-04', nextTalk: { questions: ['לבסס דיבאג | מה עשית אחרת? | נתקעה 3 פעמים'] } }),
    person('t-2', { 'learn.independence': { a: [['2026-09-03', 2, 'agent'], ['2026-10-01', 3, 'agent']], n: 2 } }, { name: 'דני', status: st('concern'), lastTalk: '2026-09-20', evalStage: 'רף מקס', nextTalk: { questions: ['מה קורה בצוות?'] } }),
    person('t-3', {}, { name: 'מאיה', status: st('concern'), lastTalk: null }),
    person('t-4', {}, { name: 'יואב', active: false, left: { date: '2026-09-10' } }),
  ];
  const o = overview(cards, { skills: SKILLS, start: START, today: TODAY, talk: DEFAULT });
  assert.deepEqual(o.lanes.map((l) => [l.key, l.label, l.tiles.map((t) => t.name)]), [
    ['concern', 'דורש טיפול', ['מאיה', 'דני']], // no Talk yet first, then the most days
    ['good', 'במסלול', ['נועה']],
  ]);
  const dani = o.lanes[0].tiles[1];
  assert.deepEqual([dani.days, dani.evalStage, dani.point, dani.avg, dani.delta], [16, 'רף מקס', 'מה קורה בצוות?', 3, 1]);
  assert.deepEqual(dani.stages.map((s) => [s.id, s.mean]), [['learn', 3], ['problem', null], ['plan', null], ['impl', null], ['inter', null]]);
  assert.equal(o.lanes[1].tiles[0].point, 'לבסס דיבאג'); // the first next-Talk goal, not its question
  assert.equal(o.lanes[0].tiles[0].point, null);
  assert.deepEqual([o.week, o.count, o.red, o.overdue, o.evaluating], [6, 3, 14, 2, 1]); // 16 days and no Talk yet are past 14
  assert.deepEqual(o.talks, { done: 1, total: 3, missing: ['מאיה', 'דני'] }); // main's "Talks this week"
  assert.deepEqual(o.team, { now: 3.5, delta: 0.5 }); // team mean of the rated; mean of the 28-day changes (0 and 1)
  assert.deepEqual(o.left, [{ id: 't-4', name: 'יואב' }]); // linked to their page
});

test('rhythm: Talks and other Evidence per Cycle week, the totals and the newest item', () => {
  const e = (id, kind, date) => ({ id, kind, date, retracted: false });
  const r = rhythm([
    e('e-1', 'talk', '2026-09-02'), e('e-2', 'note', '2026-09-03'), e('e-3', 'talk', '2026-09-09'),
    e('e-4', 'test', '2026-10-06'), e('e-5', 'goal', '2026-08-20'), // before the Cycle: week 1
    { ...e('e-6', 'talk', '2026-09-30'), retracted: true },
  ], { start: START, today: TODAY });
  assert.deepEqual(r.weeks.map((w) => [w.week, w.talks, w.other]), [[1, 1, 2], [2, 1, 0], [3, 0, 0], [4, 0, 0], [5, 0, 0], [6, 0, 1]]);
  assert.deepEqual([r.talks, r.total, r.last], [2, 5, { label: 'תרץ', date: '2026-10-06' }]);
  assert.equal(rhythm(null, { start: START, today: TODAY }), null);
  assert.equal(rhythm([], { start: START, today: TODAY }).last, null);
});
