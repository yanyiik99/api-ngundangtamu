import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { instanceToPlain } from 'class-transformer';
import type { User } from '../../generated/prisma/client';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let repo: jest.Mocked<UsersRepository>;

  const sampleUser: User = {
    id: 1,
    vendorId: null,
    name: 'Budi Santoso',
    email: 'budi@ngundangtamu.com',
    passwordHash: 'salt:hashedpassword',
    role: 'admin',
  };

  beforeEach(async () => {
    const mockRepo: jest.Mocked<UsersRepository> = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findByEmail: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<UsersRepository>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: UsersRepository,
          useValue: mockRepo,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    repo = module.get(UsersRepository);
  });

  it('creates a user with hashed password and excludes passwordHash when serialized', async () => {
    repo.findByEmail.mockResolvedValue(null);
    repo.create.mockImplementation((data) =>
      Promise.resolve({
        id: 1,
        vendorId: data.vendorId ?? null,
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
      }),
    );

    const created = await service.create({
      name: '  Budi Santoso ',
      email: 'BUDI@ngundangtamu.com',
      password: 'supersecretpassword',
      role: 'admin',
    });

    const createPayload = repo.create.mock.calls[0][0];
    expect(createPayload.email).toBe('budi@ngundangtamu.com');
    expect(createPayload.passwordHash).not.toBe('supersecretpassword');
    expect(createPayload.passwordHash).toContain(':');

    const serialized = instanceToPlain(created);
    expect(serialized).toEqual({
      id: 1,
      vendorId: null,
      name: 'Budi Santoso',
      email: 'budi@ngundangtamu.com',
      role: 'admin',
    });
    expect(serialized).not.toHaveProperty('passwordHash');
  });

  it('throws ConflictException when creating a user with an existing email', async () => {
    repo.findByEmail.mockResolvedValue(sampleUser);

    await expect(
      service.create({
        name: 'Budi',
        email: 'budi@ngundangtamu.com',
        password: 'supersecretpassword',
        role: 'admin',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when user id does not exist', async () => {
    repo.findById.mockResolvedValue(null);

    await expect(service.getById(999)).rejects.toThrow(NotFoundException);
  });

  it('updates user fields and hashes new password when provided', async () => {
    repo.findById.mockResolvedValue(sampleUser);
    repo.update.mockResolvedValue({
      ...sampleUser,
      vendorId: 7,
      name: 'Budi Updated',
    });

    const updated = await service.update(1, {
      vendorId: 7,
      name: 'Budi Updated',
      password: 'newpassword123',
    });

    const updatePayload = repo.update.mock.calls[0][1];
    expect(updatePayload.vendorId).toBe(7);
    expect(updatePayload.passwordHash).toBeDefined();
    expect(updatePayload.passwordHash).not.toBe('newpassword123');
    expect(updated.vendorId).toBe(7);
  });

  it('removes an existing user', async () => {
    repo.findById.mockResolvedValue(sampleUser);
    repo.delete.mockResolvedValue(sampleUser);

    await service.remove(1);

    expect(repo.delete.mock.calls).toEqual([[1]]);
  });
});
