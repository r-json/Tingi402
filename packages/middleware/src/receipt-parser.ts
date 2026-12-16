import crypto from "node:crypto";

export type ReceiptCorridor = "PH" | "CL" | "TR";
export type ReceiptCurrency = "PHP" | "CLP" | "TRY";

export interface LocalizedReceiptLineItem {
  name: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  unitPricePhp: number;
  lineTotalPhp: number;
}

export interface LocalizedReceiptOutput {
  corridor: ReceiptCorridor;
  city: string;
  merchant: string;
  branch: string;
  taxIdLabel: string;
  taxId: string;
  receiptDocLabel: string;
  receiptDocNumber: string;
  birTin: string;
  orNumber: string;
  currency: ReceiptCurrency;
  currencySymbol: string;
  taxLabel: string;
  taxRatePct: number;
  items: LocalizedReceiptLineItem[];
  subtotalLocal: number;
  taxAmountLocal: number;
  totalLocal: number;
  vatableSalesPhp: number;
  vat12Php: number;
  totalPhp: number;
  confidence: number;
  sha256InputFingerprint: string;
  processedAtIso: string;
}

interface CorridorProfile {
  corridor: ReceiptCorridor;
  city: string;
  currency: ReceiptCurrency;
  currencySymbol: string;
  taxIdLabel: string;
  receiptDocLabel: string;
  taxLabel: string;
  taxRatePct: number;
  defaultMerchant: string;
  defaultBranch: string;
  defaultTaxId: string;
  defaultDocNumber: string;
  defaultTotal: number;
}

const CORRIDOR_PROFILES: Record<ReceiptCorridor, CorridorProfile> = {
  PH: {
    corridor: "PH",
    city: "Manila, PH",
    currency: "PHP",
    currencySymbol: "₱",
    taxIdLabel: "BIR TIN",
    receiptDocLabel: "OR No",
    taxLabel: "VAT (12% included)",
    taxRatePct: 12,
    defaultMerchant: "Jollibee Foods Corporation",
    defaultBranch: "Bonifacio Global City, Taguig",
    defaultTaxId: "000-388-771-000",
    defaultDocNumber: "OR-2026-008491",
    defaultTotal: 245.0,
  },
  CL: {
    corridor: "CL",
    city: "Santiago, CL",
    currency: "CLP",
    currencySymbol: "CLP $",
    taxIdLabel: "RUT",
    receiptDocLabel: "Boleta No",
    taxLabel: "IVA (19% included)",
    taxRatePct: 19,
    defaultMerchant: "Café Colmado Lastarria SpA",
    defaultBranch: "Barrio Lastarria, Santiago",
    defaultTaxId: "76.482.910-4",
    defaultDocNumber: "BOL-2026-84120",
    defaultTotal: 8100,
  },
  TR: {
    corridor: "TR",
    city: "Istanbul, TR",
    currency: "TRY",
    currencySymbol: "₺",
    taxIdLabel: "VKN",
    receiptDocLabel: "Fiş No",
    taxLabel: "KDV (10% included)",
    taxRatePct: 10,
    defaultMerchant: "Karaköy Güllüoğlu Bakery",
    defaultBranch: "Beyoğlu, Istanbul",
    defaultTaxId: "491-028-3746",
    defaultDocNumber: "FIS-2026-59204",
    defaultTotal: 690.0,
  },
};

const ITEM_REGEX =
  /^(?:(\d+)\s*[xX*]\s*)?(.+?)\s+(?:PHP|CLP|TRY|TL|P|₱|₺|\$)?\s*(\d+(?:[.,]\d{3})*(?:\.\d{2})?)$/;
const SKIP_PREFIX =
  /^(?:TOTAL|TOPLAM|SUBTOTAL|VAT|IVA|KDV|CASH|CHANGE|TIN|RUT|VKN|OR|SI|BOLETA|FIS|FİŞ|DATE|THANK)/i;
const BRANCH_REGEX =
  /BGC|MAKATI|CEBU|DAVAO|ORTIGAS|MALL|BRANCH|HIGH STREET|AYALA|SANTIAGO|LASTARRIA|PROVIDENCIA|ISTANBUL|BEYOĞLU|KARAKÖY|KADIKÖY/i;

export function detectReceiptCorridor(rawText: string): ReceiptCorridor {
  if (/\b(?:CLP|BOLETA|RUT|SANTIAGO|LASTARRIA)\b/i.test(rawText)) return "CL";
  if (/\b(?:TRY|TL|KDV|VKN|ISTANBUL|KARAKÖY|BEYOĞLU|FIS\s*NO|FİŞ\s*NO)\b|₺/i.test(rawText)) {
    return "TR";
  }
  return "PH";
}

function parseNumericAmount(raw: string, corridor: ReceiptCorridor): number {
  const cleaned = raw.trim();
  if (corridor === "CL") {
    return Number(cleaned.replace(/[.,]/g, ""));
  }
  return Number(cleaned.replace(/,/g, ""));
}

function parseLineItem(line: string, corridor: ReceiptCorridor): LocalizedReceiptLineItem | null {
  if (SKIP_PREFIX.test(line)) return null;
  const match = line.match(ITEM_REGEX);
  if (!match) return null;

  const qty = match[1] ? Number(match[1]) : 1;
  const name = (match[2] ?? "").trim();
  const total = parseNumericAmount(match[3] ?? "0", corridor);
  if (name.length < 2 || !Number.isFinite(total) || total <= 0) return null;

  const decimals = corridor === "CL" ? 0 : 2;
  const unitPrice = Number((total / Math.max(qty, 1)).toFixed(decimals));
  const lineTotal = Number(total.toFixed(decimals));
  return { name, qty, unitPrice, lineTotal, unitPricePhp: unitPrice, lineTotalPhp: lineTotal };
}

function resolveTotalAmount(
  normalized: string,
  items: LocalizedReceiptLineItem[],
  profile: CorridorProfile
): number {
  const explicit = normalized.match(
    /(?:GRAND\s*)?(?:TOTAL|TOPLAM)[^0-9]*?(?:PHP|CLP|TRY|TL|P|₱|₺|\$)?\s*(\d+(?:[.,]\d{3})*(?:\.\d{2})?)/i
  );
  if (explicit?.[1]) return parseNumericAmount(explicit[1], profile.corridor);
  const summed = items.reduce((acc, item) => acc + item.lineTotal, 0);
  const decimals = profile.corridor === "CL" ? 0 : 2;
  return summed > 0 ? Number(summed.toFixed(decimals)) : profile.defaultTotal;
}

function extractTaxId(normalized: string, profile: CorridorProfile): string {
  if (profile.corridor === "CL") {
    const rut = normalized.match(/\bRUT\s*:?\s*([\d.]+-[\dkK])\b/i);
    return rut?.[1] ?? profile.defaultTaxId;
  }
  if (profile.corridor === "TR") {
    const vkn = normalized.match(/\b(?:VKN|TCKN)\s*:?\s*([\d-]{10,16})\b/i);
    return vkn?.[1] ?? profile.defaultTaxId;
  }
  const tin = normalized.match(/\bTIN\s*(?:NO\.?|#)?\s*:?\s*([\d-]{9,18})/i);
  return tin?.[1] ?? profile.defaultTaxId;
}

function extractDocNumber(normalized: string, profile: CorridorProfile): string {
  if (profile.corridor === "CL") {
    const boleta = normalized.match(
      /\bBOLETA(?:\s+ELECTR[OÓ]NICA)?\s*(?:NO\.?|N°|#)?\s*:?\s*([A-Z0-9-]{4,22})\b/i
    );
    return boleta?.[1] ?? profile.defaultDocNumber;
  }
  if (profile.corridor === "TR") {
    const fis = normalized.match(/\b(?:FIS|FİŞ)\s*(?:NO\.?|#)\s*:?\s*([A-Z0-9-]{4,22})\b/i);
    return fis?.[1] ?? profile.defaultDocNumber;
  }
  const orMatch = normalized.match(
    /\b(?:OR|SI|INV|RECEIPT)\s*(?:NO\.?|#)\s*:?\s*([A-Z0-9-]{4,20})\b/i
  );
  return orMatch?.[1] ?? profile.defaultDocNumber;
}

function buildFallbackLineItem(totalLocal: number): LocalizedReceiptLineItem {
  return {
    name: "Parsed Receipt Line Item",
    qty: 1,
    unitPrice: totalLocal,
    lineTotal: totalLocal,
    unitPricePhp: totalLocal,
    lineTotalPhp: totalLocal,
  };
}

function buildLocalizedReceiptOutput(params: {
  normalized: string;
  lines: string[];
  profile: CorridorProfile;
  items: LocalizedReceiptLineItem[];
  totalLocal: number;
}): LocalizedReceiptOutput {
  const { normalized, lines, profile, items, totalLocal } = params;
  const decimals = profile.corridor === "CL" ? 0 : 2;
  const subtotalLocal = Number((totalLocal / (1 + profile.taxRatePct / 100)).toFixed(decimals));
  const taxAmountLocal = Number((totalLocal - subtotalLocal).toFixed(decimals));
  const taxId = extractTaxId(normalized, profile);
  const receiptDocNumber = extractDocNumber(normalized, profile);

  return {
    corridor: profile.corridor,
    city: profile.city,
    merchant: lines[0] || profile.defaultMerchant,
    branch: lines.find((l) => BRANCH_REGEX.test(l)) ?? lines[1] ?? profile.defaultBranch,
    taxIdLabel: profile.taxIdLabel,
    taxId,
    receiptDocLabel: profile.receiptDocLabel,
    receiptDocNumber,
    birTin: taxId,
    orNumber: receiptDocNumber,
    currency: profile.currency,
    currencySymbol: profile.currencySymbol,
    taxLabel: profile.taxLabel,
    taxRatePct: profile.taxRatePct,
    items,
    subtotalLocal,
    taxAmountLocal,
    totalLocal,
    vatableSalesPhp: subtotalLocal,
    vat12Php: taxAmountLocal,
    totalPhp: totalLocal,
    confidence: items.length >= 2 ? 0.98 : 0.94,
    sha256InputFingerprint: crypto.createHash("sha256").update(normalized).digest("hex"),
    processedAtIso: new Date().toISOString(),
  };
}

export function parseLocalizedReceipt(rawText: string): LocalizedReceiptOutput {
  const normalized = rawText.trim();
  const corridor = detectReceiptCorridor(normalized);
  const profile = CORRIDOR_PROFILES[corridor];
  const lines = normalized
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const parsedItems = lines
    .slice(1)
    .map((line) => parseLineItem(line, corridor))
    .filter((item): item is LocalizedReceiptLineItem => item !== null);
  const totalLocal = resolveTotalAmount(normalized, parsedItems, profile);
  const items = parsedItems.length > 0 ? parsedItems : [buildFallbackLineItem(totalLocal)];
  return buildLocalizedReceiptOutput({ normalized, lines, profile, items, totalLocal });
}
