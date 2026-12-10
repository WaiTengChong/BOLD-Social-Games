import { withBase } from "@/lib/utils";

export type SgContentGalleryItem = {
  url: string;
  alt: string;
  objectPosition?: string;
};

export type SgContentBank = {
  id: string;
  labelEn: string;
  labelZh: string;
  iconSrc: string;
  accountLinesEn: string[];
  accountLinesZh: string[];
};

/** Wire format stored in sg_content draft / published payloads. */
export type SgContentPayload = {
  venueNameEn: string;
  venueNameZh: string;
  locationTextEn: string;
  locationTextZh: string;
  descriptionTextEn: string;
  descriptionTextZh: string;
  rateMopPerPerson: number;
  gallery: SgContentGalleryItem[];
  banks: SgContentBank[];
};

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

function asString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function asPositiveNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;
}

function resolveMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return withBase(trimmed.startsWith("/") ? trimmed : `/${trimmed}`);
}

function parseBanks(raw: unknown): SgContentBank[] | null {
  if (!Array.isArray(raw)) return null;
  const banks: SgContentBank[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const b = item as Record<string, unknown>;
    const id = asString(b.id);
    const labelEn = asString(b.labelEn);
    const labelZh = asString(b.labelZh);
    const iconSrc = asString(b.iconSrc) ?? asString(b.iconUrl);
    if (!id || !labelEn || !labelZh || !iconSrc) continue;
    const accountLinesEn = Array.isArray(b.accountLinesEn)
      ? b.accountLinesEn.filter((x): x is string => typeof x === "string")
      : [];
    const accountLinesZh = Array.isArray(b.accountLinesZh)
      ? b.accountLinesZh.filter((x): x is string => typeof x === "string")
      : [];
    banks.push({ id, labelEn, labelZh, iconSrc, accountLinesEn, accountLinesZh });
  }
  return banks.length > 0 ? banks : null;
}

function parseGallery(raw: unknown): SgContentGalleryItem[] {
  if (!Array.isArray(raw)) return [];
  const gallery: SgContentGalleryItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const g = item as Record<string, unknown>;
    const url = asString(g.url) ?? asString(g.src);
    if (!url) continue;
    gallery.push({
      url,
      alt: asString(g.alt) ?? asString(g.caption) ?? "",
      objectPosition: asString(g.objectPosition) ?? undefined,
    });
  }
  return gallery;
}

/** Strict parse for stored API payloads (no defaults). */
export function parseSgContentPayload(raw: unknown): SgContentPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const venueNameEn = asString(o.venueNameEn);
  const venueNameZh = asString(o.venueNameZh);
  const locationTextEn = asString(o.locationTextEn);
  const locationTextZh = asString(o.locationTextZh);
  const descriptionTextEn = asString(o.descriptionTextEn);
  const descriptionTextZh = asString(o.descriptionTextZh);
  if (
    venueNameEn === null ||
    venueNameZh === null ||
    locationTextEn === null ||
    locationTextZh === null ||
    descriptionTextEn === null ||
    descriptionTextZh === null
  ) {
    return null;
  }
  const rateMopPerPerson = asPositiveNumber(o.rateMopPerPerson);
  if (rateMopPerPerson === null) return null;
  const banks = parseBanks(o.banks);
  if (!banks) return null;
  return {
    venueNameEn,
    venueNameZh,
    locationTextEn,
    locationTextZh,
    descriptionTextEn,
    descriptionTextZh,
    rateMopPerPerson,
    gallery: parseGallery(o.gallery),
    banks,
  };
}

/** Admin form loader — maps legacy single-language keys for editing; never used on guest read path. */
export function sgContentDraftForAdmin(raw: unknown): SgContentPayload {
  const base: SgContentPayload = {
    venueNameEn: "",
    venueNameZh: "",
    locationTextEn: "",
    locationTextZh: "",
    descriptionTextEn: "",
    descriptionTextZh: "",
    rateMopPerPerson: 70,
    gallery: [],
    banks: [],
  };
  if (!raw || typeof raw !== "object") return base;
  const o = raw as Record<string, unknown>;
  const legacyVenue = asString(o.venueName);
  const legacyLocation = asString(o.locationText);
  const legacyDesc = asString(o.descriptionText);
  const parsed = parseSgContentPayload(raw);
  if (parsed) return parsed;
  return {
    venueNameEn: asString(o.venueNameEn) ?? legacyVenue ?? "",
    venueNameZh: asString(o.venueNameZh) ?? legacyVenue ?? "",
    locationTextEn: asString(o.locationTextEn) ?? legacyLocation ?? "",
    locationTextZh: asString(o.locationTextZh) ?? legacyLocation ?? "",
    descriptionTextEn: asString(o.descriptionTextEn) ?? legacyDesc ?? "",
    descriptionTextZh: asString(o.descriptionTextZh) ?? "",
    rateMopPerPerson: asPositiveNumber(o.rateMopPerPerson) ?? 70,
    gallery: parseGallery(o.gallery),
    banks: parseBanks(o.banks) ?? [],
  };
}

export function parseSgGuestPublishedContent(
  raw: unknown,
  locale: "en" | "zh",
): SgGuestPublishedContent | null {
  const payload = parseSgContentPayload(raw);
  if (!payload) return null;

  const venueName = locale === "zh" ? payload.venueNameZh : payload.venueNameEn;
  const locationText = locale === "zh" ? payload.locationTextZh : payload.locationTextEn;
  const descriptionText = locale === "zh" ? payload.descriptionTextZh : payload.descriptionTextEn;

  if (!venueName.trim() || !locationText.trim()) return null;

  const gallery: SgGuestGalleryItem[] = payload.gallery.map((item) => ({
    src: resolveMediaUrl(item.url),
    alt: item.alt,
    objectPosition: item.objectPosition,
  }));

  const banks: SgGuestBankOption[] = payload.banks.map((b) => ({
    id: b.id,
    labelEn: b.labelEn,
    labelZh: b.labelZh,
    iconSrc: resolveMediaUrl(b.iconSrc),
    accountLinesEn: b.accountLinesEn,
    accountLinesZh: b.accountLinesZh,
  }));

  return {
    venueName,
    locationText,
    descriptionText,
    gallery,
    rateMopPerPerson: payload.rateMopPerPerson,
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

export function linesToText(lines: string[]): string {
  return lines.join("\n");
}

export function textToLines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

// ponytail: self-check
if (import.meta.env.DEV) {
  const raw = {
    venueNameEn: "V",
    venueNameZh: "場",
    locationTextEn: "L",
    locationTextZh: "地",
    descriptionTextEn: "",
    descriptionTextZh: "",
    rateMopPerPerson: 70,
    gallery: [],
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
  };
  if (!parseSgGuestPublishedContent(raw, "en") || !parseSgGuestPublishedContent(raw, "zh")) {
    throw new Error("sg-content-model self-check failed");
  }
}