import { ClothingItem } from '@/types';
import { useApp } from '@/store';
import { ColorDots, FavoriteStar } from '@/components/ui';
import { Sparkles } from 'lucide-react';

interface Props {
  item: ClothingItem;
  onClick?: () => void;
  compact?: boolean;
}

export default function WardrobeCard({ item, onClick, compact }: Props) {
  const { toggleFavorite } = useApp();
  return (
    <button
      onClick={onClick}
      className="group card overflow-hidden text-left hover:shadow-lift hover:-translate-y-1 transition-all duration-300"
    >
      <div className="relative aspect-[4/5] bg-ivory-200 overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
        />
        <div className="absolute top-2.5 right-2.5">
          <FavoriteStar active={item.favorite} onClick={() => toggleFavorite(item.id)} />
        </div>
        {item.is_demo && (
          <div className="absolute bottom-2.5 left-2.5 chip bg-white/90 backdrop-blur text-taupe-500 border border-taupe-200 text-[10px] font-semibold">Demo data</div>
        )}
        {item.versatility >= 80 && (
          <div className="absolute top-2.5 left-2.5 chip bg-white/90 backdrop-blur text-sage-600 border border-sage-200/70 text-[10px] font-semibold">
            <Sparkles className="w-3 h-3" />
            Versatile
          </div>
        )}
      </div>
      {!compact && (
        <div className="p-3.5">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[10px] uppercase tracking-wider text-taupe-400 font-semibold">
              {item.category}
            </span>
            <ColorDots colors={item.colors} size="sm" />
          </div>
          <h3 className="text-sm font-medium text-charcoal-700 truncate">{item.name}</h3>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-taupe-400">
            <span className="chip-default !px-2 !py-0.5 !text-[10px]">{item.style}</span>
            <span className="chip-default !px-2 !py-0.5 !text-[10px]">{item.formality}</span>
          </div>
        </div>
      )}
    </button>
  );
}
