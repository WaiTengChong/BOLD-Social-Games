import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthGuard } from "@nestjs/passport";
import type { JwtPayload } from "./jwt.strategy";

export const IS_PUBLIC_KEY = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const AUDIENCE_KEY = "audience";
export const Audience = (aud: "sg_admin") => SetMetadata(AUDIENCE_KEY, aud);

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {}

@Injectable()
export class AudienceGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const aud = this.reflector.getAllAndOverride<"sg_admin" | undefined>(AUDIENCE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!aud) return true;
    const req = context.switchToHttp().getRequest<{ user?: JwtPayload }>();
    const user = req.user;
    if (!user || user.aud !== aud) {
      throw new ForbiddenException("This token cannot access this route");
    }
    return true;
  }
}

export const ROLES_KEY = "roles";
export const Roles = (...roles: "admin"[]) => SetMetadata(ROLES_KEY, roles);