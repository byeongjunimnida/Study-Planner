import { createContext, type RefObject } from 'react';

/** 시간표 안에서 지우개를 쓸 때 손글씨도 함께 지울 수 있게 이어 주는 통로 */
export interface InkEraser {
  /** 화면 좌표 구간에 닿은 획을 숨긴다. 이번 동작에서 하나라도 닿았으면 true. */
  extend(x0: number, y0: number, x1: number, y1: number): boolean;
  /** 숨긴 획을 실제로 지운다. */
  commit(): void;
}

export const InkEraserContext = createContext<RefObject<InkEraser | null> | null>(null);
