import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TelephonyProvider, NumberSearchResult, NumberPurchaseResult } from './provider.interface';

@Injectable()
export class PlivoProvider implements TelephonyProvider {
  name = 'plivo';
  private readonly logger = new Logger(PlivoProvider.name);
  private readonly baseUrl = 'https://api.plivo.com/v1/Account';
  private authId: string;
  private authToken: string;

  constructor(private configService: ConfigService) {
    this.authId = this.configService.get<string>('plivo.authId') || '';
    this.authToken = this.configService.get<string>('plivo.authToken') || '';
  }

  private getHeaders(): Headers {
    const h = new Headers();
    h.set('Authorization', 'Basic ' + Buffer.from(`${this.authId}:${this.authToken}`).toString('base64'));
    h.set('Content-Type', 'application/json');
    return h;
  }

  private getUrl(path: string): string {
    return `${this.baseUrl}/${this.authId}${path}`;
  }

  async searchNumbers(params: {
    country: string;
    pattern?: string;
    region?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ numbers: NumberSearchResult[]; total: number }> {
    const q = new URLSearchParams();
    q.set('country_iso', params.country);
    q.set('type', 'local');
    if (params.pattern) q.set('pattern', params.pattern);
    if (params.region) q.set('region', params.region);
    if (params.limit) q.set('limit', String(params.limit || 20));
    if (params.offset) q.set('offset', String(params.offset || 0));

    const url = this.getUrl(`/PhoneNumber/?${q}`);
    this.logger.log(`[Plivo] Searching numbers: ${url}`);

    const res = await fetch(url, { headers: this.getHeaders() });
    const rawText = await res.text();

    if (!res.ok) {
      this.logger.error(`[Plivo] Search failed: ${res.status} ${rawText}`);
      throw new Error(`Plivo search failed: ${res.status} ${rawText}`);
    }

    let data: any;
    try {
      data = JSON.parse(rawText);
    } catch {
      this.logger.error(`[Plivo] Invalid JSON response: ${rawText}`);
      throw new Error('Plivo returned invalid JSON');
    }

    this.logger.log(`[Plivo] Response meta: ${JSON.stringify(data.meta)}`);

    const objects = data.objects || [];
    if (objects.length === 0) {
      this.logger.warn(`[Plivo] No numbers returned. Full response: ${JSON.stringify(data, null, 2)}`);
    }

    return {
      numbers: objects.map((n: any) => {
        const rawNumber = n.number || '';
        const formattedNumber = rawNumber.startsWith('+') ? rawNumber : `+${rawNumber}`;
        let monthlyRental = parseFloat(n.monthly_rental_rate || n.monthly_rental || '0');
        const setupFee = parseFloat(n.setup_fee || '0');

        // Plivo returns USD for some accounts, INR for others
        // If value < 100, assume it's USD and convert to INR (~83 INR/USD)
        if (monthlyRental > 0 && monthlyRental < 100) {
          monthlyRental = Math.round(monthlyRental * 83);
        }

        const baseCost = monthlyRental > 0 ? monthlyRental : 260;
        const markupPct = this.configService.get<number>('plivo.markupPct') || 20;
        const markupAmount = Math.round(baseCost * (markupPct / 100));
        const subtotal = baseCost + markupAmount;
        const gstRate = 18;
        const gstAmount = Math.round(subtotal * (gstRate / 100));
        const totalWithGst = subtotal + gstAmount;

        return {
          number: formattedNumber,
          countryCode: params.country,
          region: n.region || '',
          monthlyCost: baseCost,
          setupFee: setupFee,
          capabilities: { sms: true, voice: true, mms: false },
          stock: parseInt(n.stock) || 1,
          provider: 'plivo',
          gstRate,
          priceWithGst: totalWithGst,
          priceBreakdown: {
            base: baseCost,
            markup: markupAmount,
            gst: gstAmount,
            total: totalWithGst,
          },
        };
      }),
      total: data.meta?.total_count || objects.length,
    };
  }

  async buyNumber(number: string): Promise<NumberPurchaseResult> {
    const res = await fetch(this.getUrl(`/PhoneNumber/${number}/`), {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        app_id: '',
        verification_info: {
          business_name: 'Aiclex Business OS',
          business_type: 'Private Limited',
          address: 'Business Address',
          city: 'City', state: 'State', pincode: '000000',
          country_iso: 'IN',
          authorized_person_name: 'Authorized Person',
          authorized_person_email: 'email@example.com',
          authorized_person_phone: '+910000000000',
          business_document_type: 'gstin',
          business_document_value: 'GSTIN',
          identity_document_type: 'pan',
          identity_document_value: 'PAN',
        },
      }),
    });
    if (!res.ok) throw new Error(`Plivo buy failed: ${await res.text()}`);
    const data = await res.json();
    return {
      id: data.id || data.number,
      number: data.number || number,
      monthlyCost: parseFloat(data.monthly_rental || '0'),
      setupFee: parseFloat(data.setup_fee || '0'),
    };
  }

  async releaseNumber(numberId: string): Promise<void> {
    const res = await fetch(this.getUrl(`/PhoneNumber/${numberId}/`), {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Plivo release failed: ${await res.text()}`);
  }
}
