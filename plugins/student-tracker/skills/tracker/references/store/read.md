# Store: reads

- `read-trainee <tid> --lean [--since YYYY-MM-DD]` → `{card, mind, evidence}`: what a turn about a Trainee works from. `mind`: their Mind page (null = none yet, [mind.md](../mind.md)). `evidence`: `[{id, date, kind, excerpt, …kind fields}]`, oldest first, personal parts in place.
<!-- more -->
- `read-trainee <tid> [--since YYYY-MM-DD] [--retracted]` → `{card, evidence, assessments, followups, items, changes, sensitive, entries}`: every record, for recall, a re-rate, a retraction. `sensitive`: personal parts an older Entry kept apart; where an `evidence` excerpt shows "[פרט אישי — בתיק]", the part whose `in` is that Evidence's id stood there. `--since` limits records by the day they happened (Entries by the day written). `--retracted` adds withdrawn records: only to find a retracted Entry, or when asked what was withdrawn.
- `read-mind <tid>` → `{trainee, text, at}`: the Mind page alone.
- `read-status` → `{cycle, week, active, needTalk, declining, shared, fine}`, active Trainees as of today, each list already in order:
  - `needTalk` `[{id, name, days, level}]` (`days` null = no Talk yet; `level` yellow/red)
  - `declining` `[{id, name, drops: [{skill, name, from, to}], status, evalStage}]`
  - `shared` `[{skill, name, trainees: [{id, name, score}]}]`: Skills rated ≤2 for ≥3 Trainees
  - `fine`: the other names
- `read-playbook <tid> [<skill id> …]` → `{targets: [{skill, name, rating, trend, focus, items}], general: [items]}`. Item: `{id, origin: base|commander, kind: sign|tip|exercise|talk-question, skills, band, text}`. With no Skills: the Trainee's falling, then lowest-rated Skills, max 3.
- `take-alert [<tid> <theme words…>]` → `{alert, more}`: the alert on its own, for a reply whose `start` ran without `--alert`.
