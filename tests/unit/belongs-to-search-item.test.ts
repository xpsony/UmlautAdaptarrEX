import { describe, expect, it } from "vitest";
import { belongsToSearchItem } from "@/domain/matching/belongs";

// Settings -> Search -> "Hide foreign hits of the text search". The variation
// fan-out searches by text, and the indexer answers with every release whose
// name starts with the words: spin-offs, unrelated series, anything.

const series = {
  expectedTitle: "Realm of Ravens",
  titleMatchVariations: ["Realm of Ravens", "Lied der Schwarzen Raben", "Die Bären von Nord"],
  mediaType: "tv" as const,
};

const film = {
  expectedTitle: "Ember: Steel Angel",
  titleMatchVariations: ["Ember Steel Angel", "Ember Stahlengel"],
  mediaType: "movie" as const,
};

describe("belongsToSearchItem: kept", () => {
  it.each([
    "Realm.of.Ravens.S01E01.GERMAN.DL.1080p.WEB.h264-GRP",
    "Realm.of.Ravens.S01.German.DL.1080p.WEB",
    "Realm.of.Ravens.1x01.German",
    "Realm.of.Ravens.E09.German",
    "[Grp] Realm of Ravens - 09 (1080p)",
    "[Grp] Realm.of.Ravens.009.German.1080p",
    "Realm.of.Ravens.2019.S01E01.German",
    "Realm of Ravens",
    "Realm.of.Ravens.German.DL.1080p.WEB",
    "Realm.of.Ravens.Staffel.1.German",
    "Realm.of.Ravens.COMPLETE.German",
    "Lied.der.Schwarzen.Raben.S01E01.GERMAN",
    "Die.Bären.von.Nord.S01E01.GERMAN",
    "Realm_of_Ravens_S01E01",
    "Realm of Ravens, S01E01 - Realm of Ravens",
    "[Grp] Realm of Ravens II - 05 (1080p)",
    "Realm of Ravens 2nd Season - 05",
    "[Grp][1080p] Realm of Ravens - 09",
    "Realm.of.Ravens.FRENCH.S01E01",
    "Realm of Ravens: S01E01",
    "Realm.of.Ravens.Ep.09",
    "Realm.of.Ravens.Staffel1.German",
  ])("%s", (title) => {
    expect(belongsToSearchItem(title, series)).toBe(true);
  });

  it("keeps a film followed by its year or a release tag", () => {
    expect(belongsToSearchItem("Ember.Steel.Angel.2019.German.1080p", film)).toBe(true);
    expect(belongsToSearchItem("Ember.Stahlengel.2019.German", film)).toBe(true);
    expect(belongsToSearchItem("Ember.Steel.Angel.German.DL.1080p", film)).toBe(true);
    for (const tag of [
      "3D",
      "IMAX",
      "EXTENDED",
      "UNRATED",
      "Directors.Cut",
      "Remastered",
      "UNCUT",
    ]) {
      expect(belongsToSearchItem(`Ember.Steel.Angel.${tag}.2019.German`, film)).toBe(true);
    }
  });
});

describe("belongsToSearchItem: dropped", () => {
  it.each([
    "Realm.of.Ravens.Rebirth.S01E01.1080p.WEB",
    "Realm of Ravens Rebirth S01E01 A Beating Drum 1080p",
    "Iron.Harbor.S01E01.1080p.WEB",
    "Realm.of.Ravensburg.S01E01",
    "Realm.of.Ravens.Original.Sin.S01E01",
    "The.Realm.of.Ravens.S01E01",
    "[Grp] Iron Harbor - 09 (1080p)",
  ])("%s", (title) => {
    expect(belongsToSearchItem(title, series)).toBe(false);
  });

  it("drops a film that only shares the title prefix", () => {
    expect(belongsToSearchItem("Ember.Steel.Angel.Reborn.2021.German", film)).toBe(false);
  });

  it("does not accept an episode marker as the end of a film title", () => {
    expect(belongsToSearchItem("Ember.Steel.Angel.S01E01.German", film)).toBe(false);
  });
});

describe("belongsToSearchItem: year in the title", () => {
  const dated = {
    expectedTitle: "Harbor Lights (2025)",
    titleMatchVariations: ["Harbor Lights 2025", "Harbor Lights (2025)"],
    mediaType: "tv" as const,
  };

  it("keeps the release with the year", () => {
    expect(belongsToSearchItem("Harbor.Lights.2025.S01E01.German", dated)).toBe(true);
  });

  it("keeps a release without the year: it is still this series", () => {
    expect(belongsToSearchItem("Harbor.Lights.S01E01.German", dated)).toBe(true);
  });

  it("drops the spin-off of a series with the year in its title", () => {
    expect(belongsToSearchItem("Harbor.Lights.New.Tide.S01E01.German", dated)).toBe(false);
  });
});
