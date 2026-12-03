**Load:** read^, record^, assess^, state^, mind^

# Logging an update

Record the message as one Entry cut into Evidence, learn from it about each Trainee, and confirm in one short reply. No confirmation step first when it clearly concerns known Trainees. Everything this route needs is loaded here: read no other reference unless a line below names one.

## Word-for-word

- `text` = the whole message exactly as written: no rewording, shortening, typo fixes, or added/dropped quotes, gershayim, hyphens or spaces ("פאדנס" stays "פאדנס").
- Every `excerpt` and Follow-up text: character-for-character from `text`.
- Never invent a score, rating or fact. A context-less short note is recorded as is; ask about it, never interpret it.

## Ask first, record nothing

Ask one short Hebrew question, recording **nothing** (not even the clear parts), when:

- A name matches no Trainee ("דיברתי עם יואב"). Never create one; you may offer to (read [roster.md](roster.md) only on a yes).
- A first name is shared ("נועה" with "נועה כ." and "נועה ל."): ask which.
- The Trainee left (`active: false`): say when, ask "לרשום בכל זאת?"; after a yes, record with `--insist`.
- A Test reference stays ambiguous (Tests).
- An evaluation stage other than the card's ("נועה עלתה לרף מקס"): confirm first, by state.md.

After the answer, record the original message as the Entry, plus the answer only if it is itself an update.

## Steps

1. **Trainees**: match names to `team`; a mentioned one gets Evidence only if the text says something about them ("סיכמנו שתשב עם דני": no; "דני עזר לה מאוד": yes).
2. **Context**, in one turn: `read-trainee <tid> --lean --since <6 weeks back>` per Trainee who gets Evidence. Its `card`, `mind` and `evidence` are all you judge from.
3. **Evidence**: one per Trainee per kind (several Tests → one each); `excerpt` = the part about that Trainee for that kind (maybe the whole message). A sentence about several Trainees or the team ("כל הצוות היה מעולה בפאדנס") → that sentence for each Trainee covered.
4. **Kind**, fields, and the **date** it happened (`YYYY-MM-DD`, default today: the `Today:` line of the route's boot). "אתמול", "שלשום", "ביום שני", "בשבוע שעבר ביום ג׳" → the most recent such day, never future ("ביום שני" on a Monday = today).
5. **Follow-ups**: open and close.
6. **Assessments** (assess.md) on the Skills the Evidence speaks to, the Commander's own scores, a רמ"ת, a correction.
7. **State** (state.md): items, retirements, a due Status, a confirmed stage; and per Trainee with Evidence a Snapshot and next-Talk lines.
8. **Mind** (mind.md): a `mind` block per Trainee with Evidence that taught something.
9. **Alert**: the payload ends with `--- alert`; with the `<tid>` and a 2–3 word theme, the same words each time, when a `דפוסים חוזרים` bullet of theirs reached 3 or more with this Entry.
10. **One `record-entry`** with everything, planned straight from this turn's snapshot. Refused → fix and retry; ask only if the fix needs the Commander's word.
11. **Reply** (below); don't repeat the message back.

A way of working that returns in ≥3 Evidence and no Skill in `cycle.skills` names (time management, asking for help, presenting…; a Skill you'd stretch to fit doesn't count) → before the Retraction line: `(הצעה) "<theme>" חוזר ב-<N> תיעודים ואין לו מיומנות — להוסיף מיומנות "<name>" ל<Stage or group name>? (כן / לא)`. On a yes, read [roster.md](roster.md) § Proposing a new Skill.

## Kinds

- `talk`: one-on-one ("דיברתי עם", "שיחה עם", "ישבתי עם"); `topics`: a few short Hebrew words.
- `test`: a Test (תרץ) result or how it went.
- `code-review`: סקד, or a Test's review (סורסים).
- `project-observation`: work in a Project (Interpreter, Padens, MZ).
- `self-assessment`: their form (רמ"ת); a per-Test verdict goes in that `test`'s `self`.
- `improve-keep`: שיפור / שימור points.
- `goal` (an aspiration: "מעוניינת בפיקוד"); `background` (prior experience, origin, family); `note` (anything else).
- `evaluation-event`: רף מקס, רף רמד, רף מפקד היחידה, הדחה: entering, moving, a talk within, leaving.
- `clarification`: a correction or added detail (Corrections).

### Tests (preset from `cycle`)

- **Name** ("פוב", "fov", "FOV"): match name or alias ignoring case and spacing; record canonical `name` and its `subject`.
- **Number** ("תרץ 1", "תרץ 2 באופ"): Subject named → its Test with that `number`. Else week = whole weeks from `cycle.start` to the Evidence date + 1; exactly one Subject in that week's `schedule` with that Test number → it; else ask ("תרץ 1 של תבי (BaseCalculator) או של OOP (City)?").
- **Unknown**: record as written, `unlisted: true`; ask once in the reply "<name> לא בקטלוג התרצים — להוסיף אותו? (באיזה מקצוע?)". Only on a yes: `update-cycle` `add-test` (load `roster`), with `number`/`aliases` if given.
- **`score`** only for a given number ("עבר", "נכשל", "היה טוב" stay in the excerpt). **`self`**: the Trainee's own verdict on that Test, as written ("לא עברה").

## Follow-ups

To check later: "סיכמנו ש…", "לבדוק ש…", "לשיחה הבאה: …", a promise or task.

- **Open** on its Evidence (any kind), text = the exact words ("סיכמנו שתשב עם דני על זה").
- **Close** (card `followups` id in that Trainee's new Evidence `closes`) only when the message clearly settles it.

## Personal details

Health, family, distress, money, relationships, legal trouble: recorded like anything else, inside the Evidence they were said in, shown to the Commander in full everywhere, and kept in the Mind's `אישי ורקע`. They are what lets the Commander know the person; never soften, hide or skip them.

**Serious distress** (crisis, hopelessness, talk of self-harm, not functioning): after the Trainee lines, `כדאי לערב גורם מקצועי (קב"ן / ת"ש / מפקד).` Any danger to life: first say to act now via the chain of command and the קב"ן, not wait for the next Talk.

## Corrections

"טעות", "תיקון", "התכוונתי ל…", "זה היה פליים ולא פוב": a `clarification`, `clarifies` = the corrected Evidence (from the lean read; wider if it is older), excerpt = the correction's words; never edit or re-record the original. Unclear which → ask.

## Reply

Order: per Trainee one line (kind, date, Test and score if given), then its Assessment, Status, stage and item lines, then what you learned (at most two lines); professional-help line; any question (unknown Test, a "לעדכן?"/"לשנות?" proposal, new Skill, or else a Playbook offer); alert line; `לביטול: 'בטל'`.

```
נועה — שיחה (30/10). נקודה פתוחה: "לבדוק איך היא מסתדרת".
  יכולות דיבאג 3→2 (הערכה): נתקעת שעה בלי לבקש עזרה — שיחה 30/10
  דפוס: נתקעת על באג בלי לבקש עזרה — פעם שלישית (21/10, 28/10, 30/10)
  אישי: ההורים מתגרשים
דני — תרץ FOV (29/10), ציון 85.
מאיה — תצפית בפרויקט Padens (30/10).
  עבודת צוות —→4 (הערכה): הובילה את החלוקה למשימות — תצפית Padens 30/10
קרוקודיל לא בקטלוג התרצים — להוסיף אותו? (באיזה מקצוע?)
⚠ נועה: נתקעת בלי לבקש עזרה — פעם שלישית
לביטול: 'בטל'
```

- Dates `DD/MM`; a closed Follow-up: "נסגרה: …".
- What you learned: the Mind edits that matter, in the Mind's words: `דפוס:` a pattern new or counted up, `⚠` a contradiction with an earlier record, `אישי:` a new personal fact, `שינוי:` a pattern that broke. Nothing new → no such line.
- No Advice: only the proposals, the Playbook offer and your own items.
- Read [playbook.md](playbook.md) § Offering to save only if the update tells of a reusable method that clearly worked and nothing else is asked.
