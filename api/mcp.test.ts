/**
 * WHAT THIS FILE IS
 * -----------------
 * The "does the whole server answer?" test. Instead of hitting the real
 * internet or deploying, it imports the actual server from api/mcp.ts and
 * talks to it directly, the same way an MCP client would: send a request in,
 * read the answer out.
 *
 * The server answers in a format called Server-Sent Events — a stream of
 * lines, each "data: ..." line carrying one message. The tiny helper at the
 * bottom of this file turns that stream back into plain JSON so the tests
 * can read it like normal objects.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import server from "./mcp";
import { MAX_PAGE_BYTES } from "../lib/fetch";

/** Send one MCP request to the server and return every message it answers. */
async function mcpCall(method: string, params?: unknown): Promise<any[]> {
  const response = await server.fetch(
    new Request("http://localhost/api/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  const stream = await response.text();
  return stream
    .split("\n")
    .filter((line) => line.startsWith("data: "))
    .map((line) => JSON.parse(line.slice("data: ".length)));
}

describe("the MCP server (api/mcp.ts)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("advertises the two tools to any client", async () => {
    const [message] = await mcpCall("tools/list");
    const names = message.result.tools.map((tool: { name: string }) => tool.name);
    expect(names).toEqual(["inspect_page", "check_readability"]);
  });

  it("answers inspect_page from a pretend page", async () => {
    // Swap the real internet for a pretend page, so this test never goes online.
    const html =
      "<html><head><title>Pretend Ltd</title></head><body><p>Hello.</p></body></html>";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        url: "https://example.com/",
        headers: new Headers({ "content-type": "text/html" }),
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(html));
            controller.close();
          },
        }),
      })),
    );

    const [message] = await mcpCall("tools/call", {
      name: "inspect_page",
      arguments: { url: "https://example.com/" },
    });
    const snapshot = JSON.parse(message.result.content[0].text);
    expect(snapshot.title).toBe("Pretend Ltd");
  });

  it("answers check_readability with how many paragraphs were scanned", async () => {
    // Swap the real internet for a pretend page, so this test never goes online.
    const html =
      "<html><head><title>Pretend Ltd</title></head><body><p>Hello.</p><p>Goodbye.</p></body></html>";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        url: "https://example.com/",
        headers: new Headers({ "content-type": "text/html" }),
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(html));
            controller.close();
          },
        }),
      })),
    );

    const [message] = await mcpCall("tools/call", {
      name: "check_readability",
      arguments: { url: "https://example.com/" },
    });
    const answer = JSON.parse(message.result.content[0].text);
    expect(answer.paragraphsScanned).toBe(2);
    expect(answer.findings).toEqual([]);
  });

  it("check_readability honors a client's own limits", async () => {
    // A pretend page with two short sentences. The defaults flag nothing here.
    // Passing tiny limits proves the client's inputs reached the finders:
    // every sentence and the paragraph itself get flagged.
    const html =
      "<html><head><title>Pretend Ltd</title></head><body><p>Hello there. Goodbye now.</p></body></html>";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        url: "https://example.com/",
        headers: new Headers({ "content-type": "text/html" }),
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(html));
            controller.close();
          },
        }),
      })),
    );

    const [message] = await mcpCall("tools/call", {
      name: "check_readability",
      arguments: {
        url: "https://example.com/",
        maxWords: 1,
        maxSentences: 1,
      },
    });
    const answer = JSON.parse(message.result.content[0].text);
    expect(answer.paragraphsScanned).toBe(1);
    // Both two-word sentences exceed maxWords 1, and the two-sentence
    // paragraph exceeds maxSentences 1.
    expect(answer.findings).toHaveLength(3);
    const sentenceFindings = answer.findings.filter(
      (finding: { finder: string }) => finding.finder === "sentence_length",
    );
    expect(sentenceFindings).toHaveLength(2);
    for (const finding of sentenceFindings) {
      expect(finding.measured).toBe(2);
      expect(finding.limit).toBe(1);
    }
    expect(answer.findings).toContainEqual(
      expect.objectContaining({
        finder: "sentences_per_paragraph",
        paragraphIndex: 0,
        sentenceIndex: null,
        measured: 2,
        limit: 1,
      }),
    );
  });

  it("answers a failed fetch with a friendly result, not an error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("down"))));

    const [message] = await mcpCall("tools/call", {
      name: "check_readability",
      arguments: { url: "https://example.com/" },
    });
    const result = JSON.parse(message.result.content[0].text);
    expect(result.status).toBe("fetch_failed");
    expect(result.reason).toBe("network_error");
  });

  it("answers a too-large page with the friendly page_too_large reason", async () => {
    // The pretend page declares a size over the cap in its content-length.
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        url: "https://example.com/huge",
        headers: new Headers({
          "content-type": "text/html",
          "content-length": String(MAX_PAGE_BYTES + 1),
        }),
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode("<html></html>"));
            controller.close();
          },
        }),
      })),
    );

    const [message] = await mcpCall("tools/call", {
      name: "inspect_page",
      arguments: { url: "https://example.com/huge" },
    });
    const result = JSON.parse(message.result.content[0].text);
    expect(result.status).toBe("fetch_failed");
    expect(result.reason).toBe("page_too_large");
  });
});
