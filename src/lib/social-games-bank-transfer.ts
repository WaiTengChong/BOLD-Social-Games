/** Guest bank-transfer options (BOC Macau FPS + MPay). */

export type SgBankId = "mpay" | "bank_placeholder";

export type SgAccountLine = {
  textZh: string;
  textEn: string;
  /** Larger, bold line (BOC MOP/HKD FPS IDs). */
  emphasize?: boolean;
  /** When set, guest can copy this value (digits only, not the label). */
  copyValue?: string;
};

export type SgBankOption = {
  id: SgBankId;
  labelEn: string;
  labelZh: string;
  iconSrc: string;
  accountLines: readonly SgAccountLine[];
};

export const SG_BANK_OPTIONS: readonly SgBankOption[] = [
  {
    id: "bank_placeholder",
    labelEn: "BOC Macau",
    labelZh: "中銀澳門",
    iconSrc: "images/boc-macau.png",
    accountLines: [
      { textZh: "BOLD FPS ID", textEn: "BOLD FPS ID" },
      {
        textZh: "MOP FPS ID：15084676",
        textEn: "MOP FPS ID: 15084676",
        emphasize: true,
        copyValue: "15084676",
      },
      {
        textZh: "HKD FPS ID：9813672902",
        textEn: "HKD FPS ID: 9813672902",
        emphasize: true,
        copyValue: "9813672902",
      },
      {
        textZh: "請使用過數易（FPS）轉帳至以上 FPS ID。",
        textEn:
          "Please transfer via 過數易 (FPS — Faster Payment System) to the FPS IDs above.",
      },
      {
        textZh: "轉帳時請備註訂單電話號碼。",
        textEn: "Include your order phone number in the transfer note.",
      },
    ],
  },
  {
    id: "mpay",
    labelEn: "MPay",
    labelZh: "MPay",
    iconSrc: "images/mpay.png",
    accountLines: [
      {
        textZh: "收款戶口（示範）：MPay · 戶名 BOLD SOCIAL GAMES",
        textEn: "Transfer account (placeholder): MPay · BOLD SOCIAL GAMES",
      },
      {
        textZh: "帳號：0000 0000 0000（待 Tony 提供）",
        textEn: "Account no.: 0000 0000 0000 (pending from Tony)",
      },
      {
        textZh: "轉帳時請備註訂單電話號碼。",
        textEn: "Include your order phone number in the transfer note.",
      },
    ],
  },
] as const;

export function findSgBank(id: SgBankId | null): SgBankOption | undefined {
  if (!id) return undefined;
  return SG_BANK_OPTIONS.find((b) => b.id === id);
}