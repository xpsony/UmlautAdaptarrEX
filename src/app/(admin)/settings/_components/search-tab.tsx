"use client";

import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldHint } from "@/components/ui/field-hint";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  SearchBehaviourFields,
  type SearchBehaviourValues,
} from "@/components/search-behaviour-fields";
import { SaveBar } from "./save-bar";
import { IndexerVariationCard } from "./indexer-variation-card";
import { SEARCH_DEFAULTS } from "../_lib/settings-types";
import { SettingsSchema } from "@/schemas/settings";
import type { SearchForm, SearchFormOutput } from "../_lib/settings-types";

interface SearchTabProps {
  form: SearchForm;
  onSave: (data: SearchFormOutput) => void;
  saving: boolean;
}

const HIDE_FOREIGN_HITS_DEFAULT = SettingsSchema.parse({}).searchHideForeignHits;

export function SearchTab({ form, onSave, saving }: SearchTabProps) {
  const t = useTranslations("settings");
  const tb = useTranslations("searchBehaviour");
  // `watch()` rather than per-field Controllers: SearchBehaviourFields takes a
  // plain value/onChange pair so the wizard can reuse it with local state.
  //
  // The form is a partial schema, so every field is undefined until the
  // settings query resolves. Filling in the schema-derived defaults keeps the
  // switches and number inputs controlled from the first render.
  const watched = form.watch();
  const values: SearchBehaviourValues = {
    onDemandLookup: watched.onDemandLookup ?? SEARCH_DEFAULTS.onDemandLookup,
    tvVariationSearch: watched.tvVariationSearch ?? SEARCH_DEFAULTS.tvVariationSearch,
    movieVariationSearch: watched.movieVariationSearch ?? SEARCH_DEFAULTS.movieVariationSearch,
    audioVariationSearch: watched.audioVariationSearch ?? SEARCH_DEFAULTS.audioVariationSearch,
    bookVariationSearch: watched.bookVariationSearch ?? SEARCH_DEFAULTS.bookVariationSearch,
    tvMaxTitleVariations: watched.tvMaxTitleVariations ?? SEARCH_DEFAULTS.tvMaxTitleVariations,
    movieMaxTitleVariations:
      watched.movieMaxTitleVariations ?? SEARCH_DEFAULTS.movieMaxTitleVariations,
    audioMaxTitleVariations:
      watched.audioMaxTitleVariations ?? SEARCH_DEFAULTS.audioMaxTitleVariations,
    bookMaxTitleVariations:
      watched.bookMaxTitleVariations ?? SEARCH_DEFAULTS.bookMaxTitleVariations,
    syncIntervalMinutes: watched.syncIntervalMinutes ?? SEARCH_DEFAULTS.syncIntervalMinutes,
    fullSyncIntervalHours: watched.fullSyncIntervalHours ?? SEARCH_DEFAULTS.fullSyncIntervalHours,
  };

  // Settings-tab only: the setup wizard keeps the default, so this switch is
  // not part of the shared SearchBehaviourFields.
  const hideForeignHits = watched.searchHideForeignHits ?? HIDE_FOREIGN_HITS_DEFAULT;

  const onChange = <K extends keyof SearchBehaviourValues>(
    key: K,
    value: SearchBehaviourValues[K],
  ): void => {
    // RHF's setValue generics cannot express "this key accepts this value
    // type" for a caller-side generic K. The SearchBehaviourValues signature
    // above is what actually keeps callers honest; this only bridges the gap.
    form.setValue(key, value as never, { shouldDirty: true });
  };

  return (
    <div className="space-y-6">
      <form id="search-form" onSubmit={form.handleSubmit(onSave)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Search className="h-4 w-4" />
              {t("section.search")}
            </CardTitle>
            <CardDescription>{t("section.searchHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <SearchBehaviourFields values={values} onChange={onChange} />
              <div className="space-y-2.5 rounded-md border p-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Label htmlFor="searchHideForeignHits" className="text-sm font-medium">
                        {tb("hideForeignHits.label")}
                      </Label>
                      <FieldHint text={tb("hideForeignHits.hint")} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {tb("hideForeignHits.description")}
                    </p>
                  </div>
                  <Switch
                    id="searchHideForeignHits"
                    checked={hideForeignHits}
                    onCheckedChange={(v) =>
                      form.setValue("searchHideForeignHits", v, { shouldDirty: true })
                    }
                    aria-label={tb("hideForeignHits.label")}
                  />
                </div>
                <div className="rounded-md bg-muted/50 p-2.5 text-xs text-muted-foreground">
                  <p>{tb("hideForeignHits.example")}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <SaveBar form="search-form" pending={saving} dirty={form.formState.isDirty} />
      </form>
      {/* Outside the form: its controls save on their own and must neither
          submit the form nor mark it dirty. */}
      <IndexerVariationCard global={values} />
    </div>
  );
}
