"use client";

interface StepIndicatorProps {
  steps: string[];
  currentStep: number;
}

export function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-center gap-2 w-full max-w-md mx-auto" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={currentStep + 1}>
      {steps.map((label, index) => {
        const isActive = index === currentStep;
        const isCompleted = index < currentStep;

        return (
          <div key={label} className="flex items-center flex-1 last:flex-initial">
            {/* Step circle */}
            <div className="flex items-center gap-2">
              <div
                className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-gold text-ink"
                    : isCompleted
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                    : "bg-surface text-faint border border-line"
                }`}
              >
                {isCompleted ? "✓" : index + 1}
              </div>
              <span className={`text-xs font-medium ${isActive ? "text-ink" : isCompleted ? "text-soft" : "text-faint"}`}>
                {label}
              </span>
            </div>

            {/* Connector line */}
            {index < steps.length - 1 && (
              <div className="flex-1 h-px mx-3 bg-sunken" />
            )}
          </div>
        );
      })}
    </div>
  );
}
