"use client";

import { cn } from "@/lib/utils";
import { getStrengthLevel } from "@/lib/password-generator";

interface PasswordStrengthBarProps {
  entropy: number;
  className?: string;
}

const STRENGTH_CONFIG = {
  weak: {
    label: "Weak",
    color: "bg-red-500",
    textColor: "text-red-600 dark:text-red-400",
    percentage: 25,
  },
  fair: {
    label: "Fair",
    color: "bg-orange-500",
    textColor: "text-orange-600 dark:text-orange-400",
    percentage: 50,
  },
  strong: {
    label: "Strong",
    color: "bg-green-500",
    textColor: "text-green-600 dark:text-green-400",
    percentage: 75,
  },
  "very-strong": {
    label: "Very Strong",
    color: "bg-emerald-600",
    textColor: "text-emerald-700 dark:text-emerald-400",
    percentage: 100,
  },
} as const;

export function PasswordStrengthBar({
  entropy,
  className,
}: PasswordStrengthBarProps) {
  const strength = getStrengthLevel(entropy);
  const config = STRENGTH_CONFIG[strength];

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className={cn("font-medium", config.textColor)}>
          {config.label}
        </span>
        <span className="text-muted-foreground tabular-nums">
          {entropy.toFixed(1)} bits of entropy
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            config.color
          )}
          style={{ width: `${config.percentage}%` }}
        />
      </div>
    </div>
  );
}
