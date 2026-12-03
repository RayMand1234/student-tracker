# Store: recording

## `record-entry [--insist]`

Keeps the message word-for-word as an Entry, writes each record under its Trainee, updates their cards and Mind pages. → `{entry, evidence, followups, assessments, items, changes}` (id lists), plus `{alert, more}` when the payload ends with an `alert` block. `--insist`: the Commander asked to record about a Trainee who left.

Payload, in order:
- `--- entry`, then the message exactly as written.
- Per Evidence: `--- evidence <tid> <kind> <YYYY-MM-DD>`, then `+<field>: <value>` lines, then the excerpt, copied from the message.
  - Fields: `talk` `+topics: a, b`; `test` `+subject:`, `+test:` (canonical preset name), `+score:`, `+self:`, `+unlisted: true`; `code-review` `+subject:`, `+test:`; `project-observation` `+project:` (preset Project id); `clarification` `+clarifies: <Evidence id>`; `discipline` (a Herzl Disciplinary note) `+type:` (אמינות, הפרת נוהל סגור, איחור, התחצפות, דיגום, טלפון, התנהגות בלתי הולמת, שילוב ראוי, הפרעה בשיעור, אי הבאת ציוד, בם, דוח 1, סולו, הקשב, אחר) and `+severity:` (קל, חמור, חמור מאוד), both required, `+treatment:` (optional text); any kind `+closes: <open Follow-up ids>` and `+herzl: <Herzl post id>` or `+weboneh: <Weboneh source id>` (optional, one word).
  - Each Follow-up it opens: `--- followup`, then its words from the message.
- Then any of, about Trainees with Evidence here (refs: `#<n>` = this Entry's n-th Evidence; or a stored Evidence id of that Trainee):
  - `--- assessment <tid> <skill id> <score 1–5> <agent|commander|trainee>`, `+evidence: <refs>`, then the reason.
  - `--- item <tid> <improve|keep> <agent|commander>`, `+from: <ref>`, then the text.
  - `--- status <tid> <good|watch|concern>`, `+evidence: <refs>`, then the reason. Refused when the card's Status is `by: commander`: propose instead.
  - `--- stage <tid>`, `+to: <stage>` (`none` = out of the process), `+evidence: <refs>`, then the reason if any. Only after the Commander confirmed it.
  - `--- snapshot <tid>`, then the text.
  - `--- retire <tid> <item id> <agent|commander>`, `+evidence: <refs>`, then the reason.
  - `--- next-talk <tid>`, then 2–3 lines, each `<מטרה> | <שאלה> | <על מה זה נשען>`.
  - `--- mind <tid>`, then one Mind edit per line ([mind.md](../mind.md)): `+ <section>: <bullet>`, `- <section>: <opening words of the bullet to drop>`, `= <section>: <the section's whole text>`. A `-` that matches no bullet, or several, is refused and lists the section's bullets.
- Last: `--- alert` (the reply's alert comes back in the result), or `--- alert <tid>` with a theme below it when that Trainee's pattern just reached its third time.

At most one of each change per Trainee (one `retire` per item), one Assessment per author per Trainee per Skill.

```
student-tracker-store … record-entry <<'ENTRY'
--- entry
דיברתי עם נועה, שוב נתקעה שעה על באג בלי לשאול אף אחד. ההורים שלה מתגרשים. לבדוק איך היא מסתדרת. העבודת צוות שלה זה 4
דני קיבל 85 בפוב.
--- evidence t-ab12cd talk 2026-10-30
+topics: דיבאג, בית
דיברתי עם נועה, שוב נתקעה שעה על באג בלי לשאול אף אחד. ההורים שלה מתגרשים. לבדוק איך היא מסתדרת.
--- followup
לבדוק איך היא מסתדרת.
--- evidence t-ab12cd note 2026-10-30
העבודת צוות שלה זה 4
--- evidence t-ef34gh test 2026-10-30
+subject: tabi
+test: FOV
+score: 85
דני קיבל 85 בפוב.
--- assessment t-ab12cd impl.debugging 2 agent
+evidence: #1, e-20261021-1010-k2-1
נתקעת שעה בלי לבקש עזרה, פעם שלישית
--- assessment t-ab12cd inter.teamwork 4 commander
+evidence: #2
המפקד: 4
--- snapshot t-ab12cd
נתקעת לבד על באגים ולא מבקשת עזרה; חזקה בצוות. הגירושים של ההורים מעיבים.
--- next-talk t-ab12cd
לברר מה עוצר אותה מלבקש עזרה | מה עבר לך בראש בשעה שנתקעת, לפני שפנית למישהו? | נתקעה לבד 3 פעמים (21/10, 28/10, 30/10)
לשמוע איך היא מחזיקה בבית | איך עוברים עלייך הימים האלה בבית? | ההורים מתגרשים — שיחה 30/10
--- mind t-ab12cd
- דפוסים חוזרים: נתקעת על באג בלי לבקש עזרה
+ דפוסים חוזרים: נתקעת על באג בלי לבקש עזרה — 3 פעמים (21/10, 28/10, 30/10)
+ אישי ורקע: ההורים מתגרשים — שיחה 30/10
--- alert t-ab12cd
נתקעת בלי לבקש עזרה
ENTRY
```

<!-- more -->
## Outside an Entry

- `record-assessments [--insist]` → `{assessments}` (+`changes`): a re-rate or an accepted proposal. `--- assessment` blocks of one Trainee citing stored Evidence ids, then optionally one `--- next-talk <tid>` block.
- `record-next-talk` → `{change, card}`: one `--- next-talk <tid>` block (the brief's lines). Not an Entry: "בטל" doesn't withdraw it.
- `record-snapshot` → `{change, card}`: one `--- snapshot <tid>` block.
- `record-mind` → `{trainee, at, bytes}`: one `--- mind <tid>` block, the whole page below it, replacing the old page: only to build or rebuild a page ([mind.md](../mind.md)). Not an Entry. Refused for an unknown or departed Trainee, an empty page, or one over 256 KiB.
