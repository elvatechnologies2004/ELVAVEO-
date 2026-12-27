export const SOLE_ADMIN_EMAIL = "hussain.ali@elvaveo.com";

export function isAuthorizedAdminEmail(email: string): boolean {
  return email.trim().toLowerCase() === SOLE_ADMIN_EMAIL;
}
