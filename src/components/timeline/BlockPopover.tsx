import { useState } from 'react';
import { cellToTime } from '../../domain/cells';
import type { Category, TemplateBlock } from '../../domain/types';
import { Popover } from '../common/Popover';

interface Props {
  x: number;
  y: number;
  block: TemplateBlock;
  category: Category | undefined;
  onSave: (label: string) => void;
  onClose: () => void;
}

/** 블록을 탭하면 전체 라벨을 보여주고 고칠 수 있다. */
export function BlockPopover({ x, y, block, category, onSave, onClose }: Props) {
  const [label, setLabel] = useState(block.label);
  const close = () => {
    if (label.trim() !== block.label) onSave(label.trim());
    onClose();
  };
  return (
    <Popover x={x} y={y} onClose={close}>
      <div className="popover-head">
        <span className="dot" style={{ background: category?.color }} />
        {category?.name} · {cellToTime(block.start)}~{cellToTime(block.end)}
      </div>
      <form className="inline-form" onSubmit={(e) => { e.preventDefault(); close(); }}>
        <input
          className="field"
          aria-label="라벨"
          placeholder="라벨 (예: 식사)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <button type="submit">확인</button>
      </form>
    </Popover>
  );
}
