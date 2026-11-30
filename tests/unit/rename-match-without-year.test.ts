import { describe, expect, it } from "vitest";
import { renameForMoviesAndTv } from "@/domain/matching/rename";

// Settings -> Renaming -> "Also match without the year" (issue #162). Sonarr
// keeps the year in a series' clean title, UmlautAdaptarrEX puts it into every
// match variation, so a release without a year was never rewritten.

const series = {
  expectedTitle: "Harbor Lights (2025)",
  titleMatchVariations: ["Harbor Lights 2025", "Harbor Lights (2025)"],
  year: 2025,
};

const on = { matchWithoutYear: true };

describe("renameForMoviesAndTv: matchWithoutYear", () => {
  it("is off when no option is passed, so the old behaviour is unchanged", () => {
    const r = renameForMoviesAndTv("Harbor.Lights.S02E07.GERMAN.DL.1080p.WEB.h264-GRP", series);
    expect(r.rewrittenTitle).toBeNull();
    expect(r.reason).toBe("no-match");
  });

  it("rewrites a release without a year to the title with its year", () => {
    const r = renameForMoviesAndTv(
      "Harbor.Lights.S02E07.GERMAN.DL.1080p.WEB.h264-GRP",
      series,
      undefined,
      on,
    );
    expect(r.rewrittenTitle).toBe("Harbor.Lights.(2025).S02E07.GERMAN.DL.1080p.WEB.h264-GRP");
  });

  it("still treats a release that carries the year as before", () => {
    const withYear = "Harbor.Lights.2025.S02E07.GERMAN.DL.1080p.WEB.h264-GRP";
    expect(renameForMoviesAndTv(withYear, series, undefined, on)).toEqual(
      renameForMoviesAndTv(withYear, series),
    );
  });

  it("keeps the year check for a release with a different year", () => {
    const r = renameForMoviesAndTv(
      "Harbor.Lights.1990.S01E01.GERMAN.DL.1080p.WEB.h264-GRP",
      series,
      undefined,
      on,
    );
    expect(r.rewrittenTitle).toBeNull();
    expect(r.reason).toBe("year-mismatch");
  });

  it("does nothing for an item whose title has no trailing year", () => {
    const item = { expectedTitle: "Harbor Lights", titleMatchVariations: ["Harbor Lights"], year: 2025 };
    expect(
      renameForMoviesAndTv("Harbor.Lights.S02E07.GERMAN.DL.1080p-GRP", item, undefined, on)
        .rewrittenTitle,
    ).toBeNull();
  });

  it("only cuts the item's own year, not a number that belongs to the title", () => {
    const item = {
      expectedTitle: "Nacht Zwei (2017)",
      titleMatchVariations: ["Nacht Zwei 2049 2017"],
      year: 2017,
    };
    // The generated variation loses 2017 only: "Nacht Zwei 2049" is a new
    // variation, "Nacht Zwei" is not.
    expect(
      renameForMoviesAndTv("Nacht.Zwei.S01E01.GERMAN-GRP", item, undefined, on).rewrittenTitle,
    ).toBeNull();
    expect(
      renameForMoviesAndTv("Nacht.Zwei.2049.S01E01.GERMAN-GRP", item, undefined, {
        ...on,
        yearGuard: false,
      }).rewrittenTitle,
    ).toBe("Nacht.Zwei.(2017).S01E01.GERMAN-GRP");
  });

  it("still declines an ambiguous film prefix without a season or year marker", () => {
    const film = {
      expectedTitle: "Sigrid (2025)",
      titleMatchVariations: ["Sigrid 2025"],
      year: 2025,
    };
    const r = renameForMoviesAndTv("Sigrid.GERMAN.1080p.WEB-GRP", film, undefined, on);
    expect(r.rewrittenTitle).toBeNull();
    expect(r.reason).toBe("ambiguous-prefix");
  });
});
