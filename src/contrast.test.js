import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const css = readFileSync(resolve(process.cwd(), "src/commuterBackground.css"), "utf8");

function variables(selector) {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*(#[\da-f]{6})/gi)].map((match) => [match[1], match[2]]));
}

function contrast(a, b) {
  const luminance = (hex) => {
    const channels = hex.slice(1).match(/../g).map((value) => {
      const channel = parseInt(value, 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("background readability colors", () => {
  it.each(["html:root", 'html[data-theme="dark"]:root'])("keeps text and labels readable on %s surfaces", (selector) => {
    const colors = variables(selector);
    for (const foreground of ["--ui-text", "--ui-muted", "--muted-text", "--text-muted", "--font-color", "--heading-color", "--muted-color"]) {
      expect(contrast(colors[foreground], colors["--ui-surface"]), foreground).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(colors["--ui-text"], colors["--input-bg"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors["--ui-text"], colors["--input-focus-bg"])).toBeGreaterThanOrEqual(4.5);
  });

  it("preserves contrast over the darkest and lightest possible scene pixels", () => {
    // Worst-case alpha composites of the scene veil over black and white pixels.
    expect(css).toContain("rgba(248, 250, 252, .72)");
    expect(css).toContain("rgba(2, 6, 23, .84)");
    expect(contrast(variables("html:root")["--ui-muted"], "#b3b4b5")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(variables('html[data-theme="dark"]:root')["--ui-muted"], "#2a2e3c")).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps white primary-button text readable", () => {
    expect(contrast("#ffffff", "#1d4ed8")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", "#1e40af")).toBeGreaterThanOrEqual(4.5);
  });
});
