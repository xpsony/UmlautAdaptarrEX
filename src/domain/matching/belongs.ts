import { normalizeForComparison, normalizedCharContribution } from "../normalization/comparison";
import { getActiveLanguagePack, type LanguagePack } from "../plugins";
import { yearlessVariations } from "./rename";

export interface BelongsSearchItem {
  expectedTitle: string;
  titleMatchVariations: string[];
  mediaType: "tv" | "movie";
}

// Leading group tags, the anime convention: "[Grp] Title - 09 (1080p)", also
// stacked: "[Grp][1080p] Title - 09".
const LEADING_GROUP_RE = /^\s*(?:\[[^\]]*\]\s*)+/;
const LETTER_RE = /\p{L}/u;
const LETTER_OR_DIGIT_RE = /[\p{L}\p{N}]/u;
const CLOSING_DELIM_RE = /[)\]}]/;
// Separators between the title and the first release token. "-" covers the
// anime spelling "Title - 09"; an opening bracket covers "Title (2019)"; a
// comma covers "Title, S01E01 - Episode", a colon "Title: S01E01".
const LEADING_SEPARATORS_RE = /^[\s._,:|/\-([{]+/;
// A marker only counts as a whole token.
const TOKEN_END = String.raw`(?=$|[^\p{L}\p{N}])`;

const YEAR = String.raw`(?:19|20)\d{2}`;
// Episode and season spellings: S01E01, S01, S01E01E02, 1x01, E09, EP09,
// Ep.09, Staffel1, the bare episode number anime releases use ("- 09",
// ".009."), and the anime season names Sonarr resolves through scene
// mappings ("Title II - 05", "Title 2nd Season - 05").
const TV_MARKER = String.raw`(?:S\d{1,4}(?:E\d{1,4})*|\d{1,2}x\d{1,4}|EP?[._ ]?\d{1,4}|Staffel[._ ]?\d{1,3}|\d{1,4}|II|III|IV|V|VI|VII|VIII|IX|X|\d{1,2}(?:st|nd|rd|th)[._ ]Season)(?:v\d)?`;
// Release tags that follow the title directly when a release carries no
// episode marker or year right after it ("Title.German.DL.1080p.WEB").
const RELEASE_TAGS = [
  "German",
  "Deutsch",
  "Ger",
  // Languages of the other plugins and common scene language tags.
  "FRENCH",
  "TRUEFRENCH",
  "VFF",
  "VOSTFR",
  "SWEDiSH",
  "NORDiC",
  "iTA",
  "DUTCH",
  "SPANiSH",
  "POLiSH",
  // Editions that scene names put between the title and the year.
  "3D",
  "IMAX",
  "EXTENDED",
  "UNRATED",
  "UNCUT",
  "Directors?[._ ]?Cut",
  "Remastered",
  "Theatrical",
  "LiMiTED",
  "DOKU",
  "SD",
  "AC3",
  "DTS",
  "DL",
  "Dual",
  "MULTi",
  "ENG",
  "English",
  "Subbed",
  "Dubbed",
  "Staffel",
  "Season",
  "Folge",
  "Episode",
  "Complete",
  "Komplett",
  "Batch",
  "\\d{3,4}p",
  "4K",
  "UHD",
  "HDR",
  "WEB(?:-?DL|-?Rip)?",
  "BluRay",
  "BDRip",
  "HDTV",
  "DVD(?:Rip)?",
  "REMUX",
  "[xh]\\.?26[45]",
  "HEVC",
  "AVC",
  "PROPER",
  "REPACK",
  "iNTERNAL",
].join("|");

const TV_REST_RE = new RegExp(`^(?:${TV_MARKER}|${YEAR}|${RELEASE_TAGS})${TOKEN_END}`, "iu");
const MOVIE_REST_RE = new RegExp(`^(?:${YEAR}|${RELEASE_TAGS})${TOKEN_END}`, "iu");

/**
 * Index in `title` right after the characters that make up the first
 * `targetCount` normalized characters. Same walk as the rename, so an
 * expanding character (German "ß" -> "ss") is counted correctly.
 */
function endOfNormalizedPrefix(title: string, targetCount: number, pack: LanguagePack): number {
  let matched = 0;
  let endIdx = 0;
  for (let i = 0; i < title.length; i++) {
    matched += normalizedCharContribution(title[i]!, pack);
    endIdx = i + 1;
    if (matched >= targetCount) break;
  }
  return endIdx;
}

/**
 * Whether a release name belongs to the searched series or film: it starts
 * with the expected title or one of its match variations, ending on a token
 * boundary, and what follows is a release marker (episode, season, year or a
 * release tag) or nothing at all.
 *
 * Used to drop the foreign hits of the variation text search. A spin-off that
 * merely shares the title prefix ("Title Rebirth S01E01") fails, because an
 * ordinary word follows the title; an unrelated series fails the prefix.
 *
 * Year-less variations of a "Title (YYYY)" item always count here, whatever
 * the rename's `matchWithoutYear` says: a release without the year is still
 * this series, and dropping real releases is worse than letting a same-named
 * series through for Sonarr to reject.
 */
export function belongsToSearchItem(
  title: string,
  item: BelongsSearchItem,
  pack: LanguagePack = getActiveLanguagePack(),
): boolean {
  const release = title.replace(LEADING_GROUP_RE, "");
  const normalizedRelease = normalizeForComparison(release, pack);
  if (!normalizedRelease) return false;

  const base = [item.expectedTitle, ...item.titleMatchVariations];
  const candidates = Array.from(
    new Set([...base, ...yearlessVariations(item.expectedTitle, base)]),
  );
  const expectedHasLetters = LETTER_RE.test(item.expectedTitle);
  const restRe = item.mediaType === "movie" ? MOVIE_REST_RE : TV_REST_RE;

  for (const candidate of candidates) {
    // A letter-less variation is residue of a non-Latin alias, see the rename.
    if (expectedHasLetters && !LETTER_RE.test(candidate)) continue;
    const normalizedCandidate = normalizeForComparison(candidate, pack);
    if (!normalizedCandidate || !normalizedRelease.startsWith(normalizedCandidate)) continue;

    let endIdx = endOfNormalizedPrefix(release, normalizedCandidate.length, pack);
    while (endIdx < release.length && CLOSING_DELIM_RE.test(release[endIdx]!)) endIdx++;
    const next = release[endIdx];
    if (next !== undefined && LETTER_OR_DIGIT_RE.test(next)) continue;

    const rest = release.slice(endIdx).replace(LEADING_SEPARATORS_RE, "");
    if (!rest || restRe.test(rest)) return true;
  }
  return false;
}
