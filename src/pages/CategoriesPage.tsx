import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ColorPicker } from '../components/common/ColorPicker';
import { ConfirmDialog, Dialog } from '../components/common/Dialog';
import { EditIcon, PlusIcon, PrevIcon, TrashIcon } from '../components/common/Icons';
import { repo } from '../db/repo';
import { db } from '../db/schema';
import { canDelete, categoryUsage } from '../domain/category';
import { formatDuration } from '../domain/stats';
import type { Category } from '../domain/types';
import { useCategories } from '../state/data';
import { clearHistory } from '../state/history';
import { equipExisting } from '../state/tools';
import { palette } from '../styles/tokens';

export function CategoriesPage() {
  const categories = useCategories();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [removing, setRemoving] = useState<{ category: Category; minutes: number } | null>(null);

  const askRemove = async (category: Category) => {
    setRemoving({ category, minutes: categoryUsage(await db.dayCells.toArray(), category.id) });
  };
  const remove = async (id: string) => {
    await repo.deleteCategory(id);
    // 지운 기록이 실행 취소로 되살아나지 않게 한다.
    clearHistory();
    await equipExisting();
  };

  return (
    <div className="settings">
      <header>
        <Link className="button icon-button" aria-label="설정으로" to="/settings"><PrevIcon /></Link>
        <h1>카테고리 관리</h1>
        <button type="button" className="primary" onClick={() => setEditing('new')}><PlusIcon />추가</button>
      </header>
      <ul className="settings-list">
        {categories.map((c) => (
          <li key={c.id}>
            <span className="dot large" style={{ background: c.color }} />
            <span className="grow">{c.name}{!canDelete(c) && <small>기본</small>}</span>
            <button type="button" className="icon-button" aria-label={`${c.name} 수정`} onClick={() => setEditing(c)}><EditIcon /></button>
            {canDelete(c) && <button type="button" className="icon-button danger" aria-label={`${c.name} 삭제`} onClick={() => void askRemove(c)}><TrashIcon /></button>}
          </li>
        ))}
      </ul>
      {editing && <CategoryEditor category={editing === 'new' ? null : editing} count={categories.length} onClose={() => setEditing(null)} />}
      {removing && (
        <ConfirmDialog
          title={`'${removing.category.name}' 삭제`}
          message={`이 카테고리의 기록 ${formatDuration(removing.minutes)}이 함께 지워지며 되돌릴 수 없습니다`}
          confirmLabel="삭제"
          onConfirm={() => void remove(removing.category.id)}
          onClose={() => setRemoving(null)}
        />
      )}
    </div>
  );
}

function CategoryEditor({ category, count, onClose }: { category: Category | null; count: number; onClose: () => void }) {
  const [name, setName] = useState(category?.name ?? '');
  const [color, setColor] = useState<string>(category?.color ?? palette[count % palette.length]!);
  const save = () => {
    const n = name.trim();
    if (!n) return;
    if (category) void repo.updateCategory(category.id, { name: n, color });
    else void repo.addCategory(n, color);
    onClose();
  };
  return (
    <Dialog title={category ? '카테고리 수정' : '카테고리 추가'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label>
          이름
          <input className="field" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="form-part">
          <span>색</span>
          <ColorPicker value={color} onChange={setColor} />
        </div>
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>취소</button>
          <button type="submit" className="primary" disabled={!name.trim()}>저장</button>
        </div>
      </form>
    </Dialog>
  );
}
