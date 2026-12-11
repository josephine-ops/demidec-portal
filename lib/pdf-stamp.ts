import "server-only";
import { PDFDocument, StandardFonts, rgb, degrees, type PDFFont } from "pdf-lib";

const FONT_SIZE = 7;
const MARGIN = 12;

// Characters Helvetica can't draw (it only covers Latin-1-ish text) become
// "?" rather than failing the whole stamp.
function drawable(font: PDFFont, text: string): string {
  return [...text]
    .map((ch) => {
      try {
        font.encodeText(ch);
        return ch;
      } catch {
        return "?";
      }
    })
    .join("");
}

export function stampLine(schoolName: string, when: Date): string {
  const date = when.toLocaleDateString("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return `Licensed to ${schoolName} · Downloaded ${date} · For this school's team only. Do not share.`;
}

// Writes the line in small grey type along the bottom of every page,
// inside the visible area and upright however the page is rotated.
export async function stampPdf(bytes: ArrayBuffer, line: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const text = drawable(font, line);
  const textWidth = font.widthOfTextAtSize(text, FONT_SIZE);

  for (const page of pdf.getPages()) {
    const box = page.getCropBox();
    const angle = ((page.getRotation().angle % 360) + 360) % 360;
    // The page's visual "bottom" depends on its rotation.
    let x: number;
    let y: number;
    switch (angle) {
      case 90:
        x = box.x + box.width - MARGIN;
        y = box.y + (box.height - textWidth) / 2;
        break;
      case 180:
        x = box.x + (box.width + textWidth) / 2;
        y = box.y + box.height - MARGIN;
        break;
      case 270:
        x = box.x + MARGIN;
        y = box.y + (box.height + textWidth) / 2;
        break;
      default:
        x = box.x + (box.width - textWidth) / 2;
        y = box.y + MARGIN;
    }
    page.drawText(text, {
      x,
      y,
      size: FONT_SIZE,
      font,
      color: rgb(0.45, 0.45, 0.45),
      rotate: degrees(angle),
    });
  }

  pdf.setProducer("DemiDec Portal");
  return pdf.save({ useObjectStreams: true });
}
