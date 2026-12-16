import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useArmed } from './useArmed';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** 화면 키보드에 가리지 않도록 위쪽에 뜨는 창 */
export function Dialog({ title, onClose, children }: Props) {
  const guard = useArmed();
  return createPortal(
    <div className="dialog-layer" style={guard} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

interface ConfirmProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }: ConfirmProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{message}</p>
      <div className="dialog-actions">
        <button type="button" onClick={onClose}>취소</button>
        <button type="button" className="danger" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
      </div>
    </Dialog>
  );
}
