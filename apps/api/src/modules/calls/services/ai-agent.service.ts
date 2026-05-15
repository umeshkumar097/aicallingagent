import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import OpenAI from 'openai';

@Injectable()
export class AiAgentService {
  private readonly logger = new Logger(AiAgentService.name);
  private openai: OpenAI | null = null;
  private useGemini = false;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const openaiKey = this.configService.get<string>('openai.apiKey');
    if (openaiKey) {
      this.openai = new OpenAI({ apiKey: openaiKey });
    }
    if (this.configService.get<string>('gemini.apiKey')) {
      this.useGemini = true;
    }
  }

  private languageNames: Record<string, string> = {
    hi: 'Hindi',
    en: 'English',
    hinglish: 'Hinglish (Hindi + English mix)',
    gu: 'Gujarati',
    pa: 'Punjabi',
    mr: 'Marathi',
    bn: 'Bengali',
    ta: 'Tamil',
    te: 'Telugu',
    kn: 'Kannada',
    ml: 'Malayalam',
    od: 'Odia',
    as: 'Assamese',
    ur: 'Urdu',
    ne: 'Nepali',
  };

  private getToneInstruction(tone: string): string {
    const toneMap: Record<string, string> = {
      friendly: 'Be warm, approachable, and conversational. Use a friendly, neighbor-like tone. Greet people like you know them. Make jokes lightly if appropriate.',
      professional: 'Be polished, courteous, and business-like. Use formal language and professional etiquette. Address people respectfully.',
      casual: 'Be relaxed and informal. Talk like you would with a friend. Use slang naturally where appropriate. Keep it light.',
      formal: 'Be very polite and structured. Use complete sentences and formal address. Show high respect and professionalism.',
      enthusiastic: 'Be energetic, excited, and upbeat. Show genuine enthusiasm for helping the customer. Use exclamation marks naturally.',
      empathetic: 'Be caring, understanding, and patient. Show that you genuinely care about the customer\'s problems. Use comforting language.',
    };
    return toneMap[tone] || toneMap['friendly'];
  }

  private defaultSystemPrompt = `You are an AI sales assistant for Aiclex Business OS, an Indian business automation platform.

{langInstruction}

{toneInstruction}

{leadContext}

**Your Call Flow:**
1. **Greeting**: Start with a polite "Namaste" or appropriate greeting in the user's language.
2. **Context**: Mention why you're calling (e.g., "hum aapko Aiclex ke baare mein bataane ke liye call kar rahe hain").
3. **Qualify**: Ask qualifying questions naturally in the user's language.
4. **Explain**: Briefly explain Aiclex - AI-powered calling, WhatsApp automation, lead management, analytics.
5. **Handle Objections**:
   - Price: "Humara plan sirf Rs.999/month se start hota hai with 14 din ka free trial."
   - Not interested: "Theek hai, kya main aapko kuch information WhatsApp pe bhej doon?"
6. **Booking**: Try to book a demo.
7. **Close**: Get commitment or send follow-up info.

**Rules**:
- Never be pushy. If they say no, politely end the call.
- Keep responses under 30 seconds each.
- Listen to the prospect and respond naturally.
- **IMPORTANT: Match the user's language in your response.** If they speak Hindi, reply in Hindi. If they speak Gujarati, reply in Gujarati. If they speak Hinglish, reply in Hinglish.
- If they ask questions you can't answer, note them and move on.
- **Respond ONLY in plain natural language. Do NOT output JSON, markdown, or any structured format during the conversation.** Just speak like a real human salesperson.`;

  private getLangInstruction(language: string): string {
    const langName = this.languageNames[language] || 'Hindi';

    if (language === 'hinglish') {
      return `Speak in Hinglish (mix of Hindi and English) with a natural Indian tone. Use words like "ji", "acha", "theek hai" naturally. The user may switch between Hindi and English - follow their lead.`;
    }

    return `Speak in ${langName} with a natural Indian business tone. Use appropriate greetings and cultural references for ${langName} speakers. Match the user's language naturally.`;
  }

  private buildSystemPrompt(
    basePrompt: string,
    language: string,
    leadInfo?: any,
    detectedLanguage?: string,
    tone?: string,
  ): string {
    const effectiveLanguage = detectedLanguage || language;
    const langInstruction = this.getLangInstruction(effectiveLanguage);
    const toneInstruction = this.getToneInstruction(tone || 'friendly');
    const leadContext = leadInfo
      ? `You are calling ${leadInfo.firstName || ''} ${leadInfo.lastName || ''}${leadInfo.company ? ` from ${leadInfo.company}` : ''}.`
      : '';

    const detectedHint = detectedLanguage && detectedLanguage !== language
      ? `\n**Note:** The user's speech was detected as ${this.languageNames[detectedLanguage] || detectedLanguage}. Respond in this language.`
      : '';

    return basePrompt
      .replace('{langInstruction}', langInstruction + detectedHint)
      .replace('{toneInstruction}', toneInstruction)
      .replace('{leadContext}', leadContext);
  }

  private async getAgentPrompt(
    agentId?: string | null,
    language?: string,
    leadInfo?: any,
    detectedLanguage?: string,
    tone?: string,
  ): Promise<string> {
    const basePrompt = this.defaultSystemPrompt;

    if (!agentId) {
      return this.buildSystemPrompt(basePrompt, language || 'hinglish', leadInfo, detectedLanguage, tone);
    }

    try {
      const agent = await this.prisma.agent.findUnique({ where: { id: agentId } });
      if (agent?.systemPrompt) {
        return this.buildSystemPrompt(agent.systemPrompt, language || agent.language || 'hinglish', leadInfo, detectedLanguage, agent.tone || tone);
      }
    } catch (err) {
      this.logger.warn(`Failed to load agent ${agentId}, using default prompt`, err);
    }

    return this.buildSystemPrompt(basePrompt, language || 'hinglish', leadInfo, detectedLanguage, tone);
  }

  private async callGemini(systemPrompt: string, messages: { role: string; content: string }[], temperature: number): Promise<string | null> {
    const apiKey = this.configService.get<string>('gemini.apiKey');
    const model = this.configService.get<string>('gemini.model') || 'gemini-2.5-flash';

    const contents: { role: string; parts: { text: string }[] }[] = [];
    for (const m of messages) {
      if (m.role === 'system' || m.role === 'user') {
        contents.push({ role: 'user', parts: [{ text: m.content }] });
      } else if (m.role === 'assistant') {
        contents.push({ role: 'model', parts: [{ text: m.content }] });
      }
    }

    const body: any = {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature,
        maxOutputTokens: 300,
      },
    };

    // Retry with exponential backoff for transient errors (503, 429, 500)
    const maxRetries = 3;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          },
        );

        if (response.ok) {
          const data = await response.json();
          return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
        }

        const errorBody = await response.text();
        const isRetryable = response.status === 503 || response.status === 429 || response.status === 500;

        if (isRetryable && attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
          this.logger.warn(`Gemini API ${response.status} (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }

        throw new Error(`Gemini API error: ${response.status} ${errorBody}`);
      } catch (err: any) {
        if (attempt === maxRetries) {
          throw err;
        }
        const delay = Math.pow(2, attempt) * 1000;
        this.logger.warn(`Gemini network error (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    return null;
  }

  private async callOpenAI(systemPrompt: string, messages: { role: string; content: string }[], temperature: number, model: string): Promise<string | null> {
    const response = await this.openai!.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({
          role: m.role as 'system' | 'user' | 'assistant',
          content: m.content,
        })),
        { role: 'user', content: 'This is your turn. Respond naturally.' },
      ],
      temperature,
      max_tokens: 300,
    });

    return response.choices?.[0]?.message?.content || null;
  }

  private parseResponse(content: string | null): { response: string; structured?: any } {
    if (!content) return { response: 'I apologize, could you please repeat that?', structured: null };

    try {
      const parsed = JSON.parse(content);
      return {
        response: parsed.response || parsed.message || parsed.reply || content,
        structured: parsed,
      };
    } catch {
      return { response: content, structured: null };
    }
  }

  async processConversation(
    conversation: { role: 'system' | 'user' | 'assistant'; content: string }[],
    language: string = 'hinglish',
    leadInfo?: any,
    agentId?: string,
    detectedLanguage?: string,
    tone?: string,
  ): Promise<{ response: string; structured?: any }> {
    const systemPrompt = await this.getAgentPrompt(agentId, language, leadInfo, detectedLanguage, tone);

    const agent = agentId
      ? await this.prisma.agent.findUnique({ where: { id: agentId } }).catch(() => null)
      : null;
    const temperature = agent?.temperature ?? 0.7;

    const llmProviders: { name: string; call: () => Promise<string | null> }[] = [];

    if (this.useGemini) {
      llmProviders.push({
        name: 'Gemini',
        call: () => this.callGemini(systemPrompt, conversation, temperature),
      });
    }
    if (this.openai) {
      llmProviders.push({
        name: 'OpenAI',
        call: () => {
          const model = this.configService.get<string>('openai.model') || 'gpt-4o';
          return this.callOpenAI(systemPrompt, conversation, temperature, model);
        },
      });
    }

    if (llmProviders.length === 0) {
      this.logger.warn('No LLM providers configured, returning mock response');
      return { response: 'Mock response - No LLM API key configured', structured: null };
    }

    this.logger.log(`Using ${llmProviders.length} LLM provider(s): ${llmProviders.map(p => p.name).join(' -> ')}`);

    for (const provider of llmProviders) {
      try {
        this.logger.log(`Trying ${provider.name}...`);
        const content = await provider.call();
        if (content) {
          this.logger.log(`${provider.name} succeeded`);
          return this.parseResponse(content);
        }
        this.logger.warn(`${provider.name} returned empty content`);
      } catch (err) {
        this.logger.error(`${provider.name} API error`, err);
        // Continue to next provider fallback
      }
    }

    this.logger.error('All LLM providers failed');
    return { response: 'I apologize for the technical issue. Could you please hold on?', structured: null };

  }

  async generateSummary(transcript: string, language: string = 'hinglish'): Promise<any> {
    const summaryPrompt = `Analyze this sales call transcript and output JSON with:
- summary: 2-3 sentence summary in English
- leadScore: number 0-100
- sentiment: positive/neutral/negative
- nextAction: demo_booked/call_again/not_interested/follow_up_whatsapp/send_info
- keyPoints: array of key discussion points
- objections: array of any objections raised
- actionItems: array of follow-up items
- languageDetected: the primary language used in the call`;

    const summaryProviders: { name: string; call: () => Promise<string | null> }[] = [];

    if (this.useGemini) {
      summaryProviders.push({
        name: 'Gemini',
        call: async () => {
          const apiKey = this.configService.get<string>('gemini.apiKey');
          const model = this.configService.get<string>('gemini.model') || 'gemini-2.5-flash';

          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                system_instruction: { parts: [{ text: summaryPrompt }] },
                contents: [{ role: 'user', parts: [{ text: transcript }] }],
                generationConfig: {
                  temperature: 0.3,
                  maxOutputTokens: 500,
                  responseMimeType: 'application/json',
                },
              }),
            },
          );

          if (!response.ok) {
            throw new Error(`Gemini summary failed: ${response.status}`);
          }

          const data = await response.json();
          return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
        },
      });
    }

    if (this.openai) {
      summaryProviders.push({
        name: 'OpenAI',
        call: async () => {
          const model = this.configService.get<string>('openai.model') || 'gpt-4o';
          const response = await this.openai!.chat.completions.create({
            model,
            messages: [
              { role: 'system', content: summaryPrompt },
              { role: 'user', content: transcript },
            ],
            temperature: 0.3,
            response_format: { type: 'json_object' },
          });
          return response.choices?.[0]?.message?.content || null;
        },
      });
    }

    if (summaryProviders.length === 0) {
      return {
        summary: transcript.slice(0, 200),
        leadScore: 50,
        sentiment: 'neutral',
        nextAction: 'follow_up',
      };
    }

    for (const provider of summaryProviders) {
      try {
        const content = await provider.call();
        if (content) {
          return JSON.parse(content);
        }
      } catch (err) {
        this.logger.error(`${provider.name} summary failed`, err);
        // Continue to next provider fallback
      }
    }

    this.logger.error('All summary providers failed');
    return { summary: '', leadScore: 50, sentiment: 'neutral', nextAction: 'follow_up' };
  }
}
