import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface PlivoNumberSearchResult {
  number: string;
  country_iso: string;
  region: string;
  monthly_rental: string;
  setup_fee: string;
  minute_cost: string;
  rate: string;
  stock: string;
  type: string;
}

@Injectable()
export class PlivoService {
  private readonly logger = new Logger(PlivoService.name);
  private readonly baseUrl = 'https://api.plivo.com/v1/Account';

  constructor(private configService: ConfigService) {}

  private getAuth() {
    const authId = this.configService.get<string>('plivo.authId');
    const authToken = this.configService.get<string>('plivo.authToken');
    if (!authId || !authToken) throw new Error('Plivo not configured');
    return { authId, authToken };
  }

  private getHeaders(): Headers {
    const { authId, authToken } = this.getAuth();
    const headers = new Headers();
    headers.set('Authorization', 'Basic ' + Buffer.from(`${authId}:${authToken}`).toString('base64'));
    headers.set('Content-Type', 'application/json');
    return headers;
  }

  private getUrl(path: string): string {
    const { authId } = this.getAuth();
    return `${this.baseUrl}/${authId}${path}`;
  }

  async searchNumbers(params: {
    countryIso?: string;
    type?: string;
    pattern?: string;
    region?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ numbers: PlivoNumberSearchResult[]; total: number; markupPct: number }> {
    const query = new URLSearchParams();
    query.set('country_iso', params.countryIso || 'IN');
    query.set('type', params.type || 'local');
    if (params.pattern) query.set('pattern', params.pattern);
    if (params.region) query.set('region', params.region);
    if (params.limit) query.set('limit', String(params.limit));
    if (params.offset) query.set('offset', String(params.offset));

    const url = this.getUrl(`/PhoneNumber/?${query}`);
    this.logger.log(`[PlivoService] Searching: ${url}`);

    const response = await fetch(url, {
      headers: this.getHeaders(),
    });

    const rawText = await response.text();
    if (!response.ok) {
      this.logger.error(`[PlivoService] Search failed: ${response.status} ${rawText}`);
      throw new Error(`Plivo search failed: ${response.status} ${rawText}`);
    }

    let data: any;
    try {
      data = JSON.parse(rawText);
    } catch {
      this.logger.error(`[PlivoService] Invalid JSON: ${rawText}`);
      throw new Error('Plivo returned invalid JSON');
    }

    const objects = data.objects || [];
    if (objects.length === 0) {
      this.logger.warn(`[PlivoService] No numbers. Response: ${JSON.stringify(data, null, 2)}`);
    }

    const markupPct = this.configService.get<number>('plivo.markupPct') || 20;

    return {
      numbers: objects.map((n: any) => ({
        number: n.number?.startsWith('+') ? n.number : `+${n.number}`,
        country_iso: n.country_iso,
        region: n.region,
        monthly_rental: n.monthly_rental_rate || n.monthly_rental || '0',
        setup_fee: n.setup_fee || '0',
        minute_cost: n.minute_cost || '0.0',
        rate: n.rate,
        stock: n.stock,
        type: n.type,
      })),
      total: data.meta?.total_count || objects.length,
      markupPct,
    };
  }

  async buyNumber(number: string): Promise<{ plivoId: string; number: string; monthlyRent: number; setupFee: number }> {
    const response = await fetch(this.getUrl(`/PhoneNumber/${number}/`), {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        app_id: '',
        verification_info: {
          business_name: 'Aiclex Business OS',
          business_type: 'Private Limited',
          address: 'Business Address',
          city: 'City',
          state: 'State',
          pincode: '000000',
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

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Plivo buy failed: ${response.status} ${err}`);
    }

    const data = await response.json();
    return {
      plivoId: data.id || data.number,
      number: data.number || number,
      monthlyRent: parseFloat(data.monthly_rental || '0'),
      setupFee: parseFloat(data.setup_fee || '0'),
    };
  }

  async getAccountNumbers(params?: { limit?: number; offset?: number }): Promise<any[]> {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));

    const response = await fetch(this.getUrl(`/PhoneNumber/?${query}`), {
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Plivo list failed: ${response.status} ${err}`);
    }

    const data = await response.json();
    return data.objects || [];
  }
}