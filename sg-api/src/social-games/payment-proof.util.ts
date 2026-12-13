import { BadRequestException } from "@nestjs/common";

const MAX_BYTES = 5 * 1024 * 1024;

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

void (function paymentProofUtilSelfCheck() {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (validatePaymentProofBuffer(png).mime !== "image/png") throw new Error("paymentProofUtilSelfCheck");
})();