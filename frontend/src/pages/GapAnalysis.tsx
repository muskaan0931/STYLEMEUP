import { useState, useEffect, useCallback } from 'react';
import { useApp } from '@/store';
import { SectionHeading, ScoreRing } from '@/components/ui';
import { api } from '@/api/client';
import {
  RefreshCw,
  Check,
  X,
  Ban,
  ShoppingBag,
  Layers,
  Sparkles,
  ArrowRight,
  CircleAlert,
  CalendarCheck,
  ListChecks,
  Shirt,
} from 'lucide-react';

const STATUS_STYLE: Record<string, string> = {
  Good: 'bg-sage-100 text-sage-600 border-sage-200',
  Ready: 'bg-sage-100 text-sage-600 border-sage-200',
  Low: 'bg-accent-100 text-accent-600 border-accent-200/50',
  Limited: 'bg-accent-100 text-accent-600 border-accent-200/50',
  Missing: 'bg-red-50 text-red-600 border-red-200',
};
const SEVERITY_STYLE: Record<string, string> = {
  High: 'bg-accent-100 text-accent-600 border border-accent-200/60',
  Medium: 'bg-sage-100 text-sage-600 border border-sage-200',
  Low: 'bg-ivory-200 text-taupe-400 border border-taupe-100',
};
const BAR_COLOR: Record<string, string> = { Good: '#859578', Low: '#c97a55', Missing: '#b3503f' };

export default function GapAnalysis() {
  const { items, navigate, pushToast, getItemById } = useApp();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getGapAnalysis();
      if (!res || !Array.isArray(res.gaps)) throw new Error('Unexpected response');
      setData(res);
      setHidden(Object.keys(res.dismissed || {}));
    } catch {
      setError('Could not reach the backend. Start FastAPI (port 8000) and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, items.length]);

  const setStatus = async (id: string, status: 'dismissed' | 'not_relevant') => {
    try {
      await api.setGapStatus(id, status);
      setHidden((h) => [...h, id]);
      pushToast(status === 'dismissed' ? 'Suggestion dismissed' : 'Marked as not relevant', 'info');
    } catch {
      pushToast('Could not save that choice.', 'error');
    }
  };

  const Thumb = ({ id, size = 44 }: { id: string; size?: number }) => {
    const it = getItemById(id);
    if (!it) return null;
    return (
      <img
        src={it.image}
        alt={it.name}
        title={it.name}
        className="object-cover rounded-lg border border-taupe-100 shrink-0"
        style={{ width: size, height: size * 1.2 }}
      />
    );
  };

  const header = (
    <SectionHeading
      title="Wardrobe Gap Analysis"
      subtitle="A personal report on your wardrobe: what you have, where it falls short, and what to buy next."
      action={
        <button onClick={load} disabled={loading} className="btn-secondary">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Re-run Analysis
        </button>
      }
    />
  );

  if (loading && !data) {
    return (
      <div className="space-y-8 animate-fadeIn">
        {header}
        <div className="card p-12 flex flex-col items-center text-center">
          <div className="w-10 h-10 rounded-full border-2 border-ivory-200 border-t-accent-400 animate-spin mb-3" />
          <p className="text-sm text-taupe-400">Analysing your wardrobe…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-8 animate-fadeIn">
        {header}
        <div className="card p-10 text-center">
          <CircleAlert className="w-8 h-8 text-accent-500 mx-auto mb-3" />
          <p className="text-sm text-taupe-400 mb-4">{error || 'No analysis available.'}</p>
          <button onClick={load} className="btn-primary">Try again</button>
        </div>
      </div>
    );
  }

  if (data.total_items === 0) {
    return (
      <div className="space-y-8 animate-fadeIn">
        {header}
        <div className="card p-10 text-center">
          <Shirt className="w-8 h-8 text-accent-500 mx-auto mb-3" />
          <h3 className="font-serif text-lg font-semibold text-charcoal-700 mb-1">Your wardrobe is empty</h3>
          <p className="text-sm text-taupe-400">Add a few pieces and we'll tell you what you have and what you're missing.</p>
        </div>
      </div>
    );
  }

  const needs = ((data.gaps as any[]) || []).filter((g) => !hidden.includes(g.id));
  const essentialsList = (data.essentials as any[]) || [];
  const have = essentialsList.filter((e) => e.have);
  const missing = essentialsList.filter((e) => !e.have);
  const maxPalette = Math.max(...(((data.palette as any[]) || []).map((p) => p.count)), 1);

  return (
    <div className="space-y-8 animate-fadeIn">
      {header}

      {/* 1. Verdict */}
      <section className="card p-6 grid md:grid-cols-[160px_1fr] gap-6 items-center">
        <div className="flex flex-col items-center">
          <ScoreRing score={data.completeness || 0} size={132} />
          <div className="text-xs font-semibold text-taupe-500 uppercase tracking-wider mt-2 text-center">{data.completenessLabel || 'Wardrobe Status'}</div>
        </div>
        <div>
          <h2 className="font-serif text-xl font-semibold text-charcoal-700 mb-1">Your wardrobe at a glance</h2>
          <p className="text-sm text-charcoal-600 leading-relaxed mb-4">{data.summary}</p>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Pieces owned" value={data.total_items || 0} />
            <Stat label="Essentials owned" value={`${have.length}/${Math.max(essentialsList.length, 1)}`} />
            <Stat label="Strong outfits" value={data.baseline_high_scoring || 0} sub={`of ${data.baseline_total_combos || 0} possible`} />
          </div>
        </div>
      </section>

      {/* 2. What you need */}
      <section>
        <SectionHeading
          title="What you need"
          subtitle="Ranked shopping list. Each item was simulated against your wardrobe and scored by the compatibility model."
        />
        {needs.length === 0 ? (
          <div className="card p-10 text-center">
            <div className="w-14 h-14 rounded-full bg-sage-100 flex items-center justify-center mx-auto mb-3">
              <Check className="w-6 h-6 text-sage-600" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-charcoal-700 mb-1">Nothing missing</h3>
            <p className="text-sm text-taupe-400">
              {data.gaps.length === 0 ? 'You own every essential we check for.' : 'You dismissed every suggestion. Re-run after adding new pieces.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {needs.map((g) => (
              <div key={g.id} className="card p-5">
                <div className="flex flex-wrap items-start gap-3 mb-2">
                  <div className="w-8 h-8 rounded-full bg-accent-500 text-white flex items-center justify-center text-sm font-semibold shrink-0">{g.rank}</div>
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-serif text-lg font-semibold text-charcoal-700 flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4 text-accent-500" /> {g.title}
                      </h3>
                      <span className="chip bg-amber-100/70 text-amber-800 border border-amber-300/60 !text-[10px] font-semibold">
                        HYPOTHETICAL — NOT OWNED
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      <span className="chip-default !text-[10px]">{g.category}</span>
                      <span className="chip bg-accent-50 text-accent-700 border border-accent-200 !text-[10px] font-semibold">
                        Utility Score: {g.utility_score || g.priorityScore}/100
                      </span>
                      <span className="chip-default !text-[10px]">Try: {g.suggestedColors.join(', ')}</span>
                      <span className="chip-default !text-[10px]">{g.suggestedFormality}</span>
                    </div>
                  </div>
                  <span className={`chip !text-[10px] ${SEVERITY_STYLE[g.severity]}`}>{g.severity} priority</span>
                </div>

                <p className="text-sm text-taupe-400 leading-relaxed mb-2">{g.explanation}</p>
                <p className="text-sm text-charcoal-700 mb-2"><strong>Impact:</strong> {g.impact}</p>

                {g.utility_score_breakdown && (
                  <div className="mb-3 p-2.5 rounded-lg bg-ivory-100 border border-taupe-100/70 text-[11px] text-taupe-500 flex flex-wrap gap-x-4 gap-y-1">
                    <span className="font-medium text-charcoal-600">Utility Score Breakdown:</span>
                    <span>Outfits: <strong className="text-charcoal-700">{g.utility_score_breakdown.outfit_combination_score}</strong> (40%)</span>
                    <span>Occasions: <strong className="text-charcoal-700">{g.utility_score_breakdown.occasion_coverage_score}</strong> (25%)</span>
                    <span>Weather: <strong className="text-charcoal-700">{g.utility_score_breakdown.weather_suitability_score}</strong> (20%)</span>
                    <span>Versatility: <strong className="text-charcoal-700">{g.utility_score_breakdown.versatility_score}</strong> (15%)</span>
                  </div>
                )}

                {g.pairsWithItemIds.length > 0 && (
                  <div className="mb-3">
                    <div className="text-[11px] uppercase tracking-wider text-taupe-400 mb-1.5">Pairs best with what you own</div>
                    <div className="flex gap-2">{g.pairsWithItemIds.map((id: string) => <Thumb key={id} id={id} />)}</div>
                  </div>
                )}

                {g.examples.length > 0 && (
                  <div className="grid sm:grid-cols-3 gap-2 mb-3">
                    {g.examples.map((ex: any, i: number) => (
                      <div key={i} className="rounded-xl2 bg-ivory-100 border border-taupe-100/70 p-2.5">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] uppercase tracking-wider text-taupe-400">Outfit {i + 1}</span>
                          <span className="chip-sage !text-[10px]">{ex.score}/100</span>
                        </div>
                        <div className="text-xs text-charcoal-600 leading-snug">{ex.pieces.join(' + ')}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-3 border-t border-taupe-100/70">
                  <button onClick={() => navigate('studio')} className="btn-primary btn-sm">
                    <Layers className="w-3.5 h-3.5" /> Try in Outfit Studio <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex-1" />
                  <button onClick={() => setStatus(g.id, 'not_relevant')} className="btn-ghost btn-sm" title="Not relevant to me">
                    <Ban className="w-3.5 h-3.5" /> Not for me
                  </button>
                  <button onClick={() => setStatus(g.id, 'dismissed')} className="btn-ghost btn-sm" title="Dismiss">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Occasion readiness */}
      <section className="card p-6">
        <div className="flex items-center gap-2 mb-1">
          <CalendarCheck className="w-5 h-5 text-accent-500" />
          <h2 className="font-serif text-xl font-semibold text-charcoal-700">Occasion readiness</h2>
        </div>
        <p className="text-sm text-taupe-400 mb-4">How many strong outfits you can build for each occasion right now.</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {(data.occasions as any[]).map((o) => (
            <div key={o.occasion} className={`rounded-xl2 border p-3 text-center ${STATUS_STYLE[o.status]}`}>
              <div className="text-xs font-semibold uppercase tracking-wider">{o.occasion}</div>
              <div className="font-serif text-2xl font-semibold my-1">{o.goodOutfits}</div>
              <div className="text-[11px]">{o.status}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. What you have */}
      <section className="card p-6">
        <div className="flex items-center gap-2 mb-1">
          <Shirt className="w-5 h-5 text-accent-500" />
          <h2 className="font-serif text-xl font-semibold text-charcoal-700">What you have</h2>
        </div>
        <p className="text-sm text-taupe-400 mb-5">Your pieces per category against a healthy minimum.</p>
        <div className="space-y-3 mb-6">
          {(data.inventory as any[]).map((c) => (
            <div key={c.category}>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-charcoal-700">{c.category}</span>
                <span className="flex items-center gap-2">
                  <span className="text-taupe-400 text-xs">{c.have} / {c.target}</span>
                  <span className={`chip !text-[10px] border ${STATUS_STYLE[c.status]}`}>{c.status}</span>
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-ivory-200 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, (c.have / c.target) * 100)}%`, background: BAR_COLOR[c.status] }} />
              </div>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-charcoal-700 mb-2">Colour palette ({Math.round(data.neutralRatio * 100)}% neutral)</h4>
            <div className="space-y-1.5">
              {(data.palette as any[]).map((p) => (
                <div key={p.color} className="flex items-center gap-2 text-xs">
                  <span className="w-16 text-taupe-500">{p.color}</span>
                  <div className="flex-1 h-2 rounded-full bg-ivory-200 overflow-hidden">
                    <div className="h-full rounded-full bg-taupe-300" style={{ width: `${(p.count / maxPalette) * 100}%` }} />
                  </div>
                  <span className="text-taupe-400 w-4 text-right">{p.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-charcoal-700 mb-2">Formality mix</h4>
            <div className="flex gap-2 mb-4">
              {Object.entries(data.formality_distribution as Record<string, number>).map(([k, v]) => (
                <div key={k} className="flex-1 rounded-xl2 bg-ivory-100 border border-taupe-100 p-2.5 text-center">
                  <div className="font-serif text-xl font-semibold text-charcoal-700">{v}</div>
                  <div className="text-[11px] text-taupe-400">{k}</div>
                </div>
              ))}
            </div>
            {data.workhorses.length > 0 && (
              <>
                <h4 className="text-sm font-semibold text-charcoal-700 mb-2">Your workhorse pieces</h4>
                <div className="flex gap-3">
                  {(data.workhorses as any[]).map((w) => (
                    <div key={w.id} className="text-center">
                      <Thumb id={w.id} size={52} />
                      <div className="text-[10px] text-taupe-400 mt-1">{w.goodOutfits} outfits</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {data.insights.length > 0 && (
          <ul className="mt-6 space-y-2">
            {(data.insights as string[]).map((t, i) => (
              <li key={i} className="p-3 rounded-xl2 bg-accent-50 border border-accent-200/40 text-xs text-charcoal-600 flex gap-2">
                <Sparkles className="w-4 h-4 text-accent-500 shrink-0" /> {t}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 5. Essentials checklist */}
      <section className="card p-6">
        <div className="flex items-center gap-2 mb-1">
          <ListChecks className="w-5 h-5 text-accent-500" />
          <h2 className="font-serif text-xl font-semibold text-charcoal-700">Essentials checklist</h2>
        </div>
        <p className="text-sm text-taupe-400 mb-4">{have.length} owned, {missing.length} missing.</p>
        <div className="grid md:grid-cols-2 gap-2">
          {(data.essentials as any[]).map((e) => (
            <div key={e.id} className="flex items-center gap-3 p-2.5 rounded-xl2 border border-taupe-100 bg-ivory-50">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${e.have ? 'bg-sage-100 text-sage-600' : 'bg-red-50 text-red-500'}`}>
                {e.have ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-charcoal-700 truncate">{e.label}</div>
                <div className="text-[10px] uppercase tracking-wider text-taupe-400">{e.importance}</div>
              </div>
              <div className="flex gap-1">{e.ownedItemIds.map((id: string) => <Thumb key={id} id={id} size={28} />)}</div>
            </div>
          ))}
        </div>
      </section>

      <p className="text-[11px] text-taupe-400 text-center">
        Scored with the {data.model_source} compatibility model. An outfit counts as "strong" at {data.score_threshold}/100 or above. Suggested items are hypothetical and never counted as owned.
      </p>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl2 bg-ivory-100 border border-taupe-100 p-3 text-center">
      <div className="font-serif text-2xl font-semibold text-charcoal-700">{value}</div>
      <div className="text-[11px] text-taupe-400">{label}</div>
      {sub && <div className="text-[10px] text-taupe-300">{sub}</div>}
    </div>
  );
}