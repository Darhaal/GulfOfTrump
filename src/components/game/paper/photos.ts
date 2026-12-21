import { PAPER_PHOTOS, type PaperPhoto } from "@/engine/paper";
import type { MessageKey } from "@/i18n/messages";

/**
 * The newspaper's photos: one grey press photo for each kind of outcome (docs/master-and-engine-plan.md, round 4), a
 * Wikimedia Commons photograph the owner chose, toned and resized (credits in public/paper/photos/credits.json, shown
 * on the About page). The page draws the halftone screen over it (Halftone). The kinds are the game master's list
 * (engine/paper.ts PAPER_PHOTOS), the one an article names. The owner may draw his own later from the prompts in
 * .claude/handoff/paper-photos/; his file replaces ours under the same name.
 */
export const PHOTO_KINDS = PAPER_PHOTOS;
export type PhotoKind = PaperPhoto;

/** The kinds with a photo in public/paper/photos/<kind>.webp: all of them since 1 December. */
export const PHOTOS_READY: ReadonlySet<PhotoKind> = new Set<PhotoKind>(PHOTO_KINDS);

export const photoSrc = (kind: PhotoKind) => `/paper/photos/${kind}.webp`;
export const photoCaption = (kind: PhotoKind): MessageKey => `paper.photo.${kind}` as MessageKey;
