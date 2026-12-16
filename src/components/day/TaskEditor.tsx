import { useState } from 'react';
import { repo } from '../../db/repo';
import { cleanLabel } from '../../domain/label';
import type { Category, DateKey, Task } from '../../domain/types';
import { BracketInput } from '../common/BracketInput';
import { CategoryChips } from '../common/CategoryChips';
import { ColorPicker } from '../common/ColorPicker';
import { Dialog } from '../common/Dialog';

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
  /** 새 색을 골랐으면 그 색으로 카테고리를 새로 만든다. */
  const [newColor, setNewColor] = useState<string | null>(null);

  const name = cleanLabel(text) || text.trim();
  const sameName = newColor ? categories.find((c) => c.name === name) : undefined;

  const choose = (id: string) => {
    const picked = categories.find((c) => c.id === id);
    // 비어 있거나 다른 카테고리 이름이 채워져 있을 때만 바꾼다. 직접 쓴 내용은 지우지 않는다.
    if (picked && (!text.trim() || categories.some((c) => c.name === text))) setText(picked.name);
    setCategoryId(id);
    setNewColor(null);
  };

  const save = async () => {
    const content = text.trim();
    if (!content) return;
    onClose();
    const id = newColor ? (sameName?.id ?? (await repo.addCategory(name, newColor))) : categoryId;
    const fields = { text: content, categoryId: id };
    if (task) await repo.updateTask(task.id, fields);
    else await repo.addTask(date, fields);
    if (id) await repo.setSetting(LAST_CATEGORY, id);
  };

  return (
    <Dialog title={task ? '할 일 수정' : '할 일 추가'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="form-part">
          <span>내용</span>
          <BracketInput value={text} onChange={setText} />
        </div>
        <div className="form-part">
          <span>카테고리</span>
          <CategoryChips categories={categories} selected={newColor ? null : categoryId} onSelect={choose} />
        </div>
        <div className="form-part">
          <span>새 색으로 만들기</span>
          <ColorPicker value={newColor} onChange={setNewColor} />
          {newColor && name && (
            <small>
              {sameName ? `이미 있는 '${name}' 카테고리의 색을 써요` : `'${name}' 카테고리가 새로 만들어져요`}
            </small>
          )}
        </div>
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>취소</button>
          <button type="submit" className="primary" disabled={!text.trim()}>저장</button>
        </div>
      </form>
    </Dialog>
  );
}
