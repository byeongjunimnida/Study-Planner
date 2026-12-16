import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { repo } from '../../db/repo';
import { db } from '../../db/schema';
import { weekdayIndex, weekdayLabel } from '../../domain/date';
import { nextStatus } from '../../domain/tasks';
import type { DateKey, Task, TaskStatus } from '../../domain/types';
import { onPenStart } from '../../input/palm';
import { usePenScrollGuard } from '../../input/usePenScrollGuard';
import { useCategories, useCategoryMap, useTasks } from '../../state/data';
import { record } from '../../state/history';
import { cancelTaskDrag, dropTask, moveTaskDrag } from '../../state/taskDrag';
import { equip, useTools } from '../../state/tools';
import { CategoryChips } from '../common/CategoryChips';
import { Dialog } from '../common/Dialog';
import { CatCheckIcon, PlusIcon } from '../common/Icons';
import { Popover } from '../common/Popover';
import { LAST_CATEGORY, TaskEditor } from './TaskEditor';

const ROWS = 6;
const TAP_SLOP_PX = 7;
const LONG_PRESS_MS = 500;
const MARK: Record<TaskStatus, string> = { none: '', done: '✓', partial: '△', failed: '✗' };
const STATUS_NAME: Record<TaskStatus, string> = { none: '빈칸', done: '완료', partial: '일부', failed: '못 함' };

type Part = 'dot' | 'check' | 'body';

interface Gesture {
  id: number;
  /** null이면 새로 추가하는 빈 줄 */
  task: Task | null;
  part: Part;
  touch: boolean;
  x: number;
  y: number;
  state: 'press' | 'drag' | 'ignore';
  timer: number;
}

export function TaskList({ date }: { date: DateKey }) {
  const tasks = useTasks(date);
  const categories = useCategories();
  const categoryMap = useCategoryMap();
  const tools = useTools();
  const lastCategory = useLiveQuery(() => db.settings.get(LAST_CATEGORY))?.value as string | undefined;
  const list = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [menu, setMenu] = useState<{ task: Task; x: number; y: number } | null>(null);
  const [notice, setNotice] = useState<{ text: string; x: number; y: number } | null>(null);
  const [editing, setEditing] = useState<{ task: Task | null } | null>(null);
  const [picking, setPicking] = useState<Task | null>(null);
  usePenScrollGuard(list);

  const cancel = () => {
    const g = gesture.current;
    if (!g) return;
    clearTimeout(g.timer);
    if (g.state === 'drag') cancelTaskDrag();
    gesture.current = null;
  };
  useEffect(() => cancel, []);
  useEffect(() => onPenStart(() => { if (gesture.current?.touch) cancel(); }), []);

  const tap = (task: Task | null, part: Part) => {
    if (!task) setEditing({ task: null });
    else if (part === 'check') void repo.updateTask(task.id, { status: nextStatus(task.status) });
    else if (task.categoryId && categoryMap.has(task.categoryId)) equip(categoryMap.get(task.categoryId)!, task.id);
    else setPicking(task);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (gesture.current || e.button !== 0) return;
    const el = e.target as Element;
    const row = el.closest<HTMLElement>('[data-row]');
    if (!row) return;
    const task = tasks.find((t) => t.id === row.dataset.row) ?? null;
    const part = (el.closest<HTMLElement>('[data-part]')?.dataset.part ?? 'body') as Part;
    const { clientX: x, clientY: y } = e;
    const g: Gesture = { id: e.pointerId, task, part, touch: e.pointerType === 'touch', x, y, state: 'press', timer: 0 };
    if (task && part !== 'check') {
      g.timer = window.setTimeout(() => {
        g.state = 'ignore';
        navigator.vibrate?.(15);
        setMenu({ task, x, y });
      }, LONG_PRESS_MS);
    }
    gesture.current = g;
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (g.state === 'press' && Math.hypot(e.clientX - g.x, e.clientY - g.y) >= TAP_SLOP_PX) {
      clearTimeout(g.timer);
      // 손가락은 색 점을 잡았을 때만 끈다. 나머지 영역은 목록 스크롤.
      const draggable = g.task && g.part !== 'check' && (!g.touch || g.part === 'dot');
      g.state = draggable ? 'drag' : 'ignore';
      if (draggable) e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (g.state === 'drag') moveTaskDrag({ task: g.task!, x: e.clientX, y: e.clientY });
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    clearTimeout(g.timer);
    gesture.current = null;
    if (g.state === 'drag') dropTask({ task: g.task!, x: e.clientX, y: e.clientY });
    else if (g.state === 'press') tap(g.task, g.part);
  };

  const importTemplate = async (x: number, y: number) => {
    const saved = repo.importTemplate(date);
    await record(saved);
    if ((await saved).length) return;
    const day = weekdayIndex(date);
    const empty = !(await db.templateBlocks.filter((b) => b.day === day).count());
    setNotice({ x, y, text: empty ? `${weekdayLabel(date)}요일 템플릿이 비어 있어요. 설정에서 만들 수 있어요.` : '템플릿이 이미 모두 들어 있어요.' });
  };

  const fallback = categories.find((c) => c.kind === 'study')?.id ?? null;
  const defaultCategory = lastCategory && categoryMap.has(lastCategory) ? lastCategory : fallback;
  const usesColor = tools.tool === 'highlight' || tools.tool === 'plan';
  const blanks = Math.max(1, ROWS - tasks.length);

  return (
    <section className="tasks">
      <div className="section-head task-grid">
        <span className="head-icon"><CatCheckIcon /></span>
        <span>할 일</span>
        <span>확인</span>
      </div>
      <div
        ref={list}
        className="task-rows"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={cancel}
      >
        {tasks.map((t) => {
          const c = t.categoryId ? categoryMap.get(t.categoryId) : undefined;
          const equipped = usesColor && !!c && tools.taskId === t.id;
          return (
            <div key={t.id} data-row={t.id} className={`task-row task-grid ${equipped ? 'equipped' : ''}`}>
              <span data-part="dot" className="dot-cell">
                <span className={`dot ${c ? '' : 'empty'}`} style={{ background: c?.color }} />
              </span>
              <span className="task-text">
                <span className="clip">{t.text}</span>
                {t.carried && <span className="carried">→ 넘김</span>}
              </span>
              <span data-part="check" className={`check ${t.status}`} role="button" aria-label={`확인: ${STATUS_NAME[t.status]}`}>
                {MARK[t.status]}
              </span>
            </div>
          );
        })}
        {Array.from({ length: blanks }, (_, i) => (
          <div key={`blank-${i}`} data-row="" className="task-row task-grid blank">
            <span />
            <span className="task-text">{i === 0 && <><PlusIcon />할 일 추가</>}</span>
            <span className="check" />
          </div>
        ))}
      </div>

      {/* 할 일이 아닌 시간(수면·여가·생활)의 계획을 그릴 때 쓰는 색 */}
      <div className="base-palette">
        {categories.filter((c) => c.kind !== 'study').map((c) => (
          <button
            key={c.id} type="button" aria-pressed={tools.tool === 'brush' ? tools.brush === c.kind : usesColor && !tools.taskId && tools.categoryId === c.id}
            onClick={() => equip(c)}
          >
            <span className="dot" style={{ background: c.color }} />{c.name}
          </button>
        ))}
        <button type="button" className="import-template" aria-label="기본 템플릿 가져오기" onClick={(e) => void importTemplate(e.clientX, e.clientY)}>가져오기</button>
      </div>

      {notice && (
        <Popover x={notice.x} y={notice.y} onClose={() => setNotice(null)}><p className="notice">{notice.text}</p></Popover>
      )}
      {menu && (
        <Popover x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          <div className="menu">
            <button type="button" onClick={() => { setEditing({ task: menu.task }); setMenu(null); }}>수정</button>
            <button type="button" disabled={menu.task.carried} onClick={() => { void repo.carryTask(menu.task.id); setMenu(null); }}>
              {menu.task.carried ? '이미 넘겼어요' : '내일로 넘기기'}
            </button>
            <button type="button" className="danger" onClick={() => { void record(repo.deleteTask(menu.task.id)); setMenu(null); }}>삭제</button>
          </div>
        </Popover>
      )}
      {editing && (
        <TaskEditor
          date={date} task={editing.task} defaultCategory={defaultCategory} categories={categories}
          onClose={() => setEditing(null)}
        />
      )}
      {picking && (
        <Dialog title="카테고리를 골라주세요" onClose={() => setPicking(null)}>
          <CategoryChips
            categories={categories} selected={null}
            onSelect={(id) => {
              void repo.updateTask(picking.id, { categoryId: id });
              equip(categoryMap.get(id)!, picking.id);
              setPicking(null);
            }}
          />
        </Dialog>
      )}
    </section>
  );
}
