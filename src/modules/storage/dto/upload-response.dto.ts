import { ApiProperty } from '@nestjs/swagger';

export class UploadFileResultDto {
  @ApiProperty({
    example:
      'ngundangtamu/invitations/putu-kadek/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp',
  })
  key!: string;

  @ApiProperty({
    example:
      'https://cdn.yikdev.web.id/ngundangtamu/invitations/putu-kadek/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp',
  })
  url!: string;
}

export class UploadMediaResponseDto {
  @ApiProperty({
    example: 'Gambar berhasil dikompres ke WebP dan diunggah',
  })
  message!: string;

  @ApiProperty({
    example:
      'ngundangtamu/invitations/putu-kadek/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp',
  })
  key!: string;

  @ApiProperty({
    example:
      'https://cdn.yikdev.web.id/ngundangtamu/invitations/putu-kadek/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp',
  })
  url!: string;
}
