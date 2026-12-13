import { z } from "zod";
import { isMaskedSecret } from "@/lib/secrets";

// Controls which components are active:
//   "proxy"  -> only the HTTP proxy on 5006; legacy routes on 5005 reply
//               with 503 + hint text.
//   "legacy" -> only the legacy routes on 5005; port 5006 runs as a mini
//               TCP stub that answers every connection with a hint text.
//   "both"   -> both active (1.x behaviour; default for existing installs).
export const OperationModeSchema = z.enum(["proxy", "legacy", "both"]);
export type OperationMode = z.infer<typeof OperationModeSchema>;

// Empty form input maps to `null` so leaving the field blank disables the
// TMDB provider on the next `reloadSettings`. Masked echoes (the bullet
// string the GET returns to indicate "secret is stored") map to `undefined`
// so a round-trip save leaves the stored secret intact.
//
// The inner schema is `.nullable().optional()` rather than `.nullable()`
// wrapped in an outer `.optional()`: the outer-optional form only short-
// circuits when the *input* is undefined, but our preprocess produces
// undefined for masked echoes, which then has to pass the inner schema.
// Without `.optional()` on the inner, every PUT carrying a masked secret
// 400s before reaching Prisma. That's how the "forced to re-enter both
// keys" symptom on the Provider tab manifested.
const optionalSecret = z.preprocess((v) => {
  if (typeof v !== "string") return v;
  const trimmed = v.trim();
  if (trimmed === "") return null;
  if (isMaskedSecret(trimmed)) return undefined;
  return v;
}, z.string().min(1).max(256).nullable().optional());

// Empty password keeps the stored value (the UI shows the current one in
// plain text - submitting the form unchanged shouldn't wipe it). Therefore
// we treat "" as "leave it alone" in the admin route, not as a value to save.
const proxyPasswordInput = z
  .preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().min(8).max(128),
  )
  .optional();

/**
 * The cap on German title variations per search. Shared by the global
 * per-type caps, the setup wizard and the per-indexer rows.
 */
export const VariationCapSchema = z.number().int().min(0).max(20);

export const SettingsSchema = z.object({
  proxyPort: z.number().int().min(1024).max(65535).default(5006),
  proxyUsername: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[^:\s]+$/, {
      message: "Username may not contain colons or whitespace",
    })
    .default("UmlautAdaptarr"),
  proxyPassword: proxyPasswordInput,
  cacheDurationMinutes: z.number().int().min(1).max(1440).default(12),
  indexerRateLimitMs: z.number().int().min(0).max(60_000).default(500),
  // Pro-Indexer-Request-Timeout in Sekunden. Wird gleichzeitig auf connect,
  // headers und body angewendet (s. indexer-fetcher.ts). Mindestens 5 s, damit
  // langsame Indexer nicht sofort abgewuergt werden; Maximum 600 s, weil ein
  // Sonarr/Radarr-Search ohnehin nicht laenger blockiert sein sollte.
  indexerTimeoutSeconds: z.number().int().min(5).max(600).default(60),
  // Quick sync: fetches the *Arr listing and processes only additions,
  // removals and *Arr-side renames. 0 disables it; otherwise 5 minutes is the
  // floor, because neither Sonarr nor Radarr has a changed-since endpoint, so
  // every pass transfers the whole library listing.
  syncIntervalMinutes: z
    .number()
    .int()
    .refine((v) => v === 0 || (v >= 5 && v <= 1440), {
      message: "0 disables the quick sync; otherwise 5-1440 minutes",
    })
    .default(10),
  // Full sync: re-queries every TitleProvider, so it also picks up German
  // titles that appeared upstream after the item was first synced.
  fullSyncIntervalHours: z.number().int().min(1).max(168).default(24),
  // ── Suchverhalten ──────────────────────────────────────────────────────────
  // Resolve a title that isn't in the index yet, in the moment its search
  // arrives. The one case a shorter sync interval cannot cover.
  onDemandLookup: z.boolean().default(true),
  // Drop the hits of the variation text search that belong to another
  // series or film (spin-offs sharing the title prefix, unrelated works).
  searchHideForeignHits: z.boolean().default(true),
  // Search with the German title variations too, per media type.
  tvVariationSearch: z.boolean().default(true),
  movieVariationSearch: z.boolean().default(true),
  audioVariationSearch: z.boolean().default(true),
  bookVariationSearch: z.boolean().default(true),
  // Counts GERMAN VARIATIONS, not total requests: the literal query and the
  // canonical title are appended on top, so the worst case is N+2 extra
  // indexer requests. 0 means "no German variations at all" and still searches
  // those two; dropping the fan-out entirely is what the toggles above are
  // for. The default is deliberately low - one alias covers the common case
  // (an indexer listing the release under its German name) at a third of the
  // outbound cost, and an operator who wants broader coverage raises it.
  // One cap per media type, next to its switch.
  tvMaxTitleVariations: VariationCapSchema.default(1),
  movieMaxTitleVariations: VariationCapSchema.default(1),
  audioMaxTitleVariations: VariationCapSchema.default(1),
  bookMaxTitleVariations: VariationCapSchema.default(1),
  titleApiHost: z.string().url().default("https://umlautadaptarr.pcjones.de/api/v1"),
  tmdbApiKey: optionalSecret,
  // TVDB v4 API: key plus optional subscriber PIN. Some v4 endpoints
  // require the pin, so both are optional independently.
  tvdbApiKey: optionalSecret,
  tvdbPin: optionalSecret,
  // An OVERRIDE, not the value: empty means "automatic", i.e.
  // `UmlautAdaptarrEX/<running version>` (see src/lib/user-agent.ts). The
  // field therefore has to accept "" - it used to require min(1) and carry
  // the stale literal `UmlautAdaptarrEX/2.0` as its default.
  userAgent: z.string().trim().max(256).default(""),
  // Forward the calling *Arr's User-Agent to the indexer instead of ours.
  forwardArrUserAgent: z.boolean().default(false),
  logRetentionDays: z.number().int().min(1).max(30).default(3),
  // Shared retention for RequestHistory + RenameHistory rows (days). The
  // cleanup job purges older rows every 6 hours.
  historyRetentionDays: z.number().int().min(1).max(365).default(30),
  operationMode: OperationModeSchema.default("proxy"),
  // Strict SSRF mode for *Arr/Prowlarr hosts. Default false (self-hosted,
  // private/loopback allowed). Set to true for default-strict, which makes
  // sense for publicly reachable UmlautAdaptarrEX instances.
  blockPrivateInstanceHosts: z.boolean().default(false),
  // ── Renaming ───────────────────────────────────────────────────────────────
  // See the Setting model in prisma/schema.prisma for what each flag does.
  // The `*Guard` defaults reproduce today's EX behaviour; the last two default
  // to the better fresh-install behaviour and are pinned to `false` for
  // existing installs by the rename_options migration.
  renameYearGuard: z.boolean().default(true),
  renamePrefixGuard: z.boolean().default(true),
  renameReleaseTagGuard: z.boolean().default(true),
  renameLegacySuffix: z.boolean().default(false),
  renameStripSpecialChars: z.boolean().default(true),
  renameAttachExternalIds: z.boolean().default(true),
  renameMatchWithoutYear: z.boolean().default(true),
});

/**
 * The legacy preset - the rename behaviour of the .NET predecessor, which had
 * none of the EX guard rules. Exposed here (rather than hard-coded in the UI)
 * so the values live next to the schema that validates them.
 */
export const LEGACY_RENAME_PRESET = {
  renameYearGuard: false,
  renamePrefixGuard: false,
  renameReleaseTagGuard: false,
  renameLegacySuffix: true,
  renameStripSpecialChars: false,
  renameMatchWithoutYear: false,
} as const;

/**
 * The three interval combinations offered in the setup wizard and the
 * Settings -> Suche tab. Lives next to the schema that validates them, same
 * as the rename presets.
 */
export const SYNC_PRESETS = {
  /** New default: quick sync every 10 minutes, full sync once a day. */
  recommended: { syncIntervalMinutes: 10, fullSyncIntervalHours: 24 },
  /** For instances on a slow or metered link to their *Arr. */
  frugal: { syncIntervalMinutes: 60, fullSyncIntervalHours: 24 },
  /** The 1.x behaviour: no quick sync, full sync every 12 hours. */
  legacy: { syncIntervalMinutes: 0, fullSyncIntervalHours: 12 },
} as const;

/** The EX defaults, for the "reset to recommended" button next to the preset. */
export const DEFAULT_RENAME_PRESET = {
  renameYearGuard: true,
  renamePrefixGuard: true,
  renameReleaseTagGuard: true,
  renameLegacySuffix: false,
  renameStripSpecialChars: true,
  renameMatchWithoutYear: true,
} as const;

type WithoutDefaults<T extends z.ZodRawShape> = {
  [K in keyof T]: T[K] extends z.ZodDefault<infer Inner> ? Inner : T[K];
};

function withoutDefaults<T extends z.ZodRawShape>(shape: T): WithoutDefaults<T> {
  return Object.fromEntries(
    Object.entries(shape).map(([key, field]) => [
      key,
      field instanceof z.ZodDefault ? field.unwrap() : field,
    ]),
  ) as WithoutDefaults<T>;
}

// Defaults are stripped before `.partial()`: since Zod 4 an optional field
// still applies its `.default()` when the key is missing, so a partial PUT
// would carry every default and overwrite the stored settings (and trip the
// env-managed proxyPort check, issue #152). Omitted keys must stay undefined.
export const SettingsUpdateSchema = z.object(withoutDefaults(SettingsSchema.shape)).partial();
export type SettingsUpdate = z.infer<typeof SettingsUpdateSchema>;

// Pause-Schalter (Header-Komponente). `durationMinutes = null` => unbegrenzte
// Pause (Sentinel-Datum Jahr 9999 wird serverseitig gesetzt). Range 1..1440 =
// 1 Minute bis 1 Tag, deckt die sechs Header-Optionen ab.
export const PauseRequestSchema = z.object({
  durationMinutes: z.number().int().min(1).max(1440).nullable(),
});
export type PauseRequest = z.infer<typeof PauseRequestSchema>;
