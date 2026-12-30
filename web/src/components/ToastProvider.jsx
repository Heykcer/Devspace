"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

const ToastContext = createContext({
  toast: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
  dismiss: () => {},
  confirm: async () => false,
});

function ToastIcon({ type }) {
  if (type === "success") {
    return (
      <svg className="h-4 w-4 shrink-0 text-primary" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.75" />
        <path d="M6.5 10.2 8.8 12.5 13.5 7.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === "error") {
    return (
      <svg className="h-4 w-4 shrink-0 text-danger" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.75" />
        <path d="M10 6v5m0 3h.01" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="h-4 w-4 shrink-0 text-muted" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.75" />
      <path d="M10 9v5m0-8h.01" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const seqRef = useRef(0);
  const confirmResolverRef = useRef(null);

  const dismiss = useCallback((id) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const confirm = useCallback((message, options = {}) => {
    return new Promise((resolve) => {
      if (confirmResolverRef.current) {
        confirmResolverRef.current(false);
      }
      confirmResolverRef.current = resolve;
      setConfirmState({
        title: options.title || "Confirm action",
        message: String(message || "Are you sure?"),
        confirmLabel: options.confirmLabel || "Confirm",
        cancelLabel: options.cancelLabel || "Cancel",
        danger: options.danger !== false,
      });
    });
  }, []);

  const resolveConfirm = useCallback((accepted) => {
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmState(null);
    if (resolver) resolver(accepted);
  }, []);

  const push = useCallback(
    (message, options = {}) => {
      const text = String(message || "").trim();
      if (!text) return;
      const type = options.type || "info";
      const duration = options.duration ?? (type === "error" ? 5500 : 3800);
      const id = ++seqRef.current;

      setItems((prev) => {
        if (prev.some((t) => t.message === text && t.type === type)) {
          return prev;
        }
        return [...prev.slice(-3), { id, message: text, type }];
      });

      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      toast: push,
      success: (msg, opts) => push(msg, { ...opts, type: "success" }),
      error: (msg, opts) => push(msg, { ...opts, type: "error" }),
      info: (msg, opts) => push(msg, { ...opts, type: "info" }),
      dismiss,
      confirm,
    }),
    [push, dismiss, confirm]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {confirmState && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={confirmState.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) resolveConfirm(false);
          }}
        >
          <div className="ds-panel w-full max-w-sm space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold">{confirmState.title}</h2>
              <p className="text-xs text-muted leading-relaxed">{confirmState.message}</p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => resolveConfirm(false)}
                className="secondary-action !py-1.5 !px-3 text-xs"
              >
                {confirmState.cancelLabel}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => resolveConfirm(true)}
                className={
                  confirmState.danger
                    ? "ds-button !bg-danger !text-white !py-1.5 !px-3 text-xs"
                    : "ds-button !py-1.5 !px-3 text-xs"
                }
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role={item.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border-2 px-3.5 py-2.5 text-xs shadow-[3px_3px_0_var(--border)] ${
              item.type === "error"
                ? "border-line bg-danger-soft text-danger"
                : "border-line bg-panel text-ink"
            }`}
          >
            <ToastIcon type={item.type} />
            <p className="min-w-0 flex-1 font-medium leading-snug">{item.message}</p>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded px-1 text-muted hover:text-ink"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
