import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { CallsController } from './calls.controller';
import { SarvamController } from './sarvam.controller';
import { CallsService } from './calls.service';
import { CallsGateway } from './calls.gateway';
import { CallsProcessor } from './calls.processor';
import { CallOrchestratorService } from './services/call-orchestrator.service';
import { SpeechService } from './services/speech.service';
import { AiAgentService } from './services/ai-agent.service';
import { VoiceService } from './services/voice.service';
import { SarvamSttService } from './services/sarvam-stt.service';
import { SarvamTtsService } from './services/sarvam-tts.service';
import { CallProviderFactory } from './providers/provider.factory';
import { PlivoProvider } from './providers/plivo.provider';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'calls' }),
  ],
  controllers: [CallsController, SarvamController],
  providers: [
    CallsService,
    CallsGateway,
    CallsProcessor,
    CallOrchestratorService,
    SpeechService,
    AiAgentService,
    VoiceService,
    SarvamSttService,
    SarvamTtsService,
    CallProviderFactory,
    PlivoProvider,
  ],
  exports: [CallsService, AiAgentService, SpeechService],
})
export class CallsModule {}
