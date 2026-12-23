/** Strip legacy demo/UAT venue copy from API content (display only; DB unchanged until staff saves). */
export function sgSanitizeLocationText(value: string | undefined): string {
  if (!value?.trim()) return value ?? "";
  let text = value.trim();
  text = text.replace(/\s*—\s*demo venue copy for UAT\.?$/i, "");
  text = text.replace(/\s*—\s*static demo copy for owner walkthrough\.?$/i, "");
  text = text.replace(/\s*—\s*demo\s+.*\bUAT\b\.?$/i, "");
  return text.trim();
}

export function sgSanitizePublishedContent<T extends { locationText?: string }>(content: T | null | undefined): T | null | undefined {
  if (!content?.locationText) return content;
  return { ...content, locationText: sgSanitizeLocationText(content.locationText) };
}

void (function sgSanitizeLocationTextSelfCheck() {
  const out = sgSanitizeLocationText("Lisboeta Macau — demo venue copy for UAT");
  if (out !== "Lisboeta Macau") throw new Error(`sgSanitizeLocationTextSelfCheck: ${out}`);
})();