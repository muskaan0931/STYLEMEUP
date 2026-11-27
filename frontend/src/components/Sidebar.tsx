import { useApp, PageKey } from '@/store';
import { NAV_ITEMS } from '@/nav';
import { userProfile } from '@/data';
import { Sparkles, X } from 'lucide-react';

interface Props {
  mobileOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ mobileOpen, onClose }: Props) {
  const { page, navigate } = useApp();

  const go = (p: PageKey) => {
    navigate(p);
    onClose();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-charcoal-700/40 backdrop-blur-sm z-40 lg:hidden animate-fadeIn"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-72 bg-ivory-100 border-r border-taupe-100/80 z-50 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 h-20 border-b border-taupe-100/70 shrink-0">
          <button onClick={() => go('dashboard')} className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl2 bg-charcoal-700 flex items-center justify-center shadow-soft">
              <Sparkles className="w-5 h-5 text-accent-300" strokeWidth={2.2} />
            </div>
            <div className="text-left leading-tight">
              <div className="font-serif text-lg font-semibold text-charcoal-700 tracking-tight">
                STYLEME<span className="text-accent-500">UP</span>
              </div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-taupe-400 -mt-0.5">
                Wardrobe Intelligence
              </div>
            </div>
          </button>
          <button
            onClick={onClose}
            className="lg:hidden text-taupe-400 hover:text-charcoal-600 p-1"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-taupe-300">
            Menu
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.key;
            return (
              <button
                key={item.key}
                onClick={() => go(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl2 text-sm font-medium transition-all duration-200 group relative ${
                  active
                    ? 'bg-white text-charcoal-700 shadow-soft'
                    : 'text-taupe-500 hover:bg-ivory-200/70 hover:text-charcoal-600'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-accent-500" />
                )}
                <Icon
                  className={`w-[18px] h-[18px] transition-colors ${
                    active ? 'text-accent-500' : 'text-taupe-400 group-hover:text-charcoal-500'
                  }`}
                  strokeWidth={2}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="px-4 pb-5 pt-3 border-t border-taupe-100/70 shrink-0">
          <div className="card p-3.5 flex items-center gap-3 bg-gradient-to-br from-sage-100 to-ivory-100 border-sage-200/60">
            <img
              src={userProfile.avatar}
              alt=""
              className="w-10 h-10 rounded-full object-cover ring-2 ring-white"
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-charcoal-700 truncate">
                {userProfile.name}
              </div>
              <div className="text-xs text-taupe-400 truncate">Free plan · Pro trial</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
