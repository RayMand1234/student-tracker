# Store

One store per Cycle, reached only through `student-tracker-store` commands; the backend file below says how to run one. The store keeps every storage rule (ids, times, cards, alerts, write order), so you pass what the Commander said and reply from what the command returns.

- Payloads go on stdin as plain text in a quoted heredoc (`<<'X' … X`), never JSON.
- A refusal writes nothing and says why. Fix the input or ask the Commander, then run it again.
- An archived Cycle (an address in the pointer's `archived`) is read-only: reads take its address; a write to it is refused.
- Nothing in the store is hidden from the Commander: every record, personal ones included, may be shown and used in a reply to them.

## Every turn

- `start [--alert]` → `{connect, resumePending, cycle, team, drafts}`, plus `{alert, more}` with `--alert`.
  - `connect`: `{backend, url, cycle, setup}`, plus `archived: true` when the current Cycle is archived. The rest comes only once setup is `done`; `resumePending` not on an archived Cycle.
  - `resumePending`: `{finished: [entry ids]}`, writes an earlier session left half-done, now finished.
  - `cycle`: `{cycle, skills, preset, commander: {settings, hides}, playbook, teams}`.
  - `team`: the roster, `[{id, name, active, left, lastTalk, status, evalStage}]`, those who left included (`active: false`). Team views count only active Trainees.
  - `drafts`: `[{id, text, date, at}]`, oldest first: updates the Commander saved on the dashboard's + button, waiting to be recorded. Not on an archived Cycle.
  - `--alert`: the reply's alert line ([alerts.md](../alerts.md)). Pass it unless the route is log (its `record-entry` brings the alert), brief, status, research or mind.
- A Trainee's card comes with `read-trainee <tid> --lean` (load `read`), never from `team`.
- `connect`, `resume-pending`, `read-cycle`, `read-team` (every card whole): the same parts alone.
- `close-draft <draft id> [<entry id>]` → the draft, closed: recorded as that Entry, or dropped with none. Refused when it is already closed or the Entry doesn't exist.
- `rebuild-card <tid>` → the card recomputed from its records, when a card looks wrong.

Card: `{name, active, left, status: {value, by, reason}, evalStage, lastTalk, snapshot, items, followups, nextTalk, skills: {<skill id>: {a: [[date, score, author], …], n}}}`. Status values: `good` במסלול, `watch` במעקב, `concern` דורש טיפול.
