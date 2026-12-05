import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import type { Prisma } from '../../generated/prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserEntity } from './entities/user.entity';
import { UsersRepository } from './users.repository';

const scrypt = promisify(scryptCallback);

@Injectable()
export class UsersService {
  constructor(private readonly usersRepo: UsersRepository) {}

  async findAll(): Promise<UserEntity[]> {
    const users = await this.usersRepo.findAll();
    return users.map((user) => new UserEntity(user));
  }

  async getById(id: number): Promise<UserEntity> {
    const user = await this.usersRepo.findById(id);
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
    return new UserEntity(user);
  }

  async create(dto: CreateUserDto): Promise<UserEntity> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.usersRepo.findByEmail(email);
    if (existing) {
      throw new ConflictException(`Email ${email} is already registered`);
    }

    const passwordHash = await this.hashPassword(dto.password);

    const user = await this.usersRepo.create({
      vendorId: dto.vendorId ?? null,
      name: dto.name.trim(),
      email,
      passwordHash,
      role: dto.role.trim(),
    });

    return new UserEntity(user);
  }

  async update(id: number, dto: UpdateUserDto): Promise<UserEntity> {
    const existing = await this.usersRepo.findById(id);
    if (!existing) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    const data: Prisma.UserUpdateInput = {};

    if (dto.vendorId !== undefined) {
      data.vendorId = dto.vendorId;
    }

    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }

    if (dto.email !== undefined) {
      const normalizedEmail = dto.email.trim().toLowerCase();
      if (normalizedEmail !== existing.email) {
        const owner = await this.usersRepo.findByEmail(normalizedEmail);
        if (owner) {
          throw new ConflictException(
            `Email ${normalizedEmail} is already registered`,
          );
        }
      }
      data.email = normalizedEmail;
    }

    if (dto.password !== undefined) {
      data.passwordHash = await this.hashPassword(dto.password);
    }

    if (dto.role !== undefined) {
      data.role = dto.role.trim();
    }

    const updated = await this.usersRepo.update(id, data);
    return new UserEntity(updated);
  }

  async remove(id: number): Promise<void> {
    const existing = await this.usersRepo.findById(id);
    if (!existing) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    await this.usersRepo.delete(id);
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
    return `${salt}:${derivedKey.toString('hex')}`;
  }
}
