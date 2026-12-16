import type { Category } from '../../domain/types';

interface Props {
  categories: Category[];
  selected: string | null;
  onSelect: (id: string) => void;
}

export function CategoryChips({ categories, selected, onSelect }: Props) {
  return (
    <div className="chips">
      {categories.map((c) => (
        <button
          key={c.id}
          type="button"
          className="chip"
          aria-pressed={c.id === selected}
          onClick={() => onSelect(c.id)}
        >
          <span className="dot" style={{ background: c.color }} />
          {c.name}
        </button>
      ))}
    </div>
  );
}
