/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  // PDF et messagerie (IMAP / SMTP) côté serveur uniquement.
  serverExternalPackages: [
    "@react-pdf/renderer",
    "imapflow",
    "mailparser",
    "nodemailer",
  ],
  experimental: {
    // Photos (2 Mo) et documents RH (10 Mo) passent par les Server Actions.
    serverActions: { bodySizeLimit: "12mb" },
    proxyClientMaxBodySize: "12mb",
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig
