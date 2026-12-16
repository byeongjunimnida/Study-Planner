import { useEffect, useRef, useState } from 'react';
import { repo } from '../../db/repo';
import { db } from '../../db/schema';
import { weekdayIndex, weekdayLabel } from '../../domain/date';
import type { DateKey } from '../../domain/types';
import { onPenStart } from '../../input/palm';
import { record } from '../../state/history';
import { Popover } from '../common/Popover';

/** 시간표 오른쪽 아래의 작은 [가져오기]. 그 요일의 기본 템플릿을 빈 시간에 넣는다. */
export function ImportButton({ date }: { date: DateKey }) {
  const [notice, setNotice] = useState<{ text: string; x: number; y: number } | null>(null);
  // 손바닥을 먼저 대고 S펜으로 쓰기 시작했으면, 손을 뗄 때 눌린 것으로 치지 않는다.
  const palm = useRef(false);
  useEffect(() => onPenStart(() => { palm.current = true; }), []);

  const run = async (x: number, y: number) => {
    const saved = repo.importTemplate(date);
    await record(saved);
    if ((await saved).length) return;
    const day = weekdayIndex(date);
    const empty = !(await db.templateBlocks.filter((b) => b.day === day).count());
    setNotice({ x, y, text: empty ? `${weekdayLabel(date)}요일 템플릿이 비어 있어요. 설정에서 만들 수 있어요.` : '템플릿이 이미 모두 들어 있어요.' });
  };

  return (
    <>
      <button
        type="button" className="import-template" aria-label="기본 템플릿 가져오기"
        onPointerDown={() => { palm.current = false; }}
        onClick={(e) => { if (!palm.current) void run(e.clientX, e.clientY); }}
      >
        가져오기
      </button>
      {notice && (
        <Popover x={notice.x} y={notice.y} onClose={() => setNotice(null)}><p className="notice">{notice.text}</p></Popover>
      )}
    </>
  );
}
