import { useCategoryMap } from '../../state/data';
import { useTaskDrag } from '../../state/taskDrag';

/** 끌고 있는 할 일이 펜을 따라다니는 표시 */
export function DragGhost() {
  const drag = useTaskDrag();
  const categories = useCategoryMap();
  if (!drag) return null;
  const c = drag.task.categoryId ? categories.get(drag.task.categoryId) : undefined;
  return (
    <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
      <span className="dot" style={{ background: c?.color }} />
      {drag.task.text}
    </div>
  );
}
