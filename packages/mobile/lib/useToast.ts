import { useState, useRef, useCallback } from "react";

interface ToastState {
  visible: boolean;
  message: string;
}

export function useToast() {
  const [toast, setToast] = useState<ToastState>({ visible: false, message: "" });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, duration = 2000) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ visible: true, message });
    timerRef.current = setTimeout(() => {
      setToast({ visible: false, message: "" });
    }, duration);
  }, []);

  const hideToast = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ visible: false, message: "" });
  }, []);

  return { toast, showToast, hideToast };
}
