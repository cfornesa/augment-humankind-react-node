import { z } from 'zod';

const environmentSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  JSON_BODY_LIMIT: z.string().trim().min(1).default('1mb'),
  REWRITE_DATABASE_URL: z.string().trim().min(1).optional(),
});

export type AppConfig = {
  port: number;
  jsonBodyLimit: string;
  database: 'configured' | 'not_configured';
};

export function readConfig(environment: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = environmentSchema.safeParse(environment);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'configuration'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid local configuration: ${details}`);
  }

  return {
    port: parsed.data.PORT,
    jsonBodyLimit: parsed.data.JSON_BODY_LIMIT,
    database: parsed.data.REWRITE_DATABASE_URL ? 'configured' : 'not_configured',
  };
}

export function startupSummary(config: AppConfig): string {
  return JSON.stringify({
    port: config.port,
    jsonBodyLimit: config.jsonBodyLimit,
    database: config.database,
  });
}
