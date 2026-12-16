import Dexie, { type EntityTable } from 'dexie';
import type {
  Category, Day, DayCells, Distraction, PlanBlock, Setting, Stroke, Task, TemplateBlock,
} from '../domain/types';
import { seedCategories, seedDistractions } from './seed';

export class PlannerDB extends Dexie {
  categories!: EntityTable<Category, 'id'>;
  distractions!: EntityTable<Distraction, 'id'>;
  days!: EntityTable<Day, 'date'>;
  tasks!: EntityTable<Task, 'id'>;
  planBlocks!: EntityTable<PlanBlock, 'id'>;
  dayCells!: EntityTable<DayCells, 'date'>;
  strokes!: EntityTable<Stroke, 'id'>;
  templateBlocks!: EntityTable<TemplateBlock, 'id'>;
  settings!: EntityTable<Setting, 'key'>;

  constructor(name = 'study-planner') {
    super(name);
    this.version(1).stores({
      categories: 'id, order',
      distractions: 'id, order',
      days: 'date',
      tasks: 'id, date',
      planBlocks: 'id, date, categoryId',
      dayCells: 'date',
      strokes: 'id, surface',
      templateBlocks: 'id',
      settings: 'key',
    });
    this.on('populate', (tx) => {
      tx.table('categories').bulkAdd(seedCategories());
      tx.table('distractions').bulkAdd(seedDistractions());
    });
  }
}

export const db = new PlannerDB();
