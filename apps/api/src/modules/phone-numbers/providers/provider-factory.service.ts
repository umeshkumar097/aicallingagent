import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TelephonyProvider, NumberSearchResult, NumberPurchaseResult } from './provider.interface';
import { PlivoProvider } from './plivo.provider';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class ProviderFactory {
  private readonly logger = new Logger(ProviderFactory.name);
  private providers: Map<string, TelephonyProvider> = new Map();

  constructor(
    private configService: ConfigService,
    private plivoProvider: PlivoProvider,
    private prisma: PrismaService,
  ) {
    this.register('plivo', plivoProvider);
  }

  register(name: string, provider: TelephonyProvider) {
    this.providers.set(name, provider);
  }

  getProvider(name: string): TelephonyProvider {
    const p = this.providers.get(name);
    if (!p) throw new Error(`Provider "${name}" not available`);
    return p;
  }

  getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  async searchFromBestProvider(country: string, pattern?: string, region?: string): Promise<{ numbers: NumberSearchResult[]; total: number; provider: string }> {
    const providerMap: Record<string, string> = {
      IN: 'plivo', US: 'twilio', GB: 'twilio', AE: 'twilio', CA: 'twilio',
    };
    const providerName = providerMap[country] || 'plivo';
    const provider = this.getProvider(providerName);

    const result = await provider.searchNumbers({ country, pattern, region, limit: 20 });
    return { ...result, provider: providerName };
  }

  async buyNumber(providerName: string, number: string): Promise<NumberPurchaseResult> {
    const provider = this.getProvider(providerName);
    return provider.buyNumber(number);
  }

  async releaseNumber(providerName: string, numberId: string): Promise<void> {
    const provider = this.getProvider(providerName);
    return provider.releaseNumber(numberId);
  }
}
