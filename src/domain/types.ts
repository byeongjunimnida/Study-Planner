/** 'YYYY-MM-DD' */
export type DateKey = string;

export type CategoryKind = 'study' | 'sleep' | 'leisure' | 'misc';

export interface Category {
  id: string;
  kind: CategoryKind;
  name: string;
  color: string;
  order: number;
}

export interface Distraction {
  id: string;
  name: string;
  order: number;
}

/** 행이 있으면 "이미 만들어진 날"이므로 템플릿을 다시 적용하지 않는다. */
export interface Day {
  date: DateKey;
  createdAt: number;
  goalMinutes: number | null;
  goalText: string;
  review: string;
}

export type TaskStatus = 'none' | 'done' | 'partial' | 'failed';

export interface Task {
  id: string;
  date: DateKey;
  order: number;
  text: string;
  categoryId: string | null;
  status: TaskStatus;
  /** 다음날로 넘긴 할 일인지 */
  carried: boolean;
}

/** start 이상 end 미만의 10분 칸 범위 */
export interface CellRange {
  start: number;
  end: number;
}

export interface TemplateBlock extends CellRange {
  id: string;
  categoryId: string;
  /** 사용자가 적은 원문. 괄호는 화면에 보일 때만 제거한다. */
  label: string;
}

export interface PlanBlock extends TemplateBlock {
  date: DateKey;
  taskId: string | null;
}

/** 한 칸. 형광펜 색은 하나만 들어가고, 빨간 펜(딴짓)은 그 위에 겹칠 수 있다. */
export interface Cell {
  /** 형광펜 카테고리 */
  cat?: string;
  /** 빨간 펜 딴짓 항목 */
  red?: string;
}
/** 칸에 그려지는 두 층 */
export type CellLayer = keyof Cell;
export type CellMap = Record<number, Cell>;

export interface DayCells {
  date: DateKey;
  cells: CellMap;
}

export type PenWidth = 'thin' | 'thick';

export interface Stroke {
  id: string;
  /** 'day:날짜' 또는 'ext:날짜'(00~06시 팝업) */
  surface: string;
  width: PenWidth;
  color: string;
  /** [x, y, 필압, x, y, 필압, ...] 종이 기준 좌표 */
  points: number[];
  createdAt: number;
}

export interface Setting {
  key: string;
  value: unknown;
}
