"use client";

import { useTranslations } from "next-intl";
import { CheckIcon } from "./icons";
import { cn } from "@/lib/utils";
import type { Verification } from "@/lib/supabase/database.types";

export function StatusBadge({ status }: { status: "open_now" | "later_today" | "upcoming" }) {
  const t = useTranslations("status");
  return (
    <span
      className={cn(
        "badge",
        status === "open_now" && "bg-brand-700 text-white",
        status === "later_today" && "bg-amber-100 text-amber-950",
        status === "upcoming" && "bg-white text-mute ring-1 ring-line",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "open_now"
            ? "bg-white"
            : status === "later_today"
              ? "bg-amber-600"
              : "bg-mute",
        )}
      />
      {t(status)}
    </span>
  );
}

export function VerificationBadge({ verification }: { verification: Verification }) {
  const t = useTranslations("verification");
  return (
    <span
      className={cn(
        "badge",
        verification === "verified"
          ? "bg-brand-100 text-brand-900"
          : "bg-white text-mute ring-1 ring-line",
      )}
    >
      {verification === "verified" && <CheckIcon className="h-3 w-3" />}
      {t(verification)}
    </span>
  );
}
