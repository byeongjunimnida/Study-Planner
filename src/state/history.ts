import { revert, type Change } from '../db/changes';
import { db } from '../db/schema';
import { emptyHistory, push, redo, undo, type History } from '../domain/history';
import { createStore } from './store';

const store = createStore<History<Change[]>>(emptyHistory());
export const useHistory = store.use;

let epoch = 0;

/** 저장이 끝나면 실행 취소 이력에 남긴다. */
export async function record(saved: Promise<Change[]>): Promise<void> {
  const started = epoch;
  const changes = await saved;
  if (changes.length && started === epoch) store.set(push(store.get(), changes));
}

export async function undoLast() {
  const { history, entry } = undo(store.get());
  if (!entry) return;
  store.set(history);
  await revert(db, entry, 'undo');
}

export async function redoLast() {
  const { history, entry } = redo(store.get());
  if (!entry) return;
  store.set(history);
  await revert(db, entry, 'redo');
}

export function clearHistory() {
  epoch++;
  store.set(emptyHistory());
}
