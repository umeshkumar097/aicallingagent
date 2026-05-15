import { Controller, Get, Post, Patch, Body, Param, UseGuards, UseInterceptors, UploadedFile, UploadedFiles, BadRequestException } from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { KycService } from './kyc.service';
import { StorageService } from '../storage/storage.service';
import { DocumentValidatorService } from './services/document-validator.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('kyc')
export class KycController {
  constructor(
    private kycService: KycService,
    private storageService: StorageService,
    private documentValidator: DocumentValidatorService,
  ) {}

  @Get()
  getStatus(@CurrentUser('organizationId') orgId: string) {
    return this.kycService.getStatus(orgId);
  }

  @Post()
  submit(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('role') role: string,
    @Body() body: {
      businessName: string;
      businessType?: string;
      address: string;
      city: string;
      state: string;
      pincode: string;
      gstin?: string;
      pan?: string;
      documentUrl?: string;
      businessDocumentUrl?: string;
    },
  ) {
    return this.kycService.submit(orgId, body, role);
  }

  @Post('upload-document')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }))
  async uploadDocument(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file uploaded');
    const result = await this.storageService.upload(file.buffer, file.originalname, file.mimetype, 'kyc-documents');
    return { url: result.url, key: result.key };
  }

  @Post('upload-documents')
  @UseInterceptors(FilesInterceptor('files', 2, { storage: memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }))
  async uploadDocuments(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) throw new BadRequestException('No files uploaded');
    const results = await Promise.all(
      files.map((f) => this.storageService.upload(f.buffer, f.originalname, f.mimetype, 'kyc-documents')),
    );
    return results;
  }

  @Post('validate-document')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }))
  async validateDocument(
    @UploadedFile() file: Express.Multer.File,
    @Body('expectedType') expectedType: 'gst' | 'business',
    @Body('businessName') businessName: string,
  ): Promise<any> {
    if (!file) throw new BadRequestException('No file uploaded');
    if (!expectedType) throw new BadRequestException('expectedType is required (gst or business)');
    if (!businessName) throw new BadRequestException('businessName is required');
    const result = await this.documentValidator.validateDocument(
      file.buffer, file.mimetype, expectedType, businessName,
    );
    return result;
  }

  @Get('history')
  getHistory(@CurrentUser('organizationId') orgId: string) {
    return this.kycService.getHistory(orgId);
  }

  @Patch(':id/review')
  review(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body('status') status: 'APPROVED' | 'REJECTED',
    @Body('notes') notes?: string,
  ) {
    return this.kycService.review(id, orgId, status, notes);
  }
}
