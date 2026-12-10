export const SOCIAL_GAMES_RATE_MOP = 70;

export function socialGamesAmountMop(headcount: number): number {
  return headcount * SOCIAL_GAMES_RATE_MOP;
}

// ponytail: module self-check — upgrade path: unit test file if pricing rules grow
if (import.meta.env.DEV) {
  const ok = socialGamesAmountMop(1) === 70 && socialGamesAmountMop(3) === 210;
  if (!ok) throw new Error("social-games pricing self-check failed");
}