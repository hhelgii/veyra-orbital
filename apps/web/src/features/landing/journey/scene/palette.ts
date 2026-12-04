/** sRGB channels in 0–1, used directly by the scene's shaders. */
export type Rgb = [number, number, number];

export interface ScenePalette {
  void: Rgb;
  hull: Rgb;
  ivory: Rgb;
  atmosphere: Rgb;
  nebula: Rgb;
  solar: Rgb;
  solarBright: Rgb;
}

const TOKENS: Record<keyof ScenePalette, string> = {
  void: '--color-void',
  hull: '--color-hull',
  ivory: '--color-ivory',
  atmosphere: '--color-atmosphere',
  nebula: '--color-nebula',
  solar: '--color-solar',
  solarBright: '--color-solar-bright',
};

function parseHex(value: string): Rgb | null {
  const match = /^#([0-9a-f]{6})$/i.exec(value.trim());
  if (!match?.[1]) return null;
  const n = Number.parseInt(match[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Reads the brand colours from the design tokens in globals.css, so the scene
 * always matches the palette. Returns null if a token is missing or not a
 * plain hex value (the caller then falls back to the SVG diagram).
 */
export function readScenePalette(root: Element = document.documentElement): ScenePalette | null {
  const style = getComputedStyle(root);
  const palette: Partial<ScenePalette> = {};
  for (const key of Object.keys(TOKENS) as Array<keyof ScenePalette>) {
    const rgb = parseHex(style.getPropertyValue(TOKENS[key]));
    if (!rgb) return null;
    palette[key] = rgb;
  }
  return palette as ScenePalette;
}
