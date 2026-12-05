import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

@Injectable()
export class ParsePositiveIntPipe implements PipeTransform<string, number> {
  transform(value: string, metadata: ArgumentMetadata): number {
    if (typeof value !== 'string' || !/^\d+$/.test(value)) {
      throw new BadRequestException(
        `Validation failed: ${metadata.data ?? 'parameter'} must be a positive integer`,
      );
    }

    const parsed = Number.parseInt(value, 10);
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      throw new BadRequestException(
        `Validation failed: ${metadata.data ?? 'parameter'} must be greater than 0`,
      );
    }

    return parsed;
  }
}
