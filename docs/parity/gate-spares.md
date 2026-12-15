# Gate spares: targets the simulation leaves stuck (#101)

The owner's answer C to #34's question 4 (ADR 0173, Rulings of 2026-12-15): one pass counts for every open target its
sentence tests (#101, built), then spares only where the simulation still shows targets stuck. This file lists them, per
course and track, for the gate builder (#33) to write a second sentence for those slots alone.

Measured 2026-12-15 with the simulated learner of `packages/core/test/gate.test.ts` (seed 41, ability 1.3, two
sessions a day, following the path, gates on) over 300 days. One learner: a list to start from, not a census.

## Targets learned

| Pool | Day | Before #101 | After |
|---|---|---|---|
| chg | 60 | 3/204 | 19/204 |
| chg | 120 | 38/204 | 105/204 |
| chg | 180 | 78/204 | 117/204 |
| chg | 240 | 95/204 | 141/204 |
| chg | 300 | 117/204 | 146/204 |
| jv | 60 | 0/195 | 0/195 |
| jv | 120 | 19/195 | 23/195 |
| jv | 180 | 43/195 | 57/195 |
| jv | 240 | 62/195 | 85/195 |
| jv | 300 | 81/195 | 100/195 |

The closed-first tracks were not run to 300 days (each run is near an hour on a shared four-core container);
`NABU_GATE_DAYS=300` on `gate.test.ts` gives their standings.

## Stuck at day 300 (ready, not learned), after #101

Ready and not learned on day 300. This overcounts: some of these still had a fresh sentence and were only waiting
(after a miss, or for a cycle's other target). Before writing a spare, the builder should check that the target has
no sentence left that the learner could still be offered.

### chg (main track): 27

```
lexeme:dur|after.endsIn={NJ}*
lexeme:toqquz
lexeme:cmp
reading:schluessel|ک=k
rule:chg-fleeting-n|n
lexeme:aor-neg
lexeme:poss2s
lexeme:poss.pl
lexeme:poss1s|else
lexeme:sakkiz
lexeme:ezafe
reading:schluessel|=i~free
lexeme:on
lexeme:yana
spell:chg-Latn/schluessel|find=G;after={VL}\+
lexeme:andaq
lexeme:ikkawlan
lexeme:keyin
lexeme:chand
lexeme:taqi
lexeme:tamam
rule:chg-fleeting-vowel|drop
reading:schluessel|=e~free
lexeme:ke
lexeme:shu
lexeme:bizlar
lexeme:san|before.startsIn=n
```

### jv (main track): 51

```
lexeme:ngendi
lexeme:isih
lexeme:taksih
lexeme:sanget
lexeme:menyang
lexeme:dhateng
lexeme:sapunika
lexeme:sepuluh
lexeme:sedasa
lexeme:kaliyan
rule:jv-nasal|p
rule:jv-nasal|s
rule:jv-nasal|k
rule:jv-nasal|b
spell:jv-Java/simplified|find=m;before=[bcdgjkpt];at=start
rule:jv-nasal|d
spell:jv-Java/simplified|find=n;before=[bcdjkpt];at=start
rule:jv-nasal|g
spell:jv-Java/simplified|find=ng;before=[bcdgjkpt];at=start
spell:jv-Java/simplified|find=ꦔ;after=({V}|{S}|ꦉ|ꦊ|ꦽ|ꦼ);before=({K}|{S}|ꦉ|ꦊ|$)
lexeme:av|before.class=bare-active
spell:jv-Java/simplified|find={V};after=[iéè]
spell:jv-Java/simplified|find=(dh|th|ny|ng|[hncrkdtswlpjymgbfvz]):y
lexeme:amarga
lexeme:amargi
spell:jv-Java/simplified|find=(dh|th|ny|ng|[hncrkdtswlpjymgbfvz]):r
lexeme:akeh
lexeme:kabeh
lexeme:mung
lexeme:namung
lexeme:sing
lexeme:sampun.dont
spell:jv-Java/simplified|find=(dh|th|ny|ng|[hncrkdtswlpjymgbfvz]):l
lexeme:imp
spell:jv-Java/simplified|find=(dh|th|ny|ng|[hncrkdtswlpjymgbfvz]):w
spell:jv-Java/simplified|find={V};at=start
spell:jv-Java/simplified|find=ꦫe
lexeme:irr
lexeme:in|else
lexeme:aken|after.endsIn={V}
rule:jv-suffix-vowel|u
rule:jv-suffix-pasangan|i
spell:jv-Java/simplified|find=(dh|th|ny|ng|[hncrkdtswlpjymgbfvz]):s
rule:jv-suffix-vowel|e
rule:jv-imperative|caus-v
lexeme:ke|else
lexeme:ka|else
spell:jv-Java/simplified|find={V};after=[ae]
spell:jv-Java/simplified|find=(dh|th|ny|ng|[hncrkdtswlpjymgbfvz]):c
spell:jv-Java/simplified|find=(dh|th|ny|ng|[hncrkdtswlpjymgbfvz]):g
spell:jv-Java/simplified|find=ꦲ;before=({K}|{S}|ꦉ|ꦊ|$)
```
