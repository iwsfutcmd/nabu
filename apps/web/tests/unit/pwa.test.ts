/**
 * PWA readiness checks: web app manifest fields and icons, iOS/mobile standalone meta tags in
 * index.html, and safe-area inset handling in page.css.
 */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { webManifest } from "../../vite-manifest.ts";

const WEB = resolve(import.meta.dirname, "../..");
const PUBLIC = join(WEB, "public");

const pngDimensions = (path: string): { width: number; height: number } => {
  const bytes = readFileSync(path);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};

describe("PWA manifest and icons", () => {
  it("declares installable standalone metadata and relative URLs for root or subpath hosting", async () => {
    const manifest = await webManifest();
    // Leave `id` omitted so the W3C manifest spec defaults it to `start_url` (a relative `id`
    // resolves against the origin, not `start_url`'s path, colliding on subpath hosts like Pages).
    expect(manifest["id"]).toBeUndefined();
    expect(manifest["start_url"]).toBe("./");
    expect(manifest["scope"]).toBe("./");
    expect(manifest["display"]).toBe("standalone");
    expect(typeof manifest["name"]).toBe("string");
    expect(manifest["short_name"]).toBe(manifest["name"]);
    expect(manifest["categories"]).toEqual(["education"]);
    expect(manifest["background_color"]).toMatch(/^#[0-9a-f]{6}$/iu);
    expect(manifest["theme_color"]).toBe(manifest["background_color"]);
  });

  it("ships every manifest icon with valid sizes and separate any/maskable purposes", async () => {
    const manifest = await webManifest();
    const icons = manifest["icons"] as readonly { src: string; sizes: string; type: string; purpose?: string }[];
    expect(icons.some((i) => i.sizes === "192x192" && i.purpose === "any")).toBe(true);
    expect(icons.some((i) => i.sizes === "512x512" && i.purpose === "any")).toBe(true);
    expect(icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable")).toBe(true);
    for (const icon of icons) {
      expect(icon.purpose).not.toBe("any maskable");
      const file = join(PUBLIC, icon.src);
      expect(existsSync(file), icon.src).toBe(true);
      if (icon.type === "image/png") {
        const { width, height } = pngDimensions(file);
        expect(`${width}x${height}`).toBe(icon.sizes);
      }
    }
  });
});

describe("index.html and page.css PWA support", () => {
  const html = readFileSync(join(WEB, "index.html"), "utf8");

  it("includes iOS and mobile standalone meta tags, viewport-fit=cover, and 180x180 apple-touch-icon", () => {
    expect(html).toContain('content="width=device-width, initial-scale=1, viewport-fit=cover"');
    expect(html).toContain('<meta name="apple-mobile-web-app-capable" content="yes" />');
    expect(html).toContain('<meta name="mobile-web-app-capable" content="yes" />');
    expect(html).toContain('<meta name="apple-mobile-web-app-status-bar-style" content="default" />');
    expect(html).toContain('<meta name="apple-mobile-web-app-title" content="Nabu" />');
    expect(html).toContain('<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />');
    expect(html).toContain('data-theme-for="light"');
    expect(html).toContain('data-theme-for="dark"');
    expect(pngDimensions(join(PUBLIC, "icons/apple-touch-icon.png"))).toEqual({ width: 180, height: 180 });
  });

  it("clears safe-area insets with logical padding in page.css", () => {
    const css = readFileSync(join(WEB, "src/page.css"), "utf8");
    expect(css).toContain("env(safe-area-inset-top)");
    expect(css).toContain("env(safe-area-inset-bottom)");
    expect(css).toContain("env(safe-area-inset-left)");
    expect(css).toContain("env(safe-area-inset-right)");
  });
});
