/**
 * WHAT THIS FILE IS
 * -----------------
 * Tests for the fetch layer (lib/fetch.ts). Each test swaps the real internet
 * for a fake one, so we can prove the friendly-failure answers work without
 * ever making a real request.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPage, MAX_PAGE_BYTES } from "./fetch";

describe("fetchPage (with a fake internet)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  /** Turn a string into a stream of bytes, the way a real download arrives. */
  function streamOf(text: string): ReadableStream<Uint8Array> {
    const bytes = new TextEncoder().encode(text);
    return new ReadableStream({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      },
    });
  }

  function fakeFetch(response: Partial<Response>): void {
    const defaultHtml = "<html><body><p>Hello.</p></body></html>";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        url: "https://example.com/",
        headers: new Headers({ "content-type": "text/html" }),
        body: streamOf(defaultHtml),
        text: vi.fn(),
        ...response,
      })),
    );
  }

  it("returns the HTML and final URL on success", async () => {
    fakeFetch({});
    const result = await fetchPage("https://example.com/");
    expect(result).toEqual({
      ok: true,
      finalUrl: "https://example.com/",
      html: "<html><body><p>Hello.</p></body></html>",
    });
  });

  it("reports a friendly failure for a non-web-page answer", async () => {
    fakeFetch({ headers: new Headers({ "content-type": "application/pdf" }) });
    expect(await fetchPage("https://example.com/file.pdf")).toEqual({
      ok: false,
      reason: "non_html_content_type",
    });
  });

  it("reports a friendly failure for an error status, with the code", async () => {
    fakeFetch({ ok: false, status: 404 });
    expect(await fetchPage("https://example.com/missing")).toEqual({
      ok: false,
      reason: "http_error",
      detail: "404",
    });
  });

  it("reports a timeout when the request is aborted", async () => {
    const abortError = new Error("aborted");
    abortError.name = "AbortError";
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(abortError)));
    expect(await fetchPage("https://example.com/slow")).toEqual({
      ok: false,
      reason: "timeout",
    });
  });

  it("reports a friendly failure when the network is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new Error("ENOTFOUND example.com"))),
    );
    expect(await fetchPage("https://example.com/")).toEqual({
      ok: false,
      reason: "network_error",
      detail: "ENOTFOUND example.com",
    });
  });

  it("rejects non-http(s) schemes and garbage URLs before fetching", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    expect(await fetchPage("ftp://example.com/")).toEqual({
      ok: false,
      reason: "unsupported_scheme",
    });
    expect(await fetchPage("not a url")).toEqual({
      ok: false,
      reason: "malformed_url",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("the 5 MB page size cap", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fails fast when the declared content-length is over the cap", async () => {
    // This stream would throw if the code tried to read it. The test only
    // passes if the size check fires before any bytes are read.
    const dangerousBody = new ReadableStream<Uint8Array>({
      pull() {
        throw new Error("the body must not be read");
      },
    });
    const textSpy = vi.fn();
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
        body: dangerousBody,
        text: textSpy,
      })),
    );

    expect(await fetchPage("https://example.com/huge")).toEqual({
      ok: false,
      reason: "page_too_large",
    });
    expect(textSpy).not.toHaveBeenCalled();
  });

  it("stops reading and fails once the stream grows past the cap", async () => {
    // A stream that never ends and always sends big chunks. Only the byte
    // counter can stop this download; it never closes by itself.
    const endlessBody = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(new Uint8Array(1024 * 1024));
      },
    });
    const textSpy = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        url: "https://example.com/endless",
        headers: new Headers({ "content-type": "text/html" }),
        body: endlessBody,
        text: textSpy,
      })),
    );

    expect(await fetchPage("https://example.com/endless")).toEqual({
      ok: false,
      reason: "page_too_large",
    });
    expect(textSpy).not.toHaveBeenCalled();
  });

  it("still succeeds when a page with a declared length fits under the cap", async () => {
    const html = "<html><body><p>Hello.</p></body></html>";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        url: "https://example.com/small",
        headers: new Headers({
          "content-type": "text/html",
          "content-length": String(html.length),
        }),
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(html));
            controller.close();
          },
        }),
      })),
    );

    const result = await fetchPage("https://example.com/small");
    expect(result).toEqual({
      ok: true,
      finalUrl: "https://example.com/small",
      html,
    });
  });

  it("still succeeds for a page exactly at the cap", async () => {
    // The cap is "bigger than 5 MB", so a page of exactly 5 MB must pass.
    const html = "x".repeat(MAX_PAGE_BYTES);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        url: "https://example.com/edge",
        headers: new Headers({
          "content-type": "text/html",
          "content-length": String(html.length),
        }),
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(html));
            controller.close();
          },
        }),
      })),
    );

    const result = await fetchPage("https://example.com/edge");
    expect(result).toEqual({
      ok: true,
      finalUrl: "https://example.com/edge",
      html,
    });
  });
});
