import { PageKey } from '@/store';
import {
  LayoutDashboard,
  Shirt,
  Sparkles,
  UserCheck,
  PieChart,
  Bookmark,
  BarChart3,
  Settings,
} from 'lucide-react';

export const NAV_ITEMS: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'wardrobe', label: 'My Wardrobe', icon: Shirt },
  { key: 'studio', label: 'Outfit Studio', icon: Sparkles },
  { key: 'tryon', label: 'Virtual Try-On', icon: UserCheck },
  { key: 'gaps', label: 'Gap Analysis', icon: PieChart },
  { key: 'saved', label: 'Saved Outfits', icon: Bookmark },
  { key: 'insights', label: 'Style Insights', icon: BarChart3 },
  { key: 'settings', label: 'Settings', icon: Settings },
];
