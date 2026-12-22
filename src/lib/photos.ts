import { withBase } from "@/lib/utils";

/** Brand photography from UI/Photo — served from /public/photos */
export const PHOTOS = {
  brandLogo: withBase("/photos/brand-logo.webp"),
  facilityInterior: withBase("/photos/facility-interior.webp"),
  facilityCollage: withBase("/photos/facility-collage.webp"),
} as const;

/** Shown on order confirmation when no transfer screenshot is available. */
export const SG_PAYMENT_PROOF_PLACEHOLDER = PHOTOS.facilityInterior;

/** Placeholder gallery for Social Games booking (in-repo BOLD facility photos only). */
export const SOCIAL_GAMES_GALLERY: GalleryImage[] = [
  {
    src: PHOTOS.facilityInterior,
    alt: "Indoor pickleball facility interior",
  },
  {
    src: PHOTOS.facilityCollage,
    alt: "Championship court at BOLD",
    objectPosition: "100% 0%",
  },
  {
    src: PHOTOS.facilityCollage,
    alt: "Reception lounge seating",
    objectPosition: "0% 0%",
  },
  {
    src: PHOTOS.facilityCollage,
    alt: "Social lounge and café area",
    objectPosition: "0% 100%",
  },
];

/** Published landing clip on GitHub Pages (video/mp4); offloads ECS production bandwidth. */
export const SOCIAL_GAMES_LANDING_VIDEO_GITHUB =
  "https://waitengchong.github.io/BOLD-Social-Games/videos/social-games-landing.mp4";

export const VIDEOS = {
  socialGamesLanding: withBase("/videos/social-games-landing.mp4"),
  socialGamesLandingPoster: withBase("/videos/social-games-landing-poster.jpg"),
  socialGamesLanding1080AudioRemoved: withBase("/videos/social-games-landing-1080-audio-removed.mp4"),
  socialGamesLanding1080Crf28Noaudio: withBase("/videos/social-games-landing-1080-crf28-noaudio.mp4"),
  socialGamesLanding1080Crf32Noaudio: withBase("/videos/social-games-landing-1080-crf32-noaudio.mp4"),
  socialGamesLanding720: withBase("/videos/social-games-landing-720.mp4"),
} as const;

/** Guest-facing landing video: GitHub Pages on production builds, local /public in dev. */
export function socialGamesLandingVideoForGuests(): { src: string; fallbackSrc: string } {
  const fallbackSrc = VIDEOS.socialGamesLanding;
  if (import.meta.env.DEV) {
    return { src: fallbackSrc, fallbackSrc };
  }
  return { src: SOCIAL_GAMES_LANDING_VIDEO_GITHUB, fallbackSrc };
}

const guestLandingVideo = socialGamesLandingVideoForGuests();

/** Desktop review switch on Social Games landing — first option matches guest default. */
export const SOCIAL_GAMES_LANDING_VIDEO_OPTIONS = [
  { src: guestLandingVideo.src, label: "1080p · original · audio · 7.73 MB" },
  { src: VIDEOS.socialGamesLanding1080AudioRemoved, label: "1080p · audio stripped (copy) · 7.51 MB" },
  { src: VIDEOS.socialGamesLanding1080Crf28Noaudio, label: "1080p · CRF 28 · no audio · 5.79 MB" },
  { src: VIDEOS.socialGamesLanding1080Crf32Noaudio, label: "1080p · CRF 32 · no audio · 3.77 MB" },
  { src: VIDEOS.socialGamesLanding720, label: "720p · audio · 2.05 MB" },
] as const;

export type GalleryImage = {
  src: string;
  alt: string;
  objectPosition?: string;
};

/** Six crops from the facility collage for the Bold Life grid */
export const HOMEPAGE_GALLERY: GalleryImage[] = [
  {
    src: PHOTOS.facilityCollage,
    alt: "BOLD reception lounge with branded seating and pillar signage",
    objectPosition: "0% 0%",
  },
  {
    src: PHOTOS.facilityCollage,
    alt: "Indoor championship pickleball court with BOLD branding",
    objectPosition: "100% 0%",
  },
  {
    src: PHOTOS.facilityCollage,
    alt: "Premium locker room with wood bench and branded apparel",
    objectPosition: "100% 35%",
  },
  {
    src: PHOTOS.facilityCollage,
    alt: "Pro shop pegboard with BOLD paddles and merchandise",
    objectPosition: "50% 35%",
  },
  {
    src: PHOTOS.facilityCollage,
    alt: "Café and social lounge with communal seating",
    objectPosition: "0% 100%",
  },
  {
    src: PHOTOS.facilityCollage,
    alt: "Play Hard Stay Humble motivational wall at BOLD",
    objectPosition: "50% 65%",
  },
];
