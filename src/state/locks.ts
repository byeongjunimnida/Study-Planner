import { useLiveQuery } from 'dexie-react-hooks';
import { createContext } from 'react';
import { repo } from '../db/repo';
import { db } from '../db/schema';
import type { Tool } from './tools';

/** 페이지마다 따로 잠그는 펜. 잠근 종류는 지우개가 건너뛴다. */
type LockTool = Exclude<Tool, 'eraser'>;
type Locks = Partial<Record<LockTool, boolean>>;

const NONE: Locks = {};
const keyOf = (page: string) => `locks:${page}`;

/** 지금 그리고 있는 페이지의 잠금 상태 */
export const LocksContext = createContext<Locks>(NONE);

export function usePageLocks(page: string): Locks {
  return (useLiveQuery(() => db.settings.get(keyOf(page)), [page])?.value as Locks | undefined) ?? NONE;
}

/** 보이는 페이지가 모두 잠긴 펜만 잠금으로 표시한다. */
export function useSharedLocks(pages: string[]): Locks {
  const rows = useLiveQuery(() => db.settings.bulkGet(pages.map(keyOf)), [pages.join()]);
  if (!rows?.length) return NONE;
  const all = (tool: LockTool) => rows.every((r) => (r?.value as Locks | undefined)?.[tool]);
  return { pen: all('pen'), plan: all('plan'), highlight: all('highlight'), brush: all('brush'), red: all('red') };
}

export async function setLock(pages: string[], tool: LockTool, locked: boolean) {
  await db.transaction('rw', db.settings, async () => {
    for (const page of pages) {
      const now = (await db.settings.get(keyOf(page)))?.value as Locks | undefined;
      await repo.setSetting(keyOf(page), { ...now, [tool]: locked });
    }
  });
}
