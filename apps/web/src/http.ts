/**
 * JSON requests to the sync server, shared by the app and its service worker (which uploads the
 * outbox in the background). Window- and worker-safe: only fetch.
 */

/** A failed request: the HTTP status and the server's error code. */
export type HttpError = Error & { readonly kind: "http"; readonly status: number; readonly code: string | undefined; readonly detail: unknown };

export const httpError = (status: number, code: string | undefined, detail?: unknown): HttpError => Object.assign(new Error(`HTTP ${status}`), { kind: "http" as const, status, code, detail });

export const isHttpError = (e: unknown): e is HttpError => e instanceof Error && (e as Partial<HttpError>).kind === "http";

/**
 * How long the server has to answer a request, body and all. Past it the request is abandoned: a
 * server that takes the connection and never answers is unreachable, never an endless wait.
 */
export const REQUEST_TIMEOUT_MS = 30_000;

/** Whether an error is the request's own deadline passing (a DOMException in browsers and Node alike). */
const timedOut = (e: unknown): boolean => typeof e === "object" && e !== null && ((e as { name?: unknown }).name === "TimeoutError" || (e as { name?: unknown }).name === "AbortError");

/**
 * A JSON request to the sync server; errors carry the HTTP status and the server's error code. No
 * answer at all, whether fetch found no route or the server gave none within `REQUEST_TIMEOUT_MS`,
 * is a TypeError, as fetch's own network failure is: the callers' sign of "offline or unreachable".
 */
export const request = async <T>(server: string, path: string, init: { token?: string; body?: unknown; method?: "GET" | "POST" | "PUT" | "DELETE" } = {}): Promise<T> => {
  try {
    const response = await fetch(`${server}${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: {
        ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(init.token === undefined ? {} : { Authorization: `Bearer ${init.token}` }),
      },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: unknown };
      const code = typeof body.error === "string" ? body.error : typeof body.error === "object" && body.error !== null ? String((body.error as { code?: unknown }).code) : undefined;
      throw httpError(response.status, code, body.error);
    }
    // 201 and 204 may come without a body.
    const text = await response.text();
    return (text === "" ? undefined : JSON.parse(text)) as T;
  } catch (e) {
    if (timedOut(e)) throw new TypeError(`No answer from the server in ${REQUEST_TIMEOUT_MS} ms`, { cause: e });
    throw e;
  }
};
