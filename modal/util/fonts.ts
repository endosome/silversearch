/**
 * SilverBullet 3 declares its fonts only in the main document: the bundled
 * faces (Inter, iA-Mono, Lora) in its core stylesheet, and the fonts the theme
 * and the space choose (`--ui-font`, `--editor-monospace-font`, their faces)
 * in a `#sb-fonts` style element. A panel iframe gets the theme and the space
 * styles, but none of these, so the modal fell back to a system font.
 *
 * This copies the main document's `@font-face` rules, with their URLs made
 * absolute, and its `#sb-fonts` sheet into the panel. A browser downloads a
 * face only when text uses it, and from its cache after the main document did.
 */

const STYLE_ID = "silversearch-fonts";
const HOST_FONTS_ID = "sb-fonts";

/** Faces to use when the main document can't be read (SilverBullet's own files). */
const FALLBACK_FACES: [file: string, style: string][] = [
    [".client/InterVariable.woff2", "normal"],
    [".client/InterVariable-Italic.woff2", "italic"],
];

/** `url(...)` in a rule, made absolute against the stylesheet it came from. */
export function absoluteUrls(cssText: string, base: string): string {
    return cssText.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/g, (match, _quote: string, url: string) => {
        try {
            return `url(${JSON.stringify(new URL(url, base).href)})`;
        } catch {
            return match;
        }
    });
}

function collectFaces(rules: CSSRuleList, base: string, out: string[]) {
    for (const rule of Array.from(rules)) {
        if (rule.constructor.name === "CSSFontFaceRule" || rule.cssText.startsWith("@font-face")) {
            out.push(absoluteUrls(rule.cssText, base));
        } else if ("cssRules" in rule &&
            (rule.cssText.startsWith("@media") || rule.cssText.startsWith("@supports") || rule.cssText.startsWith("@layer"))) {
            // Faces inside a condition are copied unconditionally: rare, and better than none
            collectFaces((rule as CSSGroupingRule).cssRules, base, out);
        }
    }
}

function hostFontCss(host: Document): string {
    const faces: string[] = [];
    for (const sheet of Array.from(host.styleSheets)) {
        const owner = sheet.ownerNode as Element | null;
        if (owner?.id === HOST_FONTS_ID) continue;
        let rules: CSSRuleList;
        try {
            rules = sheet.cssRules;
        } catch {
            // A cross-origin sheet without CORS can't be read
            continue;
        }
        collectFaces(rules, sheet.href ?? host.baseURI, faces);
    }
    // Faces first; the theme's and space's choices come after and win
    const chosen = host.getElementById(HOST_FONTS_ID)?.textContent ?? "";
    return [...faces, absoluteUrls(chosen, host.baseURI)].join("\n");
}

function fallbackFontCss(doc: Document): string {
    return FALLBACK_FACES.map(([file, style]) =>
        `@font-face{font-family:"Inter";src:url(${JSON.stringify(new URL(file, doc.baseURI).href)}) format("woff2");font-weight:100 900;font-style:${style}}`
    ).join("\n");
}

function hostDocument(): Document | null {
    try {
        if (window.parent === window) return null;
        // Throws when the panel is not same-origin with SilverBullet
        return window.parent.document;
    } catch {
        return null;
    }
}

/** Puts SilverBullet's fonts into this panel; replaces what an earlier call put there. */
export function adoptHostFonts(doc: Document = document): void {
    const host = hostDocument();
    let css = host ? hostFontCss(host) : "";
    if (!css.includes("@font-face")) css = fallbackFontCss(doc) + "\n" + css;

    let style = doc.getElementById(STYLE_ID);
    if (!style) {
        style = doc.createElement("style");
        style.id = STYLE_ID;
        // In the head: the panel's own, theme and space styles (in the body) come later and win
        doc.head.append(style);
    }
    style.textContent = css;
}
