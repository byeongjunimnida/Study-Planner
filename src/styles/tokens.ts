/**
 * 디자인 토큰: 색·폰트·간격은 모두 여기에서만 정한다.
 * applyTokens()가 CSS 변수(--color-paper 등)로 등록한다.
 */
export const color = {
  /** 종이 바깥 배경 */
  desk: '#E9E8EF',
  paper: '#FFFFFF',
  /** 연한 남보라색 헤더 띠 */
  band: '#D9DAF0',
  bandText: '#44476B',
  /** 회색 입력 칸 */
  field: '#F3F3F6',
  line: '#C9CAD6',
  /** 시간표 10분 칸 경계(옅게) */
  lineFaint: '#E6E6EE',
  text: '#33343F',
  textMuted: '#85879A',
  accent: '#6B6FA8',
  onAccent: '#FFFFFF',
  danger: '#C8484B',
  /** 빨간 펜 빗금 */
  red: '#D9534F',
  ink: '#1E1E24',
  backdrop: 'rgba(233, 232, 239, 0.6)',
  shadow: 'rgba(60, 62, 95, 0.18)',
} as const;

/** 처음 설치할 때 들어가는 카테고리 색 */
export const seedColor = {
  sleep: '#66728F',
  misc: '#A6A7AD',
  leisure: '#E2D2AC',
} as const;

/** 과목 색 고르기에 나오는 파스텔 톤 */
export const palette = [
  '#A8C5E6', '#F0B7C1', '#B5D8B0', '#F5CFA0', '#C9B8E4', '#A6D8D4',
  '#F2E29B', '#E3B5D6', '#B9C6A0', '#E8B9A2', '#A9B6EA', '#C7D9E8',
] as const;

export const font = {
  body: "'SamsungOneKorean', 'One UI Sans KR VF', 'Noto Sans KR', 'Malgun Gothic', system-ui, sans-serif",
} as const;

/** 종이 위 글자 크기(종이 좌표 단위, 가로 1000 기준) */
export const paperFont = { xs: 17, sm: 20, md: 24, lg: 30, xl: 54 } as const;

/** 종이 밖(도구 막대·창) 간격과 크기(px) */
export const ui = { gap: 8, pad: 12, radius: 10, touch: 44, font: 15, fontSm: 13 } as const;

/** 종이 크기. 비율 1 : 1.3 */
export const paper = { width: 1000, height: 1300, pad: 28, radius: 8 } as const;

/** 일반 펜 굵기 2단계(종이 좌표 단위) */
export const penWidth = { thin: 2.6, thick: 5.5 } as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export function applyTokens(root: HTMLElement = document.documentElement) {
  const set = (prefix: string, values: Record<string, string | number>, unit = '') => {
    for (const [k, v] of Object.entries(values)) root.style.setProperty(`--${prefix}-${kebab(k)}`, `${v}${unit}`);
  };
  set('color', color);
  set('font', font);
  set('paper-font', paperFont, 'px');
  set('ui', ui, 'px');
  set('paper', paper, 'px');
}
