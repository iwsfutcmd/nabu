# Classical Chinese (lzh): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-03 for [ADR 0162](../adr/0162-tracks.md) (tracks); every line REVIEW.
- Sources: Pulleyblank, *Outline of Classical Chinese Grammar* (1995), cited by section and printed page; readings from
  Baxter & Sagart's *Old Chinese Reconstruction* (2015 list) by the row whose gloss matches the sense, Kroll's
  *Student's Dictionary of Classical and Medieval Chinese* (2017) where they lack it, literary Jyutping checked against
  the Middle Chinese tone (as `nabu/notes/lzh/readings.md` does for the main track). The track's own notes (the
  inventory, Pulleyblank's OCR) were never kept in the reference library. Facts only; no example of Pulleyblank's is
  copied.
- Every sentence is drafted by an LLM and awaits a reviewer; the passages are public-domain texts as the received
  editions give them, to be checked against a printed edition.

## What counts as closed

`packages/katantra/languages/lzh/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ;
- what Pulleyblank treats as closed sets beside them (`also`): the negatives (XI: 不 弗 毋 勿 未 莫 非 微), the
  question adverbs (IX.3: 安 焉 惡 曷 胡 盍), existential 有 and 無, 為 and 曰, the modal verbs (V.4, XII.4: 能 可 得 欲
  足 宜 敢 請 使), the preverbal time and aspect words (XII.1, XII.3: 已 既 嘗 曾 將 方 始 猶 尚), the words of scope and
  degree (XIII: 皆 各 每 凡 盡 俱 亦 又 復 再 甚 唯 獨 直 徒 咸 悉 益 最), the sentence connectives (XV: 則 斯 即 乃 遂
  因 故 是以 是故 然則 然後 雖然), the pronominal adverbs (然 否 爾), 自 "oneself" (XIII.4) and 相 "each other", and
  the localizers 上 下 中 前.

## The track

`courses/lzh/course.yaml` `tracks: [closed-first]`: eleven closed units (`courses/lzh/units/cf01.yaml` … `cf11.yaml`),
53 lessons and 423 sentences (many short, since a sentence may bring in only one new word), no stories. First written by
a generator never kept in the reference library: the units are the source (#121, 2026-12-15), edited directly. Its
generator (`gen.py`, one spec a unit, each token pinning its lexeme's Pinyin, Jyutping and Baxter; `check.py` checked a
spec before a build; `wire.py` wrote the track, the new lexemes and `closed`) is lost; pin a new token's three readings
by hand, from the course's tokens of the same lexeme.

| Unit | What it teaches |
|---|---|
| cf01 | A，B也 and 非; 我 吾 汝 爾 女 子 (you); 此 是 彼; 其 and 之 (of) |
| cf02 | 有 and 無; 一 to 十, 百 千 萬, 有 (and) in 十有五, 兩 半 再; 或, 皆 |
| cf03 | 之 (it) and 不, 弗 and 矣; 未 已 既, the pronoun before the verb after a negative (王不我知); 嘗 曾 將 為; 方 始 猶 尚 |
| cf04 | 乎 何 誰; 孰 安 焉; 與 (歟) 邪 哉 否 曰; 奚 胡 曷 盍 惡; 何如 如何 幾何 |
| cf05 | 而 與 及; 則 斯 即 且; 乃 遂 因 故; 然 是以 是故 然則 然而; 然後 雖 雖然 苟 |
| cf06 | 以 於 自; 從 由 為 (for); 焉 (there), 諸 (之於), 于; 用 乎 (at) 如 若; 爾 (thus); 上 中 下 前, 多少 |
| cf07 | 能 可 可以; 足 足以 得; 欲 宜 敢 必; 當 請 使; 其 (surely) 豈 蓋 寧 |
| cf08 | 者 所 and X人有…者; 所以 所謂; 自 (oneself) 己 相; 夫 若 (you) 予 斯; 茲 and the passive 為 A V |
| cf09 | 毋 勿; 莫 微; 而已 耳 唯; 獨 直 徒 |
| cf10 | 各 每 凡 諸; 盡 俱 亦 又 and 不亦…乎; 復 甚 遽; 若 (if) 使 (if) |
| cf11 | 是 (the later copula); 咸 悉; 益 最; 殆 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units, 30 lessons and 228 sentences, each
teaching the words of a public-domain passage and ending with it as the unit's story: Analects 2.11, 7.22, 4.17 and
15.24; Mencius 1A3 (fifty paces); Mencius 2A2 (helping the sprouts grow); Zhuangzi 2 (the butterfly dream); Han Feizi
32 (the man of Zheng buys shoes); Lüshi chunqiu 15.8 (his father swims well); Shiji 6 (calling a deer a horse); Liu
Zongyuan's 江雪. None is a passage the main track reads.

## Changes it needed

- 200 new lexemes (each with its source in its notes): 91 closed words and hosts of the closed phase, the rest the
  passages' words. Homographs read apart take a suffix: 為.for wèi, 若.if, 若.you, 方.just, 由.from, 從.from, 焉.there,
  諸.fusion, 其.modal, 殆.prob, 耳.er, 夫.excl, 斯.then, 爾.thus, 使.if, 乎.at; in the passages 長 zhǎng
  "grow", 度.duo duó "measure", 之.go "go to", 中.hit zhòng, 足.foot, 故.old, 喻.pleased, 無.neg (written for 毋).
- 何以, 如此, 若是 are written as two tokens, as the main track writes 何以 (a lexeme of its own would shadow 何 and 以
  in the glossary).
- `exemplarsExtra` gains 曷 盍 遂 苟 咸 and the passages' 丞 刃 喻 寡 履 恕 悖 揠 昔 栩 槁 畏 笠 蓑 蘧 閔 (CLDR's zh_Hant
  lacks them).

## Not taught, or to check

- 靡 and 罔 (there is none) are archaic (the Odes and Documents): no sentence of this prose uses them, and they are
  left out.
- 是 as a copula (cf11) is later style: those sentences' accept sets take the classical A，B也 too. 爾 (thus) as a
  final predicate (學之道爾也) and 如何 written whole (where the classics split 如 X 何) are the drafter's choices.
- Readings flagged in the inventory: 曷 hot3, 寧 "rather" nìng / ning6 / nengH (Kroll p. 326), 靡 mei5, 始 ci2, 予 jyu4,
  當 dong1, 焉 jin1 (question) against jin4 (final); 槁 gou2, 操 cou1, 笠 lap1 (today's, not the Middle Chinese
  reflex); 忘 wàng / mjang; 聽 tīng / theng.
- 可/足 + verb as a passive is stated in the glosses, not yet a named rule.

## The inventory

Every closed lexeme with the unit and lesson of the track that introduces it (first made by the lost generator's
`inventory.py`, kept by hand since; the Pulleyblank column is filled for the lexemes the track added, whose notes cite
him).

| Class | Lexeme | Written | Pinyin / Jyutping / Baxter | Gloss | Pulleyblank | Unit | Lesson |
|---|---|---|---|---|---|---|---|
| PRON | 其 | 其 | qí / kei4 / gi | his, her, its, their; the (one just mentioned) |  | cf01 | of |
| PRON | 吾 | 吾 | wú / ng4 / ngu | I, my: before the word it goes with (as subject or possessive, or as an object between a negative and its verb: 不吾知); after a verb or alone, 我 |  | cf01 | i-and-you |
| PRON | 女.ru | 女 | rǔ / jyu5 / nyoX | you (read rǔ, = 汝) |  | cf01 | you |
| PRON | 子.you | 子 | zǐ / zi2 / tsiX | you (polite: “sir”, “my friend”) |  | cf01 | you |
| PRON | 彼 | 彼 | bǐ / bei2 / pjeX | that, those; the other one, he | IX.2c, p. 86 | cf01 | this-and-that |
| PRON | 我 | 我 | wǒ / ngo5 / ngaX | I; me |  | cf01 | it-is |
| PRON | 是 | 是 | shì / si6 / dzyeX | this, that (pointing back) |  | cf01 | this-and-that |
| PRON | 此 | 此 | cǐ / ci2 / tshjeX | this, here |  | cf01 | this-and-that |
| PRON | 汝 | 汝 | rǔ / jyu5 / nyoX | you |  | cf01 | i-and-you |
| PRON | 爾 | 爾 | ěr / ji5 / nyeX | you |  | cf01 | you |
| PRON | 或 | 或 | huò / waak6 / hwok | someone, some people |  | cf02 | both-some-all |
| PRON | 之 | 之 | zhī / zi1 / tsyi | him, her, it, them (after a verb) |  | cf03 | object |
| PRON | 何 | 何 | hé / ho4 / ha | what; why; how |  | cf04 | questions |
| PRON | 奚 | 奚 | xī / hai4 / hej | what? why? where? | IX.3b(ii | cf04 | why |
| PRON | 孰 | 孰 | shú / suk6 / dzyuwk | who? which (of them)? | IX.3a(ii | cf04 | which-where-how |
| PRON | 幾何 | 幾何 |  /  /  | how much? how many? | does not treat it; Kroll. (Pulleyblank — | cf04 | how-what |
| PRON | 誰 | 誰 | shuí / seoi4 / dzywij | who |  | cf04 | questions |
| PRON | 斯 | 斯 | sī / si1 / sje | this, here | IX.2d, p. 88 | cf05 | then |
| PRON | 多少 | 多少 | duō shǎo / do1 siu2 / ta syewX | how many, how much |  | cf06 | above-below |
| PRON | 焉.there | 焉 | yān / jin4 / hjen | there, in it, from it; (than) it | V.6b(vi | cf06 | there |
| PRON | 諸.fusion | 諸 | zhū / zyu1 / tsyo | (fusion of 之 + 於 or 之 + 乎) | V.6b(vii | cf06 | there |
| PRON | 予 | 予 | yú / jyu4 / yo | I, me | IX.1a, p. 76 | cf08 | i-you-this |
| PRON | 己 | 己 | jǐ / gei2 / kiX | oneself, self (as against others) | IX.1d, p. 83 | cf08 | oneself |
| PRON | 自.self | 自 | zì / zi6 / dzijH | oneself, by oneself (before a verb) |  | cf08 | oneself |
| PRON | 若.you | 若 | ruò / joek6 / nyak | you | IX.1b, p. 77 | cf08 | i-you-this |
| PRON | 茲 | 茲 | zī / zi1 / tsi | this, here; now | IX.2e, p. 88 | cf08 | here-and-by |
| PRON | 莫 | 莫 | mò / mok6 / mak | no one, nothing (莫能: none can) |  | cf09 | none |
| DET | 夫.fu | 夫 | fú / fu4 / bju | that, those; now (opening a topic) | IX.2h, p. 89; VIII.5d, p. 74 | cf08 | i-you-this |
| DET | 每 | 每 | měi / mui5 / mwojX | every (time); whenever | XIII.1f, p. 130 | cf10 | each |
| DET | 諸 | 諸 | zhū / zyu1 / tsyo | all the, the various | XIII.1a, p. 126 | cf10 | each |
| ADP | 以 | 以 | yǐ / ji5 / yiX | to use; with, by means of |  | cf04 | how-what |
| ADP | 上 | 上 | shàng / soeng6 / dzyangH | above, on top of; upper, highest |  | cf06 | above-below |
| ADP | 下 | 下 | xià / haa6 / haeX | below, under; the foot of |  | cf06 | above-below |
| ADP | 中 | 中 | zhōng / zung1 / trjuwng | middle; in, inside (after a noun) |  | cf06 | above-below |
| ADP | 于 | 于 | yú / jyu1 / hju | in, at, on, to |  | cf06 | there |
| ADP | 前 | 前 | qián / cin4 / dzen | in front of, before |  | cf06 | above-below |
| ADP | 從.from | 從 | cóng / cung4 / dzjowng | from (a place) |  | cf06 | from-and-for |
| ADP | 於 | 於 | yú / jyu1 / jo | at, in, from; than (after an adjective) |  | cf06 | with-at-from |
| ADP | 用 | 用 | yòng / jung6 / yowngH | use; with, by means of | V.6a(ii | cf06 | like |
| ADP | 自 | 自 | zì / zi6 / dzijH | from |  | cf06 | with-at-from |
| CCONJ | 有.you | 有 | yòu / jau6 / hjuwH | and (between a round number and what it adds: 十有五 “fifteen”; read yòu, = 又) |  | cf02 | hundreds |
| CCONJ | 且 | 且 | qiě / ce2 / tshjaeX | moreover; and also; about to | XII.3e, p. 121 | cf05 | then |
| CCONJ | 及 | 及 | jí / kap6 / gip | and (nouns); to reach, until | VII.1a, p. 61 | cf05 | and |
| CCONJ | 然而 | 然而 | rán ér / jin4 ji4 / nyen nyi | and yet, nevertheless | III.1a, p. 17 (ex. 11 | cf05 | so-it-is |
| CCONJ | 而 | 而 | ér / ji4 / nyi | and; and yet (joins two verbs or clauses) |  | cf05 | and |
| CCONJ | 與 | 與 | yǔ / jyu5 / yoX | and; with (joins two nouns, or says who one is with) |  | cf05 | and |
| SCONJ | 苟 | 苟 | gǒu / gau2 / kuwX | if really, if only | XV.2b(iii | cf05 | although |
| SCONJ | 雖 | 雖 | suī / seoi1 / swij | although; even if | XV.3a, p. 156 | cf05 | although |
| SCONJ | 使.if | 使 | shǐ / si2 / sriX | supposing, if | XV.2b(ii | cf10 | if |
| SCONJ | 若.if | 若 | ruò / joek6 / nyak | if | XV.2b(i | cf10 | if |
| PART | 之.de | 之 | zhī / zi1 / tsyi | ’s, of (joins a noun to what it describes or owns) |  | cf01 | of |
| PART | 也 | 也 | yě / jaa5 / yaeX | sentence-final particle: closes a noun predicate (A，B也 “A is B”); after a verb, states a settled fact |  | cf01 | it-is |
| PART | 矣 | 矣 | yǐ / ji5 / hiX | sentence-final particle: now, already (a new situation) |  | cf03 | now-done |
| PART | 乎 | 乎 | hū / fu4 / hu | question particle (yes-or-no questions) |  | cf04 | questions |
| PART | 哉 | 哉 | zāi / zoi1 / tsoj | exclamation particle: how …!, … indeed!; also ends a question said with feeling (天何言哉) |  | cf04 | is-it |
| PART | 與.yu | 與 | yú / jyu4 / yo | (question: is it …?) | III.1a, p. 16; XIV.2a(ii | cf04 | is-it |
| PART | 邪 | 邪 | yé / je4 / yae | (question: is it …?) | XIV.2a(ii | cf04 | is-it |
| PART | 夫.excl | 夫 |  /  /  | isn't it! (rhetorical) | XIV.2b(vi | cf08 | i-you-this |
| PART | 所 | 所 | suǒ / so2 / srjoX | what, that which (before a verb) |  | cf08 | the-one-who |
| PART | 者 | 者 | zhě / ze2 / tsyaeX | the one who …, those who … (after a verb phrase); after a noun, marks the topic; after a number, “… things” |  | cf08 | the-one-who |
| PART | 而已 | 而已 | ér yǐ / ji4 ji5 / nyi yiX | and that is all; only |  | cf09 | only |
| PART | 耳.er | 耳 | ěr / ji5 / nyiX | that's all; only, merely | XIII.2d, p. 134 | cf09 | only |
| NUM | 一 | 一 | yī / jat1 / jit | one |  | cf02 | one-to-five |
| NUM | 七 | 七 | qī / cat1 / tshit | seven |  | cf02 | six-to-ten |
| NUM | 三 | 三 | sān / saam1 / sam | three |  | cf02 | one-to-five |
| NUM | 九 | 九 | jiǔ / gau2 / kjuwX | nine |  | cf02 | six-to-ten |
| NUM | 二 | 二 | èr / ji6 / nyijH | two |  | cf02 | one-to-five |
| NUM | 五 | 五 | wǔ / ng5 / nguX | five |  | cf02 | one-to-five |
| NUM | 兩 | 兩 | liǎng / loeng5 / ljangX | two, both, a pair | VI | cf02 | both-some-all |
| NUM | 八 | 八 | bā / baat3 / peat | eight |  | cf02 | six-to-ten |
| NUM | 六 | 六 | liù / luk6 / ljuwk | six |  | cf02 | six-to-ten |
| NUM | 十 | 十 | shí / sap6 / dzyip | ten |  | cf02 | six-to-ten |
| NUM | 千 | 千 | qiān / cin1 / tshen | thousand |  | cf02 | hundreds |
| NUM | 半 | 半 | bàn / bun3 / panH | half | VI | cf02 | both-some-all |
| NUM | 四 | 四 | sì / sei3 / sijH | four |  | cf02 | one-to-five |
| NUM | 百 | 百 | bǎi / baak3 / paek | hundred |  | cf02 | hundreds |
| NUM | 萬 | 萬 | wàn / maan6 / mjonH | ten thousand; myriad | VI | cf02 | hundreds |
| AUX | 可以 | 可以 | kě yǐ / ho2 ji5 / khaX yiX | can, may (active) | V.4a, pp. 42–43 | cf07 | can |
| AUX | 宜 | 宜 | yí / ji4 / ngje | ought to, it is fitting | XII.4, p. 122 | cf07 | want-dare-must |
| AUX | 敢 | 敢 | gǎn / gam2 / kamX | dare | XII.4, p. 122 | cf07 | want-dare-must |
| AUX | 當 | 當 | dāng / dong1 / tang | ought to; at the time of | XV.4d, p. 160; XII.4, p. 122 | cf07 | ask-and-send |
| AUX | 足以 | 足以 | zú yǐ / zuk1 ji5 / tsjowk yiX | enough to, able to | V.4a, p. 43 | cf07 | enough |
| AUX | 是.cop | 是 | shì / si6 / dzyeX | to be (the copula of later Chinese) |  | cf11 | is |
| VERB | 有 | 有 | yǒu / jau5 / hjuwX | to have; there is, there are |  | cf02 | there-is |
| VERB | 無 | 無 | wú / mou4 / mju | there is no; to have no, without |  | cf02 | there-is |
| VERB | 為 | 為 | wéi / wai4 / hjwe | to do, to make; to be, to act as, to become |  | cf03 | ever-and-will |
| VERB | 曰 | 曰 | yuē / joek6 / hjwot | to say (introduces what is said) |  | cf04 | is-it |
| VERB | 如 | 如 | rú / jyu4 / nyo | be like, as; if | V.6c, p. 57; XV.2b(i | cf06 | like |
| VERB | 若 | 若 | ruò / joek6 / nyak | like, as; to be like |  | cf06 | like |
| VERB | 使 | 使 | shǐ / si2 / sriX | make, let (someone do); send | V.3, p. 40 | cf07 | ask-and-send |
| VERB | 可 | 可 | kě / ho2 / khaX | possible, acceptable; before a verb, “can be …-ed” (不可得 “cannot be had”) |  | cf07 | can |
| VERB | 得 | 得 | dé / dak1 / tok | to get, to obtain; to catch |  | cf07 | enough |
| VERB | 欲 | 欲 | yù / juk6 / yowk | to want, to desire |  | cf07 | want-dare-must |
| VERB | 能 | 能 | néng / nang4 / nong | can, to be able to |  | cf07 | can |
| VERB | 請 | 請 | qǐng / cing2 / tshjengX | please, let me; ask for | XIV.1b, p. 138 | cf07 | ask-and-send |
| ADV | 非 | 非 | fēi / fei1 / pj+j | is not (negates a noun predicate: 非A也) |  | cf01 | it-is |
| ADV | 再 | 再 | zài / zoi3 / tsojH | twice; a second time | X.4, p. 101 | cf02 | both-some-all |
| ADV | 皆 | 皆 | jiē / gaai1 / keaj | all, every one |  | cf02 | both-some-all |
| ADV | 不 | 不 | bù / bat1 / pjuw | not (negates a verb or adjective) |  | cf03 | object |
| ADV | 嘗 | 嘗 | cháng / soeng4 / dzyang | once, ever (did) | XII.3b, p. 119 | cf03 | ever-and-will |
| ADV | 始 | 始 | shǐ / ci2 / syiX | first; only then; begin to | XII.3g, p. 121 | cf03 | still |
| ADV | 將 | 將 | jiāng / zoeng1 / tsjang | about to, going to; will |  | cf03 | ever-and-will |
| ADV | 尚 | 尚 |  /  /  | still; even (… how much more) | — | cf03 | still |
| ADV | 已 | 已 | yǐ / ji5 / yiX | already |  | cf03 | not-yet |
| ADV | 弗 | 弗 | fú / fat1 / pjut | not (stronger than 不; mostly with the object left out) |  | cf03 | now-done |
| ADV | 既 | 既 | jì / gei3 / kj+jH | already; once, as soon as | XII.1a, p. 113 | cf03 | not-yet |
| ADV | 曾 | 曾 | céng / cang4 / dzong | ever; (with a negative) not even | XII.3c, p. 119 | cf03 | ever-and-will |
| ADV | 未 | 未 | wèi / mei6 / mj+jH | not yet; never (yet) | XI.2f, p. 109; XII.1b, p. 114 | cf03 | not-yet |
| ADV | 猶 | 猶 | yóu / jau4 / yuw | still, yet; (before a noun predicate) like | III.1c, p. 18 | cf03 | still |
| ADV | 何如 | 何如 | hé rú / ho4 jyu4 / ha nyo | how is it? what about …? |  | cf04 | how-what |
| ADV | 如何 | 如何 |  /  /  | what to do about …? how? | IV.8g, p. 34 | cf04 | how-what |
| ADV | 安 | 安 | ān / on1 / an | how? where? (安知 “how do you know?”, “where would you know it from?”) |  | cf04 | which-where-how |
| ADV | 惡 | 惡 | wū / wu1 / u | how? where? | IX.3c(ii | cf04 | why |
| ADV | 曷 | 曷 | hé / hot3 / hat | when? why? how? | IX.3b(iv | cf04 | why |
| ADV | 焉 | 焉 | yān / jin1 / jen | how? where? | IX.3c(i | cf04 | which-where-how |
| ADV | 盍 | 盍 | hé / hap6 / hap | why not? | IX.3b(v | cf04 | why |
| ADV | 胡 | 胡 | hú / wu4 / hu | why? how? | IX.3b(iii | cf04 | why |
| ADV | 乃 | 乃 | nǎi / naai5 / nojX | then, thereupon; only then; it is indeed | III.1b, p. 18 | cf05 | so |
| ADV | 則 | 則 | zé / zak1 / tsok | then (in the second clause: if A, then B) |  | cf05 | then |
| ADV | 即 | 即 | jí / zik1 / tsik | then, at once; is precisely; even if | XV.2c(iii | cf05 | then |
| ADV | 因 | 因 | yīn / jan1 / jin | thereupon, and so |  | cf05 | so |
| ADV | 故 | 故 | gù / gu3 / kuH | therefore; reason, cause | XV.5b, p. 162 | cf05 | so |
| ADV | 是以 | 是以 | shì yǐ / si6 ji5 / dzyeX yiX | therefore, for this reason | V.6a(i | cf05 | so-it-is |
| ADV | 是故 | 是故 | shì gù / si6 gu3 / dzyeX kuH | therefore | XV.5b, p. 162 | cf05 | so-it-is |
| ADV | 然則 | 然則 | rán zé / jin4 zak1 / nyen tsok | in that case, then | XV.2c(i | cf05 | so-it-is |
| ADV | 然後 | 然後 |  /  /  | only then, afterwards | XV.4f, p. 161 | cf05 | although |
| ADV | 遂 | 遂 | suì / seoi6 / zwijH | thereupon, and so; in the end | — | cf05 | so |
| ADV | 雖然 | 雖然 | suī rán / seoi1 jin4 / swij nyen | even so, nevertheless | XV.3a, p. 157 | cf05 | although |
| ADV | 其.modal | 其 | qí / kei4 / gi | (modal) surely, perhaps; let …! | XII.4a, p. 123; XIV.2b(ii | cf07 | surely-not |
| ADV | 寧 | 寧 | nìng / ning6 / nengH | rather, would rather | XII.4e, p. 125 | cf07 | surely-not |
| ADV | 必 | 必 | bì / bit1 / pjit | surely, certainly; must | XII.4, p. 122; III.1b, p. 18 | cf07 | want-dare-must |
| ADV | 方.just | 方 |  /  /  | just then, at that moment | XII.3f, p. 121; XV.4d, p. 160 | cf07 | ask-and-send |
| ADV | 蓋 | 蓋 | gài / goi3 / kajH | probably; for (explaining) | XII.4c, p. 124 | cf07 | surely-not |
| ADV | 豈 | 豈 | qǐ / hei2 / khj+jX | how could …? surely not … | XIV.2b(iii | cf07 | surely-not |
| ADV | 相 | 相 | xiāng / soeng1 / sjang | each other, mutually | XIII.4b, p. 136 | cf08 | oneself |
| ADV | 勿 | 勿 | wù / mat6 / mjut | do not (do it) | XI.2b, p. 108 | cf09 | do-not |
| ADV | 唯 | 唯 | wéi / wai4 / ywij | only; it is only | XIII.2a, pp. 131–133; VIII.5b, p. 74 | cf09 | only |
| ADV | 徒 | 徒 | tú / tou4 / du | only, merely; in vain | XIII.2c, p. 133 | cf09 | alone |
| ADV | 微 | 微 | wēi / mei4 / mj+j | if it were not for, but for | XI.2g, p. 110; XV.2b(vii | cf09 | none |
| ADV | 毋 | 毋 | wú / mou4 / mju | do not | XI.2a(i | cf09 | do-not |
| ADV | 獨 | 獨 | dú / duk6 / duwk | only, alone | XIII.2b, p. 133 | cf09 | alone |
| ADV | 直 | 直 | zhí / zik6 / drik | only, merely; simply | XIII.2c, p. 133 | cf09 | alone |
| ADV | 亦 | 亦 | yì / jik6 / yek | also, too; (in a question or a claim) surely |  | cf10 | also-again |
| ADV | 俱 | 俱 | jù / keoi1 / kju | both, together, all | XIII.1d, p. 129 | cf10 | also-again |
| ADV | 凡 | 凡 | fán / faan4 / bjom | all, in every case; in general | XIII.1b, p. 127 | cf10 | each |
| ADV | 又 | 又 | yòu / jau6 / hjuwH | again; also, moreover |  | cf10 | also-again |
| ADV | 各 | 各 | gè / gok3 / kak | each, each one | XIII.1e, p. 130 | cf10 | each |
| ADV | 復 | 復 | fù / fau6 / bjuwH | again |  | cf10 | very |
| ADV | 甚 | 甚 | shèn / sam6 / dzyimX | very, extremely | X.2, p. 100 | cf10 | very |
| ADV | 盡 | 盡 | jìn / zeon6 / dzinX | entirely, all; to the end | XIII.1g, p. 131 | cf10 | also-again |
| ADV | 遽 | 遽 | jù / geoi6 / gjoH | hastily, at once |  | cf10 | very |
| ADV | 咸 | 咸 | xián / haam4 / heam | all | XIII.1c, p. 127 | cf11 | all |
| ADV | 悉 | 悉 | xī / sik1 / sit | entirely, all | XIII.1g, p. 131 | cf11 | all |
| ADV | 最 | 最 | zuì / zeoi3 / tswajH | most | — | cf11 | more-most |
| ADV | 殆.prob | 殆 | dài / toi5 / dojX | probably, almost | XII.4b, p. 124; III.1b, p. 18 | cf11 | probably |
| ADV | 益 | 益 | yì / jik1 / jiek | more and more, increasingly | — | cf11 | more-most |
| ADJ | 足 | 足 | zú / zuk1 / tsjowk | enough; to be enough |  | cf07 | enough |
| NOUN | 所以 | 所以 | suǒ yǐ / so2 ji5 / srjoX yiX | the means by which; the reason why | VII.2d, p. 68 | cf08 | what-is-called |
| NOUN | 所謂 | 所謂 | suǒ wèi / so2 wai6 / srjoX hjw+jH | what is called, the so-called | VII.2d, p. 68 | cf08 | what-is-called |
| INTJ | 否 | 否 | fǒu / fau2 / pjuwX | no; not so |  | cf04 | is-it |
| INTJ | 然 | 然 | rán / jin4 / nyen | so, thus; yes, it is so |  | cf05 | so-it-is |

161 closed lexemes.
