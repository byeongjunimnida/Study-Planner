import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog, Dialog } from '../components/common/Dialog';
import { repo } from '../db/repo';
import { db } from '../db/schema';
import { canDelete, categoryUsage } from '../domain/category';
import { formatDurationKo } from '../domain/stats';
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
        <Link className="button" to="/settings">‹ 설정</Link>
        <h1>과목·색 관리</h1>
        <button type="button" className="primary" onClick={() => setEditing('new')}>+ 과목 추가</button>
      </header>
      <ul className="settings-list">
        {categories.map((c) => (
          <li key={c.id}>
            <span className="dot large" style={{ background: c.color }} />
            <span className="grow">{c.name}{!canDelete(c) && <small>기본</small>}</span>
            <button type="button" onClick={() => setEditing(c)}>수정</button>
            {canDelete(c) && <button type="button" className="danger" onClick={() => void askRemove(c)}>삭제</button>}
          </li>
        ))}
      </ul>
      {editing && <CategoryEditor category={editing === 'new' ? null : editing} count={categories.length} onClose={() => setEditing(null)} />}
      {removing && (
        <ConfirmDialog
          title={`'${removing.category.name}' 삭제`}
          message={`이 카테고리의 기록 ${formatDurationKo(removing.minutes)}이 함께 지워지며 되돌릴 수 없습니다`}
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
    <Dialog title={category ? '카테고리 수정' : '과목 추가'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label>
          이름
          <input className="field" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="swatches">
          {palette.map((p) => (
            <button
              key={p} type="button" aria-label={`색 ${p}`} aria-pressed={p === color}
              style={{ background: p }} onClick={() => setColor(p)}
            />
          ))}
        </div>
        <label className="row">
          직접 고르기
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>취소</button>
          <button type="submit" className="primary" disabled={!name.trim()}>저장</button>
        </div>
      </form>
    </Dialog>
  );
}
