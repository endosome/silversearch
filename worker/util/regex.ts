export function escapeRegExp(string: string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Firefox refuses a regular expression that holds a very long literal ("regexp too big", measured with one term of 50,000
// characters; 10,000 is fine), and a query matches indexed terms by prefix: searching "dasdas" matched a junk token of that
// length. Excerpts and highlighting only look at the first 100 matches of ordinary words, so terms beyond a sensible length
// and beyond a bounded number are left out.
export const MAX_REGEX_TERMS = 200;
export const MAX_REGEX_TERM_LENGTH = 100;
const FALLBACK_REGEX_TERMS = 20;

function build(strings: string[]): RegExp {
    // sort strings by decreasing length, so that longer strings are matched first
    const sorted = [...strings].sort((a, b) => b.length - a.length);

    const joined = `(${sorted
        .map(s => `\\b${escapeRegExp(s)}\\b|${escapeRegExp(s)}`)
        .join('|')})`;

    return new RegExp(`${joined}`, 'gui');
}

export function stringsToRegex(strings: string[]): RegExp {
    const unique = [...new Set(strings.filter(s => s && s.length <= MAX_REGEX_TERM_LENGTH))].slice(0, MAX_REGEX_TERMS);
    if (!unique.length) return /^$/g;

    try {
        return build(unique);
    } catch {
        // Still too big for this engine: fall back to the first few terms rather than failing the whole search.
        return build(unique.slice(0, FALLBACK_REGEX_TERMS));
    }
}
