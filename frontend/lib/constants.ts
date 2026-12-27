export const JOB_CATEGORIES = [
  "Elektrikár",
  "Murár",
  "Maliar",
  "Inštalatér",
  "Podlahár",
  "Stavebné práce",
  "Záhradník",
  "Strechár",
  "Kúrenár",
  "Iné",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Elektrikár: "#D97706",
  Murár: "#B45309",
  Maliar: "#2563EB",
  Inštalatér: "#0284C7",
  Podlahár: "#059669",
  "Stavebné práce": "#92400E",
  Záhradník: "#16A34A",
  Strechár: "#DC2626",
  Kúrenár: "#EA580C",
  Iné: "#525866",
};

export const STATUS_META: Record<string, { label: string; className: string }> = {
  open: {
    label: "Otvorený",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  in_progress: {
    label: "Prebieha",
    className: "bg-blue-50 text-blue-800 border-blue-200",
  },
  active: {
    label: "Aktívna",
    className: "bg-blue-50 text-blue-800 border-blue-200",
  },
  pending: {
    label: "Čaká",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  pending_confirmation: {
    label: "Čaká na potvrdenie",
    className: "bg-amber-50 text-amber-900 border-amber-300",
  },
  accepted: {
    label: "Prijatá",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  rejected: {
    label: "Zamietnutá",
    className: "bg-red-50 text-red-800 border-red-200",
  },
  completed: {
    label: "Dokončené",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  disputed: {
    label: "Reklamácia",
    className: "bg-red-50 text-red-800 border-red-200",
  },
  cancelled: {
    label: "Zrušené",
    className:
      "bg-light-surface-container text-light-on-surface-variant border-divider",
  },
};

export function getStatusMeta(status: string) {
  return (
    STATUS_META[status] ?? {
      label: status,
      className:
        "bg-light-surface-container text-light-on-surface-variant border-divider",
    }
  );
}

export function formatPriceRange(
  min: number | null | undefined,
  max: number | null | undefined,
): string {
  if (min != null && max != null && min !== max) {
    return `${Math.round(min)} – ${Math.round(max)} €`;
  }
  if (min != null) return `${Math.round(min)} €`;
  if (max != null) return `do ${Math.round(max)} €`;
  return "Dohodou";
}

export function formatDateSk(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("sk-SK", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatTimeSk(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("sk-SK", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getInitials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getFirstName(
  fullName: string | null | undefined,
  email?: string | null,
): string {
  const clean = (fullName ?? "").trim();
  if (clean) return clean.split(/\s+/)[0];
  return (email ?? "").split("@")[0] || "používateľ";
}

export function getDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function unwrapOne<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export function normalizePortalLink(link: string | null | undefined): string {
  if (!link) return "/notifications";
  if (link.startsWith("/auth/login")) return "/prihlasenie";
  if (link.startsWith("/auth/register")) return "/registracia";
  if (!link.startsWith("/") || link.startsWith("//")) return "/dashboard";
  return link;
}
