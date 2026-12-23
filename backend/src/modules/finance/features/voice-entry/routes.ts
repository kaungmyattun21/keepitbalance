import { todayIn } from "@keepitbalance/shared/dates";
import {
  uploadVoiceSchema,
  type UploadVoice,
  type VoiceEntryConfig,
} from "@keepitbalance/shared/voice-entry";
import { Router } from "express";
import { getUserTimezone, requireAuth } from "../../../auth/index.ts";
import { config } from "../../../../shared/config.ts";
import { AppError } from "../../../../shared/errors.ts";
import { validate } from "../../../../shared/middleware/validate.ts";
import { extractVoiceEntry } from "./gemini-voice-provider.ts";

export const voiceEntryRoutes = Router();
voiceEntryRoutes.use(requireAuth);
voiceEntryRoutes.get("/", (_req, res) => {
  res.json({
    enabled: Boolean(config.voice.gemini),
    language: config.voice.language,
  } satisfies VoiceEntryConfig);
});
voiceEntryRoutes.post("/", validate({ body: uploadVoiceSchema }), async (req, res) => {
  const gemini = config.voice.gemini;
  if (!gemini)
    throw new AppError(503, "INTERNAL_ERROR", "AI voice entry is unavailable. Try browser dictation.");

  const controller = new AbortController();
  const abort = () => controller.abort();
  res.once("close", abort);
  try {
    const data = await extractVoiceEntry(
      req.body as UploadVoice,
      todayIn(getUserTimezone(req)),
      gemini,
      config.voice.language,
      controller.signal,
    );
    if (!controller.signal.aborted) res.json({ data });
  } catch (error) {
    if (controller.signal.aborted) return;
    if (error instanceof AppError) throw error;
    // Report a generic failure without exposing the recording, transcript or API credentials.
    throw new AppError(
      503,
      "INTERNAL_ERROR",
      "AI voice entry couldn't process the recording. Please try again.",
    );
  } finally {
    res.off("close", abort);
  }
});
