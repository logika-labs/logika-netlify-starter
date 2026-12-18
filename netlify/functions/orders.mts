import { SpanStatusCode, trace } from "@opentelemetry/api";
import type { Config, Context } from "@netlify/functions";
import { init } from "logika-otel/node";
import ledger from "../../logika.json" with { type: "json" };
import pkg from "../../package.json" with { type: "json" };

const logika = init({ serviceVersion: pkg.version, ledger });
const tracer = trace.getTracer("starter");

export default async (request: Request, context: Context): Promise<Response> => {
  try {
    return await placeOrder(request);
  } finally {
    // The function is frozen once it answers: what the request emitted is sent first, after the response.
    context.waitUntil(logika.flush());
  }
};

export const config: Config = { path: "/orders", method: "POST" };

async function placeOrder(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    amount?: unknown;
  } | null;
  const amount = Number(body?.amount);
  if (!Number.isFinite(amount)) {
    return Response.json(
      { error: 'send {"amount": 12.5}' },
      { status: 400 },
    );
  }
  const order_id = crypto.randomUUID();
  return tracer.startActiveSpan(
    "order",
    { attributes: { order_id, amount: amount.toFixed(2) } },
    async (span) => {
      try {
        // Store the order here: whatever this awaits is inside the span.
        return Response.json({ order_id, amount }, { status: 201 });
      } catch (error) {
        span.recordException(error as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw error;
      } finally {
        span.end();
      }
    },
  );
}
