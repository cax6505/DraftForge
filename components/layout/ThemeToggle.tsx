"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export const THEME_KEY = "draftforge:theme";

export function ThemeToggle({ className }: { className?: string }) {
  const toggle = () => {
    const root = document.documentElement, dark = root.dataset.theme !== "dark";
    if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
    try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch { /* storage blocked: applies to this visit only */ }
  };
  return <Button variant="ghost" size="icon-sm" className={className} aria-label="Switch between light and dark" onClick={toggle}><Moon className="dark:hidden" /><Sun className="hidden dark:block" /></Button>;
}
