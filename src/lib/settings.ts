"use client";

import { useCallback, useEffect, useState } from "react";

export type Settings = {
  theme: "system" | "light" | "dark";
  textSize: number;
  enterSends: boolean;
  showChecks: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  textSize: 16,
  enterSends: true,
  showChecks: true,
};

const KEY = "lope-settings";

function apply(s: Settings) {
  const root = document.documentElement;
  const theme =
    s.theme === "system"
      ? matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : s.theme;
  root.setAttribute("data-theme", theme);
  root.style.setProperty("--msg-size", `${s.textSize}px`);
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let stored: Partial<Settings> = {};
    try {
      stored = JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch {
      stored = {};
    }
    const next = { ...DEFAULT_SETTINGS, ...stored };
    setSettings(next);
    apply(next);
  }, []);

  useEffect(() => {
    if (settings.theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply(settings);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [settings]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(KEY, JSON.stringify(next));
      apply(next);
      return next;
    });
  }, []);

  return [settings, update] as const;
}
