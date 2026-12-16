import type { ReactNode } from 'react';
import { useCategories } from '../../state/data';
import { redoLast, undoLast, useHistory } from '../../state/history';
import { setLock, useSharedLocks } from '../../state/locks';
import { equip, setTools, useTools, type Tool } from '../../state/tools';
import { CategoryChips } from '../common/CategoryChips';
import { BrushIcon, EraserIcon, HighlighterIcon, LockIcon, PenIcon, PlanPenIcon, RedoIcon, RedPenIcon, UndoIcon } from '../common/Icons';

interface Props {
  left?: ReactNode;
  right?: ReactNode;
  /** 템플릿 편집에서는 계획 펜과 지우개만 쓰고, 할 일 팔레트가 없으므로 색을 여기서 고른다. */
  planOnly?: boolean;
  /** 지금 보이는 페이지들. 고른 펜을 한 번 더 누르면 이 페이지에서 그 펜이 잠긴다. */
  pages: string[];
}

export function Toolbar({ left, right, planOnly, pages }: Props) {
  const state = useTools();
  const categories = useCategories();
  const history = useHistory();
  const locks = useSharedLocks(pages);
  const current = categories.find((c) => c.id === state.categoryId);
  const study = categories.find((c) => c.id === state.studyId);
  const paint = categories.find((c) => c.kind === state.brush);
  const usesColor = state.tool === 'plan' || state.tool === 'highlight';

  const tools: { tool: Tool; name: string; icon: ReactNode }[] = [
    { tool: 'pen', name: '일반 펜', icon: <PenIcon /> },
    { tool: 'plan', name: '계획 펜', icon: <PlanPenIcon tip={current?.color} /> },
    { tool: 'highlight', name: '형광펜(공부)', icon: <HighlighterIcon tip={study?.color} /> },
    { tool: 'brush', name: '붓(수면·여가)', icon: <BrushIcon tip={paint?.color} /> },
    { tool: 'red', name: '빨간 펜(딴짓)', icon: <RedPenIcon /> },
    { tool: 'eraser', name: '지우개', icon: <EraserIcon /> },
  ];

  const choose = (tool: Tool) => {
    if (tool !== state.tool) setTools({ tool });
    else if (tool !== 'eraser') void setLock(pages, tool, !locks[tool]);
  };
  const locked = state.tool !== 'eraser' && locks[state.tool];

  return (
    <div className="toolbar">
      {left}
      <div className="pen-tray" role="group" aria-label="도구">
        {tools.filter((t) => !planOnly || t.tool === 'plan' || t.tool === 'eraser').map(({ tool, name, icon }) => (
          <button key={tool} type="button" className="tool" aria-label={tool !== 'eraser' && locks[tool] ? `${name}, 잠김` : name} aria-pressed={state.tool === tool} onClick={() => choose(tool)}>
            {icon}
            {tool !== 'eraser' && locks[tool] && <span className="lock-badge"><LockIcon /></span>}
          </button>
        ))}
      </div>
      <div className="button-group">
        <button type="button" className="icon-button" aria-label="실행 취소" disabled={!history.past.length} onClick={() => void undoLast()}><UndoIcon /></button>
        <button type="button" className="icon-button" aria-label="다시 실행" disabled={!history.future.length} onClick={() => void redoLast()}><RedoIcon /></button>
      </div>
      <div className="tool-options">
        {locked && <span className="current-color"><LockIcon />잠금 중</span>}
        {state.tool === 'pen' && (['thin', 'thick'] as const).map((width) => (
          <button
            key={width} type="button" className="icon-button" aria-label={width === 'thin' ? '가늘게' : '굵게'}
            aria-pressed={state.width === width} onClick={() => setTools({ width })}
          >
            <span className={`pen-line ${width}`} />
          </button>
        ))}
        {usesColor && !planOnly && current && (
          <span className="current-color"><span className="dot" style={{ background: current.color }} />{current.name}</span>
        )}
        {state.tool === 'plan' && planOnly && (
          <CategoryChips categories={categories} selected={state.categoryId} onSelect={(id) => equip(categories.find((c) => c.id === id)!)} />
        )}
      </div>
      {right}
    </div>
  );
}
