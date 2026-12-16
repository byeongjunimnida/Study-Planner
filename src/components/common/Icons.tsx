import type { ReactNode } from 'react';

/** 선으로 그린 작은 아이콘 */
function Line({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="icon" aria-hidden="true">
      {children}
    </svg>
  );
}

export const UndoIcon = () => <Line><path d="M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3.5" /></Line>;
export const RedoIcon = () => <Line><path d="M15.5 5 20 9.5 15.5 14M19.5 9.5H10a5.5 5.5 0 0 0 0 11h3.5" /></Line>;
export const PrevIcon = () => <Line><path d="M14.5 5.5 8 12l6.5 6.5" /></Line>;
export const NextIcon = () => <Line><path d="M9.5 5.5 16 12l-6.5 6.5" /></Line>;
export const CloseIcon = () => <Line><path d="m6 6 12 12M18 6 6 18" /></Line>;
export const PlusIcon = () => <Line><path d="M12 5v14M5 12h14" /></Line>;
export const EditIcon = () => <Line><path d="m4 20 .9-4.2L16.2 4.5a1.8 1.8 0 0 1 2.5 0l.8.8a1.8 1.8 0 0 1 0 2.5L8.2 19.1 4 20ZM14 6.8l3.2 3.2" /></Line>;
/** 고양이 귀가 달린 체크 상자 */
export const CatCheckIcon = () => <Line><path d="M4.5 9.500V4l4.5 3h6l4.5-3v13.500a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3ZM8.3 13.700l2.7 2.6 4.7-5" /></Line>;
export const TrashIcon = () => <Line><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10.3 10.5v5.5M13.7 10.5v5.5" /></Line>;
export const LockIcon = () => <Line><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" /></Line>;
export const UnlockIcon = () => <Line><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V7a4 4 0 0 1 7.6-1.700M12 14.5v2" /></Line>;
export const CalendarIcon = () => <Line><rect x="4" y="5.5" width="16" height="15" rx="3" /><path d="M4 10.500h16M8.5 3v4M15.5 3v4M8 14.500h.01M12 14.500h.01M16 14.500h.01M8 17.500h.01M12 17.500h.01" /></Line>;
export const MoreIcon = () => <Line><path strokeWidth="3" d="M5.5 12h.01M12 12h.01M18.5 12h.01" /></Line>;
export const BookIcon = () => <Line><path d="M12 6.500C10 5 7 4.5 4 5v13.500c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V5c-3-.5-6 0-8 1.500ZM12 6.500V20" /></Line>;
export const GearIcon = () => (
  <Line>
    <circle cx="12" cy="12" r="3" />
    <path d="M10.4 3.5h3.2l.5 2.5 1.8 1 2.4-.8 1.6 2.8-1.9 1.7v2.1l1.9 1.7-1.6 2.8-2.4-.8-1.8 1-.5 2.5h-3.2l-.5-2.5-1.8-1-2.4.8-1.6-2.8L6 12.800v-2.1L4.1 9l1.6-2.8 2.4.8 1.8-1Z" />
  </Line>
);

/**
 * 필통에 세워 둔 모양의 도구. 펜촉이 위를 향한다.
 * 색은 app.css의 .tool-icon 규칙에서 정하고, 펜촉 색(tip)만 고른 카테고리를 따른다.
 */
function Upright({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 30 50" className="tool-icon" aria-hidden="true">{children}</svg>;
}

export const PenIcon = () => (
  <Upright>
    <path className="ink-nib" d="M15 3 18.5 14h-7Z" />
    <path className="steel" d="M11 13h8l1.5 6h-11Z" />
    <path className="ink-body" d="M9 19h12v31H9Z" />
    <path className="shine" d="M11.5 21h2v29h-2Z" />
  </Upright>
);

export const PlanPenIcon = ({ tip }: { tip?: string }) => (
  <Upright>
    <path style={{ fill: tip }} className="tip" d="M15 3 17.7 10h-5.400Z" />
    <path className="wood" d="M12.3 10h5.400L21.5 20h-13Z" />
    <path className="plan-body" d="M8.5 20h13v30h-13Z" />
    <path className="shine" d="M11.5 20h2.500v30h-2.500Z" />
    <path className="mark" d="M11.5 35v-5.500H17M18.5 38.500V44H13" />
  </Upright>
);

export const HighlighterIcon = ({ tip }: { tip?: string }) => (
  <Upright>
    <path style={{ fill: tip }} className="tip" d="M10.5 8 19.5 3v11h-9Z" />
    <path className="sleeve" d="M9.5 13.500h11L23 22H7Z" />
    <path className="hl-body" d="M5 22h20v28H5Z" />
    <path className="shine" d="M8 24h3v26H8Z" />
  </Upright>
);

/** 물감을 묻힌 붓 */
export const BrushIcon = ({ tip }: { tip?: string }) => (
  <Upright>
    <path style={{ fill: tip }} className="tip" d="M15 1C17 7 22 10 21.500 16 21 19 18.500 21 15 21s-6-2-6.500-5C8 10 13 7 15 1Z" />
    <path className="shine" d="M13 8c-2 3-3 5-2.500 8" />
    <path className="steel" d="M10 20h10l1 10H9Z" />
    <path className="brush-body" d="M9 30h12v20H9Z" />
  </Upright>
);

export const RedPenIcon = () => (
  <Upright>
    <path className="red-tip" d="M11 4h8v10h-8Z" />
    <path className="sleeve" d="M9.5 13.500h11L22.5 21h-15Z" />
    <path className="red-body" d="M5.5 21h19v29h-19Z" />
    <path className="stripe" d="m5.5 35 19-9M5.5 43l19-9M5.5 51l19-9" />
  </Upright>
);

export const EraserIcon = () => (
  <Upright>
    <path className="rubber" d="M6 13a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v13H6Z" />
    <path className="eraser-sleeve" d="M4.5 24h21v26h-21Z" />
    <path className="mark" d="M4.5 31h21M4.5 35h21" />
  </Upright>
);
