import { z } from "zod";
import { getAuth } from "@/auth/server";
import { getDb } from "@/db/client";
import {
  changeTicketStatus, createTicket, listAuditEvents, listTickets, newReply, newStatus, newTicket,
  readTicket, replyToTicket, TicketError, ticketId,
} from "@/modules/tickets/service";
import { ticketResource, messageResource } from "@/modules/tickets/resource";

export const runtime = "nodejs";

class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

async function json(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new ApiError(415, "unsupported_media_type", "Send JSON with Content-Type: application/json.");
  }
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "invalid_json", "Send a valid JSON object.");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let input = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 65536) {
        await reader.cancel();
        throw new ApiError(413, "payload_too_large", "The request body exceeds 64 KB.");
      }
      input += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(input + decoder.decode()) as unknown;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "invalid_json", "Send a valid JSON object.");
  } finally {
    reader.releaseLock();
  }
}

async function dispatch(request: Request, { params }: RouteContext<"/api/v1/[[...path]]">) {
  const requestId = crypto.randomUUID();
  const headers = { "Cache-Control": "no-store", "X-Request-Id": requestId };
  const success = (data: unknown, status = 200, extra?: Record<string, string>) =>
    Response.json({ data }, { status, headers: { ...headers, ...extra } });
  const fail = (status: number, code: string, message: string, details: object = {}) =>
    Response.json({ error: { code, message, details, request_id: requestId } }, { status, headers });

  try {
    const path = (await params).path ?? [];
    const method = request.method;
    if (method !== "GET" && request.headers.get("origin") !== new URL(process.env.BETTER_AUTH_URL!).origin) {
      throw new ApiError(403, "csrf_mismatch", "Send mutations from the app origin.");
    }
    if (request.headers.has("authorization")) {
      throw new ApiError(401, "unauthenticated", "The v1 starter API requires a first-party session.");
    }
    const session = await getAuth().api.getSession({ headers: request.headers });
    if (!session) throw new ApiError(401, "unauthenticated", "Sign in to continue.");

    const { user } = session;
    const db = getDb();
    const admin = path[0] === "admin";
    const [resource, id, action, ...rest] = admin ? path.slice(1) : path;
    if (resource === "me" && !admin && path.length === 1 && method === "GET") {
      return success({ id: user.id, name: user.name, email: user.email, email_verified: user.emailVerified, role: user.role });
    }
    if (resource === "audit-events" && admin && path.length === 2 && method === "GET") {
      return success(await listAuditEvents(db, user));
    }
    if (resource !== "tickets" || rest.length || (id && !ticketId.safeParse(id).success)) {
      throw new ApiError(404, "not_found", "Resource not found.");
    }
    if (!id && method === "GET") return success((await listTickets(db, user, admin)).map(ticketResource));
    if (!id && method === "POST" && !admin) {
      const requestKey = z.uuid().optional().parse(request.headers.get("idempotency-key") ?? undefined);
      const ticket = await createTicket(db, user, newTicket.parse(await json(request)), requestKey);
      return success(ticketResource(ticket), 201, { Location: `/api/v1/tickets/${ticket.id}` });
    }
    if (id && method === "GET" && (!action || action === "messages")) {
      const { ticket, messages } = await readTicket(db, user, id, admin);
      return success(action === "messages" ? messages.map(messageResource) : ticketResource(ticket));
    }
    if (id && method === "POST" && action === "messages") {
      const { body } = newReply.parse(await json(request));
      return success(messageResource(await replyToTicket(db, user, id, body, admin)), 201);
    }
    if (id && method === "POST" && action === "close" && !admin) {
      return success(ticketResource(await changeTicketStatus(db, user, id, "closed")));
    }
    if (id && method === "PATCH" && !action && admin) {
      const { status } = newStatus.parse(await json(request));
      return success(ticketResource(await changeTicketStatus(db, user, id, status, true)));
    }
    throw new ApiError(404, "not_found", "Resource not found.");
  } catch (error) {
    if (error instanceof z.ZodError) return fail(422, "validation_failed", "Check the form fields.", z.flattenError(error).fieldErrors);
    if (error instanceof TicketError) {
      const codes = { 403: "forbidden", 404: "not_found", 409: "state_conflict" };
      return fail(error.status, codes[error.status], error.message);
    }
    if (error instanceof ApiError) return fail(error.status, error.code, error.message);
    console.error("API request failed", requestId, error instanceof Error ? error.name : "UnknownError");
    return fail(500, "internal_error", "Something went wrong. Try again.");
  }
}

export { dispatch as GET, dispatch as POST, dispatch as PATCH };
