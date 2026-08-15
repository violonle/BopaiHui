import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';

@Injectable()
export class PrivateObjectStorageService {
  private readonly bucket = process.env.OBJECT_STORAGE_BUCKET ?? 'bopaihui-private';
  private readonly client = new S3Client({
    endpoint: process.env.OBJECT_STORAGE_ENDPOINT,
    region: process.env.OBJECT_STORAGE_REGION ?? 'auto',
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.OBJECT_STORAGE_ACCESS_KEY ?? 'local-access',
      secretAccessKey: process.env.OBJECT_STORAGE_SECRET_KEY ?? 'local-secret',
    },
  });

  async createUpload(userId: string, mimeType: string) {
    const objectKey = `verifications/${userId}/${randomBytes(24).toString('hex')}`;
    const uploadUrl = await getSignedUrl(this.client, new PutObjectCommand({ Bucket: this.bucket, Key: objectKey, ContentType: mimeType }), { expiresIn: 600 });
    return { objectKey, uploadUrl, expiresInSeconds: 600 };
  }

  async createCompanyUpload(userId: string, companyId: string, mimeType: string) {
    const objectKey = `company-verifications/${companyId}/${userId}/${randomBytes(24).toString('hex')}`;
    const uploadUrl = await getSignedUrl(this.client, new PutObjectCommand({ Bucket: this.bucket, Key: objectKey, ContentType: mimeType }), { expiresIn: 600 });
    return { objectKey, uploadUrl, expiresInSeconds: 600 };
  }

  async createAccess(objectKey: string) {
    const accessUrl = await getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.bucket, Key: objectKey }), { expiresIn: 300 });
    return { accessUrl, expiresInSeconds: 300 };
  }
}
