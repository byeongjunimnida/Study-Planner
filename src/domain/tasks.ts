import { addDays } from './date';
import type { Task, TaskStatus } from './types';

const NEXT: Record<TaskStatus, TaskStatus> = {
  none: 'done',
  done: 'partial',
  partial: 'failed',
  failed: 'none',
};

/** 빈칸 → ✓ → △ → ✗ → 빈칸 */
export function nextStatus(s: TaskStatus): TaskStatus {
  return NEXT[s];
}

export function nextOrder(tasks: { order: number }[]): number {
  return tasks.reduce((max, t) => Math.max(max, t.order + 1), 0);
}

/** 다음날 목록 끝에 복사한다. 이미 넘긴 할 일이면 null. */
export function carryToNextDay(
  task: Task,
  nextDayTasks: Task[],
  newId: () => string,
): { original: Task; copy: Task } | null {
  if (task.carried) return null;
  return {
    original: { ...task, carried: true },
    copy: {
      ...task,
      id: newId(),
      date: addDays(task.date, 1),
      order: nextOrder(nextDayTasks),
      status: 'none',
      carried: false,
    },
  };
}
