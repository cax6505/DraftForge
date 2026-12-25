"use client";

import { type LucideIcon } from "lucide-react";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  accentColor?: string;
  index?: number;
}

export function FeatureCard({ icon: Icon, title, description }: FeatureCardProps) {
  return (
    <div className="bg-surface border border-line rounded-xl p-5">
      <div className="h-9 w-9 rounded-lg bg-gold-tint border border-gold flex items-center justify-center text-gold-ink mb-3">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-bold text-ink mb-1">{title}</h3>
      <p className="text-xs text-soft leading-relaxed">
        {description}
      </p>
    </div>
  );
}
