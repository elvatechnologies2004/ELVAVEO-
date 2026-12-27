import test from "node:test";
import assert from "node:assert/strict";

const { isAuthorizedAdminEmail } = await import("../lib/adminAccess.ts");
const { AuthActionSchema } = await import("../lib/adminAuthValidation.ts");

test("only the selected administrator email is authorized", () => {
  assert.equal(isAuthorizedAdminEmail("hussain.ali@elvaveo.com"), true);
  assert.equal(isAuthorizedAdminEmail(" HUSSAIN.ALI@ELVAVEO.COM "), true);
  assert.equal(isAuthorizedAdminEmail("admin@elvaveo.com"), false);
  assert.equal(isAuthorizedAdminEmail("founder@elvaveo.ai"), false);
});

test("null login credentials return actionable validation messages", () => {
  const missingEmail = AuthActionSchema.safeParse({
    action: "login",
    email: null,
    passcode: "provided",
  });
  assert.equal(missingEmail.success, false);
  if (!missingEmail.success) {
    assert.equal(
      missingEmail.error.issues[0].message,
      "Please enter a valid administrator email address."
    );
  }

  const missingPasscode = AuthActionSchema.safeParse({
    action: "login",
    email: "hussain.ali@elvaveo.com",
    passcode: null,
  });
  assert.equal(missingPasscode.success, false);
  if (!missingPasscode.success) {
    assert.equal(
      missingPasscode.error.issues[0].message,
      "Please enter your administrator password."
    );
  }
});
