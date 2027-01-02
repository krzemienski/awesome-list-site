// jsPDF's built-in fonts can draw only Windows-1252. One character outside it
// makes jsPDF write the whole line in another encoding, which prints as spaced
// garbage running off the page.
const DRAWABLE = /^[\t\n\r\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]$/;

const SPELLINGS: Record<string, string> = {
  "→": "->",
  "←": "<-",
  "↔": "<->",
  "⇒": "=>",
  "≥": ">=",
  "≤": "<=",
  "、": ", ",
  "。": ". ",
};

// A private-use character stands for "unsupported" until runs are collapsed.
const UNSUPPORTED = "\uE000";
const INVISIBLE = /[\p{Extended_Pictographic}\p{Mn}\p{Cf}]/u;

/** The text as the PDF can show it; a run of unsupported letters becomes "[?]". */
export function pdfSafeText(text: string): string {
  const spelled = Array.from(text.normalize("NFC"), (char) => {
    if (DRAWABLE.test(char)) return char;
    if (SPELLINGS[char]) return SPELLINGS[char];
    // Full-width punctuation, ligatures and the various spaces have plain forms.
    const plain = char.normalize("NFKC");
    if (Array.from(plain).every((c) => DRAWABLE.test(c))) return plain;
    return INVISIBLE.test(char) ? "" : UNSUPPORTED;
  }).join("");
  return spelled.replace(/\uE000+/g, "[?]");
}
