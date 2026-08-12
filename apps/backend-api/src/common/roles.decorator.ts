import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Array<'CUSTOMER' | 'FRAUD_ANALYST' | 'ADMIN'>) => SetMetadata(ROLES_KEY, roles);
