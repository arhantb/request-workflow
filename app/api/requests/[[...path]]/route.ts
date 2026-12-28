import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { errorResponse, getUser } from "@/lib/http";
import { changeStatus, createRequest, getRequest, listRequests } from "@/lib/requests";
import { createRequestSchema } from "@/lib/validation";
import { isAction } from "@/lib/workflow";

type RouteContext = { params: Promise<{ path?: string[] }> };

// One route module lets the deployed demo share its in-memory store across endpoints.
export async function GET(req: Request, { params }: RouteContext) {
  try {
    const { path = [] } = await params;
    if (path.length > 2) throw new AppError(404, "NOT_FOUND", "Unknown endpoint");
    if (path.length === 2) return new Response(null, { status: 405, headers: { Allow: "POST" } });

    const user = getUser(req);
    const data = path.length === 0 ? listRequests(user) : getRequest(user, path[0]);
    return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: Request, { params }: RouteContext) {
  try {
    const { path = [] } = await params;
    if (path.length > 2) throw new AppError(404, "NOT_FOUND", "Unknown endpoint");
    if (path.length === 1) return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });

    const user = getUser(req);
    if (path.length === 2) {
      const [id, action] = path;
      if (!isAction(action)) throw new AppError(404, "NOT_FOUND", "Unknown action");
      return NextResponse.json(changeStatus(user, id, action));
    }

    const body = await req.json().catch(() => {
      throw new AppError(400, "VALIDATION_ERROR", "Body must be valid JSON");
    });
    const input = createRequestSchema.parse(body);
    return NextResponse.json(createRequest(user, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
