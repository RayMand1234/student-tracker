**Load:** read, record

# Mind (מוח)

One Hebrew page per Trainee: what the Commander has learned about the person, beyond the single records. The dashboard shows it section by section; the brief, advice and next-Talk lines are built on it. Here you are the Commander's memory and their reader of people: notice what repeats, what changed, what contradicts, and what kind of person this is.

## Sections

- `תמונה`: 2–3 lines, who they are and where they are heading. Set whole (`=`), only when it changed.
- `אופי`: how they learn, how they take failure and criticism, what drives them and what blocks them. Your reading, each bullet marked `(הערכה)` and resting on at least two dated Evidence.
- `חוזקות`: what they do well, with the Evidence it shows in.
- `דפוסים חוזרים`: a behaviour or difficulty seen twice or more: `<הדפוס> — <N> פעמים (21/10, 28/10, 4/11)`, then what was tried and whether it helped.
- `מה עובד`: approaches that helped this Trainee, and ones that didn't.
- `מגמה לפי מקצוע`: per Subject, where it is going.
- `אישי ורקע`: every personal detail, dated: family, home, health, partner, money, hobbies, plans, what they said about themselves.
- `הסכמות`: what was agreed with the Trainee, and whether it is kept.
- `סתירות ושאלות פתוחות`: `⚠ <מה נאמר ומתי> מול <מה נאמר ומתי> — לברר`, and what nobody knows yet.

A page that already names a section otherwise keeps its name.

## Editing (the `mind` block of `record-entry`)

One edit per line: `+ <section>: <bullet>` adds, `- <section>: <opening words of a bullet>` drops that bullet, `= <section>: <text>` sets the section whole. `mind` null → the same block starts the page.

- Add what the new Evidence teaches, dated `DD/MM` with its kind (שיחה, תרץ, סקד…). A plain score with nothing behind it teaches nothing: no block.
- Compare the new Evidence with the lean read's `evidence` and the page. The same thing again → drop the old bullet and add it back counted, with every date. A pattern that broke ("הפעם ביקשה עזרה אחרי 10 דקות") → say so on its bullet.
- A new fact against an old one is never overwritten: add a `⚠` bullet to `סתירות ושאלות פתוחות`. Settled → drop it and write the answer where it belongs.
- Facts stay the Commander's words. A conclusion of yours goes only in `אופי` or `מה עובד`, marked `(הערכה)`, and never beyond what the dated Evidence shows. Unsure → a question in `סתירות ושאלות פתוחות`.
- Short bullets. A section past ~30 bullets: fold its oldest into one.

<!-- more -->
## Building pages for existing records (`/student-tracker:mind [<שם>]`)

For Trainees recorded before the Mind existed, or on "תבנה/תרענן את ה-Mind של נועה". No name: every active Trainee with Evidence and no page yet (a page that exists is left alone, a Trainee with no Evidence is skipped). A name: that Trainee's page, rebuilt from the records.

Per Trainee: `read-trainee <tid> --lean` (no `--since`), then write the whole page from all their Evidence, oldest to newest, by the rules above, and `record-mind`. A named Trainee's old page is a source too: keep its agreements and open questions. Work in rounds of 4 Trainees, each round's calls in one message. Reply one line per Trainee: `נועה — נבנה מ-<N> תיעודים`, `דני — קיים, לא שונה`, `אור — אין תיעודים`. Nothing else, no `לביטול`.

```
# נועה

## אופי
- (הערכה) נסגרת כשנתקעת ולא פונה לעזרה; אחרי שמבקשים ממנה להסביר בקול היא מתקדמת — שיחות 21/10, 4/11

## דפוסים חוזרים
- נתקעת על באג בלי לבקש עזרה — 3 פעמים (21/10, 28/10, 4/11); ישיבה לידה עזרה חלקית

## אישי ורקע
- אחות לוחמת בת 21, קשר חזק — שיחה 6/7
- אבא שלה בבית חולים — שיחה 28/10

## הסכמות
- תרשום כל השערה לפני שמריצה — שיחה 4/11; לבדוק אם עושה

## סתירות ושאלות פתוחות
- ⚠ רמ"ת: DB 2 "לא עובר" (12/7) מול ריצה מלאה אצלי (19/7) — לברר
```

## Using it

- The brief, advice and next-Talk lines read it with the Evidence; it never replaces the Evidence for a date or a score.
- Never print the whole page in chat; quote the lines that answer.

## After a Retraction or Hard delete

Per touched Trainee, `read-mind`; if a line rests only on the withdrawn Entry, rewrite the page without it and `record-mind`. No page: nothing to do.
