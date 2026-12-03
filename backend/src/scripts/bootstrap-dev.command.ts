import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import {
  validateBootstrapEnvironment,
  runBootstrap,
  type BootstrapEnvironment,
  type BootstrapPrisma,
} from './bootstrap-dev';

type BootstrapClient = BootstrapPrisma & {
  $disconnect(): Promise<void>;
};

export async function runBootstrapCommand(
  environment: BootstrapEnvironment,
  createClient: (connectionString: string) => BootstrapClient,
) {
  const { password: _password } = validateBootstrapEnvironment(environment);
  const connectionString = environment.DATABASE_URL!;
  const prisma = createClient(connectionString);

  try {
    const result = await runBootstrap(environment, prisma);
    if (result.status === 'created') {
      console.log('Development organization and ADMIN account created.');
    } else {
      console.log(
        'No changes made: the configured admin email already belongs to a user.',
      );
    }
    return result;
  } finally {
    await prisma.$disconnect();
  }
}

export async function main() {
  const environment: BootstrapEnvironment = process.env;
  const connectionString = environment.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL is required.');
  }

  return runBootstrapCommand(environment, (validatedConnectionString) => {
    const adapter = new PrismaPg({ connectionString: validatedConnectionString });
    return new PrismaClient({ adapter });
  });
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : 'Development bootstrap failed.';
    console.error(message);
    process.exitCode = 1;
  });
}
