import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ValidationResult {
  documentType: 'GST_CERTIFICATE' | 'COI' | 'UDYAM' | 'MSME' | 'OTHER' | 'UNKNOWN';
  extractedBusinessName: string | null;
  extractedGstNumber: string | null;
  extractedPan: string | null;
  matchesSubmittedName: boolean;
  isValidDocument: boolean;
  issues: string[];
  rawText: string;
}

@Injectable()
export class DocumentValidatorService {
  private readonly logger = new Logger(DocumentValidatorService.name);
  private readonly apiKey: string;
  private readonly model: string;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('gemini.apiKey')!;
    this.model = this.configService.get<string>('gemini.model') || 'gemini-2.5-flash';
  }

  async validateDocument(
    fileBuffer: Buffer,
    mimeType: string,
    expectedType: 'gst' | 'business',
    submittedBusinessName: string,
  ): Promise<ValidationResult> {
    const prompt = `You are a document validation expert. Analyze this document image/PDF and extract information in JSON format.

Document field expected: ${expectedType === 'gst' ? 'GST Certificate' : 'Business Registration Certificate (COI/Udyam/MSME)'}

Extract the following from the document:
1. documentType: Identify the document type exactly as one of: "GST_CERTIFICATE", "COI", "UDYAM", "MSME", "OTHER", "UNKNOWN"
2. extractedBusinessName: The registered business/company name as it appears on the document
3. extractedGstNumber: The GSTIN number if visible (format: XXAAAAA0000X1Z5), otherwise null
4. extractedPan: The PAN number if visible (format: AAAAA0000X), otherwise null
5. isValidDocument: true if this document appears to be the type it claims to be for its field
6. issues: Array of descriptive issues found (empty array if none)

Rules for validation:
- If field is "gst", the document MUST be a GST certificate (has GSTIN in proper format, mentions GST registration)
- If field is "business", the document MUST be a COI (Certificate of Incorporation), Udyam Registration, or MSME certificate
- Check if the extracted business name matches or closely relates to "${submittedBusinessName}"
- Flag any discrepancies in business name
- Flag if the document seems to be a different type than expected

Return ONLY valid JSON with these exact keys:
{
  "documentType": string,
  "extractedBusinessName": string | null,
  "extractedGstNumber": string | null,
  "extractedPan": string | null,
  "isValidDocument": boolean,
  "issues": string[],
  "rawText": string
}`;

    try {
      const base64Data = fileBuffer.toString('base64');

      const body = {
        contents: [{
          role: 'user',
          parts: [
            { inline_data: { mime_type: mimeType, data: base64Data } },
            { text: prompt },
          ],
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1024,
          responseMimeType: 'application/json',
        },
      };

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
      );

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Gemini API error: ${response.status} ${errorBody}`);
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

      const result = JSON.parse(text);

      return {
        documentType: result.documentType || 'UNKNOWN',
        extractedBusinessName: result.extractedBusinessName || null,
        extractedGstNumber: result.extractedGstNumber || null,
        extractedPan: result.extractedPan || null,
        matchesSubmittedName: this.nameMatches(result.extractedBusinessName, submittedBusinessName),
        isValidDocument: result.isValidDocument === true,
        issues: result.issues || [],
        rawText: result.rawText || '',
      };
    } catch (err) {
      this.logger.error('Document validation failed', err);
      return {
        documentType: 'UNKNOWN',
        extractedBusinessName: null,
        extractedGstNumber: null,
        extractedPan: null,
        matchesSubmittedName: false,
        isValidDocument: false,
        issues: ['Document validation service error'],
        rawText: '',
      };
    }
  }

  private nameMatches(extracted: string | null, submitted: string): boolean {
    if (!extracted) return false;
    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const ext = normalize(extracted);
    const sub = normalize(submitted);
    if (ext === sub) return true;
    if (ext.includes(sub) || sub.includes(ext)) return true;
    const extWords = new Set(ext.split(/\s+/));
    const subWords = sub.split(/\s+/);
    const common = subWords.filter((w) => extWords.has(w)).length;
    return common >= Math.min(subWords.length, 2);
  }
}
