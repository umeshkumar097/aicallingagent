import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CallProvider } from './call-provider.interface';
import { PlivoProvider } from './plivo.provider';

@Injectable()
export class CallProviderFactory {
  constructor(
    private configService: ConfigService,
    private plivoProvider: PlivoProvider,
  ) {}

  getProvider(name?: string): CallProvider {
    return this.plivoProvider;
  }
}
