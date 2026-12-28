import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { errorResponse, getUser } from "@/lib/http";
import { changeStatus } from "@/lib/requests";
import { isAction } from "@/lib/workflow";

export async function POST(req: Request, { params }: { params: Promise<{ id: string; action: string }> }) {
  try {
    const user = getUser(req);
    const { id, action } = await params;
    if (!isAction(action)) throw new AppError(404, "NOT_FOUND", "Unknown action");
    return NextResponse.json(changeStatus(user, id, action));
  } catch (error) {
    return errorResponse(error);
  }
}
