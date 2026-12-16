import { db } from '../db/schema';
import { repo } from '../db/repo';
import type { PenWidth } from '../domain/types';
import { createStore } from './store';

export type Tool = 'pen' | 'plan' | 'highlight' | 'red' | 'eraser';

export interface ToolState {
  tool: Tool;
  width: PenWidth;
  /** 계획 펜과 형광펜이 함께 쓰는 색 */
  categoryId: string | null;
  /** 팔레트로 고른 할 일. 계획 펜으로 그리면 이 할 일의 내용이 라벨이 된다. */
  taskId: string | null;
}

const store = createStore<ToolState>({ tool: 'highlight', width: 'thin', categoryId: null, taskId: null });
const KEY = 'tools';

export const useTools = store.use;
export const getTools = store.get;

export function setTools(patch: Partial<ToolState>) {
  const next = { ...store.get(), ...patch };
  store.set(next);
  void repo.setSetting(KEY, { width: next.width, categoryId: next.categoryId });
}

/** 색을 고른다. 계획 펜을 쓰고 있으면 그대로 두고, 아니면 형광펜을 든다. */
export function equip(categoryId: string, taskId: string | null = null) {
  setTools({ categoryId, taskId, tool: store.get().tool === 'plan' ? 'plan' : 'highlight' });
}

export async function loadTools() {
  const saved = (await db.settings.get(KEY))?.value as Partial<ToolState> | undefined;
  if (saved) store.set({ ...store.get(), width: saved.width ?? 'thin', categoryId: saved.categoryId ?? null });
  await equipExisting();
}

/** 고른 카테고리가 없거나 삭제됐으면 첫 번째 공부 카테고리를 고른다. */
export async function equipExisting() {
  const list = await db.categories.orderBy('order').toArray();
  if (list.some((c) => c.id === store.get().categoryId)) return;
  setTools({ categoryId: (list.find((c) => c.kind === 'study') ?? list[0])?.id ?? null, taskId: null });
}
