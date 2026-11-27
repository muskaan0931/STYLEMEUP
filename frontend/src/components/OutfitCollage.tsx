import { ClothingItem, SimItem } from '@/types';
import { ColorDots } from '@/components/ui';
import { X } from 'lucide-react';

interface CollageItem {
  id: string;
  name: string;
  image: string;
  category: string;
  colors: string[];
}

interface Props {
  items: CollageItem[];
  onRemove?: (id: string) => void;
  onReplace?: (id: string) => void;
  interactive?: boolean;
  className?: string;
}

function OutfitCollageBase({ items, onRemove, onReplace, interactive, className = '' }: Props) {
  if (items.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center text-center p-10 ${className}`}>
        <div className="w-14 h-14 rounded-full bg-ivory-200 flex items-center justify-center mb-3">
          <span className="text-2xl">—</span>
        </div>
        <p className="text-sm text-taupe-400">No garments in this outfit yet.</p>
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-2 gap-3 ${className}`}>
      {items.map((it, i) => (
        <div
          key={it.id + i}
          className="group relative card overflow-hidden animate-scaleIn"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className="aspect-[4/5] bg-ivory-200">
            <img src={it.image} alt={it.name} loading="lazy" className="w-full h-full object-cover" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-700/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="text-[10px] uppercase tracking-wider text-ivory-200/90 font-semibold">
              {it.category}
            </div>
            <div className="text-xs font-medium text-white truncate">{it.name}</div>
            <div className="mt-1.5">
              <ColorDots colors={it.colors} size="sm" />
            </div>
          </div>
          {interactive && (
            <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              {onReplace && (
                <button
                  onClick={() => onReplace(it.id)}
                  className="w-7 h-7 rounded-full bg-white/90 text-charcoal-600 text-[10px] font-semibold flex items-center justify-center shadow-soft hover:bg-white"
                  title="Replace"
                >
                  Swap
                </button>
              )}
              {onRemove && (
                <button
                  onClick={() => onRemove(it.id)}
                  className="w-7 h-7 rounded-full bg-white/90 text-charcoal-600 flex items-center justify-center shadow-soft hover:bg-white"
                  title="Remove"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function toCollageItems(ids: string[], lookup?: (id: string) => ClothingItem | undefined): CollageItem[] {
  return ids
    .map((id) => lookup?.(id))
    .filter((x): x is ClothingItem => Boolean(x))
    .map((it) => ({
      id: it.id,
      name: it.name,
      image: it.image,
      category: it.category,
      colors: it.colors,
    }));
}

export function simItemToCollage(it: SimItem): CollageItem {
  return { id: it.id, name: it.name, image: it.image, category: it.category, colors: it.colors };
}

export const OutfitCollage = OutfitCollageBase;
