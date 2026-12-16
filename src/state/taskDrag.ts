import type { Task } from '../domain/types';
import { createStore } from './store';

export interface TaskDrag {
  task: Task;
  x: number;
  y: number;
}

const store = createStore<TaskDrag | null>(null);
export const useTaskDrag = store.use;

/** 할 일을 놓을 수 있는 시간표. 놓았으면 true. */
type DropTarget = (drag: TaskDrag) => boolean;
const targets = new Set<DropTarget>();

export function registerDropTarget(fn: DropTarget) {
  targets.add(fn);
  return () => void targets.delete(fn);
}

export const moveTaskDrag = (drag: TaskDrag) => store.set(drag);
export const cancelTaskDrag = () => store.set(null);

export function dropTask(drag: TaskDrag) {
  store.set(null);
  for (const fn of targets) if (fn(drag)) return;
}
