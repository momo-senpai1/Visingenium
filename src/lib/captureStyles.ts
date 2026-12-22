/** Options that keep html-to-image fast on pages with thousands of elements (formulas). */

/** set as attributes or inline by the drawings, possibly with a CSS variable as value */
const DRAWING = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'color', 'font-family', 'font-size', 'font-style', 'font-weight', 'text-anchor', 'dominant-baseline', 'baseline-shift', 'paint-order', 'vector-effect', 'background-color', 'transform', 'transform-origin'];

/** every property that some style sheet sets; all others have their default value anyway */
function usedProperties(): string[] {
  const out = new Set(DRAWING);
  const visit = (rules: CSSRuleList) => {
    for (const r of rules) {
      const style = (r as Partial<CSSStyleRule>).style;
      if (style && !(r instanceof CSSFontFaceRule)) for (const p of style) if (!p.startsWith('--')) out.add(p);
      const inner = (r as Partial<CSSGroupingRule>).cssRules;
      if (inner) visit(inner);
    }
  };
  for (const s of document.styleSheets) {
    try {
      visit(s.cssRules);
    } catch {
      /* a style sheet of a browser extension: not readable, not ours */
    }
  }
  // in the browser's order, and without names it does not know
  return [...getComputedStyle(document.documentElement)].filter((p) => out.has(p));
}

/** the theme colours (--plant-…, --sig-…, --viz-…) with their present values, as a style sheet */
function themeVariables(): string {
  const names = new Set<string>();
  for (const s of document.styleSheets) {
    try {
      for (const m of [...s.cssRules].map((r) => r.cssText).join('\n').matchAll(/(--(?:plant|sig|viz)-[\w-]+|--white)\s*:/g)) names.add(m[1]!);
    } catch {
      /* not readable, see above */
    }
  }
  const now = getComputedStyle(document.documentElement);
  return `:root{${[...names].map((n) => `${n}:${now.getPropertyValue(n)}`).join(';')}}`;
}

/** the rules of the utility classes that colour shapes and set text inside drawings (fill-…, stroke-…, text-…, font-…) */
function drawingClasses(): string {
  const out: string[] = [];
  for (const s of document.styleSheets) {
    try {
      for (const r of s.cssRules) if (r instanceof CSSStyleRule && /^\.(fill|stroke|text|font)-[^\s:>+~,]+$/.test(r.selectorText.replace(/\\./g, '_'))) out.push(r.cssText);
    } catch {
      /* not readable, see above */
    }
  }
  return out.join('\n');
}

const files = new Map<string, Promise<string>>();
const dataUrl = (url: string) => {
  let f = files.get(url);
  if (!f) {
    f = fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`${r.status} ${url}`))))
      .then(
        (b) =>
          new Promise<string>((done, fail) => {
            const r = new FileReader();
            r.onload = () => done(r.result as string);
            r.onerror = () => fail(r.error);
            r.readAsDataURL(b);
          }),
      );
    // a failed download is tried again with the next picture
    f.catch(() => files.delete(url));
    files.set(url, f);
  }
  return f;
};

/** the font faces the page has loaded, as @font-face rules with the font files inside */
async function loadedFonts(): Promise<string> {
  await document.fonts.ready;
  const key = (family: string, weight: string, style: string, range: string) => [family.replace(/["']/g, ''), weight.replace('normal', '400').replace('bold', '700'), style, range.replace(/\s/g, '').toUpperCase()].join('|');
  const loaded = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => key(f.family, f.weight, f.style, f.unicodeRange)));
  const rules: Promise<string>[] = [];
  for (const s of document.styleSheets) {
    let list: CSSRule[] = [];
    try {
      list = [...s.cssRules];
    } catch {
      /* not readable, see above */
    }
    for (const r of list) {
      if (!(r instanceof CSSFontFaceRule)) continue;
      const v = (p: string) => r.style.getPropertyValue(p);
      const range = v('unicode-range') || 'U+0-10FFFF';
      if (!loaded.has(key(v('font-family'), v('font-weight') || '400', v('font-style') || 'normal', range))) continue;
      const src = /url\(["']?([^"')]+)["']?\)\s*format\(["']?woff2/.exec(v('src'))?.[1];
      if (!src) continue;
      rules.push(
        dataUrl(new URL(src, s.href ?? document.baseURI).href).then(
          (d) => `@font-face{font-family:${v('font-family')};font-weight:${v('font-weight') || 400};font-style:${v('font-style') || 'normal'};unicode-range:${range};src:url(${d}) format("woff2")}`,
        ),
      );
    }
  }
  return (await Promise.all(rules)).join('\n');
}

/**
 * html-to-image keeps the first property list it gets for all later pictures, so every caller uses this one.
 * It copies no styles into drawings (SVG); their colours come from the theme variables and utility classes,
 * which are therefore added to the font style sheet. The hidden MathML copy of each formula is left out.
 */
export async function captureOptions() {
  return {
    includeStyleProperties: usedProperties(),
    filter: (n: Node) => !(n instanceof Element && n.classList.contains('katex-mathml')),
    fontEmbedCSS: `${await loadedFonts()}\n${themeVariables()}\n${drawingClasses()}`,
  };
}
