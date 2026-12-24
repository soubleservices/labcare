import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';

const icons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastContainer() {
  const { toasts, removeToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 max-w-sm w-full">
      {toasts.map(toast => {
        const Icon = icons[toast.type];
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 p-4 rounded-[12px] border shadow-lg bg-white animate-in slide-in-from-right duration-200`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
              toast.type === 'success' ? 'bg-[#E7F6EF]' :
              toast.type === 'error' ? 'bg-[#FDECEF]' :
              toast.type === 'warning' ? 'bg-[#FFF5E4]' : 'bg-[#EAF3FF]'
            }`}>
              <Icon size={16} className={
                toast.type === 'success' ? 'text-[#16866A]' :
                toast.type === 'error' ? 'text-[#D84C5A]' :
                toast.type === 'warning' ? 'text-[#D88A1D]' : 'text-[#4387D8]'
              } />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#1B1930]">{toast.title}</p>
              {toast.message && <p className="text-xs text-[#77758B] mt-0.5">{toast.message}</p>}
            </div>
            <button onClick={() => removeToast(toast.id)} className="text-[#A4A1B2] hover:text-[#1B1930] transition-colors flex-shrink-0">
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
