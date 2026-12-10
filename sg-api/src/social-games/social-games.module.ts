import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { SgAuthController } from "./sg-auth.controller";
import { SocialGamesAdminController, SocialGamesPublicController } from "./social-games.controller";
import { SocialGamesService } from "./social-games.service";

@Module({
  imports: [AuthModule],
  controllers: [SocialGamesPublicController, SocialGamesAdminController, SgAuthController],
  providers: [SocialGamesService],
  exports: [SocialGamesService],
})
export class SocialGamesModule {}