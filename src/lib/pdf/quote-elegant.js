import "server-only"

import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer"

import { formatAmount, formatDate, formatNumber } from "@/lib/format"
import { amountInWords } from "./amount-words"
import "./fonts"

// Couleurs du logo Africa Security.
const BLUE = "#46669f"
const BLUE_DARK = "#24395f"
const TINT = "#f1f4f9"
const HAIRLINE = "#dde3ec"
const INK = "#18202e"
const MUTED = "#5f6b7d"
const SOFT = "#8a94a6"

const styles = StyleSheet.create({
  page: {
    paddingTop: 32,
    paddingBottom: 62,
    paddingHorizontal: 48,
    fontFamily: "Geist",
    fontSize: 9,
    color: INK,
    lineHeight: 1.5,
  },
  accent: {
    position: "absolute",
    top: 0,
    left: 48,
    width: 64,
    height: 5,
    backgroundColor: BLUE,
  },
  watermark: {
    position: "absolute",
    right: -70,
    bottom: 40,
    width: 330,
    height: 330,
    opacity: 0.045,
  },

  // En-tête ------------------------------------------------------------------
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: { height: 62, width: 62, objectFit: "contain" },
  company: { alignItems: "flex-end" },
  companyName: {
    fontSize: 12,
    fontWeight: 600,
    color: BLUE_DARK,
    marginBottom: 3,
  },
  companyLine: { fontSize: 8, color: MUTED, lineHeight: 1.55 },

  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 16,
  },
  title: {
    fontSize: 30,
    fontWeight: 300,
    color: BLUE_DARK,
    letterSpacing: 1,
    lineHeight: 1,
  },
  reference: {
    marginTop: 6,
    fontSize: 10,
    fontWeight: 600,
    color: BLUE,
    letterSpacing: 0.4,
  },

  meta: {
    flexDirection: "row",
    marginTop: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: HAIRLINE,
  },
  metaCell: { flexGrow: 1, flexBasis: 0, paddingVertical: 9 },
  metaCellBorder: {
    borderLeftWidth: 1,
    borderLeftColor: HAIRLINE,
    paddingLeft: 14,
  },
  metaLabel: {
    fontSize: 7,
    fontWeight: 500,
    color: SOFT,
    letterSpacing: 0.9,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  metaValue: { fontSize: 10, fontWeight: 600, color: INK },
  metaValueAccent: { fontSize: 10, fontWeight: 700, color: BLUE },

  // Destinataire et objet --------------------------------------------------------
  parties: { flexDirection: "row", marginTop: 16 },
  recipient: {
    width: 230,
    backgroundColor: TINT,
    borderRadius: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  subject: { flexGrow: 1, flexBasis: 0, paddingLeft: 22, paddingTop: 2 },
  label: {
    fontSize: 7,
    fontWeight: 600,
    color: BLUE,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  recipientName: {
    fontSize: 11.5,
    fontWeight: 600,
    color: BLUE_DARK,
    marginBottom: 3,
    lineHeight: 1.3,
  },
  recipientLine: { fontSize: 8.5, color: MUTED },
  subjectTitle: {
    fontSize: 11.5,
    fontWeight: 600,
    color: INK,
    lineHeight: 1.35,
  },
  intro: { marginTop: 6, color: MUTED },

  // Tableau --------------------------------------------------------------------
  table: { marginTop: 20 },
  headRow: {
    flexDirection: "row",
    paddingBottom: 7,
    borderBottomWidth: 1.2,
    borderBottomColor: BLUE_DARK,
  },
  headCell: {
    fontSize: 7,
    fontWeight: 600,
    color: BLUE_DARK,
    letterSpacing: 0.9,
    textTransform: "uppercase",
  },
  row: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: HAIRLINE,
  },
  cIndex: { width: 24, color: SOFT, fontWeight: 500 },
  cDesc: { flexGrow: 1, flexBasis: 0, paddingRight: 12 },
  cQty: { width: 70, textAlign: "right" },
  cPrice: { width: 86, textAlign: "right" },
  cTotal: { width: 92, textAlign: "right" },
  descMain: { fontWeight: 500 },
  descMore: { color: MUTED, fontSize: 8.5, marginTop: 1 },
  unit: { color: SOFT, fontSize: 7.5 },
  amount: { fontWeight: 600 },

  // Totaux -------------------------------------------------------------------------
  summary: { flexDirection: "row", marginTop: 16 },
  summaryLeft: { flexGrow: 1, flexBasis: 0, paddingRight: 28 },
  words: {
    fontStyle: "italic",
    color: MUTED,
    fontSize: 8.5,
    lineHeight: 1.55,
  },
  terms: { marginTop: 16 },
  termsText: { fontSize: 8.5, color: INK },
  totals: { width: 220 },
  totalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    paddingHorizontal: 2,
    color: MUTED,
  },
  totalBox: {
    marginTop: 6,
    backgroundColor: BLUE_DARK,
    borderRadius: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  totalBoxLabel: {
    fontSize: 7,
    fontWeight: 600,
    color: "#c9d5ea",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  totalBoxValue: {
    marginTop: 3,
    fontSize: 17,
    fontWeight: 700,
    color: "#ffffff",
    lineHeight: 1.2,
  },

  // Signatures ----------------------------------------------------------------------
  signatures: { flexDirection: "row", marginTop: 22 },
  signature: { flexGrow: 1, flexBasis: 0 },
  signatureGap: { width: 36 },
  signatureLabel: {
    fontSize: 7,
    fontWeight: 600,
    color: BLUE_DARK,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  signatureHint: { fontSize: 7.5, color: SOFT, marginTop: 1 },
  signatureArea: {
    height: 44,
    borderBottomWidth: 1,
    borderBottomColor: "#b9c3d3",
  },
  signatureName: {
    marginTop: 4,
    fontSize: 8.5,
    fontWeight: 600,
    color: BLUE_DARK,
  },

  // Pied de page ------------------------------------------------------------------
  footer: {
    position: "absolute",
    bottom: 28,
    left: 48,
    right: 48,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: HAIRLINE,
    paddingTop: 8,
    fontSize: 7.5,
    color: SOFT,
  },
  footerStrong: { color: BLUE_DARK, fontWeight: 600 },
})

/** Première ligne de la désignation en avant, la suite en détail. */
function Description({ text }) {
  const [main, ...more] = String(text ?? "").split("\n")
  return (
    <View style={styles.cDesc}>
      <Text style={styles.descMain}>{main}</Text>
      {more.length > 0 && (
        <Text style={styles.descMore}>{more.join("\n")}</Text>
      )}
    </View>
  )
}

export function ElegantQuoteDocument({ quote, company, logo, mark }) {
  const c = company ?? {}
  const companyName = c.name ?? "Africa Security"
  const companyCity = [c.city, c.region, c.country].filter(Boolean).join(", ")
  const total = Number(quote.total ?? 0)
  const footerContact = [c.phone, c.email].filter(Boolean).join("   ·   ")

  return (
    <Document
      title={`Devis ${quote.reference} - ${companyName}`}
      author={companyName}
      subject={quote.title}
      language="fr"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.accent} fixed />
        {/* Images du moteur PDF : pas d'attribut alt. */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        {mark && <Image src={mark} style={styles.watermark} fixed />}

        <View style={styles.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          {logo ? <Image src={logo} style={styles.logo} /> : <View />}
          <View style={styles.company}>
            <Text style={styles.companyName}>{companyName}</Text>
            {[c.address, companyCity, c.phone, c.email]
              .filter(Boolean)
              .map((line) => (
                <Text key={line} style={styles.companyLine}>
                  {line}
                </Text>
              ))}
          </View>
        </View>

        <View style={styles.titleRow}>
          <View>
            <Text style={styles.title}>Devis</Text>
            <Text style={styles.reference}>N° {quote.reference}</Text>
          </View>
        </View>

        <View style={styles.meta}>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Date d&apos;émission</Text>
            <Text style={styles.metaValue}>{formatDate(quote.issue_date)}</Text>
          </View>
          <View style={[styles.metaCell, styles.metaCellBorder]}>
            <Text style={styles.metaLabel}>Valable jusqu&apos;au</Text>
            <Text style={styles.metaValue}>
              {formatDate(quote.valid_until)}
            </Text>
          </View>
          <View style={[styles.metaCell, styles.metaCellBorder]}>
            <Text style={styles.metaLabel}>
              {quote.vat_enabled ? "Montant TTC" : "Montant total"}
            </Text>
            <Text style={styles.metaValueAccent}>{formatAmount(total)}</Text>
          </View>
        </View>

        <View style={styles.parties}>
          <View style={styles.recipient}>
            <Text style={styles.label}>Destinataire</Text>
            <Text style={styles.recipientName}>{quote.client_name}</Text>
            {[
              quote.client_contact &&
                `À l'attention de ${quote.client_contact}`,
              quote.client_address,
              quote.client_phone,
              quote.client_email,
            ]
              .filter(Boolean)
              .map((line) => (
                <Text key={line} style={styles.recipientLine}>
                  {line}
                </Text>
              ))}
          </View>
          <View style={styles.subject}>
            <Text style={styles.label}>Objet</Text>
            <Text style={styles.subjectTitle}>{quote.title}</Text>
            {quote.intro && <Text style={styles.intro}>{quote.intro}</Text>}
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.headRow} fixed>
            <Text style={[styles.headCell, styles.cIndex]}>N°</Text>
            <Text style={[styles.headCell, styles.cDesc]}>Désignation</Text>
            <Text style={[styles.headCell, styles.cQty]}>Quantité</Text>
            <Text style={[styles.headCell, styles.cPrice]}>Prix unitaire</Text>
            <Text style={[styles.headCell, styles.cTotal]}>Montant</Text>
          </View>
          {quote.lines.map((line, index) => (
            <View key={line.id} style={styles.row} wrap={false}>
              <Text style={styles.cIndex}>
                {String(index + 1).padStart(2, "0")}
              </Text>
              <Description text={line.description} />
              <View style={styles.cQty}>
                <Text>{formatNumber(line.quantity)}</Text>
                {line.unit && <Text style={styles.unit}>{line.unit}</Text>}
              </View>
              <Text style={styles.cPrice}>{formatAmount(line.unit_price)}</Text>
              <Text style={[styles.cTotal, styles.amount]}>
                {formatAmount(line.line_total)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.summary} wrap={false}>
          <View style={styles.summaryLeft}>
            <Text style={styles.words}>
              Arrêté le présent devis à la somme de {amountInWords(total)} (
              {formatNumber(total, 0)}) francs CFA
              {quote.vat_enabled ? " toutes taxes comprises" : ""}.
            </Text>
            {quote.terms && (
              <View style={styles.terms}>
                <Text style={styles.label}>Conditions</Text>
                <Text style={styles.termsText}>{quote.terms}</Text>
              </View>
            )}
          </View>
          <View style={styles.totals}>
            <View style={styles.totalLine}>
              <Text>Total HT</Text>
              <Text>{formatAmount(quote.subtotal)}</Text>
            </View>
            {quote.vat_enabled && (
              <View style={styles.totalLine}>
                <Text>TVA {formatNumber(quote.vat_rate)} %</Text>
                <Text>{formatAmount(quote.vat_amount)}</Text>
              </View>
            )}
            <View style={styles.totalBox}>
              <Text style={styles.totalBoxLabel}>
                {quote.vat_enabled ? "Total TTC" : "Total à payer"}
              </Text>
              <Text style={styles.totalBoxValue}>{formatAmount(total)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.signatures} wrap={false}>
          <View style={styles.signature}>
            <Text style={styles.signatureLabel}>Bon pour accord</Text>
            <Text style={styles.signatureHint}>
              Date, signature et cachet du client
            </Text>
            <View style={styles.signatureArea} />
          </View>
          <View style={styles.signatureGap} />
          <View style={styles.signature}>
            <Text style={styles.signatureLabel}>Le prestataire</Text>
            <Text style={styles.signatureHint}>Signature et cachet</Text>
            <View style={styles.signatureArea} />
            <Text style={styles.signatureName}>{companyName}</Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            <Text style={styles.footerStrong}>{companyName}</Text>
            {footerContact ? `   ·   ${footerContact}` : ""}
          </Text>
          <Text>Devis {quote.reference}</Text>
        </View>
      </Page>
    </Document>
  )
}
