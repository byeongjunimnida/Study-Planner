import { raiseTimelineInk } from './migrate';
import { spreadTemplate } from './template';
import type { Stroke, TemplateBlock } from './types';

/** 백업에 담는 표와 각 표의 키 */
export const BACKUP_TABLES = {
  categories: 'id', distractions: 'id', days: 'date', tasks: 'id', planBlocks: 'id', dayCells: 'date', strokes: 'id',
  templateBlocks: 'id', settings: 'key', weeks: 'monday', monthlyGoals: 'id', quotes: 'id',
  settlements: 'id',
} as const;

export type BackupTable = keyof typeof BACKUP_TABLES;
export type BackupRows = Record<BackupTable, object[]>;

export interface Backup {
  app: 'study-planner';
  /** 저장 형식 번호. 데이터베이스 버전과 같다. */
  version: number;
  exportedAt: string;
  tables: BackupRows;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** 표마다 이것이 깨져 있으면 화면이 열리지 않는 항목들 */
const ROW_CHECK: Partial<Record<BackupTable, (r: Record<string, unknown>) => boolean>> = {
  categories: (r) => typeof r.name === 'string' && typeof r.color === 'string' && typeof r.kind === 'string',
  days: (r) => typeof r.review === 'string' && typeof r.goalText === 'string',
  tasks: (r) => typeof r.date === 'string' && typeof r.text === 'string',
  planBlocks: (r) => typeof r.date === 'string' && Number.isInteger(r.start) && Number.isInteger(r.end) && typeof r.label === 'string',
  templateBlocks: (r) => Number.isInteger(r.day) && Number.isInteger(r.start) && Number.isInteger(r.end) && typeof r.label === 'string',
  dayCells: (r) => isObject(r.cells) && Object.values(r.cells).every(isObject),
  strokes: (r) => typeof r.surface === 'string' && Array.isArray(r.points) && r.points.every((n) => typeof n === 'number'),
  monthlyGoals: (r) => typeof r.month === 'string' && typeof r.text === 'string',
  settlements: (r) => typeof r.praise === 'string' && typeof r.scold === 'string',
  quotes: (r) => typeof r.text === 'string',
};

export class BackupError extends Error {}

/** 백업 파일의 글을 읽고 확인한다. 문제가 있으면 사용자에게 보일 문구로 알린다. */
export function parseBackup(text: string, currentVersion: number): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError('백업 파일을 읽을 수 없어요. 파일이 손상되었을 수 있습니다.');
  }
  if (!isObject(data) || data.app !== 'study-planner' || !isObject(data.tables) || typeof data.version !== 'number') {
    throw new BackupError('공부 플래너의 백업 파일이 아니에요.');
  }
  if (data.version > currentVersion) {
    throw new BackupError('더 새로운 버전에서 만든 백업이에요. 앱을 닫았다가 다시 열어 업데이트한 뒤 시도해 주세요.');
  }
  // 4부터 기본 템플릿이 요일별로 나뉘었다.
  if (data.version < 4 && Array.isArray(data.tables.templateBlocks)) {
    data.tables.templateBlocks = spreadTemplate(data.tables.templateBlocks as TemplateBlock[]);
  }
  // 5부터 정산 글이 생겼다.
  if (data.version < 5) data.tables.settlements ??= [];
  for (const [name, key] of Object.entries(BACKUP_TABLES) as [BackupTable, string][]) {
    const rows = data.tables[name];
    const check = ROW_CHECK[name];
    const ok = Array.isArray(rows)
      && rows.every((r) => isObject(r) && typeof r[key] === 'string' && (!check || check(r)))
      && new Set(rows.map((r) => r[key])).size === rows.length;
    if (!ok) throw new BackupError('백업 파일의 내용이 올바르지 않아 가져오지 않았어요.');
  }
  // 6부터 하루 페이지의 시간표가 위로 올라갔다.
  if (data.version < 6) data.tables.strokes = (data.tables.strokes as Stroke[]).map(raiseTimelineInk);
  return data as unknown as Backup;
}
