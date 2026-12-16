import { db } from '../db/schema';
import { repo } from '../db/repo';
import type { PenWidth } from '../domain/types';
import { createStore } from './store';

export type Tool = 'pen' | 'plan' | 'highlight' | 'red' | 'eraser';
export type EraserKind = 'ink' | 'plan' | 'hl' | 'red';

export interface ToolState {
  tool: Tool;
  width: PenWidth;
  /** 계획 펜과 형광펜이 함께 쓰는 장착된 카테고리 */
  categoryId: string | null;
  eraser: EraserKind;
}

const store = createStore<ToolState>({ tool: 'highlight', width: 'thin', categoryId: null, eraser: 'hl' });
const KEY = 'tools';

export const useTools = store.use;
export const getTools = store.get;

export function setTools(patch: Partial<ToolState>) {
  const next = { ...store.get(), ...patch };
  store.set(next);
  void repo.setSetting(KEY, { width: next.width, categoryId: next.categoryId });
}

export async function loadTools() {
  const saved = (await db.settings.get(KEY))?.value as Partial<ToolState> | undefined;
  if (saved) store.set({ ...store.get(), ...saved });
  await equipExisting();
}

/** 장착된 카테고리가 없거나 삭제됐으면 첫 번째 공부 과목을 장착한다. */
export async function equipExisting() {
  const list = await db.categories.orderBy('order').toArray();
  if (list.some((c) => c.id === store.get().categoryId)) return;
  setTools({ categoryId: (list.find((c) => c.kind === 'study') ?? list[0])?.id ?? null });
}

/** S펜이 종이 어디서나 그려지는 도구인지 */
export function isInkTool(t: ToolState): boolean {
  return t.tool === 'pen' || (t.tool === 'eraser' && t.eraser === 'ink');
}
