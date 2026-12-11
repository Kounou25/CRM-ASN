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
const BLUE_DARK = "#2f4a7a"
const BLUE = "#46669f"
const LIGHT = "#eef2f8"
const BORDER = "#e5e7eb"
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
    paddingTop: 44,
    paddingBottom: 70,
    paddingHorizontal: 50,
    fontFamily: POPPINS,
    fontWeight: 400,
    fontSize: 8.5,
    color: TEXT,
    lineHeight: 1.6,
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: BLUE,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  issuer: { flexDirection: "row", alignItems: "flex-start", maxWidth: 300 },
  logo: { height: 52, width: 52, objectFit: "contain", marginRight: 12 },
  issuerName: {
    fontWeight: 600,
    fontSize: 13,
    letterSpacing: 0.2,
    color: BLUE_DARK,
    marginBottom: 4,
  },
  small: { fontSize: 7.5, color: MUTED, lineHeight: 1.6 },
  docBlock: { alignItems: "flex-end" },
  docTitle: {
    fontWeight: 600,
    fontSize: 22,
    letterSpacing: 1,
    color: BLUE_DARK,
    lineHeight: 1.1,
  },
  goldRule: {
    width: 50,
    height: 3,
    backgroundColor: BLUE,
    marginTop: 3,
    marginBottom: 8,
  },
  label: {
    fontWeight: 500,
    fontSize: 7.5,
    color: MUTED,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  recipient: { marginTop: 20 },
  recipientName: {
    fontWeight: 600,
    fontSize: 11,
    color: BLUE_DARK,
    marginBottom: 3,
  },
  subject: { marginTop: 16 },
  subjectText: { fontWeight: 600, color: BLUE_DARK },
  intro: { marginTop: 8 },
  table: { marginTop: 16 },
  headRow: {
    flexDirection: "row",
    backgroundColor: BLUE_DARK,
    color: "#ffffff",
    fontWeight: 500,
    fontSize: 7.5,
    textTransform: "uppercase",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  cDesc: { flex: 5, paddingRight: 8 },
  cQty: { flex: 1.5, textAlign: "center" },
  cPrice: { flex: 2, textAlign: "right" },
  cTotal: { flex: 2, textAlign: "right" },
  totals: { marginTop: 16, marginLeft: "auto", width: 230 },
  subRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 3,
    color: MUTED,
  },
  totalBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: LIGHT,
    borderLeftWidth: 3,
    borderLeftColor: BLUE,
  },
  totalLabel: {
    fontWeight: 600,
    fontSize: 8.5,
    lineHeight: 1,
    color: BLUE_DARK,
    textTransform: "uppercase",
  },
  totalValue: {
    fontWeight: 600,
    fontSize: 12,
    lineHeight: 1,
    color: BLUE_DARK,
  },
  words: {
    marginTop: 16,
    fontStyle: "italic",
    opacity: 0.85,
  },
  terms: { marginTop: 14 },
  signatures: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 28,
  },
  signature: { width: 190 },
  signatureRight: { width: 190, alignItems: "flex-end" },
  signatureLabel: { fontSize: 7.5, color: MUTED },
  signatureLine: {
    marginTop: 36,
    borderTopWidth: 1,
    borderTopColor: "#6b7280",
    width: 190,
    paddingTop: 4,
  },
  signatureName: {
    fontWeight: 600,
    fontSize: 8.5,
    color: BLUE_DARK,
  },
  footer: {
    position: "absolute",
    bottom: 34,
    left: 50,
    right: 50,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 6,
    fontSize: 7.5,
    color: MUTED,
    textAlign: "center",
  },
})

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

export function ClassicQuoteDocument({ quote, company, logo, watermark }) {
  const c = company ?? {}
  const companyName = c.name ?? "Africa Security"
  const companyCity = [c.city, c.region, c.country].filter(Boolean).join(", ")
  const total = Number(quote.total ?? 0)

  return (
    <Document
      title={`Devis ${quote.reference} - ${companyName}`}
      author={companyName}
      subject={quote.title}
      language="fr"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.topBar} fixed />
        {/* Filigrane : logo Africa Security en fond de page. */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        {watermark && <Image src={watermark} style={styles.watermark} fixed />}

        <View style={styles.header}>
          <View style={styles.issuer}>
            {/* Image du moteur PDF : pas d'attribut alt. */}
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            {logo && <Image src={logo} style={styles.logo} />}
            <View>
              <Text style={styles.issuerName}>{companyName}</Text>
              <Lines
                style={styles.small}
                items={[c.address, companyCity, c.phone, c.email]}
              />
            </View>
          </View>
          <View style={styles.docBlock}>
            <Text style={styles.docTitle}>DEVIS</Text>
            <View style={styles.goldRule} />
            <View style={[styles.small, { alignItems: "flex-end" }]}>
              <Text>N° {quote.reference}</Text>
              <Text>Date : {formatDate(quote.issue_date)}</Text>
              <Text>
                Valable jusqu&apos;au : {formatDate(quote.valid_until)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.recipient}>
          <Text style={styles.label}>Devis adressé à</Text>
          <Text style={styles.recipientName}>{quote.client_name}</Text>
          <Lines
            style={{ fontSize: 8, opacity: 0.85 }}
            items={[
              quote.client_contact &&
                `À l'attention de ${quote.client_contact}`,
              quote.client_address,
              quote.client_email,
              quote.client_phone,
            ]}
          />
        </View>

        <View style={styles.subject}>
          <Text style={styles.label}>Objet</Text>
          <Text style={styles.subjectText}>{quote.title}</Text>
          {quote.intro && <Text style={styles.intro}>{quote.intro}</Text>}
        </View>

        <View style={styles.table}>
          <View style={styles.headRow} fixed>
            <Text style={styles.cDesc}>Désignation</Text>
            <Text style={styles.cQty}>Qté</Text>
            <Text style={styles.cPrice}>Prix unitaire</Text>
            <Text style={styles.cTotal}>Montant</Text>
          </View>
          {quote.lines.map((line) => (
            <View key={line.id} style={styles.row} wrap={false}>
              <Text style={styles.cDesc}>{line.description}</Text>
              <Text style={styles.cQty}>
                {formatNumber(line.quantity)}
                {line.unit ? ` ${line.unit}` : ""}
              </Text>
              <Text style={styles.cPrice}>{formatAmount(line.unit_price)}</Text>
              <Text style={styles.cTotal}>{formatAmount(line.line_total)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totals} wrap={false}>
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
          <View style={styles.totalBox}>
            <Text style={styles.totalLabel}>
              {quote.vat_enabled ? "Total TTC" : "Montant total"}
            </Text>
            <Text style={styles.totalValue}>{formatAmount(total)}</Text>
          </View>
        </View>

        <Text style={styles.words}>
          Arrêté le présent devis à la somme de : {amountInWords(total)} (
          {formatNumber(total, 0)}) francs CFA
          {quote.vat_enabled ? " toutes taxes comprises" : ""}.
        </Text>

        {quote.terms && (
          <View style={styles.terms} wrap={false}>
            <Text style={styles.label}>Conditions</Text>
            <Text>{quote.terms}</Text>
          </View>
        )}

        <View style={styles.signatures} wrap={false}>
          <View style={styles.signature}>
            <Text style={styles.signatureLabel}>
              Bon pour accord, le client
            </Text>
            <View style={styles.signatureLine}>
              <Text style={styles.small}>Date, signature et cachet</Text>
            </View>
          </View>
          <View style={styles.signatureRight}>
            <Text style={styles.signatureLabel}>Le prestataire</Text>
            <View style={[styles.signatureLine, { alignItems: "flex-end" }]}>
              <Text style={styles.signatureName}>{companyName}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.footer} fixed>
          Merci pour votre confiance.
        </Text>
      </Page>
    </Document>
  )
}
