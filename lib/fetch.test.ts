/**
 * WHAT THIS FILE IS
 * -----------------
 * Tests for the fetch layer (lib/fetch.ts). Each test swaps the real internet
 * for a fake one, so we can prove the friendly-failure answers work without
 * ever making a real request.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPage } from "./fetch";

describe("fetchPage (with a fake internet)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  function fakeFetch(response: Partial<Response>): void {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        url: "https://example.com/",
        headers: new Headers({ "content-type": "text/html" }),
        text: async () => "<html><body><p>Hello.</p></body></html>",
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
