import * as bcrypt from 'bcrypt';

export const BOOTSTRAP_CONFIRMATION = 'I_UNDERSTAND_LOCAL_DATABASE';

type BootstrapUser = {
  id: string;
  email: string;
  role: string;
};

type BootstrapTransaction = {
  user: {
    findFirst(args: {
      where: {
        email:
          | string
          | { equals: string; mode: 'insensitive' };
      };
    }): Promise<BootstrapUser | null>;
    create(args: {
      data: {
        email: string;
        name: string;
        passwordHash: string;
        role: 'ADMIN';
        organizationId: string;
      };
    }): Promise<BootstrapUser>;
  };
  organization: {
    findFirst(args: { where: { name: string } }): Promise<{ id: string } | null>;
    create(args: { data: { name: string } }): Promise<{ id: string }>;
  };
};

export type BootstrapPrisma = {
  $transaction<T>(callback: (transaction: BootstrapTransaction) => Promise<T>): Promise<T>;
};

export type BootstrapEnvironment = {
  NODE_ENV?: string;
  DATABASE_URL?: string;
  OPSMIND_BOOTSTRAP_DEV?: string;
  OPSMIND_BOOTSTRAP_CONFIRM?: string;
  OPSMIND_BOOTSTRAP_ORGANIZATION_NAME?: string;
  OPSMIND_BOOTSTRAP_ADMIN_EMAIL?: string;
  OPSMIND_BOOTSTRAP_ADMIN_PASSWORD?: string;
};

export type BootstrapResult =
  | { status: 'created'; organizationId: string; userId: string }
  | { status: 'unchanged'; reason: 'existing-user'; userId: string };

function requireValue(value: string | undefined, name: string) {
  if (!value?.trim()) {
    throw new Error(`${name} is required.`);
  }

  return value.trim();
}

function validateEmail(email: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('OPSMIND_BOOTSTRAP_ADMIN_EMAIL must be a valid email address.');
  }
}

export function validateLocalDatabase(databaseUrl: string) {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL.');
  }

  if (!['postgres:', 'postgresql:'].includes(parsedUrl.protocol)) {
    throw new Error('DATABASE_URL must use a PostgreSQL protocol.');
  }

  const localHosts = new Set([
    'localhost',
    '127.0.0.1',
    '::1',
    'host.docker.internal',
  ]);

  const hostname = parsedUrl.hostname
    .toLowerCase()
    .replace(/^\[/, '')
    .replace(/\]$/, '');

  if (!localHosts.has(hostname)) {
    throw new Error(
      'Refusing to run: DATABASE_URL does not target an approved local database host.',
    );
  }
}

export function validateBootstrapEnvironment(
  environment: BootstrapEnvironment,
) {
  if (environment.NODE_ENV === 'production') {
    throw new Error('Refusing to run the development bootstrap in production.');
  }

  if (environment.OPSMIND_BOOTSTRAP_DEV !== 'true') {
    throw new Error(
      'Set OPSMIND_BOOTSTRAP_DEV=true to explicitly enable the development bootstrap.',
    );
  }

  if (environment.OPSMIND_BOOTSTRAP_CONFIRM !== BOOTSTRAP_CONFIRMATION) {
    throw new Error(
      `Set OPSMIND_BOOTSTRAP_CONFIRM=${BOOTSTRAP_CONFIRMATION} to confirm the local database target.`,
    );
  }

  const databaseUrl = requireValue(environment.DATABASE_URL, 'DATABASE_URL');
  validateLocalDatabase(databaseUrl);

  const organizationName = requireValue(
    environment.OPSMIND_BOOTSTRAP_ORGANIZATION_NAME,
    'OPSMIND_BOOTSTRAP_ORGANIZATION_NAME',
  );
  if (organizationName.length > 200) {
    throw new Error(
      'OPSMIND_BOOTSTRAP_ORGANIZATION_NAME must be 200 characters or fewer.',
    );
  }

  const email = requireValue(
    environment.OPSMIND_BOOTSTRAP_ADMIN_EMAIL,
    'OPSMIND_BOOTSTRAP_ADMIN_EMAIL',
  ).toLowerCase();
  validateEmail(email);

  const password = requireValue(
    environment.OPSMIND_BOOTSTRAP_ADMIN_PASSWORD,
    'OPSMIND_BOOTSTRAP_ADMIN_PASSWORD',
  );
  if (password.length < 8) {
    throw new Error('OPSMIND_BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters.');
  }

  return { organizationName, email, password };
}

export async function runBootstrap(
  environment: BootstrapEnvironment,
  prisma: BootstrapPrisma,
  hashPassword: (password: string, rounds: number) => Promise<string> = bcrypt.hash,
): Promise<BootstrapResult> {
  const { organizationName, email, password } =
    validateBootstrapEnvironment(environment);

  return prisma.$transaction(async (transaction) => {
    const existingUser = await transaction.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
    });

    if (existingUser) {
      return {
        status: 'unchanged',
        reason: 'existing-user',
        userId: existingUser.id,
      };
    }

    const organization =
      (await transaction.organization.findFirst({
        where: { name: organizationName },
      })) ??
      (await transaction.organization.create({
        data: { name: organizationName },
      }));

    const passwordHash = await hashPassword(password, 12);
    const user = await transaction.user.create({
      data: {
        email,
        name: 'Local Development Admin',
        passwordHash,
        role: 'ADMIN',
        organizationId: organization.id,
      },
    });

    return {
      status: 'created',
      organizationId: organization.id,
      userId: user.id,
    };
  });
}
