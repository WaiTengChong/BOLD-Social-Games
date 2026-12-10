import { Body, Controller, Post } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Public } from "../auth/auth.guards";
import type { JwtPayload } from "../auth/jwt.strategy";
import { SocialGamesService } from "./social-games.service";

@Controller("auth/social-games-admin")
export class SgAuthController {
  constructor(
    private readonly sg: SocialGamesService,
    private readonly jwt: JwtService,
  ) {}

  @Public()
  @Post("login")
  async login(@Body() body: { username: string; password: string }) {
    const row = await this.sg.adminLogin(body.username ?? "", body.password ?? "");
    const payload: JwtPayload = {
      sub: row.id,
      dialCode: "",
      phone: row.username,
      aud: "sg_admin",
      role: "admin",
    };
    const accessToken = this.jwt.sign(payload);
    return {
      accessToken,
      user: {
        accountType: "sg_admin" as const,
        username: row.username,
        displayName: row.display_name,
        role: "admin" as const,
      },
    };
  }
}