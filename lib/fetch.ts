/**
 * WHAT THIS FILE IS
 * -----------------
 * Fetching a web page from the internet, politely and safely. This is the only
 * file that touches the network.
 *
 * When something goes wrong, this does NOT throw an error — it returns a
 * friendly answer saying what happened. "The page blocked us", "that URL is
 * not a web page", "it took too long" are normal situations on the internet,
 * and the tools answer them with a readable result instead of crashing.
 *
 * A note for the curious: a production server on your own infrastructure would
 * need stricter checks here (for example, making sure the URL does not point
 * at private company networks). Vercel already protects this server from
 * those tricks, so the simple checks below are enough.
 */

/** The kinds of problem fetchPage can report. */
export type FetchFailureReason =
  | "malformed_url" // not a URL at all
  | "unsupported_scheme" // not http:// or https://
  | "timeout" // the page took too long
  | "non_html_content_type" // it answered, but with something other than a web page
  | "http_error" // it answered with an error status (404, 500, ...)
  | "network_error"; // we could not reach it at all

/** Everything fetchPage can answer with: success or a structured failure. */
export type FetchPageResult =
  | { ok: true; finalUrl: string; html: string }
  | { ok: false; reason: FetchFailureReason; detail?: string };

/** How long we wait for a page before giving up (milliseconds). */
const TIMEOUT_MS = 10_000;

/** Content types that mean "this is a web page". */
const HTML_CONTENT_TYPES = ["text/html", "application/xhtml+xml"];

/** Who we say we are when we ask a website for its page. */
const USER_AGENT = "Mozilla/5.0 (compatible; seo-page-checker-mcp/0.1)";

/**
 * Fetch one public web page. On success you get the final URL (after any
 * redirects) and the page's HTML. On failure you get a friendly reason and,
 * where it helps, a detail.
 */
export async function fetchPage(rawUrl: string): Promise<FetchPageResult> {
  const parsed = validateUrl(rawUrl);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };

  const controller = new AbortController();
  // If the page keeps us waiting too long, abort the request.
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(parsed.url, {
      // Follow redirects automatically; response.url is then the final URL.
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent": USER_AGENT,
        accept: "text/html,application/xhtml+xml",
      },
    });

    if (!response.ok) {
      return { ok: false, reason: "http_error", detail: String(response.status) };
    }

    const contentType = response.headers.get("content-type") ?? "";
    const isHtml = HTML_CONTENT_TYPES.some((t) =>
      contentType.toLowerCase().includes(t),
    );
    if (!isHtml) {
      return { ok: false, reason: "non_html_content_type" };
    }

    const html = await response.text();
    return {
      ok: true,
      finalUrl: response.url,
      html,
    };
  } catch (error) {
    // Aborting on timeout surfaces as an "AbortError" — report it as such.
    if (error instanceof Error && error.name === "AbortError") {
      return { ok: false, reason: "timeout" };
    }
    return {
      ok: false,
      reason: "network_error",
      detail: error instanceof Error ? error.message : String(error),
    };
  } finally {
    clearTimeout(timer);
  }
}

/** The one URL check this server needs: is it a real http(s) web address? */
function validateUrl(
  rawUrl: string,
): { ok: true; url: URL } | { ok: false; reason: "malformed_url" | "unsupported_scheme" } {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "malformed_url" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, reason: "unsupported_scheme" };
  }
  if (url.hostname === "") {
    return { ok: false, reason: "malformed_url" };
  }
  return { ok: true, url };
}
