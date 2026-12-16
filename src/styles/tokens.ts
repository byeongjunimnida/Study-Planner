/**
 * 디자인 토큰: 색·폰트·간격은 모두 여기에서만 정한다.
 * applyTokens()가 CSS 변수(--color-paper 등)로 등록한다.
 */
export const color = {
  /** 종이 바깥 배경(크림) */
  desk: '#F2ECE0',
  paper: '#FFFFFF',
  /** 연두색 헤더 띠 */
  band: '#E3EBD2',
  bandText: '#4F6039',
  /** 오늘 장의 날짜 칸 바탕 */
  today: '#F3F7EA',
  /** 입력 칸 */
  field: '#F8F5ED',
  line: '#D8D2C3',
  /** 시간표 10분 칸 경계(옅게) */
  lineFaint: '#EEEADF',
  text: '#3D3A34',
  textMuted: '#857F72',
  accent: '#66834A',
  onAccent: '#FFFFFF',
  danger: '#BF4B43',
  /** 빨간 펜 빗금 */
  red: '#DD6B62',
  ink: '#1E1E24',
  /** 기록이 있다는 작은 점 */
  record: '#EFB94B',
  backdrop: 'rgba(242, 236, 224, 0.66)',
  shadow: 'rgba(92, 78, 52, 0.18)',
} as const;

/** 월간 캘린더의 공부량 5단계(0, 2시간 미만, 4시간 미만, 6시간 미만, 6시간 이상) */
export const level = ['#FBF9F4', '#EAF1DD', '#D3E1BC', '#B3CA93', '#8FAE6A'] as const;

/** 도구 막대의 펜 그림에 쓰는 색 */
const toolColor = {
  steel: '#C9C6BE',
  sleeve: '#5E5A53',
  inkBody: '#4A4844',
  planBody: '#F1CE72',
  wood: '#F3DFBF',
  highlighterBody: '#CFE0A3',
  redBody: '#E58B82',
  brushBody: '#B98F68',
  rubber: '#F3B9B4',
  eraserSleeve: '#FBF7EC',
} as const;

/** 처음 설치할 때 들어가는 카테고리 색 */
export const seedColor = {
  sleep: '#66728F',
  misc: '#A6A7AD',
  leisure: '#E2D2AC',
} as const;

/** 카테고리 색 고르기에 나오는 파스텔 톤 */
export const palette = [
  '#A8C5E6', '#F0B7C1', '#B5D8B0', '#F5CFA0', '#C9B8E4', '#A6D8D4',
  '#F2E29B', '#E3B5D6', '#B9C6A0', '#E8B9A2', '#A9B6EA', '#C7D9E8',
] as const;

export const font = {
  body: "'SamsungOneKorean', 'One UI Sans KR VF', 'Noto Sans KR', 'Malgun Gothic', system-ui, sans-serif",
} as const;

/** 종이 위 글자 크기(종이 좌표 단위, 가로 1000 기준) */
export const paperFont = { xs: 17, sm: 20, md: 24, lg: 30, xl: 34, label: 25 } as const;

/** 종이 밖(도구 막대·창) 간격과 크기(px) */
const ui = { gap: 8, pad: 12, radius: 14, touch: 44, font: 15, fontSm: 13 } as const;

/** 종이 크기. 비율 1 : 1.3 */
export const paper = { width: 1000, height: 1300, pad: 28, radius: 8 } as const;

/** 가로 화면에서 두 장을 펼친 너비 */
export const spreadWidth = paper.width * 2;

/** 일반 펜 굵기 2단계(종이 좌표 단위) */
export const penWidth = { thin: 2.6, thick: 5.5 } as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export function applyTokens(root: HTMLElement = document.documentElement) {
  const set = (prefix: string, values: Record<string, string | number>, unit = '') => {
    for (const [k, v] of Object.entries(values)) root.style.setProperty(`--${prefix}-${kebab(k)}`, `${v}${unit}`);
  };
  set('color', color);
  set('tool', toolColor);
  set('level', Object.fromEntries(level.entries()));
  set('font', font);
  set('paper-font', paperFont, 'px');
  set('ui', ui, 'px');
  set('paper', paper, 'px');
}
