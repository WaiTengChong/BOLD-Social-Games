import type { MessageKey } from "@/lib/i18n";

export const PHONE_DIAL_CODES = [
  { value: "852", labelKey: "phone.dial.852" as MessageKey },
  { value: "853", labelKey: "phone.dial.853" as MessageKey },
  { value: "86", labelKey: "phone.dial.86" as MessageKey },
] as const;

export const DEFAULT_DIAL_CODE = "852";

/** Social Games booking only: numeric option labels, default 853, order 853 → 852 → 86. */
export const SOCIAL_GAMES_PHONE_DIAL_CODES = ["853", "852", "86"] as const;
export const SOCIAL_GAMES_DEFAULT_DIAL_CODE = "853";

export type DialCode = (typeof PHONE_DIAL_CODES)[number]["value"];