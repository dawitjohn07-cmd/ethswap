import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';
import { DomainException } from '../../common/utils/domain.exception';

const ALLOWED_IMAGE_MIMES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client | null;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;

  constructor(private readonly configService: ConfigService) {
    const endpoint = this.configService.get<string>('S3_ENDPOINT');
    const accessKeyId = this.configService.get<string>('S3_ACCESS_KEY_ID');
    const secretAccessKey = this.configService.get<string>('S3_SECRET_ACCESS_KEY');
    this.bucket = this.configService.get<string>('S3_BUCKET') || 'ethswap-media';
    this.publicBaseUrl =
      this.configService.get<string>('S3_PUBLIC_BASE_URL') || '';

    if (endpoint && accessKeyId && secretAccessKey) {
      this.client = new S3Client({
        endpoint,
        region: this.configService.get<string>('S3_REGION') || 'auto',
        credentials: { accessKeyId, secretAccessKey },
        forcePathStyle: true,
      });
    } else {
      this.client = null;
      this.logger.warn(
        'S3 storage credentials are not configured; upload URLs will run in local development stub mode.',
      );
    }
  }

  async createSignedUploadUrl(params: {
    listingId: string;
    mimeType: string;
    sizeBytes: number;
  }): Promise<{ uploadUrl: string; objectKey: string; publicUrl: string; expiresInSeconds: number }> {
    const ext = ALLOWED_IMAGE_MIMES.get(params.mimeType);
    if (!ext) {
      throw new DomainException(
        'UNSUPPORTED_FILE_TYPE',
        'Only JPEG, PNG, and WebP images are permitted.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    if (!Number.isInteger(params.sizeBytes) || params.sizeBytes <= 0 || params.sizeBytes > MAX_FILE_SIZE_BYTES) {
      throw new DomainException(
        'FILE_TOO_LARGE',
        `Image size must be between 1 byte and ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB.`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const objectKey = `listings/${params.listingId}/${randomUUID()}.${ext}`;
    const expiresInSeconds = 300;

    if (!this.client) {
      return {
        uploadUrl: `https://storage-unconfigured.local/upload/${objectKey}`,
        objectKey,
        publicUrl: this.getPublicUrl(objectKey),
        expiresInSeconds,
      };
    }

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: objectKey,
      ContentType: params.mimeType,
      ContentLength: params.sizeBytes,
    });

    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: expiresInSeconds,
    });

    return {
      uploadUrl,
      objectKey,
      publicUrl: this.getPublicUrl(objectKey),
      expiresInSeconds,
    };
  }

  getPublicUrl(objectKey: string): string {
    if (!this.publicBaseUrl) {
      return `/media/${objectKey}`;
    }
    return `${this.publicBaseUrl.replace(/\/$/, '')}/${objectKey}`;
  }

  isConfigured(): boolean {
    return this.client !== null;
  }
}
