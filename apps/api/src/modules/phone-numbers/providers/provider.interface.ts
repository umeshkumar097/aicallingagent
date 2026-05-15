export interface NumberSearchResult {
  number: string;
  countryCode: string;
  region: string;
  monthlyCost: number;
  setupFee: number;
  capabilities: { sms: boolean; voice: boolean; mms: boolean };
  stock: number;
  provider: string;
  gstRate: number;
  priceWithGst: number;
  priceBreakdown: {
    base: number;
    markup: number;
    gst: number;
    total: number;
  };
}

export interface NumberPurchaseResult {
  id: string;
  number: string;
  monthlyCost: number;
  setupFee: number;
}

export interface TelephonyProvider {
  name: string;
  searchNumbers(params: {
    country: string;
    pattern?: string;
    region?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ numbers: NumberSearchResult[]; total: number }>;

  buyNumber(number: string): Promise<NumberPurchaseResult>;

  releaseNumber(numberId: string): Promise<void>;

  configureWebhook?(numberId: string, webhookUrl: string): Promise<void>;
}
