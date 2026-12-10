import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AdminUser } from '@prisma/client';
import type { AdminRequest } from './auth.types';

/** The account attached by `SessionGuard`. */
export const CurrentAdmin = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  return context.switchToHttp().getRequest<AdminRequest>().admin as AdminUser;
});
