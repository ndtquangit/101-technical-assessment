import { z } from "zod";

import { VALIDATION_LIMITS } from "@/config/constants";
import { LANGUAGE } from "@/language/en";

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, LANGUAGE.validation.auth.usernameRequired)
    .max(VALIDATION_LIMITS.USERNAME_MAX_LENGTH, LANGUAGE.validation.auth.usernameTooLong),
  password: z
    .string()
    .min(1, LANGUAGE.validation.auth.passwordRequired)
    .max(VALIDATION_LIMITS.PASSWORD_MAX_LENGTH, LANGUAGE.validation.auth.passwordTooLong),
});

export type LoginInput = z.infer<typeof loginSchema>;
