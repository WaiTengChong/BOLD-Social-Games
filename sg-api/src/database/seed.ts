import "dotenv/config";
import { getPool, closePool } from "./pool";
import { SG_DEFAULT_CONTENT } from "../social-games/default-content";

const ADMIN_HASH = "$2b$10$vVoEShkFoDeZj4sxVAYTyOPqYjm63BpAk4TGBZ81/bv/OyRyU2qPy";

async function main() {
  const pool = getPool();

  await pool.query(
    `INSERT INTO sg_admins (username, password_hash, display_name)
     VALUES ($1, $2, 'Social Games Admin')
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    ["sgadmin", ADMIN_HASH],
  );

  await pool.query(
    `UPDATE sg_content
     SET draft_payload = $1::jsonb, published_payload = $1::jsonb
     WHERE id = 1
       AND draft_payload = '{}'::jsonb
       AND published_payload = '{}'::jsonb`,
    [JSON.stringify(SG_DEFAULT_CONTENT)],
  );

  const sgDemoSessions = [
    { id: "2026-12-06-10", date: "2026-12-06", time: "10:00" },
    { id: "2026-12-06-14", date: "2026-12-06", time: "14:00" },
    { id: "2026-12-07-11", date: "2026-12-07", time: "11:00" },
    { id: "2026-12-07-16", date: "2026-12-07", time: "16:00" },
    { id: "2026-12-13-10", date: "2026-12-13", time: "10:00" },
    { id: "2026-12-14-15", date: "2026-12-14", time: "15:00" },
  ];
  for (const s of sgDemoSessions) {
    await pool.query(
      `INSERT INTO sg_sessions (id, session_date, session_time, capacity)
       VALUES ($1, $2::date, $3, 8)
       ON CONFLICT (id) DO NOTHING`,
      [s.id, s.date, s.time],
    );
  }

  console.log("Social Games seed complete (admin user sgadmin — password in sg-api/README.md)");
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});