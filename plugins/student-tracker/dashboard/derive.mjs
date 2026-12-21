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

// Team home order: one per active Trainee, reddest first (no Talk yet first of all, then most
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

// What stands in an old public text where a personal sentence was cut out (inlinePersonal puts
// it back); also shown for any id the page can't resolve.
export const MARK = '[פרט אישי — בתיק]';

export const STATUS_LABELS = { good: 'במסלול', watch: 'במעקב', concern: 'דורש טיפול' };

// An archived Cycle (`meta/cycle`) as {day: the day it was archived, or null if unknown}: its
// page is read-only and shown as it was that day. null for a live Cycle.
export function archiveOf(cycle) {
  if (cycle?.archived !== true) return null;
  return { day: (cycle.archivedAt ?? '').slice(0, 10) || null };
}

// The Talk settings a Cycle starts with, until the Commander changes them.
export const DEFAULT_TALK = { target: 7, yellow: 10, red: 14 };

// Newest day first; on the same day, the higher id (written later) first.
function byDayDesc(a, b) {
  return (a.date < b.date ? 1 : a.date > b.date ? -1 : 0) || b.id.localeCompare(a.id, 'en', { numeric: true });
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

// A Trainee who has not left.
export const isActive = (c) => c.active !== false && !c.left;

// ---------- The page's views ----------

const numeric = (a, b) => String(a.id).localeCompare(String(b.id), 'en', { numeric: true });
const liveOf = (list) => (list ?? []).filter((x) => x.retracted !== true);

// A Mind page (Hebrew markdown: "# name", "## section", "- bullet") as [{title, bullets: [{text,
// personal, warn}]}]. "(רגיש)" opens a personal bullet, "⚠" an open contradiction. Lines before
// the first section (the name, "עודכן …") are dropped; a plain line under a section is a bullet.
export function mindSections(text) {
  const out = [];
  for (const raw of String(text ?? '').split('\n')) {
    const line = raw.trim();
    if (line.startsWith('## ')) { out.push({ title: line.slice(3).trim(), bullets: [] }); continue; }
    if (!line || line.startsWith('#') || !out.length) continue;
    let t = line.replace(/^[-*•]\s*/, '');
    const personal = t.startsWith('(רגיש)');
    if (personal) t = t.slice('(רגיש)'.length).trim();
    out.at(-1).bullets.push({ text: t, personal, warn: t.startsWith('⚠') });
  }
  return out.filter((s) => s.bullets.length);
}

// The first recurring pattern a Mind page names, or null.
export const firstPattern = (text) => mindSections(text).find((s) => s.title.includes('דפוס'))?.bullets[0]?.text ?? null;

// An Evidence excerpt as [{text, personal}]: each marker gives way to the personal sentences cut
// out of that Evidence (`sensitive` docs with record 'evidence' and `in` = its id), in id order.
// A marker nothing resolves stays as it is.
export function inlinePersonal(excerpt, evidenceId, sensitive) {
  const parts = liveOf(sensitive).filter((s) => s.record === 'evidence' && s.in === evidenceId).sort(numeric);
  const pieces = String(excerpt ?? '').split(MARK);
  const out = [];
  pieces.forEach((p, i) => {
    if (p) out.push({ text: p, personal: false });
    if (i === pieces.length - 1) return;
    // The last marker takes every sentence still left.
    const mine = i === pieces.length - 2 ? parts.splice(0) : parts.splice(0, 1);
    out.push(mine.length ? { text: mine.map((m) => m.excerpt).join(' '), personal: true } : { text: MARK, personal: false });
  });
  return out;
}

// A card Follow-up or item whose text an old card still masks: its words from the `sensitive`
// record of the same id. → {text, personal}.
export function unmasked(item, sensitive) {
  if (item.text !== MARK) return { text: item.text, personal: false };
  const found = liveOf(sensitive).find((s) => s.id === item.id && s.text);
  return found ? { text: found.text, personal: true } : { text: MARK, personal: false };
}

// A next-Talk item "<goal> | <question> | <basis>" as {goal, question, basis}; an old plain
// question is {question} alone.
export function nextTalkItem(line) {
  const p = String(line).split('|').map((x) => x.trim());
  return p.length < 2 ? { goal: null, question: p[0], basis: null } : { goal: p[0], question: p[1], basis: p.slice(2).join(' | ') || null };
}

// Which Cycle week `today` is in (1 = the first).
export const cycleWeek = (start, today) => (start && start <= today ? Math.floor(daysSince(start, today) / 7) + 1 : 1);

// Team home: active Trainees by Talk urgency, each with what the card says at a glance, and
// "שיחות השבוע": who had a Talk in the last 7 days and who did not. `minds`: {tid: page text}.
export function teamHome(cards, { talk, today, minds = {} }) {
  const { circles, left } = talkCircles(cards, talk, today);
  const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
  const list = circles.map((c) => {
    const card = byId[c.id];
    return {
      ...c, status: statusOf(card), snapshot: card.snapshot?.text ?? null,
      pattern: firstPattern(minds[c.id]), followups: (card.followups ?? []).length,
    };
  });
  const talked = (c) => c.days !== null && c.days < 7;
  return { cards: list, left, week: { done: list.filter(talked).length, total: list.length, missing: list.filter((c) => !talked(c)).map((c) => c.name) } };
}

// The Skills view: rated Skills only, per Stage then the Interpersonal group, each group with its
// mean now and its change against 28 days ago (null with no baseline); a one-line summary; and
// the Skills in use that are not rated yet.
export function skillsView(card, { skills, today }) {
  const then = shiftDate(today, -28);
  const groups = [...(skills?.groups ?? [])].sort((a, b) => a.order - b.order);
  const unrated = [];
  const shown = groups.map((g) => {
    const rated = [];
    for (const k of g.skills) {
      const r = rating(card.skills?.[k.id], today);
      if (r) rated.push({ id: k.id, name: k.name, rating: r, earlier: earlierOf(card.skills[k.id], r) });
      else if (!k.archived) unrated.push(k.name);
    }
    const was = mean(g.skills.map((k) => ratingAt(card.skills?.[k.id]?.a ?? [], then)).filter(Boolean).map((r) => r.score));
    const now = mean(rated.map((k) => k.rating.score));
    return { id: g.id, name: g.name, mean: now, delta: now !== null && was !== null ? now - was : null, rated };
  }).filter((g) => g.rated.length);
  // A rated Skill the framework doesn't name can't be resolved: shown, as the marker.
  const known = new Set(groups.flatMap((g) => g.skills.map((k) => k.id)));
  const unknown = Object.keys(card.skills ?? {}).filter((id) => !known.has(id))
    .map((id) => ({ id, name: MARK, rating: rating(card.skills[id], today) })).filter((k) => k.rating)
    .map((k) => ({ ...k, earlier: earlierOf(card.skills[k.id], k.rating) }));
  if (unknown.length) shown.push({ id: null, name: MARK, mean: mean(unknown.map((k) => k.rating.score)), delta: null, rated: unknown });
  const all = shown.flatMap((g) => g.rated);
  const names = (list) => list.map((k) => k.name);
  const low = Math.min(...all.map((k) => k.rating.score));
  const high = Math.max(...all.map((k) => k.rating.score));
  return {
    groups: shown,
    unrated,
    // Every Skill in use per Stage with its Rating now (null = unrated): what the manual sliders start from.
    scale: groups.map((g) => ({ id: g.id, name: g.name, skills: g.skills.filter((k) => !k.archived || card.skills?.[k.id])
      .map((k) => ({ id: k.id, name: k.name, score: rating(card.skills?.[k.id], today)?.score ?? null })) })),
    coverage: { rated: all.length, total: all.length + unrated.length, stale: all.filter((k) => k.rating.stale).length },
    summary: all.length ? {
      weakest: low <= 3 ? names(all.filter((k) => k.rating.score === low)) : [],
      strongest: high >= 4 && high > low ? names(all.filter((k) => k.rating.score === high)) : [],
      falling: names(all.filter((k) => k.rating.trend < 0)),
    } : null,
  };
}

// The scores of the Assessments before the one that is the Rating now, oldest first (last four): never
// newer ones, e.g. agent Assessments after a Commander Rating that still wins.
function earlierOf(skill, r) {
  const list = (skill?.a ?? []).filter(([, , by]) => by !== 'trainee');
  const now = r ? list.findLastIndex(([d, , by]) => d === r.date && by === r.author) : -1;
  return now >= 0 ? list.slice(0, now).slice(-4).map(([, v]) => v) : [];
}

// Scored Tests in date order, as [{id, name, score, date}].
export function testScores(evidence) {
  return liveOf(evidence).filter((e) => e.kind === 'test' && e.score != null && e.score !== '' && Number.isFinite(Number(e.score)))
    .map((e) => ({ id: e.id, name: e.test ?? 'תרץ', score: Number(e.score), date: e.date }))
    .sort((a, b) => cmp(a.date, b.date) || numeric(a, b));
}

// The Trainee page: everything it shows, from the card plus `skills` (meta/skills), `preset`,
// `teams`, the Trainee's live `evidence` and `changes` (null while loading), their `sensitive`
// records and their Mind page text (`mind`: undefined while loading, null when there is none);
// also `cards` (every card, for the team line) and `start` (the Cycle start, for the weekly series).
// `kind` filters the timeline. A Trainee who left is read-only: no Talk chip.
export function traineePage(card, { skills, preset, teams = [], cards = [], start, evidence, changes, sensitive = [], mind, today, talk, kind }) {
  const left = isActive(card) ? null : card.left ?? { date: null };
  const days = left ? null : daysSince(card.lastTalk, today);
  const project = (id) => preset?.projects?.find((p) => p.id === id)?.name ?? MARK;
  const live = evidence ? evidence.filter((e) => e.retracted === false) : null;
  const own = (x) => ({ ...x, ...unmasked(x, sensitive) });
  const items = (k) => (card.items ?? []).filter((i) => i.kind === k).map(own);
  const notes = [...(card.discipline ?? [])].reverse().map((d) => ({ ...d, treatment: live?.find((e) => e.id === d.id)?.treatment ?? null }));
  const feed = timeline(evidence, [], { preset, kind });
  const withParts = (e) => ({ ...e, parts: inlinePersonal(e.text, e.id, sensitive) });
  // The overview panel's last three: Evidence and Status changes together.
  const recent = timeline(evidence, changes, { preset })?.entries.slice(0, 3).map(withParts) ?? null;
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
    teams: teams.filter((t) => (t.members ?? []).includes(card.id)).map((t) => `${project(t.project)} · ${t.name}`).sort((a, b) => a.localeCompare(b, 'he')),
    next: (card.nextTalk?.questions ?? []).map(nextTalkItem),
    followups: (card.followups ?? []).map(own),
    mind: mind == null ? mind : mindSections(mind),
    pattern: firstPattern(mind),
    skills: skillsView(card, { skills, today }),
    trend: groupTrend(card, { skills, start, today }),
    series: teamSeries(card, { cards, skills, start, today }),
    rhythm: rhythm(evidence, { start, today }),
    recent,
    tests: testScores(evidence),
    items: { improve: items('improve'), keep: items('keep') },
    discipline: notes,
    timeline: feed && { ...feed, entries: feed.entries.map(withParts) },
    history: changes ? timeline([], changes, {}).entries : null,
  };
}

// ---------- Weeks, trends and the overview ----------

// The mean Rating over `ids` as of the end of `day`, or null when none is rated by then.
function meanAt(card, ids, day) {
  return mean(ids.map((id) => ratingAt(card.skills?.[id]?.a ?? [], day)).filter(Boolean).map((r) => r.score));
}

const skillIds = (skills) => (skills?.groups ?? []).flatMap((g) => g.skills.map((k) => k.id));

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

// Per Skill group (Stages, then Interpersonal): the mean Rating today, the mean at each of the last
// `weeks` Cycle week ends (oldest first, null = nothing rated yet), and the change across that window
// (null unless rated now and in an earlier week of it).
export function groupTrend(card, { skills, start, today, weeks = 6 }) {
  const ends = cycleWeeks(start, today).slice(-weeks).map((w) => w.end);
  return [...(skills?.groups ?? [])].sort((a, b) => a.order - b.order).map((g) => {
    const ids = g.skills.map((k) => k.id);
    const series = ends.map((day) => meanAt(card, ids, day));
    const now = series.at(-1);
    const from = series.findIndex((v) => v !== null);
    return { id: g.id, name: g.name, mean: now, series, change: now !== null && from >= 0 && from < series.length - 1 ? now - series[from] : null };
  });
}

// The Trainee against the team, per Cycle week: the mean Rating over all Skills at each week end (the
// last ends today). The team line is the mean of the active Trainees' values; `average` is this
// Trainee's mean now, its change over 28 days and the team's mean now. null = nothing rated yet.
export function teamSeries(card, { cards, skills, start, today }) {
  const ids = skillIds(skills);
  const weeks = cycleWeeks(start, today);
  const lineOf = (c) => weeks.map((w) => meanAt(c, ids, w.end));
  const lines = cards.filter(isActive).map(lineOf);
  const team = weeks.map((_, i) => mean(lines.map((l) => l[i]).filter((v) => v !== null)));
  const me = lineOf(card);
  const now = me.at(-1);
  const was = meanAt(card, ids, shiftDate(today, -28));
  return { weeks: weeks.map((w) => w.week), me, team, average: { now, delta: now !== null && was !== null ? now - was : null, team: team.at(-1) } };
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

// The overview page: header counts and one lane per Status (those needing care first, no Status
// last), a tile per active Trainee, reddest first. A tile carries the Talk circle's data, the mean
// Rating per group, the overall mean with its change over 28 days, and the first next-Talk goal.
// Counts: Talks this week (`talks`, as on the team home), Trainees at or past the red Talk threshold
// (none yet counts), those in an evaluation stage, and the team's mean and its mean change. Trainees
// who left only by id and name, to link to their page.
export function overview(cards, { skills, start, today, talk, minds = {} }) {
  const home = teamHome(cards, { talk, today, minds });
  const red = talk.red ?? DEFAULT_TALK.red;
  const all = skillIds(skills);
  const then = shiftDate(today, -28);
  const tiles = home.cards.map((it) => {
    const c = cards.find((x) => x.id === it.id);
    const avg = meanAt(c, all, today);
    const was = meanAt(c, all, then);
    const first = c.nextTalk?.questions?.[0];
    const item = first ? nextTalkItem(first) : null;
    return {
      id: it.id, name: it.name, days: it.days, color: it.color, evalStage: it.evalStage,
      lane: STATUS_LABELS[it.status?.value] ? it.status.value : 'none',
      stages: groupTrend(c, { skills, start, today, weeks: 1 }).map(({ id, name, mean }) => ({ id, name, mean })),
      avg,
      delta: avg !== null && was !== null ? avg - was : null,
      point: item ? item.goal ?? item.question : null,
    };
  });
  const lanes = [['concern', STATUS_LABELS.concern], ['watch', STATUS_LABELS.watch], ['good', STATUS_LABELS.good], ['none', 'ללא סטטוס']]
    .map(([key, label]) => ({ key, label, tiles: tiles.filter((t) => t.lane === key) })).filter((l) => l.tiles.length);
  return {
    week: cycleWeek(start, today),
    count: tiles.length,
    talks: home.week,
    overdue: tiles.filter((t) => t.days === null || t.days >= red).length,
    red,
    evaluating: tiles.filter((t) => t.evalStage).length,
    team: { now: mean(tiles.map((t) => t.avg).filter((v) => v !== null)), delta: mean(tiles.map((t) => t.delta).filter((v) => v !== null)) },
    lanes,
    left: cards.filter((c) => !isActive(c)).map(({ id, name }) => ({ id, name })),
  };
}

const statusOf = ({ status: s }) => (s ? { value: s.value, label: STATUS_LABELS[s.value] ?? s.value, by: s.by, reason: s.reason } : null);
const mean = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
