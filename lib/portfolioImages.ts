import { Buffer } from "node:buffer";

export interface PortfolioImageType {
  extension: string;
  signature: (bytes: Buffer) => boolean;
}

const imageTypes: Record<string, PortfolioImageType> = {
  "image/jpeg": {
    extension: "jpg",
    signature: (bytes) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  },
  "image/png": {
    extension: "png",
    signature: (bytes) =>
      bytes.length >= 8 &&
      bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  "image/webp": {
    extension: "webp",
    signature: (bytes) =>
      bytes.length >= 12 &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP",
  },
  "image/avif": {
    extension: "avif",
    signature: (bytes) => {
      if (bytes.length < 16 || bytes.toString("ascii", 4, 8) !== "ftyp") return false;
      const boxSize = bytes.readUInt32BE(0);
      if (boxSize < 16 || boxSize > bytes.length) return false;
      const brands = [bytes.toString("ascii", 8, 12)];
      for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
        brands.push(bytes.toString("ascii", offset, offset + 4));
      }
      return brands.includes("avif") || brands.includes("avis");
    },
  },
};

export function getPortfolioImageType(mime: string): PortfolioImageType | null {
  return imageTypes[mime] ?? null;
}

export function isValidPortfolioImage(mime: string, bytes: Buffer): boolean {
  return getPortfolioImageType(mime)?.signature(bytes) ?? false;
}
