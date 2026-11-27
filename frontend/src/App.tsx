import { useState } from 'react';
import { AppProvider, useApp } from '@/store';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ToastHost from '@/components/ToastHost';
import ItemDrawer from '@/components/ItemDrawer';
import OutfitModal from '@/components/OutfitModal';
import Dashboard from '@/pages/Dashboard';
import Wardrobe from '@/pages/Wardrobe';
import AddClothing from '@/pages/AddClothing';
import OutfitStudio from '@/pages/OutfitStudio';
import VirtualTryOn from '@/pages/VirtualTryOn';
import GapAnalysis from '@/pages/GapAnalysis';
import SavedOutfits from '@/pages/SavedOutfits';
import StyleInsights from '@/pages/StyleInsights';
import Settings from '@/pages/Settings';

function Shell() {
  const { page } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-ivory-100">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header onOpenMobile={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1400px] w-full mx-auto">
          {page === 'dashboard' && <Dashboard />}
          {page === 'wardrobe' && <Wardrobe />}
          {page === 'add' && <AddClothing />}
          {page === 'studio' && <OutfitStudio />}
          {page === 'tryon' && <VirtualTryOn />}
          {page === 'gaps' && <GapAnalysis />}
          {page === 'saved' && <SavedOutfits />}
          {page === 'insights' && <StyleInsights />}
          {page === 'settings' && <Settings />}
        </main>
      </div>
      <ItemDrawer />
      <OutfitModal />
      <ToastHost />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
