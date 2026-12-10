import "server-only";
import { Prisma } from "@prisma/client";
import type { ZodError } from "zod";
import type { ActionState } from "@/lib/action-state";

export function validationFailed(error: ZodError): ActionState {
  const flat = error.flatten();
  return {
    fieldErrors: flat.fieldErrors as Record<string, string[]>,
    error: flat.formErrors[0] ?? "Please fix the highlighted fields",
  };
}

export function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
