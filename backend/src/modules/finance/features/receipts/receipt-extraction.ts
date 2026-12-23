import { extractGeminiReceipt, type GeminiReceiptConfig, type ReceiptExtraction } from "./gemini-provider.ts";
import { recognizeReceipt, type OcrProvider } from "./ocr-provider.ts";
import { parseReceipt } from "./receipt-parser.ts";

export async function extractReceipt(
  image: Uint8Array,
  signal?: AbortSignal,
  gemini?: GeminiReceiptConfig,
  recognize: OcrProvider = recognizeReceipt,
): Promise<ReceiptExtraction> {
  signal?.throwIfAborted();
  if (gemini) {
    try {
      return await extractGeminiReceipt(image, gemini, signal);
    } catch {
      signal?.throwIfAborted();
      // Avoid logging response bodies, receipt text or credentials.
      console.warn("Gemini receipt extraction unavailable; using local OCR");
    }
  }

  const result = await recognize(image, signal);
  const rawText = typeof result === "string" ? result : result.text;
  const draft = parseReceipt(rawText, typeof result === "string" ? undefined : result.confidence);
  return { rawText, draft };
}
