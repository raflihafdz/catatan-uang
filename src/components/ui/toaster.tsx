"use client";

import { useState, useEffect } from "react";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

// Simple global toast state
let listeners: Array<(toasts: Toast[]) => void> = [];
let toastState: Toast[] = [];

function emitChange() {
  for (const listener of listeners) {
    listener(toastState);
  }
}

export function toast(message: string, type: "success" | "error" | "info" = "info") {
  const id = Math.random().toString(36).substr(2, 9);
  toastState = [...toastState, { id, message, type }];
  emitChange();
  setTimeout(() => {
    toastState = toastState.filter((t) => t.id !== id);
    emitChange();
  }, 4000);
}

export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    listeners.push(setToasts);
    return () => {
      listeners = listeners.filter((l) => l !== setToasts);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-3 rounded-lg shadow-lg text-white text-sm max-w-sm transition-all ${
            t.type === "success"
              ? "bg-green-600"
              : t.type === "error"
              ? "bg-red-600"
              : "bg-blue-600"
          }`}
          onClick={() => {
            toastState = toastState.filter((x) => x.id !== t.id);
            emitChange();
          }}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}

