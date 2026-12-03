"use client";

import { useEffect } from "react";

/** EM-24. Registra public/sw.js. Solo maneja la navegación sin conexión, así que también corre en desarrollo. */
export function RegistroServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
  }, []);
  return null;
}
