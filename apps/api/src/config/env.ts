import { z } from "zod";
import { DEFAULT_PORT, DEFAULT_HOST, DEFAULT_NODE_ENV } from "./constants.js";

/**
 * Zod validation schema for the Core API environment variables.
 */
export const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"], {
      message: "NODE_ENV must be one of: 'development', 'test', 'production'",
    })
    .default(DEFAULT_NODE_ENV),
  PORT: z.coerce
    .number({ message: "PORT must be a valid number" })
    .int({ message: "PORT must be an integer" })
    .min(1, { message: "PORT must be a positive integer" })
    .max(65535, { message: "PORT must be ≤ 65535" })
    .default(DEFAULT_PORT),
  HOST: z
    .string()
    .min(1, { message: "HOST must not be empty" })
    .default(DEFAULT_HOST),
  DATABASE_URL: z
    .string({ message: "DATABASE_URL is required" })
    .url({ message: "DATABASE_URL must be a valid connection URL" }),
  REDIS_HOST: z
    .string()
    .min(1, { message: "REDIS_HOST must not be empty" })
    .default("localhost"),
  REDIS_PORT: z.coerce
    .number({ message: "REDIS_PORT must be a valid number" })
    .int({ message: "REDIS_PORT must be an integer" })
    .min(1, { message: "REDIS_PORT must be a positive integer" })
    .max(65535, { message: "REDIS_PORT must be ≤ 65535" })
    .default(6379),
});

export type EnvConfig = z.infer<typeof EnvSchema>;

let cachedEnv: Readonly<EnvConfig> | null = null;

/**
 * Validates the current process environment variables.
 * If validation fails, prints errors and exits fast with code 1.
 */
export function validateEnv(): Readonly<EnvConfig> {
  if (cachedEnv) {
    return cachedEnv;
  }

  const result = EnvSchema.safeParse(process.env);

  if (!result.success) {
    const errors = result.error.issues
      .map((issue) => `   • ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    // eslint-disable-next-line no-console
    console.error(`\n❌  API environment validation failed:\n${errors}\n`);
    process.exit(1);
  }

  cachedEnv = Object.freeze(result.data);
  return cachedEnv;
}
