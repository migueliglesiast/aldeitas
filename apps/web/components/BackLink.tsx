"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-context";

export default function BackLink({ href = "/" }: { href?: string }) {
  const { t } = useLocale();
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-surface"
    >
      {t("back")}
    </Link>
  );
}
