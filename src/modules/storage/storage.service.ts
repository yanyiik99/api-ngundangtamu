import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { r2Config } from '../../config/configuration';
import { UploadFileResultDto } from './dto/upload-response.dto';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
]);

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
]);

const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

@Injectable()
export class StorageService {
  private s3Client: S3Client | null = null;

  constructor(
    @Inject(r2Config.KEY)
    private readonly config: ConfigType<typeof r2Config>,
  ) {}

  /**
   * Kompresi otomatis gambar ke WebP dan upload ke Cloudflare R2
   */
  async uploadImageAsWebp(
    file: Express.Multer.File,
    folderPath = 'ngundangtamu/invitations',
    maxWidth = 1200,
  ): Promise<UploadFileResultDto> {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Format file harus berupa JPG, PNG, WebP, atau HEIC',
      );
    }

    const client = this.getS3Client();

    try {
      const webpBuffer = await sharp(file.buffer)
        .rotate()
        .resize({
          width: maxWidth,
          withoutEnlargement: true,
        })
        .webp({ quality: 80 })
        .toBuffer();

      const sanitizedFolder = folderPath.replace(/^\/+|\/+$/g, '');
      const fileKey = `${sanitizedFolder}/${randomUUID()}.webp`;

      await client.send(
        new PutObjectCommand({
          Bucket: this.config.bucketName,
          Key: fileKey,
          Body: webpBuffer,
          ContentType: 'image/webp',
          CacheControl: IMMUTABLE_CACHE_CONTROL,
        }),
      );

      return {
        key: fileKey,
        url: `${this.config.publicUrl}/${fileKey}`,
      };
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(
        `Gagal memproses dan mengunggah gambar: ${message}`,
      );
    }
  }

  /**
   * Upload file audio (MP3/OGG) untuk musik latar undangan
   */
  async uploadAudio(
    file: Express.Multer.File,
    folderPath = 'ngundangtamu/music',
  ): Promise<UploadFileResultDto> {
    if (!ALLOWED_AUDIO_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Format audio harus berupa MP3 atau OGG');
    }

    const client = this.getS3Client();
    const extension = file.mimetype === 'audio/ogg' ? 'ogg' : 'mp3';
    const sanitizedFolder = folderPath.replace(/^\/+|\/+$/g, '');
    const fileKey = `${sanitizedFolder}/${randomUUID()}.${extension}`;

    try {
      await client.send(
        new PutObjectCommand({
          Bucket: this.config.bucketName,
          Key: fileKey,
          Body: file.buffer,
          ContentType: file.mimetype,
          CacheControl: IMMUTABLE_CACHE_CONTROL,
        }),
      );

      return {
        key: fileKey,
        url: `${this.config.publicUrl}/${fileKey}`,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(
        `Gagal mengunggah audio: ${message}`,
      );
    }
  }

  /**
   * Hapus file dari R2 berdasarkan object key
   */
  async deleteFile(fileKey: string): Promise<void> {
    const trimmedKey = fileKey.trim();
    if (!trimmedKey) {
      throw new BadRequestException('fileKey tidak boleh kosong');
    }

    const client = this.getS3Client();

    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: this.config.bucketName,
          Key: trimmedKey,
        }),
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(
        `Gagal menghapus file: ${message}`,
      );
    }
  }

  private getS3Client(): S3Client {
    if (this.s3Client) {
      return this.s3Client;
    }

    const { endpoint, accessKeyId, secretAccessKey, bucketName, publicUrl } =
      this.config;

    if (
      !endpoint ||
      !accessKeyId ||
      !secretAccessKey ||
      !bucketName ||
      !publicUrl
    ) {
      throw new InternalServerErrorException(
        'Konfigurasi Cloudflare R2 belum lengkap di environment',
      );
    }

    this.s3Client = new S3Client({
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    return this.s3Client;
  }
}
