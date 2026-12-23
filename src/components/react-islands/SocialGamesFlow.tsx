import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Locale, MessageKey } from "@/lib/i18n";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Minus,
  Plus,
  Upload,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { SOCIAL_GAMES_DEFAULT_DIAL_CODE, SOCIAL_GAMES_PHONE_DIAL_CODES } from "@/lib/phone-codes";
import {
  SG_PAYMENT_PROOF_PLACEHOLDER,
  SOCIAL_GAMES_GALLERY,
  SOCIAL_GAMES_LANDING_VIDEO_GITHUB,
  SOCIAL_GAMES_LANDING_VIDEO_OPTIONS,
  socialGamesLandingVideoForGuests,
  VIDEOS,
  type GalleryImage,
} from "@/lib/photos";
import {
  fetchSgPublishedContent,
  fetchSgSessions,
  sgApiEnabled,
  type SgPublishedContent,
} from "@/lib/sg-api-client";
import { socialGamesAmountMop, SOCIAL_GAMES_RATE_MOP } from "@/lib/social-games-pricing";
import { copyTextToClipboard } from "@/lib/copy-to-clipboard";
import { findSgBank, SG_BANK_OPTIONS, type SgBankId } from "@/lib/social-games-bank-transfer";
import {
  SG_MY_BOOKING_DEMO_PHONE_MULTI,
  SG_MY_BOOKING_DEMO_PHONE_SUCCESS,
  SG_MY_BOOKING_DEMO_PHONE_WAITING,
  sgMyBookingDemoLookup,
  sgMyBookingOrdersForDisplay,
  sgMyBookingRecordFromGuestOrder,
  type SgMyBookingRecord,
} from "@/lib/social-games-my-booking-demo";
import {
  sgCreatePendingBooking,
  sgLookupOrders,
  sgUploadPaymentProof,
  type SgGuestOrder,
} from "@/lib/sg-api-client";
import { sgValidatePaymentProofFile } from "@/lib/sg-payment-proof";
import { SG_BODY, SG_CTA, SG_CTA_OUTLINE, SG_LABEL } from "@/lib/social-games-ui-classes";
import { sgSanitizePublishedContent } from "@/lib/sg-content-display";
import { sgSessionIsUpcoming } from "@/lib/sg-session-time";
import { withBase } from "@/lib/utils";
import {
  findDemoSlot,
  SOCIAL_GAMES_DEMO_BOOKED_SEATS,
  SOCIAL_GAMES_DEMO_SLOTS,
  SOCIAL_GAMES_SESSION_CAPACITY,
  socialGamesRemainingSeats,
  type SocialGamesDemoSlot,
} from "@/lib/social-games-demo-slots";
import type { Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/use-locale";

type View = "landing" | "form" | "myBooking" | "payment" | "success";

type ApiSessionRow = {
  id: string;
  date: string;
  time: string;
  capacity: number;
  booked: number;
  closed: boolean;
};
type FormStep = 1 | 2;

const PLACEHOLDER_VENUE_KEY = "socialGames.placeholder.venue" as const;
const PLACEHOLDER_LOCATION_KEY = "socialGames.placeholder.location" as const;

const REMAINING_OPEN = socialGamesRemainingSeats();

/** Form: full width + padding on mobile; ~70% centered on md+. */
const SG_FORM_SHELL =
  "mx-auto flex w-full min-w-0 flex-col px-margin-mobile pb-stack-xl pt-stack-md md:min-h-dvh md:w-[70%] md:max-w-[70vw] md:justify-center md:px-margin-desktop md:py-stack-lg";

/** Payment/success: same horizontal width as form so the flow does not jump. */
const SG_FLOW_SHELL_NARROW =
  "mx-auto w-full min-w-0 px-margin-mobile pb-stack-xl pt-stack-md md:w-[70%] md:max-w-[70vw] md:px-margin-desktop md:pt-stack-lg";


function stripPhone(value: string): string {
  return value.replace(/\s/g, "");
}

function step2Complete(headcount: number, phone: string, remaining: number): boolean {
  const digits = stripPhone(phone);
  return headcount >= 1 && headcount <= remaining && /^\d{6,15}$/.test(digits);
}

const SG_SEAT_SELECTED =
  "border-[#8B1538]/50 bg-[#8B1538] text-white";

function formatSlotDate(slot: SocialGamesDemoSlot, locale: "en" | "zh"): string {
  const tag = locale === "zh" ? "zh-Hant" : "en";
  return new Intl.DateTimeFormat(tag, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(
    new Date(`${slot.dateIso}T12:00:00+08:00`),
  );
}

function formatSlotTime(time24: string, locale: "en" | "zh"): string {
  const [h, m] = time24.split(":").map((x) => Number.parseInt(x, 10));
  const d = new Date();
  d.setHours(h, m, 0, 0);
  const tag = locale === "zh" ? "zh-Hant" : "en";
  return new Intl.DateTimeFormat(tag, { hour: "numeric", minute: "2-digit" }).format(d);
}

/** Locked display format per Cut 2026-12-08 — spaces inside parentheses. */
function formatSlotOccupancy(booked: number, capacity: number): string {
  return `( ${booked}/${capacity} )`;
}

function applyVideoMuted(el: HTMLVideoElement, muted: boolean): void {
  el.muted = muted;
  el.defaultMuted = muted;
  if (muted) el.setAttribute("muted", "");
  else el.removeAttribute("muted");
}

function bindVideoFramePainted(el: HTMLVideoElement, onPainted: () => void): () => void {
  let disposed = false;
  let painted = false;

  const finish = () => {
    if (disposed || painted) return;
    painted = true;
    onPainted();
  };

  const check = () => {
    if (disposed || painted) return;
    if (el.videoWidth <= 0 || el.videoHeight <= 0) return;
    if (el.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    if (typeof el.requestVideoFrameCallback === "function") {
      el.requestVideoFrameCallback(() => finish());
    } else if (el.currentTime > 0 || el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      finish();
    }
  };

  const events = ["loadeddata", "canplay", "playing", "timeupdate", "resize", "seeked"] as const;
  for (const name of events) el.addEventListener(name, check);
  check();

  return () => {
    disposed = true;
    for (const name of events) el.removeEventListener(name, check);
  };
}

function bindLandingVideoAutoplay(el: HTMLVideoElement, muted: boolean): () => void {
  applyVideoMuted(el, muted);
  el.setAttribute("playsinline", "");
  el.setAttribute("webkit-playsinline", "true");

  let disposed = false;
  const tryPlay = () => {
    if (disposed) return;
    if (!el.paused && el.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && el.currentTime > 0) return;
    void el.play().catch(() => undefined);
  };

  const events = ["loadedmetadata", "loadeddata", "canplay", "canplaythrough", "playing"] as const;
  for (const name of events) el.addEventListener(name, tryPlay);

  tryPlay();
  const retryTimers = [0, 50, 150, 400, 900, 1800].map((ms) =>
    window.setTimeout(tryPlay, ms),
  );
  const onVisibility = () => {
    if (document.visibilityState === "visible") tryPlay();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    disposed = true;
    for (const name of events) el.removeEventListener(name, tryPlay);
    for (const id of retryTimers) window.clearTimeout(id);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

function landingVideoFallbackSrc(src: string): string | undefined {
  if (src === SOCIAL_GAMES_LANDING_VIDEO_GITHUB) return VIDEOS.socialGamesLanding;
  return undefined;
}

function LandingBackgroundVideo({
  muted,
  src,
}: {
  muted: boolean;
  src: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mutedRef = useRef(muted);
  const [framePainted, setFramePainted] = useState(false);
  const [activeSrc, setActiveSrc] = useState(src);
  mutedRef.current = muted;

  useEffect(() => {
    setActiveSrc(src);
  }, [src]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    setFramePainted(false);
    el.load();
    const cleanupPainted = bindVideoFramePainted(el, () => setFramePainted(true));
    const cleanupAutoplay = bindLandingVideoAutoplay(el, mutedRef.current);
    return () => {
      cleanupPainted();
      cleanupAutoplay();
    };
  }, [activeSrc]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    applyVideoMuted(el, muted);
    if (!muted) void el.play().catch(() => undefined);
  }, [muted]);

  const revealVideo = framePainted;
  const fallbackSrc = landingVideoFallbackSrc(activeSrc);

  return (
    <div className="pointer-events-none absolute inset-0 h-full w-full select-none" aria-hidden>
      <img
        src={VIDEOS.socialGamesLandingPoster}
        alt=""
        decoding="async"
        fetchPriority="high"
        className={`sg-landing-video absolute inset-0 h-full w-full transition-opacity duration-200 ${revealVideo ? "opacity-0" : "opacity-100"}`}
      />
      <video
        ref={videoRef}
        src={activeSrc}
        poster={VIDEOS.socialGamesLandingPoster}
        autoPlay
        loop
        muted={muted}
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        controlsList="nodownload nofullscreen noremoteplayback"
        tabIndex={-1}
        className={`sg-landing-video absolute inset-0 h-full w-full transition-opacity duration-200 ${revealVideo ? "opacity-100" : "opacity-0"}`}
        onError={() => {
          if (fallbackSrc && activeSrc !== fallbackSrc) setActiveSrc(fallbackSrc);
        }}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  );
}

function SocialGamesLangToggle({
  locale,
  setLocale,
  t,
}: {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}) {
  const next: Locale = locale === "en" ? "zh" : "en";
  const chip = locale === "en" ? "中" : "EN";

  return (
    <button
      type="button"
      onClick={() => setLocale(next)}
      className="sg-lang-toggle fixed right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex size-11 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary-container/95 text-primary shadow-sm backdrop-blur-sm transition-colors hover:bg-primary-container md:right-4 md:top-4"
      aria-label={`${t("lang.label")}: ${locale === "en" ? t("lang.zh") : t("lang.en")}`}
      lang={next}
    >
      <span className="sg-font-body text-[13px] font-semibold leading-none tracking-wide" aria-hidden>
        {chip}
      </span>
    </button>
  );
}

function GuestFlowWithLang({
  locale,
  setLocale,
  t,
  children,
}: {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  children: ReactNode;
}) {
  return (
    <div className="sg-guest-with-lang relative">
      <SocialGamesLangToggle locale={locale} setLocale={setLocale} t={t} />
      {children}
    </div>
  );
}

function LandingView({ onBook }: { onBook: () => void }) {
  const [soundMuted, setSoundMuted] = useState(true);
  const [landingVideoSrc, setLandingVideoSrc] = useState<string>(() => socialGamesLandingVideoForGuests().src);

  return (
    <section
      className="relative flex min-h-dvh w-full flex-col items-center justify-end overflow-hidden px-5 pb-[11vh] text-center md:px-margin-mobile md:pb-[9vh]"
      aria-label="Social games"
    >
      <LandingBackgroundVideo muted={soundMuted} src={landingVideoSrc} />
      <label className="absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 hidden max-w-[min(22rem,calc(100vw-6rem))] flex-col gap-1 md:left-4 md:top-4 md:flex">
        <span className="sg-font-body text-left text-[10px] font-light uppercase tracking-wide text-white/80">
          Landing video (desktop review)
        </span>
        <select
          value={landingVideoSrc}
          onChange={(e) => setLandingVideoSrc(e.target.value)}
          className="sg-font-body w-full cursor-pointer rounded-md border border-white/35 bg-black/55 px-2 py-1.5 text-left text-xs font-light text-white shadow-sm backdrop-blur-sm transition-colors hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          aria-label="Compare Social Games landing background videos"
        >
          {SOCIAL_GAMES_LANDING_VIDEO_OPTIONS.map((opt) => (
            <option key={opt.src} value={opt.src} className="bg-[#0d2b20] text-white">
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={() => setSoundMuted((m) => !m)}
        className="sg-landing-sound-toggle absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex shrink-0 items-center justify-center border border-white/35 bg-black/55 text-white shadow-sm backdrop-blur-sm transition-colors hover:bg-black/70 md:right-4 md:top-4"
        aria-label={soundMuted ? "Play background music" : "Mute background music"}
        aria-pressed={!soundMuted}
      >
        {soundMuted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
      </button>
      <div className="relative z-10 flex w-full max-w-full flex-col items-center">
        <h1 className="sg-font-heading mb-5 w-full max-w-full text-[64px] leading-none tracking-tight text-white md:mb-7 md:text-[96px]">
          COMING SOON
        </h1>
        <button
          type="button"
          onClick={onBook}
          className="sg-landing-cta sg-cta sg-font-heading inline-flex max-w-full shrink-0 items-center justify-center px-8 py-3.5 text-center text-[26px] leading-none text-on-primary whitespace-nowrap md:px-14 md:py-4 md:text-[32px]"
        >
          <span>Book Social Games</span>
          <span className="ml-2 inline-block font-bold text-[30px] leading-none md:text-[36px]">→</span>
        </button>
      </div>
    </section>
  );
}

function SocialGamesGallery({
  t,
  images,
}: {
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  images: GalleryImage[];
}) {
  const [index, setIndex] = useState(0);
  const count = images.length;
  const current = count > 0 ? images[Math.min(index, count - 1)]! : null;

  useEffect(() => {
    setIndex((i) => (count ? i % count : 0));
  }, [count, images]);

  if (!current) return null;

  const go = (delta: number) => {
    setIndex((i) => (i + delta + count) % count);
  };

  return (
    <div className="min-w-0">
      <div className="relative overflow-hidden rounded-2xl border border-outline-variant/40">
        <img
          src={current.src}
          alt={current.alt}
          className="aspect-[16/10] w-full object-cover"
          style={current.objectPosition ? { objectPosition: current.objectPosition } : undefined}
          loading="eager"
        />
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-2 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-outline-variant/50 bg-surface/90 text-on-surface shadow-sm backdrop-blur-sm transition-colors hover:bg-surface md:left-3 md:size-11"
              aria-label={t("socialGames.gallery.prev")}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-2 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-outline-variant/50 bg-surface/90 text-on-surface shadow-sm backdrop-blur-sm transition-colors hover:bg-surface md:right-3 md:size-11"
              aria-label={t("socialGames.gallery.next")}
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </>
        ) : null}
      </div>
      {count > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((img, i) => (
            <button
              key={`${img.src}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              className={`shrink-0 overflow-hidden rounded-xl border-2 transition-colors ${i === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}
              aria-label={img.alt}
              aria-current={i === index ? "true" : undefined}
            >
              <img
                src={img.src}
                alt=""
                className="size-14 object-cover md:size-16"
                style={img.objectPosition ? { objectPosition: img.objectPosition } : undefined}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function VenueBlock({
  t,
  venueName,
  locationText,
}: {
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  venueName: string;
  locationText: string;
}) {
  return (
    <div className={`mt-4 space-y-2 ${SG_BODY} text-on-surface`}>
      <p className="flex items-start gap-2">
        <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <span>
          <span className={`block ${SG_LABEL}`}>{t("socialGames.placeholder.venueLabel")}</span>
          {venueName}
        </span>
      </p>
      <p>
        <span className={`block ${SG_LABEL}`}>{t("socialGames.placeholder.locationLabel")}</span>
        {locationText}
      </p>
    </div>
  );
}

function SeatMap({
  bookedCount,
  selectedOpenCount,
  maxSelectable,
  capacity,
  t,
}: {
  bookedCount: number;
  selectedOpenCount: number;
  maxSelectable: number;
  capacity: number;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}) {
  const seats = useMemo(() => {
    const list: ("booked" | "open" | "selected")[] = [];
    let openIndex = 0;
    for (let i = 0; i < capacity; i++) {
      if (i < bookedCount) {
        list.push("booked");
      } else if (openIndex < selectedOpenCount) {
        list.push("selected");
        openIndex++;
      } else {
        list.push("open");
        openIndex++;
      }
    }
    return list;
  }, [bookedCount, selectedOpenCount, capacity]);

  return (
    <div className="min-w-0">
      <p className={`mb-3 ${SG_LABEL}`}>{t("socialGames.seats.title")}</p>
      <div className="grid grid-cols-4 gap-2 sm:gap-3" role="list" aria-label={t("socialGames.seats.title")}>
        {seats.map((state, i) => (
          <div
            key={i}
            role="listitem"
            className={`flex aspect-square min-w-0 items-center justify-center rounded-lg border text-label-sm font-medium ${
              state === "booked"
                ? "border-outline-variant/40 bg-outline-variant/25 text-on-surface-variant"
                : state === "selected"
                  ? SG_SEAT_SELECTED
                  : "border-primary/35 bg-primary-container/40 text-primary"
            }`}
            aria-label={
              state === "booked"
                ? t("socialGames.seats.booked")
                : state === "selected"
                  ? t("socialGames.seats.open")
                  : t("socialGames.seats.open")
            }
          >
            <span className="sr-only">
              {state === "booked" ? t("socialGames.seats.booked") : t("socialGames.seats.open")}
            </span>
            {i + 1}
          </div>
        ))}
      </div>
      <p className={`mt-3 ${SG_BODY} text-on-surface-variant`}>
        {t("socialGames.form.headcountMax", { max: maxSelectable })}
      </p>
    </div>
  );
}

function SgAccountCopyButton({ value, locale }: { value: string; locale: Locale }) {
  const [copied, setCopied] = useState(false);
  const resetCopiedRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetCopiedRef.current !== null) window.clearTimeout(resetCopiedRef.current);
    };
  }, []);

  const buttonLabel = copied
    ? locale === "zh"
      ? "已複製"
      : "Copied"
    : locale === "zh"
      ? "複製"
      : "Copy";

  return (
    <button
      type="button"
      className="shrink-0 border border-outline-variant/60 bg-surface px-3 py-2 text-body-sm font-normal normal-case tracking-normal text-primary hover:bg-surface-container-low"
      onClick={() => {
        void copyTextToClipboard(value).then((ok) => {
          if (!ok) {
            setCopied(false);
            return;
          }
          setCopied(true);
          if (resetCopiedRef.current !== null) window.clearTimeout(resetCopiedRef.current);
          resetCopiedRef.current = window.setTimeout(() => setCopied(false), 2000);
        });
      }}
    >
      {buttonLabel}
    </button>
  );
}

export default function SocialGamesFlow() {
  const { t, locale, setLocale } = useLocale();
  const [view, setView] = useState<View>("landing");
  const [formStep, setFormStep] = useState<FormStep>(1);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [headcount, setHeadcount] = useState(1);
  const [dialCode, setDialCode] = useState(SOCIAL_GAMES_DEFAULT_DIAL_CODE);
  const [phone, setPhone] = useState("");
  const [apiSessions, setApiSessions] = useState<ApiSessionRow[] | null>(null);
  const [selectedBankId, setSelectedBankId] = useState<SgBankId | null>(null);
  const [bankDetailsOpen, setBankDetailsOpen] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [transferCompletedChecked, setTransferCompletedChecked] = useState(false);
  const [proofImageReady, setProofImageReady] = useState(false);
  const [guestProofPreviewUrl, setGuestProofPreviewUrl] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupResults, setLookupResults] = useState<SgGuestOrder[] | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [bookingStarted, setBookingStarted] = useState(false);
  const [myBookingDialCode, setMyBookingDialCode] = useState(SOCIAL_GAMES_DEFAULT_DIAL_CODE);
  const [myBookingPhone, setMyBookingPhone] = useState("");
  const [myBookingOrders, setMyBookingOrders] = useState<SgMyBookingRecord[] | null>(null);
  const [myBookingNotFound, setMyBookingNotFound] = useState(false);
  const [myBookingBusy, setMyBookingBusy] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [publishedContent, setPublishedContent] = useState<SgPublishedContent | null>(null);

  const apiLive = sgApiEnabled();

  useEffect(() => {
    if (!apiLive) return;
    void fetchSgSessions().then((rows) => setApiSessions(rows ?? []));
    void fetchSgPublishedContent().then((content) => setPublishedContent(content ?? {}));
  }, [apiLive]);

  const sessionRows = useMemo(() => {
    if (apiLive && apiSessions !== null) {
      return apiSessions
        .filter((s) => !s.closed && sgSessionIsUpcoming(s.date, s.time))
        .map((s) => ({
          id: s.id,
          dateIso: s.date,
          time24: s.time,
          booked: s.booked,
          capacity: s.capacity,
        }));
    }
    return SOCIAL_GAMES_DEMO_SLOTS.map((s) => ({
      ...s,
      booked: SOCIAL_GAMES_DEMO_BOOKED_SEATS,
      capacity: SOCIAL_GAMES_SESSION_CAPACITY,
    }));
  }, [apiLive, apiSessions]);

  const galleryImages = useMemo((): GalleryImage[] => {
    const fromApi = publishedContent?.gallery;
    if (apiLive && fromApi?.length) {
      return fromApi.map((img) => ({
        src: img.src.startsWith("http") ? img.src : withBase(img.src.startsWith("/") ? img.src : `/${img.src}`),
        alt: img.alt ?? "",
        objectPosition: img.objectPosition,
      }));
    }
    return SOCIAL_GAMES_GALLERY;
  }, [apiLive, publishedContent]);

  const publishedForDisplay = sgSanitizePublishedContent(publishedContent);
  const venueName =
    apiLive && publishedForDisplay?.venueName ? publishedForDisplay.venueName : t(PLACEHOLDER_VENUE_KEY);
  const locationText =
    apiLive && publishedForDisplay?.locationText
      ? publishedForDisplay.locationText
      : t(PLACEHOLDER_LOCATION_KEY);

  const selectedSession = sessionRows.find((s) => s.id === selectedSlotId);
  const selectedSlot = selectedSession
    ? ({ id: selectedSession.id, dateIso: selectedSession.dateIso, time24: selectedSession.time24 } satisfies SocialGamesDemoSlot)
    : findDemoSlot(selectedSlotId);
  const date = selectedSlot?.dateIso ?? "";
  const time = selectedSlot?.time24 ?? "";

  const remainingForSlot = selectedSession
    ? Math.max(0, selectedSession.capacity - selectedSession.booked)
    : REMAINING_OPEN;

  const safeHeadcount = headcount >= 1 ? headcount : 0;
  const amountMop = socialGamesAmountMop(safeHeadcount);
  const headcountAtMin = headcount <= 1;
  const headcountAtMax = headcount >= remainingForSlot;

  const canConfirmStep2 = useMemo(
    () => step2Complete(headcount, phone, remainingForSlot),
    [headcount, phone, remainingForSlot],
  );

  useEffect(() => {
    if (headcount > remainingForSlot && remainingForSlot >= 1) {
      setHeadcount(remainingForSlot);
    }
  }, [remainingForSlot, headcount]);

  const amountLabel =
    locale === "zh" ? t("socialGames.payment.amountZh", { amount: amountMop }) : t("socialGames.payment.amountEn", { amount: amountMop });

  const inputClass = `w-full min-w-0 border border-outline-variant/60 bg-surface px-4 py-3 ${SG_BODY} outline-none focus:border-primary`;

  const resetBooking = () => {
    setHeadcount(1);
    setDialCode(SOCIAL_GAMES_DEFAULT_DIAL_CODE);
    setPhone("");
    setSelectedSlotId(null);
    setFormStep(1);
    setBookingStarted(false);
    setSelectedBankId(null);
    setBankDetailsOpen(false);
    setTransferCompletedChecked(false);
    setProofImageReady(false);
    if (guestProofPreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(guestProofPreviewUrl);
    setGuestProofPreviewUrl(null);
    setOrderId(null);
    setPaymentError(null);
    setMyBookingDialCode(SOCIAL_GAMES_DEFAULT_DIAL_CODE);
    setMyBookingPhone("");
    setMyBookingOrders(null);
    setMyBookingNotFound(false);
    setMyBookingBusy(false);
  };

  async function runMyBookingSearch() {
    const digits = stripPhone(myBookingPhone);
    if (!digits) return;
    setMyBookingBusy(true);
    setMyBookingNotFound(false);
    setMyBookingOrders(null);
    if (sgApiEnabled()) {
      const rows = await sgLookupOrders({ phone: digits, dialCode: myBookingDialCode });
      if (!rows?.length) setMyBookingNotFound(true);
      else setMyBookingOrders(sgMyBookingOrdersForDisplay(rows.map(sgMyBookingRecordFromGuestOrder)));
    } else {
      const result = sgMyBookingDemoLookup(digits);
      if (result.kind === "not_found") setMyBookingNotFound(true);
      else setMyBookingOrders(sgMyBookingOrdersForDisplay(result.orders));
    }
    setMyBookingBusy(false);
  }

  const selectedBank = findSgBank(selectedBankId);

  async function ensurePendingOrder(): Promise<boolean> {
    setPaymentError(null);
    if (orderId) return true;
    if (!selectedSlot || !phone.trim()) return false;
    if (!sgApiEnabled()) {
      setOrderId(`SG-DEMO-${Date.now()}`);
      return true;
    }
    setCreatingOrder(true);
    const result = await sgCreatePendingBooking({
      sessionId: selectedSlot.id,
      guestName: `Guest ${stripPhone(phone)}`,
      dialCode,
      phone: stripPhone(phone),
      partySize: safeHeadcount,
    });
    setCreatingOrder(false);
    if (!result.ok) {
      setPaymentError(t("socialGames.payment.submitError", { error: result.error }));
      return false;
    }
    setOrderId(result.booking.id);
    return true;
  }

  async function openBankTransferDialog() {
    const ok = await ensurePendingOrder();
    if (ok) {
      setTransferCompletedChecked(false);
      setBankDetailsOpen(true);
    }
  }

  function onGuestProofImageReady(url: string) {
    setGuestProofPreviewUrl((prev) => {
      if (prev?.startsWith("blob:") && prev !== url) URL.revokeObjectURL(prev);
      return url;
    });
    setProofImageReady(true);
  }

  function completeBankTransfer() {
    setBankDetailsOpen(false);
    setView("success");
    void fetchSgSessions().then((rows) => {
      if (rows) setApiSessions(rows);
    });
  }

  const canCompleteBankTransfer = proofImageReady && transferCompletedChecked;

  const lookupModal = lookupOpen ? (
    <OrderLookupModal
      t={t}
      locale={locale}
      inputClass={inputClass}
      phone={lookupPhone}
      onPhoneChange={setLookupPhone}
      busy={lookupBusy}
      results={lookupResults}
      onClose={() => {
        setLookupOpen(false);
        setLookupResults(null);
        setLookupPhone("");
      }}
      onSearch={() => {
        void (async () => {
          setLookupBusy(true);
          const rows = await sgLookupOrders({ phone: lookupPhone });
          setLookupResults(rows ?? []);
          setLookupBusy(false);
        })();
      }}
    />
  ) : null;

  if (view === "landing") {
    return <LandingView onBook={() => setView("form")} />;
  }

  if (view === "myBooking") {
    return (
      <GuestFlowWithLang locale={locale} setLocale={setLocale} t={t}>
        <MyBookingPage
          t={t}
          locale={locale}
          inputClass={inputClass}
          dialCode={myBookingDialCode}
          onDialCodeChange={setMyBookingDialCode}
          phone={myBookingPhone}
          onPhoneChange={setMyBookingPhone}
          busy={myBookingBusy}
          notFound={myBookingNotFound}
          orders={myBookingOrders}
          onSearch={() => void runMyBookingSearch()}
          onProofUploaded={() => void runMyBookingSearch()}
          onBack={() => {
            setMyBookingDialCode(SOCIAL_GAMES_DEFAULT_DIAL_CODE);
            setMyBookingPhone("");
            setMyBookingOrders(null);
            setMyBookingNotFound(false);
            setView("form");
            setBookingStarted(false);
          }}
        />
      </GuestFlowWithLang>
    );
  }

  if (view === "success") {
    const sessionDate = selectedSlot ? formatSlotDate(selectedSlot, locale) : date;
    const sessionTime = selectedSlot ? formatSlotTime(selectedSlot.time24, locale) : time;
    return (
      <GuestFlowWithLang locale={locale} setLocale={setLocale} t={t}>
        <div className={SG_FLOW_SHELL_NARROW}>
          <SuccessPanel
            headcount={safeHeadcount}
            amountLabel={amountLabel}
            date={sessionDate}
            time={sessionTime}
            orderId={orderId}
            proofImageUrl={guestProofPreviewUrl ?? SG_PAYMENT_PROOF_PLACEHOLDER}
            t={t}
            onDone={() => {
              resetBooking();
              setView("landing");
            }}
            onLookup={() => setLookupOpen(true)}
          />
          {lookupModal}
        </div>
      </GuestFlowWithLang>
    );
  }

  if (view === "payment") {
    const bankLines = selectedBank?.accountLines ?? [];
    return (
      <GuestFlowWithLang locale={locale} setLocale={setLocale} t={t}>
        <div className={SG_FLOW_SHELL_NARROW}>
          <header className="bold-page-header">
            <h1>{t("socialGames.payment.title")}</h1>
          <p>{t("socialGames.payment.subtitle")}</p>
          {!sgApiEnabled() ? (
            <p className="bold-demo-badge" role="status">
              {t("socialGames.payment.demoBadge")}
            </p>
          ) : null}
        </header>

        <div className="space-y-4 border border-outline-variant/40 bg-surface-container-lowest p-margin-mobile md:p-8">
          <dl className={`space-y-3 ${SG_BODY}`}>
            <Row label={t("socialGames.field.people")} value={String(safeHeadcount)} />
            <Row label={t("socialGames.field.phone")} value={`+${dialCode} ${phone}`} />
            <Row label={t("socialGames.payment.rate")} value={t("socialGames.payment.rateValue")} />
            <Row label={t("socialGames.payment.total")} value={amountLabel} emphasize />
          </dl>
          <p className={`${SG_BODY} text-on-surface-variant`}>{t("socialGames.payment.noCharge")}</p>

          <p className={SG_LABEL}>{t("socialGames.payment.selectBank")}</p>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {SG_BANK_OPTIONS.map((bank) => {
              const selected = selectedBankId === bank.id;
              const label = locale === "zh" ? bank.labelZh : bank.labelEn;
              return (
                <button
                  key={bank.id}
                  type="button"
                  onClick={() => {
                    setSelectedBankId(bank.id);
                    setTransferCompletedChecked(false);
                    void openBankTransferDialog();
                  }}
                  className={`flex flex-col items-center gap-2 border p-4 transition-colors ${
                    selected ? "border-primary bg-primary-container/30 ring-2 ring-primary/40" : "border-outline-variant/50 bg-surface hover:border-outline-variant"
                  }`}
                >
                  <img src={withBase(`/${bank.iconSrc}`)} alt="" className="size-16 object-contain md:size-20" />
                  <span className={`text-center ${SG_BODY} text-on-surface`}>{label}</span>
                </button>
              );
            })}
          </div>

          {paymentError ? <p className={`${SG_BODY} text-[#8B1538]`}>{paymentError}</p> : null}

          <div className="mt-stack-md flex flex-col gap-3">
            <button
              type="button"
              disabled={!selectedBankId || creatingOrder}
              onClick={() => void openBankTransferDialog()}
              className={`w-full min-w-0 disabled:cursor-not-allowed disabled:opacity-45 ${SG_CTA}`}
            >
              {t("socialGames.payment.submitOrder")}
            </button>
            <button
              type="button"
              onClick={() => {
                setPaymentError(null);
                setBankDetailsOpen(false);
                setView("form");
              }}
              className={`w-full min-w-0 ${SG_CTA_OUTLINE}`}
            >
              {t("socialGames.form.back")}
            </button>
          </div>
        </div>

        {bankDetailsOpen && selectedBank ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="presentation">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="sg-bank-dialog-title"
              className="w-full max-w-md border border-outline-variant/40 bg-surface p-margin-mobile shadow-lg md:p-8"
            >
              <h2 id="sg-bank-dialog-title" className="sg-font-heading font-display text-headline-md uppercase text-primary">
                {t("socialGames.payment.bankDetailsTitle")}
              </h2>
              <p className={`mt-2 ${SG_BODY} text-on-surface`}>
                {locale === "zh" ? selectedBank.labelZh : selectedBank.labelEn}
              </p>
              <ul className={`mt-4 space-y-2 ${SG_BODY} text-on-surface-variant`}>
                {bankLines.map((line) => {
                  const text = locale === "zh" ? line.textZh : line.textEn;
                  if (line.emphasize) {
                    return (
                      <li key={line.textEn} className="list-none text-body-lg font-semibold text-on-surface">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                          <span className="min-w-0 flex-1">{text}</span>
                          {line.copyValue ? (
                            <SgAccountCopyButton value={line.copyValue} locale={locale} />
                          ) : null}
                        </div>
                      </li>
                    );
                  }
                  return (
                    <li key={line.textEn} className="ml-5 list-disc">
                      {text}
                    </li>
                  );
                })}
              </ul>
              {orderId ? (
                <PaymentProofUpload
                  t={t}
                  orderId={orderId}
                  phone={stripPhone(phone)}
                  uploaded={proofImageReady && sgApiEnabled()}
                  onUploaded={() => setProofImageReady(true)}
                  onProofImageReady={onGuestProofImageReady}
                  demoTreatPreviewAsReady
                />
              ) : null}
              <label className={`mt-4 flex cursor-pointer items-start gap-3 ${SG_BODY} text-on-surface`}>
                <input
                  type="checkbox"
                  className="mt-1 size-4 shrink-0 accent-primary"
                  checked={transferCompletedChecked}
                  onChange={(e) => setTransferCompletedChecked(e.target.checked)}
                />
                <span>{t("socialGames.payment.transferCompletedCheckbox")}</span>
              </label>
              <button
                type="button"
                disabled={!canCompleteBankTransfer}
                className={`mt-stack-md w-full min-w-0 disabled:cursor-not-allowed disabled:opacity-45 ${SG_CTA}`}
                onClick={() => completeBankTransfer()}
              >
                {t("socialGames.payment.reminderAck")}
              </button>
            </div>
          </div>
        ) : null}
        </div>
      </GuestFlowWithLang>
    );
  }

  return (
    <GuestFlowWithLang locale={locale} setLocale={setLocale} t={t}>
      <div className={SG_FORM_SHELL}>
      <header className="bold-page-header">
        <h1>{t("socialGames.form.title")}</h1>
        <p>{t("socialGames.form.subtitle")}</p>
      </header>

      <div className="border border-outline-variant/40 bg-surface-container-lowest p-margin-mobile md:p-8">
        <SocialGamesGallery t={t} images={galleryImages} />
        <VenueBlock t={t} venueName={venueName} locationText={locationText} />

        {!bookingStarted ? (
          <div className="mt-stack-md flex min-w-0 flex-col gap-3">
            <button type="button" className={`w-full min-w-0 ${SG_CTA}`} onClick={() => setBookingStarted(true)}>
              {t("socialGames.form.bookAGame")}
            </button>
            <button
              type="button"
              className={`w-full min-w-0 ${SG_CTA}`}
              onClick={() => {
                setMyBookingDialCode(dialCode);
                setMyBookingPhone("");
                setMyBookingOrders(null);
                setMyBookingNotFound(false);
                setView("myBooking");
              }}
            >
              {t("socialGames.form.myBooking")}
            </button>
            <button type="button" className={`w-full min-w-0 ${SG_CTA_OUTLINE}`} onClick={() => setView("landing")}>
              {t("socialGames.form.back")}
            </button>
          </div>
        ) : formStep === 1 ? (
          <div className="mt-stack-md min-w-0">
            <div className="space-y-2" role="radiogroup" aria-label={t("socialGames.form.step1Hint")}>
              {sessionRows.length === 0 ? (
                <p className={`${SG_BODY} text-on-surface-variant`}>{t("socialGames.form.noSessions")}</p>
              ) : null}
              {sessionRows.map((slot) => {
                const selected = selectedSlotId === slot.id;
                const dateLabel = formatSlotDate(slot, locale);
                const timeLabel = formatSlotTime(slot.time24, locale);
                const slotBooked = slot.booked;
                const slotCapacity = slot.capacity;
                const occupancyVisible = formatSlotOccupancy(slotBooked, slotCapacity);
                return (
                  <label
                    key={slot.id}
                    className={`flex cursor-pointer flex-wrap items-center justify-between gap-2 border px-4 py-3 transition-colors ${selected ? "border-primary bg-primary-container/30" : "border-outline-variant/50 bg-surface hover:border-outline-variant"}`}
                  >
                    <span className={`min-w-0 ${SG_BODY}`}>
                      <span className="block font-normal text-on-surface">{dateLabel}</span>
                      <span className="flex flex-wrap items-center gap-1.5 text-on-surface-variant">
                        <span>{timeLabel}</span>
                        <span
                          className="inline-flex items-center gap-1"
                          aria-label={t("socialGames.form.slotOccupancy", {
                            booked: slotBooked,
                            capacity: slotCapacity,
                          })}
                        >
                          <Users className="size-4 shrink-0 text-on-surface-variant" aria-hidden />
                          <span>{occupancyVisible}</span>
                        </span>
                      </span>
                    </span>
                    <input
                      type="radio"
                      name="sg-demo-slot"
                      className="size-4 shrink-0 accent-primary"
                      checked={selected}
                      onChange={() => setSelectedSlotId(slot.id)}
                    />
                  </label>
                );
              })}
            </div>
            <div className="mt-stack-md flex flex-col gap-3">
              <button
                type="button"
                disabled={!selectedSlotId}
                onClick={() => setFormStep(2)}
                className={`w-full min-w-0 disabled:cursor-not-allowed disabled:opacity-45 ${SG_CTA}`}
              >
                {t("socialGames.form.next")}
              </button>
              <button
                type="button"
                onClick={() => setBookingStarted(false)}
                className="w-full min-w-0 border border-outline-variant/60 bg-surface px-6 py-4 font-display text-headline-sm uppercase tracking-widest text-on-surface"
              >
                {t("socialGames.form.back")}
              </button>
            </div>
          </div>
        ) : (
          <form
            className="mt-stack-md min-w-0 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (canConfirmStep2) setView("payment");
            }}
          >
            <p className={SG_LABEL}>{t("socialGames.form.step2Hint")}</p>
            {selectedSlot ? (
              <div className={`border border-outline-variant/40 bg-surface px-4 py-3 ${SG_BODY}`}>
                <span className={`block ${SG_LABEL}`}>{t("socialGames.form.selectedSession")}</span>
                <span className="text-on-surface">
                  {formatSlotDate(selectedSlot, locale)} · {formatSlotTime(selectedSlot.time24, locale)}
                </span>
              </div>
            ) : null}

            <SeatMap
              bookedCount={selectedSession?.booked ?? SOCIAL_GAMES_DEMO_BOOKED_SEATS}
              selectedOpenCount={headcount}
              maxSelectable={remainingForSlot}
              capacity={selectedSession?.capacity ?? SOCIAL_GAMES_SESSION_CAPACITY}
              t={t}
            />

            <Field label={t("socialGames.field.people")} htmlFor="sg-people-count">
              <div
                id="sg-people-count"
                className="flex min-w-0 items-stretch border border-outline-variant/60 bg-surface"
                role="group"
                aria-label={t("socialGames.field.people")}
              >
                <button
                  type="button"
                  disabled={headcountAtMin}
                  onClick={() => setHeadcount((n) => Math.max(1, n - 1))}
                  className="flex w-14 shrink-0 items-center justify-center border-r border-outline-variant/60 text-on-surface transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="-"
                >
                  <Minus className="size-5" aria-hidden />
                </button>
                <div
                  className={`flex min-w-0 flex-1 items-center justify-center py-3 ${SG_BODY} font-normal text-on-surface`}
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {headcount}
                </div>
                <button
                  type="button"
                  disabled={headcountAtMax}
                  onClick={() => setHeadcount((n) => Math.min(remainingForSlot, n + 1))}
                  className="flex w-14 shrink-0 items-center justify-center border-l border-outline-variant/60 text-on-surface transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="+"
                >
                  <Plus className="size-5" aria-hidden />
                </button>
              </div>
            </Field>
            <Field label={t("socialGames.field.phone")} htmlFor="sg-phone">
              <div className="flex min-w-0 gap-0">
                <select
                  id="sg-dial-code"
                  className={`w-[5.5rem] shrink-0 border border-outline-variant/60 border-r-0 bg-surface px-2 py-3 ${SG_BODY} outline-none focus:border-primary`}
                  value={dialCode}
                  onChange={(e) => setDialCode(e.target.value)}
                  autoComplete="tel-country-code"
                  aria-label={t("socialGames.field.phone")}
                >
                  {SOCIAL_GAMES_PHONE_DIAL_CODES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <input
                  id="sg-phone"
                  type="tel"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("socialGames.field.phonePlaceholder")}
                  className={`min-w-0 flex-1 ${inputClass}`}
                  required
                />
              </div>
            </Field>

            <p className={`${SG_BODY} text-on-surface-variant`}>
              {t("socialGames.form.ratePreview", { rate: SOCIAL_GAMES_RATE_MOP })}
            </p>
            <p className={`${SG_BODY} text-on-surface-variant`}>{t("socialGames.form.phoneTransferHint")}</p>

            <div className="flex flex-col gap-3">
              <button
                type="submit"
                disabled={!canConfirmStep2}
                className={`w-full min-w-0 disabled:cursor-not-allowed disabled:opacity-45 ${SG_CTA}`}
              >
                {t("socialGames.form.confirm")}
              </button>
              <button
                type="button"
                onClick={() => setFormStep(1)}
                className="w-full min-w-0 border border-outline-variant/60 bg-surface px-6 py-4 font-display text-headline-sm uppercase tracking-widest text-on-surface"
              >
                {t("socialGames.form.back")}
              </button>
            </div>
          </form>
        )}
      </div>
      </div>
    </GuestFlowWithLang>
  );
}

function PaymentProofUpload({
  t,
  orderId,
  phone,
  uploaded,
  onUploaded,
  onProofImageReady,
  demoTreatPreviewAsReady = false,
}: {
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  orderId: string;
  phone: string;
  uploaded: boolean;
  onUploaded: () => void;
  onProofImageReady?: (previewUrl: string) => void;
  /** When true, choosing an image in demo mode counts as ready (no API upload). */
  demoTreatPreviewAsReady?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const apiLive = sgApiEnabled();
  const [busy, setBusy] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (apiLive && (uploaded || successMsg)) {
    return (
      <p className={`mt-4 ${SG_BODY} text-primary`}>{successMsg ?? t("socialGames.proof.alreadyUploaded")}</p>
    );
  }

  async function onPick(file: File) {
    setErrorMsg(null);
    const check = await sgValidatePaymentProofFile(file);
    if (!check.ok) {
      setErrorMsg(t(check.errorKey));
      return;
    }
    const localUrl = URL.createObjectURL(file);
    if (!apiLive) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(localUrl);
      onProofImageReady?.(localUrl);
      if (demoTreatPreviewAsReady) onUploaded();
      return;
    }
    setBusy(true);
    const result = await sgUploadPaymentProof(orderId, phone, file);
    setBusy(false);
    if (!result.ok) {
      URL.revokeObjectURL(localUrl);
      setErrorMsg(t("socialGames.proof.errorUpload", { error: result.error }));
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(localUrl);
    onProofImageReady?.(localUrl);
    setSuccessMsg(t("socialGames.proof.uploadSuccess"));
    onUploaded();
  }

  return (
    <div className="mt-4 min-w-0">
      <p className={SG_LABEL}>{t("socialGames.proof.uploadLabel")}</p>
      {previewUrl ? (
        <div className="mt-2 border border-outline-variant/40 bg-surface p-3">
          <img src={previewUrl} alt="" className="mx-auto max-h-48 w-full object-contain" />
          <p className={`mt-3 ${SG_BODY} text-on-surface-variant`}>{t("socialGames.proof.demoPreviewOnly")}</p>
          <button
            type="button"
            className={`mt-3 w-full min-w-0 ${SG_CTA_OUTLINE}`}
            onClick={() => inputRef.current?.click()}
          >
            {t("socialGames.proof.demoChangeImage")}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="mt-2 flex w-full min-w-0 flex-col items-center justify-center gap-2 border-2 border-dashed border-primary/50 bg-surface-container-low/80 px-4 py-8 transition-colors hover:border-primary disabled:opacity-50"
        >
          <Upload className="size-8 text-primary" aria-hidden />
          <span className={`${SG_BODY} text-on-surface`}>
            {busy ? t("socialGames.proof.uploading") : t("socialGames.proof.uploadCta")}
          </span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void onPick(file);
        }}
      />
      <p className={`mt-2 ${SG_BODY} text-xs text-on-surface-variant`}>{t("socialGames.proof.uploadHint")}</p>
      {errorMsg ? <p className={`mt-2 ${SG_BODY} text-[#8B1538]`}>{errorMsg}</p> : null}
    </div>
  );
}

function MyBookingPage({
  t,
  locale,
  inputClass,
  dialCode,
  onDialCodeChange,
  phone,
  onPhoneChange,
  busy,
  notFound,
  orders,
  onSearch,
  onProofUploaded,
  onBack,
}: {
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  locale: "en" | "zh";
  inputClass: string;
  dialCode: string;
  onDialCodeChange: (v: string) => void;
  phone: string;
  onPhoneChange: (v: string) => void;
  busy: boolean;
  notFound: boolean;
  orders: SgMyBookingRecord[] | null;
  onSearch: () => void;
  onProofUploaded: () => void;
  onBack: () => void;
}) {
  const phoneDigits = stripPhone(phone);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const formatDate = (dateIso: string) =>
    formatSlotDate({ id: "", dateIso, time24: "12:00" }, locale);
  const formatTime = (time24: string) => formatSlotTime(time24, locale);

  return (
    <div className={SG_FORM_SHELL}>
      <header className="bold-page-header">
        <h1>{t("socialGames.myBooking.title")}</h1>
      </header>
      <div className="border border-outline-variant/40 bg-surface-container-lowest p-margin-mobile md:p-8">
        <Field label={t("socialGames.myBooking.phone")} htmlFor="sg-my-booking-phone">
          <div className="flex min-w-0 gap-0">
            <select
              id="sg-my-booking-dial-code"
              className={`w-[5.75rem] shrink-0 border border-outline-variant/60 border-r-0 bg-surface px-2 py-3 ${SG_BODY} outline-none focus:border-primary`}
              value={dialCode}
              onChange={(e) => onDialCodeChange(e.target.value)}
              autoComplete="tel-country-code"
              aria-label={t("socialGames.myBooking.phone")}
            >
              {SOCIAL_GAMES_PHONE_DIAL_CODES.map((code) => (
                <option key={code} value={code}>
                  +{code}
                </option>
              ))}
            </select>
            <input
              id="sg-my-booking-phone"
              type="tel"
              autoComplete="tel-national"
              className={`min-w-0 flex-1 ${inputClass}`}
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder={t("socialGames.field.phonePlaceholder")}
            />
          </div>
        </Field>
        {!sgApiEnabled() ? (
          <p className={`mt-3 ${SG_BODY} text-on-surface-variant`}>
            {t("socialGames.myBooking.demoHint", {
              success: SG_MY_BOOKING_DEMO_PHONE_SUCCESS,
              waiting: SG_MY_BOOKING_DEMO_PHONE_WAITING,
              multi: SG_MY_BOOKING_DEMO_PHONE_MULTI,
              multiCount: 7,
            })}
          </p>
        ) : null}
        <button
          type="button"
          disabled={busy || !stripPhone(phone)}
          className={`mt-4 w-full min-w-0 disabled:cursor-not-allowed disabled:opacity-45 ${SG_CTA}`}
          onClick={onSearch}
        >
          {t("socialGames.myBooking.search")}
        </button>

        {notFound ? (
          <p className={`mt-4 ${SG_BODY} text-on-surface-variant`}>{t("socialGames.myBooking.notFound")}</p>
        ) : null}

        {orders?.length ? (
          <div className="mt-stack-md min-w-0">
            <p className={`mb-3 ${SG_BODY} text-on-surface-variant`}>{t("socialGames.myBooking.swipeHint")}</p>
            <div
              className="flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              role="list"
            >
              {orders.map((order) => (
                <MyBookingOrderCard
                  key={order.id}
                  order={order}
                  locale={locale}
                  t={t}
                  phoneDigits={phoneDigits}
                  dateLabel={formatDate(order.dateIso)}
                  timeLabel={formatTime(order.time24)}
                  expanded={expandedId === order.id}
                  onToggleExpand={() => setExpandedId((id) => (id === order.id ? null : order.id))}
                  onProofUploaded={onProofUploaded}
                />
              ))}
            </div>
          </div>
        ) : null}

        <button
          type="button"
          className={`mt-stack-md w-full min-w-0 border border-outline-variant/60 bg-surface px-6 py-4 font-display text-headline-sm uppercase tracking-widest text-on-surface`}
          onClick={onBack}
        >
          {t("socialGames.myBooking.back")}
        </button>
      </div>
    </div>
  );
}

function MyBookingOrderCard({
  order,
  locale,
  t,
  phoneDigits,
  dateLabel,
  timeLabel,
  expanded,
  onToggleExpand,
  onProofUploaded,
}: {
  order: SgMyBookingRecord;
  locale: "en" | "zh";
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  phoneDigits: string;
  dateLabel: string;
  timeLabel: string;
  expanded: boolean;
  onToggleExpand: () => void;
  onProofUploaded: () => void;
}) {
  const waiting = order.kind === "waiting";
  const statusKey =
    order.paymentPhase === "awaiting_payment"
      ? "socialGames.myBooking.awaitingPaymentStatus"
      : order.paymentPhase === "processing"
        ? "socialGames.myBooking.processingStatus"
        : null;
  return (
    <article
      role="listitem"
      className={`flex w-[min(82vw,18rem)] shrink-0 snap-start overflow-hidden rounded-xl border-2 ${
        waiting ? "border-amber-400/80 bg-amber-50/90" : "border-primary/40 bg-surface"
      }`}
    >
      <div className="min-w-0 flex-1 p-3">
        <div className="flex items-start gap-2">
          {waiting ? (
            <span
              className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-300/80 text-amber-950`}
              aria-hidden
            >
              <span className="text-lg leading-none">…</span>
            </span>
          ) : (
            <span
              className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary"
              aria-hidden
            >
              <Check className="size-4" />
            </span>
          )}
          <div className={`min-w-0 flex-1 ${SG_BODY}`}>
            {waiting && statusKey ? (
              <p className="text-xs font-normal leading-snug text-amber-950">{t(statusKey)}</p>
            ) : !waiting ? (
              <p className="text-xs font-normal uppercase tracking-wide text-primary">{locale === "zh" ? "已確認" : "Confirmed"}</p>
            ) : null}
            <p className="mt-2 font-normal text-on-surface">{timeLabel}</p>
            <p className="text-on-surface-variant">
              {t("socialGames.field.people")}: {order.partySize}
            </p>
            <p className="text-on-surface-variant">
              {t("socialGames.myBooking.remainingSeats")}: {order.remainingSeats}
            </p>
          </div>
        </div>
        {expanded ? (
          <dl className={`mt-3 space-y-1 border-t border-outline-variant/30 pt-3 ${SG_BODY}`}>
            <div className="flex justify-between gap-2">
              <dt className="text-on-surface-variant">{t("socialGames.myBooking.orderId")}</dt>
              <dd className="text-on-surface">{order.id}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-on-surface-variant">{t("socialGames.myBooking.date")}</dt>
              <dd className="text-on-surface">{dateLabel}</dd>
            </div>
            {order.paymentPhase === "awaiting_payment" && phoneDigits ? (
              <PaymentProofUpload
                t={t}
                orderId={order.id}
                phone={phoneDigits}
                uploaded={Boolean(order.paymentProofUploaded)}
                onUploaded={onProofUploaded}
              />
            ) : null}
          </dl>
        ) : null}
      </div>
      <button
        type="button"
        className="flex w-11 shrink-0 items-center justify-center border-l border-outline-variant/40 bg-surface/80 text-on-surface transition-colors hover:bg-surface"
        aria-expanded={expanded}
        aria-label={expanded ? t("socialGames.myBooking.collapse") : t("socialGames.myBooking.expand")}
        onClick={onToggleExpand}
      >
        <ChevronRight className={`size-5 transition-transform ${expanded ? "rotate-90" : ""}`} aria-hidden />
      </button>
    </article>
  );
}

function OrderLookupModal({
  t,
  locale,
  inputClass,
  phone,
  onPhoneChange,
  busy,
  results,
  onClose,
  onSearch,
}: {
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  locale: "en" | "zh";
  inputClass: string;
  phone: string;
  onPhoneChange: (v: string) => void;
  busy: boolean;
  results: SgGuestOrder[] | null;
  onClose: () => void;
  onSearch: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sg-order-lookup-title"
        className="sg-admin-page-enter w-full max-w-md border border-outline-variant/40 bg-surface p-margin-mobile md:p-8"
      >
        <h2 id="sg-order-lookup-title" className="sg-font-heading font-display text-headline-md uppercase text-primary">
          {t("socialGames.lookup.title")}
        </h2>
        <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>{t("socialGames.lookup.subtitlePhone")}</p>
        <Field label={t("socialGames.lookup.phone")} htmlFor="sg-lookup-phone-modal">
          <input
            id="sg-lookup-phone-modal"
            type="tel"
            autoComplete="tel-national"
            className={inputClass}
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
          />
        </Field>
        {!sgApiEnabled() ? (
          <p className={`mt-3 ${SG_BODY} text-on-surface-variant`}>{t("socialGames.lookup.apiOff")}</p>
        ) : null}
        <button
          type="button"
          disabled={busy || !stripPhone(phone) || !sgApiEnabled()}
          className={`mt-4 w-full min-w-0 disabled:cursor-not-allowed disabled:opacity-45 ${SG_CTA}`}
          onClick={onSearch}
        >
          {t("socialGames.lookup.search")}
        </button>
        {sgApiEnabled() && results ? (
          results.length === 0 ? (
            <p className={`mt-4 ${SG_BODY} text-on-surface-variant`}>{t("socialGames.lookup.empty")}</p>
          ) : (
            <ul className={`mt-4 space-y-3 ${SG_BODY}`}>
              {results.map((o) => (
                <li key={o.id} className="border border-outline-variant/40 p-4">
                  <p className="font-normal text-on-surface">{o.id}</p>
                  <p className="text-on-surface-variant">
                    {o.date} · {o.time} · {o.partySize} {locale === "zh" ? "人" : "ppl"}
                  </p>
                  <p className="text-primary">
                    {locale === "zh" ? o.bookingStatusLabelZh : (o.bookingStatusLabelEn ?? o.bookingStatus)}
                  </p>
                </li>
              ))}
            </ul>
          )
        ) : null}
        <button
          type="button"
          className={`mt-stack-md w-full min-w-0 border border-outline-variant/60 bg-surface px-6 py-4 font-display text-headline-sm uppercase tracking-widest text-on-surface`}
          onClick={onClose}
        >
          {t("socialGames.lookup.close")}
        </button>
      </div>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className={`mb-2 block ${SG_LABEL}`}>{label}</span>
      {children}
    </label>
  );
}

function Row({ label, value, emphasize }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-outline-variant/30 pb-3">
      <dt className={`${SG_BODY} text-on-surface-variant`}>{label}</dt>
      <dd
        className={
          emphasize
            ? "sg-font-heading font-display text-headline-sm uppercase text-primary"
            : `${SG_BODY} font-normal text-on-surface`
        }
      >
        {value}
      </dd>
    </div>
  );
}

function SuccessPanel({
  t,
  headcount,
  amountLabel,
  date,
  time,
  orderId,
  proofImageUrl,
  onDone,
  onLookup,
}: {
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  headcount: number;
  amountLabel: string;
  date: string;
  time: string;
  orderId: string | null;
  proofImageUrl: string;
  onDone: () => void;
  onLookup: () => void;
}) {
  return (
    <div className="border border-outline-variant/40 bg-surface-container-lowest p-margin-mobile text-center md:p-8">
      <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-primary-container text-primary">
        <Check className="size-7" aria-hidden />
      </div>
      <h2 className="sg-font-heading font-display text-headline-lg uppercase text-primary">{t("socialGames.success.title")}</h2>
      <p className={`mt-3 ${SG_BODY} text-on-surface-variant`}>{t("socialGames.success.message")}</p>
      <dl className={`mx-auto mt-stack-md max-w-md space-y-2 text-left ${SG_BODY}`}>
        {orderId ? <Row label={t("socialGames.success.orderId")} value={orderId} emphasize /> : null}
        <Row label={t("socialGames.field.people")} value={String(headcount)} />
        <Row label={t("socialGames.field.date")} value={date} />
        <Row label={t("socialGames.field.time")} value={time} />
        <Row label={t("socialGames.payment.total")} value={amountLabel} emphasize />
      </dl>
      <div className="mx-auto mt-stack-md max-w-md text-left">
        <div className="border border-outline-variant/40 bg-surface p-3">
          <img
            src={proofImageUrl}
            alt=""
            className="mx-auto max-h-56 w-full object-contain"
          />
        </div>
        <p className={`mt-3 text-center ${SG_BODY} text-on-surface-variant`}>{t("socialGames.success.proofCaption")}</p>
      </div>
      <div className="mt-stack-lg flex flex-col gap-3 sm:flex-row sm:justify-center">
        {orderId ? (
          <button
            type="button"
            onClick={onLookup}
            className={`w-full min-w-0 border border-outline-variant/60 bg-surface px-6 py-4 font-display text-headline-sm uppercase tracking-widest text-on-surface sm:w-auto sm:px-10`}
          >
            {t("socialGames.success.lookupCta")}
          </button>
        ) : null}
        <button type="button" onClick={onDone} className={`w-full min-w-0 sm:w-auto sm:px-10 ${SG_CTA}`}>
          {t("socialGames.success.done")}
        </button>
      </div>
    </div>
  );
}