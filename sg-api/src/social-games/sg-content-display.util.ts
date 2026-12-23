/** Strip legacy demo/UAT venue copy from stored content without changing the database. */
export function sgSanitizeLocationText(value: unknown): unknown {
  if (typeof value !== "string" || !value.trim()) return value;
  let text = value.trim();
  text = text.replace(/\s*—\s*demo venue copy for UAT\.?$/i, "");
  text = text.replace(/\s*—\s*static demo copy for owner walkthrough\.?$/i, "");
  text = text.replace(/\s*—\s*demo\s+.*\bUAT\b\.?$/i, "");
  return text.trim();
}

export function sgSanitizeContentPayload<T extends Record<string, unknown>>(payload: T): T {
  if (!payload || typeof payload !== "object") return payload;
  if (!("locationText" in payload)) return payload;
  return { ...payload, locationText: sgSanitizeLocationText(payload.locationText) as string };
}

export function sgSanitizeLocationTextSelfCheck(): void {
  const raw = "Lisboeta Macau — demo venue copy for UAT";
  if (sgSanitizeLocationText(raw) !== "Lisboeta Macau") {
    throw new Error(`sanitize failed: ${String(sgSanitizeLocationText(raw))}`);
  }
  if (sgSanitizeLocationText("Lisboeta Macau") !== "Lisboeta Macau") throw new Error("sanitize plain");
}