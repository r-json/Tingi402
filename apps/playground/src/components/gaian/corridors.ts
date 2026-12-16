export type GaianCorridorId = "PH" | "BR" | "CO" | "AR" | "TH";

export interface GaianCorridorMeta {
  id: GaianCorridorId;
  region: "APAC" | "LatAm";
  countryName: string;
  currency: string;
  currencyName: string;
  symbol: string;
  railLabel: string;
  merchantLabel: string;
  cityLabel: string;
  sampleQr: string;
  fallbackRate: number;
}

export const GAIAN_CORRIDORS: readonly GaianCorridorMeta[] = [
  {
    id: "PH",
    region: "APAC",
    countryName: "Philippines",
    currency: "PHP",
    currencyName: "Philippine Pesos",
    symbol: "₱",
    railLabel: "QRPh / GCash",
    merchantLabel: "TINGI402 DEV SHOP",
    cityLabel: "Taguig, PH",
    sampleQr:
      "00020101021127580012com.p2pqrpay0111GXCHPHM2XXX0208999644030411091712345675204601653036085802PH5917TINGI402 DEV SHOP6006TAGUIG63040BF7",
    fallbackRate: 63.25,
  },
  {
    id: "BR",
    region: "LatAm",
    countryName: "Brazil",
    currency: "BRL",
    currencyName: "Brazilian Reais",
    symbol: "R$",
    railLabel: "PIX QR",
    merchantLabel: "TINGI402 DEV SHOP",
    cityLabel: "São Paulo, BR",
    sampleQr:
      "00020101021126380014br.gov.bcb.pix0116dev@tingi402.xyz5204000053039865802BR5917TINGI402 DEV SHOP6009SAO PAULO62070503***6304E9C1",
    fallbackRate: 5.73,
  },
  {
    id: "CO",
    region: "LatAm",
    countryName: "Colombia",
    currency: "COP",
    currencyName: "Colombian Pesos",
    symbol: "$",
    railLabel: "Colombia QR",
    merchantLabel: "TINGI402 BOGOTA",
    cityLabel: "Bogotá, CO",
    sampleQr:
      "00020101021126320014CO.COM.CRB.P2P011030012345675204581253031705802CO5915TINGI402 BOGOTA6006BOGOTA6304D586",
    fallbackRate: 3485.0,
  },
  {
    id: "AR",
    region: "LatAm",
    countryName: "Argentina",
    currency: "ARS",
    currencyName: "Argentine Pesos",
    symbol: "$",
    railLabel: "Transferencias QR",
    merchantLabel: "TINGI402 BA",
    cityLabel: "Buenos Aires, AR",
    sampleQr:
      "00020101021126440014ar.com.redlink012200000031000123456789015204581253030325802AR5911TINGI402 BA6012BUENOS AIRES6304C4A8",
    fallbackRate: 1618.0,
  },
  {
    id: "TH",
    region: "APAC",
    countryName: "Thailand",
    currency: "THB",
    currencyName: "Thai Baht",
    symbol: "฿",
    railLabel: "PromptPay QR",
    merchantLabel: "TINGI402 BANGKOK",
    cityLabel: "Bangkok, TH",
    sampleQr: "00020101021129370016A0000006770101110113006681234567853037645802TH6304823E",
    fallbackRate: 32.67,
  },
] as const;

export function getGaianCorridor(country: string): GaianCorridorMeta {
  const upper = country.trim().toUpperCase();
  return GAIAN_CORRIDORS.find((c) => c.id === upper) ?? GAIAN_CORRIDORS[0]!;
}

export function formatCorridorFiat(amount: number, corridor: GaianCorridorMeta): string {
  const formatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${corridor.symbol}${formatted} ${corridor.currency}`;
}
