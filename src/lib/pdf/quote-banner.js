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
import { POPPINS } from "./fonts"

// Couleurs du logo Africa Security.
const BLUE = "#46669f"
const BLUE_DARK = "#2f4a7a"
const TINT = "#eef2f8"
const BORDER = "#dfe5ef"
const TEXT = "#111827"
const MUTED = "#4b5563"

const styles = StyleSheet.create({
  watermark: {
    position: "absolute",
    left: 127,
    top: 190,
    width: 340,
    height: 490,
    objectFit: "contain",
    opacity: 0.035,
  },
  page: {
    paddingBottom: 64,
    fontFamily: POPPINS,
    fontWeight: 400,
    fontSize: 8.5,
    color: TEXT,
    lineHeight: 1.6,
  },
  band: {
    backgroundColor: BLUE,
    color: "#ffffff",
    paddingHorizontal: 44,
    paddingTop: 28,
    paddingBottom: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: { flexDirection: "row", alignItems: "center" },
  logoTile: {
    width: 62,
    height: 62,
    marginRight: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  logoTileLight: { backgroundColor: "#ffffff", borderRadius: 6, padding: 5 },
  logo: { width: "100%", height: "100%", objectFit: "contain" },
  companyName: {
    fontWeight: 600,
    fontSize: 14,
    lineHeight: 1.2,
    marginBottom: 3,
  },
  bandSmall: {
    fontSize: 7.5,
    color: "#ffffff",
    opacity: 0.8,
    lineHeight: 1.55,
  },
  bandTitle: {
    fontWeight: 600,
    fontSize: 24,
    letterSpacing: 2,
    lineHeight: 1,
    textAlign: "right",
  },
  bandRef: {
    marginTop: 6,
    fontSize: 8.5,
    color: "#ffffff",
    opacity: 0.8,
    textAlign: "right",
  },
  body: { paddingHorizontal: 44, paddingTop: 22 },
  cards: { flexDirection: "row", marginBottom: 18 },
  card: {
    flexGrow: 1,
    flexBasis: 0,
    backgroundColor: TINT,
    borderRadius: 6,
    padding: 12,
  },
  cardGap: { width: 14 },
  label: {
    fontWeight: 500,
    fontSize: 7.5,
    color: BLUE,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 5,
  },
  cardTitle: {
    fontWeight: 600,
    fontSize: 11,
    color: BLUE_DARK,
    marginBottom: 2,
  },
  infoRow: { flexDirection: "row", justifyContent: "space-between" },
  infoLabel: { color: MUTED },
  infoValue: { fontWeight: 500 },
  subject: {
    borderLeftWidth: 3,
    borderLeftColor: BLUE,
    paddingLeft: 10,
    marginBottom: 16,
  },
  subjectTitle: {
    fontWeight: 600,
    fontSize: 11,
    color: BLUE_DARK,
  },
  intro: { marginTop: 4, opacity: 0.85 },
  headRow: {
    flexDirection: "row",
    borderBottomWidth: 2,
    borderBottomColor: BLUE,
    paddingBottom: 6,
    paddingHorizontal: 8,
    fontWeight: 500,
    fontSize: 7.5,
    color: BLUE,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  row: { flexDirection: "row", paddingVertical: 8, paddingHorizontal: 8 },
  rowAlt: { backgroundColor: "#f7f9fc" },
  cIndex: { width: 22, color: MUTED },
  cDesc: { flex: 5, paddingRight: 8 },
  cQty: { flex: 1.5, textAlign: "center" },
  cPrice: { flex: 2, textAlign: "right" },
  cTotal: { flex: 2, textAlign: "right", fontWeight: 500 },
  bottom: {
    flexDirection: "row",
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 14,
  },
  words: {
    flexGrow: 1,
    flexBasis: 0,
    paddingRight: 20,
    fontStyle: "italic",
    opacity: 0.85,
  },
  totals: { width: 220 },
  subRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2,
    color: MUTED,
  },
  totalBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
    backgroundColor: BLUE,
    color: "#ffffff",
    borderRadius: 4,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  totalLabel: {
    fontWeight: 600,
    fontSize: 8.5,
    lineHeight: 1,
    textTransform: "uppercase",
  },
  totalValue: { fontWeight: 600, fontSize: 12, lineHeight: 1 },
  terms: {
    marginTop: 18,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 6,
    padding: 10,
  },
  signatures: { flexDirection: "row", marginTop: 24 },
  signature: {
    flexGrow: 1,
    flexBasis: 0,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 6,
    padding: 10,
    height: 84,
  },
  signatureGap: { width: 14 },
  signatureHint: { fontSize: 7, color: MUTED },
  signatureName: {
    marginTop: "auto",
    fontWeight: 600,
    color: BLUE_DARK,
    textAlign: "right",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 34,
    backgroundColor: TINT,
    paddingHorizontal: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 7.5,
    color: BLUE_DARK,
  },
})

export function BannerQuoteDocument({
  quote,
  company,
  logo,
  logoOnLight,
  watermark,
}) {
  const c = company ?? {}
  const companyName = c.name ?? "Africa Security"
  const companyCity = [c.city, c.region, c.country].filter(Boolean).join(", ")
  const total = Number(quote.total ?? 0)
  const contact = [c.phone, c.email].filter(Boolean).join("  ·  ")

  return (
    <Document
      title={`Devis ${quote.reference} - ${companyName}`}
      author={companyName}
      subject={quote.title}
      language="fr"
    >
      <Page size="A4" style={styles.page}>
        {/* Filigrane : logo Africa Security en fond de page. */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        {watermark && <Image src={watermark} style={styles.watermark} fixed />}
        <View style={styles.band}>
          <View style={styles.brand}>
            {logo && (
              <View
                style={[styles.logoTile, logoOnLight && styles.logoTileLight]}
              >
                {/* Image du moteur PDF : pas d'attribut alt. */}
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image src={logo} style={styles.logo} />
              </View>
            )}
            <View>
              <Text style={styles.companyName}>{companyName}</Text>
              <View style={styles.bandSmall}>
                {[c.address, companyCity].filter(Boolean).map((line) => (
                  <Text key={line}>{line}</Text>
                ))}
              </View>
            </View>
          </View>
          <View>
            <Text style={styles.bandTitle}>DEVIS</Text>
            <Text style={styles.bandRef}>N° {quote.reference}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.cards}>
            <View style={styles.card}>
              <Text style={styles.label}>Client</Text>
              <Text style={styles.cardTitle}>{quote.client_name}</Text>
              {[
                quote.client_contact &&
                  `À l'attention de ${quote.client_contact}`,
                quote.client_address,
                quote.client_phone,
                quote.client_email,
              ]
                .filter(Boolean)
                .map((line) => (
                  <Text key={line}>{line}</Text>
                ))}
            </View>
            <View style={styles.cardGap} />
            <View style={styles.card}>
              <Text style={styles.label}>Informations</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Numéro</Text>
                <Text style={styles.infoValue}>{quote.reference}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Date</Text>
                <Text style={styles.infoValue}>
                  {formatDate(quote.issue_date)}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Valable jusqu&apos;au</Text>
                <Text style={styles.infoValue}>
                  {formatDate(quote.valid_until)}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.subject}>
            <Text style={styles.label}>Objet</Text>
            <Text style={styles.subjectTitle}>{quote.title}</Text>
            {quote.intro && <Text style={styles.intro}>{quote.intro}</Text>}
          </View>

          <View style={styles.headRow} fixed>
            <Text style={styles.cIndex}>#</Text>
            <Text style={styles.cDesc}>Désignation</Text>
            <Text style={styles.cQty}>Qté</Text>
            <Text style={styles.cPrice}>Prix unitaire</Text>
            <Text style={styles.cTotal}>Montant</Text>
          </View>
          {quote.lines.map((line, index) => (
            <View
              key={line.id}
              style={[styles.row, index % 2 === 1 && styles.rowAlt]}
              wrap={false}
            >
              <Text style={styles.cIndex}>{index + 1}</Text>
              <Text style={styles.cDesc}>{line.description}</Text>
              <Text style={styles.cQty}>
                {formatNumber(line.quantity)}
                {line.unit ? ` ${line.unit}` : ""}
              </Text>
              <Text style={styles.cPrice}>{formatAmount(line.unit_price)}</Text>
              <Text style={styles.cTotal}>{formatAmount(line.line_total)}</Text>
            </View>
          ))}

          <View style={styles.bottom} wrap={false}>
            <Text style={styles.words}>
              Arrêté le présent devis à la somme de : {amountInWords(total)} (
              {formatNumber(total, 0)}) francs CFA
              {quote.vat_enabled ? " toutes taxes comprises" : ""}.
            </Text>
            <View style={styles.totals}>
              {quote.vat_enabled && (
                <>
                  <View style={styles.subRow}>
                    <Text>Total HT</Text>
                    <Text>{formatAmount(quote.subtotal)}</Text>
                  </View>
                  <View style={styles.subRow}>
                    <Text>TVA {formatNumber(quote.vat_rate)} %</Text>
                    <Text>{formatAmount(quote.vat_amount)}</Text>
                  </View>
                </>
              )}
              <View style={styles.totalBar}>
                <Text style={styles.totalLabel}>
                  {quote.vat_enabled ? "Total TTC" : "Montant total"}
                </Text>
                <Text style={styles.totalValue}>{formatAmount(total)}</Text>
              </View>
            </View>
          </View>

          {quote.terms && (
            <View style={styles.terms} wrap={false}>
              <Text style={styles.label}>Conditions</Text>
              <Text>{quote.terms}</Text>
            </View>
          )}

          <View style={styles.signatures} wrap={false}>
            <View style={styles.signature}>
              <Text style={styles.label}>Bon pour accord</Text>
              <Text style={styles.signatureHint}>
                Date, signature et cachet du client
              </Text>
            </View>
            <View style={styles.signatureGap} />
            <View style={styles.signature}>
              <Text style={styles.label}>Le prestataire</Text>
              <Text style={styles.signatureName}>{companyName}</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>Merci pour votre confiance.</Text>
          <Text>{contact}</Text>
        </View>
      </Page>
    </Document>
  )
}
