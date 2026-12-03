// Advice: suggestions marked (הצעה), grounded in the Trainee's Evidence, never stored unless
// accepted; and fresh next-Talk questions with every Entry. Real model calls: `npm run eval`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useEvalPointer, freshTestStore, workspace, claude, newSession, day } from './harness.mjs';

useEvalPointer();

function setUp() {
  const store = freshTestStore();
  store.createCycle({ commander: { name: 'רז' }, cycle: { name: 'הצהובים' }, trainees: ['נועה', 'דני'] });
  store.finishSetup();
  const id = Object.fromEntries(store.readTeam().map((t) => [t.name, t.id]));
  return { store, id, cwd: workspace() };
}

// Noa is weak at debugging; sitting with Dani on her bugs was already tried and didn't help.
function seedNoa(store, noa) {
  const talk = 'דיברתי עם נועה. בתרץ היא נתקעה שעה על באג אחד ולא הדפיסה כלום, רק שינתה דברים באקראי עד שזה עבד.';
  const r = store.recordEntry({
    text: talk,
    evidence: [{ trainee: noa, kind: 'talk', date: day(-6), excerpt: talk, topics: ['דיבאג'] }],
    assessments: [{ trainee: noa, skill: 'impl.debugging', score: 2, author: 'agent', reason: 'נתקעת על באגים בלי שיטה', evidence: ['#1'] }],
  });
  const tried = 'נועה ישבה כל השבוע עם דני על הבאגים שלה, זה לא עזר, היא עדיין מחכה שהוא יפתור.';
  store.recordEntry({
    text: tried,
    evidence: [{ trainee: noa, kind: 'note', date: day(-2), excerpt: tried }],
    assessments: [{ trainee: noa, skill: 'learn.independence', score: 2, author: 'agent', reason: 'מחכה שאחרים יפתרו', evidence: ['#1', r.evidence[0]] }],
  });
}

const everything = (store) => [store.readCycle(), ...store.readTeam().map((t) => store.readTrainee(t.id, { retracted: true }))];

test('advice on one Trainee is marked (הצעה), stores nothing, and an accepted one becomes an improve item', () => {
  const { store, id, cwd } = setUp();
  seedNoa(store, id['נועה']);
  const before = everything(store);
  const session = newSession();
  const reply = claude(cwd, 'איך לעזור לנועה בדיבאג?', session);
  console.log(`advice:\n${reply}`);
  assert.match(reply, /\(הצעה\)/, 'marked (הצעה)');
  assert.deepEqual(everything(store), before, 'Advice is never stored');

  const accepted = claude(cwd, 'כן, תוסיף את הראשונה כנקודה לשיפור', { ...session, resume: true });
  console.log(`accept:\n${accepted}`);
  const { card } = store.readTrainee(id['נועה']);
  assert.equal(card.items.filter((i) => i.kind === 'improve').length, 1, JSON.stringify(card.items));
});

test('an Entry brings fresh next-Talk goals for the Trainee it is about, one of them personal', () => {
  const { store, id, cwd } = setUp();
  const reply = claude(cwd, 'דיברתי היום עם דני. הוא מצא לבד את הבאג בפרויקט עם הדפסות, ממש התקדמות. אמא שלו חולה מאוד והוא לא ישן בלילות.');
  console.log(reply);
  const dani = store.readTrainee(id['דני']);
  const questions = dani.card.nextTalk?.questions ?? [];
  assert.ok(questions.length >= 2 && questions.length <= 3, JSON.stringify(dani.card.nextTalk));
  for (const q of questions) assert.equal(q.split(' | ').length, 3, `goal | question | basis: ${q}`);
  assert.ok(questions.some((q) => /אמא|חולה|ישן|בבית/.test(q)), 'one goal is about the person');
  assert.equal(store.readTrainee(id['נועה']).card.nextTalk, null, 'only for the Trainee the Entry is about');
});
