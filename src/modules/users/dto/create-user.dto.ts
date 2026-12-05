import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiPropertyOptional({
    example: 1,
    nullable: true,
    description: 'Optional vendor ID associated with the user',
  })
  @IsOptional()
  @IsInt()
  @IsPositive()
  vendorId?: number | null;

  @ApiProperty({ example: 'Budi Santoso', minLength: 2, maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  name!: string;

  @ApiProperty({ example: 'budi@ngundangtamu.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: 'SecretPass123!',
    minLength: 8,
    maxLength: 128,
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ example: 'admin', minLength: 2, maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @Length(2, 50)
  role!: string;
}
