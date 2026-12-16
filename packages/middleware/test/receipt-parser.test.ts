import { describe, expect, it } from "vitest";
import { detectReceiptCorridor, parseLocalizedReceipt } from "../src/receipt-parser.js";

describe("Multi-corridor receipt OCR parser (FR-14: Manila PH · Santiago CL · Istanbul TR)", () => {
  it("parses Manila Philippine BIR receipt with PHP currency, TIN, OR number, and 12% VAT", () => {
    const phReceipt = [
      "JOLLIBEE FOODS CORPORATION",
      "Bonifacio High Street Branch, Taguig",
      "TIN: 000-388-771-000 VAT",
      "OR NO: OR-2026-49102",
      "1x Chickenjoy 2pc w/ Rice PHP 179.00",
      "1x Jolly Spaghetti Regular PHP 66.00",
      "TOTAL PHP 245.00",
    ].join("\n");

    expect(detectReceiptCorridor(phReceipt)).toBe("PH");
    const parsed = parseLocalizedReceipt(phReceipt);
    expect(parsed.corridor).toBe("PH");
    expect(parsed.currency).toBe("PHP");
    expect(parsed.taxIdLabel).toBe("BIR TIN");
    expect(parsed.taxId).toBe("000-388-771-000");
    expect(parsed.receiptDocNumber).toBe("OR-2026-49102");
    expect(parsed.items).toHaveLength(2);
    expect(parsed.totalLocal).toBe(245);
    expect(parsed.vat12Php).toBeCloseTo(26.25, 2);
  });

  it("parses Santiago Chile Boleta Electrónica with CLP currency, RUT, Boleta No, and 19% IVA", () => {
    const clReceipt = [
      "CAFÉ COLMADO LASTARRIA SPA",
      "Merced 346, Barrio Lastarria, Santiago",
      "RUT: 76.482.910-4",
      "BOLETA ELECTRONICA NO: BOL-2026-84120",
      "1x Café Cortado Doble CLP 3,400",
      "1x Empanada de Pino Artesanal CLP 2,900",
      "1x Media Luna Mantequilla CLP 1,800",
      "TOTAL CLP 8,100",
    ].join("\n");

    expect(detectReceiptCorridor(clReceipt)).toBe("CL");
    const parsed = parseLocalizedReceipt(clReceipt);
    expect(parsed.corridor).toBe("CL");
    expect(parsed.city).toBe("Santiago, CL");
    expect(parsed.currency).toBe("CLP");
    expect(parsed.currencySymbol).toBe("CLP $");
    expect(parsed.taxIdLabel).toBe("RUT");
    expect(parsed.taxId).toBe("76.482.910-4");
    expect(parsed.receiptDocLabel).toBe("Boleta No");
    expect(parsed.receiptDocNumber).toBe("BOL-2026-84120");
    expect(parsed.items).toHaveLength(3);
    expect(parsed.items[0]?.lineTotal).toBe(3400);
    expect(parsed.totalLocal).toBe(8100);
    expect(parsed.taxRatePct).toBe(19);
    expect(parsed.subtotalLocal + parsed.taxAmountLocal).toBe(8100);
  });

  it("parses Istanbul Türkiye bakery receipt with TRY currency, VKN, Fiş No, and 10% KDV", () => {
    const trReceipt = [
      "KARAKÖY GÜLLÜOĞLU BAKERY",
      "Kemankeş Karamustafapaşa, Beyoğlu, Istanbul",
      "VKN: 491-028-3746",
      "FIS NO: FIS-2026-59204",
      "1x Fıstıklı Baklava (250g) TRY 420.00",
      "2x Türk Çayı Bardak TRY 90.00",
      "1x Sade Su Böreği Porsiyon TRY 180.00",
      "TOTAL TRY 690.00",
    ].join("\n");

    expect(detectReceiptCorridor(trReceipt)).toBe("TR");
    const parsed = parseLocalizedReceipt(trReceipt);
    expect(parsed.corridor).toBe("TR");
    expect(parsed.city).toBe("Istanbul, TR");
    expect(parsed.currency).toBe("TRY");
    expect(parsed.currencySymbol).toBe("₺");
    expect(parsed.taxIdLabel).toBe("VKN");
    expect(parsed.taxId).toBe("491-028-3746");
    expect(parsed.receiptDocLabel).toBe("Fiş No");
    expect(parsed.receiptDocNumber).toBe("FIS-2026-59204");
    expect(parsed.items).toHaveLength(3);
    expect(parsed.items[1]?.qty).toBe(2);
    expect(parsed.items[1]?.unitPrice).toBe(45);
    expect(parsed.totalLocal).toBe(690);
    expect(parsed.taxRatePct).toBe(10);
    expect(parsed.taxAmountLocal).toBeCloseTo(62.73, 2);
  });
});
