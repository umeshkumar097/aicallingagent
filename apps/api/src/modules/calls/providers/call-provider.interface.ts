export interface CallProvider {
  initiateCall(to: string, from: string, options?: any): Promise<{ callSid: string; providerData?: any }>;
  endCall(callSid: string): Promise<void>;
  getCallStatus(callSid: string): Promise<string>;
  getRecordingUrl(callSid: string): Promise<string | null>;
}
