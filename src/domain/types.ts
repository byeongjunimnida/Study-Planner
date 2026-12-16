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

/** 요일별 기본 템플릿의 블록 */
export interface WeekdayBlock extends TemplateBlock {
  /** 월요일 0 ~ 일요일 6 */
  day: number;
}

export interface PlanBlock extends TemplateBlock {
  date: DateKey;
  taskId: string | null;
}

/** 한 칸. 형광펜(공부)과 붓(수면·여가)은 한 칸에 하나만 들어가고, 빨간 펜(딴짓)은 그 위에 겹칠 수 있다. */
export interface Cell {
  /** 형광펜이나 붓의 카테고리 */
  cat?: string;
  /** 여가를 칠하고 고른 항목(친구, 게임 등). 고르지 않았으면 없음 */
  item?: string;
  /** 빨간 펜 딴짓 항목 */
  red?: string;
  /** 한 번에 그은 덩어리의 이름. 지우개는 덩어리째 지운다. */
  catMark?: string;
  redMark?: string;
}
/** 칸에 그려지는 두 층 */
export type CellLayer = 'cat' | 'red';
export type CellMap = Record<number, Cell>;

export interface DayCells {
  date: DateKey;
  cells: CellMap;
}

export type PenWidth = 'thin' | 'thick';

export interface Stroke {
  id: string;
  /** 'day:날짜', 'ext:날짜'(00~06시 팝업), 'week:월요일'(한 주 총평) */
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

/** 'YYYY-MM' */
export type MonthKey = string;

/** 한 주 총평. 월요일 날짜로 구분한다. */
export interface Week {
  monday: DateKey;
  praise: string;
  reflect: string;
  memo: string;
  /** 이 주에 나온 명언 */
  quoteId: string | null;
}

export interface MonthlyGoal {
  id: string;
  month: MonthKey;
  order: number;
  text: string;
  /** 월간 정산에서 확인한 결과 */
  result: null | 'done' | 'partial' | 'failed';
}

/** 정산에 적은 글. 숫자는 저장하지 않고 기록에서 매번 다시 계산한다. */
export interface Settlement {
  /** 월간 'm:2026-12', 연간 'y:2026' */
  id: string;
  praise: string;
  scold: string;
  /** 끝까지 본 시각. 아직이면 null */
  completedAt: number | null;
}

export interface Quote {
  id: string;
  text: string;
  order: number;
}
