/** Shared Social Games surface classes (guest + admin). */

export const SG_BODY = "sg-font-body font-sans text-body-md font-light";
export const SG_LABEL = "sg-font-body font-sans text-label-sm uppercase tracking-wide text-on-surface-variant";
export const SG_CTA =
  "sg-cta bg-primary px-6 py-4 font-display text-headline-sm uppercase tracking-widest text-on-primary";
export const SG_CTA_OUTLINE =
  "border border-outline-variant/60 bg-surface px-6 py-4 font-display text-headline-sm uppercase tracking-widest text-on-surface";
export const SG_INPUT = `w-full min-w-0 border border-outline-variant/60 bg-surface px-4 py-3 ${SG_BODY} outline-none focus:border-primary`;
export const SG_PANEL = "border border-outline-variant/40 bg-surface-container-lowest p-margin-mobile md:p-8";
/** Min ~44px touch height for admin controls */
export const SG_TOUCH = "min-h-11 px-4 py-3";