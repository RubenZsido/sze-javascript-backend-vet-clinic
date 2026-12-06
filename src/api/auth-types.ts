import type { Request } from "express";

export type AuthUser = {
  userId: number;
  role: "user" | "admin";
};

export type AuthenticatedRequest = Request & {
  auth: AuthUser;
};
