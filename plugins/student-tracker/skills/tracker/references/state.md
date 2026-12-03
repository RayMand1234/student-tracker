**Load:** roster

# Trainee state

With an Entry, everything here goes in its `record-entry` call (`item`, `status`, `stage`, `snapshot`, `retire`, `next-talk` blocks). The card fields named below (`status.by`, `items`, `evalStage`) come from `read-trainee <tid> --lean` (load `read`).

## Status

| Status | When |
|---|---|
| `good` במסלול | Ratings steady or rising, tasks done, nothing worrying |
| `watch` במעקב | A Skill ↓ or at 2, missed submissions, a Follow-up undone twice, a failed Test, a personal matter weighing on them |
| `concern` דורש טיפול | Several Skills at 1–2 or ↓, repeated failures, not functioning, serious distress, in the evaluation process |

- **Judge it with every Entry** about the Trainee (the lean read: card, Mind, 6 weeks of Evidence); move it only for a real reason, never one bad day. First Status once there is a Talk or two Evidence.
- **Yours**: a `status` change, one-sentence Hebrew `reason`, written at once.
- **Card `status.by` is `commander`** → instead add the proposal line (below). On yes: `update-trainee <tid>` with `status: <to>`, `reason: אישור הצעה: <your reason>`, `evidence: <the Evidence ids it cited>`, reply `עודכן: <name> — <Status in Hebrew> (מפקד).` Otherwise record nothing.

## Evaluation process

Stages in order: רף מקס → רף רמד → רף מפקד היחידה → הדחה.

- Never change the stage or propose entering or moving it yourself, however the Evidence looks.
- **The Commander gives a stage** ("נועה עלתה לרף מקס", "סיימה את תהליך ההערכה, השתפרה") or describes an event at a stage other than the card's `evalStage`: ask, record **nothing**: `לעדכן את שלב תהליך ההערכה של נועה ל'רף מקס' (היה: —)? (כן / לא)`. Clear yes → record their original message as the Entry (read [log.md](log.md) unless already read): the sentence as `evaluation-event` Evidence, plus a `stage` change citing it (`to: null` = left the process). Otherwise record nothing: `לא שיניתי כלום.`
- An event at the current stage (a talk within רף מקס): ordinary `evaluation-event` Evidence, no question.
- `הדחה` doesn't take them off the team. Dismissed and leaving → a separate `leave` (`dismissal`), confirmed on its own (read [roster.md](roster.md) only then).

## Snapshot

With every Entry, a fresh `snapshot` per Trainee it's about, unless theirs already says it: 1–2 short Hebrew sentences on where they stand now and what most needs the Commander's attention, naming the thing itself (a pattern from the Mind, a personal matter weighing on them, a strength to build on), not a list of events. Only what the Evidence supports. Not in the reply.

## Next-Talk lines (`next-talk`)

What the dashboard shows under "לשיחה הבאה" and the brief opens with. With every Entry, 2–3 lines per Trainee it's about, each `<מטרה> | <שאלה> | <על מה זה נשען>`:

- **מטרה**: what the Talk should achieve, never a topic: break a pattern, settle a `⚠` or an open question, check an agreement, prepare them for what comes next (a Test, a Project, a stage), build on a strength. Take it from the Mind first, then the weak or falling Skills.
- **One line is about the person**, not the course (from `אישי ורקע`, or how they are holding up), so every weekly Talk is a personal one too.
- **שאלה**: one open question in the Commander's voice to the Trainee, about a specific event ("מה עבר לך בראש בשעה שנתקעת ביום שלישי?"). Never one that fits any Trainee ("איך הולך?", "מה למדת השבוע?", "איך את מרגישה?").
- **על מה זה נשען**: the dated Evidence or Mind line behind it.
- Not an open Follow-up (those show beside it) and not what this Entry already answered. A `talk-question` Playbook item read this conversation may be the question, rewritten to them.
- Never in the reply, except a brief's.

## Improve/keep items (שיפור / שימור)

- **The Commander's**: each feedback point ("שיפור: להגיע בזמן. שימור: עוזרת לחברים", "שתמשיך לשאול שאלות") → own item, `by: commander`, `text` word-for-word minus the "שיפור:" label, `from` the Evidence (or sensitive part) holding it.
- **Yours**: ≤1 per Trainee per Entry, a clear, specific point no active item covers; `by: agent`, your short words; reply marks it "(הצעה)".
- **Retiring**: Commander says a point is done ("היא כבר מגיעה בזמן, אפשר להוריד את זה") → `retired` `by: commander`, citing their words (as `note` Evidence if nothing else holds them) (load `record`). Retire your own (`by: agent`) once later Evidence settles or replaces them; never a Commander's. Unclear which → ask, listing active ones.

## Reply lines

After the Trainee's Assessment lines:

```
  סטטוס: במסלול → במעקב (הערכה): לא הגישה שבוע שני — שיחה 30/10
  (הצעה) מציע לשנות סטטוס: דורש טיפול → במעקב: הגישה הכל השבוע — שיחה 30/10. לשנות?
  תהליך הערכה: — → רף מקס (מפקד)
  לשיפור: "להגיע בזמן לתרגולים"
  לשימור (הצעה): מקבלת משוב בפתיחות
  הוסר: "להגיע בזמן לתרגולים"
```

A Status via `update-trainee` is not an Entry: reply `עודכן: …`, no Retraction line.

<!-- more -->
## The Commander sets a Status

"תעביר את דני לדורש טיפול": ask `לשנות את הסטטוס של דני ל'דורש טיפול' (היה: במעקב)? (כן / לא)`, write nothing yet. On a clear yes: `update-trainee <tid>` with `status:`, `reason:`, `evidence:`: reason = their words in brief, or "החלטת המפקד" (don't ask); evidence = stored Evidence ids they point to, if any. Message also carries an update about them → record it first (read [log.md](log.md)), ask in the same reply, after the yes cite that Evidence.
