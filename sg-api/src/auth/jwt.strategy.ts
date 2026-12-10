import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { DbService } from "../db/db.service";

export type JwtPayload = {
  sub: string;
  dialCode: string;
  phone: string;
  aud: "sg_admin";
  role: "admin";
};

type JwtClaims = JwtPayload & { aud?: string };

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly db: DbService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET ?? "bold-sg-dev-jwt-change-me",
    });
  }

  async validate(payload: JwtClaims): Promise<JwtPayload> {
    if (payload.aud !== "sg_admin") throw new UnauthorizedException("Invalid token audience");
    const { rows } = await this.db.query<{ id: string; username: string }>(
      `SELECT id, username FROM sg_admins WHERE id = $1`,
      [payload.sub],
    );
    if (rows.length === 0) throw new UnauthorizedException();
    return {
      sub: rows[0].id,
      dialCode: "",
      phone: rows[0].username,
      aud: "sg_admin",
      role: "admin",
    };
  }
}