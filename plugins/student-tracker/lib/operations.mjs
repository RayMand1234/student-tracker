// The store operations by their CLI names, each from its arguments and text payload. Shared by
// the local commands and the plan step, so both backends run the same call with the same parsing.
import { parseCycle, parseEntry, parseAssessments, parseCycleChange, parseTraineeChange, parseSettings, parsePlaybookItem, parseNextTalk, parseSnapshot, parseMind } from './payload.mjs';

const OPERATIONS = {
  connect: (store) => store.connect(),
  start: (store, { alert }) => {
    const connect = store.connect();
    if (connect.setup !== 'done') return { connect };
    // An archived Cycle finishes nothing and takes no drafts.
    const live = connect.archived ? {} : { resumePending: store.resumePending() };
    const drafts = connect.archived ? {} : { drafts: store.readDrafts() };
    // The roster only: a Trainee's card comes with read-trainee. `--alert`: the reply's alert too.
    const team = store.readTeam().map(({ id, name, active, left, lastTalk, status, evalStage }) => ({ id, name, active, ...(left ? { left } : {}), lastTalk, status: status?.value ?? null, evalStage }));
    return { connect, ...live, cycle: store.readCycle(), team, ...drafts, ...(alert && !connect.archived ? store.takeAlert() : {}) };
  },
  'close-draft': (store, { args }) => store.closeDraft(args[0], args[1]),
  'create-cycle': (store, { input }) => store.createCycle(parseCycle(input())),
  'finish-setup': (store) => store.finishSetup(),
  'read-cycle': (store) => store.readCycle(),
  'read-team': (store) => store.readTeam(),
  'read-trainee': (store, { args, since, retracted, lean }) => store.readTrainee(args[0], { since, retracted, lean }),
  'record-entry': (store, { input, insist }) => store.recordEntry({ ...parseEntry(input()), insist }),
  'read-playbook': (store, { args }) => store.readPlaybook(args[0], { skills: args.slice(1) }),
  'read-status': (store) => store.readStatus(),
  'take-alert': (store, { args }) => store.takeAlert(args.length ? { pattern: { trainee: args[0], theme: args.slice(1).join(' ') } } : {}),
  'record-next-talk': (store, { input }) => {
    const { trainee, questions } = parseNextTalk(input());
    return store.recordNextTalk(trainee, questions);
  },
  'read-mind': (store, { args }) => store.readMind(args[0]),
  'record-mind': (store, { input }) => {
    const { trainee, text } = parseMind(input());
    return store.recordMind(trainee, text);
  },
  'record-snapshot': (store, { input }) => {
    const { trainee, text } = parseSnapshot(input());
    return store.recordSnapshot(trainee, text);
  },
  'record-assessments': (store, { input, insist }) => {
    const { trainee, assessments, nextTalk } = parseAssessments(input());
    return store.recordAssessments(trainee, assessments, { insist, nextTalk });
  },
  'update-trainee': (store, { args, input }) => store.updateTrainee(args[0] ?? null, parseTraineeChange(input())),
  'update-settings': (store, { input }) => store.updateSettings(parseSettings(input())),
  'update-cycle': (store, { input }) => store.updateCycle(parseCycleChange(input())),
  'save-playbook-item': (store, { args, input }) => store.savePlaybookItem({ ...(args[0] ? { id: args[0] } : {}), ...parsePlaybookItem(input()) }),
  'retire-playbook-item': (store, { args }) => store.retirePlaybookItem(args[0]),
  'hide-playbook-item': (store, { args }) => store.hidePlaybookItem(args[0], true),
  'unhide-playbook-item': (store, { args }) => store.hidePlaybookItem(args[0], false),
  'flip-sensitive': (store, { args, category }) => store.flipSensitive(args[0], { category }),
  'retract-entry': (store, { args }) => store.retractEntry(args[0]),
  'hard-delete': (store, { args }) => store.hardDelete(args[0]),
  'resume-pending': (store) => store.resumePending(),
  'copy-commander-scope': (store, { args }) => store.copyCommanderScope(args[0]),
  'archive-cycle': (store, { args }) => store.archiveCycle(args[0]),
  'rebuild-card': (store, { args }) => store.rebuildCard(args[0]),
};

export const isOperation = (op) => Object.hasOwn(OPERATIONS, op);

// `input`: the text payload, or a function giving it (read only by operations that take one).
export function runOperation(store, op, { args = [], input = '', since, retracted = false, insist = false, lean = false, alert = false, category } = {}) {
  const payload = typeof input === 'function' ? input : () => input;
  return OPERATIONS[op](store, { args, input: payload, since, retracted, insist, lean, alert, category });
}
