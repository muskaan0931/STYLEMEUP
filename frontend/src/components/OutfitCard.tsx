import { Outfit } from '@/types';
import { useApp } from '@/store';
import { OutfitCollage, toCollageItems } from '@/components/OutfitCollage';
import { ScoreBadge, SaveToggle } from '@/components/ui';
import { Sparkles } from 'lucide-react';

export default function OutfitCard({ outfit, compact }: { outfit: Outfit; compact?: boolean }) {
  const { setActiveOutfitId, toggleSaveOutfit, pushToast, getItemById } = useApp();

  return (
    <div className="card overflow-hidden group hover:shadow-lift hover:-translate-y-1 transition-all duration-300 flex flex-col">
      <div
        className="relative cursor-pointer"
        onClick={() => setActiveOutfitId(outfit.id)}
      >
        <OutfitCollage items={toCollageItems(outfit.items, getItemById).slice(0, 4)} className="!gap-0 !grid-cols-2" />
        <div className="absolute inset-0 bg-charcoal-700/0 group-hover:bg-charcoal-700/10 transition-colors" />
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span className="chip-sage !text-[10px] !px-2 !py-0.5">{outfit.occasion}</span>
            <span className="chip-default !text-[10px] !px-2 !py-0.5">{outfit.season}</span>
          </div>
          <ScoreBadge score={outfit.score} size="sm" />
        </div>
        <h3 className="font-serif text-lg font-semibold text-charcoal-700 mb-1">{outfit.name}</h3>
        {!compact && (
          <p className="text-xs text-taupe-400 leading-relaxed line-clamp-2 mb-3">{outfit.whyItWorks}</p>
        )}
        <div className="flex items-center justify-between mt-auto pt-2">
          <button
            onClick={() => setActiveOutfitId(outfit.id)}
            className="text-sm font-medium text-accent-600 hover:text-accent-700 inline-flex items-center gap-1.5"
          >
            View Outfit
            <Sparkles className="w-3.5 h-3.5" />
          </button>
          <SaveToggle
            saved={outfit.saved}
            onClick={() => {
              toggleSaveOutfit(outfit.id);
              pushToast(outfit.saved ? 'Outfit unsaved' : 'Outfit saved', 'success');
            }}
            label={outfit.saved ? 'Saved' : 'Save'}
          />
        </div>
      </div>
    </div>
  );
}
