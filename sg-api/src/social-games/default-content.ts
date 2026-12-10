/** Default published content — only applied on first DB seed when payloads are still `{}`. */
export const SG_DEFAULT_CONTENT = {
  venueNameEn: "Lisboeta Pickleball playground",
  venueNameZh: "Lisboeta Pickleball playground",
  locationTextEn: "Nostalgic Macau, R89 & R100",
  locationTextZh: "懷舊澳門區，R89 & R100",
  descriptionTextEn:
    "Book a social pickleball session with friends. Pay by bank transfer after you confirm your seats — we will match payment to your phone number.",
  descriptionTextZh: "",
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