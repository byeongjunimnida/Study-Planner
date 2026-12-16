import type { Transaction } from 'dexie';
import { dropExtendedTemplate, migrateCells } from '../domain/migrate';
import type { Category, DayCells, PlanBlock, Task, TemplateBlock } from '../domain/types';
import { RETIRED_CATEGORIES } from './seed';

/** 1 → 2: 빨간 펜 겹치기, 예상 시간 제거, 템플릿 00~06시 제거, 기본 카테고리 정리 */
export async function upgradeToV2(tx: Transaction) {
  const days = (await tx.table<DayCells>('dayCells').toArray()).map((d) => ({ ...d, cells: migrateCells(d.cells) }));
  await tx.table('dayCells').bulkPut(days);

  const tasks = await tx.table<Task & { estMinutes?: unknown }>('tasks').toArray();
  await tx.table('tasks').bulkPut(tasks.map(({ estMinutes: _removed, ...t }) => t));

  const template = dropExtendedTemplate(await tx.table<TemplateBlock>('templateBlocks').toArray());
  await tx.table('templateBlocks').clear();
  await tx.table('templateBlocks').bulkAdd(template);

  const used = new Set<string | null | undefined>([
    ...tasks.map((t) => t.categoryId),
    ...template.map((b) => b.categoryId),
    ...(await tx.table<PlanBlock>('planBlocks').toArray()).map((b) => b.categoryId),
    ...days.flatMap((d) => Object.values(d.cells).map((c) => c.cat)),
  ]);
  await tx.table('categories').bulkDelete(RETIRED_CATEGORIES.filter((id) => !used.has(id)));

  const categories = tx.table<Category>('categories');
  const misc = await categories.get('misc');
  if (misc?.name === '잡다한 것') await tx.table('categories').update('misc', { name: '생활' });
  await tx.table('categories').update('leisure', { order: 1 });
  await tx.table('categories').update('misc', { order: 2 });
}
