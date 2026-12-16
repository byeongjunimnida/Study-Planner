import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../db/schema';
import type { Category, CellMap, DateKey, Distraction, PlanBlock, Stroke, Task, TemplateBlock } from '../domain/types';

const NO_CATEGORIES: Category[] = [];
const NO_ITEMS: Distraction[] = [];
const NO_TASKS: Task[] = [];
const NO_BLOCKS: PlanBlock[] = [];
const NO_TEMPLATE: TemplateBlock[] = [];
const NO_STROKES: Stroke[] = [];
const NO_CELLS: CellMap = {};

export const useCategories = () => useLiveQuery(() => db.categories.orderBy('order').toArray()) ?? NO_CATEGORIES;

export function useCategoryMap(): Map<string, Category> {
  const list = useCategories();
  return useMemo(() => new Map(list.map((c) => [c.id, c])), [list]);
}

export const useDistractions = () => useLiveQuery(() => db.distractions.orderBy('order').toArray()) ?? NO_ITEMS;
export const useDay = (date: DateKey) => useLiveQuery(() => db.days.get(date), [date]);
export const useTasks = (date: DateKey) =>
  useLiveQuery(() => db.tasks.where('date').equals(date).sortBy('order'), [date]) ?? NO_TASKS;
export const usePlanBlocks = (date: DateKey) =>
  useLiveQuery(() => db.planBlocks.where('date').equals(date).sortBy('start'), [date]) ?? NO_BLOCKS;
export const useTemplateBlocks = () => useLiveQuery(() => db.templateBlocks.toArray()) ?? NO_TEMPLATE;
export const useCells = (date: DateKey) => useLiveQuery(() => db.dayCells.get(date), [date])?.cells ?? NO_CELLS;
export const useStrokes = (surface: string) =>
  useLiveQuery(() => db.strokes.where('surface').equals(surface).sortBy('createdAt'), [surface]) ?? NO_STROKES;
