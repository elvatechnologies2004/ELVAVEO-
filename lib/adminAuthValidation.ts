import { z } from "zod";

const adminEmailSchema = z.preprocess(
  (value) => (value === null || value === undefined ? "" : value),
  z.string().trim().email("Please enter a valid administrator email address.")
);

const passcodeSchema = z.preprocess(
  (value) => (value === null || value === undefined ? "" : value),
  z.string().min(1, "Please enter your administrator password.").max(100)
);

export const AuthActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("login"),
    email: adminEmailSchema,
    passcode: passcodeSchema,
  }),
  z.object({
    action: z.literal("login_step1"),
    email: adminEmailSchema,
    passcode: passcodeSchema,
  }),
  z.object({
    action: z.literal("logout"),
  }),
]);
