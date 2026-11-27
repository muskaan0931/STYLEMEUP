const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const SESSION_KEY = 'stylemeup.session_id';
const SESSION_ID = (() => { const existing = localStorage.getItem(SESSION_KEY); if (existing) return existing; const id = crypto.randomUUID(); localStorage.setItem(SESSION_KEY, id); return id; })();

export async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const headers = new Headers(options.headers || {});
  
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  headers.set('X-Session-ID', SESSION_ID);
  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API Error ${response.status}: ${errorText || response.statusText}`);
  }

  return response.json();
}

export const api = {
  // Health
  getHealth: () => fetchApi<{ status: string; wardrobe_items_count: number }>('/api/health'),

  // Wardrobe
  getWardrobe: (params?: { category?: string; search?: string; favorite_only?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.category && params.category !== 'All') q.set('category', params.category);
    if (params?.search) q.set('search', params.search);
    if (params?.favorite_only) q.set('favorite_only', 'true');
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return fetchApi<any[]>(`/api/wardrobe${queryStr}`);
  },
  getItem: (id: string) => fetchApi<any>(`/api/wardrobe/${id}`),
  createItem: (item: any) => fetchApi<any>('/api/wardrobe', {
    method: 'POST',
    body: JSON.stringify(item),
  }),
  updateItem: (id: string, patch: any) => fetchApi<any>(`/api/wardrobe/${id}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  }),
  deleteItem: (id: string) => fetchApi<{ success: boolean }>(`/api/wardrobe/${id}`, {
    method: 'DELETE',
  }),
  toggleFavorite: (id: string) => fetchApi<any>(`/api/wardrobe/${id}/favorite`, {
    method: 'POST',
  }),

  // Computer Vision
  analyzeImage: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetchApi<any>('/api/cv/analyze', {
      method: 'POST',
      body: formData,
    });
  },

  // Outfits
  generateOutfits: (req: { occasion?: string; style?: string; season?: string; weather?: string; model_type?: string; max_outfits?: number }) =>
    fetchApi<any[]>('/api/outfits/generate', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  scoreOutfit: (req: { item_ids: string[]; occasion?: string; style?: string; weather?: string; model_type?: string }) =>
    fetchApi<{ score: number; factors: any[]; whyItWorks: string; reasons: string[]; model_used: string; mismatch_item?: string | null }>('/api/outfits/score', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  getSavedOutfits: () => fetchApi<any[]>('/api/outfits/saved'),
  saveOutfit: (outfit: any) => fetchApi<any>('/api/outfits/save', {
    method: 'POST',
    body: JSON.stringify(outfit),
  }),
  deleteSavedOutfit: (id: string) => fetchApi<{ success: boolean }>(`/api/outfits/saved/${id}`, {
    method: 'DELETE',
  }),
  toggleOutfitFavorite: (id: string) => fetchApi<any>(`/api/outfits/saved/${id}/favorite`, {
    method: 'POST',
  }),
  recordFeedback: (item_ids: string[], is_liked: boolean, outfit_id?: string) =>
    fetchApi<{ success: boolean }>('/api/outfits/feedback', {
      method: 'POST',
      body: JSON.stringify({ item_ids, is_liked, outfit_id }),
    }),

  // Weather
  getWeather: (city?: string, lat?: number, lon?: number) => {
    const q = new URLSearchParams();
    if (city) q.set('city', city);
    if (lat !== undefined) q.set('lat', String(lat));
    if (lon !== undefined) q.set('lon', String(lon));
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return fetchApi<{
      city: string;
      temperature: number;
      feels_like: number;
      humidity: number;
      precipitation: number;
      wind_speed: number;
      condition: string;
      description: string;
      category: string;
      source: string;
      note?: string;
    }>(`/api/weather/current${queryStr}`);
  },

  // AI Virtual Try-On
  getTryOnHardwareInfo: () => fetchApi<{
    cuda_available: boolean;
    device_name: string;
    vram_gb: number;
    supported_models: string[];
    gpu_recommendation: string;
    mode: string;
  }>('/api/tryon/system-info'),
  createTryOnJob: async (file: File, garment_ids: string[]) => {
    const formData = new FormData();
    formData.append('person_image', file);
    formData.append('garment_ids', JSON.stringify(garment_ids));
    return fetchApi<any>('/api/tryon/jobs', {
      method: 'POST',
      body: formData,
    });
  },
  getTryOnJob: (job_id: string) => fetchApi<any>(`/api/tryon/jobs/${job_id}`),
  deleteTryOnJob: (job_id: string) => fetchApi<{ success: boolean; message: string }>(`/api/tryon/jobs/${job_id}`, {
    method: 'DELETE',
  }),
  getTryOnImageUrl: (filename: string) => `${API_BASE}/api/tryon/image/${filename}?session_id=${SESSION_ID}`,

  // Gap Analysis
  getGapAnalysis: () => fetchApi<any>('/api/gaps/analyze'),
  getGapStatus: () => fetchApi<Record<string,string>>('/api/gaps/status'),
  setGapStatus: (gap_id: string, status: 'dismissed'|'not_relevant') => fetchApi<any>('/api/gaps/status', { method: 'POST', body: JSON.stringify({ gap_id, status }) }),
  simulateItem: (sim_id: string) => fetchApi<any>('/api/gaps/simulate', {
    method: 'POST',
    body: JSON.stringify({ sim_id }),
  }),

  // Profile & Insights
  getProfile: () => fetchApi<any>('/api/profile'),
  updateProfile: (profile: any) => fetchApi<any>('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  }),
  getInsights: () => fetchApi<any>('/api/insights'),
};

export { API_BASE };
