import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/common/Dialog';
import { PrevIcon } from '../components/common/Icons';
import { Stage } from '../components/paper/Stage';
import { MAIN_LAYOUT } from '../components/timeline/layouts';
import { Timeline } from '../components/timeline/Timeline';
import { Toolbar } from '../components/toolbar/Toolbar';
import { repo } from '../db/repo';
import type { CellMap } from '../domain/types';
import { useTemplateBlocks } from '../state/data';
import { clearHistory, record } from '../state/history';
import { LocksContext, usePageLocks } from '../state/locks';
import { getTools, setTools } from '../state/tools';
import { paper } from '../styles/tokens';

const NO_CELLS: CellMap = {};
const LOCK_PAGES = ['template'];
const TEMPLATE_HEIGHT = 780;

/** 기본 템플릿 편집. 계획 블록만 담는다. */
export function TemplatePage() {
  const blocks = useTemplateBlocks();
  const locks = usePageLocks('template');
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const { tool } = getTools();
    clearHistory();
    setTools({ tool: 'plan', taskId: null });
    return () => {
      clearHistory();
      setTools({ tool });
    };
  }, []);

  return (
    <div className="screen">
      <Toolbar
        planOnly
        pages={LOCK_PAGES}
        left={<Link className="button icon-button" aria-label="설정으로" to="/settings"><PrevIcon /></Link>}
        right={<button type="button" className="danger" disabled={!blocks.length} onClick={() => setAsking(true)}>전체 지우기</button>}
      />
      <div className="workspace">
        <Stage width={paper.width} height={TEMPLATE_HEIGHT}>
          {() => (
            <div className="day-sheet template-sheet" style={{ height: TEMPLATE_HEIGHT }}>
              <div className="section-head"><strong>기본 템플릿</strong></div>
              <p className="template-hint">여기에 그린 계획은 새로 여는 날짜에만 자동으로 들어가요. 이미 연 날짜는 바뀌지 않아요.</p>
              <LocksContext value={locks}>
                <Timeline layout={MAIN_LAYOUT} target="template" blocks={blocks} cells={NO_CELLS} />
              </LocksContext>
            </div>
          )}
        </Stage>
      </div>
      {asking && (
        <ConfirmDialog
          title="기본 템플릿 전체 지우기"
          message="템플릿에 그린 계획을 모두 지울까요? 이미 연 날짜의 계획은 그대로 남습니다."
          confirmLabel="전체 지우기"
          onConfirm={() => void record(repo.clearTemplate())}
          onClose={() => setAsking(false)}
        />
      )}
    </div>
  );
}
