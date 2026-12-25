import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./src/test/database-url.ts";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    globalSetup: ["./src/test/global-setup.ts"],
    setupFiles: ["./src/test/setup.ts"],
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: testDatabaseUrl(),
      RECEIPT_OCR_PROVIDER: "tesseract",
      VOICE_ENTRY_PROVIDER: "browser",
      VOICE_ENTRY_LANGUAGE: "my-MM",
      GEMINI_API_KEY: "",
    },
  },
});
