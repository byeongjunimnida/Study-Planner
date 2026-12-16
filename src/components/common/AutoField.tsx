import { useEffect, useRef, useState } from 'react';

const SAVE_DELAY_MS = 300;

interface Props {
  value: string;
  onSave: (value: string) => void;
  multiline?: boolean;
  className?: string;
  placeholder?: string;
  label: string;
  inputMode?: 'text' | 'numeric';
}

/** 입력하는 대로 잠시 뒤 자동 저장되는 칸. 화면을 떠날 때 남은 내용도 바로 저장한다. */
export function AutoField({ value, onSave, multiline, className, placeholder, label, inputMode }: Props) {
  const [text, setText] = useState(value);
  const pending = useRef<string | null>(null);
  const timer = useRef(0);
  const save = useRef(onSave);
  save.current = onSave;

  const flush = useRef(() => {
    clearTimeout(timer.current);
    if (pending.current === null) return;
    const v = pending.current;
    pending.current = null;
    save.current(v);
  });

  useEffect(() => {
    if (pending.current === null) setText(value);
  }, [value]);

  useEffect(() => {
    const run = flush.current;
    const onHide = () => document.visibilityState === 'hidden' && run();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', run);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', run);
      run();
    };
  }, []);

  const props = {
    className: `field ${className ?? ''}`,
    'aria-label': label,
    placeholder,
    value: text,
    onChange: (e: { target: { value: string } }) => {
      setText(e.target.value);
      pending.current = e.target.value;
      clearTimeout(timer.current);
      timer.current = window.setTimeout(flush.current, SAVE_DELAY_MS);
    },
    onBlur: () => flush.current(),
  };
  return multiline ? <textarea {...props} /> : <input type="text" inputMode={inputMode} {...props} />;
}
