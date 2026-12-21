'use client';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

const Ctx = createContext({ toast: () => {} });
export const useToast = () => useContext(Ctx).toast; // toast(message, 'success' | 'error' | 'info')

const STYLE = { success: 'bg-emerald-600', error: 'bg-rose-600', info: 'bg-slate-800' };
const ICON = { success: '✓', error: '!', info: 'i' };

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]); const seq = useRef(0);
  const toast = useCallback((message, type = 'success') => {
    const k = ++seq.current;
    setItems((x) => [...x.slice(-2), { k, message, type }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.k !== k)), type === 'error' ? 5500 : 3200);
  }, []);
  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div className="fixed top-3 inset-x-3 z-50 max-w-md mx-auto space-y-2 pointer-events-none">
        {items.map((i) => (
          <div key={i.k} role={i.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-xl ${STYLE[i.type]}`}>
            <span className="mt-0.5 grid place-items-center w-5 h-5 shrink-0 rounded-full bg-white/25 text-xs font-bold">{ICON[i.type]}</span><span>{i.message}</span>
          </div>))}
      </div>
    </Ctx.Provider>
  );
}

// Inline message under a form field.
export function FieldError({ id, children }) {
  if (!children) return null;
  return <p id={id} role="alert" data-field-error className="text-xs font-medium text-red-600 mt-1.5 ml-1">⚠ {children}</p>;
}

// Banner for a form-level (server) error.
export function FormError({ children }) {
  if (!children) return null;
  return <p role="alert" data-field-error className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">{children}</p>;
}

// Full-section state when data fails to load.
export function ErrorState({ message, onRetry }) {
  return (
    <div className="card text-center !py-8">
      <div className="text-4xl mb-2">😕</div>
      <p className="font-bold">Couldn't load this</p>
      <p className="text-sm text-[var(--muted)] mt-1 mb-4">{message || 'Something went wrong.'}</p>
      {onRetry && <button onClick={onRetry} className="btn !w-auto px-6">Try again</button>}
    </div>
  );
}
