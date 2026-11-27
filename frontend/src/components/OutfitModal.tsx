import { useApp } from '@/store';
import { Outfit } from '@/types';
import { OutfitCollage, toCollageItems } from '@/components/OutfitCollage';
import { ScoreRing, ScoreMeter, SaveToggle, ScoreBadge } from '@/components/ui';
import { X, Sparkles, RefreshCw, Layers, CloudRain, Calendar } from 'lucide-react';
import { useEffect } from 'react';

export default function OutfitModal() {
  const { activeOutfitId, setActiveOutfitId, outfits, toggleSaveOutfit, toggleOutfitFavorite, navigate, pushToast, getItemById } = useApp();
  const outfit = activeOutfitId ? outfits.find((o) => o.id === activeOutfitId) : undefined;

  useEffect(() => {
    if (outfit) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [outfit]);

  if (!outfit) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-charcoal-700/50 backdrop-blur-sm animate-fadeIn"
        onClick={() => setActiveOutfitId(null)}
      />
      <div className="relative w-full max-w-5xl max-h-[92vh] bg-ivory-100 rounded-xl2 shadow-lift overflow-y-auto animate-scaleIn">
        <div className="sticky top-0 z-10 bg-ivory-100/95 backdrop-blur px-5 sm:px-7 py-4 border-b border-taupe-100/70 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ScoreBadge score={outfit.score} />
            <span className="text-xs uppercase tracking-wider text-taupe-400 font-semibold">
              Outfit Details
            </span>
          </div>
          <button
            onClick={() => setActiveOutfitId(null)}
            className="w-8 h-8 rounded-full hover:bg-ivory-200 flex items-center justify-center text-taupe-400 hover:text-charcoal-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-0">
          <div className="p-5 sm:p-7 bg-ivory-200/40">
            <div className="flex items-center gap-2 mb-4">
              <span className="chip-sage">{outfit.occasion}</span>
              <span className="chip-default">{outfit.style}</span>
              <span className="chip-default">{outfit.season}</span>
            </div>
            <OutfitCollage items={toCollageItems(outfit.items, getItemById)} className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3" />
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            <div>
              <h2 className="font-serif text-3xl font-semibold text-charcoal-700 mb-1">{outfit.name}</h2>
              <p className="text-sm text-taupe-400">{outfit.items.length} garments · coordinated set</p>
            </div>

            <div className="card p-5 flex items-center gap-6">
              <ScoreRing score={outfit.score} size={108} />
              <div className="flex-1">
                <div className="text-sm font-semibold text-charcoal-700 mb-1">Compatibility Score</div>
                <p className="text-xs text-taupe-400 leading-relaxed">
                  An illustrative prototype score based on color harmony, style consistency, formality, and occasion fit — not a measured model result.
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-charcoal-700 mb-3">Why this outfit works</h3>
              <p className="text-sm text-charcoal-600 leading-relaxed mb-4">{outfit.whyItWorks}</p>
              <div className="space-y-3.5">
                {outfit.factors.map((f) => (
                  <ScoreMeter key={f.label} score={f.score} label={f.label} note={f.note} />
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-charcoal-700 mb-3">Garments in this outfit</h3>
              <div className="space-y-2">
                {outfit.items.map((id) => {
                  const it = getItemById(id);
                  if (!it) return null;
                  return (
                    <div key={id} className="card p-2.5 flex items-center gap-3">
                      <img src={it.image} alt="" className="w-12 h-14 object-cover rounded-lg" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-charcoal-700 truncate">{it.name}</div>
                        <div className="text-xs text-taupe-400">{it.category} · {it.colors.join(', ')}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <SaveToggle saved={outfit.saved} onClick={() => { toggleSaveOutfit(outfit.id); pushToast(outfit.saved ? 'Outfit unsaved' : 'Outfit saved', 'success'); }} />
              <button
                onClick={() => { setActiveOutfitId(null); navigate('studio'); pushToast('Loaded into Outfit Studio', 'info'); }}
                className="btn-secondary btn-sm"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Try Alternatives
              </button>
              <button
                onClick={() => { setActiveOutfitId(null); navigate('studio'); }}
                className="btn-ghost btn-sm"
              >
                <Layers className="w-3.5 h-3.5" />
                View Similar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
