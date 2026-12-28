import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { errorResponse, getUser } from "@/lib/http";
import { createRequest, listRequests } from "@/lib/requests";
import { createRequestSchema } from "@/lib/validation";

export async function GET(req: Request) {
  try {
    return NextResponse.json(listRequests(getUser(req)));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = getUser(req);
    const body = await req.json().catch(() => {
      throw new AppError(400, "VALIDATION_ERROR", "Body must be valid JSON");
    });
    const input = createRequestSchema.parse(body);
    return NextResponse.json(createRequest(user, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
