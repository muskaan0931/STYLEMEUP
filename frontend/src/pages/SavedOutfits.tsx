import { useState, useMemo } from 'react';
import { useApp } from '@/store';
import { Occasion, Style, Season, ALL_OCCASIONS, ALL_STYLES } from '@/types';
import OutfitCard from '@/components/OutfitCard';
import { EmptyState, SectionHeading } from '@/components/ui';
import { Bookmark, Search, X, Sparkles } from 'lucide-react';

type SortKey = 'score' | 'name' | 'occasion';

const SEASONS: (Season | 'All')[] = ['All', 'Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];

export default function SavedOutfits() {
  const { outfits, toggleSaveOutfit, navigate, pushToast } = useApp();
  const [query, setQuery] = useState('');
  const [occasion, setOccasion] = useState<Occasion | 'All'>('All');
  const [style, setStyle] = useState<Style | 'All'>('All');
  const [season, setSeason] = useState<Season | 'All'>('All');
  const [favOnly, setFavOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('score');

  const saved = useMemo(() => outfits.filter((o) => o.saved), [outfits]);

  const filtered = useMemo(() => {
    let list = saved.filter((o) => {
      if (occasion !== 'All' && o.occasion !== occasion) return false;
      if (style !== 'All' && o.style !== style) return false;
      if (season !== 'All' && o.season !== season) return false;
      if (favOnly && !o.favorite) return false;
      if (query) {
        const q = query.toLowerCase();
        if (!o.name.toLowerCase().includes(q) && !o.occasion.toLowerCase().includes(q) && !o.style.toLowerCase().includes(q)) return false;
      }
      return true;
    });
    if (sort === 'score') list = [...list].sort((a, b) => b.score - a.score);
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'occasion') list = [...list].sort((a, b) => a.occasion.localeCompare(b.occasion));
    return list;
  }, [saved, occasion, style, season, favOnly, query, sort]);

  const activeCount = [occasion !== 'All', style !== 'All', season !== 'All', favOnly].filter(Boolean).length;
  const clearAll = () => { setOccasion('All'); setStyle('All'); setSeason('All'); setFavOnly(false); setQuery(''); };

  if (saved.length === 0) {
    return (
      <div className="space-y-6 animate-fadeIn">
        <SectionHeading title="Saved Outfits" subtitle="Your collection of favorite outfit combinations." />
        <EmptyState
          icon={Bookmark}
          title="No saved outfits yet"
          description="When you save outfits from the Outfit Studio or recommendations, they'll appear here for easy access."
          action={{ label: 'Open Outfit Studio', onClick: () => navigate('studio') }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <SectionHeading
        title="Saved Outfits"
        subtitle={`${saved.length} outfits in your collection`}
        action={<button onClick={() => navigate('studio')} className="btn-accent"><Sparkles className="w-4 h-4" /> Create New</button>}
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-taupe-300" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved outfits…"
            className="input !rounded-full pl-10"
          />
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="input !w-auto !rounded-full">
          <option value="score">Highest Score</option>
          <option value="name">Name A–Z</option>
          <option value="occasion">Occasion</option>
        </select>
      </div>

      <div className="card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-charcoal-700">Filters</span>
          {activeCount > 0 && (
            <button onClick={clearAll} className="text-xs text-accent-600 hover:text-accent-700 inline-flex items-center gap-1">
              <X className="w-3 h-3" /> Clear all
            </button>
          )}
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <FilterCol label="Occasion">
            <Chip active={occasion === 'All'} onClick={() => setOccasion('All')}>All</Chip>
            {ALL_OCCASIONS.map((o) => <Chip key={o} active={occasion === o} onClick={() => setOccasion(o)}>{o}</Chip>)}
          </FilterCol>
          <FilterCol label="Style">
            <Chip active={style === 'All'} onClick={() => setStyle('All')}>All</Chip>
            {ALL_STYLES.map((s) => <Chip key={s} active={style === s} onClick={() => setStyle(s)}>{s}</Chip>)}
          </FilterCol>
          <FilterCol label="Season">
            {SEASONS.map((s) => <Chip key={s} active={season === s} onClick={() => setSeason(s)}>{s}</Chip>)}
          </FilterCol>
        </div>
        <div>
          <Chip active={favOnly} onClick={() => setFavOnly((v) => !v)}>
            <Bookmark className="w-3 h-3" fill={favOnly ? 'currentColor' : 'none'} /> Favorites only
          </Chip>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm text-taupe-400">
          Showing <strong className="text-charcoal-600">{filtered.length}</strong> of {saved.length} saved outfits
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching outfits"
          description="Try adjusting your filters or search to find saved outfits."
          action={{ label: 'Clear filters', onClick: clearAll }}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((o) => (
            <OutfitCard key={o.id} outfit={o} />
          ))}
        </div>
      )}
    </div>
  );
}

function FilterCol({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={active ? 'chip-active !text-xs' : 'chip-default !text-xs'}>
      {children}
    </button>
  );
}
