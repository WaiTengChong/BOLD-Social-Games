/** Demo inventory for Social Games booking on GitHub Pages (no backend). */

export const SOCIAL_GAMES_SESSION_CAPACITY = 8;

/** Fixed booked count for every demo session in this cut (AC-3 / AC-4). */
export const SOCIAL_GAMES_DEMO_BOOKED_SEATS = 3;

export function socialGamesRemainingSeats(booked = SOCIAL_GAMES_DEMO_BOOKED_SEATS): number {
  return SOCIAL_GAMES_SESSION_CAPACITY - booked;
}

export type SocialGamesDemoSlot = {
  id: string;
  /** Calendar date for success/payment copy (YYYY-MM-DD). */
  dateIso: string;
  /** Start time in 24h HH:mm. */
  time24: string;
};

/**
 * Fixed upcoming demo sessions (documented in the cut PR).
 * ponytail: static list until real inventory ships.
 */
export const SOCIAL_GAMES_DEMO_SLOTS: readonly SocialGamesDemoSlot[] = [
  { id: "2026-12-06-10", dateIso: "2026-12-06", time24: "10:00" },
  { id: "2026-12-06-14", dateIso: "2026-12-06", time24: "14:00" },
  { id: "2026-12-07-11", dateIso: "2026-12-07", time24: "11:00" },
  { id: "2026-12-07-16", dateIso: "2026-12-07", time24: "16:00" },
  { id: "2026-12-13-10", dateIso: "2026-12-13", time24: "10:00" },
  { id: "2026-12-14-15", dateIso: "2026-12-14", time24: "15:00" },
] as const;

export function findDemoSlot(id: string | null): SocialGamesDemoSlot | undefined {
  if (!id) return undefined;
  return SOCIAL_GAMES_DEMO_SLOTS.find((s) => s.id === id);
}

function selfCheck(): void {
  const ok =
    SOCIAL_GAMES_DEMO_SLOTS.length >= 3 &&
    socialGamesRemainingSeats() === 5 &&
    findDemoSlot("2026-12-06-10")?.time24 === "10:00";
  if (!ok) throw new Error("social-games-demo-slots self-check failed");
}

selfCheck();