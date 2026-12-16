import type { ReactNode } from 'react';
import { useCategories } from '../../state/data';
import { redoLast, undoLast, useHistory } from '../../state/history';
import { setTools, useTools, type EraserKind, type Tool } from '../../state/tools';
import { CategoryChips } from '../common/CategoryChips';

const TOOLS: { tool: Tool; name: string }[] = [
  { tool: 'pen', name: '일반 펜' },
  { tool: 'plan', name: '계획 펜' },
  { tool: 'highlight', name: '형광펜' },
  { tool: 'red', name: '빨간 펜' },
  { tool: 'eraser', name: '지우개' },
];
const ERASERS: { kind: EraserKind; name: string }[] = [
  { kind: 'ink', name: '일반 펜' },
  { kind: 'plan', name: '계획 블록' },
  { kind: 'hl', name: '형광펜' },
  { kind: 'red', name: '빨간 펜' },
];

interface Props {
  left?: ReactNode;
  right?: ReactNode;
  /** 템플릿 편집에서는 계획 펜과 계획 지우개만 쓴다. */
  planOnly?: boolean;
}

export function Toolbar({ left, right, planOnly }: Props) {
  const state = useTools();
  const categories = useCategories();
  const history = useHistory();
  const tools = planOnly ? TOOLS.filter((t) => t.tool === 'plan' || t.tool === 'eraser') : TOOLS;

  return (
    <div className="toolbar">
      {left}
      <div className="tool-group" role="group" aria-label="도구">
        {tools.map(({ tool, name }) => (
          <button key={tool} type="button" className={`tool tool-${tool}`} aria-pressed={state.tool === tool} onClick={() => setTools({ tool })}>
            {name}
          </button>
        ))}
      </div>
      <div className="tool-group">
        <button type="button" aria-label="실행 취소" disabled={!history.past.length} onClick={() => void undoLast()}>↶</button>
        <button type="button" aria-label="다시 실행" disabled={!history.future.length} onClick={() => void redoLast()}>↷</button>
      </div>
      {right}
      <div className="tool-options">
        {state.tool === 'pen' && (
          <div className="chips">
            <button type="button" className="chip" aria-pressed={state.width === 'thin'} onClick={() => setTools({ width: 'thin' })}>
              <span className="pen-line thin" />가늘게
            </button>
            <button type="button" className="chip" aria-pressed={state.width === 'thick'} onClick={() => setTools({ width: 'thick' })}>
              <span className="pen-line thick" />굵게
            </button>
          </div>
        )}
        {(state.tool === 'plan' || state.tool === 'highlight') && (
          <CategoryChips categories={categories} selected={state.categoryId} onSelect={(categoryId) => setTools({ categoryId })} />
        )}
        {state.tool === 'red' && <span className="hint">딴짓한 시간을 칠한 뒤 항목을 고르세요</span>}
        {state.tool === 'eraser' && !planOnly && (
          <div className="chips">
            {ERASERS.map(({ kind, name }) => (
              <button key={kind} type="button" className="chip" aria-pressed={state.eraser === kind} onClick={() => setTools({ eraser: kind })}>
                {name} 지우기
              </button>
            ))}
          </div>
        )}
        {state.tool === 'eraser' && planOnly && <span className="hint">지울 블록을 문지르세요</span>}
      </div>
    </div>
  );
}
