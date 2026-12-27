import test from "node:test";
import assert from "node:assert/strict";
import { buildPortfolioHeroSlides } from "../lib/portfolioHeroSlides.ts";

function media(id, kind, storagePath, overrides = {}) {
  return {
    id,
    kind,
    storagePath,
    altText: "",
    sortOrder: 0,
    focalX: 50,
    focalY: 50,
    zoom: 1,
    url: `/api/portfolio/media/${id}`,
    ...overrides,
  };
}

test("hero slides order each cover before its gallery and preserve the projects' order", () => {
  const slides = buildPortfolioHeroSlides([
    {
      title: "First",
      media: [
        media("g2", "gallery", "assets/g2.png"),
        media("c1", "cover", "assets/c1.png"),
        media("g1", "gallery", "assets/g1.png"),
      ],
    },
    {
      title: "Second",
      media: [
        media("g3", "gallery", "assets/g3.png"),
        media("c2", "cover", "assets/c2.png"),
      ],
    },
  ]);

  assert.deepEqual(slides.map((slide) => slide.id), ["c1", "g2", "g1", "c2", "g3"]);
});

test("hero slides exclude non-gallery media, empty sources, and duplicate storage objects", () => {
  const slides = buildPortfolioHeroSlides([
    {
      title: "First",
      media: [
        media("cover", "cover", "assets/shared.png"),
        media("same-cover", "gallery", "assets/shared.png"),
        media("gallery", "gallery", "assets/gallery.png"),
        media("desktop", "desktop", "assets/desktop.png"),
        media("logo", "client_logo", "assets/logo.png"),
        media("video", "video", "assets/video.mp4"),
        media("empty", "gallery", "assets/empty.png", { url: "  " }),
      ],
    },
  ]);

  assert.deepEqual(slides.map((slide) => slide.id), ["cover", "gallery"]);
});

test("projects without an image source produce no slides", () => {
  assert.deepEqual(buildPortfolioHeroSlides([{ title: "No media", media: [] }]), []);
});
