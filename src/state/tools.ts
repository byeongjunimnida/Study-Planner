import { db } from '../db/schema';
import { repo } from '../db/repo';
import type { Category, PenWidth } from '../domain/types';
import { createStore } from './store';

export type Tool = 'pen' | 'plan' | 'highlight' | 'brush' | 'red' | 'eraser';

interface ToolState {
  tool: Tool;
  width: PenWidth;
  /** 계획 펜과 형광펜이 함께 쓰는 색. 형광펜일 때는 늘 공부 카테고리 */
  categoryId: string | null;
  /** 마지막으로 고른 공부 카테고리. 형광펜을 들면 이 색이 된다. */
  studyId: string | null;
  /** 붓에 묻은 물감. 수면이나 여가 계획 위에서 그으면 그 계획을 따른다. */
  brush: 'sleep' | 'leisure';
  /** 팔레트로 고른 할 일. 계획 펜으로 그리면 이 할 일의 내용이 라벨이 된다. */
  taskId: string | null;
}

const store = createStore<ToolState>({ tool: 'highlight', width: 'thin', categoryId: null, studyId: null, brush: 'sleep', taskId: null });
const KEY = 'tools';

export const useTools = store.use;
export const getTools = store.get;

export function setTools(patch: Partial<ToolState>) {
  const next = { ...store.get(), ...patch };
  if (next.tool === 'highlight' && next.categoryId !== next.studyId) Object.assign(next, { categoryId: next.studyId, taskId: null });
  store.set(next);
  void repo.setSetting(KEY, { width: next.width, categoryId: next.categoryId, studyId: next.studyId });
}

/** 색을 고른다. 붓을 들고 수면이나 여가를 고르면 붓의 물감만 바뀐다. 계획 펜을 쓰고 있으면 그대로 두고, 아니면 공부는 형광펜을, 나머지는 계획 펜을 든다. */
export function equip({ id, kind }: Pick<Category, 'id' | 'kind'>, taskId: string | null = null) {
  if (store.get().tool === 'brush' && (kind === 'sleep' || kind === 'leisure')) {
    setTools({ brush: kind, taskId: null });
    return;
  }
  const study = kind === 'study';
  const tool = study && store.get().tool !== 'plan' ? 'highlight' : 'plan';
  setTools({ categoryId: id, taskId, tool, ...(study && { studyId: id }) });
}

export async function loadTools() {
  const saved = (await db.settings.get(KEY))?.value as Partial<ToolState> | undefined;
  if (saved) store.set({ ...store.get(), width: saved.width ?? 'thin', categoryId: saved.categoryId ?? null, studyId: saved.studyId ?? null });
  await equipExisting();
}

/** 고른 카테고리가 없거나 삭제됐으면 첫 번째 공부 카테고리를 고른다. */
export async function equipExisting() {
  const list = await db.categories.orderBy('order').toArray();
  const now = store.get();
  const picked = list.find((c) => c.id === now.categoryId);
  const studies = list.filter((c) => c.kind === 'study');
  const study = studies.find((c) => c.id === now.studyId) ?? (picked?.kind === 'study' ? picked : studies[0]);
  const studyId = study?.id ?? null;
  if (picked && studyId === now.studyId) {
    setTools({});
    return;
  }
  setTools({ studyId, ...(!picked && { categoryId: studyId ?? list[0]?.id ?? null, taskId: null }) });
}
