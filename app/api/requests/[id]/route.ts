import { NextResponse } from "next/server";
import { errorResponse, getUser } from "@/lib/http";
import { getRequest } from "@/lib/requests";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return NextResponse.json(getRequest(getUser(req), id));
  } catch (error) {
    return errorResponse(error);
  }
}
