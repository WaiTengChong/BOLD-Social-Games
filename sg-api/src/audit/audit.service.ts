import { Injectable } from "@nestjs/common";
import { DbService } from "../db/db.service";

export type AuditSystem = "bold" | "social_games";

@Injectable()
export class AuditService {
  constructor(private readonly db: DbService) {}

  async log(input: {
    system: AuditSystem;
    actorId: string;
    actorLabel: string;
    action: string;
    entityType: string;
    entityId?: string;
    detail?: unknown;
  }) {
    await this.db.query(
      `INSERT INTO audit_log (system, actor_id, actor_label, action, entity_type, entity_id, detail)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
      [
        input.system,
        input.actorId,
        input.actorLabel,
        input.action,
        input.entityType,
        input.entityId ?? null,
        input.detail === undefined ? null : JSON.stringify(input.detail),
      ],
    );
  }

  async list(system: AuditSystem, limit = 100) {
    const { rows } = await this.db.query<{
      id: string;
      actor_label: string;
      action: string;
      entity_type: string;
      entity_id: string | null;
      detail: unknown;
      created_at: Date;
    }>(
      `SELECT id, actor_label, action, entity_type, entity_id, detail, created_at
       FROM audit_log WHERE system = $1 ORDER BY created_at DESC LIMIT $2`,
      [system, limit],
    );
    return rows.map((r) => ({
      id: r.id,
      actorLabel: r.actor_label,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      detail: r.detail,
      createdAt: r.created_at.toISOString(),
    }));
  }
}