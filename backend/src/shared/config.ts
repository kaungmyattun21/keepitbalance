import "dotenv/config";
import { z } from "zod";
import { voiceLanguageSchema } from "@keepitbalance/shared/voice-entry";

// An empty value in .env (GOOGLE_CLIENT_ID=) counts as not set.
const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.url(),
    WEB_URL: z.url().default("http://localhost:5173"),
    BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
    TRUSTED_PROXIES: z
      .string()
      .default("")
      .transform((value) => (value.trim() ? value.split(",").map((entry) => entry.trim()) : []))
      .pipe(z.array(z.union([z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()]))),
    // Changing it logs everyone out.
    BETTER_AUTH_SECRET: z.string().min(32, "Must be at least 32 characters"),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    RECEIPT_OCR_PROVIDER: z.enum(["tesseract", "gemini"]).default("tesseract"),
    VOICE_ENTRY_PROVIDER: z.enum(["browser", "gemini"]).optional(),
    VOICE_ENTRY_LANGUAGE: voiceLanguageSchema.default("my-MM"),
    GEMINI_API_KEY: optional,
    GEMINI_MODEL: z.string().trim().min(1).default("gemini-3.5-flash-lite"),
  })
  .refine((env) => !env.GOOGLE_CLIENT_ID === !env.GOOGLE_CLIENT_SECRET, {
    message: "Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither",
    path: ["GOOGLE_CLIENT_SECRET"],
  })
  .refine((env) => env.RECEIPT_OCR_PROVIDER !== "gemini" || Boolean(env.GEMINI_API_KEY?.trim()), {
    message: "Set GEMINI_API_KEY to use Gemini receipt extraction",
    path: ["GEMINI_API_KEY"],
  })
  .refine((env) => env.VOICE_ENTRY_PROVIDER !== "gemini" || Boolean(env.GEMINI_API_KEY?.trim()), {
    message: "Set GEMINI_API_KEY to use Gemini voice entry",
    path: ["GEMINI_API_KEY"],
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:\n" + z.prettifyError(parsed.error));
  process.exit(1);
}

const env = parsed.data;
const gemini = env.GEMINI_API_KEY?.trim()
  ? { apiKey: env.GEMINI_API_KEY.trim(), model: env.GEMINI_MODEL }
  : undefined;

export const config = {
  env: env.NODE_ENV,
  isProduction: env.NODE_ENV === "production",
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  trustedProxies: env.TRUSTED_PROXIES,
  webUrl: env.WEB_URL,
  receipts: {
    gemini: env.RECEIPT_OCR_PROVIDER === "gemini" ? gemini : undefined,
  },
  voice: {
    gemini: env.VOICE_ENTRY_PROVIDER === "browser" ? undefined : gemini,
    language: env.VOICE_ENTRY_LANGUAGE,
  },
  auth: {
    url: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    google:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
        : undefined,
  },
} as const;
