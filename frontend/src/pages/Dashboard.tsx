import { useApp, estimateCombinations } from '@/store';
import { userProfile, gapInsights } from '@/data';
import { ALL_CATEGORIES } from '@/types';
import WardrobeCard from '@/components/WardrobeCard';
import OutfitCard from '@/components/OutfitCard';
import { SectionHeading } from '@/components/ui';
import {
  Shirt,
  Sparkles,
  Bookmark,
  Layers,
  Plus,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Lightbulb,
  Clock,
} from 'lucide-react';

export default function Dashboard() {
  const { items, outfits, navigate, setSelectedItemId } = useApp();

  const savedCount = outfits.filter((o) => o.saved).length;
  const categoriesCount = new Set(items.map((i) => i.category)).size;
  const estimatedCombos = estimateCombinations(items);

  const recent = [...items]
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded))
    .slice(0, 6);

  const recommended = outfits.slice(0, 4);

  const topGap = gapInsights[0];

  const categoryCounts = ALL_CATEGORIES.map((c) => ({
    label: c,
    value: items.filter((i) => i.category === c).length,
  }));

  const topCategory = [...categoryCounts]
    .sort((a, b) => b.value - a.value)[0];

  const underused = [...items]
    .sort((a, b) => a.timesUsed - b.timesUsed)
    .slice(0, 3);

  const versatile = [...items]
    .sort((a, b) => b.versatility - a.versatility)
    .slice(0, 3);

  const greeting = (() => {
    const h = new Date().getHours();

    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';

    return 'Good evening';
  })();

  const stats = [
    {
      label: 'Wardrobe Items',
      value: items.length,
      icon: Shirt,
      accent: 'bg-sage-100 text-sage-600',
      page: 'wardrobe' as const,
      hint: 'View wardrobe',
    },
    {
      label: 'Categories',
      value: categoriesCount,
      icon: Layers,
      accent: 'bg-accent-100 text-accent-600',
      page: 'gaps' as const,
      hint: 'See coverage',
    },
    {
      label: 'Saved Outfits',
      value: savedCount,
      icon: Bookmark,
      accent: 'bg-ivory-200 text-taupe-500',
      page: 'saved' as const,
      hint: 'View saved',
    },
    {
      label: 'Outfit Combos',
      value: estimatedCombos,
      icon: Sparkles,
      accent: 'bg-sage-100 text-sage-600',
      note: 'estimated',
      page: 'studio' as const,
      hint: 'Open Studio',
    },
  ];

  return (
    <div className="space-y-10 animate-fadeIn">

      {/* Header */}
      <section>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-sm text-taupe-400 mb-2">
              {greeting}, {userProfile.name.split(' ')[0]}.
            </p>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-charcoal-700 leading-[1.1] max-w-2xl">
              Your wardrobe,{' '}
              <span className="italic text-accent-500">
                reimagined.
              </span>
            </h1>

            <p className="text-base text-taupe-400 mt-3 max-w-xl leading-relaxed">
              Discover more outfit combinations from the clothes you already
              own — and learn which missing pieces could unlock even more.
            </p>
          </div>

          <div className="flex gap-2.5 shrink-0">
            <button
              onClick={() => navigate('add')}
              className="btn-accent"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              Add Clothing
            </button>

            <button
              onClick={() => navigate('studio')}
              className="btn-secondary"
            >
              <Sparkles className="w-4 h-4" />
              Outfit Studio
            </button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((s) => {
          const Icon = s.icon;

          return (
            <button
              key={s.label}
              onClick={() => navigate(s.page)}
              className="card p-5 text-left cursor-pointer hover:shadow-card hover:-translate-y-0.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
            >
              <div
                className={`w-10 h-10 rounded-xl2 flex items-center justify-center mb-3 ${s.accent}`}
              >
                <Icon className="w-5 h-5" />
              </div>

              <div className="flex items-baseline gap-1.5">
                <span className="font-serif text-3xl font-semibold text-charcoal-700">
                  {s.value}
                </span>

                {s.note && (
                  <span className="text-[10px] uppercase tracking-wider text-taupe-400">
                    {s.note}
                  </span>
                )}
              </div>

              <div className="text-sm text-taupe-400 mt-1">
                {s.label}
              </div>

              <div className="text-[11px] text-accent-500 mt-2 font-medium">
                {s.hint} →
              </div>
            </button>
          );
        })}
      </section>

      {/* Recently Added */}
      <section>
        <SectionHeading
          title="Recently Added"
          subtitle="Your latest wardrobe additions"
          action={
            <button
              onClick={() => navigate('wardrobe')}
              className="btn-ghost btn-sm"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {recent.map((it) => (
            <WardrobeCard
              key={it.id}
              item={it}
              onClick={() => setSelectedItemId(it.id)}
            />
          ))}
        </div>
      </section>

      {/* Recommended */}
      <section>
        <SectionHeading
          title="Recommended for You"
          subtitle="Outfits assembled from your own wardrobe"
          action={
            <button
              onClick={() => navigate('studio')}
              className="btn-ghost btn-sm"
            >
              Open Studio
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {recommended.map((o) => (
            <OutfitCard
              key={o.id}
              outfit={o}
            />
          ))}
        </div>
      </section>

      {/* Wardrobe Insights */}
      <section className="grid lg:grid-cols-3 gap-4">

        <div className="lg:col-span-2 card p-6">
          <SectionHeading title="Your Wardrobe Insights" />

          <div className="space-y-5">

            {/* Top Category */}
            <InsightRow
              icon={TrendingUp}
              iconColor="bg-sage-100 text-sage-600"
              title={`Most represented: ${
                topCategory?.label ?? 'Your wardrobe'
              }`}
              text={
                topCategory
                  ? `You own ${topCategory.value} ${topCategory.label.toLowerCase()} — the largest category in your wardrobe.`
                  : 'Your wardrobe category insights will appear here once your wardrobe loads.'
              }
            />

            {/* Underused */}
            <InsightRow
              icon={Clock}
              iconColor="bg-accent-100 text-accent-600"
              title="Underused pieces"
              text={
                underused[0]
                  ? `${underused[0].name} has only been used ${underused[0].timesUsed}× — it could pair with more outfits.`
                  : 'Your underused wardrobe pieces will appear here once your wardrobe data loads.'
              }
            />

            {/* Most Versatile */}
            <InsightRow
              icon={Sparkles}
              iconColor="bg-sage-100 text-sage-600"
              title={`Most versatile: ${
                versatile[0]?.name ?? 'Your most versatile piece'
              }`}
              text={
                versatile[0]
                  ? `Pairs with ${versatile[0].compatibleWith.length} garments across ${versatile[0].compatibleWith.length} outfit combinations.`
                  : 'Your most versatile wardrobe piece will appear here once your wardrobe data loads.'
              }
            />

            {/* Footwear */}
            <InsightRow
              icon={AlertTriangle}
              iconColor="bg-accent-100 text-accent-600"
              title="Limited footwear coverage"
              text="With only 2 footwear items, some outfit combinations are bottlenecked."
            />

          </div>
        </div>

        {/* Gap Highlight */}
        <div className="card p-6 bg-gradient-to-br from-accent-50 to-ivory-100 border-accent-200/50 flex flex-col">

          <div className="flex items-center gap-2 mb-3">
            <div className="w-9 h-9 rounded-xl2 bg-accent-500 text-white flex items-center justify-center">
              <Lightbulb className="w-5 h-5" />
            </div>

            <span className="text-xs uppercase tracking-wider text-accent-600 font-semibold">
              Gap Highlight
            </span>
          </div>

          <h3 className="font-serif text-xl font-semibold text-charcoal-700 mb-2">
            {topGap?.title ?? 'Wardrobe Gap Analysis'}
          </h3>

          <p className="text-sm text-charcoal-600 leading-relaxed mb-4 flex-1">
            {topGap?.explanation ??
              'Explore your wardrobe coverage and discover which pieces could unlock more outfit combinations.'}
          </p>

          <div className="flex items-center justify-between text-xs text-taupe-400 mb-4">
            <span>
              Impact:{' '}
              <strong className="text-accent-600">
                {topGap?.impact?.split('—')[0].trim() ?? 'Review'}
              </strong>
            </span>

            <span className="chip bg-white/70 text-accent-600 border border-accent-200/50">
              {topGap?.severity ?? 'Medium'}
            </span>
          </div>

          <button
            onClick={() => navigate('gaps')}
            className="btn-accent w-full"
          >
            Explore Gap Analysis
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </section>

      {/* Quick Actions */}
      <section>
        <SectionHeading
          title="Quick Actions"
          subtitle="Jump back into your wardrobe workflow"
        />

        <div className="grid sm:grid-cols-3 gap-4">
          {[
            {
              icon: Plus,
              title: 'Add Clothing',
              desc: 'Upload a garment and let AI detect its attributes.',
              action: () => navigate('add'),
              btn: 'Upload',
            },
            {
              icon: Sparkles,
              title: 'Create an Outfit',
              desc: 'Assemble compatible combinations from your closet.',
              action: () => navigate('studio'),
              btn: 'Open Studio',
            },
            {
              icon: TrendingUp,
              title: 'Analyze My Wardrobe',
              desc: 'See coverage, gaps, and style distribution.',
              action: () => navigate('gaps'),
              btn: 'Analyze',
            },
          ].map((a) => {
            const Icon = a.icon;

            return (
              <button
                key={a.title}
                onClick={a.action}
                className="card p-6 text-left hover:shadow-lift hover:-translate-y-1 transition-all duration-300 group"
              >
                <div className="w-11 h-11 rounded-xl2 bg-ivory-200 flex items-center justify-center mb-4 group-hover:bg-sage-100 transition-colors">
                  <Icon className="w-5 h-5 text-charcoal-600" />
                </div>

                <h3 className="font-serif text-lg font-semibold text-charcoal-700 mb-1">
                  {a.title}
                </h3>

                <p className="text-sm text-taupe-400 leading-relaxed mb-4">
                  {a.desc}
                </p>

                <span className="text-sm font-medium text-accent-600 inline-flex items-center gap-1.5">
                  {a.btn}
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

    </div>
  );
}

function InsightRow({
  icon: Icon,
  iconColor,
  title,
  text,
}: {
  icon: typeof TrendingUp;
  iconColor: string;
  title: string;
  text: string;
}) {
  return (
    <div className="flex gap-3.5">
      <div
        className={`w-9 h-9 rounded-xl2 flex items-center justify-center shrink-0 ${iconColor}`}
      >
        <Icon className="w-4 h-4" />
      </div>

      <div className="flex-1">
        <div className="text-sm font-semibold text-charcoal-700">
          {title}
        </div>

        <p className="text-sm text-taupe-400 leading-relaxed mt-0.5">
          {text}
        </p>
      </div>
    </div>
  );
}