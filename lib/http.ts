import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./errors";
import { users } from "./users";

export function getUser(req: Request) {
  const user = users.find((u) => u.id === req.headers.get("x-user-id"));
  if (!user) throw new AppError(401, "UNAUTHENTICATED", "Unknown or missing user");
  return user;
}

export function errorResponse(error: unknown) {
  if (error instanceof ZodError) {
    const { fieldErrors, formErrors } = error.flatten();
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid input", details: { ...fieldErrors, formErrors } } },
      { status: 400 },
    );
  }
  if (error instanceof AppError) {
    const { code, message, details, status } = error;
    return NextResponse.json({ error: { code, message, details } }, { status });
  }
  console.error(error);
  return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }, { status: 500 });
}
