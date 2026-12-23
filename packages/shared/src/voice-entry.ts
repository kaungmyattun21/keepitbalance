import { z } from "zod";
import type { QuickEntry } from "./quick-entry.ts";

export const VOICE_MAX_BYTES = 1024 * 1024;
export const VOICE_MAX_SECONDS = 30;
export const voiceAudioTypes = ["audio/webm", "audio/ogg", "audio/m4a", "audio/wav"] as const;

export const uploadVoiceSchema = z.strictObject({
  contentType: z.enum(voiceAudioTypes),
  data: z
    .string()
    .min(4)
    .max(4 * Math.ceil(VOICE_MAX_BYTES / 3))
    .regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/, "Invalid audio encoding."),
});

export type UploadVoice = z.infer<typeof uploadVoiceSchema>;
export type VoiceEntryResult = { transcript: string; entry: QuickEntry; suggestedCategory: string | null };
