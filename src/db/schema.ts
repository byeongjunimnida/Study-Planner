import Dexie, { type EntityTable } from 'dexie';
import type {
  Category, Day, DayCells, Distraction, MonthlyGoal, PlanBlock, Quote, Setting, Settlement, Stroke, Task, TemplateBlock, Week, WeekdayBlock,
} from '../domain/types';
import { raiseTimelineInk } from '../domain/migrate';
import { spreadTemplate } from '../domain/template';
import { seedQuotes } from './quotes';
import { seedCategories, seedDistractions } from './seed';
import { upgradeToV2 } from './upgrade';

export class PlannerDB extends Dexie {
  categories!: EntityTable<Category, 'id'>;
  distractions!: EntityTable<Distraction, 'id'>;
  days!: EntityTable<Day, 'date'>;
  tasks!: EntityTable<Task, 'id'>;
  planBlocks!: EntityTable<PlanBlock, 'id'>;
  dayCells!: EntityTable<DayCells, 'date'>;
  strokes!: EntityTable<Stroke, 'id'>;
  templateBlocks!: EntityTable<WeekdayBlock, 'id'>;
  settings!: EntityTable<Setting, 'key'>;
  weeks!: EntityTable<Week, 'monday'>;
  monthlyGoals!: EntityTable<MonthlyGoal, 'id'>;
  quotes!: EntityTable<Quote, 'id'>;
  settlements!: EntityTable<Settlement, 'id'>;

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
    this.version(2).upgrade(upgradeToV2);
    this.version(3)
      .stores({ weeks: 'monday', monthlyGoals: 'id, month', quotes: 'id, order' })
      .upgrade((tx) => tx.table('quotes').bulkAdd(seedQuotes()));
    this.version(4).upgrade(async (tx) => {
      const template = tx.table<TemplateBlock>('templateBlocks');
      const spread = spreadTemplate(await template.toArray());
      await template.clear();
      await template.bulkAdd(spread);
    });
    this.version(5).stores({ settlements: 'id' });
    this.version(6).upgrade(async (tx) => {
      const strokes = tx.table<Stroke>('strokes');
      await strokes.bulkPut((await strokes.toArray()).map(raiseTimelineInk));
    });
    // 칸에 여가 항목이 생겼다. 예전 앱이 새 백업을 잘못 읽지 않도록 번호만 올린다.
    this.version(7).stores({});
    this.on('populate', (tx) => {
      tx.table('categories').bulkAdd(seedCategories());
      tx.table('distractions').bulkAdd(seedDistractions());
      tx.table('quotes').bulkAdd(seedQuotes());
    });
  }
}

export const db = new PlannerDB();
