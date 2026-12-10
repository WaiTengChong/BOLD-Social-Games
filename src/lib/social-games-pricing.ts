export function socialGamesAmountMop(headcount: number, rateMopPerPerson: number): number {
  return headcount * rateMopPerPerson;
}

// ponytail: module self-check — upgrade path: unit test file if pricing rules grow
if (import.meta.env.DEV) {
  const ok = socialGamesAmountMop(1, 70) === 70 && socialGamesAmountMop(3, 70) === 210;
  if (!ok) throw new Error("social-games pricing self-check failed");
}