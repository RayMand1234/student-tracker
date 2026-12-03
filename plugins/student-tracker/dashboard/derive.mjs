// Pure derivation module of the dashboard page: every view computes from these, nothing else.
// No imports and only `export function` / `export const`, so the build can inline it in the page.

// Talk circle colour, anchored on the Commander's Talk settings `talk` = {target, yellow} (ticket 08): green at 0 days, lime at
// the target, amber at the yellow threshold, red at yellow + 7, deep red from yellow + 14.
// [day, hue, saturation %, lightness %]
export function talkStops({ target, yellow }) {
  const stops = [[0, 140, 55, 38]];
  if (target > 0 && target < yellow) stops.push([target, 78, 62, 42]); // lime only if it comes first
  stops.push([yellow, 38, 88, 48], [yellow + 7, 6, 72, 46], [yellow + 14, 355, 70, 30]);
  return stops;
}

// `days` null = no Talk yet = the deepest red.
export function talkColor(days, talk) {
  const stops = talkStops(talk);
  const last = stops.at(-1)[0];
  const x = days === null ? last : Math.min(Math.max(days, 0), last);
  let i = 0;
  while (i < stops.length - 2 && x > stops[i + 1][0]) i++;
  const [a, b] = [stops[i], stops[i + 1]];
  const f = (x - a[0]) / (b[0] - a[0]);
  // Red (6) to deep red (355) goes down through 0, not back through green.
  const hb = b[1] - a[1] > 180 ? b[1] - 360 : b[1];
  const h = (Math.round(a[1] + (hb - a[1]) * f) + 360) % 360;
  const s = Math.round(a[2] + (b[2] - a[2]) * f);
  const l = Math.round(a[3] + (b[3] - a[3]) * f);
  return { bg: `hsl(${h} ${s}% ${l}%)`, ink: inkOn(h, s, l) };
}

// White or black text, whichever contrasts more with the circle (WCAG 2 luminance).
// Pure black: near-black misses 4.5:1 on the orange around yellow + 5.
function inkOn(h, s, l) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    return l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  const lin = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const bg = lum(channel(0), channel(8), channel(4));
  return 1.05 / (bg + 0.05) >= (bg + 0.05) / 0.05 ? '#ffffff' : '#000000';
}

// Whole calendar days between two YYYY-MM-DD dates (never negative). null when no Talk yet.
export function daysSince(date, today) {
  if (!date) return null;
  const utc = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  return Math.max(0, Math.round((utc(today) - utc(date)) / 86_400_000));
}

// Main page: one circle per active Trainee, reddest first (no Talk yet first of all, then most
// days, then by name); Trainees who left only by name.
export function talkCircles(cards, talk, today) {
  const circles = cards.filter(isActive).map((c) => {
    const days = daysSince(c.lastTalk, today);
    return { id: c.id, name: c.name, days, evalStage: c.evalStage ?? null, color: talkColor(days, talk) };
  });
  circles.sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity) || a.name.localeCompare(b.name, 'he'));
  const left = cards.filter((c) => !isActive(c)).map((c) => c.name);
  return { circles, left };
}

// The colour bar under the title: 0 → deep red, a tick at each distinct anchor.
export function talkScale(talk) {
  const stops = talkStops(talk);
  const max = stops.at(-1)[0];
  const gradient = Array.from({ length: 11 }, (_, i) => talkColor((i / 10) * max, talk).bg);
  return { max, ticks: stops.map((s) => s[0]), gradient };
}

// A Skill's Rating on `today`, from its card entry `skill` = {a: [[date, score, author], …], n}
// (the counting Assessments, oldest first) — the rule of ticket 05, as the agent applies it:
// the latest Commander Assessment if there is one, else the latest agent one; null = unrated.
// Trend = sign of now − 28 days earlier (null when unrated then); stale = older than 42 days.
export function rating(skill, today) {
  const now = ratingAt(skill?.a ?? [], today);
  if (!now) return null;
  const then = ratingAt(skill.a, shiftDate(today, -28));
  return {
    ...now,
    trend: then ? Math.sign(now.score - then.score) : null,
    stale: daysSince(now.date, today) > 42,
    n: skill.n,
  };
}

// The Rating as of the end of `day`: on equal dates the later in the list (written last) wins.
function ratingAt(list, day) {
  const known = list.filter(([date, , author]) => date <= day && author !== 'trainee');
  const commander = known.filter(([, , author]) => author === 'commander');
  const pick = (commander.length ? commander : known).at(-1);
  return pick ? { date: pick[0], score: pick[1], author: pick[2] } : null;
}

// `day` (YYYY-MM-DD) moved by `days` calendar days.
export function shiftDate(day, days) {
  const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + days));
  return d.toISOString().slice(0, 10);
}

// What stands in a public text where a sensitive sentence was cut out; also shown for any id
// the page can't resolve (it never reads the sensitive records).
export const MARK = '[פרט אישי — בתיק]';

export const STATUS_LABELS = { good: 'במסלול', watch: 'במעקב', concern: 'דורש טיפול' };

// An archived Cycle (`meta/cycle`) as {day: the day it was archived, or null if unknown}: its
// page is read-only and shown as it was that day. null for a live Cycle.
export function archiveOf(cycle) {
  if (cycle?.archived !== true) return null;
  return { day: (cycle.archivedAt ?? '').slice(0, 10) || null };
}

// The Talk settings a Cycle starts with, until the Commander changes them.
export const DEFAULT_TALK = { target: 10, yellow: 10, red: 14 };

// What the overview's inline panel shows for one Trainee (ticket 08's window, now under the lane):
// from the card plus `skills` (meta/skills), `preset` (meta/preset, for Project names), `start` (the
// Cycle start), `teams`, and the Trainee's public `evidence` and `changes` (null while they load).
export function traineeWindow(card, { skills, preset, start, teams = [], evidence, changes, today, talk }) {
  const days = daysSince(card.lastTalk, today);
  const project = (id) => preset?.projects?.find((p) => p.id === id)?.name ?? MARK;
  const live = evidence ? evidence.filter((e) => e.retracted === false) : null;
  const latest = (kind) => (live ? live.filter((e) => e.kind === kind).sort(byDayDesc)[0]?.excerpt ?? null : null);
  return {
    id: card.id,
    name: card.name,
    color: talkColor(days, talk),
    days,
    evalStage: card.evalStage ?? null,
    snapshot: card.snapshot ?? null,
    status: statusOf(card),
    stages: groupTrend(card, { skills, start, today }),
    details: {
      lastTalk: card.lastTalk ? { date: card.lastTalk, days } : null,
      teams: teams.filter((t) => (t.members ?? []).includes(card.id))
        .map((t) => `${project(t.project)} · ${t.name}`)
        .sort((a, b) => a.localeCompare(b, 'he')),
      goal: latest('goal'),
      background: latest('background'),
      evidence: live ? { count: live.length, last: [...live].sort(byDayDesc)[0]?.date ?? null } : null,
      discipline: disciplineOf(card, live),
    },
    next: nextOf(card),
    items: { improve: itemsOf(card, 'improve'), keep: itemsOf(card, 'keep') },
    recent: timeline(evidence, changes, { preset })?.entries.slice(0, 3) ?? null,
  };
}

// The points for the next Talk: open Follow-ups word-for-word, then the suggested questions.
function nextOf(card) {
  return [
    ...(card.followups ?? []).map((f) => ({ kind: 'followup', text: f.text, date: f.date })),
    ...(card.nextTalk?.questions ?? []).map((q) => ({ kind: 'question', text: q })),
  ];
}

const itemsOf = (card, kind) => (card.items ?? []).filter((i) => i.kind === kind).map(({ text, by }) => ({ text, by }));

// Per Skill group (Stages, then Interpersonal): the mean Rating today, the mean at each of the last
// `weeks` Cycle week ends (oldest first, null = nothing rated yet), and the change across that window
// (null unless rated now and in an earlier week of it).
export function groupTrend(card, { skills, start, today, weeks = 6 }) {
  const ends = cycleWeeks(start, today).slice(-weeks).map((w) => w.end);
  return [...(skills?.groups ?? [])].sort((a, b) => a.order - b.order).map((g) => {
    const ids = g.skills.map((k) => k.id);
    const series = ends.map((day) => meanAt(card, ids, day));
    const mean = series.at(-1);
    const from = series.findIndex((v) => v !== null);
    return { id: g.id, name: g.name, mean, series, change: mean !== null && from >= 0 && from < series.length - 1 ? mean - series[from] : null };
  });
}

// The overview page: header counts and one lane per Status (those needing care first, no Status
// last), a tile per active Trainee, reddest first. A tile carries the Talk circle's data, the mean
// Rating per group, the overall mean with its change over 28 days, and the first point for the next
// Talk. Trainees who left only by name. Counts: Trainees at or past the red Talk threshold (none
// yet counts), those in an evaluation stage, and the team's mean and its mean change.
export function overview(cards, { skills, start, today, talk }) {
  const red = talk.red ?? DEFAULT_TALK.red;
  const all = (skills?.groups ?? []).flatMap((g) => g.skills.map((k) => k.id));
  const then = shiftDate(today, -28);
  const tile = (it) => {
    const c = cards.find((x) => x.id === it.id);
    const avg = meanAt(c, all, today);
    const was = meanAt(c, all, then);
    return {
      ...it,
      stages: groupTrend(c, { skills, start, today, weeks: 1 }).map(({ id, name, mean }) => ({ id, name, mean })),
      avg,
      delta: avg !== null && was !== null ? avg - was : null,
      point: nextOf(c)[0]?.text ?? null,
    };
  };
  const lanes = fileNav(cards, { today, talk }).filter((g) => g.key !== 'left')
    .map((g) => ({ key: g.key, label: STATUS_LABELS[g.key] ?? g.label, tiles: g.items.map(tile) }));
  const tiles = lanes.flatMap((l) => l.tiles);
  return {
    week: cycleWeeks(start, today).length,
    count: tiles.length,
    overdue: tiles.filter((t) => t.days === null || t.days >= red).length,
    red,
    evaluating: tiles.filter((t) => t.evalStage).length,
    team: { now: mean(tiles.map((t) => t.avg).filter((v) => v !== null)), delta: mean(tiles.map((t) => t.delta).filter((v) => v !== null)) },
    lanes,
    left: cards.filter((c) => !isActive(c)).map(({ id, name }) => ({ id, name })),
  };
}

// Per Cycle week: the Talks and the other Evidence dated in it (a date outside the Cycle counts in the
// nearest week), with the totals and the newest item. null while the Evidence loads.
export function rhythm(evidence, { start, today }) {
  if (!evidence) return null;
  const live = evidence.filter((e) => e.retracted === false);
  const from = cycleFrom(start, today);
  const weeks = cycleWeeks(start, today).map((w) => ({ week: w.week, talks: 0, other: 0 }));
  for (const e of live) weeks[Math.min(Math.floor(daysSince(from, e.date) / 7), weeks.length - 1)][e.kind === 'talk' ? 'talks' : 'other']++;
  const last = [...live].sort(byDayDesc)[0];
  return {
    weeks,
    talks: live.filter((e) => e.kind === 'talk').length,
    total: live.length,
    last: last ? { label: KIND_LABELS[last.kind] ?? last.kind, date: last.date } : null,
  };
}

// The Trainee's Disciplinary notes (the card's, oldest first), newest first; a note's treatment
// comes from its Evidence once that has loaded. null when there are none.
function disciplineOf(card, live) {
  const list = [...(card.discipline ?? [])].reverse()
    .map((d) => ({ ...d, treatment: live?.find((e) => e.id === d.id)?.treatment ?? null }));
  return list.length ? { count: list.length, last: list[0], list } : null;
}

const statusOf = ({ status: s }) => (s ? { value: s.value, label: STATUS_LABELS[s.value] ?? s.value, by: s.by, reason: s.reason } : null);

// The Trainee file (ticket 08, level 3): everything it shows, from the card plus every card
// (`cards`, for the team line), `skills`, `preset`, `cycle` (meta/cycle, for
// the start date), and the Trainee's live public `evidence` and `changes` (null while loading).
// `kind` filters the timeline. A Trainee who left is read-only: no Talk chip.
export function traineeFile(card, { cards, skills, preset, cycle, evidence, changes, today, talk, kind }) {
  const left = isActive(card) ? null : card.left ?? { date: null };
  const days = left ? null : daysSince(card.lastTalk, today);
  const start = cycle?.start ?? today;
  const groups = [...(skills?.groups ?? [])].sort((a, b) => a.order - b.order);
  const row = (id, name) => {
    const s = card.skills?.[id];
    const r = rating(s, today);
    const list = (s?.a ?? []).filter(([, , by]) => by !== 'trainee');
    const now = r ? list.findLastIndex(([d, , by]) => d === r.date && by === r.author) : -1;
    // `earlier`: the scores of the Assessments before the current Rating's, oldest first (last four);
    // never newer ones, e.g. agent Assessments after a Commander Rating that still wins.
    const earlier = now >= 0 ? list.slice(0, now).slice(-4).map(([, v]) => v) : [];
    return { id, name, rating: r, history: s?.a ?? [], earlier, n: s?.n ?? 0 };
  };
  const shown = groups.map((g) => {
    const rows = g.skills.map((k) => row(k.id, k.name)).filter((k, i) => !g.skills[i].archived || k.rating);
    return { id: g.id, name: g.name, mean: mean(rows.filter((k) => k.rating).map((k) => k.rating.score)), skills: rows };
  });
  const known = new Set(groups.flatMap((g) => g.skills.map((k) => k.id)));
  const unknown = Object.keys(card.skills ?? {}).filter((id) => !known.has(id)).map((id) => row(id, MARK)).filter((k) => k.rating);
  if (unknown.length) shown.push({ id: null, name: MARK, mean: mean(unknown.map((k) => k.rating.score)), skills: unknown });
  return {
    id: card.id,
    name: card.name,
    left,
    days,
    color: left ? null : talkColor(days, talk),
    evalStage: card.evalStage ?? null,
    status: statusOf(card),
    lastTalk: card.lastTalk ?? null,
    snapshot: card.snapshot ?? null,
    start,
    growth: growth(card, { cards, skills, start, today }),
    items: { improve: itemsOf(card, 'improve'), keep: itemsOf(card, 'keep') },
    next: nextOf(card),
    skills: shown,
    rhythm: rhythm(evidence, { start, today }),
    timeline: timeline(evidence, changes, { preset, kind }),
  };
}

// Newest day first; on the same day, the higher id (written later) first.
function byDayDesc(a, b) {
  return (a.date < b.date ? 1 : a.date > b.date ? -1 : 0) || b.id.localeCompare(a.id, 'en', { numeric: true });
}

// Growth and trends (ticket 08): the card's counting Assessments replayed with the Rating rule at
// the end of each Cycle week (the last week ends today). A line value is the mean Rating over the
// Skills rated by then, per Stage / Interpersonal group and overall; the team line is the mean of
// the active Trainees' values (this one included when active). null = nothing rated yet.
export function growth(card, { cards, skills, start, today }) {
  const groups = [...(skills?.groups ?? [])].sort((a, b) => a.order - b.order);
  const weeks = cycleWeeks(start, today);
  const ids = (g) => g.skills.map((k) => k.id);
  const all = groups.flatMap(ids);
  const team = cards.filter(isActive);
  const lineOf = (c, these) => weeks.map((w) => meanAt(c, these, w.end));
  const teamOf = (these) => {
    const lines = team.map((c) => lineOf(c, these));
    return weeks.map((_, i) => mean(lines.map((l) => l[i]).filter((v) => v !== null)));
  };
  const overall = { me: lineOf(card, all), team: teamOf(all) };
  const then = shiftDate(today, -28);
  const now = meanAt(card, all, today);
  const was = meanAt(card, all, then);

  // Each rated Skill's Rating today against 28 days earlier (the Trend baseline).
  const rated = groups.flatMap((g) => g.skills.map((k) => {
    const list = card.skills?.[k.id]?.a ?? [];
    const r = rating(card.skills?.[k.id], today);
    const base = ratingAt(list, then);
    return r && { id: k.id, name: k.name, group: g.name, now: r.score, stale: r.stale, delta: base ? r.score - base.score : null };
  })).filter(Boolean);
  const movers = rated.filter((k) => k.delta)
    .map(({ id, name, group, delta, now: score }) => ({ id, name, group, delta, now: score }))
    .sort((a, b) => b.delta - a.delta);
  const first = overall.me.findIndex((v) => v !== null);
  const ratedIds = new Set(rated.map((k) => k.id));

  return {
    weeks,
    // `change`: this week's value against the first week with one ("since the Cycle started").
    groups: groups.map((g) => {
      const me = lineOf(card, ids(g));
      const from = me.find((v) => v !== null) ?? null;
      const last = me.at(-1);
      return { id: g.id, name: g.name, me, team: teamOf(ids(g)), now: last, change: from !== null && last !== null ? last - from : null };
    }),
    overall,
    average: { now, delta: now !== null && was !== null ? now - was : null, team: overall.team.at(-1) },
    moves: {
      rose: movers.filter((m) => m.delta > 0).length,
      fell: movers.filter((m) => m.delta < 0).length,
      flat: rated.filter((k) => k.delta === 0).length,
      fresh: rated.filter((k) => k.delta === null).length,
    },
    movers,
    coverage: {
      rated: rated.length,
      // Skills in use: every one not archived, and an archived one while it still has a Rating.
      total: groups.flatMap((g) => g.skills).filter((k) => !k.archived || ratedIds.has(k.id)).length,
      firstWeek: first < 0 ? null : first + 1,
      stale: rated.filter((k) => k.stale).length,
    },
  };
}

// The overview's lanes: active Trainees by Status (those needing care first, no Status
// last), reddest first within a group as on the circles; then those who left, by name.
export function fileNav(cards, { today, talk }) {
  const item = (c) => {
    const left = !isActive(c);
    const days = left ? null : daysSince(c.lastTalk, today);
    return { id: c.id, name: c.name, evalStage: left ? null : c.evalStage ?? null, days, color: left ? null : talkColor(days, talk), left };
  };
  const reddest = (a, b) => (b.days ?? Infinity) - (a.days ?? Infinity) || a.name.localeCompare(b.name, 'he');
  const active = cards.filter(isActive);
  const status = (c) => (STATUS_LABELS[c.status?.value] ? c.status.value : 'none');
  const groups = [
    ...NAV_GROUPS.map(([key, label]) => ({ key, label, items: active.filter((c) => status(c) === key).map(item).sort(reddest) })),
    { key: 'left', label: 'עזבו', items: cards.filter((c) => !isActive(c)).map(item).sort((a, b) => a.name.localeCompare(b.name, 'he')) },
  ];
  return groups.filter((g) => g.items.length);
}

// Evidence kinds as the Commander calls them, in the order the timeline's chips list them.
export const KIND_LABELS = {
  talk: 'שיחה', test: 'תרץ', 'code-review': 'סקד', 'project-observation': 'תצפית פרויקט', 'self-assessment': 'רמ"ת',
  'improve-keep': 'שיפור/שימור', goal: 'שאיפות', background: 'רקע', 'evaluation-event': 'תהליך הערכה',
  discipline: 'הערת משמעת', clarification: 'הבהרה', note: 'הערה', status: 'שינוי סטטוס',
};

// The Trainee file's timeline: their live public Evidence and Status changes (from `changes`),
// newest first; `kind` narrows it to one kind ('all' or a kind not present: everything).
// null while the Evidence loads; with `changes` still loading, the Evidence shows meanwhile.
export function timeline(evidence, changes, { preset, kind = 'all' }) {
  if (!evidence) return null;
  const project = (id) => preset?.projects?.find((p) => p.id === id)?.name ?? MARK;
  const detail = (e) => {
    if (e.kind === 'test') {
      const parts = [e.test, e.score ?? (e.test ? '—' : null), e.self ? `לדבריו/ה: ${e.self}` : null].filter((x) => x != null);
      return parts.length ? parts.join(' · ') : null;
    }
    if (e.kind === 'code-review') return e.test ?? null;
    if (e.kind === 'project-observation') return e.project ? project(e.project) : null;
    if (e.kind === 'discipline') return [e.type, e.severity, e.treatment].filter(Boolean).join(' · ') || null;
    return null;
  };
  const label = (k) => KIND_LABELS[k] ?? k;
  const status = (v) => (v ? STATUS_LABELS[v] ?? v : null);
  const all = [
    ...evidence.filter((e) => e.retracted === false).map((e) => ({
      id: e.id, date: e.date, at: e.at ?? '', kind: e.kind, label: label(e.kind), text: e.excerpt, detail: detail(e),
    })),
    ...(changes ?? []).filter((c) => c.retracted === false && c.type === 'status').map((c) => ({
      id: c.id, date: String(c.at).slice(0, 10), at: c.at, kind: 'status', label: label('status'),
      text: c.reason ?? '', from: status(c.from), to: status(c.to), by: c.by,
    })),
  ].sort((a, b) => cmp(b.date, a.date) || cmp(b.at, a.at) || b.id.localeCompare(a.id, 'en', { numeric: true }));
  const order = Object.keys(KIND_LABELS);
  const present = [...new Set(all.map((e) => e.kind))]
    .sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
  const kinds = present.map((k) => ({ kind: k, label: label(k), count: all.filter((e) => e.kind === k).length }));
  return { kinds, entries: present.includes(kind) ? all.filter((e) => e.kind === kind) : all };
}

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const NAV_GROUPS = [['concern', 'דורשים טיפול'], ['watch', 'במעקב'], ['good', 'במסלול'], ['none', 'ללא סטטוס']];

// A Trainee who has not left.
export const isActive = (c) => c.active !== false && !c.left;
const mean = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

// The mean Rating over `ids` as of the end of `day`, or null when none is rated by then.
function meanAt(card, ids, day) {
  return mean(ids.map((id) => ratingAt(card.skills?.[id]?.a ?? [], day)).filter(Boolean).map((r) => r.score));
}

// Cycle weeks up to today: week w ends start + 7w − 1 days, the current one today.
const cycleFrom = (start, today) => (start && start <= today ? start : today);
function cycleWeeks(start, today) {
  const from = cycleFrom(start, today);
  const n = Math.floor(daysSince(from, today) / 7) + 1;
  return Array.from({ length: n }, (_, i) => {
    const end = shiftDate(from, 7 * (i + 1) - 1);
    return { week: i + 1, end: end < today ? end : today };
  });
}
