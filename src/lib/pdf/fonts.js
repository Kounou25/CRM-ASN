import "server-only"

import path from "node:path"

import { Font } from "@react-pdf/renderer"

/**
 * Police Poppins (SIL Open Font License, voir fonts/OFL.txt) embarquée dans
 * le projet : aucun téléchargement au moment de générer un PDF.
 * Fichiers lus depuis le dossier du projet, sous Windows comme sous Linux.
 */
const dir = path.join(process.cwd(), "src", "lib", "pdf", "fonts")
const file = (name) => path.join(dir, `poppins-latin-${name}.woff`)

export const POPPINS = "Poppins"

Font.register({
  family: POPPINS,
  fonts: [
    { src: file("400-normal"), fontWeight: 400 },
    { src: file("400-italic"), fontWeight: 400, fontStyle: "italic" },
    { src: file("500-normal"), fontWeight: 500 },
    { src: file("600-normal"), fontWeight: 600 },
    { src: file("600-italic"), fontWeight: 600, fontStyle: "italic" },
  ],
})

// Pas de césure automatique des mots.
Font.registerHyphenationCallback((word) => [word])
