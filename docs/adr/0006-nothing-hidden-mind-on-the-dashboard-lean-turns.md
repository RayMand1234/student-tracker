# Nothing hidden from the Commander, the Mind on the dashboard, and one-snapshot turns

The Commander reported four problems (2026-12-02): simple updates cost many tokens, the tracker showed raw records and missed recurring patterns, it kept sensitive data away from its own Commander, and the dashboard was confusing. This reverses parts of ADR-0005 and the Sensitive Evidence design.

## Decisions

- **No masking.** The store no longer refuses a text that repeats a sensitive part, the card shows sensitive Follow-ups and items in full, and the dashboard reads the `sensitive` collection and puts each part back in place. New Entries are not cut at all: a personal detail stays inside its Evidence. The tracker is the Commander's private tool, and hiding what they wrote from them defeated its purpose. Personal details stay out of what leaves the tracker: Herzl posts by default, web searches, Playbook items.
- **The Mind is shown and is edited, not rewritten.** The dashboard renders `mind/<tid>` section by section. `record-entry` takes a `mind` block of one-line edits (`+`, `-`, `=`), so the agent no longer outputs the whole page on every update. The page gains `אופי` and `מה עובד`, where the agent may write a conclusion marked `(הערכה)`.
- **Next-Talk goals** replace next-Talk questions: `<goal> | <question> | <basis>`, one of them personal. Stored as before (2–3 strings on the card).
- **One snapshot per turn.** `start` asks only for Entries left at `writing` and returns a roster, not the cards. `read-trainee --lean` returns card, Mind and Evidence. `record-entry` plans straight from that snapshot and carries the Mind edits and the alert, so a log turn is one round of reads and one batch. The versions list needs a line per `get` only. The log route's `boot` prints the parts of `assess`, `state` and `mind` it needs in the same call.

## Considered Options

- **Keep cutting sensitive parts and unmask only on display**: keeps a category per detail, but keeps the cutting rules, the refusals and their retries in every log turn. Rejected: the Mind's `אישי ורקע` already gathers these.
- **A click-to-reveal toggle on the dashboard**: not built. The page is private; add it if the Commander starts presenting the page to others.
- **An incremental card** (derive from the previous card and the new records, so a log turn stops listing every record of the Trainee): the remaining read cost, and it grows with the Cycle. Not done here: it changes ADR-0002's "derived from records" guarantee and needs an exact rule for `skills[id].n`.

## Consequences

- `flip-sensitive` stays in the store for older records but no route uses it.
- An existing Cycle keeps its old page until the Commander runs `/student-tracker:dashboard update`.
- A card written before this change shows the marker for a sensitive Follow-up or item until that Trainee's next write or `rebuild-card`; the dashboard resolves those by id meanwhile.
- Not verified against a real artifact: the page's `sensitive` query and `mind` read, and the new versions-list format, were tested only against the local fakes.
