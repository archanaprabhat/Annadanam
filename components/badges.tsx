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
        status === "open_now" && "bg-emerald-100 text-emerald-800",
        status === "later_today" && "bg-amber-100 text-amber-900",
        status === "upcoming" && "bg-stone-100 text-stone-700",
      )}
    >
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          status === "open_now" ? "bg-emerald-600" : status === "later_today" ? "bg-amber-600" : "bg-stone-500",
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
        verification === "verified" ? "bg-brand-100 text-brand-900" : "bg-stone-100 text-stone-700",
      )}
    >
      {verification === "verified" && <CheckIcon className="h-3.5 w-3.5" />}
      {t(verification)}
    </span>
  );
}
