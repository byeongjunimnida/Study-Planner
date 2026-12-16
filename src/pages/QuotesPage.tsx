import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/common/Dialog';
import { EditIcon, PlusIcon, PrevIcon, TrashIcon } from '../components/common/Icons';
import { TextDialog } from '../components/common/TextDialog';
import { repo } from '../db/repo';
import type { Quote } from '../domain/types';
import { useQuotes } from '../state/data';

export function QuotesPage() {
  const quotes = useQuotes();
  const [editing, setEditing] = useState<Quote | 'new' | null>(null);
  const [removing, setRemoving] = useState<Quote | null>(null);
  return (
    <div className="settings">
      <header>
        <Link className="button icon-button" aria-label="설정으로" to="/settings"><PrevIcon /></Link>
        <h1>명언 관리 <small>{quotes.length}개</small></h1>
        <button type="button" className="primary" onClick={() => setEditing('new')}><PlusIcon />추가</button>
      </header>
      <ul className="settings-list">
        {quotes.map((q) => (
          <li key={q.id}>
            <span className="grow">{q.text}</span>
            <button type="button" className="icon-button" aria-label="수정" onClick={() => setEditing(q)}><EditIcon /></button>
            <button type="button" className="icon-button danger" aria-label="삭제" onClick={() => setRemoving(q)}><TrashIcon /></button>
          </li>
        ))}
      </ul>
      {editing && (
        <TextDialog
          multiline title={editing === 'new' ? '명언 추가' : '명언 수정'} label="내용" hint="끝에 ' — 이름'을 붙이면 출처로 보여요"
          value={editing === 'new' ? '' : editing.text}
          onSave={(text) => void (editing === 'new' ? repo.addQuote(text) : repo.updateQuote(editing.id, text))}
          onClose={() => setEditing(null)}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="명언 삭제" message={removing.text} confirmLabel="삭제"
          onConfirm={() => void repo.deleteQuote(removing.id)} onClose={() => setRemoving(null)}
        />
      )}
    </div>
  );
}
