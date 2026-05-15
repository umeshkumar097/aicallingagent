import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CallProvider } from './call-provider.interface';
import axios from 'axios';

@Injectable()
export class PlivoProvider implements CallProvider {
  private readonly logger = new Logger(PlivoProvider.name);
  private authId: string;
  private authToken: string;
  private baseUrl = 'https://api.plivo.com/v1/Account';

  constructor(private configService: ConfigService) {
    this.authId = this.configService.get<string>('plivo.authId') || '';
    this.authToken = this.configService.get<string>('plivo.authToken') || '';
  }

  private getAuth() {
    return {
      username: this.authId,
      password: this.authToken,
    };
  }

  async initiateCall(to: string, from?: string, options?: any): Promise<{ callSid: string; providerData?: any }> {
    const fromNumber = from || this.configService.get<string>('plivo.phoneNumber') || '';
    
    if (!this.authId || !this.authToken) {
      throw new Error('Plivo not configured: missing authId or authToken');
    }
    if (!fromNumber) {
      throw new Error('Plivo phone number not configured');
    }

    const baseUrl = this.configService.get<string>('apiUrl') || this.configService.get<string>('frontendUrl') || '';
    
    if (!baseUrl || baseUrl.includes('localhost')) {
      throw new Error(
        'Plivo requires a publicly accessible answer_url. ' +
        'Please set API_URL to your public domain (e.g., https://yourdomain.com) ' +
        'or use a tunnel like ngrok in development.'
      );
    }
    
    const answerUrl = options?.url || `${baseUrl}/api/v1/webhooks/plivo/answer`;
    const hangupUrl = options?.statusCallback || `${baseUrl}/api/v1/webhooks/plivo/hangup`;

    try {
      const response = await axios.post(
        `${this.baseUrl}/${this.authId}/Call/`,
        {
          from: fromNumber,
          to: to,
          answer_url: answerUrl,
          answer_method: 'POST',
          hangup_url: hangupUrl,
          hangup_method: 'POST',
          caller_name: 'Aiclex AI',
        },
        { auth: this.getAuth() },
      );

      this.logger.log(`Plivo call initiated: ${response.data.request_uuid}`);

      return {
        callSid: response.data.request_uuid,
        providerData: response.data,
      };
    } catch (error: any) {
      this.logger.error('Plivo call initiation failed', error.response?.data || error.message);
      throw new Error(`Plivo call failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async endCall(callSid: string): Promise<void> {
    if (!this.authId || !this.authToken) {
      throw new Error('Plivo not configured');
    }

    try {
      await axios.delete(
        `${this.baseUrl}/${this.authId}/Call/${callSid}/`,
        { auth: this.getAuth() },
      );
      this.logger.log(`Plivo call ended: ${callSid}`);
    } catch (error: any) {
      this.logger.error(`Failed to end Plivo call ${callSid}`, error.response?.data || error.message);
      throw error;
    }
  }

  async getCallStatus(callSid: string): Promise<string> {
    if (!this.authId || !this.authToken) {
      throw new Error('Plivo not configured');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/${this.authId}/Call/${callSid}/`,
        { auth: this.getAuth() },
      );
      return response.data.call_status || 'unknown';
    } catch (error: any) {
      this.logger.error(`Failed to get Plivo call status ${callSid}`, error.response?.data || error.message);
      return 'unknown';
    }
  }

  async getRecordingUrl(callSid: string): Promise<string | null> {
    if (!this.authId || !this.authToken) {
      return null;
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/${this.authId}/Recording/`,
        {
          auth: this.getAuth(),
          params: { call_uuid: callSid },
        },
      );
      
      if (response.data.objects && response.data.objects.length > 0) {
        return response.data.objects[0].recording_url;
      }
      return null;
    } catch (error: any) {
      this.logger.error(`Failed to get Plivo recording ${callSid}`, error.response?.data || error.message);
      return null;
    }
  }
}
