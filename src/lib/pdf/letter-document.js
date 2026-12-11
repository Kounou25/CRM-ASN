import "server-only"

import {
  Document,
  Image,
  Page,
  Polygon,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer"

import { parseMarkup, splitParagraphs } from "@/lib/letter-markup"
import { POPPINS } from "./fonts"

// Couleurs du logo Africa Security (identiques au devis classique).
const BLUE_DARK = "#2f4a7a"
const BLUE = "#46669f"
const TEXT = "#111827"
const MUTED = "#4b5563"
const HIGHLIGHT = "#fde68a"

// Gabarit A4 en points.
const PAGE_WIDTH = 595.28
const PAGE_TOP = 44
const HEADER_HEIGHT = 112
const FOOTER_HEIGHT = 62

const styles = StyleSheet.create({
  page: {
    paddingTop: PAGE_TOP,
    paddingBottom: FOOTER_HEIGHT + 34,
    paddingHorizontal: 60,
    fontFamily: POPPINS,
    fontWeight: 400,
    fontSize: 9.5,
    color: TEXT,
    lineHeight: 1.65,
  },
  watermark: {
    position: "absolute",
    left: 127,
    top: 190,
    width: 340,
    height: 490,
    objectFit: "contain",
    opacity: 0.035,
  },
  // En-tête : bande bleue en biais à droite (inspirée des papiers à en-tête
  // d'entreprise actuels), logo et nom à gauche sur fond blanc.
  headerShape: {
    position: "absolute",
    top: 0,
    left: 0,
    width: PAGE_WIDTH,
    height: HEADER_HEIGHT,
  },
  headerContacts: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 230,
    height: HEADER_HEIGHT,
    paddingRight: 44,
    justifyContent: "center",
    alignItems: "flex-end",
  },
  contactRow: { alignItems: "flex-end", marginBottom: 4 },
  contactLabel: {
    fontWeight: 500,
    fontSize: 5.5,
    letterSpacing: 1.4,
    lineHeight: 1.3,
    color: "#ffffff",
    opacity: 0.6,
    textTransform: "uppercase",
  },
  contactValue: {
    fontWeight: 400,
    fontSize: 7.8,
    lineHeight: 1.35,
    color: "#ffffff",
    textAlign: "right",
  },
  header: {
    height: HEADER_HEIGHT,
    marginTop: -PAGE_TOP,
    flexDirection: "row",
    alignItems: "center",
    maxWidth: 250,
  },
  logo: { height: 62, width: 62, objectFit: "contain", marginRight: 12 },
  issuerName: {
    textTransform: "uppercase",
    fontWeight: 600,
    fontSize: 15,
    lineHeight: 1.15,
    letterSpacing: 0.4,
    color: BLUE_DARK,
  },
  issuerPlace: {
    marginTop: 3,
    fontWeight: 500,
    fontSize: 6.5,
    lineHeight: 1.2,
    letterSpacing: 1.8,
    color: BLUE,
    textTransform: "uppercase",
  },
  // Corps ----------------------------------------------------------------
  metaRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "flex-end",
    marginTop: 26,
  },
  date: { fontSize: 9.5, fontWeight: 400 },
  // Bloc destinataire, aligné à droite de la page.
  recipient: { marginTop: 18, marginLeft: 260 },
  recipientName: {
    fontWeight: 600,
    fontSize: 10.5,
    lineHeight: 1.4,
    color: BLUE_DARK,
  },
  recipientLines: { fontSize: 9, lineHeight: 1.5, opacity: 0.85 },
  subject: { marginTop: 28, flexDirection: "row" },
  subjectLabel: { fontWeight: 600, width: 44, color: BLUE },
  subjectText: { flex: 1, fontWeight: 600, color: TEXT },
  salutation: { marginTop: 20 },
  paragraph: { marginTop: 9, textAlign: "justify" },
  closing: { marginTop: 13, textAlign: "justify" },
  signature: { marginTop: 28, marginLeft: 260, alignItems: "center" },
  signatoryTitle: { fontWeight: 500, textAlign: "center" },
  signatoryName: {
    marginTop: 52,
    fontWeight: 600,
    color: BLUE_DARK,
    textAlign: "center",
  },
  // Pied de page : rappel de la bande en biais, à gauche.
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: FOOTER_HEIGHT,
  },
  footerShape: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: PAGE_WIDTH,
    height: FOOTER_HEIGHT,
  },
  footerBrand: {
    position: "absolute",
    left: 60,
    bottom: 14,
    height: FOOTER_HEIGHT - 26,
    justifyContent: "center",
  },
  footerName: {
    textTransform: "uppercase",
    letterSpacing: 0.6,
    fontWeight: 600,
    fontSize: 8.5,
    lineHeight: 1.3,
    color: "#ffffff",
  },
  footerPlace: {
    fontWeight: 400,
    fontSize: 6.5,
    lineHeight: 1.4,
    letterSpacing: 1.2,
    color: "#ffffff",
    opacity: 0.7,
    textTransform: "uppercase",
  },
  footerContacts: {
    position: "absolute",
    right: 60,
    // Zone à droite de la bande en biais : le texte passe à la ligne.
    width: PAGE_WIDTH - 330 - 60,
    bottom: 14,
    height: FOOTER_HEIGHT - 26,
    justifyContent: "center",
    alignItems: "flex-end",
  },
  footerText: {
    fontWeight: 400,
    fontSize: 6.8,
    textAlign: "right",
    lineHeight: 1.45,
    color: MUTED,
    opacity: 0.9,
  },
  footerStrong: { fontWeight: 500, color: BLUE_DARK },
  // Mise en forme du texte -------------------------------------------------
  bold: { fontWeight: 600 },
  italic: { fontStyle: "italic" },
  boldItalic: { fontWeight: 600, fontStyle: "italic" },
  highlight: { backgroundColor: HIGHLIGHT },
})

/** « 9 décembre 2026 » à partir d'une date AAAA-MM-JJ. */
function longDate(isoDate) {
  if (!isoDate) return ""
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`))
}

function Lines({ items, style }) {
  const lines = items.filter(Boolean)
  if (lines.length === 0) return null
  return (
    <View style={style}>
      {lines.map((text) => (
        <Text key={text}>{text}</Text>
      ))}
    </View>
  )
}

/** Texte avec **gras**, *italique* et ==surligné==. */
function Rich({ text, style }) {
  return (
    <Text style={style}>
      {parseMarkup(text).map((segment, index) => (
        <Text
          key={index}
          style={[
            segment.bold && segment.italic
              ? styles.boldItalic
              : segment.bold
                ? styles.bold
                : segment.italic
                  ? styles.italic
                  : null,
            segment.highlight ? styles.highlight : null,
          ].filter(Boolean)}
        >
          {segment.text}
        </Text>
      ))}
    </Text>
  )
}

export function LetterDocument({ letter, company, logo, watermark }) {
  const c = company ?? {}
  const companyName = c.name ?? "Africa Security"
  const companyPlace = [c.city, c.country].filter(Boolean).join(" · ")
  // Pied de page : l'adresse seule, la ville figure déjà sous le nom.
  const companyAddress = c.address
  const dateText = longDate(letter.letter_date)
  const contacts = [
    ["Adresse", [c.address, c.city].filter(Boolean).join(", ")],
    ["Téléphone", c.phone],
    ["Email", c.email],
  ].filter(([, value]) => value)

  return (
    <Document
      title={`Courrier ${letter.reference} - ${companyName}`}
      author={companyName}
      subject={letter.subject}
      language="fr"
    >
      <Page size="A4" style={styles.page}>
        {/* Filigrane : logo Africa Security en fond de page. */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        {watermark && <Image src={watermark} style={styles.watermark} fixed />}

        {/* En-tête (première page) */}
        <Svg
          style={styles.headerShape}
          viewBox={`0 0 ${PAGE_WIDTH} ${HEADER_HEIGHT}`}
        >
          <Polygon points="268,0 286,0 326,112 308,112" fill={BLUE} />
          <Polygon
            points={`296,0 ${PAGE_WIDTH},0 ${PAGE_WIDTH},112 336,112`}
            fill={BLUE_DARK}
          />
        </Svg>
        <View style={styles.headerContacts}>
          {contacts.map(([label, value]) => (
            <View key={label} style={styles.contactRow}>
              <Text style={styles.contactLabel}>{label}</Text>
              <Text style={styles.contactValue}>{value}</Text>
            </View>
          ))}
        </View>
        <View style={styles.header}>
          {/* Image du moteur PDF : pas d'attribut alt. */}
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          {logo && <Image src={logo} style={styles.logo} />}
          <View>
            <Text style={styles.issuerName}>{companyName}</Text>
            {companyPlace && (
              <Text style={styles.issuerPlace}>{companyPlace}</Text>
            )}
          </View>
        </View>

        {/* Corps */}
        <View style={styles.metaRow}>
          <Text style={styles.date}>
            {letter.place
              ? `${letter.place}, le ${dateText}`
              : `Le ${dateText}`}
          </Text>
        </View>

        <View style={styles.recipient}>
          <View>
            <Text style={styles.recipientName}>{letter.recipient_name}</Text>
            <Lines
              style={styles.recipientLines}
              items={[
                letter.recipient_contact &&
                  `À l'attention de ${letter.recipient_contact}`,
                letter.recipient_address,
              ]}
            />
          </View>
        </View>

        <View style={styles.subject}>
          <Text style={styles.subjectLabel}>Objet :</Text>
          <Text style={styles.subjectText}>{letter.subject}</Text>
        </View>

        {letter.salutation && (
          <Text style={styles.salutation}>{letter.salutation}</Text>
        )}
        {splitParagraphs(letter.body).map((text, index) => (
          <Rich key={index} text={text} style={styles.paragraph} />
        ))}
        {letter.closing && (
          <Rich text={letter.closing} style={styles.closing} />
        )}

        {(letter.signatory_name || letter.signatory_title) && (
          <View style={styles.signature} wrap={false}>
            {letter.signatory_title && (
              <Text style={styles.signatoryTitle}>
                {letter.signatory_title}
              </Text>
            )}
            {letter.signatory_name && (
              <Text style={styles.signatoryName}>{letter.signatory_name}</Text>
            )}
          </View>
        )}

        {/* Pied de page (toutes les pages) */}
        <View style={styles.footer} fixed>
          <Svg
            style={styles.footerShape}
            viewBox={`0 0 ${PAGE_WIDTH} ${FOOTER_HEIGHT}`}
          >
            <Rect
              x={0}
              y={FOOTER_HEIGHT - 5}
              width={PAGE_WIDTH}
              height={5}
              fill={BLUE_DARK}
            />
            <Polygon points="0,12 262,12 280,62 0,62" fill={BLUE_DARK} />
            <Polygon points="272,12 290,12 308,62 290,62" fill={BLUE} />
          </Svg>
          <View style={styles.footerBrand}>
            <Text style={styles.footerName}>{companyName}</Text>
            {companyPlace && (
              <Text style={styles.footerPlace}>{companyPlace}</Text>
            )}
          </View>
          <View style={styles.footerContacts}>
            {companyAddress && (
              <Text style={styles.footerText}>{companyAddress}</Text>
            )}
            {c.phone && (
              <Text style={[styles.footerText, styles.footerStrong]}>
                Tél. {c.phone}
              </Text>
            )}
            {c.email && <Text style={styles.footerText}>{c.email}</Text>}
          </View>
        </View>
      </Page>
    </Document>
  )
}
