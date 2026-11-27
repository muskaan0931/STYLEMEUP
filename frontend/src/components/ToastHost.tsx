import { useApp } from '@/store';
import { Check, Info, AlertTriangle, X } from 'lucide-react';

export default function ToastHost() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2.5 max-w-sm">
      {toasts.map((t) => {
        const Icon =
          t.type === 'success' ? Check : t.type === 'error' ? AlertTriangle : Info;
        const accent =
          t.type === 'success'
            ? 'text-success-600 bg-success-500/10'
            : t.type === 'error'
            ? 'text-error-600 bg-error-500/10'
            : 'text-accent-500 bg-accent-100';
        return (
          <div
            key={t.id}
            className="card p-3.5 pr-10 flex items-center gap-3 animate-slideUp shadow-lift relative"
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${accent}`}>
              <Icon className="w-4 h-4" />
            </div>
            <span className="text-sm text-charcoal-600 font-medium">{t.message}</span>
            <button
              onClick={() => dismissToast(t.id)}
              className="absolute top-2.5 right-2.5 text-taupe-300 hover:text-charcoal-600 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
