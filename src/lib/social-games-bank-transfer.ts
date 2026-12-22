/** Guest bank-transfer options (MPay + BOC 中銀 FPS). Icons may still be placeholders. */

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
    labelEn: "BOC 中銀 (Bank of China)",
    labelZh: "BOC 中銀",
    iconSrc: "images/sg-bank-second-placeholder.svg",
    accountLinesZh: [
      "BOLD FPS ID",
      "MOP FPS ID：15084676",
      "HKD FPS ID：9813672902",
      "請使用過數易（FPS）轉帳至以上 FPS ID。",
      "轉帳時請備註訂單電話號碼。",
    ],
    accountLinesEn: [
      "BOLD FPS ID",
      "MOP FPS ID: 15084676",
      "HKD FPS ID: 9813672902",
      "Please transfer via 過數易 (FPS — Faster Payment System) to the FPS IDs above.",
      "Include your order phone number in the transfer note.",
    ],
  },
] as const;

export function findSgBank(id: SgBankId | null): SgBankOption | undefined {
  if (!id) return undefined;
  return SG_BANK_OPTIONS.find((b) => b.id === id);
}