import { belongsToSearchItem } from "../matching/belongs";
import { getActiveLanguagePack, type LanguagePack } from "../plugins";
import type { MediaType } from "../variations/generate";
import { buildXml, ensureArray, parseXml } from "./parse";
import { readTextField } from "./rewrite";

export interface ForeignFilterItem {
  expectedTitle: string;
  titleMatchVariations: string[];
  mediaType: MediaType;
  /** tvdbid for tv, tmdbid for movie. */
  externalId?: string | undefined;
  imdbId?: string | null | undefined;
}

export interface ForeignFilterResult {
  xml: string;
  kept: number;
  /** Titles of the dropped items, in feed order. */
  dropped: string[];
}

type Item = Record<string, unknown>;

const ATTR_KEYS = ["newznab:attr", "torznab:attr", "attr"];

function numericId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.trim().replace(/^tt/i, "");
  // "0" is what indexers send for "unknown".
  return /^\d+$/.test(digits) && !/^0+$/.test(digits) ? String(Number(digits)) : null;
}

/** The item's own id attributes, names lower-cased. */
// Torznab spells the IMDb attribute "imdbid", Newznab "imdb".
const ATTR_ALIASES: Record<string, string> = { imdbid: "imdb" };

function indexerIds(item: Item): Map<string, string> {
  const ids = new Map<string, string>();
  for (const key of ATTR_KEYS) {
    for (const attr of ensureArray(item[key] as Item | Item[] | undefined)) {
      const raw = String(attr?.["@_name"] ?? "").toLowerCase();
      const name = ATTR_ALIASES[raw] ?? raw;
      const value = numericId(String(attr?.["@_value"] ?? ""));
      if (name && value && !ids.has(name)) ids.set(name, value);
    }
  }
  return ids;
}

/**
 * The indexer's verdict, when it sent an id we can compare: true for the
 * searched work, false for another one, null when it sent none.
 */
function idVerdict(item: Item, search: ForeignFilterItem): boolean | null {
  const ids = indexerIds(item);
  const pairs: Array<[string, string | null]> =
    search.mediaType === "tv"
      ? [["tvdbid", numericId(search.externalId)]]
      : [
          ["tmdbid", numericId(search.externalId)],
          ["imdb", numericId(search.imdbId)],
        ];
  let verdict: boolean | null = null;
  for (const [name, expected] of pairs) {
    const got = ids.get(name);
    if (!got || !expected) continue;
    if (got === expected) return true;
    verdict = false;
  }
  return verdict;
}

/**
 * Removes the items of one indexer response that do not belong to the
 * searched series or film. Meant for the responses of the variation text
 * search only: the *Arr's own query is never filtered.
 *
 * An id the indexer attached decides on its own (equal keeps, different
 * drops); otherwise `belongsToSearchItem` decides by the title. Items without
 * a title are kept. Music and books are returned unchanged, as is anything
 * that does not parse as a feed.
 */
export function filterForeignItems(
  xml: string,
  search: ForeignFilterItem,
  options: { pack?: LanguagePack | undefined } = {},
): ForeignFilterResult {
  const unchanged: ForeignFilterResult = { xml, kept: 0, dropped: [] };
  if (search.mediaType !== "tv" && search.mediaType !== "movie") return unchanged;
  const mediaType = search.mediaType;

  let tree: { rss?: { channel?: { item?: Item | Item[] } } };
  try {
    tree = parseXml(xml) as typeof tree;
  } catch {
    return unchanged;
  }
  const channel = tree?.rss?.channel;
  if (!channel || typeof channel !== "object") return unchanged;
  const items = ensureArray(channel.item);
  if (items.length === 0) return { ...unchanged, kept: 0 };

  const pack = options.pack ?? getActiveLanguagePack();
  const kept: Item[] = [];
  const dropped: string[] = [];
  for (const item of items) {
    const title = readTextField(item.title);
    if (!title) {
      kept.push(item);
      continue;
    }
    const byId = idVerdict(item, search);
    const belongs =
      byId ??
      belongsToSearchItem(
        title,
        {
          expectedTitle: search.expectedTitle,
          titleMatchVariations: search.titleMatchVariations,
          mediaType,
        },
        pack,
      );
    if (belongs) kept.push(item);
    else dropped.push(title);
  }

  if (dropped.length === 0) return { xml, kept: kept.length, dropped };
  if (kept.length === 0) delete channel.item;
  else channel.item = kept;
  return { xml: buildXml(tree), kept: kept.length, dropped };
}
