import type { MouseEvent } from 'react';
import { formatDate } from '../../domain/date';
import type { DateKey } from '../../domain/types';
import { useCategories, useCells, usePlanBlocks } from '../../state/data';
import { LocksContext, usePageLocks } from '../../state/locks';
import { equip, useTools } from '../../state/tools';
import { CategoryChips } from '../common/CategoryChips';
import { CloseIcon } from '../common/Icons';
import { InkSurface } from '../paper/InkSurface';
import { Stage } from '../paper/Stage';
import { EXTENDED_LAYOUT, layoutSize } from './layouts';
import { Timeline } from './Timeline';

const PAD = 28;
const HEAD = 118;
const grid = layoutSize(EXTENDED_LAYOUT);
const WIDTH = grid.width + PAD * 2;
const HEIGHT = grid.height + HEAD + PAD * 2;

/** 00:00~06:00 확장 시간대 창. 그 날짜의 데이터를 그대로 읽고 쓴다. */
export function ExtendedPopup({ date, page, onClose }: { date: DateKey; page: string; onClose: () => void }) {
  const locks = usePageLocks(page);
  const blocks = usePlanBlocks(date);
  const cells = useCells(date);
  const categories = useCategories();
  const tools = useTools();
  const brush = tools.tool === 'brush';
  // 안에서 띄운 작은 창(포털)의 클릭도 이리로 올라오므로 실제 바깥 영역인지 확인한다.
  const onBackdrop = (e: MouseEvent<HTMLDivElement>) => {
    const el = e.target as Element;
    if (e.currentTarget.contains(el) && !el.closest('.sheet')) onClose();
  };
  return (
    <LocksContext value={locks}>
    <div className="extended-layer" onClick={onBackdrop}>
      <Stage width={WIDTH} height={HEIGHT} maxScale={1.15}>
        {(scale) => (
          <InkSurface surface={`ext:${date}`} width={WIDTH} height={HEIGHT} scale={scale}>
            <div className="extended" role="dialog" aria-label="확장 시간대" style={{ padding: PAD }}>
              <div className="extended-head" style={{ height: HEAD }}>
                <strong>{formatDate(date)}</strong>
                <button type="button" aria-label="닫기" onClick={onClose}><CloseIcon /></button>
                {/* 창이 할 일 목록을 가리므로 색은 여기서 고른다. 고른 할 일은 그대로 둔다. */}
                <CategoryChips
                  categories={tools.tool === 'plan' ? categories : categories.filter((c) => (brush ? c.kind === 'sleep' || c.kind === 'leisure' : c.kind === 'study'))}
                  selected={brush ? categories.find((c) => c.kind === tools.brush)?.id ?? null : tools.tool === 'plan' || tools.tool === 'highlight' ? tools.categoryId : null}
                  onSelect={(id) => equip(categories.find((c) => c.id === id)!, id === tools.categoryId ? tools.taskId : null)}
                />
              </div>
              <Timeline layout={EXTENDED_LAYOUT} target={{ date }} blocks={blocks} cells={cells} />
            </div>
          </InkSurface>
        )}
      </Stage>
    </div>
    </LocksContext>
  );
}
