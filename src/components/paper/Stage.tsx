import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface Props {
  width: number;
  height: number;
  maxScale?: number;
  className?: string;
  sheetClass?: string;
  children: (scale: number) => ReactNode;
}

/** 비율을 고정한 종이를 화면에 맞춰 확대·축소만 한다. 회전해도 안쪽 배치는 그대로다. */
export function Stage({ width, height, maxScale = Infinity, className, sheetClass, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () =>
      setScale(Math.max(0.1, Math.min(maxScale, el.clientWidth / width, el.clientHeight / height)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height, maxScale]);

  return (
    <div ref={ref} className={`stage ${className ?? ''}`}>
      {scale > 0 && (
        <div className="stage-fit" style={{ width: width * scale, height: height * scale }}>
          <div className={`sheet ${sheetClass ?? ''}`} style={{ width, height, transform: `scale(${scale})` }}>
            {children(scale)}
          </div>
        </div>
      )}
    </div>
  );
}
