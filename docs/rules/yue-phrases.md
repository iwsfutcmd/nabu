# yue classifiers: government by lexeme (generated)
Written by packages/core/scripts/yue-phrases.ts from packages/katantra/languages/yue and profiles/yue-Hant-HK.standard.yaml and
yue-Latn.jyutping.yaml: never by hand. Merging across words: each phrase is its words joined by their relations (a
token's `head` and `rel`). One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its part
of speech's `on` in language.yaml's `phrase`. Cantonese agrees in nothing, but a noun selects its classifier or measure
word (Matthews & Yip 2011, 6.1.4): a classifier (`clf`) stands before its noun and merges onto it only where the noun
lists it under `classifiers` in lexemes.yaml (`listed: classifiers`: government by lexeme, the owner on #97,
2026-12-16), so a noun swapped in takes its own. A demonstrative, a number or a question word written with its classifier
(呢本, 嗰隻, 邊個, 幾位) is one token whose base is the classifier. A classifier with no noun after it (呢個係…, 三點,
十蚊) heads its own phrase. Every noun's list is REVIEW: the first is its usual one, the others those the course writes or
Cantonese commonly uses.
To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/yue/yue-Hant-HK/standard/phrases/w=呢,*本>2:clf 書` (words apart by spaces, each its
lexemes apart by commas, the base marked *, then `>head:rel`).

## The nouns and their classifiers

| noun | | classifiers | the phrase |
|---|---|---|---|
| <bdi lang="yue-Hant-HK">人</bdi> | person; people | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個人</bdi> ni1 go3 jan4 |
| <bdi lang="yue-Hant-HK">仔</bdi> | son | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個仔</bdi> ni1 go3 zai2 |
| <bdi lang="yue-Hant-HK">先生</bdi> | Mr; sir; husband | <bdi lang="yue-Hant-HK">位</bdi> (polite classifier for people), <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢位先生</bdi> ni1 wai2 sin1 saang1<br><bdi lang="yue-Hant-HK">呢個先生</bdi> ni1 go3 sin1 saang1 |
| <bdi lang="yue-Hant-HK">公司</bdi> | company; office | <bdi lang="yue-Hant-HK">間</bdi> (classifier for buildings, shops, rooms, companies) | <bdi lang="yue-Hant-HK">呢間公司</bdi> ni1 gaan1 gung1 si1 |
| <bdi lang="yue-Hant-HK">同事</bdi> | colleague | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個同事</bdi> ni1 go3 tung4 si6 |
| <bdi lang="yue-Hant-HK">咖啡</bdi> | coffee | <bdi lang="yue-Hant-HK">杯</bdi> (cup, glass) | <bdi lang="yue-Hant-HK">呢杯咖啡</bdi> ni1 bui1 gaa3 fe1 |
| <bdi lang="yue-Hant-HK">哥哥</bdi> | older brother | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個哥哥</bdi> ni1 go3 go4 go1 |
| <bdi lang="yue-Hant-HK">女兒</bdi> | daughter | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個女兒</bdi> ni1 go3 neoi5 ji2 |
| <bdi lang="yue-Hant-HK">奶茶</bdi> | milk tea (Hong Kong style) | <bdi lang="yue-Hant-HK">杯</bdi> (cup, glass) | <bdi lang="yue-Hant-HK">呢杯奶茶</bdi> ni1 bui1 naai5 caa4 |
| <bdi lang="yue-Hant-HK">字</bdi> | five minutes (on the clock) | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個字</bdi> ni1 go3 zi6 |
| <bdi lang="yue-Hant-HK">學生</bdi> | student | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個學生</bdi> ni1 go3 hok6 saang1 |
| <bdi lang="yue-Hant-HK">家姐</bdi> | older sister | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個家姐</bdi> ni1 go3 gaa1 ze1 |
| <bdi lang="yue-Hant-HK">小姐</bdi> | Miss; Ms | <bdi lang="yue-Hant-HK">位</bdi> (polite classifier for people), <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢位小姐</bdi> ni1 wai2 siu2 ze2<br><bdi lang="yue-Hant-HK">呢個小姐</bdi> ni1 go3 siu2 ze2 |
| <bdi lang="yue-Hant-HK">巴士</bdi> | bus | <bdi lang="yue-Hant-HK">架</bdi> (classifier for vehicles and machines) | <bdi lang="yue-Hant-HK">呢架巴士</bdi> ni1 gaa3 baa1 si2 |
| <bdi lang="yue-Hant-HK">帽</bdi> | hat, cap | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個帽</bdi> ni1 go3 mou2 |
| <bdi lang="yue-Hant-HK">弟弟</bdi> | younger brother | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個弟弟</bdi> ni1 go3 dai4 dai2 |
| <bdi lang="yue-Hant-HK">書</bdi> | book | <bdi lang="yue-Hant-HK">本</bdi> (classifier for books) | <bdi lang="yue-Hant-HK">呢本書</bdi> ni1 bun2 syu1 |
| <bdi lang="yue-Hant-HK">朋友</bdi> | friend | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個朋友</bdi> ni1 go3 pang4 jau5 |
| <bdi lang="yue-Hant-HK">水</bdi> | water | <bdi lang="yue-Hant-HK">杯</bdi> (cup, glass) | <bdi lang="yue-Hant-HK">呢杯水</bdi> ni1 bui1 seoi2 |
| <bdi lang="yue-Hant-HK">狗</bdi> | dog | <bdi lang="yue-Hant-HK">隻</bdi> (classifier for animals) | <bdi lang="yue-Hant-HK">呢隻狗</bdi> ni1 zek3 gau2 |
| <bdi lang="yue-Hant-HK">的士</bdi> | taxi | <bdi lang="yue-Hant-HK">架</bdi> (classifier for vehicles and machines) | <bdi lang="yue-Hant-HK">呢架的士</bdi> ni1 gaa3 dik1 si2 |
| <bdi lang="yue-Hant-HK">禮拜</bdi> | week; with a number, a day of the week | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個禮拜</bdi> ni1 go3 lai5 baai3 |
| <bdi lang="yue-Hant-HK">細妹</bdi> | younger sister | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個細妹</bdi> ni1 go3 sai3 mui2 |
| <bdi lang="yue-Hant-HK">老師</bdi> | teacher | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier), <bdi lang="yue-Hant-HK">位</bdi> (polite classifier for people) | <bdi lang="yue-Hant-HK">呢個老師</bdi> ni1 go3 lou5 si1<br><bdi lang="yue-Hant-HK">呢位老師</bdi> ni1 wai2 lou5 si1 |
| <bdi lang="yue-Hant-HK">茶</bdi> | tea | <bdi lang="yue-Hant-HK">杯</bdi> (cup, glass) | <bdi lang="yue-Hant-HK">呢杯茶</bdi> ni1 bui1 caa4 |
| <bdi lang="yue-Hant-HK">衫</bdi> | clothes; shirt, top | <bdi lang="yue-Hant-HK">件</bdi> (classifier for clothes worn on the body) | <bdi lang="yue-Hant-HK">呢件衫</bdi> ni1 gin6 saam1 |
| <bdi lang="yue-Hant-HK">褲</bdi> | trousers, pants | <bdi lang="yue-Hant-HK">條</bdi> (classifier for long things: trousers, roads, fish) | <bdi lang="yue-Hant-HK">呢條褲</bdi> ni1 tiu4 fu3 |
| <bdi lang="yue-Hant-HK">貓</bdi> | cat | <bdi lang="yue-Hant-HK">隻</bdi> (classifier for animals) | <bdi lang="yue-Hant-HK">呢隻貓</bdi> ni1 zek3 maau1 |
| <bdi lang="yue-Hant-HK">醫生</bdi> | doctor | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier), <bdi lang="yue-Hant-HK">位</bdi> (polite classifier for people) | <bdi lang="yue-Hant-HK">呢個醫生</bdi> ni1 go3 ji1 sang1<br><bdi lang="yue-Hant-HK">呢位醫生</bdi> ni1 wai2 ji1 sang1 |
| <bdi lang="yue-Hant-HK">銀行</bdi> | bank | <bdi lang="yue-Hant-HK">間</bdi> (classifier for buildings, shops, rooms, companies) | <bdi lang="yue-Hant-HK">呢間銀行</bdi> ni1 gaan1 ngan4 hong4 |
| <bdi lang="yue-Hant-HK">雞</bdi> | chicken | <bdi lang="yue-Hant-HK">隻</bdi> (classifier for animals) | <bdi lang="yue-Hant-HK">呢隻雞</bdi> ni1 zek3 gai1 |
| <bdi lang="yue-Hant-HK">電話</bdi> | telephone; phone call | <bdi lang="yue-Hant-HK">個</bdi> (the general classifier) | <bdi lang="yue-Hant-HK">呢個電話</bdi> ni1 go3 din6 waa2 |
| <bdi lang="yue-Hant-HK">鞋</bdi> | shoes | <bdi lang="yue-Hant-HK">對</bdi> (pair), <bdi lang="yue-Hant-HK">隻</bdi> (classifier for animals) | <bdi lang="yue-Hant-HK">呢對鞋</bdi> ni1 deoi3 haai4<br><bdi lang="yue-Hant-HK">呢隻鞋</bdi> ni1 zek3 haai4 |
| <bdi lang="yue-Hant-HK">飛</bdi> | ticket | <bdi lang="yue-Hant-HK">張</bdi> (classifier for flat things: tickets, paper, photos, tables) | <bdi lang="yue-Hant-HK">呢張飛</bdi> ni1 zoeng1 fei1 |
| <bdi lang="yue-Hant-HK">飯</bdi> | rice; a meal | <bdi lang="yue-Hant-HK">碗</bdi> (bowl) | <bdi lang="yue-Hant-HK">呢碗飯</bdi> ni1 wun2 faan6 |
| <bdi lang="yue-Hant-HK">餐廳</bdi> | restaurant | <bdi lang="yue-Hant-HK">間</bdi> (classifier for buildings, shops, rooms, companies) | <bdi lang="yue-Hant-HK">呢間餐廳</bdi> ni1 gaan1 caan1 teng1 |
| <bdi lang="yue-Hant-HK">魚</bdi> | fish | <bdi lang="yue-Hant-HK">條</bdi> (classifier for long things: trousers, roads, fish) | <bdi lang="yue-Hant-HK">呢條魚</bdi> ni1 tiu4 jyu2 |
| <bdi lang="yue-Hant-HK">麵</bdi> | noodles | <bdi lang="yue-Hant-HK">碗</bdi> (bowl) | <bdi lang="yue-Hant-HK">呢碗麵</bdi> ni1 wun2 min6 |

## A number before its classifier

| | the phrase |
|---|---|
| a number and a classifier, each a word of its own | <bdi lang="yue-Hant-HK">一隻貓</bdi> jat1 zek3 maau1 |
| a measure word: two cups of coffee | <bdi lang="yue-Hant-HK">兩杯咖啡</bdi> loeng5 bui1 gaa3 fe1 |
| 三本書, three books | <bdi lang="yue-Hant-HK">三本書</bdi> saam1 bun2 syu1 |

## What the rules refuse

| | |
|---|---|
| ✗ attach 隻 (not in its noun's classifiers) | A classifier its noun does not take: a book takes 本, never 隻 (`listed`). |
| ✗ attach 碗 (not in its noun's classifiers) | A measure word its noun does not take: coffee comes in a 杯, not a 碗. |
| ✗ attach 本 (at before) | A classifier after its noun: it stands before it (`at: before`). |

## Heads found by the merge

Where a token states no head, core `findHeads` finds it by the same merge: a classifier attaches onto a noun after it
that lists it (the noun's list is the evidence, `listed`). Where it could attach onto more than one such noun (呢個人係我嘅
同事: 人 and 同事 both take 個), the course states the relation on its tokens (`n`, `head`, `rel`); a classifier that
stands alone beside one stated under the same noun is left unsettled (嗰架係邊架巴士: 嗰架 heads its own phrase, 1 in the
course, 2026-12-16). Each row is a phrase as the course writes it.

| phrase | the words | found | unsettled |
|---|---|---|---|
| this-book: this book is mine: 本 onto 書 | <bdi lang="yue-Hant-HK">呢本書係我嘅</bdi> ni1 bun2 syu1 hai6 ngo5 ge3 | 1 → 2 clf |  |
| two-coffees: a measure word onto its noun | <bdi lang="yue-Hant-HK">我要兩杯咖啡</bdi> ngo5 jiu3 loeng5 bui1 gaa3 fe1 | 4 → 5 clf |  |
| two-nouns: 個 onto 人 or 同事: unsettled, stated in the course | <bdi lang="yue-Hant-HK">呢個人係我嘅同事</bdi> ni1 go3 jan4 hai6 ngo5 ge3 tung4 si6 | none | 1: 2 clf or 6 clf |
| stated: 嗰架 stands alone beside 邊架, stated: unsettled | <bdi lang="yue-Hant-HK">嗰架係邊架巴士</bdi> go2 gaa3 hai6 bin1 gaa3 baa1 si2 | none | 1: 4 clf |
| frame-obj: 咖啡 the object of 飲 by its frame (ADR 0186) | <bdi lang="yue-Hant-HK">我想飲咖啡</bdi> ngo5 soeng2 jam2 gaa3 fe1 | 1 → 3 nsubj, 4 → 3 obj |  |
| frame-rain: 雨 the object of 落 by its frame (ADR 0186) | <bdi lang="yue-Hant-HK">聽日會落雨</bdi> ting1 jat6 wui5 lok6 jyu5 | 4 → 3 obj |  |

## A noun put in another's place

A composed sentence may put another noun in a noun's place (core `putsAt`, ADR 0171 amendment, #98). Its classifier
is governed by lexeme (`listed`): where the noun put in does not take the classifier, the classifier becomes the
first the noun lists (一隻貓 → 一本書, reported as a word changed), and a noun that lists none is not put in. A verb's
`frame` (ADR 0186, REVIEW) names the semantic classes each of its slots expects: a noun put in that has classes and
none of them is marked absurd (我想飲雞), never refused; only a frame's grammatical slots refuse. Each row
is a phrase, the noun at the place named, and the nouns offered.

| phrase | offered | the puts |
|---|---|---|
| one-cat: 狗 keeps 隻, 書 takes 本, 錢 lists none | `狗`, `書`, `錢` | <bdi lang="yue-Hant-HK">我有一隻狗</bdi> ngo5 jau5 jat1 zek3 gau2<br><bdi lang="yue-Hant-HK">我有一本書</bdi> ngo5 jau5 jat1 bun2 syu1 |
| this-cat: the classifier written with its demonstrative changes with it | `書`, `咖啡` | <bdi lang="yue-Hant-HK">呢本書好高</bdi> ni1 bun2 syu1 hou2 gou1<br><bdi lang="yue-Hant-HK">呢杯咖啡好高</bdi> ni1 bui1 gaa3 fe1 hou2 gou1 |
| drink: 茶 is a drink; 雞 is put in but marked absurd: 飲's object expects a drink (ADR 0186) | `茶`, `雞` | <bdi lang="yue-Hant-HK">我想飲茶</bdi> ngo5 soeng2 jam2 caa4<br><bdi lang="yue-Hant-HK">我想飲雞</bdi> ngo5 soeng2 jam2 gai1 (absurd) |
| rain: 日 put in for 雨 is marked absurd: 落's object expects weather or a place (ADR 0186) | `日` | <bdi lang="yue-Hant-HK">聽日會落日</bdi> ting1 jat6 wui5 lok6 jat6 (absurd) |
