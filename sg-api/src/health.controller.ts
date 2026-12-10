import { Controller, Get } from "@nestjs/common";
import { DbService } from "./db/db.service";

@Controller("health")
export class HealthController {
  constructor(private readonly db: DbService) {}

  @Get()
  async check() {
    await this.db.query("SELECT 1");
    const dbName =
      process.env.DATABASE_URL?.match(/\/([^/?]+)(\?|$)/)?.[1] ??
      process.env.POSTGRES_DB ??
      "unknown";
    const commitSha = process.env.COMMIT_SHA ?? process.env.GITHUB_SHA ?? "dev";
    return { status: "ok", service: "social-games", database: "connected", dbName, commitSha };
  }
}