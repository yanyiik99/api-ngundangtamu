import {
  Controller,
  MaxFileSizeValidator,
  ParseFilePipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { UploadImageQueryDto } from './dto/upload-image-query.dto';
import { UploadMediaResponseDto } from './dto/upload-response.dto';
import { StorageService } from './storage.service';

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_AUDIO_SIZE_BYTES = 8 * 1024 * 1024;

@ApiTags('Storage')
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload-image')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
    }),
  )
  @ApiOperation({
    summary: 'Upload & auto-compress image to WebP on Cloudflare R2',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Image file (JPG, PNG, WebP, or HEIC, max 10 MB)',
        },
      },
    },
  })
  @ApiCreatedResponse({ type: UploadMediaResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid image file, size, or slug' })
  async uploadImage(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_IMAGE_SIZE_BYTES }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Query() query: UploadImageQueryDto,
  ): Promise<UploadMediaResponseDto> {
    const folder = query.slug
      ? `ngundangtamu/invitations/${query.slug}`
      : 'ngundangtamu/general';

    const result = await this.storageService.uploadImageAsWebp(file, folder);
    return {
      message: 'Gambar berhasil dikompres ke WebP dan diunggah',
      ...result,
    };
  }

  @Post('upload-audio')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_AUDIO_SIZE_BYTES },
    }),
  )
  @ApiOperation({
    summary: 'Upload background audio (MP3/OGG) to Cloudflare R2',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Audio file (MP3 or OGG, max 8 MB)',
        },
      },
    },
  })
  @ApiCreatedResponse({ type: UploadMediaResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid audio file or size' })
  async uploadAudio(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_AUDIO_SIZE_BYTES }),
        ],
      }),
    )
    file: Express.Multer.File,
  ): Promise<UploadMediaResponseDto> {
    const result = await this.storageService.uploadAudio(file);
    return {
      message: 'Musik latar berhasil diunggah',
      ...result,
    };
  }
}
