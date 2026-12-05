import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

const { hasRealPhotos, isPlaceholderImage } = await import("@/lib/data");

describe("hasRealPhotos", () => {
  it("treats stock photo hosts as placeholders", () => {
    expect(isPlaceholderImage("https://picsum.photos/id/10/1600/900")).toBe(true);
    expect(isPlaceholderImage("https://a0.muscache.com/im/pictures/x.jpg")).toBe(false);
    expect(isPlaceholderImage("/images/hotels/casa-yahua/suite-1/a.jpg")).toBe(false);
  });

  it("hides hotels whose rooms only have stock or no photos", () => {
    expect(hasRealPhotos({ listings: [] })).toBe(false);
    expect(hasRealPhotos({ listings: [{ images: [] }] })).toBe(false);
    expect(hasRealPhotos({ listings: [{ images: [{ url: "https://picsum.photos/id/1/10/10" }] }] })).toBe(false);
    expect(
      hasRealPhotos({
        listings: [
          { images: [{ url: "https://picsum.photos/id/1/10/10" }] },
          { images: [{ url: "https://a0.muscache.com/im/pictures/x.jpg" }] },
        ],
      })
    ).toBe(true);
  });
});
