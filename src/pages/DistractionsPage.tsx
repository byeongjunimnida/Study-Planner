import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Dialog } from '../components/common/Dialog';
import { EditIcon, PlusIcon, PrevIcon, TrashIcon } from '../components/common/Icons';
import { TextDialog } from '../components/common/TextDialog';
import { repo } from '../db/repo';
import { DEFAULT_DISTRACTION } from '../db/seed';
import type { Distraction } from '../domain/types';
import { useDistractions } from '../state/data';
import { clearHistory } from '../state/history';

/** 빨간 펜으로 칠한 뒤 고르는 항목 */
export function DistractionsPage() {
  const items = useDistractions();
  const [editing, setEditing] = useState<Distraction | 'new' | null>(null);
  const [blocked, setBlocked] = useState<Distraction | null>(null);

  const remove = async (item: Distraction) => {
    // 실행 취소로 지운 항목의 기록이 되살아나지 않게 한다.
    clearHistory();
    if (!(await repo.deleteDistraction(item.id))) setBlocked(item);
  };

  return (
    <div className="settings">
      <header>
        <Link className="button icon-button" aria-label="설정으로" to="/settings"><PrevIcon /></Link>
        <h1>딴짓 항목 관리</h1>
        <button type="button" className="primary" onClick={() => setEditing('new')}><PlusIcon />추가</button>
      </header>
      <ul className="settings-list">
        {items.map((d) => (
          <li key={d.id}>
            <span className="grow">{d.name}{d.id === DEFAULT_DISTRACTION && <small>고르지 않고 닫으면 이 항목으로 남아요</small>}</span>
            <button type="button" className="icon-button" aria-label={`${d.name} 수정`} onClick={() => setEditing(d)}><EditIcon /></button>
            {d.id !== DEFAULT_DISTRACTION && (
              <button type="button" className="icon-button danger" aria-label={`${d.name} 삭제`} onClick={() => void remove(d)}><TrashIcon /></button>
            )}
          </li>
        ))}
      </ul>
      {editing && (
        <TextDialog
          title={editing === 'new' ? '딴짓 항목 추가' : '딴짓 항목 수정'} label="이름" value={editing === 'new' ? '' : editing.name}
          onSave={(name) => void (editing === 'new' ? repo.addDistraction(name) : repo.renameDistraction(editing.id, name))}
          onClose={() => setEditing(null)}
        />
      )}
      {blocked && (
        <Dialog title="지울 수 없어요" onClose={() => setBlocked(null)}>
          <p>'{blocked.name}'(으)로 남긴 기록이 있어요. 이름은 바꿀 수 있습니다.</p>
          <div className="dialog-actions"><button type="button" className="primary" onClick={() => setBlocked(null)}>확인</button></div>
        </Dialog>
      )}
    </div>
  );
}
