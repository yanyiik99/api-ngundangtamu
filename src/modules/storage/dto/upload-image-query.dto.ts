import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class UploadImageQueryDto {
  @ApiPropertyOptional({
    example: 'putu-kadek',
    description:
      'Optional invitation slug used as subfolder name (letters, numbers, hyphens only)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Matches(/^[a-z0-9-]+$/i, {
    message: 'slug may only contain letters, numbers, and hyphens',
  })
  slug?: string;
}
