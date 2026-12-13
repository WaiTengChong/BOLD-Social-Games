const MAX_BYTES = 5 * 1024 * 1024;

export type SgPaymentProofValidateResult =
  | { ok: true; mime: "image/jpeg" | "image/png" | "image/webp" }
  | { ok: false; errorKey: "socialGames.proof.errorHeic" | "socialGames.proof.errorType" | "socialGames.proof.errorSize" | "socialGames.proof.errorEmpty" };

async function sniffMime(file: File): Promise<SgPaymentProofValidateResult> {
  if (!file.size) return { ok: false, errorKey: "socialGames.proof.errorEmpty" };
  if (file.size > MAX_BYTES) return { ok: false, errorKey: "socialGames.proof.errorSize" };
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (head.length >= 12) {
    const brand = String.fromCharCode(...head.subarray(4, 12));
    if (brand.startsWith("ftyp") && /heic|heix|hevc|mif1/i.test(String.fromCharCode(...head.subarray(8, 12)))) {
      return { ok: false, errorKey: "socialGames.proof.errorHeic" };
    }
  }
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { ok: true, mime: "image/jpeg" };
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return { ok: true, mime: "image/png" };
  const riff = String.fromCharCode(...head.subarray(0, 4));
  const webp = String.fromCharCode(...head.subarray(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return { ok: true, mime: "image/webp" };
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "heic" || ext === "heif") return { ok: false, errorKey: "socialGames.proof.errorHeic" };
  return { ok: false, errorKey: "socialGames.proof.errorType" };
}

export async function sgValidatePaymentProofFile(file: File): Promise<SgPaymentProofValidateResult> {
  return sniffMime(file);
}