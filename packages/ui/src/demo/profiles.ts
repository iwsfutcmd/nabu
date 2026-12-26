/**
 * The orthography profiles the demo needs, read at build time: each is two files (ADR 0193), Katantra's of the
 * orthography and Nabu's in /profiles, which Vite inlines as YAML. The schema tests validate these same files.
 */
import { joinProfile } from "@nabu/core";
import type { OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import apcOrthography from "../../../katantra/languages/apc/orthographies/apc-Arab.standard.yaml?raw";
import faOrthography from "../../../katantra/languages/fa/orthographies/fa-Arab.standard.yaml?raw";
import grcOrthography from "../../../katantra/languages/grc/orthographies/grc-Grek.polytonic.yaml?raw";
import hboOrthography from "../../../katantra/languages/hbo/orthographies/hbo-Hebr.tiberian.yaml?raw";
import lzhOrthography from "../../../katantra/languages/lzh/orthographies/lzh-Hant.standard.yaml?raw";
import tokLatnOrthography from "../../../katantra/languages/tok/orthographies/tok-Latn.standard.yaml?raw";
import tokSitelenPonaOrthography from "../../../katantra/languages/tok/orthographies/tok-Qaap.sitelen-pona.yaml?raw";
import uzOrthography from "../../../katantra/languages/uz/orthographies/uz-Latn.standard.yaml?raw";
import yueOrthography from "../../../katantra/languages/yue/orthographies/yue-Hant-HK.standard.yaml?raw";
import apc from "../../../../profiles/apc-Arab.standard.yaml?raw";
import fa from "../../../../profiles/fa-Arab.standard.yaml?raw";
import grc from "../../../../profiles/grc-Grek.polytonic.yaml?raw";
import hbo from "../../../../profiles/hbo-Hebr.tiberian.yaml?raw";
import lzh from "../../../../profiles/lzh-Hant.standard.yaml?raw";
import tokLatn from "../../../../profiles/tok-Latn.standard.yaml?raw";
import tokSitelenPona from "../../../../profiles/tok-Qaap.sitelen-pona.yaml?raw";
import uz from "../../../../profiles/uz-Latn.standard.yaml?raw";
import yue from "../../../../profiles/yue-Hant-HK.standard.yaml?raw";

const read = (source: string): Readonly<Record<string, unknown>> => parse(source) as Readonly<Record<string, unknown>>;

const profiles: readonly OrthographyProfile[] = [
  [faOrthography, fa],
  [yueOrthography, yue],
  [uzOrthography, uz],
  [apcOrthography, apc],
  [lzhOrthography, lzh],
  [hboOrthography, hbo],
  [tokLatnOrthography, tokLatn],
  [tokSitelenPonaOrthography, tokSitelenPona],
  [grcOrthography, grc],
].map(([orthography = "", own = ""]) => {
  const joined = joinProfile(read(orthography), read(own));
  if (!joined.ok) throw new Error(joined.error);
  return joined.value;
});

export const DEMO_ORTHOGRAPHIES: ReadonlyMap<string, OrthographyProfile> = new Map(profiles.map((p) => [p.id, p]));
