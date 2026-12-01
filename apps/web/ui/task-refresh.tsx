"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function TaskRefresh({ waiting }: { waiting: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = waiting ? window.setInterval(refreshVisible, 800) : undefined;
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [router, waiting]);
  return null;
}
