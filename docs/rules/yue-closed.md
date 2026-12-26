# Cantonese (yue): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-03 for [ADR 0162](../adr/0162-tracks.md) (tracks); every line REVIEW.
- Source: Matthews & Yip, *Cantonese: A Comprehensive Grammar* (2nd ed., 2011), cited by section and printed page;
  notes in the reference library (`nabu/notes/yue/matthews-yip-2011.md`). Facts only; no example is copied. Every
  sentence is drafted by an LLM and awaits a native reader.

## What counts as closed

`packages/katantra/languages/yue/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ, and the bound plural -哋;
- what M&Y treat as closed sets beside them: the classifiers (6.1.4, pp. 113–125: 個 隻 本 杯 張 件 條 對 碗 架 間 位,
  and the measures 次 歲 蚊 點 字 分鐘), the localizers (7.1.1, pp. 132–135: 入面 出面 上面 下面 前面 後面 隔籬 對面
  中間 左邊 右邊 附近), the existential and modal verbs (11.2.6, 12.1: 有 冇 可以 識 要 想 使 得), the motion verbs a
  serial verb takes and the coverbs written as verbs (8.3: 去 嚟 返嚟 俾 用), the adverbs of negation, degree, time and
  frequency (9, 10, 13: 唔 都 好 太 咁 噉 最 已經 未 又 仲 就 先 再 只係 成日 有時 真係 一齊 少少 不如), the question
  adverbs (17.3: 點解 點樣 幾時 幾耐 幾點), 多 and 少 (14.2), and 時候 in ... 嘅時候 (16.2.1).

## The track

`courses/yue/course.yaml` `tracks: [closed-first]`: twelve units of its own (`courses/yue/units/cf01.yaml` …
`cf12.yaml`), 55 lessons and 391 sentences (many of them a word or a phrase alone, since a sentence may bring in only
one new word), no stories. First written by a generator never kept in the reference library: the units are the source
(#121, 2026-12-15), edited directly. Its generator (`gen.py` and one spec per unit) wrote the characters and each
token's Jyutping from its lexemes' forms; `nabu jyutping` then writes the Jyutping orthography, as for every yue unit
(ADR 0126). A token of several lexemes joins them with `+` (我+pl 我哋, 呢+個 呢個, 禮拜+一 禮拜一), the base marked `*` where it is
not the first, and `lexeme=chars` writes part of a lexeme (得閒=得+唔+得閒* 得唔得閒); a name is `chars:jyut-ping`.

| Unit | What it teaches |
|---|---|
| cf01 | 我, 你, 佢 and -哋; 係, 唔, 都; 呀 (aa4) making a question, 呀 (aa3) softening |
| cf02 | 呢, 嗰, 邊 with 個, 本, 啲; 呢度, 嗰度, 邊度; 邊個, 乜嘢, 咩; 嘢 |
| cf03 | 有, 冇, 有冇; 嘅 and the classifier between owner and thing (我本書); 自己 |
| cf04 | 一 to 十, 兩 beside 二, 幾, 幾多; 隻, 杯, 碗, 件, 條, 對, 張 |
| cf05 | 百, 千, 萬, 零, 第, 半; 蚊, 歲, 次, 點, 字, 分鐘; 架, 間, 位 |
| cf06 | 喺 and the localizers; a place before 有 |
| cf07 | 去, 嚟, 返嚟; 同, 由, 到, 幫, 俾, 用 |
| cf08 | 咗, 緊, 過, 住, 吓, 晒; 未, 已經; 喇 |
| cf09 | 想, 要, 可以, 識, 會, 應該, 使 (唔使), 得; 唔好 + verb |
| cf10 | 幾時, 幾點, 幾耐, 點解, 點樣; A-not-A; 定; 嗎; 呢 (and you?) |
| cf11 | 好, 太, 咁, 最, 真係; 又, 仲, 就, 先, 再, 只係, 成日, 有時, 一齊; 多, 少, 少少, 啲; 每, 所有 |
| cf12 | 但係, 所以, 因為, 如果, 或者, 然後, 嘅時候, 噉, 不如; 啦 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units, 24 lessons and 203 sentences over the
main track's words and people (greetings and the family; breakfast at a cha chaan teng and dim sum; getting around by
MTR, minibus and taxi; a day and the week; shopping at a market; weather and weekend plans; likes, learning Cantonese
and a phone call; back from Taiwan), each with a short drafted story between Ka-ming and Mei-ling (a stallholder and
Ka-ming's mother in two).

The open words the closed phase needs (the compiler's `track.open-lexeme` list): 學生, 老師, 醫生, 人, 朋友, 書, 茶,
咖啡, 飯, 水, 貓, 衫, 褲, 鞋, 飛, 巴士, 餐廳, 學校, 銀行, 屋企, 先生, 錢, 電話, 遮, 雨, 禮拜, 香港, 英國, 日本, 廣東話,
英文, 八達通; 食, 飲, 睇, 講, 買, 做, 等, 試, 帶, 落, 返工, 行路, 瞓覺, 睇戲, 飲茶; 平, 貴, 攰, 得閒, 靚; 而家, 聽日.

## Changes it needed

- 47 new lexemes (each citing M&Y in its notes): 自己; 邊 (which); 咁, 噉; the classifiers 架, 間, 位; the localizers
  上面, 下面, 出面, 隔籬, 中間; the coverbs 同, 幫, 由, 到; 住 (continuing, beside 住 "live") and 吓; 會, 應該, 使; 又, 仲,
  就, 先, 再, 只係, 最, 成日, 有時, 真係, 點解; 但係, 所以, 因為, 如果, 或者, 然後, 時候; 每, 所有; 多, 少; 千, 萬, 零, 第.
- 唔 has a note for 唔好 + verb (don't): 唔好 is written as 唔 and 好, not a lexeme of its own, since the glossary would
  then read the 唔 of 好唔好 as "don't". 鍾意 has an allomorph 鍾 before 唔 in its token (鍾唔鍾意), as 得閒 has.
- The profile's `exemplarsExtra` gains 籬 and 吓, and the Simplified-only table (now Katantra's `npm run characters`) now leaves out the
  profile's `exemplarsExtra` as it leaves out CLDR's exemplars: 吓 (haa5, M&Y's spelling) is also the Simplified form of
  嚇, so OpenCC counted it Simplified-only.
- `nabu jyutping` reads 見到 as gin3 dou2 (`COURSE_WORDS`) in accept sets: with 到 dou3 a word of the course, the
  main track's 見(到|) would have been read dou3. It now reads the demonstrative 呢 in the main track's accept sets as
  ni1 alone (they had ni1 or ne1): M&Y give ni1 and never ne1 for it (6.1.2, p. 107).

## Not taught yet

- 向 (towards, 7.1.3); the particles 㗎, 吖, 囉, 咩 (surprise), 啫 (18); 嚟 and 去 after a verb (行過嚟, 8.3.1); 開 and
  落去 as aspect (11.2.8–9); the comparative 過 (高過我, 9.3); 俾 as a passive (8.4); 人哋 (5.1).

## The inventory

| Class | Lexeme | Written | Jyutping | Gloss | Unit | Lesson |
|---|---|---|---|---|---|---|
| PRON | 你 | 你 | nei5 | you | cf01 | yue.cf01.i-you |
| PRON | 佢 | 佢 | keoi5 | he; she; they (one person); it | cf01 | yue.cf01.i-you |
| PRON | 我 | 我 | ngo5 | I; me | cf01 | yue.cf01.i-you |
| PRON | 乜嘢 | 乜嘢 | mat1 je5 | what | cf02 | yue.cf02.what |
| PRON | 呢度 | 呢度 | ni1 dou6 | here | cf02 | yue.cf02.here-there |
| PRON | 咩 | 咩 | me1 | what (short for 乜嘢) | cf02 | yue.cf02.what |
| PRON | 嗰度 | 嗰度 | go2 dou6 | there | cf02 | yue.cf02.here-there |
| PRON | 邊個 | 邊個 | bin1 go3 | who | cf02 | yue.cf02.who |
| PRON | 邊度 | 邊度 | bin1 dou6 | where | cf02 | yue.cf02.here-there |
| PRON | 自己 | 自己 | zi6 gei2 | oneself (myself, yourself …); own (M&Y 5.2, p. 98) | cf03 | yue.cf03.own |
| DET | 呢 | 呢 | ni1 | this (before a classifier) | cf02 | yue.cf02.this-that |
| DET | 嗰 | 嗰 | go2 | that (before a classifier: 嗰本 that one) | cf02 | yue.cf02.this-that |
| DET | 邊 | 邊 | bin1 | which (before a classifier: 邊本 which book?) (M&Y 17.3.3, p. 377; 17.3.4, p. 378) | cf02 | yue.cf02.who |
| DET | 所有 | 所有 | so2 jau5 | all (M&Y 14.1.3, p. 307) | cf11 | yue.cf11.every |
| DET | 每 | 每 | mui5 | each, every (before a number or a classifier) (M&Y 14.1.4, p. 308) | cf11 | yue.cf11.every |
| ADP | 喺 | 喺 | hai2 | to be at, to be in; at, in | cf06 | yue.cf06.at |
| ADP | 到 | 到 | dou3 | to, until; to arrive (M&Y 7.1.2, p. 136) | cf07 | yue.cf07.from-to |
| ADP | 同 | 同 | tung4 | with; and (joining nouns); to (speak to someone) (M&Y 7.2.1, p. 139; 16.1.1, p. 335) | cf07 | yue.cf07.with |
| ADP | 幫 | 幫 | bong1 | for (doing something for someone); to help (M&Y 8.3, p. 161) | cf07 | yue.cf07.for-give |
| ADP | 由 | 由 | jau4 | from (a place or a time) (M&Y 7.1.2, p. 136) | cf07 | yue.cf07.from-to |
| CCONJ | 定 | 定 | ding6 | or (in questions) | cf10 | yue.cf10.or-not |
| CCONJ | 但係 | 但係 | daan6 hai6 | but (M&Y 16.1.3, p. 338) | cf12 | yue.cf12.but-so |
| CCONJ | 或者 | 或者 | waak6 ze2 | or (not in questions); maybe (M&Y 16.1.4, p. 340) | cf12 | yue.cf12.if |
| SCONJ | 因為 | 因為 | jan1 wai6 | because (M&Y 16.2.2, p. 346) | cf12 | yue.cf12.but-so |
| SCONJ | 如果 | 如果 | jyu4 gwo2 | if (M&Y 16.3.1, p. 351) | cf12 | yue.cf12.if |
| SCONJ | 所以 | 所以 | so2 ji5 | so, therefore (M&Y 16.2.2, p. 346) | cf12 | yue.cf12.but-so |
| SCONJ | 然後 | 然後 | jin4 hau6 | then, afterwards (M&Y 16.2.1, p. 342) | cf12 | yue.cf12.if |
| PART | 呀 | 呀 | aa3 | sentence-final particle: softens a statement or a question (aa3) | cf01 | yue.cf01.also |
| PART | 呀.q | 呀 | aa4 | sentence-final particle: turns a statement into a question that expects yes (aa4) | cf01 | yue.cf01.not |
| PART | 啲 | 啲 | di1 | some; a little; after an adjective: a bit more (平啲 cheaper) | cf02 | yue.cf02.these |
| PART | 嘅 | 嘅 | ge3 | linker: 's, of, that, the ... one (joins what describes a noun to the noun) | cf03 | yue.cf03.whose |
| PART | 第 | 第 | dai6 | before a number: -th (第一 first, 第二 second) (M&Y 21, p. 444) | cf05 | yue.cf05.age |
| PART | 住.asp | 住 | zyu6 | after a verb: continuing state (wearing, holding, keeping) (M&Y 11.2.3, p. 231) | cf08 | yue.cf08.holding |
| PART | 吓 | 吓 | haa5 | after a verb: a little, for a while (try, have a go) (M&Y 11.2.7, p. 239) | cf08 | yue.cf08.holding |
| PART | 咗 | 咗 | zo2 | after a verb: completed action (did, have done) | cf08 | yue.cf08.done |
| PART | 啦 | 啦 | laa1 | sentence-final particle: suggestions, requests and instructions ('let's', 'do') | cf08 | yue.cf08.holding |
| PART | 喇 | 喇 | laa3 | sentence-final particle: a new situation, 'now', 'already' | cf08 | yue.cf08.now |
| PART | 晒 | 晒 | saai3 | all; completely (after a verb) | cf08 | yue.cf08.all |
| PART | 緊 | 緊 | gan2 | after a verb: in progress (-ing) | cf08 | yue.cf08.doing |
| PART | 過 | 過 | gwo3 | after a verb: have ever done (experience) | cf08 | yue.cf08.been |
| PART | 呢-sfp | 呢 | ne1 | sentence-final particle: and …? what about …? where is …? | cf10 | yue.cf10.particles |
| PART | 嗎 | 嗎 | maa3 | sentence-final particle: yes-or-no question (formal) | cf10 | yue.cf10.particles |
| NUM | 一 | 一 | jat1 | one | cf02 | yue.cf02.this-that |
| NUM | 七 | 七 | cat1 | seven | cf04 | yue.cf04.cups |
| NUM | 三 | 三 | saam1 | three | cf04 | yue.cf04.one-to-five |
| NUM | 九 | 九 | gau2 | nine | cf04 | yue.cf04.clothes |
| NUM | 二 | 二 | ji6 | two (in counting and longer numbers: 十二, 二十) | cf04 | yue.cf04.one-to-five |
| NUM | 五 | 五 | ng5 | five | cf04 | yue.cf04.one-to-five |
| NUM | 兩 | 兩 | loeng5 | two (before a classifier: 兩個 two of them) | cf04 | yue.cf04.one-to-five |
| NUM | 八 | 八 | baat3 | eight | cf04 | yue.cf04.clothes |
| NUM | 六 | 六 | luk6 | six | cf04 | yue.cf04.cups |
| NUM | 十 | 十 | sap6 | ten | cf04 | yue.cf04.clothes |
| NUM | 四 | 四 | sei3 | four | cf04 | yue.cf04.one-to-five |
| NUM | 幾 | 幾 | gei2 | how many (a small number); a few | cf04 | yue.cf04.how-many |
| NUM | 幾多 | 幾多 | gei2 do1 | how many; how much | cf04 | yue.cf04.how-many |
| NUM | 千 | 千 | cin1 | thousand (M&Y 21, p. 444) | cf05 | yue.cf05.money |
| NUM | 半 | 半 | bun3 | half; half past (the hour) | cf05 | yue.cf05.age |
| NUM | 百 | 百 | baak3 | hundred | cf05 | yue.cf05.money |
| NUM | 萬 | 萬 | maan6 | ten thousand (M&Y 21, p. 444) | cf05 | yue.cf05.money |
| NUM | 零 | 零 | ling4 | zero; (in a number) and no tens (M&Y 21, p. 444) | cf05 | yue.cf05.money |
| AUX | 係 | 係 | hai6 | to be; yes, that's right | cf01 | yue.cf01.i-you |
| AUX | 應該 | 應該 | jing1 goi1 | should, ought to; probably (M&Y 12.1.4, p. 269) | cf09 | yue.cf09.should |
| AUX | 會 | 會 | wui5 | will, would; to be likely to; can (a skill) (M&Y 12.1.1, p. 264) | cf09 | yue.cf09.will |
| VERB | 冇 | 冇 | mou5 | not to have; there isn't; (before a verb) didn't | cf03 | yue.cf03.have |
| VERB | 有 | 有 | jau5 | to have; there is, there are | cf03 | yue.cf03.have |
| VERB | 俾 | 俾 | bei2 | to give; to pay; (after a verb) to | cf07 | yue.cf07.for-give |
| VERB | 去 | 去 | heoi3 | to go | cf07 | yue.cf07.go-come |
| VERB | 嚟 | 嚟 | lai4 | to come | cf07 | yue.cf07.go-come |
| VERB | 用 | 用 | jung6 | to use | cf07 | yue.cf07.use |
| VERB | 返嚟 | 返嚟 | faan1 lai4 | to come back, return (here) | cf07 | yue.cf07.go-come |
| VERB | 使 | 使 | sai2 | to need (mostly in 唔使 'no need') (M&Y 12.1.3, p. 267) | cf09 | yue.cf09.should |
| VERB | 可以 | 可以 | ho2 ji5 | can, may; to be allowed to | cf09 | yue.cf09.can |
| VERB | 得 | 得 | dak1 | OK, possible; can | cf09 | yue.cf09.dont |
| VERB | 想 | 想 | soeng2 | to want to, would like to | cf09 | yue.cf09.want |
| VERB | 要 | 要 | jiu3 | to want; to order (food); to need; (of time) to take | cf09 | yue.cf09.want |
| VERB | 識 | 識 | sik1 | to know how to, can (a skill); to know (a person) | cf09 | yue.cf09.can |
| ADV | 唔 | 唔 | m4 | not | cf01 | yue.cf01.not |
| ADV | 都 | 都 | dou1 | also, too; both, all | cf01 | yue.cf01.also |
| ADV | 已經 | 已經 | ji5 ging1 | already | cf08 | yue.cf08.done |
| ADV | 未 | 未 | mei6 | not yet; at the end of a question: … yet? | cf08 | yue.cf08.done |
| ADV | 好 | 好 | hou2 | good; very | cf09 | yue.cf09.dont |
| ADV | 幾時 | 幾時 | gei2 si4 | when | cf10 | yue.cf10.when |
| ADV | 幾耐 | 幾耐 | gei2 noi6 | how long | cf10 | yue.cf10.when |
| ADV | 幾點 | 幾點 | gei2 dim2 | what time | cf10 | yue.cf10.when |
| ADV | 點樣 | 點樣 | dim2 joeng2 | how | cf10 | yue.cf10.why-how |
| ADV | 點解 | 點解 | dim2 gaai2 | why (M&Y 17.3.6, p. 379) | cf10 | yue.cf10.why-how |
| ADV | 一齊 | 一齊 | jat1 cai4 | together | cf11 | yue.cf11.only |
| ADV | 仲 | 仲 | zung6 | still; even more; also (M&Y 10.3.3, p. 215) | cf11 | yue.cf11.again |
| ADV | 先 | 先 | sin1 | first, before (something else); only then (M&Y 10.3.3, p. 215) | cf11 | yue.cf11.again |
| ADV | 再 | 再 | zoi3 | again (of something still to happen); then (M&Y 10.3.4, p. 219) | cf11 | yue.cf11.again |
| ADV | 又 | 又 | jau6 | again (of something that happened); also, both ... and (M&Y 10.3, p. 212) | cf11 | yue.cf11.again |
| ADV | 只係 | 只係 | zi2 hai6 | only, just (M&Y 10.3.2, p. 214) | cf11 | yue.cf11.only |
| ADV | 咁 | 咁 | gam3 | so, this (much): 咁貴 so expensive (M&Y 10.1.3, p. 207) | cf11 | yue.cf11.very |
| ADV | 太 | 太 | taai3 | too (much) | cf11 | yue.cf11.very |
| ADV | 少少 | 少少 | siu2 siu2 | a little | cf11 | yue.cf11.many |
| ADV | 就 | 就 | zau6 | then, right away; just, only (M&Y 10.3.3, p. 215) | cf11 | yue.cf11.again |
| ADV | 成日 | 成日 | seng4 jat6 | often, all the time; all day (M&Y 10.3.4, p. 219) | cf11 | yue.cf11.only |
| ADV | 最 | 最 | zeoi3 | most (before an adjective or a verb of liking) (M&Y 9.3.5, p. 196) | cf11 | yue.cf11.very |
| ADV | 有時 | 有時 | jau5 si4 | sometimes (M&Y 10.3.4, p. 219) | cf11 | yue.cf11.only |
| ADV | 真係 | 真係 | zan1 hai6 | really, truly (M&Y 10.3, p. 212) | cf11 | yue.cf11.very |
| ADV | 不如 | 不如 | bat1 jyu4 | how about …, why don't we … | cf12 | yue.cf12.lets |
| ADV | 噉 | 噉 | gam2 | like this, like that; so, in that case (M&Y 10.1.2, p. 205) | cf12 | yue.cf12.when |
| ADJ | 多 | 多 | do1 | many, much; more (M&Y 14.2, p. 311) | cf11 | yue.cf11.many |
| ADJ | 少 | 少 | siu2 | few, little; less (M&Y 14.2, p. 311) | cf11 | yue.cf11.many |
| bound | pl | 哋 | dei6 | -哋 (dei6): plural of a pronoun | cf01 | yue.cf01.we-they |
| NOUN | 個 | 個 | go3 | the general classifier (for people and many things); with a noun before the verb: the | cf02 | yue.cf02.this-that |
| NOUN | 本 | 本 | bun2 | classifier for books | cf02 | yue.cf02.what |
| NOUN | 件 | 件 | gin6 | classifier for clothes worn on the body (shirts, coats) | cf04 | yue.cf04.clothes |
| NOUN | 對 | 對 | deoi3 | pair (classifier for shoes, socks, chopsticks) | cf04 | yue.cf04.clothes |
| NOUN | 張 | 張 | zoeng1 | classifier for flat things: tickets, paper, photos, tables | cf04 | yue.cf04.clothes |
| NOUN | 杯 | 杯 | bui1 | cup, glass; classifier for drinks | cf04 | yue.cf04.cups |
| NOUN | 條 | 條 | tiu4 | classifier for long things: trousers, roads, fish | cf04 | yue.cf04.clothes |
| NOUN | 碗 | 碗 | wun2 | bowl; classifier for bowls of food | cf04 | yue.cf04.cups |
| NOUN | 隻 | 隻 | zek3 | classifier for animals (and one of a pair) | cf04 | yue.cf04.one-to-five |
| NOUN | 位 | 位 | wai2 | polite classifier for people (M&Y 6.1.4, pp. 113–125) | cf05 | yue.cf05.buses-shops |
| NOUN | 分鐘 | 分鐘 | fan1 zung1 | minute | cf05 | yue.cf05.time |
| NOUN | 字 | 字 | zi6 | five minutes (on the clock) | cf05 | yue.cf05.time |
| NOUN | 架 | 架 | gaa3 | classifier for vehicles and machines (buses, cars, phones) (M&Y 6.1.4, pp. 113–125) | cf05 | yue.cf05.buses-shops |
| NOUN | 次 | 次 | ci3 | time, occurrence (三次 three times) | cf05 | yue.cf05.age |
| NOUN | 歲 | 歲 | seoi3 | years old | cf05 | yue.cf05.age |
| NOUN | 蚊 | 蚊 | man1 | dollar (Hong Kong dollars, colloquial) | cf05 | yue.cf05.money |
| NOUN | 間 | 間 | gaan1 | classifier for buildings, shops, rooms, companies (M&Y 6.1.4, pp. 113–125) | cf05 | yue.cf05.buses-shops |
| NOUN | 點 | 點 | dim2 | o'clock | cf05 | yue.cf05.time |
| NOUN | 上面 | 上面 | soeng6 min6 | on top (of), above; upstairs (M&Y 7.1.1, pp. 132–135) | cf06 | yue.cf06.inside-outside |
| NOUN | 下面 | 下面 | haa6 min6 | under, below; downstairs (M&Y 7.1.1, pp. 132–135) | cf06 | yue.cf06.inside-outside |
| NOUN | 中間 | 中間 | zung1 gaan1 | in the middle, between (M&Y 7.1.1, pp. 132–135) | cf06 | yue.cf06.front-back |
| NOUN | 入面 | 入面 | jap6 min6 | inside | cf06 | yue.cf06.inside-outside |
| NOUN | 出面 | 出面 | ceot1 min6 | outside (M&Y 7.1.1, pp. 132–135) | cf06 | yue.cf06.inside-outside |
| NOUN | 前面 | 前面 | cin4 min6 | in front (of); ahead | cf06 | yue.cf06.front-back |
| NOUN | 右邊 | 右邊 | jau6 bin6 | the right; on the right | cf06 | yue.cf06.left-right |
| NOUN | 對面 | 對面 | deoi3 min6 | opposite, across from | cf06 | yue.cf06.front-back |
| NOUN | 左邊 | 左邊 | zo2 bin6 | the left; on the left | cf06 | yue.cf06.left-right |
| NOUN | 後面 | 後面 | hau6 min6 | behind; at the back | cf06 | yue.cf06.front-back |
| NOUN | 附近 | 附近 | fu6 gan6 | nearby; near | cf06 | yue.cf06.left-right |
| NOUN | 隔籬 | 隔籬 | gaak3 lei4 | next to, beside; next door (M&Y 7.1.1, pp. 132–135) | cf06 | yue.cf06.front-back |
| NOUN | 時候 | 時候 | si4 hau6 | time, the moment when (in ... 嘅時候 'when ...') (M&Y 16.2.1, p. 342) | cf12 | yue.cf12.when |

136 closed lexemes.
