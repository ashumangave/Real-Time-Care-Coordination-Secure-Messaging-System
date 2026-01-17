import { UserRole } from '../enums/user-role.enum';

/**
 * JWT payload structure
 * Contains user identity and role information
 */
export interface JwtPayload {
  sub: string; // User ID
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

