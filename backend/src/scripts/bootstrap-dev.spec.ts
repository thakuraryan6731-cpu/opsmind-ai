import { describe, expect, it, jest } from '@jest/globals';
import { runBootstrapCommand } from './bootstrap-dev.command';
import {
  BOOTSTRAP_CONFIRMATION,
  runBootstrap,
  validateLocalDatabase,
  type BootstrapEnvironment,
  type BootstrapPrisma,
} from './bootstrap-dev';

const validEnvironment = (): BootstrapEnvironment => ({
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://localhost:5432/opsmind',
  OPSMIND_BOOTSTRAP_DEV: 'true',
  OPSMIND_BOOTSTRAP_CONFIRM: BOOTSTRAP_CONFIRMATION,
  OPSMIND_BOOTSTRAP_ORGANIZATION_NAME: 'Local OpsMind',
  OPSMIND_BOOTSTRAP_ADMIN_EMAIL: 'admin@example.test',
  OPSMIND_BOOTSTRAP_ADMIN_PASSWORD: 'local-password',
});

function createPrisma(overrides: Partial<{
  existingUser: { id: string; email: string; role: string } | null;
  existingOrganization: { id: string } | null;
  createUser: () => Promise<{ id: string; email: string; role: string }>;
}> = {}): BootstrapPrisma {
  const transaction = {
    user: {
      findFirst: jest.fn().mockResolvedValue(overrides.existingUser ?? null),
      create: jest.fn().mockImplementation(
        overrides.createUser ??
          (async () => ({
            id: 'user-1',
            email: 'admin@example.test',
            role: 'ADMIN',
          })),
      ),
    },
    organization: {
      findFirst: jest.fn().mockResolvedValue(overrides.existingOrganization ?? null),
      create: jest.fn().mockResolvedValue({ id: 'organization-1' }),
    },
  };

  return {
    $transaction: jest.fn(async (callback) => callback(transaction)),
  };
}

describe('runBootstrap', () => {
  it('requires explicit development opt-in', async () => {
    const environment = validEnvironment();
    delete environment.OPSMIND_BOOTSTRAP_DEV;

    await expect(runBootstrap(environment, createPrisma())).rejects.toThrow(
      'OPSMIND_BOOTSTRAP_DEV=true',
    );
  });

  describe('runBootstrapCommand', () => {
    it('rejects a remote host before constructing the Prisma client', async () => {
      const environment = validEnvironment();
      environment.DATABASE_URL = 'postgresql://remote.example.test/opsmind';
      const createClient = jest.fn();

      await expect(
        runBootstrapCommand(environment, createClient),
      ).rejects.toThrow('approved local database host');
      expect(createClient).not.toHaveBeenCalled();
    });

    it('disconnects the Prisma client after a successful run', async () => {
      const disconnect = jest.fn().mockResolvedValue(undefined);
      const client = {
        $transaction: jest.fn().mockImplementation(async (callback) =>
          callback({
            user: {
              findFirst: jest.fn().mockResolvedValue({
                id: 'existing-user',
                email: 'admin@example.test',
                role: 'ADMIN',
              }),
              create: jest.fn(),
            },
            organization: {
              findFirst: jest.fn(),
              create: jest.fn(),
            },
          }),
        ),
        $disconnect: disconnect,
      };

      await runBootstrapCommand(validEnvironment(), () => client);

      expect(disconnect).toHaveBeenCalledTimes(1);
    });

    it('disconnects the Prisma client when bootstrap fails', async () => {
      const disconnect = jest.fn().mockResolvedValue(undefined);
      const client = {
        $transaction: jest.fn().mockRejectedValue(new Error('transaction failed')),
        $disconnect: disconnect,
      };

      await expect(
        runBootstrapCommand(validEnvironment(), () => client),
      ).rejects.toThrow('transaction failed');
      expect(disconnect).toHaveBeenCalledTimes(1);
    });
  });

  it('refuses production', async () => {
    const environment = validEnvironment();
    environment.NODE_ENV = 'production';

    await expect(runBootstrap(environment, createPrisma())).rejects.toThrow(
      'development bootstrap in production',
    );
  });

  it('requires valid local bootstrap inputs', async () => {
    const environment = validEnvironment();
    environment.DATABASE_URL = 'postgresql://database.example.test/opsmind';

    await expect(runBootstrap(environment, createPrisma())).rejects.toThrow(
      'approved local database host',
    );
  });

  it.each([
    'postgresql://localhost:5432/opsmind',
    'postgresql://127.0.0.1:5432/opsmind',
    'postgresql://user:password@[::1]:5432/opsmind',
  ])('accepts local database URL %s', (databaseUrl) => {
    expect(() => validateLocalDatabase(databaseUrl)).not.toThrow();
  });

  it('rejects remote database hosts', () => {
    expect(() =>
      validateLocalDatabase('postgresql://database.example.test/opsmind'),
    ).toThrow('approved local database host');
  });

  it('does not modify an existing user', async () => {
    const environment = validEnvironment();
    const prisma = createPrisma({
      existingUser: {
        id: 'existing-user',
        email: 'admin@example.test',
        role: 'ANALYST',
      },
    });
    const hashPassword = jest.fn();

    await expect(
      runBootstrap(environment, prisma, hashPassword),
    ).resolves.toEqual({
      status: 'unchanged',
      reason: 'existing-user',
      userId: 'existing-user',
    });
    expect(hashPassword).not.toHaveBeenCalled();
  });

  it('does not modify an existing user when email casing differs', async () => {
    const environment = validEnvironment();
    const prisma = createPrisma({
      existingUser: {
        id: 'existing-user',
        email: 'Admin@Example.Test',
        role: 'ANALYST',
      },
    });
    const hashPassword = jest.fn();

    await expect(
      runBootstrap(environment, prisma, hashPassword),
    ).resolves.toEqual({
      status: 'unchanged',
      reason: 'existing-user',
      userId: 'existing-user',
    });
    expect(hashPassword).not.toHaveBeenCalled();
  });

  it('creates an admin with a cost factor of 12 and reuses an existing organization', async () => {
    const environment = validEnvironment();
    const prisma = createPrisma({
      existingOrganization: { id: 'organization-1' },
    });
    const hashPassword = jest.fn().mockResolvedValue('hashed-password');

    await expect(
      runBootstrap(environment, prisma, hashPassword),
    ).resolves.toEqual({
      status: 'created',
      organizationId: 'organization-1',
      userId: 'user-1',
    });
    expect(hashPassword).toHaveBeenCalledWith('local-password', 12);
  });

  it('does not leave an organization behind when user creation fails', async () => {
    const environment = validEnvironment();
    const prisma = createPrisma({
      createUser: async () => {
        throw new Error('user creation failed');
      },
    });

    await expect(runBootstrap(environment, prisma)).rejects.toThrow(
      'user creation failed',
    );
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});
