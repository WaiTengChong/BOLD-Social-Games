import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { Audience, AudienceGuard, JwtAuthGuard, Public, Roles } from "../auth/auth.guards";
import { RolesGuard } from "../auth/roles.guard";
import type { JwtPayload } from "../auth/jwt.strategy";
import { AuditService } from "../audit/audit.service";
import { SocialGamesService } from "./social-games.service";

@Controller("social-games")
export class SocialGamesPublicController {
  constructor(private readonly sg: SocialGamesService) {}

  @Public()
  @Get("content")
  publishedContent() {
    return this.sg.getPublishedContent();
  }

  @Public()
  @Get("sessions")
  sessions() {
    return this.sg.listSessions();
  }

  /** Guest flow: persist after demo payment when API is configured */
  @Public()
  @Post("bookings")
  guestBooking(
    @Body()
    body: {
      sessionId: string;
      guestName: string;
      dialCode: string;
      phone: string;
      partySize: number;
    },
  ) {
    return this.sg.guestCreate({ ...body, markPaid: false });
  }

  @Public()
  @Get("orders/lookup")
  lookupOrder(@Query("id") id?: string, @Query("phone") phone?: string, @Query("dialCode") dialCode?: string) {
    return this.sg.guestLookup({ id, phone, dialCode });
  }
}

@Controller("social-games/admin")
@UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
@Audience("sg_admin")
@Roles("admin")
export class SocialGamesAdminController {
  constructor(
    private readonly sg: SocialGamesService,
    private readonly audit: AuditService,
  ) {}

  private actor(req: Request & { user: JwtPayload }) {
    return { id: req.user.sub, label: req.user.phone || req.user.sub };
  }

  @Get("dashboard")
  dashboard() {
    return this.sg.dashboard();
  }

  @Get("bookings/search")
  search(
    @Query("phone") phone?: string,
    @Query("name") name?: string,
    @Query("date") date?: string,
    @Query("id") id?: string,
  ) {
    return this.sg.searchBookings({ phone, name, date, id });
  }

  @Get("bookings/today")
  today() {
    return this.sg.todayBookings();
  }

  @Get("bookings/approve")
  approveQueue() {
    return this.sg.bookingsForApprove();
  }

  @Get("bookings/paid")
  paidBookings() {
    return this.sg.bookingsForPaid();
  }

  @Post("bookings")
  create(@Req() req: Request & { user: JwtPayload }, @Body() body: Parameters<SocialGamesService["adminCreate"]>[1]) {
    return this.sg.adminCreate(this.actor(req), body);
  }

  @Post("bookings/:id/confirm-payment")
  confirmPayment(@Req() req: Request & { user: JwtPayload }, @Param("id") id: string) {
    return this.sg.confirmPayment(this.actor(req), id);
  }

  @Patch("bookings/:id")
  update(
    @Req() req: Request & { user: JwtPayload },
    @Param("id") id: string,
    @Body() body: Parameters<SocialGamesService["adminUpdate"]>[2],
  ) {
    return this.sg.adminUpdate(this.actor(req), id, body);
  }

  @Get("sessions")
  sessions() {
    return this.sg.listSessions();
  }

  @Post("sessions")
  createSession(@Req() req: Request & { user: JwtPayload }, @Body() body: { id: string; date: string; time: string; capacity?: number }) {
    return this.sg.createSession(this.actor(req), body);
  }

  @Patch("sessions/:id")
  patchSession(
    @Req() req: Request & { user: JwtPayload },
    @Param("id") id: string,
    @Body() body: { closed?: boolean; capacity?: number },
  ) {
    return this.sg.patchSession(this.actor(req), id, body);
  }

  @Get("guests")
  guests(@Query("q") q: string) {
    return this.sg.searchGuests(q ?? "");
  }

  @Get("content/draft")
  draft() {
    return this.sg.getDraftContent();
  }

  @Put("content/draft")
  saveDraft(@Req() req: Request & { user: JwtPayload }, @Body() body: unknown) {
    return this.sg.saveDraft(this.actor(req), body);
  }

  @Post("content/publish")
  publish(@Req() req: Request & { user: JwtPayload }) {
    return this.sg.publish(this.actor(req));
  }

  @Get("content/published")
  published() {
    return this.sg.getPublishedContent();
  }

  @Get("admins")
  admins() {
    return this.sg.listAdmins();
  }

  @Patch("admins/:id/password")
  resetPassword(
    @Req() req: Request & { user: JwtPayload },
    @Param("id") id: string,
    @Body() body: { password: string },
  ) {
    return this.sg.resetAdminPassword(this.actor(req), id, body.password);
  }

  @Get("audit")
  auditLog() {
    return this.audit.list("social_games");
  }
}