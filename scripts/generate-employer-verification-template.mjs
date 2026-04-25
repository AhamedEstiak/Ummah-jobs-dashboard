/**
 * Generates public/employer-verification-form.pdf (A4) for employer institution verification.
 * Run: node scripts/generate-employer-verification-template.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, "..", "public", "employer-verification-form.pdf");

function wrapLines(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w.length > maxChars ? w.slice(0, maxChars) : w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function main() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const margin = 48;
  const lineHeight = 14;
  const pageWidth = 595;
  const pageHeight = 842;
  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const draw = (text, opts = {}) => {
    const size = opts.size ?? 11;
    const bold = opts.bold ?? false;
    const f = bold ? fontBold : font;
    const color = opts.color ?? rgb(0, 0, 0);
    const lines = wrapLines(text, 85);
    for (const line of lines) {
      if (y < margin + 40) {
        page = doc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
      page.drawText(line, { x: margin, y, size, font: f, color });
      y -= lineHeight;
    }
  };

  const blank = (label) => {
    draw(`${label}:`, { bold: true, size: 10 });
    y -= 4;
    page.drawLine({
      start: { x: margin, y: y + 2 },
      end: { x: pageWidth - margin, y: y + 2 },
      thickness: 0.5,
      color: rgb(0.35, 0.35, 0.35),
    });
    y -= 28;
  };

  draw("Ummah Jobs — Institution verification form", { bold: true, size: 16 });
  y -= 6;
  draw(
    "Instructions: Print or fill digitally, then sign/stamp where applicable. Scan or export to PDF " +
      "and upload in the app with any supporting documents (trade licence, registration, committee letter, etc.). " +
      "You may write answers by hand in Bangla or English.",
    { size: 9 },
  );
  y -= 8;

  blank("Institution name (Bengali)");
  blank("Institution name (English)");
  blank("Institution type (madrasa / mosque / school / islamic_center / hafez_khana / maktab)");
  blank("Full address");
  blank("District");
  blank("Upazila");
  blank("Contact phone (institution)");
  blank("Website (if any)");
  blank("Registration / trade licence / board reference (number and issuing authority)");
  blank("Authorized signatory name and role (e.g. Secretary / Principal)");
  blank("Date (DD/MM/YYYY)");
  blank("Signature and official seal/stamp (if available)");

  const bytes = await doc.save();
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, bytes);
  // eslint-disable-next-line no-console
  console.log("Wrote", outPath, `(${bytes.length} bytes)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
