export interface OfficialReceiptPdfData {
  invoiceNumber: string;
  receiptNumber: string;
  acknowledgementNumber: string;
  transactionRef: string;
  channel: string;
  paidAt: string;
  citizenName: string;
  citizenId: string;
  citizenPhone: string;
  parcelOrShopNo: string;
  wardNo: string;
  zone: string;
  assessmentId: string;
  taxTitle: string;
  category: string;
  financialYear: string;
  baseAmount: number;
  penaltyAmount: number;
  rebateAmount: number;
  totalAmount: number;
}

function escapePdfText(input: string): string {
  return String(input ?? "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function formatRs(amount: number): string {
  const num = Number.isFinite(amount) ? amount : 0;
  return `Rs. ${num.toLocaleString("en-IN")}`;
}

function formatCategory(cat: string): string {
  return cat.replace(/_/g, " ");
}

/**
 * Generates a 1-page A4 PDF (595 x 842 pt) for an official Municipal
 * Invoice, Receipt & Acknowledgement without external PDF dependencies.
 */
export function generateOfficialReceiptPdf(
  data: OfficialReceiptPdfData
): Uint8Array {
  const ops: string[] = [];

  const text = (
    x: number,
    y: number,
    str: string,
    font: "F1" | "F2" | "F3" = "F1",
    size = 10,
    rgb: [number, number, number] = [0.06, 0.09, 0.16]
  ) => {
    ops.push(
      `BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x} ${y} Tm (${escapePdfText(str)}) Tj ET`
    );
  };

  const rectFill = (
    x: number,
    y: number,
    w: number,
    h: number,
    rgb: [number, number, number]
  ) => {
    ops.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} rg ${x} ${y} ${w} ${h} re f`);
  };

  const rectStroke = (
    x: number,
    y: number,
    w: number,
    h: number,
    rgb: [number, number, number] = [0.88, 0.91, 0.94],
    lineWidth = 1
  ) => {
    ops.push(
      `${lineWidth} w ${rgb[0]} ${rgb[1]} ${rgb[2]} RG ${x} ${y} ${w} ${h} re S`
    );
  };

  const hLine = (
    x1: number,
    x2: number,
    y: number,
    rgb: [number, number, number] = [0.88, 0.91, 0.94]
  ) => {
    ops.push(`0.8 w ${rgb[0]} ${rgb[1]} ${rgb[2]} RG ${x1} ${y} m ${x2} ${y} l S`);
  };

  // Top Header Banner (Civic Emerald #047857)
  rectFill(40, 738, 515, 64, [0.016, 0.471, 0.341]);
  text(
    58,
    776,
    "MUNICIPAL REVENUE DEPARTMENT  |  CIVICTAX OFFICIAL LEDGER",
    "F2",
    9,
    [0.82, 0.98, 0.9]
  );
  text(
    58,
    754,
    "Official Tax Invoice, Receipt & Acknowledgement",
    "F2",
    15,
    [1, 1, 1]
  );

  // Status Pill on Header Right
  rectFill(452, 756, 86, 22, [0.024, 0.373, 0.275]);
  text(469, 763, "PAID / VERIFIED", "F2", 8.5, [1, 1, 1]);

  // Tax Title Summary
  text(44, 712, data.taxTitle, "F2", 13, [0.06, 0.09, 0.16]);
  text(
    44,
    696,
    `Assessment ID: ${data.assessmentId}   |   Category: ${formatCategory(data.category)}   |   FY: ${data.financialYear}`,
    "F1",
    9.5,
    [0.28, 0.33, 0.41]
  );

  // Section 1: Official Reference Numbers Box
  rectFill(40, 578, 515, 102, [0.97, 0.98, 0.99]);
  rectStroke(40, 578, 515, 102);

  text(56, 662, "OFFICIAL REFERENCE IDENTIFIERS", "F2", 8.5, [0.016, 0.471, 0.341]);
  hLine(56, 539, 654);

  text(56, 636, "Invoice Number", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(56, 622, data.invoiceNumber, "F3", 10.5, [0.016, 0.471, 0.341]);

  text(230, 636, "Receipt Number", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(230, 622, data.receiptNumber, "F3", 10.5, [0.71, 0.33, 0.04]);

  text(404, 636, "Acknowledgement ID", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(404, 622, data.acknowledgementNumber, "F3", 10.5, [0.01, 0.41, 0.63]);

  text(56, 598, "Transaction Ref", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(56, 586, data.transactionRef, "F3", 9.5, [0.06, 0.09, 0.16]);

  text(230, 598, "Payment Channel", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(230, 586, data.channel, "F2", 9.5, [0.06, 0.09, 0.16]);

  text(404, 598, "Issued / Paid On", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(404, 586, data.paidAt, "F1", 9, [0.06, 0.09, 0.16]);

  // Section 2: Citizen & Property Details Box
  rectStroke(40, 448, 515, 114);
  text(56, 544, "CITIZEN & PROPERTY / SHOP DETAILS", "F2", 8.5, [0.016, 0.471, 0.341]);
  hLine(56, 539, 536);

  text(56, 518, "Citizen Name", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(56, 504, data.citizenName, "F2", 10, [0.06, 0.09, 0.16]);

  text(230, 518, "Citizen ID", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(230, 504, data.citizenId, "F3", 10, [0.06, 0.09, 0.16]);

  text(404, 518, "Registered Phone", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(404, 504, data.citizenPhone, "F3", 10, [0.06, 0.09, 0.16]);

  text(56, 478, "Property / Shop Unit", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(56, 464, data.parcelOrShopNo, "F3", 10, [0.06, 0.09, 0.16]);

  text(230, 478, "Ward", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(230, 464, data.wardNo, "F2", 10, [0.06, 0.09, 0.16]);

  text(404, 478, "Municipal Zone", "F1", 8.5, [0.39, 0.45, 0.55]);
  text(404, 464, data.zone, "F1", 9.5, [0.06, 0.09, 0.16]);

  // Section 3: Payment Breakdown Box
  rectStroke(40, 290, 515, 142);
  text(56, 414, "PAYMENT BREAKDOWN (INR)", "F2", 8.5, [0.016, 0.471, 0.341]);
  hLine(56, 539, 406);

  text(56, 386, "Base Municipal Tax Amount", "F1", 10, [0.2, 0.25, 0.33]);
  text(430, 386, formatRs(data.baseAmount), "F3", 10, [0.06, 0.09, 0.16]);

  text(56, 364, "Late Penalty / Arrears", "F1", 10, [0.2, 0.25, 0.33]);
  text(430, 364, formatRs(data.penaltyAmount), "F3", 10, [0.06, 0.09, 0.16]);

  text(56, 342, "Officer Rebate / Waiver", "F1", 10, [0.2, 0.25, 0.33]);
  text(430, 342, `- ${formatRs(data.rebateAmount)}`, "F3", 10, [0.06, 0.09, 0.16]);

  rectFill(41, 291, 513, 38, [0.93, 0.99, 0.96]);
  hLine(40, 555, 329, [0.65, 0.9, 0.78]);
  text(56, 306, "Total Amount Paid", "F2", 11.5, [0.02, 0.37, 0.27]);
  text(430, 306, formatRs(data.totalAmount), "F2", 12, [0.016, 0.471, 0.341]);

  // Footer Verification Note
  hLine(40, 555, 110);
  text(
    40,
    92,
    "This is a digitally generated Official Municipal Receipt, Invoice & Acknowledgement.",
    "F1",
    9,
    [0.39, 0.45, 0.55]
  );
  text(
    40,
    78,
    "Verified against CivicTax Municipal ACID Ledger. Retain Invoice/Receipt/ACK IDs for municipal audits.",
    "F1",
    8.5,
    [0.45, 0.52, 0.6]
  );

  const streamContent = ops.join("\n");
  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n",
    `7 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Uint8Array(Buffer.from(pdf, "utf8"));
}
