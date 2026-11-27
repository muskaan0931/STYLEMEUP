import { useMemo } from 'react';
import { useApp } from '@/store';
import { ALL_CATEGORIES, Category, Style, Formality, COLOR_SWATCHES } from '@/types';
import { BarChart, DonutChart } from '@/components/Charts';
import { SectionHeading } from '@/components/ui';
import WardrobeCard from '@/components/WardrobeCard';
import {
  BarChart3,
  Palette,
  Sparkles,
  Clock,
  TrendingUp,
  AlertTriangle,
  PieChart,
} from 'lucide-react';

const CATEGORY_COLORS: Record<Category, string> = {
  Tops: '#859578',
  Bottoms: '#c97a55',
  Dresses: '#b3503f',
  Outerwear: '#6b7a5f',
  Footwear: '#a08f79',
  Accessories: '#9a958c',
};

const STYLE_COLORS: Record<string, string> = {
  Casual: '#a08f79',
  Minimalist: '#859578',
  'Smart Casual': '#c97a55',
  Formal: '#33312f',
  Bohemian: '#a85c3a',
  Streetwear: '#4a6585',
  Classic: '#6b4e35',
  Contemporary: '#9a958c',
};

export default function StyleInsights() {
  const { items, setSelectedItemId, navigate } = useApp();

  const categoryData = useMemo(
    () => ALL_CATEGORIES.map((c) => ({ label: c, value: items.filter((i) => i.category === c).length, color: CATEGORY_COLORS[c] })).filter((d) => d.value > 0),
    [items]
  );

  const styleData = useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach((i) => { counts[i.style] = (counts[i.style] || 0) + 1; });
    return Object.entries(counts).map(([label, value]) => ({ label, value, color: STYLE_COLORS[label] ?? '#9a958c' }));
  }, [items]);

  const colorData = useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach((i) => i.colors.forEach((c) => { counts[c] = (counts[c] || 0) + 1; }));
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [items]);

  const formalityData = useMemo(() => {
    const order: Formality[] = ['Relaxed', 'Casual', 'Smart Casual', 'Formal', 'Black Tie'];
    return order.map((f) => ({ label: f, value: items.filter((i) => i.formality === f).length })).filter((d) => d.value > 0);
  }, [items]);

  const versatile = useMemo(() => [...items].sort((a, b) => b.versatility - a.versatility).slice(0, 5), [items]);
  const underused = useMemo(() => [...items].sort((a, b) => a.timesUsed - b.timesUsed).slice(0, 5), [items]);
  const frequent = useMemo(() => [...items].sort((a, b) => b.timesUsed - a.timesUsed).slice(0, 5), [items]);

  const totalItems = items.length;
  const avgVersatility = Math.round(items.reduce((s, i) => s + i.versatility, 0) / Math.max(items.length, 1));
  const topCategory = categoryData[0];

  return (
    <div className="space-y-8 animate-fadeIn">
      <SectionHeading
        title="Style Insights"
        subtitle="Understand your clothing collection through distribution, versatility, and usage."
      />

      {/* Summary stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Items', value: totalItems, icon: BarChart3, accent: 'bg-sage-100 text-sage-600' },
          { label: 'Categories', value: categoryData.length, icon: PieChart, accent: 'bg-accent-100 text-accent-600' },
          { label: 'Avg Versatility', value: avgVersatility, icon: Sparkles, accent: 'bg-sage-100 text-sage-600' },
          { label: 'Top Category', value: topCategory?.label ?? '-', icon: TrendingUp, accent: 'bg-ivory-200 text-taupe-500' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-5">
              <div className={`w-10 h-10 rounded-xl2 flex items-center justify-center mb-3 ${s.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="font-serif text-2xl font-semibold text-charcoal-700">{s.value}</div>
              <div className="text-sm text-taupe-400 mt-0.5">{s.label}</div>
            </div>
          );
        })}
      </section>

      {/* Distribution charts */}
      <section className="grid lg:grid-cols-2 gap-5">
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <PieChart className="w-5 h-5 text-accent-500" />
            <h3 className="font-serif text-lg font-semibold text-charcoal-700">Category Distribution</h3>
          </div>
          <DonutChart data={categoryData} size={170} />
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-accent-500" />
            <h3 className="font-serif text-lg font-semibold text-charcoal-700">Formality Distribution</h3>
          </div>
          <BarChart data={formalityData} max={Math.max(...formalityData.map((d) => d.value), 1)} />
        </div>
      </section>

      {/* Color distribution */}
      <section className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Palette className="w-5 h-5 text-accent-500" />
          <h3 className="font-serif text-lg font-semibold text-charcoal-700">Color Distribution</h3>
        </div>
        <div className="space-y-2.5">
          {colorData.map(([color, count]) => (
            <div key={color} className="flex items-center gap-3">
              <span className="w-5 h-5 rounded-full border border-taupe-100 ring-1 ring-white shrink-0" style={{ backgroundColor: COLOR_SWATCHES[color] ?? '#ccc' }} />
              <span className="text-sm text-charcoal-600 w-28 shrink-0">{color}</span>
              <div className="flex-1 h-2.5 rounded-full bg-ivory-200 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${(count / totalItems) * 100}%`, backgroundColor: COLOR_SWATCHES[color] ?? '#9a958c' }} />
              </div>
              <span className="text-sm font-semibold text-charcoal-700 w-8 text-right">{count}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Style distribution */}
      <section className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-accent-500" />
          <h3 className="font-serif text-lg font-semibold text-charcoal-700">Style Distribution</h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
          {styleData.map((s) => (
            <div key={s.label} className="flex items-center gap-3">
              <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
              <span className="text-sm text-charcoal-600 flex-1">{s.label}</span>
              <div className="w-24 h-2 rounded-full bg-ivory-200 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${(s.value / totalItems) * 100}%`, backgroundColor: s.color }} />
              </div>
              <span className="text-sm font-semibold text-charcoal-700 w-6 text-right">{s.value}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Versatile + Underused + Frequent */}
      <section className="grid lg:grid-cols-3 gap-5">
        <InsightColumn
          icon={Sparkles}
          title="Most Versatile"
          subtitle="Pairs with the most other garments"
          items={versatile}
          onOpen={setSelectedItemId}
          metric={(it) => `${it.versatility}`}
          metricLabel="versatility"
        />
        <InsightColumn
          icon={Clock}
          title="Underused Items"
          subtitle="Rarely appear in outfits"
          items={underused}
          onOpen={setSelectedItemId}
          metric={(it) => `${it.timesUsed}×`}
          metricLabel="used"
          tone="accent"
        />
        <InsightColumn
          icon={TrendingUp}
          title="Frequently Reused"
          subtitle="Appear most often in outfits"
          items={frequent}
          onOpen={setSelectedItemId}
          metric={(it) => `${it.timesUsed}×`}
          metricLabel="used"
          tone="sage"
        />
      </section>

      {/* Coverage + Gap summary */}
      <section className="card p-6">
        <div className="flex items-center gap-2 mb-1">
          <AlertTriangle className="w-5 h-5 text-accent-500" />
          <h3 className="font-serif text-lg font-semibold text-charcoal-700">Coverage & Gap Summary</h3>
        </div>
        <p className="text-sm text-taupe-400 mb-5 max-w-2xl">
          A quick view of where your wardrobe is rich and where it's thin. Low coverage doesn't always mean a gap — it depends on your needs.
        </p>
        <BarChart data={categoryData} max={Math.max(...categoryData.map((c) => c.value), 1)} />
        <div className="mt-4 p-3.5 rounded-xl2 bg-accent-50 border border-accent-200/40 flex items-center justify-between gap-3 flex-wrap">
          <p className="text-sm text-charcoal-600">
            <strong>Footwear</strong> and <strong>Dresses</strong> have the lowest coverage. Adding a versatile piece in these categories could unlock more combinations.
          </p>
          <button onClick={() => navigate('gaps')} className="btn-accent btn-sm shrink-0">
            Explore Gap Analysis
          </button>
        </div>
      </section>
    </div>
  );
}

function InsightColumn({
  icon: Icon,
  title,
  subtitle,
  items,
  onOpen,
  metric,
  metricLabel,
  tone = 'neutral',
}: {
  icon: typeof Sparkles;
  title: string;
  subtitle: string;
  items: typeof WardrobeCard extends never ? never : any[];
  onOpen: (id: string) => void;
  metric: (it: any) => string;
  metricLabel: string;
  tone?: 'neutral' | 'sage' | 'accent';
}) {
  const accent = tone === 'sage' ? 'text-sage-600' : tone === 'accent' ? 'text-accent-600' : 'text-taupe-400';
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-1">
        <Icon className={`w-4 h-4 ${accent}`} />
        <h3 className="font-serif text-base font-semibold text-charcoal-700">{title}</h3>
      </div>
      <p className="text-xs text-taupe-400 mb-4">{subtitle}</p>
      <div className="space-y-2.5">
        {items.map((it: any) => (
          <button
            key={it.id}
            onClick={() => onOpen(it.id)}
            className="w-full flex items-center gap-3 p-2 rounded-xl2 hover:bg-ivory-200/50 transition-colors text-left"
          >
            <img src={it.image} alt={it.name} className="w-11 h-14 object-cover rounded-lg shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-charcoal-700 truncate">{it.name}</div>
              <div className="text-xs text-taupe-400">{it.category}</div>
            </div>
            <div className="text-right shrink-0">
              <div className={`text-sm font-semibold ${accent}`}>{metric(it)}</div>
              <div className="text-[10px] text-taupe-300 uppercase tracking-wider">{metricLabel}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
