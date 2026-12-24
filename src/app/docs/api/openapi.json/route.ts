import { openApi } from "@/modules/platform/openapi";

export function GET() {
  return Response.json(openApi, { headers: { "Cache-Control": "public, max-age=300" } });
}
