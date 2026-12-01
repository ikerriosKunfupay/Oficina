"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function TaskRefresh({ waiting, watchingRoutine }: { waiting: boolean; watchingRoutine: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = waiting || watchingRoutine
      ? window.setInterval(refreshVisible, waiting ? 800 : 5000)
      : undefined;
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [router, waiting, watchingRoutine]);
  return null;
}
