import { z } from "zod";

import { HTTP_STATUS } from "@/config/constants";
import { LANGUAGE } from "@/language/en";
import { ERROR_CODES, AppError } from "@/server/errors";

const SERVER_ENV_KEYS = {
  AUTH_BASE_URL: "AUTH_BASE_URL",
  API_BASE_URL: "API_BASE_URL",
  AUTH_CLIENT_ID: "AUTH_CLIENT_ID",
  AUTH_CLIENT_SECRET: "AUTH_CLIENT_SECRET",
} as const;

const serverEnvSchema = z.object({
  [SERVER_ENV_KEYS.AUTH_BASE_URL]: z.string().url(),
  [SERVER_ENV_KEYS.API_BASE_URL]: z.string().url(),
  [SERVER_ENV_KEYS.AUTH_CLIENT_ID]: z.string().min(8),
  [SERVER_ENV_KEYS.AUTH_CLIENT_SECRET]: z.string().min(16),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    [SERVER_ENV_KEYS.AUTH_BASE_URL]: process.env.AUTH_BASE_URL,
    [SERVER_ENV_KEYS.API_BASE_URL]: process.env.API_BASE_URL,
    [SERVER_ENV_KEYS.AUTH_CLIENT_ID]: process.env.AUTH_CLIENT_ID,
    [SERVER_ENV_KEYS.AUTH_CLIENT_SECRET]: process.env.AUTH_CLIENT_SECRET,
  });

  if (!parsed.success) {
    throw new AppError(
      ERROR_CODES.CONFIGURATION,
      LANGUAGE.errors.serverConfiguration,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      parsed.error.issues.map((issue) => issue.path.join("."))
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
