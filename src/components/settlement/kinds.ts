import type { Summary } from '../../domain/stats';
import type { Category } from '../../domain/types';

export type Kind = Exclude<keyof Summary, 'byCategory' | 'byDistraction'>;

/** 정산에서 항상 같은 순서와 이름으로 보여준다. */
export const KINDS: { key: Kind; name: string }[] = [
  { key: 'study', name: '공부' }, { key: 'sleep', name: '수면' }, { key: 'leisure', name: '여가' },
  { key: 'distraction', name: '딴짓' }, { key: 'misc', name: '생활' }, { key: 'unrecorded', name: '기록 없음' },
];

export function kindColor(key: Kind, categories: Category[]): string {
  if (key === 'study') return 'var(--color-accent)';
  if (key === 'distraction') return 'var(--color-red)';
  if (key === 'unrecorded') return 'var(--color-line-faint)';
  return categories.find((c) => c.kind === key)?.color ?? 'var(--color-line)';
}
