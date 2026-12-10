import { Module } from "@nestjs/common";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { DbModule } from "./db/db.module";
import { HealthController } from "./health.controller";
import { SocialGamesModule } from "./social-games/social-games.module";

@Module({
  imports: [DbModule, AuditModule, AuthModule, SocialGamesModule],
  controllers: [HealthController],
})
export class AppModule {}