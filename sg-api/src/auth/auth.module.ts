import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AudienceGuard } from "./auth.guards";
import { JwtStrategy } from "./jwt.strategy";
import { RolesGuard } from "./roles.guard";

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: "jwt" }),
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? "bold-sg-dev-jwt-change-me",
      signOptions: { expiresIn: "7d" },
    }),
  ],
  providers: [JwtStrategy, AudienceGuard, RolesGuard],
  exports: [JwtModule, AudienceGuard, RolesGuard],
})
export class AuthModule {}