import { BadRequestException } from "@nestjs/common";
import sharp from "sharp";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_EDGE_PX = 1280;
const JPEG_QUALITY = 70;

function isHeic(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  const major = buf.subarray(4, 8).toString("ascii");
  const minor = buf.subarray(8, 12).toString("ascii");
  return major === "ftyp" && /heic|heix|hevc|mif1/i.test(minor);
}

/** ponytail: magic-byte sniff only — sufficient for guest upload trust boundary */
export function validatePaymentProofBuffer(buf: Buffer): { mime: string } {
  if (!buf?.length) throw new BadRequestException("Image file is required");
  if (buf.length > MAX_BYTES) throw new BadRequestException("Image must be 5MB or smaller");
  if (isHeic(buf)) {
    throw new BadRequestException(
      "HEIC photos are not supported. Please save as JPEG or PNG (iPhone: Photos → Share → Save as JPEG), or take a screenshot.",
    );
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg" };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { mime: "image/png" };
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp" };
  }
  throw new BadRequestException("Only JPEG, PNG, and WebP images are accepted");
}

/** Validate upload, then compress for storage when it shrinks the payload. */
export async function preparePaymentProofForStorage(buf: Buffer): Promise<{ mime: string; data: Buffer }> {
  const { mime: originalMime } = validatePaymentProofBuffer(buf);
  let compressed: Buffer;
  try {
    compressed = await sharp(buf)
      .rotate()
      .resize(MAX_EDGE_PX, MAX_EDGE_PX, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: JPEG_QUALITY })
      .toBuffer();
  } catch {
    throw new BadRequestException("Only JPEG, PNG, and WebP images are accepted");
  }
  if (compressed.length < buf.length) {
    return { mime: "image/jpeg", data: compressed };
  }
  return { mime: originalMime, data: buf };
}

void (function paymentProofUtilSelfCheck() {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (validatePaymentProofBuffer(png).mime !== "image/png") throw new Error("paymentProofUtilSelfCheck");
})();