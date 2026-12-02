# Store: retract, delete

- `retract-entry [<entry id>]` → `{entry, trainees, retracted: [ids]}`. The named Entry, or the last one written. Flags it and everything cut from it as withdrawn and rebuilds the cards; nothing is deleted. A Follow-up it closed reopens; Ratings, Status, stage and items fall back to the earlier ones.
- `hard-delete <entry id>` → `{entry, trainees, deleted: [ids]}`. Deletes the Entry and everything cut from it, for good. Only on the Commander's explicit, confirmed request.
