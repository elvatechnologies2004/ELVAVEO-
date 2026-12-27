import test from "node:test";
import assert from "node:assert/strict";
import { portfolioProjectSchema } from "../lib/portfolioValidation.ts";

const mediaId = "12345678-1234-4234-8234-123456789abc";
const baseProject = {
  title: "Example project",
  slug: "example-project",
  clientName: "Example client",
  categoryId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  media: [{
    id: mediaId,
    kind: "cover",
    storagePath: `assets/${mediaId}.jpg`,
    altText: "Project cover",
  }],
};

test("portfolio project accepts a draft with valid uploaded media", () => {
  assert.equal(portfolioProjectSchema.safeParse(baseProject).success, true);
});

test("portfolio validation rejects credential-bearing external URLs", () => {
  const result = portfolioProjectSchema.safeParse({
    ...baseProject,
    liveWebsiteUrl: "https://user:password@example.com",
  });
  assert.equal(result.success, false);
});

test("portfolio validation rejects completion dates before project start", () => {
  const result = portfolioProjectSchema.safeParse({
    ...baseProject,
    projectStartDate: "2025-02-01",
    completionDate: "2025-01-31",
  });
  assert.equal(result.success, false);
});

test("portfolio validation requires alternative text and client permission before publishing", () => {
  const result = portfolioProjectSchema.safeParse({
    ...baseProject,
    status: "published",
    media: [{ ...baseProject.media[0], altText: " " }],
  });
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.error.issues.some((issue) => issue.path.includes("altText")));
    assert.ok(result.error.issues.some((issue) => issue.path.includes("clientPermissionConfirmed")));
  }
});
