/** Default published content — only applied on first DB seed when payloads are still `{}`. */
export const SG_DEFAULT_CONTENT = {
  venueName: "Lisboeta Pickleball playground",
  locationText: "Nostalgic Macau, R89 & R100",
  descriptionText:
    "Book a social pickleball session with friends. Pay by bank transfer after you confirm your seats — we will match payment to your phone number.",
  rateMopPerPerson: 70,
  gallery: [
    { url: "/photos/facility-interior.webp", alt: "Indoor pickleball facility interior" },
    {
      url: "/photos/facility-collage.webp",
      alt: "Championship court at BOLD",
      objectPosition: "100% 0%",
    },
    {
      url: "/photos/facility-collage.webp",
      alt: "Reception lounge seating",
      objectPosition: "0% 0%",
    },
    {
      url: "/photos/facility-collage.webp",
      alt: "Social lounge and café area",
      objectPosition: "0% 100%",
    },
  ],
  banks: [
    {
      id: "mpay",
      labelEn: "MPay",
      labelZh: "MPay",
      iconSrc: "/images/sg-bank-mpay-placeholder.svg",
      accountLinesZh: [
        "收款戶口（示範）：MPay · 戶名 BOLD SOCIAL GAMES",
        "帳號：0000 0000 0000（待 Tony 提供）",
        "轉帳時請備註訂單電話號碼。",
      ],
      accountLinesEn: [
        "Transfer account (placeholder): MPay · BOLD SOCIAL GAMES",
        "Account no.: 0000 0000 0000 (pending from Tony)",
        "Include your order phone number in the transfer note.",
      ],
    },
    {
      id: "bank_placeholder",
      labelEn: "Second bank (placeholder)",
      labelZh: "第二銀行（示範名稱）",
      iconSrc: "/images/sg-bank-second-placeholder.svg",
      accountLinesZh: [
        "收款戶口（示範）：第二銀行（正式名稱待 Tony 提供）",
        "帳號：XXXX-XXXX-XXXX（待 Tony 提供）",
        "轉帳時請備註訂單電話號碼。",
      ],
      accountLinesEn: [
        "Transfer account (placeholder): second bank (name TBC from Tony)",
        "Account no.: XXXX-XXXX-XXXX (pending)",
        "Include your order phone number in the transfer note.",
      ],
    },
  ],
} as const;

export type SgContentPayload = {
  venueName: string;
  locationText: string;
  descriptionText: string;
  rateMopPerPerson: number;
  gallery: { url: string; alt: string; objectPosition?: string }[];
  banks: {
    id: string;
    labelEn: string;
    labelZh: string;
    iconSrc: string;
    accountLinesEn: string[];
    accountLinesZh: string[];
  }[];
};

/** Fills missing keys for older DB rows — does not overwrite explicit admin values. */
export function mergeGuestPublishedContent(raw: unknown): SgContentPayload {
  const base = SG_DEFAULT_CONTENT;
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const gallery =
    Array.isArray(o.gallery) && o.gallery.length > 0
      ? (o.gallery as SgContentPayload["gallery"])
      : base.gallery.map((g) => ({ ...g }));
  const banks =
    Array.isArray(o.banks) && o.banks.length > 0
      ? (o.banks as SgContentPayload["banks"])
      : base.banks.map((b) => ({
          ...b,
          accountLinesEn: [...b.accountLinesEn],
          accountLinesZh: [...b.accountLinesZh],
        }));
  const rate =
    typeof o.rateMopPerPerson === "number" && o.rateMopPerPerson > 0
      ? o.rateMopPerPerson
      : base.rateMopPerPerson;
  return {
    venueName: typeof o.venueName === "string" ? o.venueName : base.venueName,
    locationText: typeof o.locationText === "string" ? o.locationText : base.locationText,
    descriptionText: typeof o.descriptionText === "string" ? o.descriptionText : base.descriptionText,
    rateMopPerPerson: rate,
    gallery,
    banks,
  };
}