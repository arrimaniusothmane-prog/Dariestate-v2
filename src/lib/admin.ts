/**
 * Identité du compte administrateur principal.
 * Cette valeur est réservée au serveur : les clients reçoivent le booléen
 * `User.isMainAdmin` calculé dans `toPublicUser()` (jamais cette adresse).
 */
export const ADMIN_CONTROL_EMAIL = (
  process.env.DARESTATE_ADMIN_EMAIL ?? "arrimaniusothmane@gmail.com"
)
  .trim()
  .toLowerCase();

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_CONTROL_EMAIL;
}
