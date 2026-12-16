import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useArmed } from './useArmed';

interface Props {
  /** 화면 좌표. 이 점 근처에 화면을 벗어나지 않게 띄운다. */
  x: number;
  y: number;
  /** 아래에 자리가 없어 위로 띄울 때의 기준. 없으면 y */
  above?: number;
  onClose: () => void;
  children: ReactNode;
}

export function Popover({ x, y, above = y, onClose, children }: Props) {
  const guard = useArmed();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = ref.current!;
    const margin = 8;
    const below = y + 14 + h + margin <= window.innerHeight;
    setPos({
      left: Math.max(margin, Math.min(x - w / 2, window.innerWidth - w - margin)),
      top: Math.max(margin, below ? y + 14 : above - h - 14),
    });
  }, [x, y, above]);

  return createPortal(
    <div className="popover-layer" style={guard} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="popover" role="dialog" style={pos ?? { visibility: 'hidden' }}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
