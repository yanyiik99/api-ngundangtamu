import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import sharp from 'sharp';
import { r2Config, type R2Config } from '../../config/configuration';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  let service: StorageService;
  let sendSpy: jest.SpyInstance<Promise<unknown>, [unknown]>;

  const mockR2Config: R2Config = {
    accountId: 'test-account',
    accessKeyId: 'test-access-key',
    secretAccessKey: 'test-secret-key',
    bucketName: 'ngundangtamu-media',
    endpoint: 'https://test-account.r2.cloudflarestorage.com',
    publicUrl: 'https://cdn.yikdev.web.id',
  };

  beforeEach(async () => {
    sendSpy = jest
      .spyOn(S3Client.prototype, 'send')
      .mockResolvedValue({} as never) as unknown as jest.SpyInstance<
      Promise<unknown>,
      [unknown]
    >;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageService,
        {
          provide: r2Config.KEY,
          useValue: mockR2Config,
        },
      ],
    }).compile();

    service = module.get<StorageService>(StorageService);
  });

  afterEach(() => {
    sendSpy.mockRestore();
  });

  it('compresses a valid PNG to WebP and uploads to R2 with immutable cache control', async () => {
    const pngBuffer = await sharp({
      create: {
        width: 1600,
        height: 900,
        channels: 3,
        background: { r: 200, g: 120, b: 80 },
      },
    })
      .png()
      .toBuffer();

    const file = {
      mimetype: 'image/png',
      buffer: pngBuffer,
    } as Express.Multer.File;

    const result = await service.uploadImageAsWebp(
      file,
      'ngundangtamu/invitations/putu-kadek',
      1200,
    );

    expect(result.key).toMatch(
      /^ngundangtamu\/invitations\/putu-kadek\/[0-9a-f-]+\.webp$/,
    );
    expect(result.url).toBe(`https://cdn.yikdev.web.id/${result.key}`);
    expect(sendSpy).toHaveBeenCalledTimes(1);

    const command = sendSpy.mock.calls[0][0] as PutObjectCommand;
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input.Bucket).toBe('ngundangtamu-media');
    expect(command.input.ContentType).toBe('image/webp');
    expect(command.input.CacheControl).toBe(
      'public, max-age=31536000, immutable',
    );

    const uploadedMetadata = await sharp(
      command.input.Body as Buffer,
    ).metadata();
    expect(uploadedMetadata.format).toBe('webp');
    expect(uploadedMetadata.width).toBe(1200);
  });

  it('rejects unsupported image MIME types', async () => {
    const file = {
      mimetype: 'application/pdf',
      buffer: Buffer.from('not-an-image'),
    } as Express.Multer.File;

    await expect(service.uploadImageAsWebp(file)).rejects.toThrow(
      BadRequestException,
    );
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it('uploads MP3 and OGG audio files with matching extensions', async () => {
    const mp3File = {
      mimetype: 'audio/mpeg',
      buffer: Buffer.from('fake-mp3-data'),
    } as Express.Multer.File;

    const mp3Result = await service.uploadAudio(mp3File);
    expect(mp3Result.key).toMatch(/^ngundangtamu\/music\/[0-9a-f-]+\.mp3$/);

    const oggFile = {
      mimetype: 'audio/ogg',
      buffer: Buffer.from('fake-ogg-data'),
    } as Express.Multer.File;

    const oggResult = await service.uploadAudio(oggFile);
    expect(oggResult.key).toMatch(/^ngundangtamu\/music\/[0-9a-f-]+\.ogg$/);
    expect(sendSpy).toHaveBeenCalledTimes(2);
  });

  it('rejects unsupported audio MIME types', async () => {
    const file = {
      mimetype: 'audio/wav',
      buffer: Buffer.from('wav-data'),
    } as Express.Multer.File;

    await expect(service.uploadAudio(file)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('deletes an object by key from R2', async () => {
    await service.deleteFile('ngundangtamu/general/sample.webp');

    expect(sendSpy).toHaveBeenCalledTimes(1);
    const command = sendSpy.mock.calls[0][0] as DeleteObjectCommand;
    expect(command).toBeInstanceOf(DeleteObjectCommand);
    expect(command.input).toEqual({
      Bucket: 'ngundangtamu-media',
      Key: 'ngundangtamu/general/sample.webp',
    });
  });
});
