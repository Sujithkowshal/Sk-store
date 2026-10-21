import React from 'react';
import { useShop } from '../context/ShopContext';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useShop();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        let Icon = CheckCircle2;
        let borderClass = 'border-emerald-500/30';
        let iconClass = 'text-emerald-500';

        if (toast.type === 'info') {
          Icon = Info;
          borderClass = 'border-[#6C3CE9]/30';
          iconClass = 'text-[#6C3CE9]';
        } else if (toast.type === 'warning') {
          Icon = AlertTriangle;
          borderClass = 'border-[#FF8A00]/40';
          iconClass = 'text-[#FF8A00]';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto bg-[#18181b] text-white p-3.5 rounded-xl shadow-xl border ${borderClass} flex items-start gap-3 animate-in slide-in-from-bottom-3 duration-200`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconClass}`} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white tracking-wide">{toast.title}</p>
              {toast.message && (
                <p className="text-[11px] text-neutral-300 mt-0.5 leading-relaxed truncate">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-neutral-400 hover:text-white p-0.5 rounded transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
