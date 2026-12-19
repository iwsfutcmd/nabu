"""Phase 2 fixture courses: each builds with no errors, and shows what it is there to show."""

from __future__ import annotations

import unicodedata
from collections import Counter
from pathlib import Path
from typing import Any, cast

import pytest
import regex
import yaml

from nabu.analyzers import analyzers_by_tool
from nabu.compiler import Diagnostics, load_profiles, write_bundle
from nabu.compiler.build import Compiled
from nabu.drills.rbnf import icu_version
from nabu.items import lexicon_json, unit_json

from .conftest import REQUIRE_TOOLS, ROOT, CoreCli, compiled_course

COURSES = ROOT / "courses"
PROFILES = load_profiles()
ANALYZERS = analyzers_by_tool()
ZWNJ = "\u200c"

# Warnings a course is known to raise, by (lint, surface). Anything else is a regression.
# PyCantonese reads the sentence-final particles 呀 and 嗎 as aa4 and maa5;
# the pinned aa3 and maa3 win.
# Pinned readings PyCantonese disagrees with, where the pinned one is the colloquial reading taught:
# the particles 呀/嗎, 名 meng2 (你叫咩名呀), 弟弟 dai4 dai2, 平 peng4 ("cheap").
EXPECTED_WARNINGS = {
    # wesel's command: the w-initial command stem leaves its joining carrier first (stage 4's
    # guard keeps the three cells out of the bundle; the rule is for the owner,
    # docs/rules-design.md "Stage 4 as built").
    "apc": {
        ("form.spelling-script", "\u0640وصل"),
        ("form.spelling-script", "\u0640وصلي"),
        ("form.spelling-script", "\u0640وصلوا"),
    },
    "yue": {
        ("enrich.reading-mismatch", "呀"),
        ("enrich.reading-mismatch", "嗎"),
        ("enrich.reading-mismatch", "名"),
        ("enrich.reading-mismatch", "弟弟"),
        ("enrich.reading-mismatch", "平"),
        # The native-speaker pass (2026-11): demonstrative 呢 is ni1 (PyCantonese: ne1), and the
        # colloquial changed tones of 女兒 ji2, 英文 / 中文 man2.
        ("enrich.reading-mismatch", "中文"),
        ("enrich.reading-mismatch", "女兒"),
        ("enrich.reading-mismatch", "英文"),
        ("enrich.reading-mismatch", "呢件"),
        ("enrich.reading-mismatch", "呢個"),
        ("enrich.reading-mismatch", "呢對"),
        ("enrich.reading-mismatch", "呢度"),
        ("enrich.reading-mismatch", "呢張"),
        ("enrich.reading-mismatch", "呢本"),
        ("enrich.reading-mismatch", "呢杯"),
        ("enrich.reading-mismatch", "呢條"),
        ("enrich.reading-mismatch", "呢碗"),
        ("enrich.reading-mismatch", "呢隻"),
        # The closed-first track (ADR 0162): readings M&Y give where PyCantonese reads another
        # word: 使 sai2 "need" (si2 "use"), 吓 haa5 (haa2), 會 wui5 "will" (wui6), 間 gaan1 the
        # classifier (haan4), 位 wai2 the classifier (wai6), 嗰 go2 (go3), 成日 seng4 (sing4),
        # 喂 wai2 on the phone (wai3),
        # and demonstrative 呢 ni1 (ne1).
        ("enrich.reading-mismatch", "使"),
        ("enrich.reading-mismatch", "吓"),
        ("enrich.reading-mismatch", "會"),
        ("enrich.reading-mismatch", "間"),
        ("enrich.reading-mismatch", "呢位"),
        ("enrich.reading-mismatch", "幾位"),
        ("enrich.reading-mismatch", "嗰個"),
        ("enrich.reading-mismatch", "嗰位"),
        ("enrich.reading-mismatch", "成日"),
        ("enrich.reading-mismatch", "喂"),
        ("enrich.reading-mismatch", "呢啲"),
        ("enrich.reading-mismatch", "呢架"),
        ("enrich.reading-mismatch", "呢間"),
    },
    "chg": {
        # For the course's author: yer/yär, yol/yul, suyi/süyi, šahargä/šaharǧa, tizigä.
        ("reading.inconsistent-pending", "یر"),
        ("reading.inconsistent-pending", "یول"),
        ("reading.inconsistent-pending", "سویی"),
        ("reading.inconsistent-pending", "شهرغه"),
        ("reading.inconsistent-pending", "تیزیغه"),
        # ḥaqqgä (s.18.30): Schluessel reads the dative after qq voiced; the rules give ḥaqqkä.
        ("form.reading", "lexeme:dargah-haqq+lexeme:dat chg-Latn/schluessel"),
    },
    "bar": {
        # An adjective's weak endings after der and 's and its feminine dative (#179): the
        # lexicon has them, but no lesson writes an adjective after der or in the dative yet, so
        # no gate can test them; nor does any sentence use def, the zero that brings der's
        # definiteness onto an adjective.
        ("gate.missing", "lexeme:fs|after.feats.Case=Dat;after.pos=ADJ (main)"),
        ("gate.missing", "lexeme:fs|after.feats.Case=Dat;after.pos=ADJ (closed-first)"),
        (
            "gate.missing",
            "lexeme:ms|after.feats.Case=Nom;after.feats.Definite=Def;after.pos=ADJ (main)",
        ),
        (
            "gate.missing",
            "lexeme:ms|after.feats.Case=Nom;after.feats.Definite=Def;after.pos=ADJ (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:ns|after.feats.Case=Acc,Nom;after.feats.Definite=Def;after.pos=ADJ (main)",
        ),
        (
            "gate.missing",
            "lexeme:ns|after.feats.Case=Acc,Nom;after.feats.Definite=Def;after.pos=ADJ"
            " (closed-first)",
        ),
        # The feminine dative of koan and the possessives (koaner, meiner) and the possessive's n
        # before an ending (meine, #252): no lesson writes either, and only one gate sentence a
        # track (Meine Kinder) writes the rule.
        ("gate.missing", "lexeme:fs|after.class=ein;after.feats.Case=Dat (main)"),
        ("gate.missing", "lexeme:fs|after.class=ein;after.feats.Case=Dat (closed-first)"),
        ("gate.missing", "rule:bar-poss-n|n (main)"),
        ("gate.missing", "rule:bar-poss-n|n (closed-first)"),
        ("track.closed-untaught", "closed-first never introduces the closed lexeme lexeme:def"),
    },
    "mnc": {
        # Gate targets no gate can test yet (ADR 0173): no noun takes -se, and -si only on the
        # two nouns the lessons write; -ke is one verb's (jeke) and -ko none; the closed-first
        # lessons write the -ro of ombi nowhere. They wait for lexicon entries or lessons.
        ("gate.missing", "lexeme:pl|after.class=pl-se (main)"),
        ("gate.missing", "lexeme:pl|after.class=pl-si (main)"),
        ("gate.missing", "lexeme:prf|after.class=ke (main)"),
        ("gate.missing", "lexeme:prf|after.class=ko (main)"),
        ("gate.missing", "lexeme:ipt|after.class=o (closed-first)"),
        ("gate.missing", "lexeme:pl|after.class=pl-se (closed-first)"),
        ("gate.missing", "lexeme:pl|after.class=pl-si (closed-first)"),
        ("gate.missing", "lexeme:prf|after.class=ke (closed-first)"),
        ("gate.missing", "lexeme:prf|after.class=ko (closed-first)"),
    },
    "hbo": {
        # Gate targets the pools cannot fill yet (#66, ADR 0173): atoms with no new host (every
        # word the paradigms take them on is written with them already), atoms closed-first's
        # lessons never write (energic, light-prep and pausal suffixes), suffix allomorphs no host
        # the course has takes, and one or two short of their own sentences. Listed on #66.
        ("gate.missing", "lexeme:ayin.whence (main)"),
        ("gate.missing", "lexeme:dir (closed-first)"),
        ("gate.missing", "lexeme:dir (main)"),
        ("gate.missing", "lexeme:du|else (closed-first)"),
        ("gate.missing", "lexeme:du|form=ـַ֫יִם (closed-first)"),
        ("gate.missing", "lexeme:du|form=ـַ֫יִם (main)"),
        ("gate.missing", "lexeme:et|before.with=lexeme:sfx-2mp (closed-first)"),
        ("gate.missing", "lexeme:et|form=אֹת (main)"),
        ("gate.missing", "lexeme:fp (closed-first)"),
        ("gate.missing", "lexeme:fs|after.class=fem-et (closed-first)"),
        ("gate.missing", "lexeme:fs|after.class=fem-et (main)"),
        ("gate.missing", "lexeme:fs|after.class=gentilic (closed-first)"),
        ("gate.missing", "lexeme:fs|after.class=gentilic (main)"),
        ("gate.missing", "lexeme:fs|form=ـָה (closed-first)"),
        ("gate.missing", "lexeme:fs|form=ـָה (main)"),
        ("gate.missing", "lexeme:halom (main)"),
        ("gate.missing", "lexeme:hinneh|before.with=lexeme:energic (closed-first)"),
        ("gate.missing", "lexeme:hinneh|before.with=lexeme:sfx-1cs (closed-first)"),
        ("gate.missing", "lexeme:hinneh|before.with=lexeme:sfx-1cs;context=pause (closed-first)"),
        ("gate.missing", "lexeme:hinneh|before.with=lexeme:sfx-1cs;context=pause (main)"),
        ("gate.missing", "lexeme:impv.long (main)"),
        ("gate.missing", "lexeme:kemo (main)"),
        ("gate.missing", "lexeme:ki (main)"),
        ("gate.missing", "lexeme:lemaan (closed-first)"),
        ("gate.missing", "lexeme:mah|before.nextWord;before.startsIn=[אר]* (closed-first)"),
        ("gate.missing", "lexeme:mah|before.nextWord;before.startsIn=[אר]* (main)"),
        ("gate.missing", "lexeme:mah|else (closed-first)"),
        ("gate.missing", "lexeme:mah|else (main)"),
        ("gate.missing", "lexeme:mah|form=מֶה (closed-first)"),
        ("gate.missing", "lexeme:mah|form=מֶה (main)"),
        ("gate.missing", "lexeme:min|before.with=lexeme:energic (closed-first)"),
        ("gate.missing", "lexeme:min|before.with=lexeme:energic (main)"),
        ("gate.missing", "lexeme:od (closed-first)"),
        ("gate.missing", "lexeme:perf-2fp (closed-first)"),
        ("gate.missing", "lexeme:pl|after.class=gentilic (closed-first)"),
        ("gate.missing", "lexeme:pl|after.class=gentilic (main)"),
        ("gate.missing", "lexeme:pl|after.class=plural-im (closed-first)"),
        ("gate.missing", "lexeme:pl|after.class=plural-im (main)"),
        ("gate.missing", "lexeme:pl|after.class=plural-only (closed-first)"),
        ("gate.missing", "lexeme:pl|after.class=plural-only (main)"),
        ("gate.missing", "lexeme:pl|after.class=plural-ot (closed-first)"),
        ("gate.missing", "lexeme:pl|after.class=plural-ot (main)"),
        ("gate.missing", "lexeme:sfx-1cp|after.class=light-prep (closed-first)"),
        ("gate.missing", "lexeme:sfx-1cp|else (closed-first)"),
        ("gate.missing", "lexeme:sfx-1cs|else (closed-first)"),
        ("gate.missing", "lexeme:sfx-1cs|form=נִ֤י (closed-first)"),
        ("gate.missing", "lexeme:sfx-1cs|form=נִי (closed-first)"),
        ("gate.missing", "lexeme:sfx-1cs|form=נִי (main)"),
        ("gate.missing", "lexeme:sfx-1cs|form=ـַנִ֤י (closed-first)"),
        ("gate.missing", "lexeme:sfx-1cs|form=ـַנִ֤י (main)"),
        (
            "gate.missing",
            "lexeme:sfx-2fs|after.class=construct-i;after.feats.Number=Sing (closed-first)",
        ),
        ("gate.missing", "lexeme:sfx-2fs|after.class=light-prep (closed-first)"),
        ("gate.missing", "lexeme:sfx-2fs|else (closed-first)"),
        ("gate.missing", "lexeme:sfx-2fs|else (main)"),
        ("gate.missing", "lexeme:sfx-2mp|after.class=light-prep (closed-first)"),
        ("gate.missing", "lexeme:sfx-2mp|after.class=light-prep (main)"),
        ("gate.missing", "lexeme:sfx-2mp|form=כֶם (closed-first)"),
        ("gate.missing", "lexeme:sfx-2mp|form=כֶם (main)"),
        (
            "gate.missing",
            "lexeme:sfx-2ms|after.class=construct-i;after.feats.Number=Sing (closed-first)",
        ),
        ("gate.missing", "lexeme:sfx-2ms|after.class=suffix-plene (closed-first)"),
        ("gate.missing", "lexeme:sfx-2ms|after.class=suffix-plene (main)"),
        ("gate.missing", "lexeme:sfx-2ms|after.endsIn=.{QAM} (closed-first)"),
        ("gate.missing", "lexeme:sfx-2ms|after.endsIn=.{QAM} (main)"),
        ("gate.missing", "lexeme:sfx-2ms|else (closed-first)"),
        ("gate.missing", "lexeme:sfx-3fs|after.endsIn={L}{SEG}י (closed-first)"),
        ("gate.missing", "lexeme:sfx-3fs|after.endsIn={L}{SEG}י (main)"),
        ("gate.missing", "lexeme:sfx-3fs|else (closed-first)"),
        ("gate.missing", "lexeme:sfx-3fs|else (main)"),
        ("gate.missing", "lexeme:sfx-3mp|after.class=light-prep (closed-first)"),
        ("gate.missing", "lexeme:sfx-3mp|after.endsIn={L}{TSE}י (closed-first)"),
        ("gate.missing", "lexeme:sfx-3mp|after.endsIn={L}{TSE}י (main)"),
        ("gate.missing", "lexeme:sfx-3mp|else (closed-first)"),
        (
            "gate.missing",
            "lexeme:sfx-3ms|after.class=construct-i;after.feats.Number=Sing (closed-first)",
        ),
        ("gate.missing", "lexeme:sfx-3ms|after.endsIn=.{SEG} (closed-first)"),
        ("gate.missing", "lexeme:sfx-3ms|after.endsIn=.{SEG} (main)"),
        ("gate.missing", "lexeme:sfx-3ms|after.endsIn={L}{FULL}י (closed-first)"),
        ("gate.missing", "lexeme:sfx-3ms|after.endsIn={L}{FULL}י (main)"),
        ("gate.missing", "lexeme:sfx-3ms|after.with=lexeme:energic (closed-first)"),
        ("gate.missing", "lexeme:sfx-3ms|form=ה֤וּ (closed-first)"),
        ("gate.missing", "lexeme:sfx-3ms|form=ـֵה֤וּ (closed-first)"),
        ("gate.missing", "lexeme:shnayim (closed-first)"),
        ("gate.missing", "lexeme:yahdav (main)"),
        ("gate.missing", "lexeme:yesh (closed-first)"),
        ("gate.missing", "rule:hbo-article|double (closed-first)"),
        ("gate.missing", "rule:hbo-article|he (main)"),
        ("gate.missing", "rule:hbo-article|qamets (closed-first)"),
        ("gate.missing", "rule:hbo-article|qamets (main)"),
        ("gate.missing", "rule:hbo-conjunction|he (main)"),
        ("gate.missing", "rule:hbo-construct|diphthong (closed-first)"),
        ("gate.missing", "rule:hbo-construct|dual (closed-first)"),
        ("gate.missing", "rule:hbo-construct|dual (main)"),
        ("gate.missing", "rule:hbo-construct|feminine (closed-first)"),
        ("gate.missing", "rule:hbo-construct|feminine (main)"),
        ("gate.missing", "rule:hbo-construct|hataf (closed-first)"),
        ("gate.missing", "rule:hbo-construct|hataf (main)"),
        ("gate.missing", "rule:hbo-construct|plural (closed-first)"),
        ("gate.missing", "rule:hbo-construct|plural (main)"),
        ("gate.missing", "rule:hbo-construct|pretonic (closed-first)"),
        ("gate.missing", "rule:hbo-construct|shewa (closed-first)"),
        ("gate.missing", "rule:hbo-construct|shewa (main)"),
        ("gate.missing", "rule:hbo-diphthong|suffix (closed-first)"),
        ("gate.missing", "rule:hbo-diphthong|suffix (main)"),
        ("gate.missing", "rule:hbo-directional|ending (closed-first)"),
        ("gate.missing", "rule:hbo-directional|ending (main)"),
        ("gate.missing", "rule:hbo-energic|nun (main)"),
        ("gate.missing", "rule:hbo-feminine-plural|plural (main)"),
        ("gate.missing", "rule:hbo-feminine-suffix|suffix (main)"),
        ("gate.missing", "rule:hbo-geminate|compensatory (closed-first)"),
        ("gate.missing", "rule:hbo-geminate|compensatory (main)"),
        ("gate.missing", "rule:hbo-geminate|noun (main)"),
        ("gate.missing", "rule:hbo-geminate|suffix (main)"),
        ("gate.missing", "rule:hbo-interrogative|guttural (closed-first)"),
        ("gate.missing", "rule:hbo-interrogative|guttural (main)"),
        ("gate.missing", "rule:hbo-maqaf|holem (closed-first)"),
        ("gate.missing", "rule:hbo-maqaf|holem (main)"),
        ("gate.missing", "rule:hbo-maqaf|proclitic (closed-first)"),
        ("gate.missing", "rule:hbo-maqaf|proclitic (main)"),
        ("gate.missing", "rule:hbo-maqaf|tsere (closed-first)"),
        ("gate.missing", "rule:hbo-maqaf|tsere (main)"),
        ("gate.missing", "rule:hbo-min|double (closed-first)"),
        ("gate.missing", "rule:hbo-min|double (main)"),
        ("gate.missing", "rule:hbo-pause|akh (main)"),
        ("gate.missing", "rule:hbo-pause|ekha (closed-first)"),
        ("gate.missing", "rule:hbo-pause|ekha (main)"),
        ("gate.missing", "rule:hbo-pause|lengthening (closed-first)"),
        ("gate.missing", "rule:hbo-pause|lengthening (main)"),
        ("gate.missing", "rule:hbo-pause|retract (closed-first)"),
        ("gate.missing", "rule:hbo-pause|retract (main)"),
        ("gate.missing", "rule:hbo-pause|segolate (main)"),
        ("gate.missing", "rule:hbo-plural-suffix|dual (closed-first)"),
        ("gate.missing", "rule:hbo-plural-suffix|dual (main)"),
        ("gate.missing", "rule:hbo-plural-suffix|plural (main)"),
        ("gate.missing", "rule:hbo-preposition|article (closed-first)"),
        ("gate.missing", "rule:hbo-preposition|article (main)"),
        ("gate.missing", "rule:hbo-preposition|hataf (main)"),
        ("gate.missing", "rule:hbo-preposition|shewa (closed-first)"),
        ("gate.missing", "rule:hbo-preposition|shewa (main)"),
        ("gate.missing", "rule:hbo-pretonic|lengthening (closed-first)"),
        ("gate.missing", "rule:hbo-pretonic|lengthening (main)"),
        ("gate.missing", "rule:hbo-quiescent-alef|prefix (closed-first)"),
        ("gate.missing", "rule:hbo-quiescent-alef|prefix (main)"),
        ("gate.missing", "rule:hbo-reduction|hataf (main)"),
        ("gate.missing", "rule:hbo-reduction|propretonic (main)"),
        ("gate.missing", "rule:hbo-reduction|segolate (closed-first)"),
        ("gate.missing", "rule:hbo-reduction|segolate (main)"),
        ("gate.missing", "rule:hbo-relative|double (closed-first)"),
        ("gate.missing", "rule:hbo-relative|double (main)"),
        ("gate.missing", "rule:hbo-segolate|plural (closed-first)"),
        ("gate.missing", "rule:hbo-segolate|plural (main)"),
        ("gate.missing", "rule:hbo-short-tsere|closed (main)"),
        ("gate.missing", "rule:hbo-short-tsere|suffix (closed-first)"),
        ("gate.missing", "rule:hbo-short-tsere|suffix (main)"),
        ("gate.missing", "spell:hbo-Hebr/tiberian|find=ֹ;after=[א-הז-ת][ּׁׂ]* (main)"),
        ("gate.missing", "spell:hbo-Hebr/tiberian|find=ֻ;after=[א-ת][ּׁׂ]* (closed-first)"),
    },
    "sk": {
        # Gate targets no gate sentence can test yet (#366): endings the track's lessons write on no
        # word, every host already written, no host taught, or a host with no natural line yet.
        ("gate.missing", "lexeme:1pl|after.class=athematic;after.feats.Tense=Pres (closed-first)"),
        ("gate.missing", "lexeme:1sg|after.class=athematic;after.feats.Tense=Pres (closed-first)"),
        ("gate.missing", "lexeme:1sg|after.class=zut;after.feats.Tense=Pres (closed-first)"),
        ("gate.missing", "lexeme:1sg|after.class=zut;after.feats.Tense=Pres (main)"),
        ("gate.missing", "lexeme:2pl|after.class=athematic;after.feats.Tense=Pres (main)"),
        ("gate.missing", "lexeme:2pl|form=ete (main)"),
        ("gate.missing", "lexeme:2pl|form=iete (closed-first)"),
        ("gate.missing", "lexeme:2pl|form=íte (main)"),
        ("gate.missing", "lexeme:2sg|after.class=zut;after.feats.Tense=Pres (closed-first)"),
        ("gate.missing", "lexeme:2sg|after.class=zut;after.feats.Tense=Pres (main)"),
        ("gate.missing", "lexeme:3pl|after.class=zut;after.feats.Tense=Pres (closed-first)"),
        ("gate.missing", "lexeme:3sg|after.class=athematic;after.feats.Tense=Pres (closed-first)"),
        ("gate.missing", "lexeme:3sg|after.class=zut;after.feats.Tense=Pres (closed-first)"),
        ("gate.missing", "lexeme:3sg|form=ie (closed-first)"),
        ("gate.missing", "lexeme:acc.pl|after.class=dva;after.feats.Gender=Masc (main)"),
        ("gate.missing", "lexeme:acc.pl|after.class=kost;after.own.Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:acc.pl|after.class=tri (closed-first)"),
        ("gate.missing", "lexeme:acc.pl|after.ends=+ý;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:acc.pl|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:acc.pl|after.endsIn=+[aä];after.own.Gender=Neut (main)"),
        ("gate.missing", "lexeme:acc.pl|form=e;Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:acc.pl|form=ia;Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:acc.pl|form=é (closed-first)"),
        ("gate.missing", "lexeme:acc.pl|form=ích;Gender=Masc (closed-first)"),
        (
            "gate.missing",
            "lexeme:acc.sg|after.class=pronominal-soft;after.feats.Animacy=Anim;"
            "after.feats.Gender=Masc (main)",
        ),
        ("gate.missing", "lexeme:acc.sg|after.ends=+á;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:acc.sg|after.ends=+ý;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:acc.sg|form=í;Gender=Masc (closed-first)"),
        ("gate.missing", "lexeme:cmp|after.pos=ADV (closed-first)"),
        ("gate.missing", "lexeme:dat.pl|after.class=pronominal-soft (main)"),
        ("gate.missing", "lexeme:dat.pl|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:dat.pl|after.endsIn=+[aä];after.own.Gender=Neut (main)"),
        ("gate.missing", "lexeme:dat.pl|after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:dat.pl|form=iam;Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:dat.pl|form=iam;Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:dat.pl|form=om (main)"),
        ("gate.missing", "lexeme:dat.pl|form=om;Gender=Masc (main)"),
        ("gate.missing", "lexeme:dat.pl|form=ím (closed-first)"),
        ("gate.missing", "lexeme:dat.pl|form=ím (main)"),
        ("gate.missing", "lexeme:dat.sg|after.ends=+ie;after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:dat.sg|after.ends=+á;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:dat.sg|after.ends=+ý;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:dat.sg|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:dat.sg|form=i;Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:dat.sg|form=iemu;Gender=Masc,Neut (closed-first)"),
        ("gate.missing", "lexeme:dat.sg|form=u;Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:gen.pl|after.class=pronominal-soft (closed-first)"),
        ("gate.missing", "lexeme:gen.pl|after.class=pronominal-soft (main)"),
        ("gate.missing", "lexeme:gen.pl|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:gen.pl|after.endsIn=+[aä];after.own.Gender=Neut (main)"),
        ("gate.missing", "lexeme:gen.pl|form=í;Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:gen.sg|after.class=kost;after.own.Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:gen.sg|after.ends=+ie;after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:gen.sg|after.ends=+á;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:gen.sg|after.ends=+ý;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:gen.sg|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:imp.1pl|after.ends=+ie+ť (closed-first)"),
        ("gate.missing", "lexeme:imp.1pl|after.ends=+ie+ť (main)"),
        ("gate.missing", "lexeme:imp.2pl|after.ends=+ie+ť (closed-first)"),
        ("gate.missing", "lexeme:imp.2pl|after.ends=+ie+ť (main)"),
        ("gate.missing", "lexeme:imp.2sg|after.ends=+ie+ť (closed-first)"),
        ("gate.missing", "lexeme:imp.2sg|after.ends=+ie+ť (main)"),
        ("gate.missing", "lexeme:ins.pl|after.ends=+ie;after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:ins.pl|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:ins.pl|after.endsIn=+[aä];after.own.Gender=Neut (main)"),
        ("gate.missing", "lexeme:ins.pl|form=ími (closed-first)"),
        ("gate.missing", "lexeme:ins.sg|after.ends=+ie;after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:ins.sg|after.ends=+á;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:ins.sg|after.ends=+ý;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:ins.sg|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:ins.sg|form=om;Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:loc.pl|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:loc.pl|after.endsIn=+[aä];after.own.Gender=Neut (main)"),
        ("gate.missing", "lexeme:loc.sg|after.ends=+e;after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:loc.sg|after.ends=+ie;after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:loc.sg|after.ends=+á;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:loc.sg|after.ends=+ý;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:loc.sg|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        (
            "gate.missing",
            "lexeme:loc.sg|after.endsIn={SOFT};after.own.Animacy=Inan;"
            "after.own.Gender=Masc (closed-first)",
        ),
        ("gate.missing", "lexeme:loc.sg|form=ej;Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:loc.sg|form=om;Gender=Masc,Neut (closed-first)"),
        ("gate.missing", "lexeme:nom.pl|after.class=kost;after.own.Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:nom.pl|after.class=kost;after.own.Gender=Fem (main)"),
        ("gate.missing", "lexeme:nom.pl|after.ends=+ý;after.pos=PROPN (closed-first)"),
        ("gate.missing", "lexeme:nom.pl|after.ends=+ý;after.pos=PROPN (main)"),
        ("gate.missing", "lexeme:nom.pl|after.endsIn=+[aä];after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:nom.pl|after.endsIn=+[aä];after.own.Gender=Neut (main)"),
        (
            "gate.missing",
            "lexeme:nom.pl|after.endsIn={SOFT};after.own.Animacy=Inan;"
            "after.own.Gender=Masc (closed-first)",
        ),
        ("gate.missing", "lexeme:nom.pl|form=aja;Gender=Masc (closed-first)"),
        ("gate.missing", "lexeme:nom.pl|form=e;Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:nom.pl|form=ia;Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:nom.pl|form=y (closed-first)"),
        ("gate.missing", "lexeme:nom.sg|form= (closed-first)"),
        ("gate.missing", "lexeme:nom.sg|form= (main)"),
        ("gate.missing", "lexeme:nom.sg|form=;Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:pass (closed-first)"),
        ("gate.missing", "lexeme:pass (main)"),
        ("gate.missing", "lexeme:sup|after.pos=ADV (closed-first)"),
        ("gate.missing", "lexeme:sup|after.pos=ADV (main)"),
        ("gate.missing", "rule:sk-comparative|k (closed-first)"),
        ("gate.missing", "rule:sk-comparative|k (main)"),
        ("gate.missing", "rule:sk-genitive-plural|i (closed-first)"),
        ("gate.missing", "rule:sk-genitive-plural|i (main)"),
        ("gate.missing", "rule:sk-noun-chlap|ins-pl-ami (closed-first)"),
        ("gate.missing", "rule:sk-noun-chlap|nom-pl-c (closed-first)"),
        ("gate.missing", "rule:sk-noun-chlap|nom-pl-c (main)"),
        ("gate.missing", "rule:sk-noun-chlap|nom-pl-ia (closed-first)"),
        ("gate.missing", "rule:sk-noun-chlap|nom-pl-ovia (closed-first)"),
        ("gate.missing", "rule:sk-noun-dub|stroj (main)"),
        ("gate.missing", "rule:sk-past|iel (closed-first)"),
        ("gate.missing", "rule:sk-past|ol (closed-first)"),
        ("gate.missing", "rule:sk-present-niest|root (main)"),
        ("gate.missing", "rule:sk-present-pracovat|uj (closed-first)"),
        ("gate.missing", "rule:sk-present-pracovat|uj (main)"),
        ("gate.missing", "rule:sk-rhythmic|diphthong (closed-first)"),
        ("gate.missing", "rule:sk-shortening|short (closed-first)"),
        ("gate.missing", "rule:sk-soft|ia (closed-first)"),
        ("gate.missing", "rule:sk-soft|j (closed-first)"),
    },
    "es": {
        # Gate targets no gate can test yet (ADR 0173): hay's five person zeros are askable but
        # no word writes them (#368); main's raising o-u has no untaught host left (#365).
        ("gate.missing", "lexeme:1pl|after.pos=VERB (main)"),
        ("gate.missing", "lexeme:1sg|after.pos=VERB (main)"),
        ("gate.missing", "lexeme:2sg|after.pos=VERB (main)"),
        ("gate.missing", "lexeme:3pl|after.pos=VERB (main)"),
        ("gate.missing", "lexeme:sg.verb|after.pos=VERB (main)"),
        ("gate.missing", "lexeme:1pl|after.pos=VERB (closed-first)"),
        ("gate.missing", "lexeme:1sg|after.pos=VERB (closed-first)"),
        ("gate.missing", "lexeme:2sg|after.pos=VERB (closed-first)"),
        ("gate.missing", "lexeme:3pl|after.pos=VERB (closed-first)"),
        ("gate.missing", "lexeme:sg.verb|after.pos=VERB (closed-first)"),
        ("gate.missing", "rule:es-raising|o-u (main)"),
    },
    "grc": {
        # Gate targets no gate can test yet (ADR 0173, #359): atoms no lesson on the track
        # writes, so the builder takes no gate line for them: #225's cells the lessons never
        # write (a neuter's nom/acc/voc, participle, subjunctive and aorist-2pl endings,
        # adjective cells no adjective is written in), τάς on main, and πατήρ's Acc,Nom Plur
        # accent cell.
        ("gate.missing", "lexeme:1pl|form=ωμεθᾰ (main)"),
        ("gate.missing", "lexeme:1pl|form=ωμεν (main)"),
        ("gate.missing", "lexeme:1sg|form=ωμαι (main)"),
        (
            "gate.missing",
            "lexeme:2pl|after.class=root-aorist;after.feats.Mood=Ind;after.feats.Tense=Past (main)",
        ),
        (
            "gate.missing",
            "lexeme:2pl|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB"
            ";base.ends=ομαι (main)",
        ),
        ("gate.missing", "lexeme:2pl|form=ᾰτε (main)"),
        ("gate.missing", "lexeme:3pl|form=ωνται (main)"),
        ("gate.missing", "lexeme:3pl|form=ωσῐ(ν) (main)"),
        ("gate.missing", "lexeme:3sg|form=ηται (main)"),
        ("gate.missing", "lexeme:3sg|form=ῃ (main)"),
        ("gate.missing", "lexeme:acc.pl|after.class=contracted;after.feats.Gender=Fem (main)"),
        ("gate.missing", "lexeme:acc.pl|after.class=contracted;after.feats.Gender=Masc (main)"),
        ("gate.missing", "lexeme:acc.pl|after.class=contracted;after.feats.Gender=Neut (main)"),
        ("gate.missing", "lexeme:acc.pl|after.class=sigma-stem;after.feats.Gender=Fem,Masc (main)"),
        ("gate.missing", "lexeme:acc.pl|after.class=sigma-stem;after.feats.Gender=Neut (main)"),
        ("gate.missing", "lexeme:acc.pl|after.class=two-ending;after.feats.Gender=Fem,Masc (main)"),
        (
            "gate.missing",
            "lexeme:acc.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:acc.pl|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        ("gate.missing", "lexeme:acc.pl|form=ᾱς;Gender=Fem (main)"),
        ("gate.missing", "lexeme:acc.sg|after.class=contracted;after.feats.Gender=Fem (main)"),
        (
            "gate.missing",
            "lexeme:acc.sg|after.class=contracted;after.feats.Gender=Masc,Neut (main)",
        ),
        ("gate.missing", "lexeme:acc.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc (main)"),
        ("gate.missing", "lexeme:acc.sg|after.class=sigma-stem;after.feats.Gender=Neut (main)"),
        (
            "gate.missing",
            "lexeme:acc.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:acc.sg|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        ("gate.missing", "lexeme:acc.sg|base.ends=ᾰ (main)"),
        ("gate.missing", "lexeme:dat.pl|after.class=contracted;after.feats.Gender=Fem (main)"),
        (
            "gate.missing",
            "lexeme:dat.pl|after.class=contracted;after.feats.Gender=Masc,Neut (main)",
        ),
        (
            "gate.missing",
            "lexeme:dat.pl|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut (main)",
        ),
        (
            "gate.missing",
            "lexeme:dat.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:dat.pl|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:dat.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:dat.sg|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:dir.pl|after.feats.Gender=Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        ("gate.missing", "lexeme:dir.sg|after.class=third-neuter (main)"),
        ("gate.missing", "lexeme:dir.sg|after.own.Gender=Neut (main)"),
        ("gate.missing", "lexeme:dir.sg|base.endsIn={OS}*ν (main)"),
        (
            "gate.missing",
            "lexeme:gen.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:gen.pl|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        ("gate.missing", "lexeme:gen.pl|form=ῶν;Gender=Fem,Masc,Neut (main)"),
        ("gate.missing", "lexeme:gen.sg|after.class=contracted;after.feats.Gender=Fem (main)"),
        (
            "gate.missing",
            "lexeme:gen.sg|after.class=contracted;after.feats.Gender=Masc,Neut (main)",
        ),
        (
            "gate.missing",
            "lexeme:gen.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut (main)",
        ),
        (
            "gate.missing",
            "lexeme:gen.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:gen.sg|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        ("gate.missing", "lexeme:nom.pl|after.class=contracted;after.feats.Gender=Neut (main)"),
        ("gate.missing", "lexeme:nom.pl|after.class=sigma-stem;after.feats.Gender=Neut (main)"),
        (
            "gate.missing",
            "lexeme:nom.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:nom.pl|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        ("gate.missing", "lexeme:nom.sg|after.class=contracted;after.feats.Gender=Neut (main)"),
        ("gate.missing", "lexeme:nom.sg|after.class=sigma-stem;after.feats.Gender=Neut (main)"),
        ("gate.missing", "lexeme:nom.sg|after.class=two-ending;after.feats.Gender=Fem,Masc (main)"),
        (
            "gate.missing",
            "lexeme:nom.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:nom.sg|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        ("gate.missing", "lexeme:nom.sg|base.ends=ᾰ (main)"),
        ("gate.missing", "lexeme:nom.sg|form=ης (main)"),
        ("gate.missing", "lexeme:nom.sg|form=ον;Gender=Neut (main)"),
        ("gate.missing", "lexeme:ptcp|after.pos=VERB;base.ends=ω (main)"),
        ("gate.missing", "lexeme:voc.sg|after.class=contracted;after.feats.Gender=Fem (main)"),
        ("gate.missing", "lexeme:voc.sg|after.class=contracted;after.feats.Gender=Masc (main)"),
        ("gate.missing", "lexeme:voc.sg|after.class=contracted;after.feats.Gender=Neut (main)"),
        ("gate.missing", "lexeme:voc.sg|after.class=pronominal;after.feats.Gender=Neut (main)"),
        ("gate.missing", "lexeme:voc.sg|after.class=sigma-name (main)"),
        (
            "gate.missing",
            "lexeme:voc.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut (main)",
        ),
        ("gate.missing", "lexeme:voc.sg|after.class=two-ending;after.feats.Gender=Fem,Masc (main)"),
        (
            "gate.missing",
            "lexeme:voc.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        (
            "gate.missing",
            "lexeme:voc.sg|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (main)",
        ),
        ("gate.missing", "lexeme:voc.sg|form=ε;Gender=Masc (main)"),
        ("gate.missing", "lexeme:voc.sg|form=η;Gender=Fem (main)"),
        ("gate.missing", "lexeme:voc.sg|form=ον;Gender=Neut (main)"),
        ("gate.missing", "rule:grc-accent|e-grade (main)"),
        ("gate.missing", "rule:grc-accent|oxytone (main)"),
        ("gate.missing", "rule:grc-accent|vocative (main)"),
        ("gate.missing", "rule:grc-attic-future|iz (main)"),
        ("gate.missing", "rule:grc-augment|elision (main)"),
        ("gate.missing", "rule:grc-contract-length|long (main)"),
        ("gate.missing", "rule:grc-contraction|a-o (main)"),
        ("gate.missing", "rule:grc-contraction|e-i (main)"),
        ("gate.missing", "rule:grc-third-stem|delta (main)"),
        ("gate.missing", "rule:grc-third-stem|e-grade (main)"),
        ("gate.missing", "rule:grc-third-stem|es (main)"),
        ("gate.missing", "rule:grc-third-stem|mat (main)"),
        ("gate.missing", "rule:grc-third-stem|short (main)"),
        ("gate.missing", "lexeme:1pl|form=ωμεθᾰ (closed-first)"),
        ("gate.missing", "lexeme:1pl|form=ωμεν (closed-first)"),
        ("gate.missing", "lexeme:1sg|form=ωμαι (closed-first)"),
        (
            "gate.missing",
            "lexeme:2pl|after.class=root-aorist;after.feats.Mood=Ind"
            ";after.feats.Tense=Past (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:2pl|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB"
            ";base.ends=ομαι (closed-first)",
        ),
        ("gate.missing", "lexeme:2pl|form=ᾰτε (closed-first)"),
        ("gate.missing", "lexeme:3pl|form=ωνται (closed-first)"),
        ("gate.missing", "lexeme:3pl|form=ωσῐ(ν) (closed-first)"),
        ("gate.missing", "lexeme:3sg|form=ηται (closed-first)"),
        ("gate.missing", "lexeme:3sg|form=ῃ (closed-first)"),
        (
            "gate.missing",
            "lexeme:acc.pl|after.class=contracted;after.feats.Gender=Fem (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.pl|after.class=contracted;after.feats.Gender=Masc (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.pl|after.class=contracted;after.feats.Gender=Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.pl|after.class=sigma-stem;after.feats.Gender=Fem,Masc (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.pl|after.class=sigma-stem;after.feats.Gender=Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.pl|after.class=two-ending;after.feats.Gender=Fem,Masc (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.pl|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.sg|after.class=contracted;after.feats.Gender=Fem (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.sg|after.class=contracted;after.feats.Gender=Masc,Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.sg|after.class=sigma-stem;after.feats.Gender=Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:acc.sg|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        ("gate.missing", "lexeme:acc.sg|base.ends=ᾰ (closed-first)"),
        (
            "gate.missing",
            "lexeme:dat.pl|after.class=contracted;after.feats.Gender=Fem (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:dat.pl|after.class=contracted;after.feats.Gender=Masc,Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:dat.pl|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:dat.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:dat.pl|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:dat.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:dat.sg|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:dir.pl|after.feats.Gender=Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        ("gate.missing", "lexeme:dir.sg|after.class=third-neuter (closed-first)"),
        ("gate.missing", "lexeme:dir.sg|after.own.Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:dir.sg|base.endsIn={OS}*ν (closed-first)"),
        ("gate.missing", "lexeme:fut|form=ε (closed-first)"),
        (
            "gate.missing",
            "lexeme:gen.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:gen.pl|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        ("gate.missing", "lexeme:gen.pl|form=ῶν;Gender=Fem,Masc,Neut (closed-first)"),
        (
            "gate.missing",
            "lexeme:gen.sg|after.class=contracted;after.feats.Gender=Fem (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:gen.sg|after.class=contracted;after.feats.Gender=Masc,Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:gen.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:gen.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:gen.sg|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:nom.pl|after.class=contracted;after.feats.Gender=Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:nom.pl|after.class=sigma-stem;after.feats.Gender=Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:nom.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:nom.pl|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:nom.sg|after.class=contracted;after.feats.Gender=Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:nom.sg|after.class=sigma-stem;after.feats.Gender=Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:nom.sg|after.class=two-ending;after.feats.Gender=Fem,Masc (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:nom.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:nom.sg|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        ("gate.missing", "lexeme:nom.sg|base.ends=ᾰ (closed-first)"),
        ("gate.missing", "lexeme:nom.sg|form=ης (closed-first)"),
        ("gate.missing", "lexeme:nom.sg|form=ον;Gender=Neut (closed-first)"),
        ("gate.missing", "lexeme:ptcp|after.pos=VERB;base.ends=ω (closed-first)"),
        (
            "gate.missing",
            "lexeme:voc.sg|after.class=contracted;after.feats.Gender=Fem (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:voc.sg|after.class=contracted;after.feats.Gender=Masc (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:voc.sg|after.class=contracted;after.feats.Gender=Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:voc.sg|after.class=pronominal;after.feats.Gender=Neut (closed-first)",
        ),
        ("gate.missing", "lexeme:voc.sg|after.class=sigma-name (closed-first)"),
        (
            "gate.missing",
            "lexeme:voc.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:voc.sg|after.class=two-ending;after.feats.Gender=Fem,Masc (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:voc.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        (
            "gate.missing",
            "lexeme:voc.sg|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB"
            ";base.ends=ω (closed-first)",
        ),
        ("gate.missing", "lexeme:voc.sg|form=ε;Gender=Masc (closed-first)"),
        ("gate.missing", "lexeme:voc.sg|form=η;Gender=Fem (closed-first)"),
        ("gate.missing", "lexeme:voc.sg|form=ον;Gender=Neut (closed-first)"),
        ("gate.missing", "rule:grc-accent|e-grade (closed-first)"),
        ("gate.missing", "rule:grc-accent|oxytone (closed-first)"),
        ("gate.missing", "rule:grc-accent|vocative (closed-first)"),
        ("gate.missing", "rule:grc-attic-future|iz (closed-first)"),
        ("gate.missing", "rule:grc-augment|elision (closed-first)"),
        ("gate.missing", "rule:grc-contract-length|long (closed-first)"),
        ("gate.missing", "rule:grc-contraction|a-o (closed-first)"),
        ("gate.missing", "rule:grc-contraction|e-i (closed-first)"),
        ("gate.missing", "rule:grc-liquid-aorist|lengthening (closed-first)"),
        ("gate.missing", "rule:grc-third-stem|delta (closed-first)"),
        ("gate.missing", "rule:grc-third-stem|e-grade (closed-first)"),
        ("gate.missing", "rule:grc-third-stem|es (closed-first)"),
        ("gate.missing", "rule:grc-third-stem|mat (closed-first)"),
        ("gate.missing", "rule:grc-third-stem|short (closed-first)"),
    },
}
TOOLS = {
    "fa": ["hazm", "icu"],
    "yue": ["pycantonese", "icu"],
    "uz": ["icu"],
    "apc": [],
    "lzh": [],
    "hbo": [],
    "es": [],
    "tok": [],
    "grc": [],
    "chg": [],
    "sk": [],
    "bar": [],
    "mnc": [],
    "mr": [],
    "jv": [],
}


def _missing(course: str) -> list[str]:
    return [
        t for t in TOOLS[course] if (icu_version() is None if t == "icu" else t not in ANALYZERS)
    ]


def build(cli: CoreCli, course: str) -> tuple[Diagnostics, Compiled]:
    missing = _missing(course)
    if missing:
        if REQUIRE_TOOLS:
            pytest.fail(f"{', '.join(missing)} required (NABU_REQUIRE_TOOLS=1)")
        pytest.skip(f"needs {', '.join(missing)}")
    diags, compiled = compiled_course(cli, course)
    assert compiled is not None, [d.format() for d in diags.items]
    return diags, compiled


def bundled(compiled: Compiled) -> list[dict[str, Any]]:
    """The compiled units as the bundle holds them (JSON)."""
    return [unit_json(u) for u in compiled.units]


def sentences(compiled: Compiled) -> list[dict[str, Any]]:
    return [s for u in bundled(compiled) for s in u["sentences"]]


def lexemes(compiled: Compiled) -> list[dict[str, Any]]:
    """The bundle's lexicon's lexemes (JSON)."""
    return cast(list[dict[str, Any]], lexicon_json(compiled.lexicon)["lexemes"])


def base_of(token: dict[str, Any]) -> str | None:
    """The lexeme a token's others are merged onto: the one marked, or its only one."""
    parts = cast(list[dict[str, Any]], token.get("lexemes", []))
    if len(parts) == 1:
        return str(parts[0]["lexeme"])
    return next((str(p["lexeme"]) for p in parts if p.get("base")), None)


def surface(diag_message: str) -> str:
    """What a warning is about: its first quoted text, else what precedes its first ": " (a gate
    target and its track)."""
    if "'" in diag_message:
        return diag_message.split("'")[1]
    return diag_message.split(": ", 1)[0]


@pytest.mark.parametrize("course", sorted(TOOLS))
def test_course_builds_clean(core_cli: CoreCli, course: str) -> None:
    diags, compiled = build(core_cli, course)
    assert diags.errors == []
    warnings = {(d.lint, surface(d.message)) for d in diags.items if d.severity == "warning"}
    expected = EXPECTED_WARNINGS.get(course, set())
    assert warnings <= expected, [d.format() for d in diags.items if d.severity == "warning"]
    # An expected warning that no longer fires is stale: take it out.
    assert not expected - warnings, sorted(expected - warnings)
    taught = [s for s in sentences(compiled) if not s["id"].startswith("drill.")]
    words = lexemes(compiled)
    assert len(taught) >= 20 and len(words) >= 20, (len(taught), len(words))


@pytest.mark.parametrize("course", sorted(TOOLS))
def test_a_sentence_lists_each_part_once(core_cli: CoreCli, course: str) -> None:
    """A lexeme written twice, or in two orthographies, is one part of its sentence."""
    _, compiled = build(core_cli, course)
    for s in sentences(compiled):
        parts = cast(list[str], s["parts"])
        assert parts, s["id"]
        assert not [p for p, n in Counter(parts).items() if n > 1], s["id"]


@pytest.mark.parametrize("course", sorted(TOOLS))
def test_a_sentence_lists_a_feature_value_only_once_a_node_introduces_it(
    core_cli: CoreCli, course: str
) -> None:
    """A token names every value it has; a sentence's parts list a value only from the node that
    introduces it on (before that, the token only shows it), and every part is the language's: a
    lexeme of the lexicon, its stored feature, a value or a rule."""
    _, compiled = build(core_cli, course)
    position: dict[str, int] = {}
    introduced: dict[str, int] = {}
    for unit in bundled(compiled):
        for node in unit["nodes"]:
            position[node["id"]] = len(position)
            for part in node["introduces"]:
                introduced.setdefault(part, position[node["id"]])
    named = {k["id"] for k in lexemes(compiled)}
    rules = {str(r.id) for r in compiled.lexicon.rules or []}
    for s in sentences(compiled):
        for part in s["parts"]:
            kind = part.split(":", 1)[0]
            if kind == "feature":
                assert introduced[part] <= position[s["node"]], (s["id"], part)
            elif kind == "rule":
                assert part in rules, (s["id"], part)
            else:
                assert part.partition("|")[0] in named, (s["id"], part)


def test_a_language_with_a_notation_and_no_rules_has_every_token_checked(core_cli: CoreCli) -> None:
    """tok does not inflect: it declares a notation and no realisation rules, and the compiler still
    checks every token, in both orthographies, against its lexeme's form (each in its citation
    cell). sitelen pona states no `spell` (a logograph is lexical), so only sitelen Lasina's tokens
    are compared letter for letter; the paradigms stay empty (no rule says anything of a cell)."""
    _, compiled = build(core_cli, "tok")
    report = compiled.tokens
    assert report is not None
    counts = report.counts()
    assert counts["tokens"] > 1000 and counts["given exactly"] == counts["tokens"], counts
    assert {c.site.orth for c in report.checks} == {"tok-Latn/standard", "tok-Qaap/sitelen-pona"}
    latin = [c for c in report.checks if c.site.orth == "tok-Latn/standard"]
    assert latin and all(s.found is not None for c in latin for s in c.spellings)
    assert all(c.spellings for c in latin)
    assert not compiled.lexicon.cells


def test_a_stored_gender_is_a_part_where_a_token_agrees_with_it(core_cli: CoreCli) -> None:
    """es mano is feminine though it ends in -o: its entry stores it, the bundle lists it among
    the lexeme's parts, and a sentence whose article agrees with it lists it too (la mano)."""
    _, compiled = build(core_cli, "es")
    mano = next(k for k in lexemes(compiled) if k["id"] == "lexeme:mano")
    assert mano["feats"]["Gender"] == "Fem" and mano["parts"] == ["lexeme:mano|Gender"]
    casa = next(k for k in lexemes(compiled) if k["id"] == "lexeme:casa")
    assert casa["feats"]["Gender"] == "Fem" and "parts" not in casa  # a default gives it
    assert any("lexeme:mano|Gender" in s["parts"] for s in sentences(compiled))


@pytest.mark.parametrize(
    ("course", "orthographies", "convert"),
    [
        ("uz", ["uz-Latn/standard", "uz-Cyrl/standard"], ("uz-Latn/standard", "uz-Cyrl/standard")),
        (
            "apc",
            ["apc-Arab/standard", "apc-Latn/arabizi"],
            ("apc-Arab/standard", "apc-Latn/arabizi"),
        ),
    ],
)
def test_every_sentence_in_both_orthographies_with_a_script_track(
    core_cli: CoreCli, course: str, orthographies: list[str], convert: tuple[str, str]
) -> None:
    _, compiled = build(core_cli, course)
    assert compiled.orthographies == orthographies
    for s in sentences(compiled):
        assert sorted(s["forms"]) == sorted(orthographies), s["id"]
        assert all("reverse" in f for f in s["forms"].values()), s["id"]
    tracks = [n for u in bundled(compiled) for n in u["nodes"] if n["kind"] == "script"]
    assert [(n["convert"]["from"], n["convert"]["to"]) for n in tracks] == [convert]
    assert tracks[0]["sentences"] and all(
        letter.startswith("grapheme:") for letter in tracks[0]["introduces"]
    )


def test_persian_plural_keeps_its_zwnj(core_cli: CoreCli) -> None:
    _, compiled = build(core_cli, "fa")
    plural = [
        t
        for s in sentences(compiled)
        for t in s["forms"]["fa-Arab/standard"]["text"]["tokens"]
        if any(m["lexeme"] == "lexeme:pl" for m in t.get("lexemes", []))
    ]
    assert plural and all(ZWNJ in t["surface"] for t in plural)
    assert all(t["lexemes"][0]["surface"].endswith(ZWNJ) for t in plural), (
        "the ZWNJ stays with the stem's last grapheme"
    )


def test_cantonese_readings_line_up_as_ruby(core_cli: CoreCli) -> None:
    _, compiled = build(core_cli, "yue")
    for s in sentences(compiled):
        for t in s["forms"]["yue-Hant-HK/standard"]["text"]["tokens"]:
            if t["kind"] == "lexical":
                assert "jyutping" in t.get("readings", {}), (s["id"], t["surface"])
                assert "".join(seg["base"] for seg in t["ruby"]["jyutping"]) == t["surface"]


def test_cantonese_words_carry_the_readings_their_sentences_pin(core_cli: CoreCli) -> None:
    """Word exercises (pairs, pictures, listening options) show Jyutping as sentences do: each
    lexeme's spelling takes its pinned reading, and a lexeme met only inside longer tokens its
    characters' share (禮拜 in 禮拜一)."""
    _, compiled = build(core_cli, "yue")
    forms = {
        (k["id"], t["surface"]): t
        for k in lexemes(compiled)
        for f in k.get("forms", {}).get("yue-Hant-HK/standard", [])
        for t in f["tokens"]
        if t["kind"] == "lexical"
    }
    assert forms, "yue has word forms"
    missing = [key for key, t in forms.items() if "jyutping" not in t.get("readings", {})]
    assert missing == []
    assert forms[("lexeme:唔該", "唔該")]["readings"] == {"jyutping": "m4 goi1"}
    # Lemmas (ADR 0061): 呢, no longer 呢個; its reading comes from its share of 呢個 and the rest.
    assert forms[("lexeme:我", "我")]["readings"] == {"jyutping": "ngo5"}
    assert forms[("lexeme:呢", "呢")]["readings"] == {"jyutping": "ni1"}
    assert forms[("lexeme:禮拜", "禮拜")]["ruby"] == {
        "jyutping": [{"base": "禮", "text": "lai5"}, {"base": "拜", "text": "baai3"}]
    }


def test_courses_are_drafts_until_reviewed(core_cli: CoreCli) -> None:
    for course in sorted(TOOLS):
        _, compiled = build(core_cli, course)
        assert compiled.provenance.get("status.published", 0) == 0
        taught = [s for s in sentences(compiled) if not s["id"].startswith("drill.")]
        assert all(
            s["provenance"]["author"].startswith("llm:") and s["provenance"]["status"] == "draft"
            for s in taught
        )


def test_course_dirs_are_all_tested() -> None:
    assert sorted(p.name for p in COURSES.iterdir() if (p / "course.yaml").is_file()) == sorted(
        TOOLS
    )


@pytest.mark.parametrize("course", sorted(TOOLS))
def test_select_image_has_licensed_pictures(core_cli: CoreCli, course: str) -> None:
    """At least three pictured lexemes per course, so select-image has distractors."""
    _, compiled = build(core_cli, course)
    pictured = [k for k in lexemes(compiled) if "image" in k]
    assert len(pictured) >= 3, [k["id"] for k in pictured]
    assert all(k["image"] in compiled.images for k in pictured)
    assert all(license_ == "CC0-1.0" for _, license_, _ in compiled.images.values())


VOCALIZED = {"fa": "fa-Arab/standard", "apc": "apc-Arab/standard"}


def _texts(node: Any, orth: str) -> list[list[dict[str, Any]]]:
    """Every TaggedText in `orth` under a compiled unit or lexicon: sentences, story lines, a
    lexeme's spellings."""
    if isinstance(node, dict):
        node = cast(dict[str, Any], node)
        if node.get("orthography") == orth and isinstance(node.get("tokens"), list):
            return [cast(list[dict[str, Any]], node["tokens"])]
        return [t for v in node.values() for t in _texts(v, orth)]
    if isinstance(node, list):
        return [t for v in cast(list[Any], node) for t in _texts(v, orth)]
    return []


@pytest.mark.parametrize("course", sorted(VOCALIZED))
def test_every_word_the_vocalization_knows_is_marked(core_cli: CoreCli, course: str) -> None:
    """With "Show vowel marks" on, every letter the course's vocalization marks carries a mark,
    wherever the word is: written with a shadda, cut into lexemes, a lexeme's spelling, a
    character's name.
    Marks the source writes itself win (بدِّك, to a woman), and so does a token's own `vocalized`."""
    orth = VOCALIZED[course]
    _, compiled = build(core_cli, course)
    profile = PROFILES[orth]
    assert profile.match and profile.match.marks
    marks = regex.compile(profile.match.marks.set)
    root = COURSES / course
    source = yaml.safe_load((root / "vocalization.yaml").read_text(encoding="utf-8"))
    words = {
        marks.sub("", unicodedata.normalize("NFC", k)): unicodedata.normalize("NFC", v)
        for k, v in source["words"].items()
    }
    units = "".join(p.read_text(encoding="utf-8") for p in sorted((root / "units").glob("*.yaml")))
    pinned = {
        unicodedata.normalize("NFC", v)
        for v in regex.findall(r"vocalized: ['\"]?([^,}'\"]+)", units)
    }
    unmarked: list[str] = []
    seen = 0
    for unit in [*bundled(compiled), {"id": "lexicon", **lexicon_json(compiled.lexicon)}]:
        for tokens in _texts(unit, orth):
            for t in tokens:
                if t["kind"] != "lexical" or t["surface"] in pinned:
                    continue
                want = words.get(marks.sub("", t["surface"]))
                if want is None:
                    continue
                seen += 1
                have = regex.findall(r"\X", t["surface"])
                need = regex.findall(r"\X", want)
                if len(have) != len(need) or any(
                    marks.search(b) and not marks.search(a) for a, b in zip(have, need, strict=True)
                ):
                    unmarked.append(f"{unit['id']}: {t['surface']} (wants {want})")
    assert seen > 100
    assert unmarked == [], "\n".join(unmarked)


LZH = "lzh-Hant/standard"
LZH_SCHEMES = ["baxter", "jyutping", "pinyin"]


def test_classical_chinese_is_read_and_written_never_spoken(core_cli: CoreCli) -> None:
    """lzh (ADR 0071): no audio, never heard or spoken. It practises recognize and produce, and
    since ADR 0138 its readings too (read-script: reading cards, one tradition at a time)."""
    _, compiled = build(core_cli, "lzh")
    assert compiled.course.audio is None and compiled.audio_items == {}
    assert compiled.course.facets == ["recognize", "produce", "read-script"]
    assert compiled.orthographies == [LZH]


def test_classical_chinese_pins_three_reading_layers(core_cli: CoreCli) -> None:
    """Every Han word carries Pinyin, Jyutping and Baxter's Middle Chinese, as readings and as
    ruby, one segment per character; the word cards (a lexeme's spellings) carry them too."""
    _, compiled = build(core_cli, "lzh")
    han = regex.compile(r"\p{Han}")

    def check(tokens: list[dict[str, Any]], where: str) -> int:
        n = 0
        for t in tokens:
            if t["kind"] != "lexical" or not han.search(t["surface"]):
                continue
            n += 1
            assert sorted(t["readings"]) == LZH_SCHEMES, (where, t["surface"])
            for scheme in LZH_SCHEMES:
                segments = t["ruby"][scheme]
                assert "".join(seg["base"] for seg in segments) == t["surface"], (where, scheme)
                assert [seg["text"] for seg in segments] == t["readings"][scheme].split(), where
        return n

    words = sum(check(s["forms"][LZH]["text"]["tokens"], s["id"]) for s in sentences(compiled))
    assert words > 1000
    for k in lexemes(compiled):
        for form in k.get("forms", {}).get(LZH, []):
            assert check(form["tokens"], k["id"]) == 1, k["id"]


def test_classical_chinese_reads_a_character_by_its_lexeme(core_cli: CoreCli) -> None:
    """Lexemes written alike keep their own readings: 說 "pleased" is read as 悅, 女 "you" as
    汝."""
    _, compiled = build(core_cli, "lzh")
    by_lexeme: dict[str, set[tuple[str, ...]]] = {}
    for s in sentences(compiled):
        for t in s["forms"][LZH]["text"]["tokens"]:
            if len(t.get("lexemes", [])) == 1:
                reading = tuple(t["readings"][k] for k in LZH_SCHEMES)
                by_lexeme.setdefault(t["lexemes"][0]["lexeme"], set()).add(reading)
    assert by_lexeme["lexeme:說.yue"] == {("ywet", "jyut6", "yuè")}
    assert by_lexeme["lexeme:女.ru"] == {("nyoX", "jyu5", "rǔ")}
    assert by_lexeme["lexeme:知"] == {("trje", "zi1", "zhī")}
    assert by_lexeme["lexeme:知.zhi"] == {("trjeH", "zi3", "zhì")}
    several = {k: v for k, v in by_lexeme.items() if len(v) > 1}
    assert several == {}


# Courses whose words are asked by their parts (ADR 0152): their tokens carry forms to tell apart.
WORD_PARTS = {"apc", "bar", "chg", "es", "fa", "grc", "hbo", "jv", "mnc", "mr", "sk", "uz"}
# Javanese marks less on its words than the courses that inflect (its voice prefixes, its definite
# suffixes): fewer forms, each one a part a card can ask.
FEWER_FORMS = {"jv": 7}


def _token_forms(compiled: Compiled) -> set[str]:
    """The forms a course's words carry: a feature value the course teaches, a lexeme written
    with a token's base that has no spelling of its own (an ending, a clitic written joined), or
    one merged into its base that its sentence teaches and writes something (ADR 0159: a zero is
    no part a card asks alone)."""
    spelled = {k["id"] for k in lexemes(compiled) if "forms" in k}
    zeros = {k["id"] for k in lexemes(compiled) if k.get("zero")}
    forms: set[str] = set()
    for s in sentences(compiled):
        forms.update(p for p in s["parts"] if p.startswith("feature:"))
        for form in s["forms"].values():
            for token in form["text"]["tokens"]:
                base = base_of(token)
                forms.update(
                    m["lexeme"]
                    for m in token.get("lexemes", [])
                    if m["lexeme"] != base and m["lexeme"] not in spelled
                )
                for m in token.get("lexemes", []):
                    forms.update(
                        x for x in m.get("merged", []) if x in s["parts"] and x not in zeros
                    )
    return forms


@pytest.mark.parametrize("course", sorted(TOOLS))
def test_words_are_asked_by_their_parts_only_where_they_carry_forms(
    core_cli: CoreCli, course: str
) -> None:
    """ADR 0152: `wordParts` is on where a course's words carry forms to tell apart, and off
    elsewhere. Cantonese carries one (the pronouns' plural), with nothing to tell it from."""
    _, compiled = build(core_cli, course)
    forms = _token_forms(compiled)
    assert bool(compiled.course.wordParts) == (course in WORD_PARTS)
    if course in WORD_PARTS:
        assert len(forms) >= FEWER_FORMS.get(course, 10), sorted(forms)
    else:
        assert len(forms) <= 1, sorted(forms)


def test_the_manifest_says_where_words_are_asked_by_their_parts(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """The bundle carries the switch only where it is on: an older app reads nothing new."""
    for course, on in (("uz", True), ("tok", False)):
        _, compiled = build(core_cli, course)
        manifest = write_bundle(compiled, PROFILES, ANALYZERS, tmp_path / course)
        assert manifest.get("wordParts") == (True if on else None), course


# The tenses and moods the syllabus promises (were form:pres-1s, pret-3s, impf, imp-tu, part, cond,
# fut, subj, subj-past): the lexemes that make them (ADR 0159: es merges lexemes).
ES_TENSES = [
    "lexeme:pres",
    "lexeme:pret",
    "lexeme:impf",
    "lexeme:fut",
    "lexeme:imp",
    "lexeme:cond",
    "lexeme:subj",
    "lexeme:subj.impf",
    "lexeme:part",
]


def test_cuban_spanish_runs_thirty_units_each_ending_in_a_story(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """es (ADR 0075): thirty units, A1 to B2, each ending in a story; the tenses and moods the
    syllabus promises are all taught; the placement test types its answers (ADR 0076)."""
    _, compiled = build(core_cli, "es")
    assert compiled.course.target == "es-Latn-CU"
    # the closed-first track's units are apart
    main = [u for u in bundled(compiled) if u.get("track") is None]
    assert [u["id"] for u in main] == [f"u{n:02d}" for n in range(1, 31)]
    assert (main[0]["cefr"], main[-1]["cefr"]) == ("A1", "B2")
    for u in main:
        assert len(u["stories"]) == 1, u["id"]
        assert u["nodes"][-1]["kind"] == "story", u["id"]
    used = {p for s in sentences(compiled) for p in s["parts"]}
    assert [v for v in ES_TENSES if v not in used] == []
    # The voices clone people's recordings: every clip's credit names the recording (CC BY asks it).
    credits = {clip.credit for entry in compiled.audio_items.values() for clip in entry.values()}
    assert credits and all("cloning" in c and "archive.org/details/" in c for c in credits)
    manifest = write_bundle(compiled, PROFILES, ANALYZERS, tmp_path)
    assert manifest["placement"] == {"production": "typed"}
    assert manifest["target"] == "es-Latn-CU"


HBO = "hbo-Hebr/tiberian"
HEBREW_LETTER = regex.compile(r"\p{Script=Hebrew}")


def test_biblical_hebrew_is_never_read_as_modern_hebrew(core_cli: CoreCli) -> None:
    """hbo (ADR 0082, 0089): every voice says the pinned Tiberian reading as phonemes (IPA for its
    Piper voice), never Hebrew text, and no voice is a Hebrew (Modern Hebrew) one; every clip's
    input is phonemes."""
    from nabu.audio import tiberian
    from nabu.audio.course import read_index
    from nabu.schemes import plugins

    _, compiled = build(core_cli, "hbo")
    audio = compiled.course.audio
    assert audio is not None and audio.voices
    for voice in audio.voices:
        assert voice.reading == "tiberian" and plugins(voice.reading).espeak is not None
        assert plugins(voice.reading).piper is not None or voice.provider != "piper"
        assert not voice.voice.startswith("he")
    index = read_index(COURSES / "hbo" / "audio")
    assert len(index.clips) > 300
    for clip in index.clips:
        assert clip.synthesis is not None
        assert not HEBREW_LETTER.search(clip.synthesis.input), clip.item
        words = regex.findall(r"\[\[[^\]]*\]\]", clip.synthesis.input)
        assert words and "".join(words) == clip.synthesis.input.replace(" ", "").rstrip(".?"), (
            clip.item
        )
        # Word cards too end like a sentence (finalStop, ADR 0089).
        assert clip.synthesis.input.endswith((".", "?")), clip.item
    assert tiberian.piper("wayyṓʾmer") in {
        c.synthesis.input.split(" ")[0] for c in index.clips if c.synthesis
    }


def test_biblical_hebrew_pins_a_tiberian_reading_on_every_word(core_cli: CoreCli) -> None:
    """Every word of every sentence and story line carries its Tiberian reading, which the audio
    module can say (ADR 0082); the divine name is read with its qere, ʾăḏōnāy."""
    from nabu.audio import tiberian

    _, compiled = build(core_cli, "hbo")
    words = 0
    for unit in bundled(compiled):
        lines = [s["forms"][HBO] for s in unit["sentences"]] + [
            step["line"]["forms"][HBO]
            for story in unit.get("stories", [])
            for step in story["steps"]
            if "line" in step
        ]
        for form in lines:
            tokens = form["text"]["tokens"] if "text" in form else form["tokens"]
            for t in tokens:
                if t["kind"] != "lexical":
                    continue
                words += 1
                reading = t["readings"]["tiberian"]
                assert tiberian.ipa(reading), (unit["id"], t["surface"])
                if regex.sub(r"\p{M}", "", t["surface"]) == "יהוה":
                    assert reading == "ʾăḏōnāy"
    assert words > 1000


def test_biblical_hebrew_is_pointed_and_shows_its_points_by_default(core_cli: CoreCli) -> None:
    """The text is written with the Tiberian pointing, which the player shows by default and
    hides on request; answers are typed and graded without points."""
    _, compiled = build(core_cli, "hbo")
    profile = PROFILES[HBO]
    layers = [a for a in profile.annotations or [] if a.kind == "vocalization"]
    assert [(a.toggle, a.default) for a in layers] == [(True, "on")]
    assert profile.match and profile.match.marks and profile.match.marks.policy == "ignore"
    marks = regex.compile(profile.match.marks.set)
    for s in sentences(compiled):
        form = s["forms"][HBO]
        text = "".join(t["surface"] for t in form["text"]["tokens"])
        assert marks.search(text), s["id"]
        accept = form.get("reverse") or ""
        assert not marks.search(str(accept)), s["id"]


TOK_LATN = "tok-Latn/standard"
TOK_SP = "tok-Qaap/sitelen-pona"


def test_toki_pona_pins_every_sentence_in_sitelen_lasina_and_sitelen_pona(
    core_cli: CoreCli,
) -> None:
    """tok (ADR 0086): every sentence and story line is pinned in both orthographies, and the
    sitelen pona is the Latin's words as logographs (the compiler would say so otherwise): one
    logograph a word, with its word as ruby, a name a cartouche, sentences an ideographic space
    apart and no spaces between words."""
    from nabu import sitelen_pona as sp

    diags, compiled = build(core_cli, "tok")
    assert compiled.orthographies == [TOK_LATN, TOK_SP]
    assert not [d.format() for d in diags.items if d.lint == "enrich.transliteration-mismatch"]
    words = 0
    for s in sentences(compiled):
        assert sorted(s["forms"]) == sorted([TOK_LATN, TOK_SP]), s["id"]
        latin = [t for t in s["forms"][TOK_LATN]["text"]["tokens"] if t["kind"] == "lexical"]
        glyphs = [t for t in s["forms"][TOK_SP]["text"]["tokens"] if t["kind"] == "lexical"]
        assert [base_of(t) for t in latin] == [base_of(t) for t in glyphs], s["id"]
        for la, g in zip(latin, glyphs, strict=True):
            words += 1
            if la["surface"][0].isupper():
                assert sp.spelled(g["surface"]) == la["surface"].lower(), s["id"]
            else:
                assert g["surface"] == sp.WORDS[la["surface"]], s["id"]
                assert g["ruby"]["lasina"] == [{"base": g["surface"], "text": la["surface"]}]
        text = "".join(t["surface"] for t in s["forms"][TOK_SP]["text"]["tokens"])
        assert " " not in text and not regex.search(r"[a-zA-Z!?.,]", text), s["id"]
    assert words > 1000


def test_toki_pona_is_said_as_phonemes(core_cli: CoreCli) -> None:
    """No synthesizer speaks Toki Pona: every voice says the pinned sitelen Lasina as eSpeak NG
    phonemes (nabu.audio.toki_pona), and every clip's input is phonemes of Toki Pona's sounds."""
    from nabu.audio.course import read_index
    from nabu.schemes import plugins

    _, compiled = build(core_cli, "tok")
    audio = compiled.course.audio
    assert audio is not None and audio.voices
    for voice in audio.voices:
        assert voice.provider == "espeak-ng" and voice.reading == "lasina"
        assert plugins(voice.reading).espeak is not None
    index = read_index(COURSES / "tok" / "audio")
    assert len(index.clips) > 300
    for clip in index.clips:
        assert clip.synthesis is not None
        words = regex.findall(r"\[\[[^\]]*\]\]", clip.synthesis.input)
        assert words and "".join(words) == clip.synthesis.input.replace(" ", "").rstrip(".?")
        assert all(regex.fullmatch(r"\[\[[ptksmnljwaeiou']+\]\]", w) for w in words), clip.item


GRC = "grc-Grek/polytonic"
GREEK_LETTER = regex.compile(r"\p{Script=Greek}")


def test_attic_greek_is_never_read_as_modern_greek(core_cli: CoreCli) -> None:
    """grc (ADR 0087): every voice says the pinned Attic reading as phonemes (IPA for its Piper
    voice), never Greek text, which a Greek voice would read as Modern Greek."""
    from nabu.audio.course import read_index
    from nabu.schemes import plugins

    _, compiled = build(core_cli, "grc")
    audio = compiled.course.audio
    assert audio is not None and audio.voices
    for voice in audio.voices:
        assert voice.reading == "attic" and plugins(voice.reading).espeak is not None
        assert plugins(voice.reading).piper is not None or voice.provider != "piper"
    index = read_index(COURSES / "grc" / "audio")
    assert len(index.clips) > 400
    for clip in index.clips:
        assert clip.synthesis is not None
        assert not GREEK_LETTER.search(clip.synthesis.input), clip.item
        words = regex.findall(r"\[\[[^\]]*\]\]", clip.synthesis.input)
        assert words and "".join(words) == clip.synthesis.input.replace(" ", "").rstrip(".?"), (
            clip.item
        )


def test_attic_greek_pins_every_vowel_length(core_cli: CoreCli) -> None:
    """Every word of every sentence and story line pins its `attic` reading: its own spelling with
    every α, ι, υ outside a diphthong marked long or short, so the audio can say it (ADR 0087)."""
    from nabu.audio import attic

    _, compiled = build(core_cli, "grc")
    words = 0
    for unit in bundled(compiled):
        lines = [s["forms"][GRC] for s in unit["sentences"]] + [
            step["line"]["forms"][GRC]
            for story in unit.get("stories", [])
            for step in story["steps"]
            if "line" in step
        ]
        for form in lines:
            tokens = form["text"]["tokens"] if "text" in form else form["tokens"]
            for t in tokens:
                if t["kind"] != "lexical":
                    continue
                words += 1
                reading = t["readings"]["attic"]
                assert attic.surface(reading) == t["surface"], (unit["id"], t["surface"], reading)
                assert attic.unmarked(reading) == [], (unit["id"], reading)
    # A lexeme's spelling takes its reading from these, or its entry gives one (ADR 0133): the
    # same holds of it, but for the citation's acute (καί for a sentence's καὶ).
    for k in lexemes(compiled):
        for text in k.get("forms", {}).get(GRC, []):
            for t in text["tokens"]:
                reading = t.get("readings", {}).get("attic")
                if t["kind"] != "lexical" or reading is None:
                    continue
                assert attic.surface(reading) == attic.cited(t["surface"]), (k["id"], reading)
                assert attic.unmarked(reading) == [], (k["id"], reading)
    assert words > 1000


def test_greek_alphabet_track(core_cli: CoreCli) -> None:
    """grc's script track (ADR 0088, 0133): eight alphabet nodes, each word spelled with the
    letters taught by then, every letter and word in the Attic scheme's Latin (grc-Latn/romanized),
    a lexeme's written from its pinned Attic reading, with the vowel lengths the spelling leaves
    out (ἀγορά, ᾰ̓γορᾱ́: agorā)."""
    from nabu import greek_translit
    from nabu.compiler.script import Reader

    _, compiled = build(core_cli, "grc")
    read = Reader.of(core_cli, GRC, PROFILES[GRC])
    readings = {
        str(k.id): (k.forms or {})[GRC][0].tokens[0].readings
        for k in compiled.lexicon.lexemes
        if (k.forms or {}).get(GRC)
    }
    nodes = [n for u in compiled.units for n in u.nodes if n.kind == "script"]
    assert len(nodes) == 8
    taught: set[str] = set()
    latin: dict[str, str] = {}
    for n in nodes:
        alphabet = n.alphabet
        assert alphabet is not None and alphabet.orthography == GRC and n.sentences == []
        for letter in alphabet.letters:
            assert letter.latin.orthography == "grc-Latn/romanized"
            taught |= set(read(letter.text.tokens[0].surface).letters)
        assert alphabet.lexemes, n.id
        for word in alphabet.lexemes:
            surface = "".join(t.surface for t in word.text.tokens)
            assert set(read(surface).letters) <= taught, (n.id, surface)
            assert word.letters, surface
            attic = (readings[str(word.id)] or {})["attic"]
            latin[str(word.id)] = "".join(t.surface for t in word.latin.tokens)
            assert latin[str(word.id)] == greek_translit.word(attic), (word.id, attic)
    assert latin["lexeme:agora"] == "agorā" and latin["lexeme:nyn"] == "nȳn"


@pytest.mark.parametrize(
    ("course", "quality", "ships_clips"),
    [
        ("apc", None, True),
        # Rated good by the owner (2026-11-24), though its model is German's.
        ("bar", None, True),
        ("hbo", "iffy", True),
        ("tok", "iffy", True),
        ("grc", None, False),
    ],
)
def test_a_voice_s_quality_decides_what_ships(
    core_cli: CoreCli, tmp_path: Path, course: str, quality: str | None, ships_clips: bool
) -> None:
    """ADR 0091: a good voice is the default and needs no flag; an iffy one is flagged, so no
    exercise relies on its clips; a bad one ships no clip, though its audio folder has them."""
    _, compiled = build(core_cli, course)
    assert (COURSES / course / "audio" / "index.yaml").exists()
    manifest = write_bundle(compiled, PROFILES, ANALYZERS, tmp_path)
    assert manifest.get("audioQuality") == quality
    roles = {f["role"] for f in manifest["files"]}
    assert ("audio" in roles) is ships_clips
    assert ("audio-index" in roles) is ships_clips
    assert bool(compiled.audio_items) is ships_clips


CHG_AR = "chg-Arab/standard"
# The alphabet track's Latin side (the schluessel scheme's `latin`, ADR 0133), not a course
# orthography.
CHG_LA = "chg-Latn/schluessel"
# Schluessel's letters (2018, xii-xxxii), decomposed: a reading of the Arabic, one letter a sound.
# A hyphen joins the Persian ezafe (tārīḫ-i) to its word; a middle dot is where the Arabic has a
# half-space (širin·dur, bē·iḫtiyār: docs/rules/chg.md).
_LETTER = r"[a-zŋʿʾ\u0300\u0301\u0304\u0307\u0308\u030c\u0323\u032e\u0331]"
SCHLUESSEL = regex.compile(rf"{_LETTER}+(?:[-\u00b7]{_LETTER}+)*", regex.IGNORECASE)


def test_chaghatay_is_arabic_with_schluessels_transliteration_as_ruby(core_cli: CoreCli) -> None:
    """chg (ADR 0128): no audio, read and written only (and its alphabet's letters and words read
    and written: the script facets). One orthography, the Arabic script; every word of every
    sentence and story line pins Schluessel's transliteration as a reading (in his letters), shown
    as ruby over the whole word (the scheme's `ruby: word`, ADR 0129), never asked for."""
    _, compiled = build(core_cli, "chg")
    assert compiled.course.audio is None and compiled.audio_items == {}
    assert compiled.course.facets == ["recognize", "produce", "read-script", "write-script"]
    assert compiled.orthographies == [CHG_AR]
    arabic = regex.compile(r"[\p{Script_Extensions=Arabic}\u200c]+")
    lines = 0

    def check(text: dict[str, Any], where: str) -> None:
        words = [t for t in text["tokens"] if t["kind"] == "lexical"]
        assert words, where
        for t in words:
            assert arabic.fullmatch(t["surface"]), (where, t["surface"])
            reading = t["readings"]["schluessel"]
            assert SCHLUESSEL.fullmatch(unicodedata.normalize("NFD", reading)), (where, reading)
            assert t["ruby"]["schluessel"] == [{"base": t["surface"], "text": reading}], where

    for s in sentences(compiled):
        assert sorted(s["forms"]) == [CHG_AR], s["id"]
        assert "reverse" in s["forms"][CHG_AR], s["id"]
        check(s["forms"][CHG_AR]["text"], s["id"])
        lines += 1
    for unit in bundled(compiled):
        for story in unit.get("stories", []):
            for step in story["steps"]:
                if "line" in step:
                    assert sorted(step["line"]["forms"]) == [CHG_AR], story["id"]
                    check(step["line"]["forms"][CHG_AR], story["id"])
                    lines += 1
    assert lines > 500
    # Word cards too: every lexeme's spelling, a verb's stem included (بار- reads bar), which no
    # sentence shows alone: the entry gives its own reading (ADR 0129).
    stems = 0
    for k in lexemes(compiled):
        for form in k.get("forms", {}).get(CHG_AR, []):
            check(form, k["id"])
            stems += form["tokens"][-1]["surface"] == "-"
    assert stems > 50


def test_chaghatay_alphabet_track(core_cli: CoreCli) -> None:
    """chg's script track (ADR 0088, 0128, 0133): eight alphabet nodes in the Arabic script, each
    lexeme spelled with the letters taught by then and asked as its pinned Schluessel reading, the
    one its word card shows; a letter, which stands for several sounds, as its own form in
    Schluessel's transliteration. That orthography is the track's Latin side only: the course
    teaches the Arabic."""
    _, compiled = build(core_cli, "chg")
    letters = [g for u in bundled(compiled) for g in u.get("graphemes", [])]
    forms = {
        k["id"]: {o: "".join(t["surface"] for t in f[0]["tokens"]) for o, f in k["forms"].items()}
        for k in [*lexemes(compiled), *letters]
        if "forms" in k
    }
    readings = {
        k["id"]: " ".join(
            t["readings"]["schluessel"]
            for t in k["forms"][CHG_AR][0]["tokens"]
            if t["kind"] == "lexical"
        )
        for k in lexemes(compiled)
        if CHG_AR in k.get("forms", {})
    }
    nodes = [n for u in bundled(compiled) for n in u["nodes"] if n["kind"] == "script"]
    assert len(nodes) == 8
    words = 0
    for node in nodes:
        alphabet = node["alphabet"]
        assert alphabet["orthography"] == CHG_AR
        for item in [*alphabet["letters"], *alphabet["lexemes"]]:
            text = "".join(t["surface"] for t in item["text"]["tokens"])
            latin = "".join(t["surface"] for t in item["latin"]["tokens"])
            assert item["latin"]["orthography"] == CHG_LA
            assert forms[item["id"]][CHG_AR] == text, item["id"]
            if item in alphabet["letters"]:
                assert forms[item["id"]][CHG_LA] == latin, item["id"]
            else:
                assert readings[item["id"]] == latin, item["id"]
        assert len(alphabet["lexemes"]) >= 4, node["id"]
        words += len(alphabet["lexemes"])
    assert words >= 40


def _quoted(text: dict[str, Any]) -> list[tuple[str, dict[str, str]]]:
    """A text's runs that quote the language taught (ADR 0161), each with its quote."""
    runs: list[tuple[str, dict[str, str]]] = []
    previous: dict[str, str] | None = None
    for t in cast(list[dict[str, Any]], text["tokens"]):
        quote = cast(dict[str, str] | None, t.get("quote"))
        if quote is not None and quote == previous:
            runs[-1] = (runs[-1][0] + str(t["surface"]), quote)
        elif quote is not None:
            runs.append((str(t["surface"]), quote))
        previous = quote
    return runs


def test_english_quoting_persian_marks_the_persian_as_persian(core_cli: CoreCli) -> None:
    """A form's name in English that cites Persian (ADR 0161): the cited words, a hyphen joined to
    one and what stands between two of them are Persian, in fa-Arab/standard; the English around
    them is not; and the language taught's own text quotes nothing."""
    _, compiled = build(core_cli, "fa")
    labels = cast(list[dict[str, Any]], lexicon_json(compiled.lexicon)["labels"])
    names = {
        "".join(str(t["surface"]) for t in label["gloss"]["en"]["tokens"]): label["gloss"]["en"]
        for label in labels
    }
    persian = {"lang": "fa-Arab-IR", "orthography": "fa-Arab/standard"}
    assert _quoted(names["was (بود-): we"]) == [("بود-", persian)]
    cited = next(t for n, t in names.items() if n.startswith("present without mi- ("))
    assert _quoted(cited) == [("دارم, خواهم", persian)]
    for s in sentences(compiled):
        for form in cast(dict[str, dict[str, Any]], s["forms"]).values():
            assert not any("quote" in t for t in form["text"]["tokens"]), s["id"]


def test_support_text_citing_no_other_script_quotes_nothing(core_cli: CoreCli) -> None:
    _, compiled = build(core_cli, "uz")
    for s in sentences(compiled):
        for translation in cast(dict[str, dict[str, Any]], s.get("translations", {})).values():
            assert not any("quote" in t for t in translation["text"]["tokens"]), s["id"]
