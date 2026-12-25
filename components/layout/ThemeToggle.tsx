"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export const THEME_KEY = "draftforge:theme";

export function ThemeToggle({ className }: { className?: string }) {
  const toggle = () => {
    const root = document.documentElement, light = root.dataset.theme !== "light";
    if (light) root.dataset.theme = "light"; else delete root.dataset.theme;
    try { localStorage.setItem(THEME_KEY, light ? "light" : "dark"); } catch { /* storage blocked: applies to this visit only */ }
  };
  return <Button variant="ghost" size="icon-sm" className={className} aria-label="Switch between light and dark" onClick={toggle}><Sun className="light:hidden" /><Moon className="hidden light:block" /></Button>;
}
