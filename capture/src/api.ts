import type {
  AgentMessageResult,
  ErrorDetail,
  Gyro,
  InspectionSpec,
  Order,
  ReconstructionResult,
  Session,
  UploadFrameResult,
  VerdictResult,
  SpecParseResult,
} from "./types.js";

export type ApiResult<TBody> =
  { ok: true; status: number; body: TBody } | { ok: false; status: number; error: ErrorDetail };

// C-24 (#351): a 5xx whose body isn't JSON never came from recon.service. The service answers
// every error with a JSON ErrorDetail, so a body like this is something in front of it saying
// the service isn't there. On the Mac demo path (D-049), Vite's dev proxy answers an unreachable
// backend with an empty 500; a hosting proxy gives an HTML 502/503/504 instead. R-36 measured that
// the session survives the outage (it continued after 91 s and 138 s restarts), so this is a
// "wait and retry" condition, not a broken contract, and it gets its own type so the message
// layer can say that instead of echoing parser text.
export class ServiceUnreachableError extends Error {
  readonly operation: string;
  readonly status: number;

  constructor(operation: string, status: number) {
    super(`${operation}: the service is unreachable (status ${String(status)}, no JSON body)`);
    this.name = "ServiceUnreachableError";
    this.operation = operation;
    this.status = status;
  }
}

// A response the contract does not define for this operation is not a "rejection" — it means
// the request or the stub/server is broken, and that must fail loudly rather than be displayed
// as if it were a normal 4xx from the contract. The one exception is a non-JSON 5xx (above):
// that is an outage in front of the service, not a broken service.
async function readJsonBody(response: Response, operation: string): Promise<unknown> {
  const text = await response.text();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    if (response.status >= 500) {
      throw new ServiceUnreachableError(operation, response.status);
    }
    throw new Error(
      `${operation}: response body was not valid JSON (status ${String(response.status)}): ${text}`,
    );
  }
}

// C-21: only the named expo refusal codes may extend an operation's normal status set.
function isExpoRefusal(status: number, body: unknown): boolean {
  if (![401, 403, 413, 429].includes(status) || typeof body !== "object" || body === null) {
    return false;
  }
  const code = (body as { code?: unknown }).code;
  return (
    code === "expo_access_denied" ||
    code === "expo_busy" ||
    code === "expo_limit" ||
    code === "expo_window_closed"
  );
}

function unexpectedStatus(operation: string, response: Response, body: unknown): never {
  throw new Error(
    `${operation}: unexpected status ${String(response.status)} — not defined by the contract. Body: ${JSON.stringify(body)}`,
  );
}

// C-13: `authToken`, when present, is sent as `Authorization: Bearer <token>` -- the bearer
// token Lightning's deployment proxy requires (D-042). Omitted entirely against the contract
// stub, which expects no auth header.
function authHeaders(authToken: string | undefined): Record<string, string> {
  return authToken === undefined ? {} : { Authorization: `Bearer ${authToken}` };
}

function buyerHeaders(buyerKey: string, authToken?: string): Record<string, string> {
  return {
    ...authHeaders(authToken),
    "X-ProofShape-Buyer-Key": buyerKey,
  };
}

export interface CreateOrderInput {
  spec: InspectionSpec;
  cad?: File;
  placementNote?: string;
  buyerReference?: string;
}

export async function createOrder(
  baseUrl: string,
  input: CreateOrderInput,
  buyerKey: string,
  authToken?: string,
): Promise<ApiResult<Order>> {
  const form = new FormData();
  form.set(
    "spec",
    new Blob([JSON.stringify(input.spec)], { type: "application/json" }),
    "spec.json",
  );
  if (input.cad !== undefined) {
    form.set("cad", input.cad, input.cad.name);
  }
  if (input.placementNote?.trim()) {
    form.set("placement_note", input.placementNote.trim());
  }
  if (input.buyerReference?.trim()) {
    form.set("buyer_reference", input.buyerReference.trim());
  }

  const response = await fetch(`${baseUrl}/v1/orders`, {
    method: "POST",
    headers: buyerHeaders(buyerKey, authToken),
    body: form,
  });
  const body = await readJsonBody(response, "createOrder");
  if (response.status === 201) {
    return { ok: true, status: response.status, body: body as Order };
  }
  if (response.status === 401 || response.status === 422) {
    return { ok: false, status: response.status, error: body as ErrorDetail };
  }
  unexpectedStatus("createOrder", response, body);
}

export async function parseInspectionSpec(
  baseUrl: string,
  prose: string,
  buyerKey: string,
  authToken?: string,
): Promise<ApiResult<SpecParseResult>> {
  const response = await fetch(`${baseUrl}/v1/spec/parse`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...buyerHeaders(buyerKey, authToken),
    },
    body: JSON.stringify({ prose }),
  });
  const body = await readJsonBody(response, "parseInspectionSpec");
  if (response.status === 200) {
    return { ok: true, status: response.status, body: body as SpecParseResult };
  }
  if (response.status === 401 || response.status === 422) {
    return { ok: false, status: response.status, error: body as ErrorDetail };
  }
  unexpectedStatus("parseInspectionSpec", response, body);
}

export async function createSession(
  baseUrl: string,
  orderCode: string,
  authToken?: string,
): Promise<ApiResult<Session>> {
  const response = await fetch(`${baseUrl}/v1/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(authToken) },
    body: JSON.stringify({ order_code: orderCode }),
  });
  const body = await readJsonBody(response, "createSession");
  if (response.status === 201) {
    return { ok: true, status: response.status, body: body as Session };
  }
  if (response.status === 400 || isExpoRefusal(response.status, body)) {
    return { ok: false, status: response.status, error: body as ErrorDetail };
  }
  unexpectedStatus("createSession", response, body);
}

export async function uploadFrame(
  baseUrl: string,
  sessionId: string,
  frame: Blob,
  gyro: Gyro,
  authToken?: string,
): Promise<ApiResult<UploadFrameResult>> {
  const form = new FormData();
  form.set("frame", frame, "frame.jpg");
  form.set("gyro", new Blob([JSON.stringify(gyro)], { type: "application/json" }));

  const response = await fetch(`${baseUrl}/v1/sessions/${encodeURIComponent(sessionId)}/frames`, {
    method: "POST",
    headers: authHeaders(authToken),
    body: form,
  });
  const body = await readJsonBody(response, "uploadFrame");
  if (response.status === 202) {
    return { ok: true, status: response.status, body: body as UploadFrameResult };
  }
  if (response.status === 422 || isExpoRefusal(response.status, body)) {
    return { ok: false, status: response.status, error: body as ErrorDetail };
  }
  unexpectedStatus("uploadFrame", response, body);
}

export async function finishSession(
  baseUrl: string,
  sessionId: string,
  authToken?: string,
): Promise<ApiResult<Session>> {
  const response = await fetch(`${baseUrl}/v1/sessions/${encodeURIComponent(sessionId)}/finish`, {
    method: "POST",
    headers: authHeaders(authToken),
  });
  const body = await readJsonBody(response, "finishSession");
  if (response.status === 202) {
    return { ok: true, status: response.status, body: body as Session };
  }
  if (response.status === 409 || isExpoRefusal(response.status, body)) {
    return { ok: false, status: response.status, error: body as ErrorDetail };
  }
  unexpectedStatus("finishSession", response, body);
}

export async function getReconstruction(
  baseUrl: string,
  sessionId: string,
  authToken?: string,
): Promise<ApiResult<ReconstructionResult>> {
  const response = await fetch(
    `${baseUrl}/v1/sessions/${encodeURIComponent(sessionId)}/reconstruction`,
    { headers: authHeaders(authToken) },
  );
  const body = await readJsonBody(response, "getReconstruction");
  if (response.status === 200) {
    return { ok: true, status: response.status, body: body as ReconstructionResult };
  }
  if (response.status === 404 || isExpoRefusal(response.status, body)) {
    return { ok: false, status: response.status, error: body as ErrorDetail };
  }
  unexpectedStatus("getReconstruction", response, body);
}

export async function getVerdict(
  baseUrl: string,
  sessionId: string,
  authToken?: string,
): Promise<ApiResult<VerdictResult>> {
  const response = await fetch(`${baseUrl}/v1/sessions/${encodeURIComponent(sessionId)}/verdict`, {
    headers: authHeaders(authToken),
  });
  const body = await readJsonBody(response, "getVerdict");
  if (response.status === 200) {
    return { ok: true, status: response.status, body: body as VerdictResult };
  }
  if (response.status === 404 || response.status === 422 || isExpoRefusal(response.status, body)) {
    return { ok: false, status: response.status, error: body as ErrorDetail };
  }
  unexpectedStatus("getVerdict", response, body);
}

/** A-15 / contract v1.9: read the latest persisted capture-agent turn. */
export async function getAgentMessage(
  baseUrl: string,
  sessionId: string,
  authToken?: string,
  timeoutMs = 2000,
): Promise<ApiResult<AgentMessageResult>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(
      `${baseUrl}/v1/sessions/${encodeURIComponent(sessionId)}/agent-message`,
      { headers: authHeaders(authToken), signal: controller.signal },
    );
    body = await readJsonBody(response, "getAgentMessage");
  } finally {
    clearTimeout(timeout);
  }
  if (response.status === 200) {
    return { ok: true, status: response.status, body: body as AgentMessageResult };
  }
  if (response.status === 404 || isExpoRefusal(response.status, body)) {
    return { ok: false, status: response.status, error: body as ErrorDetail };
  }
  unexpectedStatus("getAgentMessage", response, body);
}
