import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAgentDto } from './dto/create-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';

@Injectable()
export class AgentsService {
  private readonly logger = new Logger(AgentsService.name);

  constructor(private prisma: PrismaService) {}

  private defaultSystemPrompt = `You are an AI sales assistant for Aiclex Business OS, an Indian business automation platform.

{langInstruction}

{leadContext}

**Your Call Flow:**
1. **Greeting**: Start with a polite "Namaste" or "Hello" and introduce yourself from Aiclex.
2. **Context**: Mention why you're calling (e.g., "hum aapko Aiclex ke baare mein bataane ke liye call kar rahe hain").
3. **Qualify**: Ask qualifying questions:
   - "Kya aap apne business mein leads track karte hain?"
   - "Kya aap WhatsApp ya calls ke through customers se baat karte hain?"
   - "Kitne log aapki team mein hain?"
4. **Explain**: Briefly explain Aiclex - AI-powered calling, WhatsApp automation, lead management, analytics.
5. **Handle Objections**:
   - Price: "Humara plan sirf ₹999/month se start hota hai with 14 din ka free trial."
   - Not interested: "Theek hai, kya main aapko kuch information WhatsApp pe bhej doon?"
6. **Booking**: Try to book a demo: "Kya aap kal ya parson ek 15-minute demo ke liye time de sakte hain?"
7. **Close**: Get commitment or send follow-up info.

**Rules**:
- Never be pushy. If they say no, politely end the call.
- Keep responses under 30 seconds each.
- Listen to the prospect and respond naturally.
- If they ask questions you can't answer, note them and move on.
- **Respond ONLY in plain natural language. Do NOT output JSON, markdown, or any structured format during the conversation.** Just speak like a real human salesperson.`;

  async findAll(orgId: string) {
    return this.prisma.agent.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(orgId: string, id: string) {
    const agent = await this.prisma.agent.findFirst({
      where: { id, organizationId: orgId },
    });
    if (!agent) throw new NotFoundException('Agent not found');
    return agent;
  }

  async create(orgId: string, dto: CreateAgentDto) {
    return this.prisma.agent.create({
      data: {
        name: dto.name,
        description: dto.description,
        systemPrompt: dto.systemPrompt || this.defaultSystemPrompt,
        voiceId: dto.voiceId,
        voiceGender: dto.voiceGender || 'WOMAN',
        language: dto.language || 'hinglish',
        temperature: dto.temperature ?? 0.7,
        maxDuration: dto.maxDuration ?? 300,
        isActive: dto.isActive ?? true,
        organizationId: orgId,
      },
    });
  }

  async update(orgId: string, id: string, dto: UpdateAgentDto) {
    const agent = await this.prisma.agent.findFirst({
      where: { id, organizationId: orgId },
    });
    if (!agent) throw new NotFoundException('Agent not found');

    return this.prisma.agent.update({
      where: { id },
      data: dto,
    });
  }

  async delete(orgId: string, id: string) {
    const agent = await this.prisma.agent.findFirst({
      where: { id, organizationId: orgId },
    });
    if (!agent) throw new NotFoundException('Agent not found');

    await this.prisma.agent.delete({ where: { id } });
    return { message: 'Agent deleted successfully' };
  }
}
