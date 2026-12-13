import { describe, expect, it } from "vitest";
import { filterForeignItems } from "@/domain/xml";

const SERIES = {
  expectedTitle: "Realm of Ravens",
  titleMatchVariations: ["Realm of Ravens"],
  mediaType: "tv" as const,
  externalId: "900001",
};

function feed(items: string[], rssAttrs = ""): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"${rssAttrs}>
  <channel>
    ${items.join("\n    ")}
  </channel>
</rss>`;
}

function item(title: string, extra = ""): string {
  return `<item><title>${title}</title><category>5000</category>${extra}</item>`;
}

describe("filterForeignItems", () => {
  it("drops the spin-off and keeps the searched series", () => {
    const got = filterForeignItems(
      feed([
        item("Realm.of.Ravens.S01E01.GERMAN"),
        item("Realm.of.Ravens.Rebirth.S01E01.GERMAN"),
        item("Iron.Harbor.S01E01.GERMAN"),
      ]),
      SERIES,
    );
    expect(got.kept).toBe(1);
    expect(got.dropped).toEqual([
      "Realm.of.Ravens.Rebirth.S01E01.GERMAN",
      "Iron.Harbor.S01E01.GERMAN",
    ]);
    expect(got.xml).toContain("Realm.of.Ravens.S01E01.GERMAN");
    expect(got.xml).not.toContain("Rebirth");
    expect(got.xml).not.toContain("Iron.Harbor");
  });

  it("keeps an item whose indexer id equals the searched id, whatever its title", () => {
    const got = filterForeignItems(
      feed(
        [item("Raven.Realm.S01E01.GERMAN", '<newznab:attr name="tvdbid" value="900001"/>')],
        ' xmlns:newznab="x"',
      ),
      SERIES,
    );
    expect(got.dropped).toEqual([]);
  });

  it("drops an item whose indexer id is another series, even with a matching title", () => {
    const got = filterForeignItems(
      feed(
        [item("Realm.of.Ravens.S01E01.GERMAN", '<torznab:attr name="tvdbid" value="900002"/>')],
        ' xmlns:torznab="x"',
      ),
      SERIES,
    );
    expect(got.dropped).toEqual(["Realm.of.Ravens.S01E01.GERMAN"]);
  });

  it("treats tvdbid 0 as unknown and falls back to the title", () => {
    const got = filterForeignItems(
      feed(
        [
          item("Realm.of.Ravens.S01E01.GERMAN", '<newznab:attr name="tvdbid" value="0"/>'),
          item("Realm.of.Ravens.Rebirth.S01E01", '<newznab:attr name="tvdbid" value="0"/>'),
        ],
        ' xmlns:newznab="x"',
      ),
      SERIES,
    );
    expect(got.dropped).toEqual(["Realm.of.Ravens.Rebirth.S01E01"]);
  });

  it("checks tmdbid and imdb for a film", () => {
    const film = {
      expectedTitle: "Ember Steel Angel",
      titleMatchVariations: ["Ember Steel Angel"],
      mediaType: "movie" as const,
      externalId: "800003",
      imdbId: "tt7654322",
    };
    const got = filterForeignItems(
      feed(
        [
          item("Ember.Steel.Angel.2019.German", '<newznab:attr name="imdb" value="7654322"/>'),
          item("Ember.Steel.Angel.2019.German.DL", '<newznab:attr name="tmdbid" value="800004"/>'),
        ],
        ' xmlns:newznab="x"',
      ),
      film,
    );
    expect(got.dropped).toEqual(["Ember.Steel.Angel.2019.German.DL"]);
  });

  it("reads the torznab imdbid attribute for a film", () => {
    const film = {
      expectedTitle: "Ember Steel Angel",
      titleMatchVariations: ["Ember Steel Angel"],
      mediaType: "movie" as const,
      externalId: "800003",
      imdbId: "tt7654322",
    };
    const got = filterForeignItems(
      feed(
        [item("Ember.Steel.Angel.Rising.2019", '<torznab:attr name="imdbid" value="tt7654322"/>')],
        ' xmlns:torznab="x"',
      ),
      film,
    );
    expect(got.dropped).toEqual([]);
  });

  it("leaves a single remaining item as a valid feed", () => {
    const got = filterForeignItems(feed([item("Iron.Harbor.S01E01")]), SERIES);
    expect(got.kept).toBe(0);
    expect(got.xml).toContain("<channel>");
    expect(got.xml).not.toContain("<item>");
  });

  it("returns audio and book responses unchanged", () => {
    const xml = feed([item("Some Artist - Some Album")]);
    const got = filterForeignItems(xml, { ...SERIES, mediaType: "audio" });
    expect(got.xml).toBe(xml);
    expect(got.dropped).toEqual([]);
  });

  it("returns a feed without items and garbage unchanged", () => {
    const empty = feed([]);
    expect(filterForeignItems(empty, SERIES).xml).toBe(empty);
    expect(filterForeignItems("not xml at all", SERIES).xml).toBe("not xml at all");
  });
});
