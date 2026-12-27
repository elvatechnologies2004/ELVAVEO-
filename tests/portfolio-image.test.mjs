import test from "node:test";
import assert from "node:assert/strict";
import { getPortfolioImageType, isValidPortfolioImage } from "../lib/portfolioImages.ts";

function avifFile(brand = "avif") {
  const bytes = Buffer.alloc(24);
  bytes.writeUInt32BE(bytes.length, 0);
  bytes.write("ftyp", 4, "ascii");
  bytes.write(brand, 8, "ascii");
  bytes.writeUInt32BE(0, 12);
  bytes.write("mif1", 16, "ascii");
  bytes.write("avif", 20, "ascii");
  return bytes;
}

test("portfolio upload accepts valid AVIF brands and uses an AVIF storage extension", () => {
  const imageType = getPortfolioImageType("image/avif");
  assert.equal(imageType?.extension, "avif");
  assert.equal(isValidPortfolioImage("image/avif", avifFile()), true);
  assert.equal(isValidPortfolioImage("image/avif", avifFile("avis")), true);
});

test("portfolio upload rejects malformed AVIF containers and mismatched MIME types", () => {
  const malformed = avifFile();
  malformed.write("xxxx", 4, "ascii");
  assert.equal(isValidPortfolioImage("image/avif", malformed), false);
  assert.equal(isValidPortfolioImage("image/avif", Buffer.from("not an image")), false);
  assert.equal(isValidPortfolioImage("image/png", avifFile()), false);
});
