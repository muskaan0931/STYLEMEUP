import { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/store';
import { Occasion, Style, Season, ALL_OCCASIONS, ALL_STYLES, ClothingItem, Outfit } from '@/types';
import { OutfitCollage } from '@/components/OutfitCollage';
import { ScoreRing, ScoreMeter, SectionHeading, ScoreBadge } from '@/components/ui';
import { api } from '@/api/client';
import {
  Sparkles,
  RefreshCw,
  Layers,
  Save,
  X,
  Check,
  Wand2,
  ThumbsUp,
  ThumbsDown,
  Cpu,
  AlertTriangle,
  CloudSun,
  MapPin,
  Thermometer,
  Wind,
  Droplets,
} from 'lucide-react';

interface OutfitSlots {
  top?: string;
  bottom?: string;
  footwear?: string;
  outerwear?: string;
}

const SEASONS: Season[] = ['All Season', 'Spring', 'Summer', 'Autumn', 'Winter'];

export default function OutfitStudio() {
  const { items, outfits, addOutfit, toggleSaveOutfit, pushToast, setActiveOutfitId, getItemById } = useApp();

  const [occasion, setOccasion] = useState<Occasion>('Casual');
  const [style, setStyle] = useState<Style | 'Any'>('Any');
  const [season, setSeason] = useState<Season | 'Any'>('Any');
  const [weather, setWeather] = useState<string>('Mild');
  const [modelType, setModelType] = useState<'transformer' | 'xgboost' | 'rf' | 'lr'>('transformer');
  const [slots, setSlots] = useState<OutfitSlots>({});
  const [generating, setGenerating] = useState(false);
  const [replaceSlot, setReplaceSlot] = useState<keyof OutfitSlots | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);
  const [savedOutfitId, setSavedOutfitId] = useState<string | null>(null);

  // Weather state & live Open-Meteo context
  const [selectedCity, setSelectedCity] = useState('New York');
  const [cityQuery, setCityQuery] = useState('');
  const [weatherData, setWeatherData] = useState<{
    city: string;
    temperature: number;
    feels_like: number;
    condition: string;
    description: string;
    humidity: number;
    precipitation: number;
    wind_speed: number;
    category: string;
  } | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(false);

  const loadWeather = async (city?: string, lat?: number, lon?: number) => {
    setLoadingWeather(true);
    try {
      const data = await api.getWeather(city, lat, lon);
      setWeatherData(data);
      if (data.city) setSelectedCity(data.city);
      if (['Hot', 'Cold', 'Rainy', 'Mild', 'Warm'].includes(data.category)) {
        setWeather(data.category);
      }
    } catch {
      pushToast('Unable to fetch live weather; defaulting to current settings.', 'info');
    } finally {
      setLoadingWeather(false);
    }
  };

  useEffect(() => {
    loadWeather('New York');
  }, []);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      pushToast('Geolocation is not supported by your browser.', 'info');
      return;
    }
    pushToast('Detecting current coordinates...', 'info');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        loadWeather(undefined, pos.coords.latitude, pos.coords.longitude);
        pushToast('Live local weather synchronized!', 'success');
      },
      () => {
        pushToast('Location access denied. Using manual city selection.', 'info');
      }
    );
  };

  // ML-driven score and explanation states
  const [mlScore, setMlScore] = useState<number | null>(null);
  const [mlFactors, setMlFactors] = useState<any[] | null>(null);
  const [mlWhyItWorks, setMlWhyItWorks] = useState<string | null>(null);
  const [mlReasons, setMlReasons] = useState<string[]>([]);
  const [mismatchItem, setMismatchItem] = useState<string | null>(null);
  const [modelUsedName, setModelUsedName] = useState<string>('OutfitTransformer');

  const tops = items.filter((i) => i.category === 'Tops');
  const bottoms = items.filter((i) => i.category === 'Bottoms');
  const footwear = items.filter((i) => i.category === 'Footwear');
  const outerwear = items.filter((i) => i.category === 'Outerwear');

  const slotItems: ClothingItem[] = useMemo(
    () => [slots.outerwear, slots.top, slots.bottom, slots.footwear]
      .filter((id): id is string => Boolean(id))
      .map((id) => getItemById(id))
      .filter((x): x is ClothingItem => Boolean(x)),
    [slots, getItemById]
  );

  const score = mlScore ?? 0;
  const factors = mlFactors ?? [];
  const whyItWorks = mlWhyItWorks ?? 'Score the selected owned items with the backend compatibility model.';

  // Dynamically re-evaluate ML compatibility whenever slot garments or context change
  useEffect(() => {
    if (slotItems.length === 0) return;

    let isMounted = true;
    const fetchScore = async () => {
      try {
        const res = await api.scoreOutfit({
          item_ids: slotItems.map((i) => i.id),
          occasion,
          style: style === 'Any' ? 'Smart Casual' : style,
          weather: weather === 'Any' ? 'Mild' : weather,
          model_type: modelType,
        });

        if (isMounted) {
          setMlScore(Math.round(res.score));
          setMlFactors(res.factors);
          setMlWhyItWorks(res.whyItWorks);
          setMlReasons(res.reasons || []);
          setModelUsedName(res.model_used || 'OutfitTransformer');
          setMismatchItem(res.mismatch_item || null);
        }
      } catch {
        if (isMounted) {
          setMlScore(null);
          setMlFactors(null);
          setMlWhyItWorks(null);
        }
      }
    };

    fetchScore();
    return () => {
      isMounted = false;
    };
  }, [slots, occasion, style, modelType, slotItems]);

  const generate = async () => {
    setGenerating(true);
    setSavedOutfitId(null);

    try {
      // Call real ML Recommendation Engine on backend
      const recs = await api.generateOutfits({
        occasion,
        style: style === 'Any' ? undefined : style,
        season: season === 'Any' ? undefined : season,
        model_type: modelType,
        max_outfits: 5,
      });

      if (Array.isArray(recs) && recs.length > 0) {
        const topRec = recs[0];
        const newSlots: OutfitSlots = {};

        topRec.items.forEach((id: string) => {
          const item = getItemById(id);
          if (item) {
            if (item.category === 'Tops') newSlots.top = item.id;
            else if (item.category === 'Bottoms') newSlots.bottom = item.id;
            else if (item.category === 'Footwear') newSlots.footwear = item.id;
            else if (item.category === 'Outerwear') newSlots.outerwear = item.id;
            else if (item.category === 'Dresses') newSlots.top = item.id;
          }
        });

        setSlots(newSlots);
        setMlScore(Math.round(topRec.score));
        setMlFactors(topRec.factors);
        setMlWhyItWorks(topRec.whyItWorks);
        setMlReasons(topRec.reasons || []);
        pushToast('ML outfit generated from your wardrobe', 'success');
        setGenerating(false);
        return;
      }
    } catch {
      // Fallback local combinatorial pick
    }

    setGenerating(false);
    pushToast('Backend could not generate an outfit. No local fallback was used.', 'error');
  };

  const handleFeedback = async (isLiked: boolean) => {
    if (slotItems.length === 0) return;
    try {
      await api.recordFeedback(slotItems.map((i) => i.id), isLiked, savedOutfitId ?? undefined);
      pushToast(isLiked ? 'Preference saved: liked tones boosted' : 'Preference saved: disliked tones adjusted', 'success');
    } catch {
      pushToast('Feedback could not be saved because the backend is unavailable.', 'error');
    }
  };

  const replaceItem = (slot: keyof OutfitSlots, id: string) => {
    setSlots((s) => ({ ...s, [slot]: id }));
    setReplaceSlot(null);
    setSavedOutfitId(null);
    pushToast('Garment swapped', 'success');
  };

  const removeSlot = (slot: keyof OutfitSlots) => {
    setSlots((s) => ({ ...s, [slot]: undefined }));
    setSavedOutfitId(null);
  };

  const saveOutfit = async () => {
    if (slotItems.length === 0) return;
    if (savedOutfitId) {
      await toggleSaveOutfit(savedOutfitId);
      setSavedOutfitId(null);
      setSavedFlash(false);
      pushToast('Outfit unsaved', 'info');
      return;
    }
    const newOutfit: Outfit = {
      id: `o${Date.now()}`,
      name: `${occasion} ${style === 'Any' ? 'Mix' : style} Look`,
      occasion,
      style: style === 'Any' ? slotItems[0]?.style ?? 'Casual' : style,
      season: season === 'Any' ? 'All Season' : season,
      items: slotItems.map((i) => i.id),
      score,
      factors,
      whyItWorks,
      saved: true,
      favorite: false,
    };
    await addOutfit(newOutfit);
    setSavedOutfitId(newOutfit.id);
    setSavedFlash(true);
    pushToast('Outfit saved to your collection', 'success');
    setTimeout(() => setSavedFlash(false), 1800);
  };

  const collageItems = slotItems.map((it) => ({
    id: it.id,
    name: it.name,
    image: it.image,
    category: it.category,
    colors: it.colors,
  }));
  const isSaved = Boolean(savedOutfitId);

  return (
    <div className="space-y-6 animate-fadeIn">
      <SectionHeading
        title="Outfit Studio"
        subtitle="Assemble and evaluate outfit combinations using real Machine Learning compatibility models."
        action={
          <button onClick={generate} disabled={generating} className="btn-accent">
            <Wand2 className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            Generate Outfit
          </button>
        }
      />

      <div className="card p-4 sm:p-5">
        {/* Live Open-Meteo Weather Widget */}
        <div className="mb-4 pb-4 border-b border-taupe-100/80 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-ivory-100 via-sage-50 to-ivory-100 p-3 rounded-xl">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="w-9 h-9 rounded-xl bg-accent-500/10 text-accent-600 flex items-center justify-center">
              <CloudSun className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-700 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-accent-500" />
                  {weatherData ? weatherData.city : selectedCity}
                </span>
                {weatherData && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-accent-100 text-accent-700">
                    {weatherData.temperature}°C ({weatherData.condition})
                  </span>
                )}
              </div>
              <div className="text-[11px] text-taupe-400 flex items-center gap-2 mt-0.5">
                {weatherData ? (
                  <>
                    <span>Feels like {weatherData.feels_like}°C</span>
                    <span>·</span>
                    <span>Humidity {weatherData.humidity}%</span>
                    <span>·</span>
                    <span>Precip. {weatherData.precipitation}mm</span>
                    <span>·</span>
                    <span className="font-medium text-accent-600">Active Filter: {weather}</span>
                  </>
                ) : (
                  <span>Loading live Open-Meteo forecast...</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1">
              {['New York', 'London', 'Paris', 'Tokyo', 'Mumbai'].map((c) => (
                <button
                  key={c}
                  onClick={() => loadWeather(c)}
                  className={`text-[11px] px-2 py-1 rounded-md transition-all ${
                    selectedCity.startsWith(c) ? 'bg-charcoal-700 text-white font-medium' : 'bg-white text-taupe-500 hover:text-charcoal-700 border border-taupe-100'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (cityQuery.trim()) {
                  loadWeather(cityQuery.trim());
                  setCityQuery('');
                }
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                placeholder="City name..."
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                className="text-xs px-2.5 py-1 rounded-md border border-taupe-200 bg-white focus:outline-none focus:ring-1 focus:ring-accent-400 w-24 sm:w-28"
              />
              <button
                type="submit"
                className="text-xs px-2 py-1 rounded-md bg-white border border-taupe-200 text-charcoal-600 hover:bg-ivory-200 transition-colors"
              >
                Go
              </button>
            </form>

            <button
              onClick={detectLocation}
              className="text-xs px-2.5 py-1 rounded-md bg-white border border-taupe-200 text-taupe-600 hover:text-accent-600 flex items-center gap-1"
              title="Detect my current location"
            >
              <MapPin className="w-3.5 h-3.5" /> GPS
            </button>

            <button
              onClick={() => loadWeather(selectedCity)}
              disabled={loadingWeather}
              className="text-xs p-1.5 rounded-md bg-white border border-taupe-200 text-taupe-600 hover:text-accent-600"
              title="Refresh live weather"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingWeather ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <FilterGroup label="Occasion">
              {ALL_OCCASIONS.map((o) => (
                <Pick key={o} active={occasion === o} onClick={() => { setOccasion(o); setSavedOutfitId(null); }}>{o}</Pick>
              ))}
            </FilterGroup>
            <FilterGroup label="Style">
              <Pick active={style === 'Any'} onClick={() => setStyle('Any')}>Any</Pick>
              {ALL_STYLES.filter((s) => s !== 'Casual').slice(0, 5).map((s) => (
                <Pick key={s} active={style === s} onClick={() => setStyle(s)}>{s}</Pick>
              ))}
            </FilterGroup>
            <FilterGroup label="Season">
              <Pick active={season === 'Any'} onClick={() => setSeason('Any')}>Any</Pick>
              {SEASONS.map((s) => (
                <Pick key={s} active={season === s} onClick={() => setSeason(s)}>{s}</Pick>
              ))}
            </FilterGroup>
            <FilterGroup label="Weather">
              {['Any', 'Cold', 'Mild', 'Warm', 'Hot', 'Rainy'].map((w) => (
                <Pick key={w} active={weather === w} onClick={() => setWeather(w)}>{w}</Pick>
              ))}
            </FilterGroup>
          </div>

          <div className="flex items-center gap-2 pl-2 border-l border-taupe-100/80 flex-wrap">
            <span className="text-xs font-semibold text-taupe-400 uppercase tracking-wider flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-accent-500" /> Model:
            </span>
            <button
              onClick={() => setModelType('transformer')}
              className={`chip text-[11px] ${modelType === 'transformer' ? 'chip-active' : 'chip-default'}`}
              title="Multimodal Outfit Transformer (PyTorch Attention on Polyvore Disjoint)"
            >
              Outfit Transformer
            </button>
            <button
              onClick={() => setModelType('xgboost')}
              className={`chip text-[11px] ${modelType === 'xgboost' ? 'chip-active' : 'chip-default'}`}
              title="XGBoost Classifier (Gradient Boosted Trees on Polyvore Disjoint)"
            >
              XGBoost
            </button>
            <button
              onClick={() => setModelType('rf')}
              className={`chip text-[11px] ${modelType === 'rf' ? 'chip-active' : 'chip-default'}`}
              title="Random Forest Classifier (200 Trees, Polyvore Features)"
            >
              Random Forest
            </button>
            <button
              onClick={() => setModelType('lr')}
              className={`chip text-[11px] ${modelType === 'lr' ? 'chip-active' : 'chip-default'}`}
              title="Logistic Regression Classifier (Linear Baseline)"
            >
              Logistic Reg.
            </button>
          </div>
        </div>
        <div className="mt-2 text-[11px] text-taupe-400 bg-ivory-100/80 px-3 py-1.5 rounded-lg border border-taupe-100/60 flex items-center gap-2">
          <span className="font-semibold text-charcoal-600">
            {modelType === 'transformer' && 'Multimodal Transformer:'}
            {modelType === 'xgboost' && 'XGBoost (Gradient Boosted):'}
            {modelType === 'rf' && 'Random Forest Ensemble:'}
            {modelType === 'lr' && 'Logistic Regression Baseline:'}
          </span>
          <span>
            {modelType === 'transformer' && 'Multi-head self-attention fusing visual ResNet embeddings and metadata tokens with pairwise mismatch detection.'}
            {modelType === 'xgboost' && 'Sequential gradient-boosted decision trees optimizing binary logloss over non-linear garment compatibility features.'}
            {modelType === 'rf' && 'Ensemble of 200 decorrelated decision trees evaluated on the official Polyvore DISJOINT split.'}
            {modelType === 'lr' && 'L2-regularized linear baseline modeling individual feature contributions on Polyvore DISJOINT.'}
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5">
        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif text-xl font-semibold text-charcoal-700">Outfit Canvas</h3>
              <p className="text-xs text-taupe-400">Scored via {modelUsedName}</p>
            </div>
            {generating ? (
              <span className="chip bg-accent-100 text-accent-600 border border-accent-200/50">
                <RefreshCw className="w-3 h-3 animate-spin" /> Generating…
              </span>
            ) : (
              <ScoreBadge score={score} />
            )}
          </div>

          {generating ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="aspect-[4/5] rounded-xl2 bg-ivory-200 animate-pulseSoft" style={{ animationDelay: `${i * 120}ms` }} />
              ))}
            </div>
          ) : collageItems.length > 0 ? (
            <OutfitCollage
              items={collageItems}
              interactive
              onRemove={(id) => {
                const slot = (Object.keys(slots) as (keyof OutfitSlots)[]).find((k) => slots[k] === id);
                if (slot) removeSlot(slot);
              }}
              onReplace={(id) => {
                const slot = (Object.keys(slots) as (keyof OutfitSlots)[]).find((k) => slots[k] === id);
                if (slot) setReplaceSlot(slot);
              }}
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-14 h-14 rounded-full bg-ivory-200 flex items-center justify-center mb-3">
                <Sparkles className="w-6 h-6 text-taupe-300" />
              </div>
              <p className="text-sm text-taupe-400 mb-4">Your canvas is empty. Generate an outfit to begin.</p>
              <button onClick={generate} className="btn-accent">
                <Wand2 className="w-4 h-4" /> Generate Outfit
              </button>
            </div>
          )}

          {mlReasons.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-taupe-100/60">
              {mlReasons.map((r) => (
                <span
                  key={r}
                  className={`text-[11px] px-2.5 py-1 rounded-full border ${
                    r.startsWith('Notice:')
                      ? 'bg-accent-50 text-accent-700 border-accent-200/50'
                      : 'bg-sage-50 text-sage-700 border-sage-200/60'
                  }`}
                >
                  {r}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-taupe-100/70">
            <div className="flex flex-wrap gap-2">
              <button onClick={saveOutfit} disabled={collageItems.length === 0} className={isSaved ? 'btn-secondary' : 'btn-primary'}>
                {savedFlash ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {isSaved ? 'Saved' : 'Save Outfit'}
              </button>
              <button onClick={generate} className="btn-secondary">
                <RefreshCw className="w-4 h-4" /> Regenerate
              </button>
              <button
                onClick={() => {
                  if (collageItems.length > 0 && savedOutfitId) setActiveOutfitId(savedOutfitId);
                  else if (outfits.length > 0) setActiveOutfitId(outfits[0].id);
                }}
                disabled={collageItems.length === 0}
                className="btn-ghost"
              >
                <Layers className="w-4 h-4" /> View Similar
              </button>
            </div>

            {collageItems.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-taupe-400">
                <span>Personalize:</span>
                <button
                  onClick={() => handleFeedback(true)}
                  className="p-1.5 rounded-lg hover:bg-sage-100 text-taupe-500 hover:text-sage-700 transition-colors"
                  title="Like this outfit color combination"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleFeedback(false)}
                  className="p-1.5 rounded-lg hover:bg-error-500/10 text-taupe-500 hover:text-error-600 transition-colors"
                  title="Dislike this combination"
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5 flex items-center gap-5">
            <ScoreRing score={score} size={104} />
            <div className="flex-1">
              <div className="text-sm font-semibold text-charcoal-700 mb-1">
                Compatibility: {score}%
              </div>
              <p className="text-xs text-taupe-400 leading-relaxed">
                Evaluated using {modelUsedName} trained on Polyvore feature schema (Neutral balance, Formality variance, Style coherence).
              </p>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-charcoal-700 mb-1">Why this outfit works</h3>
            <p className="text-sm text-charcoal-600 leading-relaxed mb-4">{whyItWorks}</p>
            {mismatchItem && (
              <div className="mb-4 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Pairwise Attention: potential style tension detected with <strong>{mismatchItem}</strong>.</span>
              </div>
            )}
            <div className="space-y-3.5">
              {factors.map((f) => (
                <ScoreMeter key={f.label} score={f.score} label={f.label} note={f.note} />
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-charcoal-700 mb-3">Garments in this outfit</h3>
            <div className="space-y-2">
              {slotItems.length === 0 && <p className="text-xs text-taupe-400">No garments selected.</p>}
              {slotItems.map((it) => (
                <div key={it.id} className="flex items-center gap-3 p-2 rounded-xl2 hover:bg-ivory-200/50 transition-colors">
                  <img src={it.image} alt="" className="w-11 object-cover rounded-lg shrink-0" style={{ height: '3.25rem' }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-charcoal-700 truncate">{it.name}</div>
                    <div className="text-xs text-taupe-400">{it.category} · {it.colors.join(', ')}</div>
                  </div>
                  <button
                    onClick={() => {
                      const slot = (Object.keys(slots) as (keyof OutfitSlots)[]).find((k) => slots[k] === it.id);
                      if (slot) setReplaceSlot(slot);
                    }}
                    className="btn-ghost btn-sm !text-xs !py-1"
                  >
                    Swap
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {replaceSlot && (
        <div className="fixed inset-0 z-50 bg-charcoal-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-lg w-full p-6 animate-scaleIn max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-taupe-100">
              <h3 className="font-serif text-lg font-semibold text-charcoal-700">
                Select {replaceSlot === 'top' ? 'a Top' : replaceSlot === 'bottom' ? 'a Bottom' : replaceSlot === 'footwear' ? 'Footwear' : 'Outerwear'}
              </h3>
              <button onClick={() => setReplaceSlot(null)} className="w-7 h-7 rounded-full bg-ivory-200 flex items-center justify-center">
                <X className="w-4 h-4 text-taupe-500" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 overflow-y-auto py-4">
              {(replaceSlot === 'top' ? tops : replaceSlot === 'bottom' ? bottoms : replaceSlot === 'footwear' ? footwear : outerwear).map((it) => (
                <div
                  key={it.id}
                  onClick={() => replaceItem(replaceSlot, it.id)}
                  className="cursor-pointer group card p-2 hover:border-accent-400 transition-all text-center"
                >
                  <img src={it.image} alt={it.name} className="w-full aspect-[4/5] object-cover rounded-lg mb-2" />
                  <div className="text-xs font-medium text-charcoal-700 truncate">{it.name}</div>
                  <div className="text-[10px] text-taupe-400">{it.colors.join(', ')}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold text-taupe-400 uppercase tracking-wider">{label}:</span>
      <div className="flex flex-wrap gap-1">{children}</div>
    </div>
  );
}

function Pick({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`chip transition-all ${active ? 'chip-active' : 'chip-default'}`}>
      {children}
    </button>
  );
}
