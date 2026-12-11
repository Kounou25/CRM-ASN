/** Montant en toutes lettres, en français (ex. 50 000 → « cinquante mille »). */

const UNITS = [
  "zéro",
  "un",
  "deux",
  "trois",
  "quatre",
  "cinq",
  "six",
  "sept",
  "huit",
  "neuf",
  "dix",
  "onze",
  "douze",
  "treize",
  "quatorze",
  "quinze",
  "seize",
  "dix-sept",
  "dix-huit",
  "dix-neuf",
]
const TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"]

function belowHundred(n) {
  if (n < 20) return UNITS[n]
  if (n < 70) {
    const tens = TENS[Math.floor(n / 10)]
    const unit = n % 10
    if (unit === 0) return tens
    return unit === 1 ? `${tens} et un` : `${tens}-${UNITS[unit]}`
  }
  if (n < 80) return n === 71 ? "soixante et onze" : `soixante-${UNITS[n - 60]}`
  if (n === 80) return "quatre-vingts"
  return `quatre-vingt-${UNITS[n - 80]}`
}

/** 0 à 999 ; `final` : le groupe termine le nombre (accord de « cent(s) »). */
function belowThousand(n, final) {
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  let words = ""
  if (hundreds === 1) words = "cent"
  else if (hundreds > 1)
    words = `${UNITS[hundreds]} cent${rest === 0 && final ? "s" : ""}`
  if (rest > 0) {
    let tail = belowHundred(rest)
    // « quatre-vingts » perd son s devant « mille ».
    if (!final && rest === 80) tail = "quatre-vingt"
    words = words ? `${words} ${tail}` : tail
  }
  return words
}

export function amountInWords(value) {
  let n = Math.round(Math.abs(Number(value) || 0))
  if (n === 0) return "zéro"
  const parts = []
  const scales = [
    [1_000_000_000, "milliard"],
    [1_000_000, "million"],
  ]
  for (const [size, name] of scales) {
    const count = Math.floor(n / size)
    if (count > 0) {
      parts.push(`${belowThousand(count, true)} ${name}${count > 1 ? "s" : ""}`)
      n %= size
    }
  }
  const thousands = Math.floor(n / 1000)
  if (thousands > 0) {
    parts.push(
      thousands === 1 ? "mille" : `${belowThousand(thousands, false)} mille`,
    )
    n %= 1000
  }
  if (n > 0) parts.push(belowThousand(n, true))
  return parts.join(" ")
}
