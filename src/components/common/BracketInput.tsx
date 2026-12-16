import { useRef } from 'react';

interface Props {
  value: string;
  onChange: (text: string) => void;
}

/** 할 일 내용 칸. [( )]를 누르면 괄호가 들어가고 글자를 치면 그 안에 써진다. */
export function BracketInput({ value, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const insert = () => {
    const el = input.current!;
    // 조합 중이던 한글을 먼저 확정한다. 그대로 넣으면 마지막 글자가 사라진다.
    if (composing.current) el.blur();
    el.focus();
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const inside = el.value.slice(start, end);
    // 키보드로 친 것처럼 넣어야 되돌리기가 된다.
    if (!document.execCommand('insertText', false, `(${inside})`)) {
      el.setRangeText(`(${inside})`, start, end, 'end');
      onChange(el.value);
    }
    const caret = (el.selectionStart ?? el.value.length) - 1;
    el.setSelectionRange(caret, caret);
  };
  return (
    <div className="bracket-input">
      <input
        ref={input} className="field" aria-label="내용" autoFocus value={value} onChange={(e) => onChange(e.target.value)}
        onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }}
      />
      {/* 누르는 동안 입력칸의 초점을 빼앗지 않아 키보드가 닫히지 않는다. */}
      <button type="button" aria-label="괄호 넣기" onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={insert}>( )</button>
    </div>
  );
}
