import { todayIn } from "@keepitbalance/shared/dates";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "../../../../shared/config.ts";
import { prisma } from "../../../../shared/db.ts";
import { newAgent, signUp, testUser, type Agent } from "../../../../test/http.ts";

const path = "/api/v1/transactions/voice-entry";
const gemini = { apiKey: "test-key", model: "gemini-3.5-flash-lite" };
const voice = {
  contentType: "audio/webm",
  data: Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0]).toString("base64"),
};
const result = {
  transcript: "မနေ့က ကော်ဖီ ၈၅ ဘတ် ကုန်တယ်",
  type: "expense",
  amount: "၈၅",
  date: "၂၀၂၆-၁၂-၂၂",
  note: "ကော်ဖီ",
  suggestedCategory: "Eating out",
};
const fetchMock = vi.fn<typeof fetch>();
let agent: Agent;
const previous = config.voice.gemini;

function response(value: unknown) {
  return Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(value) }] } }],
  });
}

beforeEach(async () => {
  agent = newAgent();
  await signUp(agent);
  Object.assign(config.voice, { gemini });
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  Object.assign(config.voice, { gemini: previous });
  vi.unstubAllGlobals();
});

describe("AI voice entry API", () => {
  it("limits the provider to 25 seconds and returns a generic error on timeout", async () => {
    const timeout = vi
      .spyOn(AbortSignal, "timeout")
      .mockReturnValue(AbortSignal.abort(new DOMException("timeout", "TimeoutError")));
    try {
      // The provider checks an already expired signal before calling fetch.
      const res = await agent.post(path).send(voice);
      expect(timeout).toHaveBeenCalledWith(25_000);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(res.status).toBe(503);
      expect(res.text).not.toContain(voice.data);
      expect(await prisma.transaction.count()).toBe(0);
    } finally {
      timeout.mockRestore();
    }
  });

  it("rejects recordings over one MiB before contacting Gemini", async () => {
    const audio = Buffer.alloc(1024 * 1024 + 1);
    audio.set(Buffer.from(voice.data, "base64"));
    const data = audio.toString("base64");
    expect((await agent.post(path).send({ ...voice, data })).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("authenticates the endpoint and reports provider availability", async () => {
    expect((await newAgent().post(path).send(voice)).status).toBe(401);
    expect((await agent.get(path)).body).toEqual({ enabled: true, language: "my-MM" });
    Object.assign(config.voice, { gemini: undefined });
    expect((await agent.get(path)).body).toEqual({ enabled: false, language: "my-MM" });
    expect((await agent.post(path).send(voice)).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends audio and the user's calendar date to Gemini and returns a validated draft", async () => {
    fetchMock.mockResolvedValue(response(result));
    const res = await agent.post(path).send(voice);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      transcript: result.transcript,
      entry: {
        detectedCurrency: "THB",
        type: "expense",
        amount: "85.00",
        date: "2026-12-22",
        note: "ကော်ဖီ",
      },
      suggestedCategory: "Eating out",
    });
    const [url, request] = fetchMock.mock.calls[0]!;
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    const body = JSON.parse(String(request?.body));
    expect(body.contents[0].parts[0].text).toContain(todayIn(testUser.timezone));
    expect(body.contents[0].parts[0].text).toContain("Burmese (Myanmar) (my-MM)");
    expect(body.contents[0].parts[1].inlineData).toEqual({ mimeType: voice.contentType, data: voice.data });
    expect(await prisma.transaction.count()).toBe(0);
  });

  it("drops invalid fields and handles silence", async () => {
    fetchMock.mockResolvedValueOnce(response({ ...result, amount: "-10", date: "2026-02-30" }));
    const invalid = await agent.post(path).send(voice);
    expect(invalid.body.data.entry).toEqual({ detectedCurrency: "THB", type: "expense", note: "ကော်ဖီ" });
    fetchMock.mockResolvedValueOnce(response({ ...result, transcript: " " }));
    const silent = await agent.post(path).send(voice);
    expect(silent.body.data).toEqual({ transcript: "", entry: {}, suggestedCategory: null });
  });

  it("rejects unsupported audio without making an AI request", async () => {
    expect((await agent.post(path).send({ ...voice, contentType: "image/png" })).status).toBe(400);
    expect(
      (await agent.post(path).send({ ...voice, data: Buffer.from("plain text").toString("base64") })).status,
    ).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns a safe retry message when Gemini rejects the request", async () => {
    fetchMock.mockResolvedValue(new Response("private provider data", { status: 429 }));
    const res = await agent.post(path).send(voice);
    expect(res.status).toBe(503);
    expect(res.body.error.message).toContain("Please try again");
    expect(res.text).not.toContain("private provider data");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(await prisma.transaction.count()).toBe(0);
  });
});
