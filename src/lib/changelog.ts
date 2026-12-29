export type ChangelogItemType = "feature" | "improvement" | "fix";

export interface ChangelogItem {
  type: ChangelogItemType;
  text: string;
}

export interface ChangelogEntry {
  /** Free-form version label, also used as the localStorage key for "seen" state. */
  version: string;
  /** ISO date YYYY-MM-DD. */
  date: string;
  /** Highlight on the all-news page (e.g. major releases). */
  highlight?: boolean;
  title: string;
  description?: string;
  items: ChangelogItem[];
}

/**
 * Newest entry first. Append new releases to the top of the array.
 * The first entry's `version` drives the auto-popup dialog.
 */
export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.7.0",
    date: "2026-12-29",
    title: "1.7.0: live logs work behind a reverse proxy",
    description:
      "A minor release. The live logs work behind an HTTPS reverse proxy without extra configuration, and Lidarr searches get their title variations again with indexers that use their own audio categories. Thanks to MrMcDaddy and Tom-Furrer for the reports. Plus the dependency updates.",
    items: [
      {
        type: "improvement",
        text: "The live logs use the same address as the Web UI. Before, the Logs page connected to the API port, which fails behind Traefik, nginx or Caddy with HTTPS. One reverse-proxy route to the Web UI port is now enough, and a remapped Web UI port works too. The README has an example for nginx. Thanks to MrMcDaddy for the report and to agebreakco-prog for the analysis.",
      },
      {
        type: "fix",
        text: "Lidarr searches get their title variations again when the indexer has its own audio categories. Prowlarr then sends the audiobook category 3130 along with the search, and UmlautAdaptarrEX looked for a book only. It now looks for the album when no book matches. Thanks to Tom-Furrer for the report, the analysis and the suggested fix.",
      },
    ],
  },
  {
    version: "1.6.0",
    date: "2026-12-13",
    title: "1.6.0: searches show only the series or film you searched for",
    description:
      "A minor release. A search no longer lists spin-offs and other series or films that only share the first words of the title, and none of them is bound to the searched series by id anymore. Thanks to Xopez and aparillox for the reports. Plus the dependency updates. One database migration runs automatically on first start.",
    items: [
      {
        type: "improvement",
        text: "New switch, Settings → Search → “Hide foreign hits of the text search”, on by default. Besides the search by id, UmlautAdaptarrEX also searches by title text, and indexers answer that with every release starting with the same words, e.g. “Realm.of.Ravens.Rebirth.S01E01” in a search for “Realm of Ravens”. Such hits are now dropped: a hit of the text search stays only when an episode, a season, a year or a release tag such as German or 1080p follows the title. The answer to the search by id is never filtered. Thanks to Xopez and aparillox.",
      },
      {
        type: "improvement",
        text: "The “:latest” image is only rebuilt when there are security patches. Before, the security rebuild pushed a new “:latest” every 2 days, so Watchtower, Unraid and similar tools reported an update every 2 days without a release. The image now also installs pending Debian package updates. Thanks to Tom-Furrer for the suggestion (#178).",
      },
      {
        type: "fix",
        text: "“Attach external ids” no longer stamps the searched id on releases of other series and films. Sonarr and Radarr bind a release by that id before they read its title, so a spin-off’s episode could be accepted as the searched episode without any rejection. Ids now go only to releases whose title was recognised as the searched title. Thanks to Xopez and aparillox.",
      },
      {
        type: "fix",
        text: "A client that gives up on a slow search no longer crashes UmlautAdaptarrEX. When Prowlarr or Sonarr closed the connection before the search finished, writing the late response to it restarted the whole process, and every indexer looked broken for a while. Errors in the log now also show their message and stack trace. Thanks to Tom-Furrer for the report (#182).",
      },
    ],
  },
  {
    version: "1.5.2",
    date: "2026-11-30",
    title:
      "1.5.2: releases without a year are renamed, and music releases stop landing on the wrong album",
    description:
      "A patch release. Series with the year in their Sonarr title are now renamed even when the release has no year, which was blocking the automatic import. Plus two fixes for music and audiobook libraries and the weekly dependency updates. One database migration runs automatically on first start. Thanks to LuckyAid for the pull request and the fixes.",
    items: [
      {
        type: "improvement",
        text: "Releases without a year are renamed for series and films that carry the year in their title, e.g. “Harbor.Lights.S02E07…” for “Harbor Lights (2025)”. Sonarr expects the year in the title, and without a rewrite it matched such releases by id and blocked the automatic import. A new switch under Settings → Renaming, “Also match without the year”, is on by default; a release with a different year is still refused. Thanks to Tom-Furrer for the report and the analysis (#162).",
      },
      {
        type: "fix",
        text: "An album whose title is the start of the artist’s name no longer takes over the artist’s other releases. Before, an album “Vex” by “Vex Harbor” was found in every release of that artist, so any of them could be renamed to it. Audio releases are now looked up by artist and album together. Thanks to LuckyAid for the pull request and the fix (#160).",
      },
      {
        type: "fix",
        text: "Author and title only match as whole words, so a short name is no longer found in the middle of an unrelated word (“Rage” in “Outrageous”). No re-sync is needed: the next sync builds the new lookup keys on its own. Thanks to LuckyAid for the pull request and the fix (#168).",
      },
    ],
  },
  {
    version: "1.5.1",
    date: "2026-11-01",
    title: "1.5.1: self-titled albums no longer rename every release of the artist",
    description:
      "A patch release with one fix. An album whose title is the artist name in a different spelling of upper and lower case was not recognised as self-titled, so the bare artist name was used to match releases - and every release of that artist was rewritten to that one album. Thanks to LuckyAid for the pull request and the fix.",
    items: [
      {
        type: "fix",
        text: "A self-titled album is recognised regardless of upper and lower case, so “GROLLT!” by “Grollt!” is handled like an exact match. Before, the artist name stayed in the album’s match list and matched every release of that artist, so any of their releases could be renamed to that album. The artist is only removed as a whole word, so an album like “VEXILLUM” by “Vex” keeps its title. No re-sync is needed: the next sync rewrites the affected albums on its own. Thanks to LuckyAid for the pull request and the fix (#159).",
      },
    ],
  },
  {
    version: "1.5.0",
    date: "2026-10-25",
    highlight: true,
    title: "1.5.0: Listenarr for audiobooks, variation search per media type and per indexer",
    description:
      "The biggest update since 1.4.0. Listenarr joins as a fifth *Arr, so audiobook libraries get the same umlaut and German-title treatment as series, films, music and books. The variation search can now be tuned per media type and per indexer, so indexers with tight limits stop using up requests on variations. Plus a round of fixes and a dependency refresh. Four database migrations run automatically on first start, and existing installations keep their current behaviour. 1.4.1 was never released; its changes are part of this release.",
    items: [
      {
        type: "feature",
        text: "Listenarr support: your audiobook library is synced, searches are fanned out over the spelling variations, and results are rewritten to “Author - Title”. It reuses the book media type, so the German umlaut plugin and the renaming options apply unchanged. A search that arrives without a category (Listenarr's indexer categories are optional) is still recognised as a book search, and one audiobook is found both under Listenarr's “Title Author Series” and under Readarr's “Title Author” spelling.",
      },
      {
        type: "feature",
        text: "Readarr and Listenarr instances can also search without the author (Arr instances → edit, off by default): the spelling variations of the title alone are searched too, for indexers that list books and audiobooks without the author. They count towards the books & audiobooks cap. A hit without the author in the release name is found but not renamed.",
      },
      {
        type: "feature",
        text: "Series, films, music, and books & audiobooks each have their own variation-search switch and their own “At most variations” cap (Settings → Search and the setup wizard). Music and books used to follow the film switch, and one cap applied to everything. Existing installations keep their values: both new switches start from the film switch, and the current cap is copied into all four.",
      },
      {
        type: "feature",
        text: "Variation search per indexer: under Settings → Search → Variation search per indexer, every indexer can get its own switches and caps per media type, for example to leave a free-tier indexer out of the variation search for films. Without a custom setting an indexer follows the global values. Changes take effect immediately.",
      },
      {
        type: "improvement",
        text: "Listenarr instances are added by hand under Arr instances → Add instance. Prowlarr has no Listenarr application type, so the setup wizard cannot discover one. If you registered Listenarr in Prowlarr as a Readarr application and imported it in the wizard, it was stored as Readarr and syncs nothing: delete it and add it again as type Listenarr.",
      },
      {
        type: "improvement",
        text: "The indexer patch list shows indexers that still hang on another proxy, such as the old UmlautAdaptarr, and can take that proxy's tag off them during the patch. Thanks to luckyaid for the report and the idea for removing the tag.",
      },
      {
        type: "improvement",
        text: "A 403 on the direct indexer URL now logs a hint when the indexer key or the old “_” placeholder was used instead of the UmlautAdaptarrEX API key.",
      },
      {
        type: "improvement",
        text: "Dependency refresh: Next.js 16.4.3, React 19.3.1, Fastify 5.12.7, Zod 4.6.7, undici 8.12 and others.",
      },
      {
        type: "fix",
        text: "Saving a Settings tab no longer resets the settings on the other tabs to their defaults, and no longer fails with 409 when UMLAUTADAPTARREX_PROXY_PORT is set to anything but 5006. If settings on other tabs changed back unexpectedly after a save on 1.4.x, check and re-enter them once. Thanks to Blacks-Army for the report (#152).",
      },
      {
        type: "fix",
        text: "An indexer error sent as HTTP 200 (“Request limit reached”, rejected API key) no longer triggers the variation search, and a limit hit partway through the variations stops the remaining ones and returns the results collected so far. Thanks to luckyaid for the report.",
      },
      {
        type: "fix",
        text: "Lidarr text searches for albums with umlauts find their album again, so the variations are searched for music too. The next sync rewrites the album keys on its own. Thanks to luckyaid for the report.",
      },
      {
        type: "fix",
        text: "Patching indexers in Prowlarr no longer skips an indexer that is at its daily limit, and the setup wizard names every indexer whose patch failed. Thanks to luckyaid for both reports.",
      },
    ],
  },
  {
    version: "1.4.0",
    date: "2026-09-06",
    highlight: true,
    title: "1.4.0: German titles for films, a 10-minute sync & the new Library browser",
    description:
      "The biggest release since the rewrite, and it changes both halves of the product. What gets searched: German title variations are now used for films as well, the whole search fan-out is configurable, the sync cadence drops from one pass every 12 hours to a 10-minute quick sync plus a daily full one, and a title nobody has synced yet is resolved while its search is still in flight. What you can see and fix: a new Library page finally makes the synced titles visible and lets you correct individual mismatches with manual overrides, all list pages gain sorting, deep-linkable filters, detail views and CSV export, and renaming plus search behaviour each get their own settings tab. Plus the reported case where the German title never reached the indexers, two renaming bugs, faster searches on large libraries, and a full accessibility & translation pass.",
    items: [
      {
        type: "feature",
        text: "German title variations are now searched for films too. Until now only series were searched with their German titles, so a German film release that the indexer only lists under its German name was never found. Series and films are separate switches (Settings → Search), both on by default. New: “Maximum German variations per search”, default 1, replacing a hard-coded 10 - your literal search term and the original title are always searched on top and are never dropped by the cap, and 0 means no German variations at all. If your indexer enforces a tight request limit, leave the cap where it is or switch the film search off again; raise it if you want broader coverage.",
      },
      {
        type: "feature",
        text: "The sync intervals are configurable, and the default cadence is much shorter. Instead of one full sync every 12 hours there is now a quick sync every 10 minutes plus a full sync every 24 hours. The quick sync only processes what actually changed - additions, removals and titles your *Arr renamed - and when nothing changed it writes nothing and calls no title provider, which is what makes a 10-minute cadence affordable. The full sync is still the pass that re-queries every provider, so it is the one that picks up German titles which appeared upstream later. Three presets: Recommended (10 min / 24 h), Frugal (60 min / 24 h) and Like 1.x (quick sync off / 12 h). “Sync now” is always a full sync.",
      },
      {
        type: "feature",
        text: "A title nobody synced yet is now resolved while its search is still in flight. When a search arrives for a tvdbid, tmdbid or imdbid that isn't in the cache, UmlautAdaptarrEX asks your Sonarr or Radarr about that one title and uses the answer for that very request. This is the case a shorter sync interval cannot fix: a request in Jellyseerr or Overseerr makes Radarr create the movie and search for it in the same second. The lookup runs in parallel with the indexer request and is capped at 5 seconds, so it adds no waiting time - a timeout or an unreachable *Arr leaves the response exactly as it would have been before. Searches carrying only an imdbid need a TMDB key, because the id has to be mapped first.",
      },
      {
        type: "feature",
        text: "New “Search” tab in Settings and a new “Search behaviour” step in the setup wizard hold the six controls for all of the above. Every option says what it does, shows a worked example and names its cost, in German, English, Swedish and French - the variation example is not prose but the spellings the generator actually produces, pinned by a test.",
      },
      {
        type: "feature",
        text: "New Library page: browse every synced title (original ↔ resolved German title, all search variations) across all instances, with search, filters (instance, media type, missing German title) and pagination. This data previously lived only in the logs.",
      },
      {
        type: "feature",
        text: "Manual title overrides: fix a single mismatched title straight from the Library detail view. Overrides apply to all instances, survive re-syncs and item removal, and search variations recompute immediately - no more clearing the whole title cache for one bad match. Removing an override restores the provider title.",
      },
      {
        type: "feature",
        text: "Sortable columns on request history, rename history, sync runs and the library - and filters, page and sorting now live in the URL, so reload, back button and deep links reproduce exactly the view you had.",
      },
      {
        type: "feature",
        text: "Sync runs: server-side pagination with free-text search and a status filter - the old 200-run display cap is gone. (Also fixed: the “Successful” filter option never matched anything.)",
      },
      {
        type: "feature",
        text: "Row detail views for request history and sync runs: click any row to see the full query string, complete error messages and per-provider counters; an open sheet live-updates while a sync is running.",
      },
      {
        type: "feature",
        text: "CSV export for request and rename history - respects the current filter and sorting, Excel-safe (UTF-8 BOM so umlauts survive, spreadsheet formula injection neutralized), capped at 10,000 rows.",
      },
      {
        type: "feature",
        text: "Instances list: per-row “Test connection” and “Sync now” actions. Connection tests now run through a server-side endpoint, so instance API keys no longer round-trip through the browser.",
      },
      {
        type: "feature",
        text: "Request history and rename history paginate through all stored entries (page size 25/50/100/250) with server-side search across the whole retained period - previously search only covered the newest rows. The new “History retention (days)” setting (Settings → Advanced, default 30, 1–365) cleans up old entries automatically every 6 hours. Thanks to Tom-Furrer for reporting the search limitation (#115).",
      },
      {
        type: "feature",
        text: "New toggle “Forward the *Arr's User-Agent” (Settings → Advanced): sends Sonarr/Radarr/Lidarr/Readarr's User-Agent to the indexer verbatim instead of ours. Off by default, so the indexer sees only UmlautAdaptarrEX and no version fingerprint of your *Arr - turn it on if an indexer only accepts known client User-Agents or rate-limits by them. This replaces the previous behaviour, which always sent both concatenated (“Sonarr/4.0.0 UmlautAdaptarrEX/2.0”) - a value that identified neither client and could defeat exactly those allow-lists.",
      },
      {
        type: "feature",
        text: 'Renaming is now configurable under Settings → Renaming, with a worked before/after example on each switch so you can see what it does. Two new options: “Strip unwelcome characters” removes : ? * " < > | / \\ from the inserted title (scene releases never carry them, and Sonarr/Radarr parse the result more reliably), and “Attach external ids” adds tvdbid / tmdbid / imdb as newznab attributes so the *Arr can match a release without parsing its title. Four more switches expose the safety rules UmlautAdaptarrEX added on top of the old .NET version (year check, ambiguous prefix, release tags, legacy suffix cut), with presets for “Like the old Umlautadaptarr” and “Recommended values”. Changes apply from the next search - no restart, no re-sync.',
      },
      {
        type: "improvement",
        text: "Indexers whose API cannot be corrected are greyed out in the Prowlarr patch dialog. The correction hooks into the Newznab/Torznab interface; an indexer that speaks the tracker's own API instead (in Prowlarr the definition-driven Cardigann ones and the native tracker clients) has no such interface, and routing it through the proxy did not just fail to correct anything - it broke the indexer, because Prowlarr saw a 404 and disabled it. Those are now reported as not patchable, with the implementation named in the tooltip, and are never tagged. An indexer that already carries the proxy tag stays clickable so you can take the tag off, and an implementation Prowlarr does not report stays selectable.",
      },
      {
        type: "improvement",
        text: "Sync-run history is cleaned up. Those rows were never purged - unnoticeable at two runs a day, not at the new cadence. They now fall under the existing “History retention (days)” setting, alongside request and rename history.",
      },
      {
        type: "improvement",
        text: "Settings tabs are now independent forms: editing one tab no longer lights up the save button on the others, saves send only the fields of that tab, and the browser warns before closing with unsaved changes. Switching the UI language no longer reloads the page - and no longer discards unsaved edits.",
      },
      {
        type: "improvement",
        text: "Faster and more predictable searches on large libraries: match variations are pre-computed instead of re-normalized on every request, variation fan-out per search is capped by the new “Maximum German variations per search” setting (default 1) with a total deadline at 75% of the configured indexer timeout (your literal query and the canonical title are always searched), and the Prowlarr proxy timeouts now scale with that setting instead of a hardcoded 30s - no more Sonarr/Radarr timeouts on title-alias-heavy items.",
      },
      {
        type: "improvement",
        text: "Robustness: first-sync title-cache writes are batched (~4× fewer database commits), new composite indexes speed up filtered history/log views, a corrupt cache row no longer prevents startup, and a failed status write no longer loses a completed sync result.",
      },
      {
        type: "improvement",
        text: "Accessibility & translations: complete French and Swedish UI coverage (25 missing strings translated), skip-to-content link, screen-reader labels for navigation, charts and per-instance switches, keyboard- and touch-reachable error details, and live-log streaming now reconnects automatically after a connection drop.",
      },
      {
        type: "improvement",
        text: "The User-Agent now follows the running version instead of the hard-coded “UmlautAdaptarrEX/2.0” - a string that had been wrong ever since the 2.0 rewrite shipped as 1.x. The field in Settings → Advanced became an optional override: leave it empty and it stays correct across updates by itself, with the automatic value shown as the field's placeholder. If you never customised it, this update switches you to automatic.",
      },
      {
        type: "improvement",
        text: "Three settings are now on for every installation, not just fresh ones: “Strip unwelcome characters”, “Attach external ids” (Settings → Renaming) and “Search German variations: films” (Settings → Search). They were meant as recommended defaults for new installs, which would have left most installations on the worse of the two settings for no reason other than history. All three stay switches - if you want the old behaviour, turn them off and it applies from the next search. Note that the film variation search is the one that costs indexer requests. If you ran a 1.4.0 prerelease and had switched one of them off on purpose, switch it off again: nothing records why a switch was off, so the migration cannot tell “never opted in” from “deliberately disabled”.",
      },
      {
        type: "improvement",
        text: "The language plugins now tell you what they cost: only enable a language you actually consume. Each extra plugin adds search variations and therefore one more indexer request per search - and since the total per search is capped, an unused language can push genuinely useful queries (including German ones) out of the budget. On top of that, TheTVDB needs one more request per title per language on every sync. TMDB returns all languages in a single call and does not scale with the plugin count.",
      },
      {
        type: "fix",
        text: "A batch of silent-failure fixes: failed list or settings loads now show an error with a retry button instead of pretending to be empty, enabling/disabling an instance reports errors instead of silently snapping back, and the setup wizard shows field validation errors instead of doing nothing on an invalid submit.",
      },
      {
        type: "fix",
        text: 'The version under About is trustworthy again. Images built from source showed an empty version, and the automatic :latest security rebuild (every 2 days) changed the displayed string to something like 1.3.0-881f830 although the code was identical to the release. Both now show the plain release version. Note that if About still shows an older version after an update, the container was not replaced: "docker compose pull" only downloads the image, "docker compose up -d" recreates the container from it. Thanks to Tom-Furrer for the report (#86).',
      },
      {
        type: "fix",
        text: "No more spurious FST_CSRF_MISSING_SECRET 403 warnings in the logs: the CSRF cookie could expire before the login session (e.g. after a browser restart), making the next action fail with a 403. CSRF cookies now live exactly as long as the session, and CSRF rejections are logged at debug level instead of warn. Thanks to Tom-Furrer for the report (#87).",
      },
      {
        type: "fix",
        text: "German titles that existed only as an alias were never actually searched. If Sonarr holds a German production under its English TVDB title, the German name often only shows up in the alias list - and aliases were used to rewrite the indexer response, never to query the indexer. So only the English title went out and nothing was found, while a series whose German title came back as a proper translation worked fine. Three causes fixed: TheTVDB is now also asked for the extended record (embedded name translations, and the primary name when the original language proves it is German), Sonarr's own alternate titles are merged with the provider aliases instead of being discarded, and when no German title resolves at all, up to three Latin-script aliases are searched as well.",
      },
      {
        type: "fix",
        text: "TRUST_PROXY no longer accepts a hop count. Fastify disabled hop-count trust because it cannot validate the immediate peer, which would let a client reaching the app directly spoof X-Forwarded-* headers. A numeric value now trusts nothing and logs a warning at startup telling you to use “loopback” (the default) or a comma-separated list of trusted CIDRs/IPs instead. Only relevant if you set the variable yourself.",
      },
      {
        type: "fix",
        text: "A release was renamed even though it already carried the right title, and the rewrite pushed brackets into the name - reported for a numbered sequel whose title has a parenthesised subtitle. No separate German title exists for such a title, so the provider hands back the English one, brackets included; the variation generator strips them, which made the variation a different string from the stored title while naming the very same title, so the “nothing to rename here” check missed it and the rewrite put the brackets back into a scene name that was already correct. A rewrite is now declined when it would change nothing but punctuation. This also ends the cosmetic “Title.Sub.Title” → “Title:.Sub.Title” renames. Umlaut renames are unaffected - that check compares letters and digits only, on purpose.",
      },
      {
        type: "fix",
        text: "An unrelated release could be renamed onto a numbered sequel. Alias lists routinely carry a title in Japanese, Chinese, Korean or Cyrillic; for a numbered sequel, cleaning such an alias stripped every letter and left the bare sequel number behind. That numeral was stored as a match variation and, as a prefix match, claimed every unrelated release starting with the same digit whose year fell inside the year check's tolerance. Such residues are no longer generated, and the matching engine additionally ignores any variation without a single letter - so libraries that have not re-synced yet are protected too. Titles that genuinely consist of digits only keep their variations.",
      },
      {
        type: "fix",
        text: "The worked example for “Preserve release tags” (Settings → Renaming) showed a before/after in which nothing actually changed. It now uses an item whose title really differs from the release, so the 3D that the check preserves is visible.",
      },
    ],
  },
  {
    version: "1.3.0",
    date: "2026-07-26",
    title: "1.3.0: Headless mode - run without the Web UI to save memory",
    description:
      "Adds an optional headless mode for lean, UI-less deployments: setting UMLAUTADAPTARREX_HEADLESS=1 runs the container without the Next.js Web UI (and without the self-forking supervisor) as a single process. Also fixes saving the settings when the proxy port is pinned by an environment variable, and a punctuation glitch in renamed titles. Headless is opt-in and off by default, so existing installs are unaffected. No database changes.",
    items: [
      {
        type: "feature",
        text: "Headless mode (UMLAUTADAPTARREX_HEADLESS=1): run without the Next.js Web UI and without the self-forking supervisor - a single Node process (Fastify + TCP proxy). In Docker tests a minimally-configured container dropped from ~160 MiB (over 200 MiB with the Web UI open) to ~115 MiB headless, roughly a third / ~50–90 MB less depending on config. Only works for an already-configured instance (the setup wizard still runs exclusively in the Web UI); the container refuses to boot headless against an unconfigured database with an explanatory error. When enabled, the Web UI port (default 5007) can be dropped from the compose port mapping.",
      },
      {
        type: "improvement",
        text: "Dependency refresh: the whole stack bumped to current - Prisma 7.9, Next.js 16.2.11, React 19.2.8, argon2 0.45.1, nanoid 6, undici 8.9, recharts 3.10, lucide-react 1.26, next-intl 4.13.4, plus the Radix UI set and the dev tooling (ESLint 10.8, Prettier 3.9.6, Playwright 1.62). Dependabot now waits 3 days before proposing a freshly-published release.",
      },
      {
        type: "fix",
        text: "Settings can be saved again when the proxy port is pinned by UMLAUTADAPTARREX_PROXY_PORT: saving from any settings tab failed with a conflict error, because the form sent the read-only, environment-managed port value back to the server. The field is now left out of the request, and an unchanged value is accepted as a no-op. Setting a different port while the environment variable is active is still refused - it would have no effect anyway.",
      },
      {
        type: "fix",
        text: 'Renamed titles no longer pick up a stray bracket: when the matching title alias had no parentheses but the release name did (e.g. alias "Chronicles of Time 2005" vs. release Chronicles.of.Time.(2005).S08E08…), the closing bracket was duplicated into the result - Chronicles.of.Time.(2005).).S08E08…. Affects movie/series and book/audiobook renaming.',
      },
    ],
  },
  {
    version: "1.2.5",
    date: "2026-07-10",
    title: "1.2.5: Maintenance - dependency refresh & automatic security rebuilds",
    description:
      "A maintenance release: all dependencies and the build toolchain refreshed, CI and the dev container moved to Node 26 (the production image already ran Node 26), and the published Docker :latest image is now automatically rebuilt every 2 days to pick up OS security patches between releases. No database changes.",
    items: [
      {
        type: "improvement",
        text: "The published Docker :latest image is now automatically rebuilt every 2 days with a fresh base image and OS packages, so it picks up Debian/Node security patches without waiting for a new release.",
      },
      {
        type: "improvement",
        text: "Dependency refresh: all packages bumped to their latest patch/minor - pnpm 11.11.0, Fastify 5.10.0, Next.js 16.2.10, recharts 3.9.2, lucide-react 1.24.0, undici 8.7.0, the Radix UI set, plus dev tooling (ESLint, Vitest, Vite, Prettier, tsx, Playwright). No known vulnerabilities in the shipped runtime dependencies.",
      },
      {
        type: "improvement",
        text: "Tooling: CI and the dev container now run on Node 26 (matching the production image) and the GitHub Actions were bumped; Dependabot dependency PRs now target the dev branch and auto-merge after CI.",
      },
    ],
  },
  {
    version: "1.2.4",
    date: "2026-06-21",
    title: "1.2.4: Stability & hardening - providers, proxy and matching fixes",
    description:
      "A stability and hardening release: title-provider syncs and the supervisor no longer hang on stalled connections, the indexer proxy and the admin/setup endpoints are hardened, and several title-matching and Web UI bugs are fixed. No database changes.",
    items: [
      {
        type: "improvement",
        text: "TVDB: concurrent lookups now share a single login instead of each firing its own, removing redundant logins and a token-refresh race that could drop titles during a large sync.",
      },
      {
        type: "improvement",
        text: "Indexer proxy hardening: the plain-HTTP relay path now only allows ports 80/443 (matching the HTTPS-CONNECT path), cleans up its sockets and adds an idle timeout - closing an SSRF / open-relay gap and a socket leak.",
      },
      {
        type: "improvement",
        text: "Security: the unauthenticated setup-status endpoint is now rate-limited and no longer discloses the Prowlarr host or proxy username once setup is complete (the API key was never exposed). The Prowlarr admin actions (preview/import/test/save) are now rate-limited too.",
      },
      {
        type: "improvement",
        text: 'Lower database load on large installs: the session last-used timestamp is now updated at most once every 5 minutes instead of on every request, and "Recheck missing titles" scans the cache in bounded batches instead of loading the whole table into memory at once. Request-history entries also cap the stored domain/query length.',
      },
      {
        type: "improvement",
        text: "Security: added a Content-Security-Policy header, and generated passwords now use only cryptographically-secure randomness (no weak fallback, no character bias). Secret-mask detection was tightened so a real stored secret is never mistaken for the mask, while Prowlarr's asterisk masking is still recognized.",
      },
      {
        type: "fix",
        text: "Operation-mode descriptions now show the actually-configured ports: the mode texts in the setup wizard and Settings → Operation mode no longer hard-code 5005/5006 but use the resolved ports (UMLAUTADAPTARREX_*_PORT override > stored/default). Thanks to xopez (github.com/xopez) for reporting (#30).",
      },
      {
        type: "fix",
        text: "Title-provider syncs are more reliable: TVDB, pcjones and TMDB requests now have timeouts, so a single unresponsive provider can no longer hang a sync indefinitely.",
      },
      {
        type: "fix",
        text: "A failing title provider is now skipped so the remaining providers still contribute, instead of one error aborting the whole lookup chain mid-sync.",
      },
      {
        type: "fix",
        text: 'Title matching: titles containing tabs or line breaks are no longer collapsed into a single word, and leading articles (Der/Die/Das/The/…) are now stripped regardless of capitalization, so lowercase titles produce the same search variations. Readarr external-ID titles now strip the configured language\'s articles, not just English "the".',
      },
      {
        type: "fix",
        text: "Startup and restart are more robust: a failed database migration launch now reports an error instead of hanging the boot forever, and a Web UI process that ignores the shutdown signal is now force-stopped so the Web UI port can no longer get stuck on restart. The admin Restart now waits for its response to be sent before tearing down.",
      },
      {
        type: "fix",
        text: "Web UI: fixed a race when closing the Prowlarr-import dialog while it was still loading, a double-submit window on import, and live-log rows shifting/flickering as new lines arrive. The dashboard and instances pages now show a clear error with a retry button when a request fails, instead of looking empty.",
      },
    ],
  },
  {
    version: "1.2.3",
    date: "2026-06-06",
    title: "1.2.3: TrueNAS app & unprivileged (non-root) container startup",
    description:
      "UmlautAdaptarrEX is now available as a TrueNAS Community app, and the container can run fully unprivileged. root is used only for the one-time /data ownership fix and the app process never runs as root. No database changes.",
    items: [
      {
        type: "feature",
        text: 'UmlautAdaptarrEX is now available in the TrueNAS app catalog - search for "UmlautAdaptarrEX" under Apps → Discover Apps to install. The app is maintained by xopez (github.com/xopez), many thanks.',
      },
      {
        type: "improvement",
        text: "The image can now be started directly as a non-root user (docker run --user, a compose user: entry, Kubernetes runAsUser, or the TrueNAS app's run_as field). In that case the entrypoint skips the chown/gosu step and runs directly under the given UID/GID, so the container no longer needs the CHOWN/SETUID/SETGID capabilities or root, provided the /data volume is already owned by that UID/GID.",
      },
      {
        type: "improvement",
        text: "Security: when the container does start as root (the default), root is used only for the one-time chown of /data; the entrypoint then drops to PUID:PGID via gosu before launching the app, so the application process never runs as root. Fully backward-compatible with the existing root-by-default setup.",
      },
    ],
  },
  {
    version: "1.2.2",
    date: "2026-06-05",
    title: "1.2.2: Proxmox LXC installer, ports in the UI & setup fixes",
    description:
      "Adds a one-line Proxmox LXC installer, surfaces the actual service ports in the UI, and fixes API proxying and the setup flow behind Docker NAT. No manual migration needed beyond applying the new database migration on start.",
    items: [
      {
        type: "feature",
        text: "New Proxmox VE community-script installer: a one-line command creates an LXC container, installs UmlautAdaptarrEX and prompts for the service ports during setup. Still in development and not yet fully tested, see the README before using it.",
      },
      {
        type: "feature",
        text: "Settings → Advanced now shows the active Fastify API port and Web UI port read-only alongside the editable proxy port, so you can see the actually bound ports without inspecting the environment.",
      },
      {
        type: "improvement",
        text: "The what's-new dialog is now tracked per admin account in the database instead of per browser. Each user sees it exactly once and, after confirming, it stays dismissed across browsers and devices until a newer release ships.",
      },
      {
        type: "improvement",
        text: "Service ports are now read only from the branded UMLAUTADAPTARREX_LEGACYAPI_PORT / UMLAUTADAPTARREX_WEBUI_PORT / UMLAUTADAPTARREX_PROXY_PORT variables. The legacy PORT and WEB_PORT fallbacks (still accepted in 1.2.1) have been removed; the compose files and .env.example already use the branded names.",
      },
      {
        type: "improvement",
        text: "Security hardening: the /api/auth/me session check is now rate-limited per IP",
      },
      {
        type: "improvement",
        text: "Dependencies updated to their latest patch/minor releases (Next.js 16.2.7, React 19.2.7, TanStack Query 5.101, plus dev tooling). No behaviour changes; pnpm audit reports no known vulnerabilities.",
      },
      {
        type: "fix",
        text: "The Web UI now reverse-proxies /api/* at runtime instead of baking the API port into the build. A custom UMLAUTADAPTARREX_LEGACYAPI_PORT no longer left /api/health and the *Arr icons failing with ECONNREFUSED, and the *Arr icons are no longer redirected to /setup during the wizard.",
      },
      {
        type: "fix",
        text: "First-run setup behind Docker NAT works again: the pre-setup instance test no longer hard-blocks private/LAN targets by default but follows the SSRF-strict toggle, so connecting to Sonarr/Radarr on the same LAN succeeds out of the box (strict mode still restores loopback-only for cloud or multi-tenant operators).",
      },
    ],
  },
  {
    version: "1.2.1",
    date: "2026-06-02",
    title: "1.2.1: Configurable service ports via environment variables",
    description:
      "You can now set all three service ports before the first start through environment variables, so Docker users can avoid host port clashes without editing the app. No database changes.",
    items: [
      {
        type: "feature",
        text: "New environment variables UMLAUTADAPTARREX_LEGACYAPI_PORT (Fastify API + legacy indexer API + log stream, default 5005), UMLAUTADAPTARREX_WEBUI_PORT (Web UI, default 5007) and UMLAUTADAPTARREX_PROXY_PORT (Prowlarr indexer proxy, default 5006). The compose files and .env.example pick these up so a single value moves both the container bind port and the published host port. The existing PORT and WEB_PORT variables keep working as fallbacks.",
      },
      {
        type: "improvement",
        text: "When UMLAUTADAPTARREX_PROXY_PORT is set it overrides the stored proxy port at every start, and the proxy-port field under Settings, Advanced is shown read-only with a hint so the value cannot drift out of sync. The live-log view and the proxy URL advertised to Prowlarr both follow the configured ports automatically.",
      },
    ],
  },
  {
    version: "1.2.0",
    date: "2026-06-02",
    title: "1.2.0: Prowlarr indexer patching, dependency refresh & Docker healthcheck fix",
    description:
      "Adds a dialog to patch your Prowlarr indexers for UmlautAdaptarrEX, plus a dependency refresh and a container healthcheck fix. No database changes.",
    items: [
      {
        type: "feature",
        text: 'New Prowlarr indexer-patch dialog: lists your Prowlarr indexers and lets you select which ones to patch for UmlautAdaptarrEX. Patching tags the indexer with "umlautadaptarrex" and switches its Prowlarr base URL from https:// to http:// so requests flow through the local proxy and titles get rewritten; de-selecting reverts both. Available in the setup wizard and any time under Settings → Prowlarr. The dialog explains why the switch is needed and that the connection to the indexer itself stays HTTPS, so no unencrypted traffic leaves your system.',
      },
      {
        type: "improvement",
        text: "Refreshed all dependencies to their latest versions, including next-intl, react-hook-form, lucide-react and the build tooling (ESLint, Vitest, Vite, tsx, concurrently). Typecheck, lint, the full test suite and the production build all pass on the updated versions.",
      },
      {
        type: "fix",
        text: "Fixed the Docker container healthcheck so it reliably probes /api/health and discards the response body instead of depending on wget's --spider mode, which behaves inconsistently across some BusyBox builds.",
      },
      {
        type: "fix",
        text: "Running the app without Docker (pnpm prod) now starts correctly: the supervisor finds the Next.js standalone server on bare-metal installs and assembles its static assets next to it on boot, so no manual copy step is needed.",
      },
    ],
  },
  {
    version: "1.1.1",
    date: "2026-05-25",
    title: "1.1.1: Lidarr/Readarr sync fix",
    description:
      "Restores the Lidarr and Readarr sync against libraries that contain albums or books with identical titles across different artists/authors, and lets Lidarr/Readarr-only setups sync without a title provider configured.",
    items: [
      {
        type: "improvement",
        text: "Sync persistence is hardened against duplicate items in a single fetch: duplicates are dropped with a warning instead of aborting a 50-item chunk transaction.",
      },
      {
        type: "fix",
        text: "Lidarr and Readarr sync no longer crashes with a unique-constraint error when the library has albums or books sharing a title across different artists or authors (Greatest Hits, Live, Best Of, Self-Titled, …). The cache key now combines artist and album (Lidarr) or book and author (Readarr) so identical titles from different artists/authors can no longer collide.",
      },
      {
        type: "fix",
        text: 'Music and book searches via the legacy indexer route now find the cached library row again. Previously the lookup was effectively dead because Prowlarr sends "artist album" / "book author" as the query, but the row was stored under just the album/book title.',
      },
      {
        type: "fix",
        text: "Setups with only Lidarr and/or Readarr instances enabled can now sync without a title provider configured. Sonarr/Radarr still require a provider as before.",
      },
    ],
  },
  {
    version: "1.1.0",
    date: "2026-05-25",
    title: "1.1.0: Hardening, sync performance & maintenance release",
    description:
      "Security hardening for admin auth and secret handling, a major sync performance upgrade that parallelises instance syncs and title-provider lookups, more resilient title providers and sync scheduler, TVDB credentials configurable in the UI, plus a dependency refresh.",
    items: [
      {
        type: "feature",
        text: "TVDB API key and subscriber PIN can now be configured both in the setup wizard and on the admin settings page. Credentials are stored masked, can be tested live before saving, and use the same reusable secret-field UI as TMDB.",
      },
      {
        type: "improvement",
        text: "Sync is now parallelised end-to-end: enabled Sonarr/Radarr/Lidarr/Readarr instances sync concurrently, Lidarr/Readarr fetch albums/books in parallel batches, and TMDB/TVDB bulk lookups run in batches at safe rate limits (TMDB 20 req/s, TVDB 10 req/s) instead of one request at a time. Large libraries sync several times faster.",
      },
      {
        type: "improvement",
        text: "Title-provider rate limiter rewritten to be safe under parallelism: concurrent lookups no longer race past the configured request interval, so the new bulk batching stays comfortably below TMDB's and TVDB's request budgets.",
      },
      {
        type: "improvement",
        text: "Sync writes go to the database in small chunks instead of one giant transaction, so concurrent instance syncs interleave on SQLite and a mid-sync interruption keeps most of the progress.",
      },
      {
        type: "improvement",
        text: "TMDB bulk lookups use Promise.allSettled so a single failing ID no longer aborts the batch; TVDB has a retry guard against 401 token-refresh loops; rate limiter clamps negative Retry-After values.",
      },
      {
        type: "improvement",
        text: "Sync scheduler has a watchdog that detects stuck runs and unblocks the queue instead of waiting forever.",
      },
      {
        type: "improvement",
        text: "Refreshed third-party dependencies (React Query, react-hook-form, Tailwind, undici, ws, fast-xml-parser, lru-cache and others) to their latest minor and patch versions.",
      },
      {
        type: "improvement",
        text: "Upgraded build tooling (pnpm 11.3.0, ESLint 10, Vitest 4.1.7, Playwright 1.60, tsx 4.22.3) and pinned the React version in the ESLint config.",
      },
      {
        type: "improvement",
        text: "Docker image rebuilds faster thanks to a reworked Dockerfile with better layer caching and refreshed base image references. The build context also includes the pnpm workspace file so the install step no longer fails inside the image.",
      },
      {
        type: "fix",
        text: "Admin login now rotates the session ID, runs a constant-time check for unknown users, awaits the CSRF gate before the route handler runs, and forces Secure cookies on any HTTPS request.",
      },
      {
        type: "fix",
        text: "API keys, passwords and Prowlarr secrets are now redacted from logs (including the live log stream and legacy-route logs) and masked in admin responses; the /api/health endpoint no longer exposes process uptime.",
      },
      {
        type: "fix",
        text: "Setup wizard handles concurrent completions, rejects unknown plugin IDs up-front and no longer issues outbound probes (Prowlarr connect) before authentication is in place.",
      },
      {
        type: "fix",
        text: "Added explicit Buffer type annotations to socket data handlers in the TCP proxy tests so the suite passes under stricter TypeScript settings.",
      },
    ],
  },
  {
    version: "1.0.0",
    date: "2026-05-08",
    highlight: true,
    title: "UmlautAdaptarrEX 1.0: First public release",
    description:
      "Full rewrite of the .NET predecessor on Next.js + Fastify + Prisma with a web UI, Prowlarr integration and multi-language support.",
    items: [
      {
        type: "feature",
        text: "New admin web UI: dashboard with live KPIs, request and rename charts, sync history, live log viewer, and searchable request/rename history pages.",
      },
      {
        type: "feature",
        text: "First-run setup wizard with Prowlarr import: Sonarr, Radarr, Lidarr and Readarr are auto-discovered and pulled in.",
      },
      {
        type: "feature",
        text: "HTTP proxy on port 5006 with Basic Auth, no per-tracker indexer entries required anymore.",
      },
      {
        type: "feature",
        text: '"Install in Prowlarr" button: creates the indexer-proxy entry and a tag automatically in Prowlarr.',
      },
      {
        type: "feature",
        text: "Operation-mode switch: proxy only (5006), legacy indexer API only (5005), or both at the same time.",
      },
      {
        type: "feature",
        text: "Plugin system for language-specific title variants, with built-in plugins for German, Swedish and French.",
      },
      {
        type: "feature",
        text: "Multi-language UI in German, English, Swedish and French.",
      },
      {
        type: "feature",
        text: "Persistent history pages: requests, renames and sync runs are stored in the database, searchable and filterable.",
      },
      {
        type: "feature",
        text: "Application API key and proxy password can be regenerated from the UI.",
      },
      {
        type: "improvement",
        text: "TMDB provider as fallback to the pcjones Title API for multi-language coverage.",
      },
      {
        type: "improvement",
        text: "Indexer rate limiter with dynamic backoff (Retry-After), protects free-tier indexers and avoids 429s.",
      },
      {
        type: "improvement",
        text: "Session-based admin auth with CSRF protection; sensitive fields (API keys, passwords) are auto-redacted in logs.",
      },
      {
        type: "improvement",
        text: "Database-backed title cache: provider responses are reused so syncs only query unknown titles.",
      },
    ],
  },
];

export function latestChangelog(): ChangelogEntry | null {
  return CHANGELOG[0] ?? null;
}

/**
 * Returns the entries newer than `lastSeenVersion` (newest first).
 * If the version is unknown (e.g. user upgraded across many releases or the
 * stored value is stale), only the latest entry is returned to avoid
 * dumping the entire history.
 */
export function unseenSince(lastSeenVersion: string | null | undefined): ChangelogEntry[] {
  if (!lastSeenVersion) return [];
  const idx = CHANGELOG.findIndex((e) => e.version === lastSeenVersion);
  if (idx === -1) {
    const latest = latestChangelog();
    return latest ? [latest] : [];
  }
  return CHANGELOG.slice(0, idx);
}
