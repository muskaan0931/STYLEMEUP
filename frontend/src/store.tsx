import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { ClothingItem, Outfit } from '@/types';

import { api, API_BASE } from '@/api/client';

const NEUTRAL_COLORS = ['White', 'Ivory', 'Beige', 'Cream', 'Camel', 'Black', 'Charcoal', 'Gray', 'Tan'];

export function legacyComputeOutfitScore(items: ClothingItem[], occasion: string): number {
  if (items.length === 0) return 0;
  const styles = new Set(items.map((i) => i.style));
  const formalities = items.map((i) => i.formality);
  const formalitySpread = new Set(formalities).size;
  const allColors = items.flatMap((i) => i.colors);
  const neutralRatio = allColors.filter((c) => NEUTRAL_COLORS.includes(c)).length / Math.max(allColors.length, 1);
  let score = 70;
  score += (1 - (styles.size - 1) * 0.15) * 12;
  score += (1 - (formalitySpread - 1) * 0.2) * 10;
  score += neutralRatio * 8;
  const hasFormal = formalities.some((f) => f === 'Formal' || f === 'Black Tie');
  if (occasion === 'Formal' && hasFormal) score += 4;
  if (occasion === 'Casual' && formalities.every((f) => f === 'Casual' || f === 'Relaxed')) score += 3;
  return Math.min(99, Math.max(40, Math.round(score)));
}

export function legacyComputeOutfitFactors(items: ClothingItem[], occasion: string, _style: string) {
  if (items.length === 0) {
    return [
      { label: 'Color Harmony', score: 0, note: 'Add garments to evaluate.' },
      { label: 'Style Consistency', score: 0, note: 'Add garments to evaluate.' },
      { label: 'Formality Alignment', score: 0, note: 'Add garments to evaluate.' },
      { label: 'Occasion Suitability', score: 0, note: 'Add garments to evaluate.' },
    ];
  }
  const styles = new Set(items.map((i) => i.style));
  const formalities = new Set(items.map((i) => i.formality));
  const allColors = items.flatMap((i) => i.colors);
  const neutralRatio = allColors.filter((c) => NEUTRAL_COLORS.includes(c)).length / Math.max(allColors.length, 1);
  return [
    {
      label: 'Color Harmony',
      score: Math.round(70 + neutralRatio * 28),
      note: neutralRatio > 0.7 ? 'A predominantly neutral palette reads cohesive.' : 'Mixed tones add visual interest.',
    },
    {
      label: 'Style Consistency',
      score: Math.round(95 - (styles.size - 1) * 15),
      note: styles.size === 1 ? 'All garments share one style.' : `${styles.size} styles blended in this look.`,
    },
    {
      label: 'Formality Alignment',
      score: Math.round(92 - (formalities.size - 1) * 14),
      note: formalities.size === 1 ? 'Consistent formality throughout.' : 'A range of formality levels.',
    },
    {
      label: 'Occasion Suitability',
      score: Math.round(78 + (occasion === 'Casual' ? 8 : occasion === 'Work' ? 6 : 4)),
      note: `Tuned for ${occasion.toLowerCase()} occasions.`,
    },
  ];
}

export function legacyBuildWhyItWorks(items: ClothingItem[], occasion: string, score: number): string {
  if (items.length === 0) return 'Add garments to your outfit canvas to see why they work together.';
  const palette = [...new Set(items.flatMap((i) => i.colors))].slice(0, 3).join(', ');
  const styleSet = [...new Set(items.map((i) => i.style))];
  const leadStyle = styleSet[0] || 'Casual';
  const tone = score >= 85 ? 'highly cohesive' : score >= 70 ? 'well-balanced' : 'eclectic';
  return `A ${tone} ${occasion.toLowerCase()} look — the ${palette.toLowerCase()} palette and ${leadStyle.toLowerCase()} styling come together cleanly across ${items.length} garments.`;
}

export function estimateCombinations(items: ClothingItem[]): number {
  const tops = items.filter((i) => i.category === 'Tops');
  const bottoms = items.filter((i) => i.category === 'Bottoms');
  const footwear = items.filter((i) => i.category === 'Footwear');
  const outer = items.filter((i) => i.category === 'Outerwear');
  let combos = 0;
  for (const t of tops)
    for (const b of bottoms)
      for (const f of footwear)
        combos += 1 + (outer.length > 0 ? Math.ceil(outer.length / 3) : 0);
  return combos || items.length * 2;
}

export type PageKey =
  | 'dashboard'
  | 'wardrobe'
  | 'add'
  | 'studio'
  | 'tryon'
  | 'gaps'
  | 'saved'
  | 'insights'
  | 'settings';

export interface Toast {
  id: number;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface AppState {
  page: PageKey;
  navigate: (p: PageKey) => void;
  items: ClothingItem[];
  addItem: (i: ClothingItem) => Promise<void>;
  updateItem: (id: string, patch: Partial<ClothingItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  outfits: Outfit[];
  toggleSaveOutfit: (id: string) => Promise<void>;
  toggleOutfitFavorite: (id: string) => Promise<void>;
  addOutfit: (o: Outfit) => Promise<void>;
  getItemById: (id: string) => ClothingItem | undefined;
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  activeOutfitId: string | null;
  setActiveOutfitId: (id: string | null) => void;
  toasts: Toast[];
  pushToast: (message: string, type?: Toast['type']) => void;
  dismissToast: (id: number) => void;
  isBackendConnected: boolean;
  refreshData: () => Promise<void>;
  backendError: string | null;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<PageKey>('dashboard');
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [activeOutfitId, setActiveOutfitId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [backendError, setBackendError] = useState<string | null>(null);

  // Sync with backend on startup
  const refreshData = useCallback(async () => {
    try {
      const [backendItems, saved] = await Promise.all([
        api.getWardrobe(),
        api.getSavedOutfits(),
      ]);

      if (Array.isArray(backendItems)) {
        // Normalize image paths if hosted on backend
        const formattedItems: ClothingItem[] = backendItems.map((it: any) => ({
          ...it,
          image: it.image?.startsWith('/uploads') || it.image?.startsWith('/sample_images') ? `${API_BASE}${it.image}` : it.image,
        }));
        setItems(formattedItems);
      }

      if (Array.isArray(saved)) {
        setOutfits(saved);
      }

      setIsBackendConnected(true);
      setBackendError(null);
    } catch (err: any) {
      setIsBackendConnected(false);
      setBackendError(err?.message || 'Backend unavailable. Start the FastAPI server to load your wardrobe.');
      setItems([]);
      setOutfits([]);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const navigate = useCallback((p: PageKey) => {
    if (p !== page) window.history.pushState({ stylemeupPage: p }, '', `#${p}`);
    setPage(p);
    setSelectedItemId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  useEffect(() => {
    const allowed: PageKey[] = ['dashboard','wardrobe','add','studio','gaps','saved','insights','settings'];
    const current = window.location.hash.replace('#','') as PageKey;
    if (allowed.includes(current)) setPage(current);
    else window.history.replaceState({ stylemeupPage:'dashboard' }, '', '#dashboard');
    const onPopState = () => {
      const next = window.location.hash.replace('#','') as PageKey;
      setPage(allowed.includes(next) ? next : 'dashboard');
      setSelectedItemId(null);
      window.scrollTo({ top:0, behavior:'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushToast = useCallback((message: string, type: Toast['type'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const addItem = useCallback(async (i: ClothingItem) => {
    try {
      const created = await api.createItem(i);
      const formattedItem = {
        ...created,
        image: created.image?.startsWith('/uploads') || created.image?.startsWith('/sample_images') ? `${API_BASE}${created.image}` : created.image,
      };
      setItems((prev) => [formattedItem, ...prev]);
    } catch (err: any) {
      pushToast(err?.message || 'Could not add item because the backend is unavailable.', 'error');
    }
  }, []);

  const updateItem = useCallback(async (id: string, patch: Partial<ClothingItem>) => {
    try {
      await api.updateItem(id, patch);
    } catch (err: any) { pushToast(err?.message || 'Update failed.', 'error'); return; }
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const deleteItem = useCallback(async (id: string) => {
    try {
      await api.deleteItem(id);
    } catch (err: any) { pushToast(err?.message || 'Delete failed.', 'error'); return; }
    setItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  const toggleFavorite = useCallback(async (id: string) => {
    try {
      await api.toggleFavorite(id);
    } catch (err: any) { pushToast(err?.message || 'Favorite update failed.', 'error'); return; }
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, favorite: !it.favorite } : it))
    );
  }, []);

  const addOutfit = useCallback(async (o: Outfit) => {
    try {
      await api.saveOutfit(o);
    } catch (err: any) { pushToast(err?.message || 'Could not save outfit.', 'error'); return; }
    setOutfits((prev) => [o, ...prev]);
  }, []);

  const toggleSaveOutfit = useCallback(async (id: string) => {
    const outfit = outfits.find((o) => o.id === id);
    if (outfit) {
      if (outfit.saved) {
        try {
          await api.deleteSavedOutfit(id);
        } catch (err: any) { pushToast(err?.message || 'Could not update saved outfit.', 'error'); return; }
      } else {
        try {
          await api.saveOutfit({ ...outfit, saved: true });
        } catch (err: any) { pushToast(err?.message || 'Could not update saved outfit.', 'error'); return; }
      }
    }
    setOutfits((prev) =>
      prev.map((o) => (o.id === id ? { ...o, saved: !o.saved } : o))
    );
  }, [outfits]);

  const toggleOutfitFavorite = useCallback(async (id: string) => {
    try {
      await api.toggleOutfitFavorite(id);
    } catch (err: any) { pushToast(err?.message || 'Favorite update failed.', 'error'); return; }
    setOutfits((prev) =>
      prev.map((o) => (o.id === id ? { ...o, favorite: !o.favorite } : o))
    );
  }, []);

  const getItemById = useCallback((id: string) => items.find((i) => i.id === id), [items]);

  return (
    <Ctx.Provider
      value={{
        page,
        navigate,
        items,
        addItem,
        updateItem,
        deleteItem,
        toggleFavorite,
        outfits,
        toggleSaveOutfit,
        toggleOutfitFavorite,
        addOutfit,
        getItemById,
        selectedItemId,
        setSelectedItemId,
        activeOutfitId,
        setActiveOutfitId,
        toasts,
        pushToast,
        dismissToast,
        isBackendConnected,
        backendError,
        refreshData,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
