import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idCounter = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = 'info', duration = 3600) => {
      const id = ++idCounter.current;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  const toast = {
    success: (msg) => notify(msg, 'success'),
    error: (msg) => notify(msg, 'error', 4800),
    info: (msg) => notify(msg, 'info'),
  };

  const icons = {
    success: <CheckCircle2 size={18} style={{ color: 'var(--income)', flexShrink: 0 }} />,
    error: <AlertCircle size={18} style={{ color: 'var(--expense)', flexShrink: 0 }} />,
    info: <Info size={18} style={{ color: 'var(--info)', flexShrink: 0 }} />,
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((item) => (
          <div key={item.id} className={`toast toast-${item.type}`} role="status">
            {icons[item.type]}
            <span style={{ flex: 1 }}>{item.message}</span>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
