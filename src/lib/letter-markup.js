/**
 * Mise en forme légère du texte des courriers :
 *   **gras**   *italique*   ==surligné==
 * Les marques peuvent s'imbriquer (ex. **gras et ==surligné==**).
 * Une marque sans fermeture reste affichée telle quelle.
 */
const PATTERN =
  /\*\*(?=\S)([\s\S]*?\S)\*\*(?!\*)|==(?=\S)([\s\S]*?\S)==|(?<![\w*])\*(?=[^\s*])([\s\S]*?[^\s*])\*(?![\w*])/

export const MARKS = {
  bold: { open: "**", close: "**" },
  italic: { open: "*", close: "*" },
  highlight: { open: "==", close: "==" },
}

/** Découpe un texte en segments { text, bold, italic, highlight }. */
export function parseMarkup(text, style = {}) {
  const segments = []
  let rest = text ?? ""
  while (rest) {
    const match = PATTERN.exec(rest)
    if (!match) {
      segments.push({ ...style, text: rest })
      break
    }
    if (match.index > 0)
      segments.push({ ...style, text: rest.slice(0, match.index) })
    const [, bold, highlight, italic] = match
    if (bold !== undefined)
      segments.push(...parseMarkup(bold, { ...style, bold: true }))
    else if (highlight !== undefined)
      segments.push(...parseMarkup(highlight, { ...style, highlight: true }))
    else segments.push(...parseMarkup(italic, { ...style, italic: true }))
    rest = rest.slice(match.index + match[0].length)
  }
  return segments
}

/** Paragraphes séparés par une ligne vide ; les retours simples sont gardés. */
export function splitParagraphs(text) {
  return (text ?? "")
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}
