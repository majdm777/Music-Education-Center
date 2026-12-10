import type { AdminUser, Language } from '@prisma/client';
import type { Request } from 'express';

/** The safe subset of an admin account returned to the browser. */
export interface PublicAdmin {
  id: string;
  email: string;
  name: string;
  language: Language;
  twoFactorEnabled: boolean;
}

export interface AdminRequest extends Request {
  admin?: AdminUser;
}

export function toPublicAdmin(user: AdminUser): PublicAdmin {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    language: user.language,
    twoFactorEnabled: user.twoFactorEnabled,
  };
}
