export type Category =
  | 'Tops'
  | 'Bottoms'
  | 'Dresses'
  | 'Outerwear'
  | 'Footwear'
  | 'Accessories';

export type Pattern =
  | 'Solid'
  | 'Striped'
  | 'Plaid'
  | 'Floral'
  | 'Geometric'
  | 'Textured';

export type Style =
  | 'Casual'
  | 'Minimalist'
  | 'Smart Casual'
  | 'Formal'
  | 'Bohemian'
  | 'Streetwear'
  | 'Classic'
  | 'Contemporary';

export type Formality = 'Relaxed' | 'Casual' | 'Smart Casual' | 'Formal' | 'Black Tie';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter' | 'All Season';

export type Occasion =
  | 'Casual'
  | 'College'
  | 'College Presentation'
  | 'Office'
  | 'Job Interview'
  | 'Formal Meeting'
  | 'Casual Outing'
  | 'Dinner'
  | 'Party'
  | 'Formal'
  | 'Travel'
  | 'Wedding / Festive'
  | 'Sports / Outdoor'
  | 'Work'
  | 'Festive';

export interface ClothingItem {
  id: string;
  name: string;
  image: string;
  category: Category;
  colors: string[];
  pattern: Pattern;
  style: Style;
  formality: Formality;
  season: Season;
  dateAdded: string;
  favorite: boolean;
  versatility: number;
  compatibleWith: string[];
  timesUsed: number;
  is_demo?: boolean;
  subcategory?: string;
  hex_code?: string;
  confidence?: number | null;
  is_user_corrected?: boolean;
  material?: string;
  occasions?: Occasion[];
}

export interface ScoreFactor {
  label: string;
  score: number;
  note: string;
}

export interface Outfit {
  id: string;
  name: string;
  occasion: Occasion;
  style: Style;
  season: Season;
  items: string[];
  score: number;
  factors: ScoreFactor[];
  whyItWorks: string;
  saved: boolean;
  favorite: boolean;
}

export interface GapInsight {
  id: string;
  category: Category;
  title: string;
  explanation: string;
  existingItemIds: string[];
  impact: string;
  severity: 'Low' | 'Moderate' | 'Notable';
}

export interface SimItem {
  id: string;
  name: string;
  image: string;
  category: Category;
  colors: string[];
  style: Style;
  formality: Formality;
  reason: string;
  currentCombos: number;
  potentialCombos: number;
  unlocks: { top: string; bottom: string; footwear: string }[];
}

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
  joined: string;
  preferredStyles: Style[];
  favoriteColors: string[];
  occasions: Occasion[];
  climate: string;
  wardrobePrivacy: 'Private' | 'Friends' | 'Public';
  notifications: {
    weeklyDigest: boolean;
    gapAlerts: boolean;
    outfitIdeas: boolean;
  };
}

export const COLOR_SWATCHES: Record<string, string> = {
  White: '#f7f5ef',
  Ivory: '#f0ece0',
  Beige: '#e3dac6',
  Camel: '#c19a6b',
  Black: '#1c1b1a',
  Charcoal: '#3a3a3a',
  Navy: '#2b3a4a',
  Sage: '#a8b69e',
  Olive: '#6b7a5f',
  Burgundy: '#5e2b3a',
  Denim: '#4a6585',
  Brown: '#6b4e35',
  Tan: '#b39b78',
  Cream: '#efe7d6',
  Gray: '#9a958c',
  Rust: '#a85c3a',
  'Dusty Rose': '#c9a09a',
};

export const ALL_CATEGORIES: Category[] = [
  'Tops',
  'Bottoms',
  'Dresses',
  'Outerwear',
  'Footwear',
  'Accessories',
];

export const ALL_OCCASIONS: Occasion[] = [
  'Casual',
  'College',
  'College Presentation',
  'Office',
  'Job Interview',
  'Formal Meeting',
  'Casual Outing',
  'Dinner',
  'Party',
  'Formal',
  'Travel',
  'Wedding / Festive',
  'Sports / Outdoor',
];

export const ALL_STYLES: Style[] = [
  'Casual',
  'Minimalist',
  'Smart Casual',
  'Formal',
  'Bohemian',
  'Streetwear',
  'Classic',
  'Contemporary',
];
