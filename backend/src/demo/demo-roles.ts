import { Role } from '@prisma/client';

// Rol de cada usuario tal y como lo crea prisma/seed.ts. Se usa para devolver los roles
// al estado inicial de la demostración (p. ej. tras probar "Mejorar a PRO").
// IMPORTANTE: si cambias un rol o añades un usuario en el seed, actualízalo también aquí.
export const SEED_ROLES: Record<string, Role> = {
  'laura.pro@example.com': Role.USER,
  'carlos.user@example.com': Role.USER,
  'elena.admin@example.com': Role.PRO,
  'admin@example.com': Role.ADMIN,
  'spam.user@example.com': Role.USER,
  'marta.pro@example.com': Role.PRO,
  'sofia.pro@example.com': Role.PRO,
};
