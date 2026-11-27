import { useApp } from '@/store';
import { ClothingItem, COLOR_SWATCHES } from '@/types';
import { ColorDots } from '@/components/ui';
import { X, Heart, Trash2, Edit3, Sparkles, Calendar } from 'lucide-react';
import { useEffect } from 'react';

export default function ItemDrawer() {
  const { selectedItemId, setSelectedItemId, toggleFavorite, deleteItem, navigate, pushToast, getItemById } = useApp();
  const item = selectedItemId ? getItemById(selectedItemId) : undefined;

  useEffect(() => {
    if (item) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [item]);

  if (!item) return null;

  const compatibleCount = item.compatibleWith.length;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <div
        className="absolute inset-0 bg-charcoal-700/40 backdrop-blur-sm animate-fadeIn"
        onClick={() => setSelectedItemId(null)}
      />
      <div className="relative w-full max-w-md h-full bg-ivory-100 shadow-lift overflow-y-auto animate-slideInRight">
        <div className="sticky top-0 z-10 bg-ivory-100/95 backdrop-blur px-5 py-4 border-b border-taupe-100/70 flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-taupe-400 font-semibold">Item Details</span>
          <button
            onClick={() => setSelectedItemId(null)}
            className="w-8 h-8 rounded-full hover:bg-ivory-200 flex items-center justify-center text-taupe-400 hover:text-charcoal-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="aspect-[4/5] bg-ivory-200 relative">
          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
          <div className="absolute top-3 right-3">
            <button
              onClick={() => toggleFavorite(item.id)}
              className={`w-10 h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-soft hover:scale-110 transition-all ${
                item.favorite ? 'text-accent-500' : 'text-taupe-300'
              }`}
            >
              <Heart className="w-5 h-5" fill={item.favorite ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-taupe-400 font-semibold mb-1">
              {item.category}
            </div>
            <h2 className="font-serif text-2xl font-semibold text-charcoal-700">{item.name}</h2>
            <div className="flex items-center gap-2 mt-2 text-xs text-taupe-400">
              <Calendar className="w-3.5 h-3.5" />
              Added {new Date(item.dateAdded).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>

          {item.versatility >= 80 && (
            <div className="card p-3.5 flex items-center gap-3 bg-sage-100/60 border-sage-200/60">
              <div className="w-9 h-9 rounded-full bg-sage-200 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-sage-600" />
              </div>
              <div>
                <div className="text-sm font-semibold text-charcoal-700">Highly versatile</div>
                <div className="text-xs text-taupe-400">
                  Pairs with {compatibleCount} garments · used {item.timesUsed}× in outfits
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <AttrCard label="Colors">
              <div className="flex items-center gap-2">
                <ColorDots colors={item.colors} />
                <span className="text-sm text-charcoal-600">{item.colors.join(', ')}</span>
              </div>
            </AttrCard>
            <AttrCard label="Pattern">
              <span className="text-sm text-charcoal-600">{item.pattern}</span>
            </AttrCard>
            <AttrCard label="Style">
              <span className="text-sm text-charcoal-600">{item.style}</span>
            </AttrCard>
            <AttrCard label="Formality">
              <span className="text-sm text-charcoal-600">{item.formality}</span>
            </AttrCard>
            <AttrCard label="Season">
              <span className="text-sm text-charcoal-600">{item.season}</span>
            </AttrCard>
            <AttrCard label="Versatility">
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-ivory-200 overflow-hidden">
                  <div
                    className="h-full bg-sage-400 rounded-full"
                    style={{ width: `${item.versatility}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-charcoal-700">{item.versatility}</span>
              </div>
            </AttrCard>
          </div>

          <div className="card p-4">
            <div className="text-xs uppercase tracking-wider text-taupe-400 font-semibold mb-2">
              Compatible Outfits
            </div>
            <p className="text-sm text-charcoal-600">
              This item works in <strong>{compatibleCount}</strong> outfit combinations across your wardrobe.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              onClick={() => {
                setSelectedItemId(null);
                navigate('studio');
                pushToast('Loaded into Outfit Studio', 'info');
              }}
              className="btn-primary flex-1 min-w-[140px]"
            >
              <Sparkles className="w-4 h-4" />
              Find Outfits
            </button>
            <button
              onClick={() => pushToast('Edit mode opened (prototype)', 'info')}
              className="btn-secondary"
            >
              <Edit3 className="w-4 h-4" />
              Edit
            </button>
            <button
              onClick={() => {
                deleteItem(item.id);
                setSelectedItemId(null);
                pushToast('Item removed from wardrobe', 'success');
              }}
              className="btn-ghost text-error-600 hover:bg-error-500/5"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AttrCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="card p-3">
      <div className="label !mb-1.5">{label}</div>
      {children}
    </div>
  );
}

export { COLOR_SWATCHES };
export type { ClothingItem };
