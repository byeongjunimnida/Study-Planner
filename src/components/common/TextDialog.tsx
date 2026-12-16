import { useState } from 'react';
import { Dialog } from './Dialog';

interface Props {
  title: string;
  label: string;
  value: string;
  multiline?: boolean;
  hint?: string;
  onSave: (text: string) => void;
  onClose: () => void;
}

/** 글 하나를 적는 창 */
export function TextDialog({ title, label, value, multiline, hint, onSave, onClose }: Props) {
  const [text, setText] = useState(value);
  const Field = multiline ? 'textarea' : 'input';
  return (
    <Dialog title={title} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const t = text.trim().replace(/\s+/g, ' ');
          if (!t) return;
          onSave(t);
          onClose();
        }}
      >
        <label>
          {label}
          <Field className="field" autoFocus rows={multiline ? 3 : undefined} value={text} onChange={(e) => setText(e.target.value)} />
          {hint && <small>{hint}</small>}
        </label>
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>취소</button>
          <button type="submit" className="primary" disabled={!text.trim()}>저장</button>
        </div>
      </form>
    </Dialog>
  );
}
