import { describe, expect, it } from "vitest";
import { ChangePasswordSchema, LoginSchema } from "./auth";

describe("authentication validation", () => {
  it("accepts a ten-digit student ID with an eight-character password", () => {
    expect(
      LoginSchema.safeParse({ studentId: "2026123456", password: "pass1234" })
        .success
    ).toBe(true);
  });

  it("rejects an incorrectly sized student ID", () => {
    expect(
      LoginSchema.safeParse({ studentId: "202612345", password: "pass1234" })
        .success
    ).toBe(false);
  });

  it("rejects mismatched replacement passwords", () => {
    expect(
      ChangePasswordSchema.safeParse({
        newPassword: "abc12345",
        confirmPassword: "abc12346",
      }).success
    ).toBe(false);
  });
});
