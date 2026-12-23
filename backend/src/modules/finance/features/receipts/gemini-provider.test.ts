import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { extractGeminiReceipt } from "./gemini-provider.ts";
import { extractReceipt } from "./receipt-extraction.ts";

const gemini = { apiKey: "test-key", model: "gemini-3.5-flash-lite" };
const receipt = {
  documentType: "receipt",
  rawText: "FRESH MARKET\n2026-12-23\nSUBTOTAL 140.00\nTOTAL 145.00\nCASH 200.00\nCHANGE 55.00",
  merchant: "Fresh Market",
  date: "2026-12-23",
  total: "145",
};
const fetchMock = vi.fn<typeof fetch>();
let image: Buffer;

function geminiResponse(value: unknown, finishReason = "STOP") {
  return Response.json({
    candidates: [{ finishReason, content: { parts: [{ text: JSON.stringify(value) }] } }],
  });
}

beforeEach(async () => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  image = await sharp({ create: { width: 100, height: 200, channels: 3, background: "white" } })
    .png()
    .toBuffer();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Gemini receipt extraction", () => {
  it("requests structured vision output and normalizes the receipt draft", async () => {
    fetchMock.mockResolvedValue(geminiResponse(receipt));
    const local = vi.fn(async () => "LOCAL OCR");

    const result = await extractReceipt(image, undefined, gemini, local);

    expect(result).toMatchObject({
      rawText: receipt.rawText,
      draft: { merchant: "Fresh Market", date: "2026-12-23", total: "145.00" },
    });
    expect(local).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, request] = fetchMock.mock.calls[0]!;
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    expect(request?.headers).toMatchObject({ "x-goog-api-key": "test-key" });
    const body = JSON.parse(String(request?.body));
    expect(body.generationConfig).toMatchObject({
      responseMimeType: "application/json",
      responseJsonSchema: {
        required: expect.arrayContaining(["documentType", "merchant", "date", "total", "rawText"]),
      },
    });
    const inline = body.contents[0].parts[1].inlineData;
    expect(inline.mimeType).toBe("image/jpeg");
    expect((await sharp(Buffer.from(inline.data, "base64")).metadata()).format).toBe("jpeg");
  });

  it("accepts Gregorian dates and recipient names for Thai bank transfer slips", async () => {
    fetchMock.mockResolvedValue(
      geminiResponse({
        documentType: "bank_transfer",
        rawText: "โอนเงินสำเร็จ\n๒๓/๑๒/๒๕๖๙\nผู้รับเงิน: ร้านกาแฟ\nจำนวนเงิน ๑๔๕.๐๐ บาท",
        merchant: "ร้านกาแฟ",
        date: "2026-12-23",
        total: "145.00",
      }),
    );
    const { draft } = await extractGeminiReceipt(image, gemini);
    expect(draft).toMatchObject({ merchant: "ร้านกาแฟ", date: "2026-12-23", total: "145.00" });
    expect(draft.warnings.join(" ")).toContain("Transfers between your own accounts");
  });

  it("leaves contradictory or invalid values blank for review", async () => {
    fetchMock.mockResolvedValue(geminiResponse({ ...receipt, date: "2026-02-30", total: "55.00" }));
    const { draft } = await extractGeminiReceipt(image, gemini);
    expect(draft).toMatchObject({ date: null, total: null });
    expect(draft.warnings.join(" ")).toContain("conflicts with the extracted text");
  });

  it("does not suggest transaction details for an unidentified document", async () => {
    fetchMock.mockResolvedValue(geminiResponse({ ...receipt, documentType: "unknown" }));
    const { draft } = await extractGeminiReceipt(image, gemini);
    expect(draft).toMatchObject({ merchant: null, date: null, total: null });
  });

  it.each([
    () => new Response(null, { status: 429 }),
    () => geminiResponse({ malformed: true }),
    () => geminiResponse(receipt, "MAX_TOKENS"),
    () => geminiResponse({ ...receipt, rawText: "" }),
  ])("falls back to local OCR on an unusable Gemini response", async (response) => {
    fetchMock.mockResolvedValue(response());
    const local = vi.fn(async () => receipt.rawText);
    const { draft } = await extractReceipt(image, undefined, gemini, local);
    expect(local).toHaveBeenCalledOnce();
    expect(draft.total).toBe("145.00");
  });

  it("does not contact Gemini when using the local provider", async () => {
    const local = vi.fn(async () => receipt.rawText);
    await extractReceipt(image, undefined, undefined, local);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(local).toHaveBeenCalledOnce();
  });

  it("uses local OCR when the Gemini request times out", async () => {
    fetchMock.mockRejectedValue(new DOMException("Timed out", "TimeoutError"));
    const local = vi.fn(async () => receipt.rawText);
    const { draft } = await extractReceipt(image, undefined, gemini, local);
    expect(local).toHaveBeenCalledOnce();
    expect(draft.total).toBe("145.00");
  });

  it("stops extraction on job cancellation without starting local OCR", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(async () => {
      controller.abort();
      throw new DOMException("Aborted", "AbortError");
    });
    const local = vi.fn(async () => receipt.rawText);
    await expect(extractReceipt(image, controller.signal, gemini, local)).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(local).not.toHaveBeenCalled();
  });
});
