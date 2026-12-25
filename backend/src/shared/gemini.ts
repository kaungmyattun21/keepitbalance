import { z } from "zod";

export type GeminiConfig = { apiKey: string; model: string };

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        finishReason: z.literal("STOP"),
        content: z.object({
          parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })),
        }),
      }),
    )
    .min(1),
});

export async function generateGeminiJson<T extends z.ZodType>(
  { apiKey, model }: GeminiConfig,
  input: {
    instructions: string;
    media: { mimeType: string; data: string };
    schema: T;
    maxOutputTokens: number;
  },
  signal: AbortSignal,
): Promise<z.output<T>> {
  const { $schema: _schema, ...responseJsonSchema } = z.toJSONSchema(input.schema, { target: "draft-7" });
  signal.throwIfAborted();
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      redirect: "error",
      signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: input.instructions }, { inlineData: input.media }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema,
          maxOutputTokens: input.maxOutputTokens,
        },
      }),
    },
  );
  if (!response.ok) throw new Error(`Gemini extraction failed (HTTP ${response.status})`);
  const result = responseSchema.parse(await response.json());
  signal.throwIfAborted();
  const text = result.candidates[0]!.content.parts.filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
  return input.schema.parse(JSON.parse(text));
}
