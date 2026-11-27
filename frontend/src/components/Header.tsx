import { useState, useRef, useEffect } from 'react';
import { useApp } from '@/store';
import { userProfile } from '@/data';
import { Search, Bell, Plus, Menu, ChevronDown, Settings, LogOut, User } from 'lucide-react';

export default function Header({ onOpenMobile }: { onOpenMobile: () => void }) {
  const { navigate, pushToast, isBackendConnected } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-ivory-100/85 backdrop-blur-md border-b border-taupe-100/70">
      <div className="flex items-center gap-3 px-4 sm:px-6 lg:px-8 h-16">
        <button
          onClick={onOpenMobile}
          className="lg:hidden text-taupe-500 hover:text-charcoal-600 p-1.5 -ml-1"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex-1 max-w-md hidden sm:block">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-taupe-300" />
            <input
              type="text"
              placeholder="Search your wardrobe, outfits, insights..."
              className="w-full h-10 pl-10 pr-4 rounded-full bg-white/70 border border-taupe-100 text-sm text-charcoal-600 placeholder:text-taupe-300 focus:outline-none focus:border-accent-300 focus:bg-white focus:ring-2 focus:ring-accent-100 transition-all"
            />
          </div>
        </div>

        <div className="flex-1 sm:hidden" />

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border bg-white/80 border-taupe-100 shadow-soft">
            <span className={`w-2 h-2 rounded-full ${isBackendConnected ? 'bg-sage-500 animate-pulse' : 'bg-accent-400'}`} />
            <span className="text-charcoal-700">{isBackendConnected ? 'AI ML Engine Online' : 'AI Offline (Fallback)'}</span>
          </div>

          <button
            onClick={() => navigate('add')}
            className="btn-accent hidden sm:inline-flex"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            Add Clothing
          </button>
          <button
            onClick={() => navigate('add')}
            className="btn-accent sm:hidden !px-3"
            aria-label="Add clothing"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
          </button>

          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotifOpen((v) => !v)}
              className="relative w-10 h-10 rounded-full bg-white/70 border border-taupe-100 flex items-center justify-center text-taupe-500 hover:text-charcoal-600 hover:bg-white transition-all"
              aria-label="Notifications"
            >
              <Bell className="w-[18px] h-[18px]" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-accent-500 rounded-full ring-2 ring-ivory-100" />
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 card p-2 animate-scaleIn origin-top-right">
                <div className="px-3 py-2.5 border-b border-taupe-100/70 flex items-center justify-between">
                  <span className="text-sm font-semibold text-charcoal-700">Notifications</span>
                  <span className="chip-sage text-[10px]">3 new</span>
                </div>
                <div className="py-1 max-h-72 overflow-y-auto">
                  {[
                    { t: 'Wardrobe gap detected', d: 'Your footwear coverage is limiting outfits.', c: 'accent' },
                    { t: 'New outfit idea ready', d: 'A smart-casual look for your trench coat.', c: 'sage' },
                    { t: 'Weekly digest available', d: 'See how your wardrobe grew this week.', c: 'taupe' },
                  ].map((n, i) => (
                    <div
                      key={i}
                      className="px-3 py-2.5 hover:bg-ivory-200/60 rounded-xl cursor-pointer transition-colors"
                      onClick={() => {
                        setNotifOpen(false);
                        pushToast('Opening related insight…', 'info');
                      }}
                    >
                      <div className="flex gap-2.5">
                        <span
                          className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${
                            n.c === 'accent' ? 'bg-accent-500' : n.c === 'sage' ? 'bg-sage-500' : 'bg-taupe-300'
                          }`}
                        />
                        <div>
                          <div className="text-sm font-medium text-charcoal-600">{n.t}</div>
                          <div className="text-xs text-taupe-400 mt-0.5">{n.d}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 pl-1 pr-2 sm:pr-3 py-1 rounded-full bg-white/70 border border-taupe-100 hover:bg-white transition-all"
            >
              <img
                src={userProfile.avatar}
                alt=""
                className="w-8 h-8 rounded-full object-cover"
              />
              <span className="hidden sm:block text-sm font-medium text-charcoal-600 max-w-[120px] truncate">
                {userProfile.name.split(' ')[0]}
              </span>
              <ChevronDown className="hidden sm:block w-4 h-4 text-taupe-400" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 card p-2 animate-scaleIn origin-top-right">
                <div className="px-3 py-3 border-b border-taupe-100/70">
                  <div className="text-sm font-semibold text-charcoal-700">{userProfile.name}</div>
                  <div className="text-xs text-taupe-400 mt-0.5">{userProfile.email}</div>
                </div>
                <div className="py-1">
                  {[
                    { icon: User, label: 'View Profile', action: () => navigate('settings') },
                    { icon: Settings, label: 'Settings', action: () => navigate('settings') },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.label}
                        onClick={() => {
                          m.action();
                          setMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-charcoal-600 hover:bg-ivory-200/60 transition-colors"
                      >
                        <Icon className="w-4 h-4 text-taupe-400" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
                <div className="border-t border-taupe-100/70 pt-1">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      pushToast('Signed out (prototype)', 'info');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-error-600 hover:bg-error-500/5 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
