/** Tony will replace icons and account copy; placeholders only. */

export type SgBankId = "mpay" | "bank_placeholder";

export type SgBankOption = {
  id: SgBankId;
  labelEn: string;
  labelZh: string;
  iconSrc: string;
  accountLinesZh: string[];
  accountLinesEn: string[];
};

export const SG_BANK_OPTIONS: readonly SgBankOption[] = [
  {
    id: "mpay",
    labelEn: "MPay",
    labelZh: "MPay",
    iconSrc: "images/sg-bank-mpay-placeholder.svg",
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
    iconSrc: "images/sg-bank-second-placeholder.svg",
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
] as const;

export function findSgBank(id: SgBankId | null): SgBankOption | undefined {
  if (!id) return undefined;
  return SG_BANK_OPTIONS.find((b) => b.id === id);
}