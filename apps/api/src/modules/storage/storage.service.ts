import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuid } from 'uuid';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private client: S3Client;
  private bucket: string;
  private publicUrlBase: string;

  constructor(private configService: ConfigService) {
    const endpoint = this.configService.get<string>('storage.r2.endpoint')!;
    const accessKeyId = this.configService.get<string>('storage.r2.accessKeyId')!;
    const secretAccessKey = this.configService.get<string>('storage.r2.secretAccessKey')!;
    this.bucket = this.configService.get<string>('storage.r2.bucketName') || 'aicallingrecordings';
    this.publicUrlBase = this.configService.get<string>('storage.r2.publicUrl') || '';

    this.client = new S3Client({
      region: 'auto',
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
    });
  }

  async upload(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    folder?: string,
  ): Promise<{ url: string; key: string }> {
    const key = folder ? `${folder}/${uuid()}-${fileName}` : `${uuid()}-${fileName}`;
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      }),
    );
    const url = this.publicUrlBase ? `${this.publicUrlBase}/${key}` : key;
    return { url, key };
  }

  async getSignedUrl(key: string, expiresIn = 3600): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn },
    );
  }
}
