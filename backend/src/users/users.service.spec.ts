import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findMany: jest.fn().mockResolvedValue([]),
            },
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('queries only users in the requested organization', async () => {
    const prisma = {
      user: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'user-a',
            email: 'user-a@example.com',
            passwordHash: 'secret-hash',
            organizationId: 'org-a',
            organization: { id: 'org-a', name: 'Organization A' },
          },
        ]),
      },
    };
    const scopedModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    const scopedService = scopedModule.get<UsersService>(UsersService);

    const users = await scopedService.findAll('org-a');

    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: { organizationId: 'org-a' },
      include: { organization: true },
    });
    expect(users).toEqual([
      {
        id: 'user-a',
        email: 'user-a@example.com',
        organizationId: 'org-a',
        organization: { id: 'org-a', name: 'Organization A' },
      },
    ]);
  });
});
