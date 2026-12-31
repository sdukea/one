/** The made-up project used wherever the product is explained to somebody signed out. */
export const SAMPLE = {
  title: "Parcel tracker",
  reason: "I check four carrier sites every morning, and I’ve started this twice already.",
  definitionOfDone: "It’s deployed, and has tracked three real parcels for a week.",
  targetDate: "14 March",
  milestones: ["Schema and migrations", "Carrier webhooks arrive and are stored", "Retries survive a restart", "Status page for one parcel", "Deployed, tracking a real parcel"],
  seed: 1308,
} as const;

/** The place built while scrolling the front page, and the one every page ends on. */
export const STORY_SEED = 1276;
export const FOOTER_SEED = 1208;

/** More pictures, one per palette, for places that show several projects. */
export const OTHER_SEEDS = [1046, 1269, 1492, 1721] as const;
