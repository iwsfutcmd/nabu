# Gloss labels: a draft for ADR 0164

The table as the owner settled it on 2026-12-01 ([ADR 0164](../adr/0164-gloss-labels-and-unimorph.md), Accepted).
The data is [packages/katantra/languages/gloss-labels.yaml](../../packages/katantra/languages/gloss-labels.yaml) (schemas/gloss-labels.schema.json), with
each language's overrides in its language.yaml (`glossLabels`: grc's perfect) and a lexeme's own label in its entry
(`label`). Core works each bound lexeme's label out (`glossLabel`), and the compiler writes it into the bundle. This
page records the lexicons as they stood on that day: every row is REVIEW.

A label comes from Leipzig's standard abbreviations (Comrie, Haspelmath & Bickel 2008) where one means the value,
else UniMorph's (Sylak-Glassman 2016), else the UD value in capitals. A row that departs from that order says why.
No two values of one language share a label, and no label says more than the values the lexicon stores.

Rows: 61, every UD value a bound lexeme brings (`realises`) and the two features that label a bound
lexeme bringing none (`Poss`, `PartType`). From Leipzig: 40 (apc's participle among them), from
UniMorph: 12, UD's in capitals: 9 (hbo's absolute infinitive among them). Two values
are ours, not UD's: apc `Aspect=Part` and hbo `VerbForm=InfAbs`.

## The table

| UD value | Label | From | Languages | Note |
|---|---|---|---|---|
| `Person=1` | 1 | Leipzig | apc arb bar chg es fa grc hbo sk uz |  |
| `Person=2` | 2 | Leipzig | apc arb bar chg es fa grc hbo sk uz |  |
| `Person=3` | 3 | Leipzig | apc arb bar chg es fa grc hbo sk uz |  |
| `Number=Sing` | SG | Leipzig | apc arb bar chg es fa grc hbo sk uz |  |
| `Number=Plur` | PL | Leipzig | apc arb bar chg es fa grc hbo sk uz yue |  |
| `Number=Dual` | DU | Leipzig | apc arb hbo |  |
| `Gender=Masc` | M | Leipzig | apc arb bar es grc hbo sk |  |
| `Gender=Fem` | F | Leipzig | apc arb bar es grc hbo sk |  |
| `Gender=Neut` | N | Leipzig | bar es grc sk |  |
| `Animacy=Anim` | ANIM | UniMorph | sk |  |
| `Animacy=Inan` | INAN | UniMorph | sk |  |
| `Case=Nom` | NOM | Leipzig | arb bar chg grc sk uz |  |
| `Case=Acc` | ACC | Leipzig | apc arb bar chg grc sk uz |  |
| `Case=Gen` | GEN | Leipzig | arb chg grc sk uz |  |
| `Case=Dat` | DAT | Leipzig | apc bar chg grc sk uz |  |
| `Case=Loc` | LOC | Leipzig | chg sk uz |  |
| `Case=Ins` | INS | Leipzig | sk |  |
| `Case=Abl` | ABL | Leipzig | chg uz |  |
| `Case=Voc` | VOC | Leipzig | grc |  |
| `Case=Equ` | EQTV | UniMorph | chg |  |
| `Case=Ter` | TERM | UniMorph | uz |  |
| `Case=Lat` | LAT | UD | hbo | neither has a lative; Leipzig's ALL (allative) is narrower. Hebraists say directive: DIR? |
| `Definite=Def` | DEF | Leipzig | arb |  |
| `Definite=Ind` | INDF | Leipzig | arb fa |  |
| `Definite=Cons` | CONS | UD | arb hbo | UniMorph's PSSD (possessed) is narrower: a construct heads more than a possessor (בְּנֵי, sons of). Semitists write CS or CSTR |
| `Degree=Cmp` | CMPR | UniMorph | chg fa grc sk uz | never COMP: Leipzig's COMP is the complementizer |
| `Degree=Sup` | SPRL | UniMorph | fa sk |  |
| `Polarity=Neg` | NEG | Leipzig | chg es fa sk uz |  |
| `Voice=Pass` | PASS | Leipzig | apc arb chg hbo sk |  |
| `Voice=Mid` | MID | UniMorph | grc |  |
| `Tense=Pres` | PRS | Leipzig | bar chg es fa grc sk uz |  |
| `Tense=Past` | PST | Leipzig | bar chg es fa grc hbo sk uz |  |
| `Tense=Fut` | FUT | Leipzig | chg es grc hbo sk |  |
| `Tense=Imp` | PST.IPFV | Leipzig | es | es: one UD value, two labels, as McCarthy et al. map it to UniMorph (PST;IPFV). IPFV alone? |
| `Aspect=Imp` | IPFV | Leipzig | apc arb chg fa grc hbo uz |  |
| `Aspect=Perf` | PFV | Leipzig | apc arb chg grc hbo | UD's Perf is the perfect and the perfective alike; grc overrides it (PRF) |
| `Aspect=Prog` | PROG | Leipzig | uz |  |
| `Aspect=Hab` | HAB | UniMorph | chg |  |
| `Aspect=Part` | PTCP | ours | apc | apc's participle, stored as an aspect (not a UD value); Leipzig's participle |
| `Mood=Ind` | IND | Leipzig | apc arb bar es grc hbo sk | left out beside another value |
| `Mood=Sub` | SBJV | Leipzig | apc arb bar es fa grc |  |
| `Mood=Imp` | IMP | Leipzig | apc arb bar chg es grc hbo sk uz |  |
| `Mood=Cnd` | COND | Leipzig | chg es sk uz |  |
| `Mood=Prp` | PURP | Leipzig | chg | UniMorph's PURP (general purposive) agrees |
| `Mood=Opt` | OPT | UniMorph | chg hbo uz | UniMorph's OPT is optative-desiderative; uz keeps Des apart |
| `Mood=Jus` | JUS | UD | arb chg hbo | UniMorph's IMP is imperative-jussive, and hbo, arb, chg keep the two apart |
| `Mood=Des` | DES | UD | uz | UniMorph's OPT is optative-desiderative, and uz keeps the two apart |
| `Evident=Nfh` | NFH | UniMorph | chg |  |
| `VerbForm=Fin` | FIN | UniMorph | arb bar chg es fa grc hbo sk uz | left out beside another value |
| `VerbForm=Inf` | INF | Leipzig | bar es fa grc hbo sk uz |  |
| `VerbForm=Part` | PTCP | Leipzig | arb bar chg es fa grc hbo sk uz |  |
| `VerbForm=Conv` | CVB | Leipzig | chg uz |  |
| `VerbForm=Vnoun` | NMLZ | Leipzig | uz | UniMorph: V.MSDR |
| `VerbForm=Ger` | GER | UD | es | neither has a gerund; es's gerundio works as a converb: CVB? |
| `VerbForm=InfAbs` | INFABS | ours | hbo | hbo's absolute infinitive (not a UD value); never INF.ABS, whose ABS is Leipzig's absolutive |
| `NumType=Ord` | ORD | UD | chg |  |
| `Variant=Long` | LONG | UD | fa | fa هست beside است |
| `Variant=Short` | SHORT | UD | fa | fa's short infinitive |
| `Polite=Form` | FORM | UniMorph | chg uz |  |
| `Poss=Yes` | POSS | Leipzig | apc fa | a bound pronoun's own feature |
| `PartType=Int` | Q | Leipzig | chg hbo uz | a bound particle's own feature |
| `Ezafe=Yes` | EZ | ours | fa | added 2026-12-01 when fa's ezafe came to bring a value (ADR 0166); UD has no such feature |

A language overrides a row only where UD's value covers two meanings, in its language.yaml (`glossLabels`, once
built), with its reason:

| Language | UD value | Label | Why |
|---|---|---|---|
| grc | `Aspect=Perf` | PRF | grc's `perf` is the Greek perfect, not a perfective |

## A lexeme's label

- A bound lexeme that brings values (`realises`) is labelled by them, joined by "." in this order: Polarity,
  Voice, Tense, Aspect, Mood, Evident, VerbForm, Case, Person and Number, Gender, Animacy, Definite, Degree,
  NumType, Variant, Polite. Person and number run together (3SG); a value alone stands alone (IMP.2, 3).
- A possessor's values follow, then POSS (2SG.F.POSS); an object's, then OBJ (3PL.M.OBJ). A formal person goes
  with the layer that names the person (2.FORM.POSS).
- `VerbForm=Fin` and `Mood=Ind` are left out beside another value (es `pres`: PRS); alone, they are the label (apc
  b-: IND).
- A value of several (grc's neuter `Case=Acc,Nom,Voc`) is its labels joined by "/" in the table's order: NOM/ACC/VOC.
- A bound lexeme that brings no value is labelled by its own `Case`, `Person`, `Number`, `Gender`, `Poss` and
  `PartType=Int` where it has them (apc -li: DAT.1SG; the question particles: Q), after a label of its own where the
  lexicon would state one (chg's copula: COP.1SG; fa's and chg's ezafe: EZ; uz -ta: CLF). Otherwise it is glossed
  by its meaning, the first sense of its gloss in the support language, words joined by "." (hbo הַ: the).
- A free lexeme is glossed by its meaning.

## Bound lexemes that bring no value

71 bound lexemes bring no value. 41 are labelled by their own features,
6 by a label of their own and their features, 5 by a label of their own
and 19 by their meaning.

| Language | Lexeme | Label | How |
|---|---|---|---|
| apc | `3a` | to | by meaning |
| apc | `b` | in | by meaning |
| apc | `hal` | this | by meaning |
| apc | `la` | for | by meaning |
| apc | `la-1pl` | DAT.1PL | by their own features |
| apc | `la-1sg` | DAT.1SG | by their own features |
| apc | `la-2fs` | DAT.2SG.F | by their own features |
| apc | `la-2ms` | DAT.2SG.M | by their own features |
| apc | `la-2pl` | DAT.2PL | by their own features |
| apc | `la-3fs` | DAT.3SG.F | by their own features |
| apc | `la-3ms` | DAT.3SG.M | by their own features |
| apc | `la-3pl` | DAT.3PL | by their own features |
| apc | `obj-1pl` | ACC.1PL | by their own features |
| apc | `obj-1sg` | ACC.1SG | by their own features |
| apc | `obj-2fs` | ACC.2SG.F | by their own features |
| apc | `obj-2ms` | ACC.2SG.M | by their own features |
| apc | `obj-2pl` | ACC.2PL | by their own features |
| apc | `obj-3fs` | ACC.3SG.F | by their own features |
| apc | `obj-3ms` | ACC.3SG.M | by their own features |
| apc | `obj-3pl` | ACC.3PL | by their own features |
| apc | `poss-1pl` | 1PL.POSS | by their own features |
| apc | `poss-1sg` | 1SG.POSS | by their own features |
| apc | `poss-2fs` | 2SG.F.POSS | by their own features |
| apc | `poss-2ms` | 2SG.M.POSS | by their own features |
| apc | `poss-2pl` | 2PL.POSS | by their own features |
| apc | `poss-3fs` | 3SG.F.POSS | by their own features |
| apc | `poss-3ms` | 3SG.M.POSS | by their own features |
| apc | `poss-3pl` | 3PL.POSS | by their own features |
| apc | `w` | and | by meaning |
| arb | `bi` | with | by meaning |
| arb | `fa` | so | by meaning |
| arb | `ka` | like | by meaning |
| arb | `li` | for | by meaning |
| arb | `sa` | FUT | by a label of their own |
| arb | `wa` | and | by meaning |
| chg | `cop.1p` | COP.1PL | by a label of their own and their features |
| chg | `cop.1s` | COP.1SG | by a label of their own and their features |
| chg | `cop.2` | COP.2 | by a label of their own and their features |
| chg | `cop.2pl` | COP.2PL | by a label of their own and their features |
| chg | `cop.2s` | COP.2SG | by a label of their own and their features |
| chg | `cop.3pl` | COP.3PL | by a label of their own and their features |
| chg | `dur` | COP | by a label of their own |
| chg | `ezafe` | EZ | by a label of their own |
| chg | `ke` | that | by meaning |
| chg | `q` | Q | by their own features |
| fa | `poss-1pl` | 1PL.POSS | by their own features |
| fa | `poss-1sg` | 1SG.POSS | by their own features |
| fa | `poss-2pl` | 2PL.POSS | by their own features |
| fa | `poss-2sg` | 2SG.POSS | by their own features |
| fa | `poss-3pl` | 3PL.POSS | by their own features |
| fa | `poss-3sg` | 3SG.POSS | by their own features |
| hbo | `be` | in | by meaning |
| hbo | `ha` | the | by meaning |
| hbo | `ha.q` | Q | by their own features |
| hbo | `ke` | like | by meaning |
| hbo | `le` | to | by meaning |
| hbo | `min` | from | by meaning |
| hbo | `sfx-1cp` | 1PL | by their own features |
| hbo | `sfx-1cs` | 1SG | by their own features |
| hbo | `sfx-2fs` | 2SG.F | by their own features |
| hbo | `sfx-2mp` | 2PL.M | by their own features |
| hbo | `sfx-2ms` | 2SG.M | by their own features |
| hbo | `sfx-3fs` | 3SG.F | by their own features |
| hbo | `sfx-3mp` | 3PL.M | by their own features |
| hbo | `sfx-3ms` | 3SG.M | by their own features |
| hbo | `she` | who | by meaning |
| hbo | `we` | and | by meaning |
| uz | `chi` | what.about | by meaning |
| uz | `count` | CLF | by a label of their own |
| uz | `q` | Q | by their own features |

## Every bound lexeme that brings values, as the draft labels it

- **apc** (27): `dual` DU; `fs` SG.F; `fs.verb` SG.F; `imp` IMP.2; `impf-1pl` IPFV.1PL; `impf-1sg` IPFV.1SG; `impf-2` IPFV.2; `impf-3` IPFV.3; `impf-3fs` IPFV.3SG.F; `ind` IND; `ms` SG.M; `ms.verb` SG.M; `pass` PASS; `perf-1pl` PFV.1PL; `perf-1sg` PFV.1SG; `perf-2fs` PFV.2SG.F; `perf-2ms` PFV.2SG.M; `perf-2pl` PFV.2PL; `perf-3fs` PFV.3SG.F; `perf-3ms` PFV.3SG.M; `perf-3pl` PFV.3PL; `pl` PL; `pl.noun` PL; `pl.verb` PL; `ptcp` PTCP; `sg` SG; `sub` SBJV.
- **arb** (67): `acc` ACC; `al` DEF; `cons` CONS; `du` DU; `dual` DU; `fem` F; `fpl` PL.F; `fpl-sound` PL; `fs` SG.F; `gen` GEN; `imp` IMP.2; `impf-1pl` IPFV.1PL; `impf-1sg` IPFV.1SG; `impf-2` IPFV.2; `impf-3` IPFV.3; `impf-3f` IPFV.3.F; `ind` IND; `indef` INDF; `jus` JUS; `masc` M; `mpl` PL.M; `mpl-sound` PL; `ms` SG.M; `nom` NOM; `obj-1pl` 1PL.OBJ; `obj-1sg` 1SG.OBJ; `obj-2du` 2DU.OBJ; `obj-2fpl` 2PL.F.OBJ; `obj-2fs` 2SG.F.OBJ; `obj-2mpl` 2PL.M.OBJ; `obj-2ms` 2SG.M.OBJ; `obj-3du` 3DU.OBJ; `obj-3fpl` 3PL.F.OBJ; `obj-3fs` 3SG.F.OBJ; `obj-3mpl` 3PL.M.OBJ; `obj-3ms` 3SG.M.OBJ; `pass` PASS; `perf-1pl` PFV.1PL; `perf-1sg` PFV.1SG; `perf-2du` PFV.2DU; `perf-2fpl` PFV.2PL.F; `perf-2fs` PFV.2SG.F; `perf-2mpl` PFV.2PL.M; `perf-2ms` PFV.2SG.M; `perf-3fdu` PFV.3DU.F; `perf-3fpl` PFV.3PL.F; `perf-3fs` PFV.3SG.F; `perf-3mdu` PFV.3DU.M; `perf-3mpl` PFV.3PL.M; `perf-3ms` PFV.3SG.M; `pl` PL; `poss-1pl` CONS.1PL.POSS; `poss-1sg` CONS.1SG.POSS; `poss-2du` CONS.2DU.POSS; `poss-2fpl` CONS.2PL.F.POSS; `poss-2fs` CONS.2SG.F.POSS; `poss-2mpl` CONS.2PL.M.POSS; `poss-2ms` CONS.2SG.M.POSS; `poss-3du` CONS.3DU.POSS; `poss-3fpl` CONS.3PL.F.POSS; `poss-3fs` CONS.3SG.F.POSS; `poss-3mpl` CONS.3PL.M.POSS; `poss-3ms` CONS.3SG.M.POSS; `ptcp` PTCP; `sg` SG; `sing` SG; `sub` SBJV.
- **bar** (21): `1pl` 1PL; `1sg` 1SG; `2pl` 2PL; `2sg` 2SG; `3pl` 3PL; `3sg` 3SG; `acc` ACC; `dat` DAT; `fs` SG.F; `imp.pl` IMP.2PL; `imp.sg` IMP.2SG; `inf` INF; `ms` SG.M; `nom` NOM; `ns` SG.N; `past` PST; `pl` PL; `pres` PRS; `ptcp` PTCP; `sg` SG; `sub` PST.SBJV.
- **chg** (51): `abl` ABL; `acc` ACC; `aor` PRS.HAB; `aor-neg` NEG.PRS.HAB; `aor.ptcp` HAB.PTCP; `ca` EQTV; `cmp` CMPR; `cond` COND; `cv-a` IPFV.CVB; `cv-may` NEG.CVB; `cv-p` PFV.CVB; `dat` DAT; `gac` CVB; `gali` PURP.CVB; `gay` FUT; `gen` GEN; `imp` IMP.2; `imp.sg` IMP.2SG; `juss` JUS.3; `let` OPT.1PL; `loc` LOC; `mis` PST.NFH; `narr` PFV.NFH; `neg` NEG; `nom` NOM; `ord` ORD; `p1p` 1PL; `p1s` 1SG; `p2` 2.FORM; `p2pl` 2PL; `p2s` 2SG; `p3` 3; `p3.dur` 3; `p3pl` PL; `pass` PASS; `past` PST; `pcp` PST.PTCP; `pl` PL; `poss1p` 1PL.POSS; `poss1s` 1SG.POSS; `poss2` 2.FORM.POSS; `poss2pl` 2PL.POSS; `poss2s` 2SG.POSS; `poss3` 3.POSS; `pp1p` 1PL; `pp1s` 1SG; `pp2` 2.FORM; `pp2pl` 2PL; `pp2s` 2SG; `pres` PRS; `vol-1s` OPT.1SG.
- **es** (24): `1pl` 1PL; `1sg` 1SG; `2pl` 2PL; `2sg` 2SG; `3pl` 3PL; `3sg` 3SG; `cond` COND; `fem` F; `fut` FUT; `ger` GER; `imp` IMP; `impf` PST.IPFV; `inf` INF; `masc` M; `neg` NEG; `neut` N; `part` PST.PTCP; `pl` PL; `pres` PRS; `pret` PST; `sg` SG; `sg.verb` SG; `subj` PRS.SBJV; `subj.impf` PST.IPFV.SBJV.
- **fa** (22): `1pl` 1PL; `1sg` 1SG; `2pl` 2PL; `2sg` 2SG; `2sg.imp` 2SG; `3pl` 3PL; `3sg` 3SG; `3sg.zero` 3SG; `comp` CMPR; `indef` INDF; `inf` INF; `inf.short` INF.SHORT; `long` LONG; `mi` IPFV; `neg` NEG; `past` PST; `pl` PL; `pl-an` PL; `pres` PRS; `ptcp` PTCP; `subj` SBJV; `sup` SPRL.
- **grc** (32): `1pl` 1PL; `1sg` 1SG; `2pl` 2PL; `2sg` 2SG; `3pl` 3PL; `3sg` 3SG; `acc.pl` ACC.PL; `acc.sg` ACC.SG; `aor` PST; `aor.sub` PST.SBJV; `cmp` CMPR; `dat.pl` DAT.PL; `dat.sg` DAT.SG; `dir.pl` NOM/ACC.PL; `dir.sg` NOM/ACC/VOC.SG; `fem` F; `fut` FUT; `gen.pl` GEN.PL; `gen.sg` GEN.SG; `imp.2pl` IMP.2PL; `imp.2sg` IMP.2SG; `impf` PST.IPFV; `inf` INF; `masc` M; `mid` MID; `neut` N; `nom.pl` NOM/VOC.PL; `nom.sg` NOM.SG; `perf` PRF; `pres` PRS; `ptcp` PTCP; `voc.sg` VOC.SG.
- **hbo** (38): `coh` IPFV.OPT; `cons` CONS; `dir` LAT; `du` DU; `fp` PL.F; `fp.verb` PL.F; `fs` SG.F; `fs.verb` SG.F; `impf-1cp` 1PL; `impf-1cs` 1SG; `impf-2` 2; `impf-3` 3; `impf-3fs` 3SG.F; `impv` IMP.2; `inf` INF; `infabs` INFABS; `jus` IPFV.JUS; `mp` PL.M; `mp.verb` PL.M; `ms` SG.M; `ms.verb` SG.M; `pass` PASS; `perf-1cp` 1PL; `perf-1cs` 1SG; `perf-2fp` 2PL.F; `perf-2fs` 2SG.F; `perf-2mp` 2PL.M; `perf-2ms` 2SG.M; `perf-3cp` 3PL; `perf-3fs` 3SG.F; `perf-3ms` 3SG.M; `pl` PL; `ptc` PTCP; `qatal` PFV; `sg` SG; `wayyiqtol` PST.PFV; `weqatal` FUT.IPFV; `yiqtol` IPFV.
- **sk** (38): `1pl` 1PL; `1sg` 1SG; `2pl` 2PL; `2sg` 2SG; `3pl` 3PL; `3sg` 3SG; `acc.pl` ACC.PL; `acc.sg` ACC.SG; `anim` ANIM; `cmp` CMPR; `cnd` COND; `dat.pl` DAT.PL; `dat.sg` DAT.SG; `fem` F; `fut` FUT; `gen.pl` GEN.PL; `gen.sg` GEN.SG; `imp.1pl` IMP.1PL; `imp.2pl` IMP.2PL; `imp.2sg` IMP.2SG; `inan` INAN; `inf` INF; `ins.pl` INS.PL; `ins.sg` INS.SG; `loc.pl` LOC.PL; `loc.sg` LOC.SG; `masc` M; `neg` NEG; `neut` N; `nom.pl` NOM.PL; `nom.sg` NOM.SG; `pass` PASS.PTCP; `pres` PRS; `pst.f` PST.PTCP.SG.F; `pst.m` PST.PTCP.SG.M; `pst.n` PST.PTCP.SG.N; `pst.pl` PST.PTCP.PL; `sup` SPRL.
- **uz** (40): `abl` ABL; `acc` ACC; `comp` CMPR; `cond` COND; `cop-1pl` 1PL; `cop-1sg` 1SG; `cop-2` 2.FORM; `cop-2sg` 2SG; `cvb-a` IPFV.CVB; `cvb-b` CVB; `dat` DAT; `gen` GEN; `imp` IMP.2.FORM; `imp.sg` IMP.2SG; `inf` INF; `loc` LOC; `neg` NEG; `nom` NOM; `opt-1pl` OPT.1PL; `opt-3` OPT.3; `p3` 3; `p3pl` PL; `past` PST; `past-1pl` 1PL; `past-1sg` 1SG; `past-2` 2.FORM; `past-2sg` 2SG; `pcp` PST.PTCP; `pl` PL; `poss-1pl` 1PL.POSS; `poss-1sg` 1SG.POSS; `poss-2` 2.FORM.POSS; `poss-2sg` 2SG.POSS; `poss-3` 3.POSS; `pres` PRS; `pres-3sg` 3; `prog` PROG; `term` TERM; `vn` NMLZ; `want` DES.
- **yue** (1): `pl` PL.

lzh and tok have no bound lexeme; yue has one (哋, PL).

## The owner's answers (2026-12-01)

- es's imperfect: PST.IPFV. The Semitic conjugations: PFV and IPFV everywhere. grc's aorist: PST.
- A zero is written ∅ with its label. Order: case before number, gender after number (GEN.SG, 3SG.M, SG.F).
- The construct state CONS; hbo's directional -â LAT; es's gerundio GER; uz -ta CLF; arb sa- FUT.
- The copula: COP and its person (COP.1SG) where it is a word of its own (chg). uz's endings (`cop-1sg` …) are also
  a present verb's person endings (bor-a-man), so they stay 1SG: COP would mislabel every verb (found while building;
  for the owner). `VerbForm=Fin` and `Mood=Ind` are left out beside
  another value.
- In a right-to-left course the line follows the script, right to left: the primary orthography dictates the order,
  never the annotations (the owner's general policy).
