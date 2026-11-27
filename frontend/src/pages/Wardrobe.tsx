import { useState, useMemo } from 'react';
import { useApp } from '@/store';
import { ALL_CATEGORIES, ALL_STYLES, Category, Style } from '@/types';
import { COLOR_SWATCHES } from '@/types';
import WardrobeCard from '@/components/WardrobeCard';
import { EmptyState, SectionHeading } from '@/components/ui';
import {
  Search,
  LayoutGrid,
  List,
  SlidersHorizontal,
  X,
  Plus,
  Shirt,
  Heart,
} from 'lucide-react';

type SortKey = 'recent' | 'category' | 'versatile';

export default function Wardrobe() {
  const { items, setSelectedItemId, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<Category | 'All'>('All');
  const [styleFilter, setStyleFilter] = useState<Style | 'All'>('All');
  const [colorFilter, setColorFilter] = useState<string | 'All'>('All');
  const [favOnly, setFavOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('recent');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);

  const allColors = useMemo(
    () => Array.from(new Set(items.flatMap((i) => i.colors))),
    [items]
  );

  const filtered = useMemo(() => {
    let list = items.filter((i) => {
      if (cat !== 'All' && i.category !== cat) return false;
      if (styleFilter !== 'All' && i.style !== styleFilter) return false;
      if (colorFilter !== 'All' && !i.colors.includes(colorFilter)) return false;
      if (favOnly && !i.favorite) return false;
      if (query) {
        const q = query.toLowerCase();
        if (!i.name.toLowerCase().includes(q) && !i.category.toLowerCase().includes(q) && !i.style.toLowerCase().includes(q)) return false;
      }
      return true;
    });
    if (sort === 'recent') list = [...list].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));
    if (sort === 'category') list = [...list].sort((a, b) => a.category.localeCompare(b.category));
    if (sort === 'versatile') list = [...list].sort((a, b) => b.versatility - a.versatility);
    return list;
  }, [items, cat, styleFilter, colorFilter, favOnly, query, sort]);

  const activeCount = [cat !== 'All', styleFilter !== 'All', colorFilter !== 'All', favOnly].filter(Boolean).length;

  const clearAll = () => {
    setCat('All'); setStyleFilter('All'); setColorFilter('All'); setFavOnly(false); setQuery('');
  };

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Shirt}
        title="Your wardrobe is empty"
        description="Add your first clothing item to start building your digital wardrobe and unlock outfit recommendations."
        action={{ label: 'Add Clothing', onClick: () => navigate('add') }}
      />
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <SectionHeading
        title="My Wardrobe"
        subtitle={`${items.length} garments in your digital closet`}
        action={
          <button onClick={() => navigate('add')} className="btn-accent">
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            Add Clothing
          </button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-taupe-300" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, category, or style…"
            className="input !rounded-full pl-10"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`btn-secondary relative ${showFilters ? '!bg-charcoal-700 !text-ivory-50 !border-charcoal-700' : ''}`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {activeCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-accent-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {activeCount}
              </span>
            )}
          </button>
          <div className="flex rounded-full border border-taupe-100 bg-white p-1">
            <button
              onClick={() => setView('grid')}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${view === 'grid' ? 'bg-charcoal-700 text-ivory-50' : 'text-taupe-400 hover:text-charcoal-600'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView('list')}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${view === 'list' ? 'bg-charcoal-700 text-ivory-50' : 'text-taupe-400 hover:text-charcoal-600'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="card p-5 animate-slideUp space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-charcoal-700">Refine</span>
            {activeCount > 0 && (
              <button onClick={clearAll} className="text-xs text-accent-600 hover:text-accent-700 inline-flex items-center gap-1">
                <X className="w-3 h-3" /> Clear all
              </button>
            )}
          </div>
          <div>
            <div className="label">Category</div>
            <div className="flex flex-wrap gap-2">
              <FilterChip active={cat === 'All'} onClick={() => setCat('All')}>All</FilterChip>
              {ALL_CATEGORIES.map((c) => (
                <FilterChip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</FilterChip>
              ))}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <div className="label">Style</div>
              <div className="flex flex-wrap gap-2">
                <FilterChip active={styleFilter === 'All'} onClick={() => setStyleFilter('All')}>All</FilterChip>
                {ALL_STYLES.map((s) => (
                  <FilterChip key={s} active={styleFilter === s} onClick={() => setStyleFilter(s)}>{s}</FilterChip>
                ))}
              </div>
            </div>
            <div>
              <div className="label">Color</div>
              <div className="flex flex-wrap gap-2 items-center">
                <FilterChip active={colorFilter === 'All'} onClick={() => setColorFilter('All')}>All</FilterChip>
                {allColors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColorFilter(colorFilter === c ? 'All' : c)}
                    className={`w-7 h-7 rounded-full border-2 transition-all ${colorFilter === c ? 'border-charcoal-700 scale-110' : 'border-taupe-100 hover:border-taupe-300'}`}
                    style={{ backgroundColor: COLOR_SWATCHES[c] ?? '#ccc' }}
                    title={c}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <FilterChip active={favOnly} onClick={() => setFavOnly((v) => !v)}>
                <Heart className="w-3 h-3" fill={favOnly ? 'currentColor' : 'none'} />
                Favorites only
              </FilterChip>
            </div>
            <div className="flex items-center gap-2">
              <span className="label !mb-0">Sort by</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="input !w-auto !py-2 text-sm rounded-xl2"
              >
                <option value="recent">Recently Added</option>
                <option value="category">Category</option>
                <option value="versatile">Most Versatile</option>
              </select>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="text-sm text-taupe-400">
          Showing <strong className="text-charcoal-600">{filtered.length}</strong> of {items.length} items
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching items"
          description="Try adjusting your filters or search terms to find items in your wardrobe."
          action={{ label: 'Clear filters', onClick: clearAll }}
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {filtered.map((it) => (
            <WardrobeCard key={it.id} item={it} onClick={() => setSelectedItemId(it.id)} />
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((it) => (
            <button
              key={it.id}
              onClick={() => setSelectedItemId(it.id)}
              className="card p-3 w-full flex items-center gap-4 text-left hover:shadow-card transition-all group"
            >
              <img src={it.image} alt="" className="w-16 h-20 object-cover rounded-lg shrink-0" />
              <div className="flex-1 min-w-0 grid grid-cols-2 sm:grid-cols-4 gap-4 items-center">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-taupe-400 font-semibold">{it.category}</div>
                  <div className="text-sm font-medium text-charcoal-700 truncate">{it.name}</div>
                </div>
                <div className="hidden sm:flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border border-taupe-100" style={{ backgroundColor: COLOR_SWATCHES[it.colors[0]] ?? '#ccc' }} />
                  <span className="text-xs text-taupe-500">{it.colors.join(', ')}</span>
                </div>
                <div className="hidden sm:block">
                  <span className="chip-default !text-[10px]">{it.style}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-ivory-200 overflow-hidden hidden sm:block">
                    <div className="h-full bg-sage-400 rounded-full" style={{ width: `${it.versatility}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-charcoal-600">{it.versatility}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={active ? 'chip-active' : 'chip-default'}>
      {children}
    </button>
  );
}
