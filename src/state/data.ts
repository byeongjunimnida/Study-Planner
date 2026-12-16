import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../db/schema';
import type { Category, CellMap, DateKey, DayCells, Distraction, MonthKey, MonthlyGoal, PlanBlock, Quote, Stroke, Task, TemplateBlock } from '../domain/types';

const NO_CATEGORIES: Category[] = [];
const NO_ITEMS: Distraction[] = [];
const NO_TASKS: Task[] = [];
const NO_BLOCKS: PlanBlock[] = [];
const NO_TEMPLATE: TemplateBlock[] = [];
const NO_STROKES: Stroke[] = [];
const NO_DAYS: DayCells[] = [];
const NO_QUOTES: Quote[] = [];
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
/** 요일(월 0 ~ 일 6)의 기본 템플릿 */
export const useTemplateBlocks = (day: number): TemplateBlock[] =>
  useLiveQuery(() => db.templateBlocks.filter((b) => b.day === day).sortBy('start'), [day]) ?? NO_TEMPLATE;
export const useCells = (date: DateKey) => useLiveQuery(() => db.dayCells.get(date), [date])?.cells ?? NO_CELLS;
export const useStrokes = (surface: string) =>
  useLiveQuery(() => db.strokes.where('surface').equals(surface).sortBy('createdAt'), [surface]) ?? NO_STROKES;

/** 기간 안의 칠한 기록(양 끝 포함) */
export const useCellsBetween = (from: DateKey, to: DateKey) =>
  useLiveQuery(() => db.dayCells.where('date').between(from, to, true, true).toArray(), [from, to]) ?? NO_DAYS;
export const useWeek = (monday: DateKey) => useLiveQuery(() => db.weeks.get(monday), [monday]);
export const useQuotes = () => useLiveQuery(() => db.quotes.orderBy('order').toArray()) ?? NO_QUOTES;
export const useQuote = (id: string | null | undefined) =>
  useLiveQuery(() => (id ? db.quotes.get(id) : undefined), [id]);
/** 불러오는 중이면 undefined */
export const useGoals = (month: MonthKey): MonthlyGoal[] | undefined =>
  useLiveQuery(() => db.monthlyGoals.where('month').equals(month).sortBy('order'), [month]);
