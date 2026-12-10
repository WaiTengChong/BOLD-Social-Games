import { withBase } from "@/lib/utils";

export type SgGuestGalleryItem = {
  src: string;
  alt: string;
  objectPosition?: string;
};

export type SgGuestBankOption = {
  id: string;
  labelEn: string;
  labelZh: string;
  iconSrc: string;
  accountLinesEn: string[];
  accountLinesZh: string[];
};

export type SgGuestPublishedContent = {
  venueName: string;
  locationText: string;
  descriptionText: string;
  gallery: SgGuestGalleryItem[];
  rateMopPerPerson: number;
  banks: SgGuestBankOption[];
};

type RawGallery = { url?: string; src?: string; alt?: string; caption?: string; objectPosition?: string };
type RawBank = {
  id?: string;
  labelEn?: string;
  labelZh?: string;
  iconUrl?: string;
  iconSrc?: string;
  accountLinesEn?: string[];
  accountLinesZh?: string[];
};

function resolveMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return withBase(trimmed.startsWith("/") ? trimmed : `/${trimmed}`);
}

function asString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function asPositiveNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;
}

/** Normalizes `GET /social-games/content` JSON; returns null if payload is unusable. */
export function parseSgGuestPublishedContent(raw: unknown): SgGuestPublishedContent | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  const venueName = asString(o.venueName);
  const locationText = asString(o.locationText);
  if (venueName === null || locationText === null) return null;

  const descriptionText = asString(o.descriptionText) ?? "";

  const rateMopPerPerson = asPositiveNumber(o.rateMopPerPerson);
  if (rateMopPerPerson === null) return null;

  const galleryRaw = Array.isArray(o.gallery) ? (o.gallery as RawGallery[]) : [];
  const gallery: SgGuestGalleryItem[] = [];
  for (const item of galleryRaw) {
    const url = asString(item.url) ?? asString(item.src);
    if (!url) continue;
    const alt = asString(item.alt) ?? asString(item.caption) ?? "";
    gallery.push({
      src: resolveMediaUrl(url),
      alt,
      objectPosition: asString(item.objectPosition) ?? undefined,
    });
  }

  const banksRaw = Array.isArray(o.banks) ? (o.banks as RawBank[]) : [];
  const banks: SgGuestBankOption[] = [];
  for (const b of banksRaw) {
    const id = asString(b.id);
    const labelEn = asString(b.labelEn);
    const labelZh = asString(b.labelZh);
    const icon = asString(b.iconSrc) ?? asString(b.iconUrl);
    if (!id || !labelEn || !labelZh || !icon) continue;
    const accountLinesEn = Array.isArray(b.accountLinesEn)
      ? b.accountLinesEn.filter((x): x is string => typeof x === "string")
      : [];
    const accountLinesZh = Array.isArray(b.accountLinesZh)
      ? b.accountLinesZh.filter((x): x is string => typeof x === "string")
      : [];
    banks.push({
      id,
      labelEn,
      labelZh,
      iconSrc: resolveMediaUrl(icon),
      accountLinesEn,
      accountLinesZh,
    });
  }
  if (banks.length === 0) return null;

  return {
    venueName,
    locationText,
    descriptionText,
    gallery,
    rateMopPerPerson,
    banks,
  };
}

export function formatSgRateMopLabel(rateMopPerPerson: number, locale: "en" | "zh"): string {
  if (locale === "zh") return `每人 ${rateMopPerPerson} 澳門元`;
  return `${rateMopPerPerson} MOP / person`;
}

export function sgGuestAmountMop(headcount: number, rateMopPerPerson: number): number {
  return headcount * rateMopPerPerson;
}

// ponytail: self-check — catches parser regressions without a test harness
if (import.meta.env.DEV) {
  const sample = parseSgGuestPublishedContent({
    venueName: "V",
    locationText: "L",
    descriptionText: "D",
    rateMopPerPerson: 70,
    gallery: [{ url: "/x.webp", alt: "a" }],
    banks: [
      {
        id: "b",
        labelEn: "E",
        labelZh: "Z",
        iconSrc: "/i.svg",
        accountLinesEn: ["line"],
        accountLinesZh: ["行"],
      },
    ],
  });
  if (!sample || sample.banks.length !== 1) throw new Error("sg-guest-content self-check failed");
}