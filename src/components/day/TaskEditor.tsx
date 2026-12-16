import { useState } from 'react';
import { repo } from '../../db/repo';
import type { Category, DateKey, Task } from '../../domain/types';
import { CategoryChips } from '../common/CategoryChips';
import { Dialog } from '../common/Dialog';

const QUICK_MINUTES = [30, 60, 90, 120];
export const LAST_CATEGORY = 'lastTaskCategory';

interface Props {
  date: DateKey;
  /** 없으면 새 할 일 */
  task: Task | null;
  defaultCategory: string | null;
  categories: Category[];
  onClose: () => void;
}

export function TaskEditor({ date, task, defaultCategory, categories, onClose }: Props) {
  const [text, setText] = useState(task?.text ?? '');
  const [categoryId, setCategoryId] = useState(task ? task.categoryId : defaultCategory);
  const [minutes, setMinutes] = useState(task ? String(task.estMinutes ?? '') : '');

  const save = () => {
    const fields = {
      text: text.trim(),
      categoryId,
      estMinutes: Math.min(1440, Number.parseInt(minutes, 10) || 0) || null,
    };
    if (!fields.text) return;
    if (task) void repo.updateTask(task.id, fields);
    else void repo.addTask(date, fields);
    if (categoryId) void repo.setSetting(LAST_CATEGORY, categoryId);
    onClose();
  };

  return (
    <Dialog title={task ? '할 일 수정' : '할 일 추가'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <CategoryChips categories={categories} selected={categoryId} onSelect={setCategoryId} />
        <label>
          내용
          <input className="field" autoFocus value={text} placeholder="예: 독해(23p)" onChange={(e) => setText(e.target.value)} />
        </label>
        <label>
          예상 시간(분)
          <input
            className="field" inputMode="numeric" value={minutes}
            onChange={(e) => setMinutes(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
        </label>
        <div className="chips">
          {QUICK_MINUTES.map((m) => (
            <button key={m} type="button" className="chip" aria-pressed={minutes === String(m)} onClick={() => setMinutes(String(m))}>
              {m}분
            </button>
          ))}
        </div>
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>취소</button>
          <button type="submit" className="primary" disabled={!text.trim()}>저장</button>
        </div>
      </form>
    </Dialog>
  );
}
