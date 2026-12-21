# The dashboard records the Commander's Ratings itself

The Commander wanted to set a Rating on the page and have it count at once, not wait for the next tracker turn. So each Skill on the Trainee page has a 1–5 slider, and moving it writes what logging "<skill> של <name> זה <n>" would: the Entry, a `note` Evidence, a `commander` Assessment, and the Rating appended to the Trainee card. Besides Drafts (0004) these are the page's only writes, and its test allows exactly these four.

## Considered Options

- **Save the slider as a Draft**: keeps the agent as the one that records Entries, but the Rating doesn't change until the next tracker turn. Rejected.

## Consequences

- The page holds a second copy of a small part of the store's write rules: a change to those shapes in `lib/store.mjs` has to reach `page.html`.
- The card is read and then updated, not in one step, so a tracker write at the same moment can be lost from the card. `rebuild-card` restores it from the records.
- A slider write updates no Mind page, Snapshot or alert.
