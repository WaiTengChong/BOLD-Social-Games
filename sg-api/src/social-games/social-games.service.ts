import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { AuditService } from "../audit/audit.service";
import {
  isSessionUpcoming,
  pgDateToIso,
  shanghaiTodayIso,
} from "../common/shanghai-date";
import { DbService } from "../db/db.service";
import { sgSanitizeContentPayload } from "./sg-content-display.util";
import { preparePaymentProofForStorage } from "./payment-proof.util";

const BOOKING_STATUSES = ["pending_payment", "paid", "cancelled", "no_show", "checked_in"] as const;
export type SgBookingStatus = (typeof BOOKING_STATUSES)[number];

/** Active bookings that hold seats until cancelled or no-show. */
const OCCUPIES_SEAT_STATUSES = ["pending_payment", "paid", "checked_in"] as const;

@Injectable()
export class SocialGamesService {
  constructor(
    private readonly db: DbService,
    private readonly audit: AuditService,
  ) {}

  async adminLogin(username: string, password: string) {
    const u = username.trim();
    const { rows } = await this.db.query<{
      id: string;
      username: string;
      password_hash: string;
      display_name: string;
    }>(`SELECT * FROM sg_admins WHERE LOWER(username) = LOWER($1)`, [u]);
    if (rows.length === 0) throw new UnauthorizedException("Invalid credentials");
    const ok = await bcrypt.compare(password, rows[0].password_hash);
    if (!ok) throw new UnauthorizedException("Invalid credentials");
    return rows[0];
  }

  async dashboard() {
    const today = shanghaiTodayIso();
    const counts = await this.db.query<{
      today_bookings: string;
      upcoming: string;
      users: string;
      pending_approval: string;
    }>(
      `SELECT
        (SELECT COUNT(*)::text FROM sg_bookings b
          JOIN sg_sessions s ON s.id = b.session_id
          WHERE s.session_date = $1::date AND b.booking_status NOT IN ('cancelled', 'no_show')) AS today_bookings,
        (SELECT COUNT(*)::text FROM sg_bookings b
          JOIN sg_sessions s ON s.id = b.session_id
          WHERE s.session_date > $1::date AND b.booking_status NOT IN ('cancelled', 'no_show')) AS upcoming,
        (SELECT COUNT(*)::text FROM sg_guests) AS users,
        (SELECT COUNT(*)::text FROM sg_bookings
          WHERE booking_status = 'pending_payment' AND payment_proof_uploaded_at IS NOT NULL) AS pending_approval`,
      [today],
    );
    const row = counts.rows[0];
    const pendingApproval = await this.bookingsByStatuses(["pending_payment"], true);
    const nextSessions = await this.nextSessionsWithPlayers(today);
    return {
      todayBookings: Number(row?.today_bookings ?? 0),
      upcomingBookings: Number(row?.upcoming ?? 0),
      userCount: Number(row?.users ?? 0),
      pendingApprovalCount: Number(row?.pending_approval ?? 0),
      pendingApproval,
      nextSessions,
    };
  }

  async nextSessionsWithPlayers(fromDateIso: string) {
    const { rows } = await this.db.query<{
      session_id: string;
      session_date: Date;
      session_time: string;
      guest_name: string | null;
      dial_code: string | null;
      phone: string | null;
    }>(
      `SELECT s.id AS session_id, s.session_date, s.session_time,
              b.guest_name, b.dial_code, b.phone
       FROM sg_sessions s
       LEFT JOIN sg_bookings b
         ON b.session_id = s.id AND b.booking_status NOT IN ('cancelled', 'no_show')
       WHERE s.session_date >= $1::date AND s.closed = false
       ORDER BY s.session_date, s.session_time, b.guest_name NULLS LAST
       LIMIT 500`,
      [fromDateIso],
    );
    const byId = new Map<
      string,
      { sessionId: string; date: string; time: string; players: { guestName: string; dialCode: string; phone: string }[] }
    >();
    for (const r of rows) {
      let slot = byId.get(r.session_id);
      if (!slot) {
        slot = {
          sessionId: r.session_id,
          date: pgDateToIso(r.session_date),
          time: r.session_time,
          players: [],
        };
        byId.set(r.session_id, slot);
      }
      if (r.guest_name && r.dial_code && r.phone) {
        slot.players.push({
          guestName: r.guest_name,
          dialCode: r.dial_code,
          phone: r.phone,
        });
      }
    }
    return [...byId.values()]
      .filter((s) => isSessionUpcoming(s.date, s.time))
      .slice(0, 12);
  }

  async searchBookings(filters: {
    phone?: string;
    dialCode?: string;
    name?: string;
    date?: string;
    id?: string;
  }) {
    const clauses: string[] = ["1=1"];
    const params: unknown[] = [];
    let i = 1;
    if (filters.id) {
      clauses.push(`b.id = $${i++}`);
      params.push(filters.id.trim());
    }
    const dialCode = filters.dialCode?.trim();
    const phone = filters.phone?.trim();
    if (dialCode && phone) {
      clauses.push(`b.dial_code = $${i++}`);
      params.push(dialCode);
      clauses.push(`b.phone ILIKE $${i++}`);
      params.push(`%${phone}%`);
    } else if (phone) {
      clauses.push(`(b.phone ILIKE $${i} OR CONCAT(b.dial_code, b.phone) ILIKE $${i})`);
      params.push(`%${phone}%`);
      i++;
    }
    if (filters.name) {
      clauses.push(`b.guest_name ILIKE $${i++}`);
      params.push(`%${filters.name.trim()}%`);
    }
    if (filters.date) {
      clauses.push(`s.session_date = $${i++}::date`);
      params.push(filters.date);
    }
    const { rows } = await this.db.query(
      `SELECT b.*, s.session_date, s.session_time, s.capacity
       FROM sg_bookings b
       JOIN sg_sessions s ON s.id = b.session_id
       WHERE ${clauses.join(" AND ")}
       ORDER BY s.session_date DESC, s.session_time DESC
       LIMIT 200`,
      params,
    );
    return rows.map((r) => this.bookingPublic(r));
  }

  async todayBookings() {
    const today = shanghaiTodayIso();
    return this.searchBookings({ date: today });
  }

  async bookingsForApprove() {
    return this.bookingsByStatuses(["pending_payment"], true);
  }

  async bookingsForPaid() {
    return this.bookingsByStatuses(["paid", "checked_in"]);
  }

  async bookingsForRefund() {
    return this.bookingsByStatuses(["cancelled"]);
  }

  private async bookingsByStatuses(statuses: string[], proofUploadedOnly = false) {
    const proofClause = proofUploadedOnly ? "AND b.payment_proof_uploaded_at IS NOT NULL" : "";
    const { rows } = await this.db.query(
      `SELECT b.*, s.session_date, s.session_time, s.capacity
       FROM sg_bookings b
       JOIN sg_sessions s ON s.id = b.session_id
       WHERE b.booking_status = ANY($1::text[]) ${proofClause}
       ORDER BY s.session_date, s.session_time, b.created_at
       LIMIT 200`,
      [statuses],
    );
    return Promise.all(rows.map((r) => this.bookingPublicWithRemaining(r)));
  }

  remainingSeats(sessionId: string, excludeBookingId?: string) {
    return this.seatsForSession(sessionId, excludeBookingId);
  }

  private async seatsForSession(sessionId: string, excludeBookingId?: string) {
    const { rows: sess } = await this.db.query<{ capacity: number; closed: boolean }>(
      `SELECT capacity, closed FROM sg_sessions WHERE id = $1`,
      [sessionId],
    );
    if (sess.length === 0) throw new NotFoundException("Session not found");
    if (sess[0].closed) return { capacity: sess[0].capacity, booked: sess[0].capacity, remaining: 0 };

    const { rows } = await this.db.query<{ total: string }>(
      `SELECT COALESCE(SUM(party_size), 0)::text AS total FROM sg_bookings
       WHERE session_id = $1 AND booking_status = ANY($3::text[])
       AND ($2::text IS NULL OR id <> $2)`,
      [sessionId, excludeBookingId ?? null, [...OCCUPIES_SEAT_STATUSES]],
    );
    const booked = Number(rows[0]?.total ?? 0);
    const capacity = sess[0].capacity;
    return { capacity, booked, remaining: Math.max(0, capacity - booked) };
  }

  async guestCreate(body: {
    sessionId: string;
    guestName: string;
    dialCode: string;
    phone: string;
    partySize: number;
    markPaid?: boolean;
  }) {
    const partySize = Number(body.partySize);
    if (!Number.isInteger(partySize) || partySize < 1) {
      throw new BadRequestException("Invalid party size");
    }
    const phone = body.phone.trim();
    if (!/^\d{6,15}$/.test(phone)) {
      throw new BadRequestException("Valid phone number is required");
    }
    const session = await this.sessionRow(body.sessionId);
    const sessionDate = pgDateToIso(session.session_date);
    if (session.closed) {
      throw new BadRequestException("This session is closed for booking");
    }
    if (!isSessionUpcoming(sessionDate, session.session_time)) {
      throw new BadRequestException("This session is no longer open for booking");
    }
    const paid = Boolean(body.markPaid);
    const { remaining } = await this.seatsForSession(body.sessionId);
    if (partySize > remaining) throw new ConflictException("Not enough seats remaining");

    const guestId = await this.upsertGuest(body.dialCode, phone, body.guestName);
    const id = `sg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    try {
      const { rows } = await this.db.query(
        `INSERT INTO sg_bookings (
          id, session_id, guest_id, guest_name, dial_code, phone, party_size,
          booking_status, payment_status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
        RETURNING *`,
        [
          id,
          body.sessionId,
          guestId,
          body.guestName.trim(),
          body.dialCode.trim(),
          phone,
          partySize,
          paid ? "paid" : "pending_payment",
          paid ? "paid" : "awaiting_payment",
        ],
      );
      return this.bookingPublic({ ...rows[0], session_date: session.session_date, session_time: session.session_time, capacity: session.capacity });
    } catch (err: unknown) {
      if (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "23505") {
        throw new ConflictException("This phone already has a booking for this session");
      }
      throw err;
    }
  }

  async adminCreate(
    actor: { id: string; label: string },
    body: {
      sessionId: string;
      guestName: string;
      dialCode: string;
      phone: string;
      partySize: number;
      bookingStatus?: SgBookingStatus;
    },
  ) {
    const result = await this.guestCreate({ ...body, markPaid: body.bookingStatus === "paid" });
    await this.audit.log({
      system: "social_games",
      actorId: actor.id,
      actorLabel: actor.label,
      action: "create_booking",
      entityType: "booking",
      entityId: String(result.id),
    });
    return result;
  }

  async confirmPayment(actor: { id: string; label: string }, id: string) {
    const { rows } = await this.db.query(`SELECT * FROM sg_bookings WHERE id = $1`, [id]);
    if (rows.length === 0) throw new NotFoundException();
    const current = rows[0];
    if (current.booking_status !== "pending_payment") {
      throw new BadRequestException("Only pending payment orders can be confirmed");
    }
    const partySize = Number(current.party_size);
    const { remaining } = await this.seatsForSession(String(current.session_id), id);
    if (partySize > remaining) {
      throw new ConflictException("位置不足");
    }
    const { rows: updated } = await this.db.query(
      `UPDATE sg_bookings SET booking_status = 'paid', payment_status = 'paid' WHERE id = $1 RETURNING *`,
      [id],
    );
    const session = await this.sessionRow(String(current.session_id));
    const out = this.bookingPublic({
      ...updated[0],
      session_date: session.session_date,
      session_time: session.session_time,
      capacity: session.capacity,
    });
    await this.audit.log({
      system: "social_games",
      actorId: actor.id,
      actorLabel: actor.label,
      action: "confirm_payment",
      entityType: "booking",
      entityId: id,
    });
    return out;
  }

  async guestUploadPaymentProof(bookingId: string, phone: string, fileBuf: Buffer) {
    const digits = phone.trim();
    if (!/^\d{6,15}$/.test(digits)) throw new BadRequestException("Valid phone number is required");
    const { rows } = await this.db.query(`SELECT * FROM sg_bookings WHERE id = $1`, [bookingId.trim()]);
    if (rows.length === 0) throw new NotFoundException("Order not found");
    const row = rows[0];
    if (row.booking_status !== "pending_payment") {
      throw new BadRequestException("This order is not awaiting payment proof");
    }
    if (String(row.phone) !== digits) {
      throw new BadRequestException("Phone number does not match this order");
    }
    const { mime, data } = await preparePaymentProofForStorage(fileBuf);
    await this.db.query(
      `UPDATE sg_bookings SET
        payment_proof_uploaded_at = NOW(),
        payment_proof_mime = $2,
        payment_proof_data = $3
       WHERE id = $1`,
      [bookingId, mime, data],
    );
    return { ok: true as const, paymentProofUploaded: true };
  }

  async cancelBooking(actor: { id: string; label: string }, id: string) {
    const { rows } = await this.db.query(`SELECT * FROM sg_bookings WHERE id = $1`, [id]);
    if (rows.length === 0) throw new NotFoundException();
    const current = rows[0];
    if (current.booking_status === "cancelled") {
      throw new BadRequestException("Booking is already cancelled");
    }
    if (current.booking_status !== "pending_payment") {
      throw new BadRequestException("Only bookings awaiting approval can be cancelled");
    }
    const { rows: updated } = await this.db.query(
      `UPDATE sg_bookings SET booking_status = 'cancelled', payment_status = 'cancelled' WHERE id = $1 RETURNING *`,
      [id],
    );
    const session = await this.sessionRow(String(current.session_id));
    const out = await this.bookingPublicWithRemaining({
      ...updated[0],
      session_date: session.session_date,
      session_time: session.session_time,
      capacity: session.capacity,
    });
    await this.audit.log({
      system: "social_games",
      actorId: actor.id,
      actorLabel: actor.label,
      action: "cancel_booking",
      entityType: "booking",
      entityId: id,
    });
    return out;
  }

  async sessionPaidPlayers(sessionId: string) {
    const { rows: sess } = await this.db.query<{ session_date: Date; session_time: string; capacity: number }>(
      `SELECT session_date, session_time, capacity FROM sg_sessions WHERE id = $1`,
      [sessionId],
    );
    if (sess.length === 0) throw new NotFoundException("Session not found");
    const { rows } = await this.db.query(
      `SELECT b.*, s.session_date, s.session_time, s.capacity
       FROM sg_bookings b
       JOIN sg_sessions s ON s.id = b.session_id
       WHERE b.session_id = $1 AND b.booking_status = ANY($2::text[])
       ORDER BY b.created_at`,
      [sessionId, ["paid", "checked_in"]],
    );
    const date = pgDateToIso(sess[0].session_date);
    const players = await Promise.all(rows.map((r) => this.bookingPublicWithRemaining(r)));
    return { sessionId, date, time: sess[0].session_time, capacity: sess[0].capacity, players };
  }

  async adminGetPaymentProof(bookingId: string) {
    const { rows } = await this.db.query<{
      payment_proof_mime: string | null;
      payment_proof_data: Buffer | null;
    }>(
      `SELECT payment_proof_mime, payment_proof_data FROM sg_bookings WHERE id = $1`,
      [bookingId],
    );
    if (rows.length === 0) throw new NotFoundException();
    const mime = rows[0].payment_proof_mime;
    const data = rows[0].payment_proof_data;
    if (!mime || !data?.length) throw new NotFoundException("No payment proof on file");
    return { mime, data };
  }

  async guestLookup(filters: { id?: string; phone?: string; dialCode?: string }) {
    const id = filters.id?.trim();
    const phone = filters.phone?.trim();
    const dialCode = filters.dialCode?.trim();
    if (!id && !phone) throw new BadRequestException("Provide order id or phone");
    const list = await this.searchBookings({ id, phone, dialCode });
    const sorted = [...list].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const out = [];
    for (const b of sorted) {
      const { remaining } = await this.seatsForSession(String(b.sessionId), b.id);
      out.push({ ...this.guestOrderPublic(b), remainingSeats: remaining, createdAt: b.createdAt });
    }
    return out;
  }

  async adminUpdate(
    actor: { id: string; label: string },
    id: string,
    patch: {
      sessionId?: string;
      guestName?: string;
      dialCode?: string;
      phone?: string;
      partySize?: number;
      bookingStatus?: SgBookingStatus;
    },
  ) {
    const { rows } = await this.db.query(`SELECT * FROM sg_bookings WHERE id = $1`, [id]);
    if (rows.length === 0) throw new NotFoundException();
    const current = rows[0];
    const sessionId = patch.sessionId ?? current.session_id;
    const partySize = patch.partySize ?? current.party_size;
    const { remaining } = await this.seatsForSession(sessionId, id);
    if (partySize > remaining) throw new ConflictException("Party size exceeds remaining seats");

    const guestName = (patch.guestName ?? current.guest_name).trim();
    const dialCode = (patch.dialCode ?? current.dial_code).trim();
    const phone = (patch.phone ?? current.phone).trim();
    const bookingStatus = patch.bookingStatus ?? current.booking_status;

    await this.upsertGuest(dialCode, phone, guestName);

    const { rows: updated } = await this.db.query(
      `UPDATE sg_bookings SET
        session_id = $2, guest_name = $3, dial_code = $4, phone = $5,
        party_size = $6, booking_status = $7
       WHERE id = $1 RETURNING *`,
      [id, sessionId, guestName, dialCode, phone, partySize, bookingStatus],
    );
    const session = await this.sessionRow(sessionId);
    const out = this.bookingPublic({
      ...updated[0],
      session_date: session.session_date,
      session_time: session.session_time,
      capacity: session.capacity,
    });
    await this.audit.log({
      system: "social_games",
      actorId: actor.id,
      actorLabel: actor.label,
      action: "update_booking",
      entityType: "booking",
      entityId: id,
      detail: patch,
    });
    return out;
  }

  async listSessions(opts?: { guestBookableOnly?: boolean }) {
    const { rows } = await this.db.query(
      `SELECT s.*,
        (SELECT COALESCE(SUM(party_size), 0) FROM sg_bookings b
         WHERE b.session_id = s.id AND b.booking_status = ANY($1::text[])) AS booked
       FROM sg_sessions s ORDER BY session_date, session_time`,
      [[...OCCUPIES_SEAT_STATUSES]],
    );
    const mapped = rows.map((r) => ({
      id: r.id,
      date: pgDateToIso(r.session_date),
      time: r.session_time,
      capacity: r.capacity,
      booked: Number(r.booked),
      closed: r.closed,
    }));
    if (!opts?.guestBookableOnly) return mapped;
    return mapped.filter((s) => !s.closed && isSessionUpcoming(s.date, s.time));
  }

  async createSession(
    actor: { id: string; label: string },
    body: { id: string; date: string; time: string; capacity?: number },
  ) {
    const cap = body.capacity ?? 8;
    try {
      await this.db.query(
        `INSERT INTO sg_sessions (id, session_date, session_time, capacity)
         VALUES ($1, $2::date, $3, $4)`,
        [body.id.trim(), body.date, body.time, cap],
      );
    } catch (err: unknown) {
      if (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "23505") {
        throw new ConflictException("Session already exists");
      }
      throw err;
    }
    await this.audit.log({
      system: "social_games",
      actorId: actor.id,
      actorLabel: actor.label,
      action: "create_session",
      entityType: "session",
      entityId: body.id,
    });
    return { ok: true };
  }

  async patchSession(
    actor: { id: string; label: string },
    id: string,
    patch: { closed?: boolean; capacity?: number },
  ) {
    const { rows } = await this.db.query(`SELECT * FROM sg_sessions WHERE id = $1`, [id]);
    if (rows.length === 0) throw new NotFoundException();
    const capacity = patch.capacity ?? rows[0].capacity;
    const closed = patch.closed ?? rows[0].closed;
    if (capacity < 1) throw new BadRequestException("Capacity must be at least 1");
    await this.db.query(`UPDATE sg_sessions SET capacity = $2, closed = $3 WHERE id = $1`, [id, capacity, closed]);
    await this.audit.log({
      system: "social_games",
      actorId: actor.id,
      actorLabel: actor.label,
      action: "update_session",
      entityType: "session",
      entityId: id,
      detail: patch,
    });
    return { ok: true };
  }

  async searchGuests(q: string) {
    const like = `%${q.trim()}%`;
    const { rows } = await this.db.query(
      `SELECT * FROM sg_guests
       WHERE display_name ILIKE $1 OR phone ILIKE $1 OR CONCAT(dial_code, phone) ILIKE $1
       ORDER BY created_at DESC LIMIT 100`,
      [like],
    );
    return rows.map((g) => ({
      id: g.id,
      dialCode: g.dial_code,
      phone: g.phone,
      displayName: g.display_name,
      createdAt: g.created_at.toISOString(),
    }));
  }

  async getPublishedContent() {
    const { rows } = await this.db.query<{ published_payload: unknown }>(`SELECT published_payload FROM sg_content WHERE id = 1`);
    const payload = rows[0]?.published_payload ?? {};
    return typeof payload === "object" && payload !== null && !Array.isArray(payload)
      ? sgSanitizeContentPayload(payload as Record<string, unknown>)
      : payload;
  }

  async getDraftContent() {
    const { rows } = await this.db.query<{ draft_payload: unknown }>(`SELECT draft_payload FROM sg_content WHERE id = 1`);
    const payload = rows[0]?.draft_payload ?? {};
    return typeof payload === "object" && payload !== null && !Array.isArray(payload)
      ? sgSanitizeContentPayload(payload as Record<string, unknown>)
      : payload;
  }

  async saveDraft(actor: { id: string; label: string }, payload: unknown) {
    await this.db.query(`UPDATE sg_content SET draft_payload = $1::jsonb WHERE id = 1`, [JSON.stringify(payload)]);
    await this.audit.log({
      system: "social_games",
      actorId: actor.id,
      actorLabel: actor.label,
      action: "save_draft",
      entityType: "content",
    });
    return payload;
  }

  async publish(actor: { id: string; label: string }) {
    await this.db.query(
      `UPDATE sg_content SET published_payload = draft_payload WHERE id = 1`,
    );
    await this.audit.log({
      system: "social_games",
      actorId: actor.id,
      actorLabel: actor.label,
      action: "publish",
      entityType: "content",
    });
    return this.getPublishedContent();
  }

  async resetAdminPassword(actor: { id: string; label: string }, adminId: string, password: string) {
    if (password.length < 8) throw new BadRequestException("Password must be at least 8 characters");
    const hash = await bcrypt.hash(password, 10);
    const { rowCount } = await this.db.query(`UPDATE sg_admins SET password_hash = $2 WHERE id = $1`, [adminId, hash]);
    if (rowCount === 0) throw new NotFoundException();
    await this.audit.log({
      system: "social_games",
      actorId: actor.id,
      actorLabel: actor.label,
      action: "reset_password",
      entityType: "admin",
      entityId: adminId,
    });
    return { ok: true };
  }

  async listAdmins() {
    const { rows } = await this.db.query(
      `SELECT id, username, display_name, created_at FROM sg_admins ORDER BY created_at`,
    );
    return rows.map((r) => ({
      id: r.id,
      username: r.username,
      displayName: r.display_name,
      createdAt: r.created_at.toISOString(),
    }));
  }

  private async upsertGuest(dialCode: string, phone: string, name: string) {
    const { rows } = await this.db.query<{ id: string }>(
      `INSERT INTO sg_guests (dial_code, phone, display_name)
       VALUES ($1,$2,$3)
       ON CONFLICT (dial_code, phone) DO UPDATE SET display_name = EXCLUDED.display_name
       RETURNING id`,
      [dialCode, phone, name],
    );
    return rows[0].id;
  }

  private async sessionRow(id: string) {
    const { rows } = await this.db.query<{
      session_date: Date;
      session_time: string;
      capacity: number;
      closed: boolean;
    }>(`SELECT session_date, session_time, capacity, closed FROM sg_sessions WHERE id = $1`, [id]);
    if (rows.length === 0) throw new NotFoundException("Session not found");
    return rows[0];
  }

  private async bookingPublicWithRemaining(row: Record<string, unknown>) {
    const base = this.bookingPublic(row);
    const sessionKey = String(row.session_id ?? base.sessionId);
    const { remaining, capacity } = await this.seatsForSession(sessionKey);
    return { ...base, remainingSeats: remaining, capacity };
  }

  private guestOrderPublic(row: ReturnType<typeof this.bookingPublic>) {
    const pending = row.bookingStatus === "pending_payment";
  const labelZh = pending
      ? row.paymentProofUploaded
        ? "預約正在處理中"
        : "待付款"
      : row.bookingStatus === "paid"
          ? "已付款"
          : row.bookingStatus === "cancelled"
            ? "已取消"
            : row.bookingStatus === "checked_in"
              ? "已出席"
              : row.bookingStatus === "no_show"
                ? "缺席"
                : String(row.bookingStatus);
    return {
      id: row.id,
      date: row.date,
      time: row.time,
      partySize: row.partySize,
      bookingStatus: row.bookingStatus,
      paymentProofUploaded: row.paymentProofUploaded,
      bookingStatusLabelZh: labelZh,
      bookingStatusLabelEn: pending
        ? row.paymentProofUploaded
          ? "Booking is being processed"
          : "Pending payment"
        : row.bookingStatus === "paid"
          ? "Paid"
          : row.bookingStatus === "cancelled"
            ? "Cancelled"
            : row.bookingStatus === "checked_in"
              ? "Checked in"
              : row.bookingStatus === "no_show"
                ? "No show"
                : String(row.bookingStatus),
    };
  }

  private bookingPublic(row: Record<string, unknown>): {
    id: string;
    sessionId: unknown;
    date: string;
    time: unknown;
    guestName: unknown;
    dialCode: unknown;
    phone: unknown;
    partySize: unknown;
    bookingStatus: unknown;
    paymentStatus: unknown;
    paymentProofUploaded: boolean;
    capacity: unknown;
    createdAt: string;
  } {
    const uploadedAt = row.payment_proof_uploaded_at;
    return {
      id: String(row.id),
      sessionId: row.session_id,
      date: pgDateToIso(row.session_date as Date),
      time: row.session_time,
      guestName: row.guest_name,
      dialCode: row.dial_code,
      phone: row.phone,
      partySize: row.party_size,
      bookingStatus: row.booking_status,
      paymentStatus: row.payment_status,
      paymentProofUploaded: uploadedAt != null,
      capacity: row.capacity,
      createdAt: (row.created_at as Date).toISOString(),
    };
  }
}