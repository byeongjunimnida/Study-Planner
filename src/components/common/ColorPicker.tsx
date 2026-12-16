import { palette } from '../../styles/tokens';

interface Props {
  /** 고른 색이 없으면 null */
  value: string | null;
  onChange: (color: string) => void;
}

export function ColorPicker({ value, onChange }: Props) {
  const custom = value !== null && !(palette as readonly string[]).includes(value);
  return (
    <div className="swatches">
      {palette.map((p) => (
        <button key={p} type="button" aria-label={`색 ${p}`} aria-pressed={p === value} style={{ background: p }} onClick={() => onChange(p)} />
      ))}
      <label className={`custom-color ${custom ? 'on' : ''}`} style={custom ? { background: value } : undefined}>
        <span>직접</span>
        <input type="color" aria-label="색 직접 고르기" value={value ?? palette[0]} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}
