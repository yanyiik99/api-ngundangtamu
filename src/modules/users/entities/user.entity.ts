import {
  ApiHideProperty,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { Exclude } from 'class-transformer';

export class UserEntity {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiPropertyOptional({ example: 1, nullable: true, type: Number })
  vendorId!: number | null;

  @ApiProperty({ example: 'Budi Santoso' })
  name!: string;

  @ApiProperty({ example: 'budi@ngundangtamu.com' })
  email!: string;

  @ApiProperty({ example: 'admin' })
  role!: string;

  @ApiHideProperty()
  @Exclude()
  passwordHash!: string;

  constructor(partial: Partial<UserEntity>) {
    Object.assign(this, partial);
  }
}
