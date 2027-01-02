# What a native reviewer should check first

Every taught sentence, story and scenario in the fixture courses is an LLM draft
(`llm:claude@<prompt-hash>`, `status: draft`). These are the points the drafts were least sure
of, course by course ([ADR 0050](../docs/adr/0050-ten-unit-courses.md)). After a review, mark the
items `status: reviewed`, or `published` with `reviewedBy` and `reviewedAt`.

## A model's native-speaker pass (November 2026)

Before any human review, each course had one more LLM pass, prompted in its own language to read
everything as a native speaker would. It fixed what it found and widened the accept sets in both
directions: the target language and English.

- **Status.** Everything stays `status: draft`. A model reading as a native speaker is not one, so
  the points below are still for a person to decide.
- **What was found.** A few real errors per course:
  - story lines that contradicted each other;
  - nonsensical distractors;
  - wrong readings;
  - English accepted answers that were wrong (*She's my dad*, *I have an big brother*).
- **What was added.** Several hundred to a few thousand accepted answers per course.
- **Golden judge items.** Items the new accept sets now grade correct were replaced by new
  answers, so each is still a real judge case (`evals/judge/*.jsonl`, author
  `llm:claude@judge-refresh-v1`).

Policies the pass adopted, to confirm or reverse:

- **fa:**
  - English "you" accepts both تو and شما, with their verbs.
  - The short written copula (خوبم, خوبه) and common colloquial -ه forms are accepted.
  - Vowel-shifted spellings (خونه, میام) are not.
  - Vowel marks: bare و (it is read *-o* between words), and 2sg *-at* on اتاقت / تولدت.
  - The two new food-story distractors (سرد, گران) are wrong only from context.
  - Prices are low for 2026. Realistic ones need new number words (پانصد, میلیون).
- **yue:**
  - The demonstrative 呢 is ni1 throughout; the particle 呢 keeps ne1 (Matthews & Yip agree: ADR 0092).
  - Changed tones: 女兒 neoi5 ji2, 英文 / 中文 man2 (中文 man4 is also common).
  - 唔該 and 多謝 are both accepted for *Thanks / Thank you*.
  - Non-standard typings (既, 野, 黎, 岩岩, 訓覺, 哂) count as correct.
  - 十點二 counts as 10:10.
  - 海灘 vs 沙灘 (s.u10.32), and 地鐵 vs 地鐵站 (s.u07.1).
- **uz:**
  - *Sen* forms are accepted for "you", respectful *-lar* for elders, and *dadam / oyim* for father
    and mother.
  - *Choy ich* and *Choy iching* are interchangeable.
- **apc:**
  - The English progressive (*I'm eating*) is no longer accepted for b- verbs; عم carries it.
  - Initial ق in Arabizi is inconsistent (*ahwe* but *2arib*). Both are accepted; pick one.
  - Word cards show a noun with its article (البيت, الصالون), as Arabic writes it alone. Five
    forms carried a preposition or a possessive their gloss did not (بالصالون, بالليل, عالمطعم,
    عالسوق, بنتي). The bare form is first now, and the attached one second, so a tap on it in a
    sentence still glosses. Each bare form has a new sentence to check: s.fam.34, s.home.33,
    s.time.27, s.past.30, s.past.31.
  - The breakfast story line writes تِرْويقَة (*terwi2a*), as the vocalization and the Arabizi do;
    *tarwi2a* is heard too.
  - Plural "you" (*baddkon*, إنتو) is accepted only where a sentence is tagged "to several people"
    (ADR 0075); a sentence tagged "to a man" still takes only the masculine.
  - Still open in the vocalization: الضهر, هيدا, ترويقة.
  - **Gender and number** ([ADR 0056](../docs/adr/0056-persons.md), [0075](../docs/adr/0075-persons-coverage.md)).
    125 sentences say who speaks or who is spoken to: 56 to a man, 21 to a woman, 29 to several people,
    11 a man speaking, 8 a woman speaking. Their accept sets keep only the forms that fit.
    To confirm:
    - منيح (s.7) accepts both genders, untagged, as a reaction to news; s.8 and s.9 are tagged "a man speaking".
    - Arabizi *ente*/*inte* are read as feminine: some people write *inte* for the masculine.
    - حبيبي (s.plans.16) is tagged "to a man". In Beirut it is often said to women too.
    - Reading Arabic into English, *ru7t*, *kent* and *zert* also mean "you (m)", and *bt-* forms also mean
      "she". The English sets take only the course's reading (s.plans.2 now takes both).
    - Plural "you" is taught in four new lessons (ADR 0075); see apc point 12 below.
  - The judge's golden items keep ميرسي, تمام, باي and شكرا as rejects.

## Accept sets checked against ADR 0085 (November 2026)

Every course's accept sets were then read against
[ADR 0085](../docs/adr/0085-what-the-prompt-leaves-open.md): an answer is right if its own
translation would be the prompt. The answers a model was sure of were added, about 3,400 across
the courses. [accept-doubts.md](accept-doubts.md) lists the 427 it was not sure of, sentence by
sentence, and eight questions of policy (English contractions, register, yue spellings, digits).
Answering a policy question settles many rows at once.

## Choices that ask one thing (ADR 0132, November 2026)

A fill-in now asks which word (every option in the answer's form and of its part of speech) or which form
(the answer's own word in other forms the course writes): [ADR 0132](../docs/adr/0132-a-choice-asks-one-thing.md).

- **Parts of speech.** Every lexeme of every course has a model-drafted UD `pos` and lexical `feats`
  (`NounType: Clf` for yue's classifiers, `PartType: Mod` for its final particles, `Poss`, `PronType`).
  A wrong one changes which words a question offers against each other.
- **Story questions.** All 200 `complete` steps were redone: the wrong options of a word question make the
  line false or absurd, those of a form question make it ungrammatical, and nothing else marks the answer.
- **Agreement.** Every agreeing adjective, determiner and pronoun of es, apc, hbo and grc has its
  gender and number as lexemes in its token (es `fem`, `sg`; grc `fem`, `acc.sg`), and a noun its number (grc's its
  case too, hbo's its state). A noun's gender is its lexeme's, stored in
  the lexicon where the language's defaults do not give it. So a word question offers only words that
  agree. Check first the nouns' genders chosen by hand.
- [choice-doubts.md](choice-doubts.md) lists the tags, the steps and the agreement choices the drafts were
  least sure of.

## Marking what is wrong

You can mark mistakes in the app ([ADR 0051](../docs/adr/0051-corrections.md)), with no setup.

1. Open a course and choose **Check the sentences**. It lists every sentence and story line,
   unit by unit, in every orthography the course is taught in, with the translation.
2. On anything wrong, choose **This sentence is wrong**. You can change the text, how a word is
   read (Jyutping), or the translation, and leave a note. The same button appears under each
   exercise's feedback and on each story line.
3. Choose **Download your corrections** to save them as a file.
4. Apply the file, then check the diff and fix by hand what it lists as not applied:

   ```sh
   cd pipeline && uv run nabu corrections apply ~/Downloads/nabu-corrections-fa.jsonl --summary /tmp/summary.md
   ```

5. Regenerate audio for changed sentences (`nabu audio generate`), then run `pnpm bundles`.

With an account on a server, corrections also reach the review queue at `/admin/v1/corrections`.

## fa (Persian)

1. **Ezafe after a silent -e.** The display uses the Farhangestan small hamza (خانوادهٔ, خانهٔ,
   صبحانهٔ, هفتهٔ). Answers accept that, ‌ی or nothing. Is it the right display style?
2. **The copula after a vowel.** The display has رضا است, سارا است and کتابِ ما است, but the
   contracted کجاست, اینجاست, آنجاست and دریاست. Accept sets take both forms. A single policy may
   be better.
3. **Stiff sentences.** These were built to bring in one new lexeme each and may sound stiff:
   - کار کردن خوب است
   - مریم با علی است
   - ما هزار کتاب داریم!
   - من پنج روز کار می‌کنم (هفته‌ای پنج روز would be more natural)
   - علی پنج دوست دارد (contrasted on purpose with دوست داشتن "to like")
4. **Word choices.** چای می‌خورم rather than می‌نوشم, پزشک rather than دکتر, خودکار for "pen",
   and اهلِ کجا هستید.
5. **Prices in tomans.** A notebook costs 20–50 thousand, a book 100 thousand, and a shirt 150
   thousand, reduced to 120 thousand. Are these realistic? They will date.
6. **Agreement.**
   - این سیب‌ها … خوب هستند (است is also accepted).
   - خانوادهٔ شما خوب هستند؟ with a plural verb.
   - Singular کفش and شلوار for a pair.
7. **Fragments and idioms in stories and directions.** نه، ده دقیقه پیاده. / ده دقیقه پیاده است,
   آبی یا سبز., ارزان‌تر نمی‌دهید؟, تخفیف می‌دهید؟ and به شما خوش گذشت؟
8. **Colloquial variants in the accept sets.** Should forms like کیه، چنده، چطوره، خوبه، توی،
   ببخشین، نوش جون، حرف می‌زنم and بعدش be accepted?
9. **Glosses and register notes.** Check the Tehrani forms (می‌رم, میام, می‌خوام, خونه, نون),
   خواهر with its silent و, and دوست glossed as "friend (also in دوست داشتن: to like)".
10. **The main track does not teach "nine".** The closed-first track does (cf10), with its vowel. نه "nine" is spelled like نه "no" and would collide with it in the
    glossary. The numbers drill still covers it.
11. **Vowel marks** (`fa-Arab.standard.yaml` in its language's vocalizations/, [ADR 0053](../docs/adr/0053-vocalization.md)). The
    draft uses formal written forms and no sukun. First check these (also in its languages/fa/notes/rules.md):
    - و as *va* (speech often has *o*);
    - چطور as *chetor* (Tehran) rather than *chetowr*;
    - تومان as *toman*;
    - روی left bare (its ی is the ezafe glide);
    - نوروز as نَوروز.

    Then the conventions it chose:
    - short *o* written with و takes a damma on the consonant before it (تُو, خُوردیم, مِترُو);
    - initial آ/ا + long vowel stays bare (این, او);
    - *iy* stays bare (خیابان);
    - *ey* is kasra + ی (خِیلی), *ow* is fatha + و;
    - the silent و of خوا stays bare;
    - ezafe carriers (ی, ٔ) stay bare.

    نه is pinned *na* on its 11 tokens; the drill's "nine" stays unmarked.
12. **Several people** ([ADR 0075](../docs/adr/0075-persons-coverage.md)). Ten new sentences,
    tagged "to several people", are the شما + -ید counterparts of تو sentences in the same lessons. Their
    accept sets drop the تو forms. Should colloquial شماها also be accepted? The singular stays
    untagged: شما is also the polite singular, so a "to one person" tag would rule nothing out until
    register (T–V) is modelled.
13. **The transcription** ([ADR 0160](../docs/adr/0160-persian-transcription.md), accepted 2026-11-29; packages/katantra/languages/fa/notes/rules.md, "The
    transcription"). A Latin ruby, off until chosen, written from the lexical forms. Check:
    - the stress (its rules checked against Yousef 2018, 2.1.4): ámmā, lótfan, máʿmulan, which he leaves unmarked, and
      the days of the week left final;
    - ʿ for every ع, no capitals (ق q and غ ġ stay apart: the owner);
    - the guesses where the form leaves a letter open: siyāh, xiyābān, piyāde with a glide, daryā without (its form now
      carries a sign of no vowel), šalvār, ru-ye, va;
    - the hyphens: the ezafe, the indefinite and the possessives (ketāb-e, rang-i, pedar-am), every half-space
      (ketāb-hā, arzān-tar, se-šanbe), a verb's prefix (mí-, bé-, ná-).
14. **Familiar and polite "you"** (ADR 0147 amendment, 2026-11-30). Every sentence that addresses "you" says how:
    تو sentences `{addressee: sg, address: familiar}` ("to one person · familiar"), شما to one person `polite`, شما
    to several `{addressee: pl}`; each accept set keeps only that form (126 narrowed by a script from the lines it
    already had, every one read; the mixed groups by hand). Check: directions (با مترو بروید …) and greetings to
    strangers as polite; تولدت مبارک and the family questions in unit 2 as the course wrote them. Audio: 595 clips
    the round trip had never heard were checked (47 fail and are held back; 203 await a listener); تو مرد هستی fails
    again in its second take, as short sentences in this voice often do.
15. **What a word is made of** ([ADR 0163](../docs/adr/0163-word-formation-in-the-glossary.md), accepted 2026-12-01).
    A tapped word's dialog lists its parts where packages/katantra/languages/fa/lexemes.yaml gives them (`lexemes`), all drafted:
    compounds (دانشجو دانش + جستن, آشپزخانه آشپز + خانه, داروخانه, دستشویی دست + شستن + -i, خودکار, خوشمزه,
    یخچال), derivatives (دانشگاه and ایستگاه with -gāh, دانش with -eš, آبی ابری آفتابی ایرانی قدیمی فارسی with -i,
    زندگی, صبحانه with -āne, the ordinals with -om and -in, دیروز دیشب with di-, امروز with em-). Check each split
    and each new gloss (the bases دانش, جستن, آش, پختن, دارو, دست, شستن, ایستادن, مزه, یخ, چال, ابر, آفتاب, ایران,
    فارس, قدیم, زنده); left out as no longer heard as parts: تابستان, زمستان, خانواده, مهربان, پیاده.
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs; ADR 0186): a composed line whose noun
  is of no class its verb expects ships with a note that it is silly. Check that none so marked is ordinary
  (`"absurd": true` in the bundle), and that no class is missing from a slot. An adjective has no frame here.

## yue (Cantonese)

**Checked against a reference grammar (November 2026, [ADR 0092](../docs/adr/0092-yue-matthews-yip.md)).**
The course was read against Matthews and Yip, *Cantonese: A Comprehensive Grammar* (2nd ed., 2011),
from the reference library ([ADR 0079](../docs/adr/0079-reference-library.md)). Page-referenced notes
are in the library (nabu/notes/yue). The book settles most of what this list asked:

- **Readings, confirmed:**
  - demonstrative 呢 ni1 and the particle 呢 ne1;
  - 名 meng2, 平 peng4 "cheap", 弟弟 dai4 dai2;
  - 英文 and 中文 man2 for the languages (man4 in 中文字, 中文大學);
  - 呀 aa3, 嗎 maa3.

  The compiler's PyCantonese warnings on them stay visible; the book is the reference.
- **Fixed:**
  - 係你呀？ is aa4, the *àh* that makes a statement a question;
  - the intro story asks 你係唔係學生呀 (嗎 is formal, mostly in 你好嗎);
  - no 嘅 before 呀 (*ge a* contracts to 㗎);
  - 俾一百蚊你, the thing given first;
  - a seller says 多謝 on being paid;
  - 個 is required in 個老師好好 (a bare noun is generic);
  - lexicon notes on 對唔住 and 唔好意思, 個, 多謝, 啦, 嗎, 名, 錢, 呢, 尋日, 先生, 想, 俾.
- **Settled as they were:**
  - 個 + noun as "the" (before the verb);
  - forecasts without 會 (future time needs no 會);
  - 得唔得閒 tagged 得閒 + 唔 + 得閒 (the A-not-A of a two-syllable word repeats its first syllable);
  - 地鐵 for the station;
  - 定(係) for "or" in questions;
  - 俾 rather than 畀 (the book never writes 畀).
- **English:** 好 before an adjective is weaker than *very*, so "She's tall" is accepted for 佢好高.

What a native speaker should still check:

1. **要 + verb as "want to".** 我要買飛 accepts "I want to buy a ticket", and 我要買衫 is accepted for "I'd
   like to buy clothes". M&Y take 要 before a verb as "need to, have to" (p. 267); "want to" is 想.
2. **住邊度 without 喺.** 你住邊度 is accepted; M&Y say location questions take 喺邊度 (p. 378).
3. **Readings left at the dictionary value:**
   - 左邊 and 右邊 *bin6*: M&Y write the tone-6 localizer 便 (左便), which may make 左邊 bin1;
   - 女兒 *neoi5 ji2*: M&Y say 女 (neoi2) for "daughter" and never write 女兒.
4. **"Yesterday."** The course has 尋日 cam4, M&Y's second form; their usual one is 噚日 kam4 (also typed
   琴日), which is accepted.
5. **Possibly unidiomatic.** 我食雞飯 and 好大雨呀 (a degree word before an adjective before a noun
   usually takes 嘅).
6. **English answer sets.** 佢 accepts she, he and they everywhere. Names are romanized Ka-ming and
   Mei-ling (Ka Ming and Mei Ling are also accepted).
7. **Typing variants in the Cantonese answer sets.** 哋|地, 鍾|中意, 咗|左, 俾|畀, 定|定係, 禮拜|星期,
   尋|琴|噚日 and 咩|乜嘢. 嗎 questions are accepted in 38 sets: they translate the prompt, but are formal.
8. **Characters kept out by the script audit.** 佬 畀 埋 叉 粥 餓 㗎 吖 咋 啩 晏 晝 炒 腸 嫲 啫 噃
   嚿 囡 are not in CLDR's yue_Hant exemplars. So the course has no 細佬 (M&Y's only word for
   "younger brother"), 㗎, 埋單 or 叉燒. Allowing them means adding them to the orthography's
   `exemplarsExtra` (packages/katantra), marked REVIEW.
9. **One person or several** ([ADR 0075](../docs/adr/0075-persons-coverage.md)). The 57 "you"
   sentences whose English does not say how many (outside the intro unit) are tagged "to one person",
   so they take 你 and not 你哋. 15 new sentences, tagged "to several people", are their 你哋
   counterparts with the same tokens and readings (s.u02.39 …). Check that each still sounds natural
   to a group: 你哋媽媽 (siblings), 你哋有冇貓, 我等你哋.
10. **The voices** ([ADR 0094](../docs/adr/0094-yue-voxcpm2.md)). Every clip is synthetic: VoxCPM2, cloning one
    of two news anchors it designed (`audio/voices/anchor-f.wav`, `anchor-m.wav`). Each item draws one at random
    (ADR 0078).
    - **It reads characters, not the pinned Jyutping.** Listen first for the readings this list confirms
      (呢 ni1 and ne1, 名 meng2, 平 peng4, 弟弟 dai4 dai2, 英文 man2), changed tones, and Mandarin-like
      readings of words (the survey caught 銀行 once).
    - **Word cards** are cut from 跟住我讀：<word>。 Listen for clipped starts and for a breath of the carrier left
      in. One-syllable cards are also the tone-identify exercise's clips, so their tones matter most.
    - **Sentences** are slowed (Rubber Band, pitch kept) toward 4.3 syllables a second. Listen for
      artefacts on long vowels and final particles.
    - **Where to start:** `nabu audio report ../courses/yue` lists the clips the round trip held back; the
      audio check (debug mode) plays them all. A rejected clip is made again as its next take.
11. **Jyutping** ([ADR 0126](../docs/adr/0126-yue-jyutping-orthography.md)). The course in Jyutping is written from the
    characters' pinned readings, so it is right wherever they are. Check what was chosen rather than read:
    - **Accept sets.** `cd pipeline && uv run nabu jyutping ../courses/yue` lists every reading taken from PyCantonese or
      chosen among the course's (313 now). Most are words the course pins nowhere else; look first at the typing variants
      read as the word they stand for (既 ge3, 無 mou5, 哂 saai3, 岩岩 ngaam1, 訓 fan3), and 咪 mai6, 位 wai2, 會 wui5,
      頂 deng2, 咁 gam2 (咁你呢), 吓 haa5, 阿 aa3.
    - **呀 in typed answers.** Where a sentence does not pin it, an alternative's 呀 takes aa3 or aa4: check that no set
      should take only one.
    - **Typing.** Lowercase, syllables spaced or joined; a wrong or missing tone is wrong, never a typo. Names are
      lowercase too (gaa1 ming4).

## uz (Uzbek)

1. **"Choy ich!"** is the informal bare imperative that brings in the verb before "Choy iching!".
   Is it natural enough to teach?
2. **Morph splits.** bor|a|di, -yap|ti, e|di|ngiz for "edingiz", nech|ta and kechir|a|siz.
3. **"Rahmat, yaxshimiz"** brings in "-miz: we are" without the "our" reading of *talabamiz*.
4. **"Koʻp rasm oldim"** is colloquial; is "suratga oldim" better? In "dam olaman", *olaman* is
   tagged with "olmoq: take, buy".
5. **Bazaar phrasing.** "Arzonroq qiling!", "Olmaning kilosi necha pul?" and "Uzum qancha?".
6. **Numbers.**
   - "bir akam" vs "bitta akam";
   - -ta being optional;
   - "Oilamizda toʻrt kishi bor";
   - "Kitob yigirma ming soʻm".
7. **Cooking plov.** Is it *osh pishirmoq* or *osh damlamoq*, in "Payshanba kuni osh pishiramiz"
   and "Onam osh pishiryapti"?
8. **Short dialogue answers.** "Men keldim!" (I'm home!), "U yer uzoq emas." and "Xona bormi?" at
   a hotel.
9. **The dative.** "parkka", and the note on -ka/-qa.
10. **The Cyrillic.** It is spelled from the Latin by the `spell` of `uz-Cyrl/standard`. Loanwords are
    pinned in their standard form (поезд, самолёт, Англия).
11. **Several people** ([ADR 0075](../docs/adr/0075-persons-coverage.md)). Seven new sentences,
    tagged "to several people", say *Sizlar … -sizlar* (Yaxshimisizlar?, Tushundingizlarmi?). Their
    accept sets take *siz* or *sizlar* forms and drop *sen*. Is the doubled plural (*Sizlar … borasizlar*)
    natural, or should *Siz … borasizlar* be the shown form?
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs and adjectives; ADR 0186): a composed line whose
  noun is of no class its verb or adjective expects ships with a note that it is silly
  (*Soʻm iching!*, *Singil qimmat emas*). Check that none so marked is ordinary (`"absurd": true` in the
  bundle), and that no class is missing from a slot.

## apc (Lebanese Arabic)

**Checked against a reference grammar (November 2026, [ADR 0080](../docs/adr/0080-apc-twenty-units.md)).**
The course was read against Kline, *The Fundamentals of Lebanese Grammar* (2022), from the
reference library ([ADR 0079](../docs/adr/0079-reference-library.md)). The book says where several
points below land, and its chapter is cited where it does.
- **Fixed:** badna / badkon for baddna / baddkon (Kline p. 110); ken, he was (was kan); reje3, he
  came back (was rje3).
- **Accepted now:** msh, re7et, shtarayt; 8 for gh in Arabizi (profile `gh-8`, REVIEW).
- **Spelled as the book spells it:** the -o / -a endings, now ـه / ـها (item 4).
- **Grammar slips are wrong, not typos** ([ADR 0081](../docs/adr/0081-affixes-on-inflected-words.md), REVIEW):
  the profiles' verb-prefix sets (b-, bt-, bi-, mn-, the imperfect's t-, y-, n-) and agreement endings (feminine,
  -i, -o). Check the members, above all Arabizi's vowel spellings (b / bi / be) and the 1pl بن beside من.
- **Gender left open by the English** ("it", a bare "this", an untagged "you"): both forms are accepted
  (s.home.23 بعيد / بعيدة, s.num.22, s.food.20, s.party.28, s.shop.7, s.shop.18, s.shop.25–27, s.health.20,
  s.work.29). "Shall we…?" (s.like.22) takes the bare imperfect نشوف as well as منشوف. The two untagged "you"
  sentences are tagged: s.day.24 to one person (بتحكي is a man's and a woman's), s.child.14 to a man.
- **Follows Kline now, the old spelling accepted** (the owner, 2026-11-23): *re7t* (ru7t), *er2os* (or2os), *a3zmak*
  (e3zmak), *shrab* (eshrab), *sefart* (safart), *be7ki* (b7ki), *b3atli* (ba3atli), ليكوا (ليكو). Word cards show a
  verb's he-past (عمل *3emel*, راح *ra7*). Please listen to the 55 clips made again in the audio check, the 25
  held-back ones first (17 are single words).
- **Arabizi's other free spellings** (profile, each REVIEW with its cost): o/u, e/ei, a *2* left out before a or y,
  the helping vowel in a final cluster not ending in t, and the article joined, apart or assimilated (`joins`: check
  the sun letters, j among them). Arabizi writes no length, so *beint* passes for *bent* and *yum* for *yom*.
  *sme3teene* for *sme3teni* and *lik* for *lek* are now refused as another form. *3a l ba7r* for *3al ba7r* is
  still wrong: should it be?
- **Stage 3 of the rules** (docs/rules-design.md, "Stage 3 as built"): every token is now given by a rule or a
  stated form. To check: the teens with an unsaid ر (*7da3sh*, said before a noun), *7zeiran*'s marks, the bare glide
  of *hayda / hayde*, the words Arabizi spells whole (loans, *bas*, *nos*), the feminine -e of *kbire, zghire, rkhise*
  where Kline has -a, and ج after the article: the course marks it a moon letter 24 times and a sun letter 12, and
  both are accepted until you choose. Seven tokens changed (three teens' marks, كيفَك, *3meli* for *3emli*); six of the
  18 clips made again failed the round trip (four teens, *miyye*, s.date.4).
- **Arabizi's ee for i is free** (the owner, 2026-11-23; profile, REVIEW): *kbeer* for *kbir*, *akeed* for *akid*.
  Its cost: a short i typed ee (*beeshrab*, *3endeek*) is accepted too, and *sme3teene* (to a woman) now passes
  silently for *sme3teni* (to a man), where it was a slip. Separately, the older long-vowels fold accepts *meen* (who)
  for *men* (from): worth a look. The article's l- and assimilated forms are accepted only where an accept set lists them.
- **The rules' review lists** (docs/rules-design.md): `cd pipeline && uv run nabu forms ../courses/apc` lists the 33
  stored forms that do not spell as the lexicon writes the word and the 89 verb tokens the rules do not give (*ru7t*
  where Kline has *re7t*, *or2os*, *e3zmak*, *eshrab*, *safart*; Arabizi *b7ki* beside its own marks' vowel).
- **Still a judgement call:** whatever the book leaves open or contradicts, below.

1. **"Right now" (3am) plus a verb.** The course uses the form without b- (3am ta3mel, 3am esma3)
   rather than 3am b-. Is that right for Beirut? Kline (ch. 16) agrees: 3am b- is heard, but most
   consider it less correct.
2. **Present and no-b- verb spellings.** bekol/باكل, byekol, btekle, bishteghel, b2ra/بقرا,
   ekol/آكل, or2os/ارقص and tetla3.
3. **Forms addressed to a woman.** kili (كلي), tfaddali, bta3mli, btghanne, ray7a, and
   m2akhkhar/m2akhkhra for "late".
4. **The "my" ending.** It is spelled -i (bayyi, ekhti, 3ayelti), and -e is accepted. In Arabic
   script, -o and -a (his, her; him, her) are written ـه and ـها (بيّه, إمّها, شفته, شفتها), as Kline
   writes them and says most native speakers do (ch. 2, pp. 41–42). ـو and ـا are accepted.
   - So are enno and la2anno: إنّه, لأنّه (Kline pp. 65–66); إنّو, لأنّو are accepted.
   - The vowel marks put a damma before ـه (بَيُّه, شِفْتُه): it is what tells the voice to say -o.
     Before ـها the letter stays unmarked (إِمّها). Is that what a reader expects to see?
   - Verb plurals are not this ending and keep ـوا (بتعرفوا, you all know; بتعرفو accepted).
   - Six clips Ben had checked (s.fam.15–19, s.like.16) were made again from the new spelling:
     they need a listen again in the audio check. s.fam.16 (شو اسمه؟) first: a phoneme model
     hears esma (her name) in it, not esmo.
   - Units 11–20 write "their" ـهن (بيتهن), as Kline does, and accept ـن.
5. **Numbers and money.**
   - café orders: tnen ahwe, wa7ad shay;
   - prices: 3eshrin dollar, khamsin alf lira;
   - the drill "tnen w tlete khamse";
   - the spelling تمانة.
6. **The past tense.** zert, wselt/weslet, safart, and kent mabsout for "I had a good time".
   "He came back" is now reje3 (Kline ch. 11), and "he was" ken (ch. 10).
7. **Time words.**
   - jem3a is one lexeme meaning both Friday and week (nhar el jem3a, hal jem3a).
   - 3al dohr and ba3d el dohr.
   - el lele.
   - nhar vs yom.
8. **Phrasing.** "b hayda el shere3" (vs "bi hal shere3"), "jeddo kbir" for "grandpa is old",
   "shob" for hot weather, تا for "ta", and على قلبك vs ع قلبك.
9. **Vowel marks** (`apc-Arab.standard.yaml` in its language's vocalizations/, and the stories, [ADR 0053](../docs/adr/0053-vocalization.md)).
   Lebanese short vowels have no standard; the draft follows the course's Arabizi, and every vowelless
   consonant gets a sukun.
   - **Left bare.** بيت and بيروت, rather than imply the mountain pronunciation *bayt*; also على,
     الله and والله. The stories, though, mark هَيدا and اللَّيْلِة with the diphthong.
   - **Check first** (also in languages/apc/notes/rules.md):
     - لأ;
     - بحكي (*ba7ki* or *bi7ki*) and بتحكي;
     - the bare alif of اسْتَنّى;
     - inserted vowels: صحن, شهر, اسم, إبن, قبل, وربع;
     - رخيصة *-e* after ص;
     - أهلا وسهلا without tanwin;
     - الجمعة (*jum3a* in the story, *jem3a* in the Arabizi);
     - الليلة and دغري.
   - **Pinned on their tokens.** كيفك, قلبك and بيتك are *-ak* in sentences and *-ik* in stories.
   - **The feminine ending.** The vowel before ة is marked from the Arabizi (*-e* kasra, *-a*
     fatha). Some stories leave it off.
10. **Accept sets.** How generous should the Arabizi variants be (2 or no 2, e/i, kh/5, gh/8),
    and the English alternatives?
11. **The voices** ([ADR 0058](../docs/adr/0058-lahgtna-voice.md), [0078](../docs/adr/0078-random-voices.md)).
    Every clip is synthetic: Lahgtna (OmniVoice), reading the vowel-marked text. Each clip clones
    one of two designed Beirut voices, a man's (`audio/voices/beirut-m.wav`) or a woman's
    (`beirut-f.wav`).
    - **Who reads what:** each item draws one voice at random. Sentences and story characters
      whose grammar says who speaks take a voice of that gender.
    - **The woman's voice is new:** listen to it first, for the same points as the man's. Do Maya
      and Teta sound right in the stories?
    - **Listen for:** a Lebanese accent rather than MSA or another dialect; the vowels the marks
      ask for (a wrong mark is said as written); stress; how questions sound.
    - **Where to start:** `nabu audio report ../courses/apc` lists the clips the round-trip check
      put up for review. Whisper writes Lebanese words in MSA spelling (هيدا as هذا), so a high CER
      is not always a bad clip, and a low one is not always a good one.
    - **A wrong clip:** fix the vowel marks (the vocalizations/ file or the token's `vocalized`) and
      regenerate, or record the sentence (`nabu audio ingest`).
12. **Women speaking, women and groups addressed** ([ADR 0075](../docs/adr/0075-persons-coverage.md)).
    50 new sentences.
    - **Plural "you"** in four new lessons (`apc.fam.you-pl`, `apc.food.you-pl`, `apc.day.you-pl`,
      `apc.past.you-pl`): the -kon ending (كيفكن, بدّكن, عندكن), imperatives in -o (تفضّلوا, كلوا,
      اشربوا, استنّوا), the present bt-…-o (بتعملوا), the past -to (رحتوا, أكلتوا, اشتريتوا), adjectives in
      -in (جوعانين, مبسوطين, رايحين), and إنتو.
    - **Spelling to check:** the Arabizi *-o* rather than *-u* (both are accepted), and ـوا rather
      than ـو in Arabic script (both are accepted).
    - **A woman speaking:** جوعانة, عطشانة, مأخّرة, مشغولة, تعبانة, مبسوطة, رايحة, فاضية. Their
      clips are in the course's woman's voice (ADR 0078).
    - **To a woman:** عندِك, يمينِك, عمرِك (vowel marks pinned), بتشتغلي, بتحبّي, بدِّك, اشتريتي, كنتي
      مشغولة, استنّي, حبيبتي (tagged "to a woman"; it is also said to men).
13. **Units 11–20** ([ADR 0080](../docs/adr/0080-apc-twenty-units.md)). 337 new sentences, ten stories
    and ten scenarios, A2. Each unit takes its grammar from Kline. Their sentences are new, never the
    book's. Check first:
    - **u11 (they):** byishrabo, byi7ko, by7ebbo; ra7o, rej3o, 3emlo, keno; their: beton, ebnon, kellon,
      written بيتهن; seken / sekne / seknin; bineye; lebnene / lebneniyye, amerkene. مرة for "woman"
      (also written مرا).
    - **u12 (the future):** ra7 + verb (ra7 ru7, ra7 netla3, ma ra7 eshteghel); 3enna (عندنا, the d
      silent: Kline ch. 15; the voice reads عِنْدْنا); el shahr el jey, el jem3a el jeye; yomen, sa3ten,
      sinten; shantti (شنطتي); ekhod / khod.
    - **u13 (can, must):** fiyyi (فيّي) as the canonical "I can", with fini / فيني accepted; fik, fiki
      (فيكي), fiya (فيها), fina, fikon; lezem tirte7, ma lezem; shu bak / shu biki / shu bkon;
      ma3i wja3 ras; salemtak / salemtik / salemetkon.
    - **u14 (object endings):** sme3tni, fhemtni, fhemtuni; b7ebbak / b7ebbik; shefto, shefta (شفته,
      شفتها); bta3rfo, ba3rfa; 2elli (قلّي), 2ulili, de22elli, de22ili, de22uli, b3atli, ba3atli.
    - **u15 (shopping):** the colour feminines bayda, sawda, 7amra, zar2a, khadra; arkhas, aghla,
      akbar, azghar with men (akbar menni); 2addesh 7a22o / 7a22a; jarrbo, jarrbi; 2yes; tilbos /
      tilbso / elbos.
    - **u16 (dates):** 7da3sh … tsa3ta3sh, with the r before a noun (7da3shar sene) and not alone or in
      the time (el sa3a tna3sh); the month names (kanoun el tene … kanoun el awwal); kell sene w
      enta salem / enti salme / ento salmin; awwal marra, tene marra.
    - **u17 (used to):** kent ru7, kenna n3ish, ken yishteghel; kent 3am e2ra; da22et (you called);
      ba3dni / ba3dak / ba3dik / ba3da / ba3don (still); la7ali, la7alo; ma 3ad.
    - **u18 (getting around):** servees, taxi, bus (Arabizi bus, so as not to read as bas); 3aj2a; wenak /
      wenik; jey / jeye, 2a3ed / 2a3de / 2a3din, wa2ef, nezel; kif busal?; liff / liffi; wa22ef /
      wa22fi / wa22fo; ishara.
    - **u19 (work, study):** jem3a for the university (جامعة), spelled as Friday and the week in
      Arabizi; tilmiz / tilmize, bedros / btidros / tedrso, dars, emte7an; mhandes / mhandse,
      sherke, mudir; sar 3omri, sarli sinten 3am…, sarlak; iza, la2anno (لأنّه), enno (إنّه), bfakker,
      btfakkri.
    - **u20 (celebrations):** mabrouk / allah ybarek fik(i); 3irs, hdiyye; 3azamni, 3azmetna, e3zmak /
      e3zmik; 3ajabni, 3ajabetni, 3ajabak, 3ajabetkon; za3len / za3lene, m3asseb / m3assbe / m3assbin,
      khayef / khayfe, ma tkhafi; lesh; ya 7aram; shu 7elo!, lek / leke / leko.
    - **Vowel marks:** 384 new entries in the vocalizations/ file (a block of its own). ج is marked as a sun
      letter (الجّيران, الجّايِة), as Kline counts it. The older marks (الجِمْعَة, بِالجَبَل) don't do
      that yet; changing them changes their clips.
    - **Persons:** 46 to a man, 33 to a woman, 19 to several people; a man speaking 14, a woman 13.
14. **Units 21–30** (B1, [ADR 0080](../docs/adr/0080-apc-twenty-units.md), amendment of 2026-11-25). 245 new
    sentences and eleven stories, every token put through the rules. Arabizi follows the rules' first spelling (sheti,
    maftu7a, bedun, 3assul; i, ee, ou and the like are accepted), so Kline's maftou7, bidoun, 3assoul read a little
    differently in the text: say if the default should change. Check first:
    - **u21 (weather):** 3am tshatti, shatta (rain, Form II) in the feminine; el sheti (winter, also the rain),
      el rabi3, el sayfiyye, el kharif; bardan (cold, of a person, no imāla); ba3d el nes (بعض), wala wa7ad.
    - **u22 (kitchen):** ghassel / ghassli / ghasslo; 2ta3 / 2ta3i / 2ta3o; zid / zidi / zido; 7ett / 7etti (حطّ);
      ma tensa / ma tensi (nisi pinned: نِسِي, nise); jibili.
    - **u23 (the one who):** yalli with a returning pronoun (el ktab yalli 2rito); bet jeddo, esm el m3allem; nafs.
    - **u24 (if only):** law ma3i masari, beshteri bet; law kent 3reft, kent re7t; ya reit; ken lezem
      ru7 bakkir.
    - **u25 (how long):** sarlo, sarla, sarlik, sarlna, sarlkon, sarlon (صارله … صارلهن); صارلك is now sarlak to a
      man and sarlik to a woman, marked apart (sarlek is no longer accepted for a man); marrten (مرتين, Kline
      marten); ba3dni wasel (just arrived), ba3do ma wesel (not yet); shi marra (ever), wala marra; saro ray7in;
      2abelma, ba3dma written as one word (2abel ma, ba3d ma accepted where listed).
    - **u26 (passive participles):** maftu7 / maftu7a, msakkar, maksur, maktub, ma3ruf, ma7bube, ma2tu3a (the
      power), ma7tut, ma3zum / ma3zume / ma3zumin, mamnu3; el beb ken msakkar. Form II feminines (msakkra?) are
      avoided: the rules would give msakkara.
    - **u27 (keep going):** dall spelled ضلّ as it is said (Kline: Dall, written ظلّ), with yDall, ndall (a doubled
      verb whose present keeps its a); ballash, khallas; rje3t 2rit el ktab (I read it again), rej3et da22etli;
      ma 3ad seken hon; tele3 el mat3am msakkar (turned out).
    - **u28 (without):** ma akalt shi ella khebz (Kline: illa; the detach step would read illa's il as the article,
      so the text writes ella and illa is accepted by e/i); ghayr, ghayrak, ghayrkon; bala sukkar; bedun basal,
      beduni, bedunek (Kline: bidoun); w bas, bas hek; shu ghalye hal siyyara!, 2addesho kbir, 2addesha tayybe.
    - **u29 (while):** shefta hiyye w raj3a, weslet hiyye w ta3bane; lamma kent zghir, kent 7ebb el ba7r; ya Sami;
      dakhlak, dakhelkon (دخلك is also a woman's dakhlik; only the man's and the plural are taught); ya3ni, lek, w hek.
    - **u30 (mountains):** 3assoul, tayyoub (diminutives, Kline ch. 31), said to a boy; 3asal.
    - **Rules:** three new branches (REVIEW): ة as t after a doubled letter, a doubled verb's present in a, and the
      passive participle. `cd pipeline && uv run nabu forms ../courses/apc` lists what the rules do not yet give.
    - **Persons:** 36 to a man, 20 to a woman, 15 to several people; a man speaking 29, a woman 28.
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs and adjectives; ADR 0186): a composed
  line whose noun is of no class its verb expects ships with a note that it is silly (*شي مَرَّة طْلِعْتوا عَالجَبَل
  بِالعَسّول؟*, *باكُل إِبِن.*). Check that none so marked is ordinary (`"absurd": true` in the bundle), and that no
  class is missing from a slot.

## lzh (Classical Chinese)

Drafted after the native-speaker pass above, so it has had no second reading
([ADR 0071](../docs/adr/0071-classical-chinese.md)). It has since been checked against Baxter &
Sagart's list (2015), Kroll's dictionary (2017) and Pulleyblank's grammar (1995)
([ADR 0127](../docs/adr/0127-lzh-checked-against-references.md)); notes with page references are in
the reference library (`nabu/notes/lzh/`). A reviewer of Classical Chinese should check:

1. **Readings by lexeme.** Each lexeme is read one way in all three layers. Before the check, 230 of
   246 characters matched a row of Baxter & Sagart's list, and Kroll gave the same Middle Chinese
   for 237. Fixed after it: 盾 dwonX, 鯈 dew, 大 daH, 從容 cōng róng, and 見 "have an audience
   with", now xiàn / jin6 / henH (the word "appear"; 見 "see" is jiàn / gin3 / kenH; many readers
   today say jiàn in 孟子見梁惠王). Confirmed: 說 "pleased" yuè / jyut6 / ywet (= 悅), 女 "you"
   rǔ / jyu5 / nyoX (= 汝) and 知 "wise" zhì / zi3 / trjeH (= 智) by Kroll; 有 "and" in 十有五 yòu /
   jau6 / hjuwH by Pulleyblank (Kroll files it under yǒu); 強 qiǎng, 舍 shě, 覺 jué, 處 chù, 遠
   hjwonX in 叟不遠千里 and 不 pjuw by Baxter & Sagart and Kroll; 劍 kjaemH by Baxter & Sagart and
   the owner (Kroll has kjomH).
2. **Literary Jyutping.** Van Norden's glossary (Cantonese edition) agrees on the 104 characters it
   shares, except 生 (it has the colloquial saang1) and 曰 (the regular jyut6). The owner confirms
   the course's readings: 生 is sang1 throughout, and 曰 is irregularly joek6.
   Also 聲 sing1, 頸 ging2, 耕 gang1, 復 "again" fau6, 鯈 tiu4 (kSMSZD2003Readings).
3. **Grammar as taught**, now checked against Pulleyblank:
   - after a negative a pronoun object comes before the verb (`rule:neg-pronoun`):
     王不我知, 吾不汝知, 吾不踰 (之 left out after 不), 人莫之能知也. These four were rewritten
     from the rarer order (王不知我…), which is still accepted;
   - 為…笑 is a passive (Pulleyblank IV.9b), now translated "was laughed at by", not "became the
     laughingstock of";
   - the fable opener 楚人有涉江者 (`rule:you-zhe`) and 之 in 吾劍之所從墜 (`之.de`, the
     subject of a 所 phrase) are as Pulleyblank describes them;
   - 上善若水 under 上 "above": Pulleyblank is silent;
   - 此是霜 is Tang usage (是 a copula); the note says classical prose would say 此霜也.
4. **Constructed sentences** (吾為之, 魯小, 人多, 君子少, 弟子十人, 吾年十有五, 吾行矣,
   我與子路朋也, 天上有日, 兔身小, 此，矛也) follow Pulleyblank's rules. 吾足矣 he does not
   discuss. 折之 "he broke it" replaced 劍折 (an intransitive 折, read dzyet).
5. **Texts and editions:**
   - 吾矛之利，於物無不陷也 (with 於);
   - Han Feizi's 楯 is written 盾;
   - Laozi 25 王亦大 (some editions: 人亦大);
   - Zhuangzi's 鯈魚出遊 (some editions: 儵魚出游);
   - 道不遠人 (Doctrine of the Mean 13);
   - 天何言哉 (Analects 17.19);
   - 知者無不知也 (Mencius 7A46).
6. **English:** 仁者人也 "To be humane is to be human", 殆 "in danger", 耳順 "my ear was
   attuned", 矩 "the bounds" (carpenter's square accepted), 由 Yu/Zilu. Mencius 1A1's 亦 is now
   shown as "surely" and 亦有仁義而已矣 as "I have …" (Pulleyblank); "also" and "there is" are
   still accepted. 夜來 is one word, "in the night" (Kroll). A few accepted English answers are
   ungrammatical but harmless.
7. **Accept sets in Chinese** take 吾 or 我 as subject, 汝, 爾 or 子 for "you", optional 也
   where it does not change the meaning, 悅 for 說 "pleased", 捨 for 舍 and 智 for 知 "wise".
   吾 is no longer accepted where only 我 can stand (我也, 非我也). 于 is no longer accepted for
   於 (a different word, and today's simplified spelling); 於 is still accepted for the
   Analects' 于. Older and regional forms (爲, 説) are accepted with a note.
8. **Characters outside CLDR zh_Hant** are in the orthography's `exemplarsExtra` (packages/katantra), marked REVIEW:
   焉 歟 孰 奚 罔 慍 誨 殆 踰 矩 濠 鯈 遽 墜 耕 株 冀 耒 鬻 叟 啼.
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs and adjectives; ADR 0186): a composed
  line whose noun is of no class its verb expects ships with a note that it is silly (*君子學鳥。*, *莊周學刃。*). Check that
  none so marked is ordinary (`"absurd": true` in the bundle), and that no class is missing from a slot.

## hbo (Biblical Hebrew)

Drafted after the native-speaker pass above ([ADR 0082](../docs/adr/0082-biblical-hebrew.md)). There are no
native speakers: a reviewer who reads Biblical Hebrew, ideally one who knows the Tiberian reading tradition,
should check what follows. Khan (the sounds), Joüon–Muraoka (forms and stems) and Holladay (glosses) have
since been read against the course ([ADR 0084](../docs/adr/0084-hbo-references.md); page-referenced notes in the
reference library, nabu/notes/hbo): what they showed wrong is fixed, and what they leave open is listed here.

1. **The pinned readings** (`readings: {tiberian: …}`, SBL transliteration with an acute on non-final stress).
   They were drafted from the Westminster Leningrad Codex: the stress from each word's accent, vocal shewa and
   qamets gadol from meteg and from the morphology. Check first:
   - words of constructed sentences, which take the reading of the same pointed form in the Bible; where the
     Bible has none, the drafting script guessed (the generator reports these: מְבַקֶּשֶׁת məḇaqqéšeṯ);
   - qamets before shewa with no meteg in the WLC: drafted as qamets qatan (ḥoḵmâ, qoḏšô) except in the qal
     perfect (šāmərû) and before -ḵā/-ḵem on nouns (ləḇāḇəḵā);
   - shewa after a long vowel: written vocal (šōmərîm, tēləḵî), as SBL and the classical rule have it, but said
     silent with the vowel long, as Khan describes (§I.2.5.6). Should a reading shown to learners follow SBL
     or Khan?
   - stress at a verse's end now comes from silluq (Khan p. 455) and yetiv marks its syllable (p. 327): seven
     story readings changed (ʾayyékkâ, ʾānṓḵî, ʾēlếḵā, šəḵémâ, gəzṓrû, ʾā́ttâ, yənaḥămúnî);
   - stress retraction kept from the text where the Bible has it (qā́rāʾ láylâ in Gen 1:5);
   - the divine name read with its qere, ʾăḏōnāy (laʾḏōnāy after a preposition), and the Pentateuch's הִוא read
     hîʾ.
2. **The audio** (ADR 0089) says those readings through Piper's Arabic voice ar_JO-kareem, given IPA.
   - Arabic-bent consonants, as Ben asked: vav [w], resh an alveolar [r], ṭ ṣ as the Arabic emphatics, ḡ as
     ghayn [ɣ], k p t unaspirated, a doubled yod [jj].
   - Khan's vowels and stress (ADR 0084).
   - Listen for the vowels: the voice learned [ɛ ɔ] from its English base, and [e o] only inside English
     diphthongs, so segol and ṣere, qamets and ḥolem may blur.
   - One man's voice reads everything, women's lines too.
   - Not modelled at all: gaʿya and what it does to a shewa, half-long vowels, deḥiq, segol-yod [ɛː], the
     backed pataḥ, coda ʾalef.
   - A recorded reader of the Tiberian tradition (`nabu audio ingest`) would replace it.
3. **Pointing of constructed sentences.** Every word was checked against the forms the Bible attests; a few
   are unattested but regular (מְבַקֶּשֶׁת). Contextual forms are used, not pausal ones, except in quotations.
   Begadkefat after a vowel-final word joined by maqaf are spirantized as in the text (וַיְהִי־בֹקֶר).
4. **Analyses.** Tokens' lexemes and feature values come from the WLC's morphology (openscriptures/morphhb). Two
   slips were corrected by hand: Gen 3:11 מִמֶּנּוּ "from it" (tagged "from us"), Gen 24:17 מִכַּדֵּךְ "from your
   (f.) jar" (tagged "her"). Verbs are lexemes by stem (הָלַךְ and הִתְהַלֵּךְ, רָאָה and הֶרְאָה and נִרְאָה; נֶחְבָּא
   and הִתְחַבֵּא since ADR 0084); the stems agree with Joüon–Muraoka. Forms are feature values by conjugation
   and person (a wayyiqtol 3ms is `{Gender: Masc, Mood: Ind, Number: Sing, Person: '3', Tense: Past, VerbForm:
   Fin}`); is that the right grain? Joüon–Muraoka corrected: the plural construct of nouns always plural
   (פְּנֵי) is `{Definite: Cons, Number: Plur}`; Jonah 1:9 יָרֵא is the verbal adjective; Gen 12:2 וַאֲגַדְּלָה a
   cohortative. Open: the long imperative לְכָה beside לֵךְ (accepted?), and jussives spelled like yiqtols
   (Num 6:24–26), tagged by the WLC.
5. **Translations.** "the LORD" for the divine name; "God" for אֱלֹהִים; narrative וַ as "and", "then" or
   nothing. Accept sets are generous with English word order; Hebrew accept sets accept the plene spelling of
   ō and u (קול for קֹל), a space, hyphen or maqaf between bound words, and the other order of subject and
   predicate where Biblical Hebrew has both and the English would be the same (52 sentences, ADR 0084; not
   identity clauses, the blessing formula, a wish in a plain yiqtol, or what reads unpointed as a construct
   chain). Check the 52 against that criterion. And, by ADR 0085 (what the English does not decide, either is right),
   the plain forms beside wayyiqtol and weqatal: X-qatal (הָאִשָּׁה אָמְרָה, וְהָאִשָּׁה אָמְרָה), a bare qatal with
   or without its pronoun (בָּרַח, הוּא בָרַח), a weqatal's yiqtol (תֹּאהַב), and a pronoun before a plain verb
   (אֲנִי אֶשְׁאָב): 86 sentences. Is any of them one you would mark wrong for its English?
6. **Persons** (ADR 0075): "you" to a woman (מִי־אָתְּ, אַל־תִּירְאִי, שָׁלוֹם לָךְ), to several people (לְכוּ,
   שָׁלוֹם לָכֶם), and a woman speaking where Hebrew marks it (participles and adjectives: מִתְהַלֶּכֶת,
   מְבַקֶּשֶׁת).
7. **The profile's REVIEW markers:** the typo contrasts and sof pasuq as an exemplar CLDR's Modern Hebrew
   lacks. The contrasts (ADR 0084, after Joüon–Muraoka § 42, 44, 89–90, 94): pronouns and suffixes on any word;
   the perfect's endings on perfects; the person prefixes (א ת י נ, none, ה; after ו), the prefix conjugation's
   endings and agreement only on words the course pins as those forms. Is ה (hiphil, hithpael) rightly a
   prefix member? Are the shared forms (2ms = 3fs; I-aleph 1cs yiqtol = qatal 3ms) handled as you would?
8. **Passages with textual quirks:** the Decalogue (Exod 20) has two sets of accents; its readings follow the
   lower set (עַל־פָּנָי pānā́y), and Exod 20:12 לָךְ is the pausal "to you" (m.), tagged 2fs in the WLC. Jonah
   1:3 אָנִיָּה is read ʾoniyyâ. Psalm 23 includes its title (מִזְמוֹר לְדָוִד) as the WLC numbers it.
9. **Idioms translated loosely:** כֹּה יַעֲשֶׂה יְהוָה לִי וְכֹה יֹסִיף (an oath), חַי־יְהוָה, בִּי אֲדֹנִי, כְפַעַם־בְּפַעַם,
   כִּי־נִכְמְרוּ רַחֲמֶיהָ; these are recognition-only where English has no close equivalent.
10. **Glosses** agree with Holladay (305 of 312; the others fixed, ADR 0084), but his are narrower for נְאוֹת
   (under נָוָה) and צַלְמָוֶת (he reads צַלְמוּת, "darkness"; the course keeps "the shadow of death" as the
   traditional rendering).
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs and adjectives; ADR 0186): a composed
  line whose noun is of no class its verb expects ships with a note that it is silly (*הַחֹשֶׁךְ רֹעֶה אֶת־הַצֹּאן׃*,
  *וַיְדַבֵּר אֶל־הָעָב׃*). Check that none so marked is ordinary (`"absurd": true` in the bundle), and that no class
  is missing from a slot.

## es (Cuban Spanish)

Thirty units for heritage speakers ([ADR 0076](../docs/adr/0076-cuban-spanish.md); the brief and
syllabus are in [es/README.md](es/README.md)). All thirty units are on the path. Every sentence,
story and scenario is an LLM draft. The drafts aim at the Spanish of a
Cuban family in Miami and in Havana: Cuban forms first, pan-Hispanic ones accepted.

Across the course, check first:

1. **Cuban usage and slang.** Every unit's notes claim things are Cuban: *asere*, *¿qué bolá?*,
   *guagua*, *jaba*, *pomo*, *pulóver*, *la shopping*, *mi'jo*, *el puro*, *estar en talla*,
   *coger lucha*, *la data* in dominó. Some are surely regional, dated or wrong.
2. **Register and family speech.** *Abuela*, *abuelo*, *mami*, *papi* without an article and in
   lowercase mid-sentence (RAE style); *tú* to most people, *usted* to elders and offices; non-
   inverted questions (*¿Qué tú quieres?*) as the canonical form.
3. **Accent pairs.** Grading refuses every missing accent. The pairs in u11 (*tú/tu, él/el, sí/si, mí/mi, té/te, sé/se,
   hablo/habló*) are the ones that matter most.
4. **Facts in lexicon notes.** Dates of the exile (u24), music history (u16), national symbols (u26),
   and customs (u20) were written from memory and should be checked.
5. **Family story continuity.** The family table in es/README.md, plus what the stories added:
   Abuela born in Matanzas, came in the Mariel boatlift (1980) and is 79; Marisol stayed in
   Cuba; Papi came as a balsero in 1994, aged about 14.
6. **Gender and number** ([ADR 0056](../docs/adr/0056-persons.md),
   [0075](../docs/adr/0075-persons-coverage.md)). 86 sentences say who speaks or who is spoken to:
   24 to a man, 9 to a woman, 18 to several people, 22 a man speaking, 20 a woman speaking. Most
   of Daniel's gendered sentences have a woman's version beside them (*soy cubana*, *encantada*,
   *la última*, *cuando era niña*, *mecánica*, *Lili y yo somos cubanas*); u27–u30 add Abuela,
   Lili and Mami.
7. **The voices** ([ADR 0201](../docs/adr/0201-spanish-qwen.md)). Qwen3-TTS clones two Cuban speakers from Radio La Voz de la
   Victoria (Ciénaga de Zapata, Matanzas): a man from the first chapter of its radio drama *Tras el rastro de Coral* (CC BY 4.0), and
   a woman interviewed for Women's Day (CC0). The owner chose both by ear among several (#820); check that both sound Cuban to a
   Cuban ear. Held-back clips (`nabu audio report`) are mostly words Whisper does not know or writes otherwise (*¿Qué bolá?*,
   *congrí*, *hache* as H), so a listener should decide them in the audio check.

By unit, what the drafts were least sure of:

### u02 La familia, u03 La casa
- Slang and pet names: el puro / la pura / los puros for parents (s.u02.34 "¿Cómo están los puros?"), mi herma (hermano note), ¡Qué mango! for a good-looking person (mango note), mi'ja / mi'jo with the apostrophe (mija accepted).
- Claimed Cuban usage: sillón = rocking chair; portal = front porch; mata de mango = mango tree; cuarto = bedroom; cocina also = the stove; chiquitico, ahoritica; abanico = hand fan.
- Notes: estoy caliente means aroused, say tengo calor; a colada is shared out in thimble-sized cups; most of Hialeah is Cuban or of Cuban descent.
- Made-up family details: Abuela and Abuelo's house in Hialeah has a portal, a patio and a mango tree; Daniel's family also lives in Hialeah; Mami calls Yasiel mi'jo.
- Articles and capitals: "Abuela tiene calor.", "Abuelo Pepe está en el patio." (La abuela… also accepted); lowercase abuela, mami, papi mid-sentence ("¿Dónde está mami?").
- Accept sets: "you" takes tú, usted and ustedes forms; (mami|mamá), (papi|papá) interchangeable; "Ellos son mis primos" also accepts "Ellas son mis primas"; mango-tree sentences accept árbol de mango; "Este es mi cuarto" accepts dormitorio and "Esta es mi habitación".

### u04 La comida, u05 Los números
- Congrí note: strictly red beans, moros y cristianos black, "but many families call both congrí". Right for Miami?
- Sensitive words: fruta bomba (papaya is vulgar slang in Cuba); mi negro / mi negra as endearment: keep or drop the note?
- Slang and customs: fulas = dollars; "in Miami, pesos often just means dollars"; Cubans sing Felicidades at birthdays; tomar rather than beber for drinks.
- The cola: ¿El último? ("Who's last?") and a stranger answering "Yo soy la última, mi vida": etiquette and wording?
- Abuela is 79 (80th birthday in u30). Story realism: a colada and ten tostones for $20 at a ventanita at 8:30 pm; "¿Veinte dólares? ¡Asere!".
- u05 teaches 1–10, 15, 19, 20, 24, 30, 50, 70, 100 as lexemes; notes explain the rest.
- Accept sets widened: Qué horas son; un agua / un vaso de agua; papaya, fila; beber beside tomar; cuánto le debo; [en punto].
- Politeness: "¿Cuántos años tiene usted, señora?" (formal): acceptable to an older woman?

### u06 El barrio, u07 Un día
- Coger la guagua canonical (tomar accepted); the note that coger is vulgar in Mexico.
- Voy a casa vs Voy pa' la casa / a la casa: which is more natural; is pa' well placed in the accept sets?
- Mami cuela el café (colar) accepted beside hace café: is colar the everyday verb?
- Por la mañana vs en la mañana: both accepted; the por note says the second is common in the Caribbean and the US.
- The ahorita note ("right now or in a little while, depending on who says it"): the Cuban meaning?
- bañarse for showering, ducharse more Spain (me ducho accepted).
- The colada description (foam cup, little plastic cups, brought to work in the afternoon) and the ventanita note.
- Facts: Hialeah "the most Cuban city in the United States"; la bodega = ration store with la libreta; guagua = baby in Chile and the Andes; Domino Park = Parque Máximo Gómez; "el store" in Spanglish.
- ¡La guagua está aquí! may be stiff (¡Ahí viene la guagua!?).
- Sibling banter in the u07 story: "Sí, y tú te bañas por la noche".

### u08 De compras, u09 Ayer
- Shopping words: la shopping (feminine; "chópin") still current?; pomo for any bottle or jar; pulóver = T-shirt (dictionary: sweater); un baro = a peso (note); un mango = a good-looking person (unsure).
- Prices: a jaba for diez pesos, a mango for one dollar at a Miami stand.
- abuela lowercase mid-sentence ("fui a casa de abuela", "hablé con mi abuela"): Abuela? Is "a casa de abuela" (no article) natural?
- Story lines: "¡Y abuelo habló con la tele!" (le habló a la tele?); "¡Ese abuelo!".
- Accept sets: jugar [al] dominó; el béisbol / el juego for la pelota; ¿A cómo / A cuánto están…?; camiseta/playera for pulóver; nosotros/nosotras and ellos/ellas both accepted without persons.
- Notes: comprastes / fuistes with -s described as common Cuban speech written without it; antier; Domino Park (Parque Máximo Gómez) on Calle Ocho; doble nueve played in pairs.
- Gap: u08 has no regular -ir verb.

### u10 El viaje
- Spanish answers accept pa' and pa'l ("voy pa' Cuba", "vamos pa'l aeropuerto"); "voy pa cuba" grades correct. Wanted?
- tía lowercase before the name ("visitar a tía Marisol", RAE). Would the family write Tía? Abuela/Abuelo without article as names ("Abuela y mami van a Cuba"); la abuela also accepted.
- "¿Qué tú vas a llevar para Yunior?" displayed; "¿Qué tú le vas a llevar a Yunior?" accepted (le not yet taught). Natural enough?
- Hace calor only; do Cubans also say hay calor? "¿Cómo está el tiempo…?" accepted beside "¿Qué tiempo hace…?".
- Facts to verify: Cuban-born emigrants after 1970 enter on a Cuban passport; Miami flights land at José Martí (Boyeros); Matanzas "la Atenas de Cuba", birthplace of the danzón; Marisol < María de la Soledad; rainy season May–October; avoid "estoy caliente" for "I'm hot".
- Story tone: "¿Sí?" as "Really?"; the joke about Abuelo travelling in the suitcase.
- mami/papi notes: Cuban and Caribbean use at any age; parents calling little ones papi/mami.

### u11 Las tildes, u12 Cuando era niño
- quimbumbia glossed as tipcat; jugar a la quimbumbia (jugar quimbumbia accepted).
- Matanzas words: empinar papalote; montar bicicleta / a caballo without en; bohío; luz = electricity.
- Phone: el móvil in Cuba, el celular in Miami; "¿Cuál es tu teléfono?" for "what's your number?".
- u11 s.33 "Hoy hablo yo con tía Marisol; ayer habló Mami.": natural word order?
- u11 s.18 "¿Tú quieres el café con leche o sin leche?" and the té note (Cubans drink tea mainly when sick: tilo, manzanilla).
- Notes: school uniforms (wine red primaria, mustard secundaria, blue pre); Chinese bicycles in the Período Especial; Matanzas at the San Juan and Yumurí rivers; many Cubans say le for les; habían (plural) common in speech.
- u12 s.4 "Yo iba a la escuela en guagua con Lili." (el bus de la escuela?).
- u11 reverse sets with object pronouns (te/le, s.24, s.36) accept usted versions only partly.
- u11 story line "Y con tildes" (Marisol praising Daniel's accents) may be too metalinguistic.

### u13 Los cuentos de Abuela, u14 La cocina cubana
- penoso = shy; the note that guapo often means tough or angry in Cuba (a handsome man is lindo or buen mozo).
- un chin (de sal): Cuban, or Dominican and Puerto Rican?
- frijoles negros dormidos: the expression and its note.
- máquina for an older Cuban's car; "una máquina del cincuenta y siete" for a '57 car.
- Preterite/imperfect choices, especially s.u13.13 "Una noche, cuando yo estaba bailando con mi primo, llegó tu abuelo" (mientras and bailaba accepted).
- Recipe accept sets: s.u14.9 "se pican la cebolla y el ají" (se pica accepted); s.u14.29 "No eches mucha sal" (no le eches accepted); command forms with pronouns (échale, échalo, cómelos).
- The mojo method in s.u14.19 (garlic fried briefly in oil); cooking notes: ají cachucha, picadillo a la habanera, not stirring the rice, Nitza Villapol's Cocina al minuto.
- Usted commands to doña Ofelia: "Tome un cafecito", "lleve un poco de picadillo para su casa" (llévese?).
- "No me habló por una semana" (u14 story) vs Cuban "en una semana".
- Story details: Cachita's father in the sala as chaperone; Pepe's car stayed in Cuba, kept by a cousin in Matanzas.

### u15 Una carta a Cuba, u16 La música
- Cuban? coger el tubo (pick up the phone) and "te doy un tubazo"; mis viejos for my parents; echar = to put in ("Echo los zapatos en el paquete"); ¡Hecho! as "deal!" (¡Dale!?); tirar una foto; "¿cuándo va a haber guagua?".
- Spelling talk: "Hola lleva hache", "se escribe con hache"; "b de burro, v de vaca" in the note (do Cubans say be larga / ve corta?).
- Facts: Celia's ¡Azúcar! anecdote (a Miami waiter) and her lying in state at the Freedom Tower (2003); Benny Moré from Santa Isabel de las Lajas; danzón: Failde, Las alturas de Simpson, 1879; bolero from Santiago in the 1880s; Compay Segundo named for the second voice; el bongó in Cuba vs los bongós; salsa dancing called casino in Cuba; la clave del wifi; El Paquete Semanal.
- Naturalness: "A Lili le molestan los boleros"; "Compay Segundo es el más viejo" in the present (era/fue, el mayor accepted); "El mejor disco de abuelo es Buena Vista Social Club"; "Querida tía: ¿cómo estás?" (usted with la extraño accepted).
- Accept sets: te/le/les and lo/la/los/las for "you"; s.u15.25 (tubo) accepts contestar and teléfono; tocar las claves, los bongós/bongo.
- que.than split from que (comparisons); "a ver" tokenized a + ver.

### u17 Pelota y dominó, u18 La salud
- Dominó words: la data for a player's ten tiles (least sure; s.u17.30, story "¡la data no se dice!"); "Paso. No tengo fichas con seis"; "¡Tranque! Ya no podemos jugar."; pareja for one's partner; notes: dar agua (shuffling), una ficha (a sly person), in a tranque the lowest count wins.
- Present perfect vs preterite: Cubans often use the preterite; canonical perfects ("¿Qué tú has hecho hoy?", "Ya te he dicho que no, Lili", "¿Qué te ha dicho abuelo?") also accept the preterite.
- Pelota: Abuelo (exile since 1980) "es de los Industriales"; Yasiel calls him abuelo with usted; ponchar = a flat tyre (se ponchó la goma); "Lili ha ponchado a Daniel dos veces"; notes: Abreu from Cienfuegos, Industriales "los Azules", the Marlins' ballpark on the Orange Bowl site.
- Health: tener turno con el médico as Cuban (cita accepted); "el azúcar alta" and tener azúcar for diabetes; "tengo tremendo dolor de cabeza" (no un); cocimiento de manzanilla vs té; tilo for sleep and nerves; ¡Salud! for a sneeze (Jesús accepted); cocimiento de caña santa for a cold.
- tener que as a multi-word lexeme (lexeme:tener-que).
- abuelo, abuela, tía lowercased mid-sentence ("con abuelo Pepe", "A abuelo le duele…"; al abuelo accepted).

### u19 Con respeto, u20 Nochebuena
- ¡Propio! as the Cuban reply to con permiso (permiso note).
- Usted asymmetry (s.u19.5): the elder uses tú with Daniel, he uses usted with her; hablarle de usted vs tratar de usted (le trato accepted).
- La bendición: "¡Bendición, abuela! Me voy para el trabajo" / "¡Dios te bendiga, mi'jo!": wording, and usage by grown men.
- "¿Cómo amaneció usted, don Pepe?" as a morning greeting to elders.
- Anglicism notes: excúseme; la oficina del doctor; llamar para atrás; ¿Oigo? for answering the phone.
- Cultural claims: Christmas not a public holiday in Cuba 1969–1997; Reyes the day for presents before 1959; the Little Havana Three Kings parade; caja china a Miami thing (in Cuba en púa or in a pit); water thrown into the street and a walk round the block with a suitcase on New Year's Eve; medianoche sandwich; at the quince, the vals with the father then the court.
- The future vs ir a: va a + infinitive accepted wherever the future is canonical. Stricter in a future-teaching unit?
- Wording: "Doña Ofelia estaría feliz con un cafecito"; "Abuela tirará agua a la calle"; "Pase, pase… Está en su casa"; Doña rendered Doña, Miss or Mrs.
- s.u19.12 with les ("les piden la bendición a sus padres"), le also accepted.
- quisiera is written with `subj.impf` (imperfect subjunctive, not conditional).

### u21 Los consejos de Abuela, u22 La llamada
- Slang and culture in notes: los baros (money); uaifai; IMO as the app Cubans used first; ETECSA double-credit recargas; fajarse for a fistfight; "muchacha" up to about forty.
- "La conexión está muy mal hoy" (mala accepted; malísima?).
- Idioms: "Yunior hizo tres horas de cola"; se fue la corriente / vino la corriente; "¿Cómo está la cosa por allá?".
- "No quiero que tú y tu hermana peleen" (se peleen accepted).
- "Los extraño mucho a todos"; "A Abuela le alegra mucho que la llames".
- Continuity: Cachita married at twenty (u13); the u22 call is just before Nochebuena.
- English accept sets: Mijo as a vocative; ojalá as "I hope"/"Hopefully"; "I advise you to"/"My advice is to".

### u23 Refranes, u24 La historia de la familia
- Idioms least sure: estar en talla ("looking sharp / up on it", s.u23.31, story "estoy en talla con por y para"); coger lucha / no cojas lucha; tirar un cabo; estar en el aire (clueless); dar muela; la corriente = electricity.
- New family history: Marisol (about 13 in 1980) was with her grandmother in the countryside when the family left and never got out; Abuela and Marisol met again in Havana fifteen years later, where Mami met her sister for the first time (could a Mariel emigrant visit around 1995?); Papi left Cienfuegos on a raft in 1994 at about 14 with his father, held at Guantánamo, then Miami; Doña Ofelia came in the 1960s; Abuela worked in a factoría and had no papers when Mami was born.
- Dates in notes: Mariel April–October 1980, about 125,000, after the Peruvian embassy crisis; balseros August 1994, about 35,000, after the Maleconazo, Guantánamo, admitted 1995; Freedom Flights 1965–73 (over 260,000); Pedro Pan 1960–62; the Freedom Tower 1962–74; Guantánamo base since 1903; Cienfuegos founded 1819; about 90 miles to Key West; La Sagüesera; factoría as Miami Spanish.
- Naturalness: "Yasiel se durmió y otro se llevó el trabajo"; "Abuelo Pepe madruga… para ir al parque"; story "yo trabajé mucho por ustedes, para que ustedes estudien" (estudiaran after a preterite?).
- Refranes: the English shows the literal sense first, then the English equivalent; variants accepted (Dios le ayuda, Quien no llora no mama, te digo quién eres, El camarón…, factoría/fábrica).

### u25 La Habana, u26 El campo
- Fares: cien pesos for an almendrón (s.u25.31 and the story).
- Hailing a botero: "Perdone, señor, ¿usted va hasta el Capitolio?" (s.u25.30) maybe too formal ("Chofe, ¿hasta el Capitolio?"); "¡el almendrón no camina!".
- tender la cama for making the bed.
- Bookish passives for the grammar: "es visitado por muchos turistas", "las hojas son cosechadas una por una", "fueron hechos por un guajiro".
- Facts: the tocororo dies in a cage; mariposa as national flower and independence-war messages hidden in it; uses of the palma real (yaguas wrapping tobacco); "sin azúcar no hay país"; nearly half the centrales closed in 2002; guajiro older than the "war hero" story; mogote as a geological term; the Capitolio "a little taller" than Washington's; the Bodeguita opened 1942 and the line attributed to Hemingway.
- Family: Abuela's father built her bohío; Daniel's great-grandfather cut cane at a central in Matanzas; s.u25.13 Daniel had never met Tía Marisol in person (conocido).
- Relative clauses: adonde / a donde / donde with van (s.u25.19); quien in non-restrictive clauses (s.u26.30).
- English names of the mariposa: white ginger lily / ginger lily / butterfly lily (s.u26.26).

### u27 José Martí, u28 Si pudiera
- The verses: the story's lines from *Versos sencillos* I (lines 1–4, read by Abuela) and XXXIX (lines 1–4, read by Daniel) come verbatim from Wikisource's text, written in by a script, never retyped. XXXIX line 2 there is *En julio como enero* (Ciudad Seva has the same); the song and some editions have *como en enero*: check against a scholarly edition. XXXIX 5–8 is paraphrased by Abuela ("Martí la cultiva también para el cruel").
- Provenance: the u27 story is marked as an LLM draft as a whole, though eight of its lines are Martí's (1891, public domain); the schema has provenance per story only. The story's title and a comment in the unit name the source.
- Facts: Martí "Pepe" to his family (the `josé` note and the story's link to Abuelo Pepe); *Versos sencillos* written in the Catskills in 1890, 46 poems; *Guantanamera*: Joseíto Fernández on Havana radio from the 1930s, Julián Orbón fitting Martí's verses to it, Pete Seeger in the 1960s; *La Edad de Oro*, four issues, 1889; "en el noventa y cinco" for 1895.
- Usage: *el bombo* (the US visa lottery) and *sacarse el bombo*; *la Yuma* and its supposed origin in *3:10 to Yuma*; Miami *reclamar* (to petition for a relative); *paladar* named after the telenovela *Vale tudo*; Cuba without a legal lottery since the early 1960s, *la bolita* living on; *mi'ja* from Cachita to Marisol.
- Accept sets: *pa' la Yuma*, *Yo que tú*, *hay que luchar*, *se aprendió los versos*, *toda el alma*, *estoy mayor* as an alternative to *vieja*; every -se form (*tuviese*, *pudiese*) accepted beside the -ra form.
- Heritage-error notes: *si tendría* (on `lotería`), *haiga* (on `cliente`), *trajiera/trayera* (on `traer`), *moverse* for *mudarse*, *soñar de*.

### u29 ¿Quién soy?, u30 El brindis
- Is it really Miami usage: *el rufo*, *vacunar la carpeta* (maybe more joke than speech), *aplicar para un trabajo*, *hace sentido*, *te llamo para atrás*. Each anglicism lexeme appears once in a lesson sentence about the word ("En Hialeah decimos carpeta; en Cuba dicen alfombra."); no accept set offers an anglicism for the Spanish word. Check that these sentences read well without quotation marks (the course uses none).
- Island words: *el cake* for a birthday cake (*pastel*, *bizcocho* accepted); *la planilla* for a form; *carpeta* as a hotel front desk in Cuba (a note); *yuma* / *la Yuma*, *medio yuma*.
- Usage: *¡Dale, asere!* and *¡Qué va!* from Yunior; *Por ustedes, mi'jo*; *agradecida con todos ustedes* vs. *a todos ustedes*; *Me gustaría agradecerles a todos que estén aquí*; *Abuela tiene una rosa blanca en el patio, por Martí* (is *por* natural?).
- Spelling: *espanglish* (RAE) canonical, *spanglish* accepted; *cubanoamericano* as one word.
- Accept sets: reported-speech tenses (*me preguntó de dónde era/soy*, *le dije que era/soy cubano*); *Cuando era niña / De niña*; the English of the toasts (*Many happy returns*, *Here's to many more*).
- The u30 scenario: Abuelo Pepe as master of ceremonies, teasing Daniel when he slips into Spanglish.
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs; ADR 0186): a composed line whose noun
  is of no class its verb expects ships with a note that it is silly (*Ella deshizo la tienda.*, *El tostón ya
  llegó.*). Check that none so marked is ordinary (`"absurd": true` in the bundle), and that no class is missing from
  a slot. An adjective has no frame here, since the copula and not the adjective is its clause's head.

## tok (Toki Pona)

Drafted after the passes above ([ADR 0086](../docs/adr/0086-toki-pona-and-sitelen-pona.md)), checked against the
references in the reference library (find them with `nabu refs find`; notes in nabu/notes/tok). A fluent speaker should check:

1. **Idioms the drafts were unsure of.**
   - pu and community usage:
     - kama pona (welcome), tawa pona (bye, to the one leaving), lape pona, moku pona;
     - jan pi toki pona (a Toki Pona speaker), jan sama (sibling: "brother" in the u05 story);
     - mama (creator: jan Sonja li mama pi toki pona).
   - Compounds:
     - ilo toki (phone), ilo suno (flashlight), tomo moku (restaurant, kitchen), tomo tawa (car), ma tomo (town);
     - ma kasi (garden in u06, forest in u07), kasi kule (flowers);
     - ko (dough, sand, mud), kon li tawa e linja lawa mi.
   - u04: "pilin sina li pona ala pona?" rather than "sina pilin ala pilin pona?". "seme li moku e kili?" is
     translated *who*; "jan seme li …" is accepted.
   - u08:
     - alasa as a preverb, *try* (ku usage): mi alasa toki pona. lukin pali is used for *try* too.
     - Prices: "len ni li wile e mani mute" (costs a lot) and "mani lili taso".
     - "esun pona!" (happy shopping) and "o kama sin!" (come again).
   - u10: pu as a verb (mi pu, jan Mila li pu lon tomo); kin after the word it stresses (mi kin).
   - "mi tawa tomo" (going home, tawa as a verb with a place) beside "mi tawa ma Kanata".
   - "nimi mi li Lina" (the name with no jan); "nimi mi li jan Lina" is accepted too.
2. **Night and stars.** u07 avoids tenpo mun, often read as *month*: mun is the moon and the stars (mun mute li
   suno), and nightfall is "suno li weka la". tenpo pimeja (night) comes in u09, with pimeja.
3. **Accept sets, by ADR 0085** (what the prompt does not decide, the learner may choose). The course-wide pass added
   300 answers, and a second read 33 more (ADR 0086 lists the kinds). Check that none translates otherwise:
   - mama for mother;
   - lawa mi li ike for "I have a headache";
   - mi o moku for "Let's eat!".

   The doubts are in [accept-doubts.md](accept-doubts.md) (tok).
   **English accept sets.** Toki Pona marks no tense, number or gender. Each set gives I/we for mi, she/he/they/it
   for ona, and the present, progressive and past where natural. Check that none is too lenient:
   - kala li moku also takes *fish is food*; akesi takes lizard, frog, snake or reptile;
   - soweli is sometimes *cat* or *dog* in a story;
   - u05 accepts either order of subjects joined by en.
4. **sitelen pona.** The text follows Common Sitelen Pona (2026): no spaces between words, an ideographic space
   between sentences, no ! ? or commas, a colon after ni.
   - Is a sentence's lost question mark acceptable to readers, given seme and "X ala X"? Should the sitelen
     pona middle dot end sentences instead?
   - The cartouches: Lina linja ilo nasin a; Pita pipi ilo tomo a; Mila mama ilo lipu a; Tomasi tomo olin mani
     awen sona ilo; Sonja sona olin nasin jan a; Kanata kasi alasa nasin awen telo a (the UCS proposal's example).
     Would a writer choose others (sona for So-, as nasin sitelen kalama does)?
5. **Typing sitelen pona.** Latin words typed into a sitelen pona answer become logographs, and a name typed in
   Latin letters matches its cartouche (profiles/tok-Qaap.sitelen-pona.yaml, REVIEW). Combined glyphs and long
   pi compare as their words; nasin sitelen kalama (dots and colons in a cartouche) is not read.
6. **The voice.** eSpeak NG's Esperanto phonemes, stressed on the first syllable, one word at a time, so particles
   (li, e, pi) are stressed too. Is it intelligible enough for listening exercises, or should the course leave out
   the listen facet until human recordings exist? Linku has recordings of every word, licence unknown.
7. **Content about a real person.** u10 says that jan Sonja made Toki Pona and wrote pu (facts), and quotes her
   nowhere. Its sentences about what Toki Pona can do are said by the course's characters.
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs; ADR 0186): a composed line whose noun
  is of no class its verb expects ships with a note that it is silly (*mi moku e tomo.*, *kili li moku e pipi.*).
  Check that none so marked is ordinary (`"absurd": true` in the bundle), and that no class is missing from a slot. An
  adjective has no frame here.

## grc (Attic Greek)

- Every sentence, translation and accept set (word orders were drafted by hand: Greek order is free, but
  postpositives, enclitic accents and movable ν were kept right in each alternative).
- The vowel lengths pinned in the `attic` readings: from memory, not yet checked against the Cambridge Greek
  Lexicon (Λυσίας as Λῡσίᾱς, Δαρεῖος as Δᾱρεῖος, ὑμεῖς as ῡ̔μεῖς).
- The grading policies marked REVIEW in profiles/grc-Grek.polytonic.yaml: marks noted, grave silent, adscript;
  and the contrast sets, in packages/katantra/languages/grc/orthographies/.
- The audio: stress for the pitch accent, ου as [oː] (CGCG 1.21), ῃ as [ɛːi].
- The alphabet track (units/abc.yaml): the letter order, the notes on each letter's sound, the Latin spellings
  (packages/katantra/schemes/attic.yaml, `rewrites.latin`), and which words each node drills.
- The voice: Piper's Modern Greek voice saying IPA (a stopgap); aspiration said as a following h.
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs; ADR 0186): a composed line whose noun
  is of no class its verb expects ships with a note that it is silly (*ἡ γλῶττα τὸ παιδίον ἐθήλασεν.*, *ἡ ἀνδρωνῖτις
  κελεύει τὸν παῖδα μαθεῖν.*). Check that none so marked is ordinary (`"absurd": true` in the bundle), and that no
  class is missing from a slot. An adjective has no frame here, since the copula and not the adjective is its clause's
  head.


## chg (Chaghatay)

- Every sentence, translation and accept set: no one speaks Chaghatay, so a reviewer who reads it (and Uzbek or
  Uyghur) should check that the drafted sentences are idiomatic for literary Turki, not modern Uzbek or Uyghur.
- The spellings of Turkic words in the Arabic script: one convention (Schluessel's typescript: plene vowels in
  most words, the copula after a half-space), where the manuscripts have many. Accept sets add the commonest
  variants only.
- The transliteration (each word's reading, shown as ruby; ADR 0129): front and back vowels (ä/a) and the e/ä of
  verbs (käldi but kelädur, bärdi), the ǧ/q and g/k of suffixes, where Schluessel himself varies; the readings of
  the lexemes' citation forms (stems without their hyphen: bar).
- Names before what they name take no genitive (Sayḥūn suyi "the Sayhun river", Farǧāna wilāyati, Ramżān ayi, Afsus
  šahari), as Babur writes Sayḥūn daryāsi; answers with -niŋ there (Sayḥūnniŋ suyi, "the Sayhun's water") are not
  accepted. Check that this is right for the course's register.
- The Nastaliq face (Noto Nastaliq Urdu): whether its size, line height and the transliteration's place above it
  read well on a phone.
- The passages: each story line against Schluessel's typescript (ch. 11-14) and, ideally, the manuscripts; the
  places marked with … where a line was shortened; the English translations, which are the course's own.
- The grading policies marked REVIEW in profiles/chg-Arab.standard.yaml and profiles/chg-Latn.schluessel.yaml:
  half-spaces silent, ک/گ as one letter, transliteration marks noted not failed; and the contrast sets, in
  packages/katantra/languages/chg/orthographies/.
- "You": siz is drafted as the polite singular and the plural, sän as familiar (Schluessel, 4.3.1); tags follow.
- Three readings are listed in the scheme against their letters (packages/katantra/schemes/schluessel.yaml), each as
  Schluessel spells and reads it at its place (checked against his text, 2026-11-22). Decide whether each stays a
  listed reading or the line is read otherwise:
  - موغالستان Moǧulistān (u16's story): the Tadhkira's scribe writes an alif. His glossary has موغولستان, which the
    lexeme and sentence s.16.8 now use.
  - شهریکه šahargä (u08's story): two lines earlier he reads the same spelling šaharigä, "to their city".
  - صندوقدا ṣandūqta (u15's story): elsewhere he reads د after a voiceless consonant as d (ṣandūqdin in the same
    passage).
- The ezafe is a lexeme of its own (`lexeme:ezafe`, unwritten) on 31 tokens, introduced in unit 6 with tārīḫ-i:
  check that each links a noun to what describes or owns it. شجرهٔ is read šajarah-i, as Schluessel writes it (the
  course had šajara-i). Unit 16's question on āwāz-i ḫoš now offers sajdāt-i and tārīḫ-i as its wrong words (the
  only other words the course writes with an ezafe): check that both make the line absurd and not merely odd.
- The alphabet track (units/abc.yaml): the order of the letter groups, each letter's values and notes, and the words
  each node drills.
- Units 11-19 (A2-B1): Navai's kanj is read as Persian ganj "treasure" ("You have found Decius's treasure!"), where
  Schluessel glosses it "oneself"; Qasim Beg's text is Schluessel's, slightly altered by him from the manuscript; the
  first line of the Stories of the Prophets leaves out the blessing after Adam's name (marked …); unit 15's story
  keeps only the Flood, the old woman and the box of its passage (the rest is not for learners), and its Arabic is
  read from the manuscript (صندوقدا, کیشیکا, برسانک, یغاچی, ایتیکه): check those readings. Unit 17 reads rūy-i ʿālam as Schluessel's glossary has it (his
  transliteration of the passage has rawī ʿālam) and leaves out the passage's closing threat of a curse. Unit 18's passage is the blacksmiths'
  manual as Schluessel altered it for clarity; it reads ahangirlik as he does (ahangarlik elsewhere in his book). Unit 19's story leaves out one coarse word (qoŋ) of
  its passage.
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs and adjectives; ADR 0186): a composed
  line whose noun is of no class its verb expects ships with a note that it is silly. Check that none so marked is
  ordinary (`"absurd": true` in the bundle), and that no class is missing from a slot.

## mnc (Manchu)

- Every sentence, translation and accept set: drafted by an LLM from Gorelova's grammar and Norman's lexicon. A
  reviewer who reads Qing Manchu should check that they read as eighteenth-century written Manchu, not as English
  in Manchu words (word order: the verb last, a modifier before what it modifies; what the case words govern).
- The verbs' harmony classes (packages/katantra/languages/mnc/lexemes.yaml `classes`): which i-and-u stems take -he (ji-he, bi-he,
  bu-he) and which -ha (aci-ha); the -ka, -ke, -ko perfects (dosika, jeke, tucike, tuheke, ilaka) and their negative
  -hekū for a -ke verb (tucihekū); the irregular forms listed (bisire, jetere, jidere, ojoro; jio, gaisu, jefu, oso,
  baisu, takasu, gaju; baha).
- The genitive's i is always written apart, in its own shape (FVS1): Gorelova writes some words joined to it (abkai,
  booi, niyalmai); the owner chose to keep it apart, and a typed abkai is not taken (ADR 0168).
- The pronouns' case forms (mini, minde, mimbe, minci; ere's erei and ereni, ede and erede), and be beside muse: we is
  drafted as both wherever the English does not say whether the listener is in it.
- The postpositions after a genitive (mini adali, mini teile, mini baru, gucu i emgi, sini jalin) and amala and
  onggolo after a participle (buda jeke amala, si jidere onggolo); the particles kai, dere, ni, nio and inu as the sentences use them.
- The Manchu script in Noto Sans Mongolian: each word's letters and joins, the genitive's shape, the transliteration
  as ruby to the right of the column, and the size and line height on a phone.
- The foundation myth (u10, cv08): retold from the facts (Kim 2020), not quoted from the *Manju i yargiyan kooli*;
  check names (Bukūri, Bulhūri, Enggulen, Jenggulen, Fekulen, Bukūri Yongšon, Aisin Gioro) and that nothing
  contradicts the account.
- The alphabet track (units/abc.yaml): the order of the letter groups and the words each lesson drills; the syllable
  lessons (only syllables a word of the course writes) and their notes on each shape: front and back k, g, h; f
  before a and e beside i, o and u, as Noto Sans Mongolian draws them.
- The grading policies marked REVIEW in profiles/mnc-Mong.standard.yaml and mnc-Latn.mollendorff.yaml: Latin typed
  for the script, v and x for ū and š, the variation selectors removed, the marks of ū and š required; and the
  contrast set of verb endings, in packages/katantra/languages/mnc/orthographies/.
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs and adjectives; ADR 0186): a composed
  line whose noun is of no class its verb expects ships with a note that it is silly (*jui jugūn omimbi.*, *bithe
  indahūn de gelembi.*). Check that none so marked is ordinary (`"absurd": true` in the bundle), and that no class is
  missing from a slot.

## sk (Slovak)

Twenty units, A1 to the start of B1, for adult English speakers ([ADR 0155](../docs/adr/0155-slovak.md); the brief
and syllabus are in [sk/README.md](sk/README.md)). Every sentence, story and scenario is an LLM draft, its forms
checked against Mistrík's paradigms (1988) and its order against Krížom-krážom A1 (2009) and Naughton's *Colloquial
Slovak* (2012). No one who speaks Slovak has read it yet. Check first:

1. **Every token's form.** A generator chose each token's lexeme and form (case, number, gender, animacy, person)
   from the paradigms and the line, and a person annotated what it could not settle (nominative or accusative,
   genitive singular or nominative plural). The Data page (debug mode, `#/sk/sk-Latn.standard/data`) lists every
   token with what it carries: look for a wrong case on forms that look alike (*ženy*, *mesto*, *Košice*).
2. **Aspect.** Both aspects are accepted where the English does not decide (*písal som list*, *napísal som list*),
   one where it does. Units 11 and 17 (the future, verbs of motion) are where a set is most likely wrong.
3. **Clitic order and word order in accept sets.** The clitics stand second (*by som si*, *dal som ti ho*); the
   other orders listed are the ones the drafts thought natural. A natural order missing is a learner marked wrong.
4. **Animals in the plural** decline as things (*raky*, *kapre*); a man's plural as a man's (*dvaja*, *traja* for
   the egg and the crayfish, a man in the group).
5. **Formal *vy*** to one person (four sentences tagged `register: formal`): *Boli ste unavená?* agrees with the
   person; check every one.
6. **The persons spread** (ADR 0075): a man speaking 20 sentences, a woman 18; to a man 8, to a woman 7. Where a
   sentence is untagged, every form is accepted: check that the English really cannot tell.
7. **The comparative of *pekný*** is drafted as *krajší* only; *peknejší* (heard too) is not accepted. *Lacnejší*,
   *dlhší*, *vyšší*, *starší*, *drahší*, *menší*, *väčší*, *lepší*: as Mistrík gives them.
8. **The passage** (unit 17's story, Dobšinský 1881, page 75): its spelling is today's (*im* for *jim*; *ty že*,
   *vy že* for *tyže*, *vyže*), its words the tale's: *kde* for where to (*Kde ty ideš?*), *rečie* (says),
   *horší od teba* (worse than you, with *od*), *i* for too. Check that a learner can read it, and that the
   lessons (which teach *kam* and *ako*/*než*) do not make the tale's words look wrong. *A ty že kam?* is a lesson
   sentence built on the tale's *že*: check that it is natural.
9. **The sound statement** (packages/katantra/languages/sk/orthographies/sk-Latn.standard.yaml, REVIEW): d t n l before e and i are read soft, so the
   words that keep them hard (*teraz*, *ten*, *jeden*, loanwords) take a missed letter as an orthographic miss where
   a phonemic one is due; the voicing of ď and ť was left out (*choť* for *choď* is phonemic), so rare spellings are
   never offered.
10. **Facts in sentences:** unit 18's comparisons (Bratislava, Košice and Žilina by size; the Tatras the highest
    mountains; the Váh the longest river; the south warmer) and unit 20's (the tales collected by Dobšinský,
    published in Martin).
11. **The voices.** Supertonic 3's F4 (a woman) and M1 (a man) share the lines (ADR 0200), chosen by how they
    sound: a Slovak speaker should go through the audio check, soft consonants (*ľ*, *ť*, *ď*, *ň*) first.
    The owner heard the 49 clips the recognizers doubted most and passed them all (2027-01-01).
12. **Left out** for a later pass: possessive adjectives (*otcov*, *mamin*), *všetci*, the reflexive passive
    (*predáva sa*), years read in full, vocatives (*Mami!*: the course writes *Mama*).
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs; ADR 0186): a composed line whose noun
  is of no class its verb expects ships with a note that it is silly (*Na Štedrý večer jeme brata.*, *Paradajka
  pristala.*). Check that none so marked is ordinary (`"absurd": true` in the bundle), and that no class is missing
  from a slot. An adjective has no frame here, since the copula and not the adjective is its clause's head.

## bar (South Tyrolean)

Ten units, A1 to early A2, for adult English speakers ([ADR 0156](../docs/adr/0156-south-tyrolean.md); the brief and
syllabus are in [bar/README.md](bar/README.md)). Every sentence, story and scenario is an LLM draft. Its spelling and
the words Standard German lacks come from Moser's *Wörterbuch der Südtiroler Mundarten* (2015); everything else is
Claude's, and Claude's written dialect is less sure than its Slovak: there is little written South Tyrolean to learn
from and no norm. No one who speaks the dialect has read it yet. Check first:

1. **The forms Moser does not attest.** Neither library book gives a paradigm. Drafted: the present of kinnen (i konn,
   mir kinnen), wissn (i woaß), orbatn (er orbatet), essn (i iss, er isst), the pronouns' oblique forms (ihn, iam,
   ihr, ins, eana), the possessives' endings (mein, meiner, meine), the adjectives' (a guater, a guate, a guats, an
   guatn), the numbers (oans, zwoa, drei, fimf, siebm, ocht, nein, zwelf), wor for war, gongen for gangen. The Data
   page (debug mode, `#/bar/bar-Latn.moser/data`) lists every form with its features.
2. **Is it Bozen's speech?** The canonical forms are Moser's headwords (the most widespread), meant as Bozen's and
   the Eisacktal's: koan, hoam, Stoan; isch; kemmen, gian; nit; o for the long a. A form that only the west or the
   Pustertal says, or none, is a draft gone wrong.
3. **The spelling's free variants** (packages/katantra/languages/bar/orthographies/bar-Latn.moser.yaml): -n/-en, ia/ie, ß/ss, -sch/-scht are accepted. Are
   there others people write every day that the course would mark wrong? oa/ua and on-/un- are left out on purpose
   (ADR 0156); the dark a is written o, and å accepted (the voice reads o best).
4. **Every token's case.** A generator chose each article's and noun's case from its preposition and its place in
   the clause, and 43 lines were annotated by hand. Fused forms (afn, mitn) are drafted as af/mit with the article's
   n: is *afn Tisch* how people write it, and *af der Olm*, *in der Kuchl*, *za der Oma*?
5. **Word order in accept sets.** The reverse sets list the order written and, where the drafts thought it natural, the
   order with the adverb first (Heint isch …, Morgn bin i …). A natural order missing is a learner marked wrong.
6. **Persons** (ADR 0075): the dialect, like German, marks gender only on er, sie and the articles, so few sentences
   are tagged: a woman or a man naming themselves (1 each), Sie to a woman (4) or a man (2), es to several (9), Sie
   (10 formal). Untagged *you* accepts du, es and Sie wherever the sets list them; check that they do.
7. **Voices.** OmniVoice cloning two VinKo Corpus speakers (a woman from Bozen, U0430; a man from Meran, U1810), the
   text read as German. The owner rated them good (listening cards are on); listen in the audio check
   (`#/bar/bar-Latn.moser/audio`): does it sound South Tyrolean? Reject a clip that does not. The
   references' transcripts were written from Whisper's output and the VinKo stimulus, not by ear: check them
   (courses/bar/audio/index.yaml, `references`).
8. **Names and places:** Lena, Giulia, Hannes, Luis, Flori, Frau Pichler, Herr Gruber; Bozn, Meran, Brixn, the Ritten,
   Sidtirol. Is Sidtirol how people write it, and Bozn?
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs; ADR 0186): a composed line whose noun
  is of no class its verb expects ships with a note that it is silly (*I iss zwoa Buabm.*, *Der Wirt bringt Teg.*).
  Check that none so marked is ordinary (`"absurd": true` in the bundle), and that no class is missing from a slot. An
  adjective has no frame here, since the copula is its clause's head. A food that is counted (*Apfl*, *Knedl*) has a
  class of its own, `dish`, as `food` is what stands with no article.

## mr (Marathi)

Ten units, A1 to early A2, for adult English speakers, a closed-first track and a Devanagari alphabet track
([ADR 0169](../docs/adr/0169-marathi.md); the brief is [mr/README.md](mr/README.md)). Every sentence, story and
scenario is an LLM draft, its endings checked against Deshpande & Salpekar's *Teach Yourself Marathi* (1991); there is
no Marathi dictionary in the library, so the words, spellings and glosses are Claude's. No one who speaks Marathi has
read it yet. Check first:

1. **Every token's form.** A generator chose each word's ending from the rules (packages/katantra/languages/mr/notes/rules.md): a noun's plural and
   oblique by its gender and ending, an adjective's agreement, a verb's person and gender. The Data page (debug mode,
   `#/mr/mr-Deva.standard/data`) lists every token with its lexemes. Look first at the listed past stems (गेलो, आली,
   केले, प्यायले, खाल्ला, म्हटले, सांगितले, पाहिला, निघालो, मिळाली, लिहिले), the obliques (पावसात, भावाचे,
   पुण्यात) and the honorific plural of kinship words (बाबांनी, बाबांसाठी; आईने, which keeps its form).
2. **The past with -ने** (unit 8, cv07): the verb agrees with its object (मी आंबा खाल्ला, मी पोळी खाल्ली), and with
   no object, or a whole clause, in the neuter (तिथे काय केले?); मी and आम्ही take no -ने. Check every agreement,
   and that सीमाने कपडे विकत घेतले, राहुलने मला सांगितले read naturally.
3. **Spelling** (the Maharashtra government's rules, 1962 and 2009): the anusvara for a nasal before a consonant
   (मंदिर, आंबा), long ī and ū where they are written long (मुलगी, पाणी, तू), the words of English with ऑ (ऑफिसमध्ये,
   कॉफी). A spelling people no longer use is a learner marked wrong.
4. **The persons spread** (ADR 0075): a man speaking 34 sentences, a woman 35; तू to a man 14, to a woman 12, to one
   person of either 52; तुम्ही to several 57, to one person politely 4; आपण, politer still, 6 to one
   person and 4 to several (#776): check that each is a line one would say so formally. An untagged sentence accepts every
   form: check that its English really cannot tell.
5. **Accept sets.** The subject pronoun may be dropped where the verb names it; a time word may come before or after
   the subject; आम्ही or आपण for "we". Marathi's order is freer than the sets allow: a natural order missing is a
   learner marked wrong.
6. **हवा, पाहिजे, नको; भूक लागली; आवडतो** (unit 3): the agreement of हवा with what is wanted (चहा हवा, पाणी हवे,
   पोळी हवी), पाहिजे and नको unchanging, आवडणे agreeing with what is liked (मला आंबा आवडतो). Check each.
7. **The transcription** (ruby, scheme `marathi-transcription`): written as the word is said, a schwa the word does not
   say left out (mulgā, karto, uṭhte). Each word's schwa is the lexicon's form: check them, and ADR 0169's question 2
   (as said, letter by letter, or a popular romanization).
8. **The sound statement** (packages/katantra/languages/mr/orthographies/mr-Deva.standard.yaml): `correspondences: []`, so श for ष, ि for ी, ु for ू are
   wrong letters, not the right sound with the wrong letter (ADR 0169, question 1). The verb's person endings are
   contrast sets: a slip from बोलतो to बोलते is another word.
9. **The alphabet track** (units/abc.yaml): the order of the letters (the commonest first, not the varnamala's), the
   Latin names (क ka, the sign ा on क: का kā), the words chosen to show each letter. ऐ, औ and the sign ौ are taught
   with no word: the course writes none that carries them.
10. **Facts in sentences:** Ganpati at home with modaks (unit 10), Pune and Mumbai (units 4, 7, 8), prices at the
    market (unit 6: a mango for twenty rupees).
11. **Left out** for a later pass (ADR 0169, question 3): -ला on a person who is the object (मी राहुलला पाहिले), the
    compound tenses but the present progressive (करत होतो, केले आहे), the habitual past, -आवे (should), the passive,
    causatives, relative clauses (जो … तो), the honorific plural beyond kinship words.
12. **No audio.** No voice reads the course; there are no listening cards (ADR 0169, question 4).
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs; ADR 0186): a composed line whose noun
  is of no class its verb expects ships with a note that it is silly (*मी रात्री केळे वाचतो.*, *राहुल रोज खोली
  धुतो.*). Check that none so marked is ordinary (`"absurd": true` in the bundle), and that no class is missing from a
  slot. An adjective has no frame here. A person or an animal as object of a verb takes -ला, so none stands in the
  direct case.

## jv (Javanese)

Twelve units, A1 to early A2, for adult English speakers, in every speech level, in aksara Jawa (Simplified) and PUJL
Latin, with a closed-first track and an aksara alphabet track ([ADR 0174](../docs/adr/0174-javanese.md),
[ADR 0175](../docs/adr/0175-speech-levels.md); the brief is [jv/README.md](jv/README.md)). Every sentence, story
and lexeme is an LLM draft, each word's level checked against Robson & Wibisono's *Javanese-English Dictionary*
(2002) and the voices against Wedhawati et al. (2001). No one who speaks Javanese has read it yet. Check first:

1. **Each sentence's speech levels.** A sentence is written once by its meaning and spelled in each level; its
   `register` tags are the levels it is right in (542 krama lugu and alus, 492 ngoko lugu and alus, 194 ngoko lugu
   alone, 136 krama lugu alone, 123 krama alus alone, 119 ngoko alus alone, 14 ngoko alus and krama alus, 2 ngoko lugu
   and krama lugu, 15 in all four; the gate sentences beside them). A line that honours no one
   was taken to be the same in ngoko alus as in ngoko lugu and in krama alus as in krama lugu, unless it names an
   elder (bapak, ibu, simbah, pak, bu): check that rule, and every sentence tagged with one level only. The Data page
   (debug mode, `#/jv/jv-Latn.pujl/data`) finds a sentence by its tag (`register=krama-alus`).
2. **Each word's level and its counterparts** (packages/katantra/languages/jv/lexemes.yaml: `Polite` and `concept`): ngoko, krama,
   krama inggil and krama andhap, and which words share a concept (mangan, nedha, dhahar; turu, tilem, saré; lunga,
   késah, tindak; teka, dhateng, rawuh). A word given no level is said in all four: check those that should have one.
   A word typed in another level than the prompt asks is marked "right meaning, another way of speaking" (the scope
   label) and is wrong unless the judge accepts it. So is a word made with an affix of another level (kopiné for
   kopinipun), and a form said in no level, which the merge never makes (ulamé, dipunwaca: the bundle lexeme's
   `mixed`): check that the affixes' levels (`scope`) and counterparts (`concept`) are right.
3. **Krama inggil and krama andhap in the alus levels**: of an honoured person only (Bapak tindak, Simbah dhahar,
   panjenengan for "you"), never of oneself; krama andhap (matur, sowan, nyuwun) only of one's own act toward someone
   honoured. Krama inggil said of the speaker's own child or of oneself is the commonest learner error: make sure no
   sentence teaches it.
4. **The voices** (unit 8, cf10; packages/katantra/languages/jv/notes/rules.md): the nasal prefix by the stem's first sound (maca, nulis, nyuwun,
   ngirim, mbukak, njupuk, nggawa, ngombé); the verbs whose active is bare (tuku, masak, tumbas, dhahar) and those that
   take no voice (lunga, turu, adus); di- and dipun-, dak- and kok- and the order around them (bukuné dakwaca). Check
   each verb's class, and didol beside adol.
5. **The aksara** (Simplified, KAJ 2021, as the owner's transliterator writes it): the doubled consonant before a suffix
   (ꦠꦱ꧀ꦱꦺ tasé), ha before a word's first vowel and before an initial nasal and stop (ꦲꦩ꧀ꦧꦺꦴꦠꦼꦤ꧀ mboten), names
   written as any word, no murda. A reader of aksara should check that the text shapes as expected in Noto Sans
   Javanese (the pasangan across words, the ZWNJ where KAJ keeps a third tier from a stack), and that a word tapped
   alone, which shows its pangkon, reads naturally. A typed aksara answer is cut into the words of the accepted answer
   it is closest to (ADR 0174): type a few answers run together, with a slip, a word of another level or a word left
   out, and check that feedback marks the right word.
6. **The Latin** (PUJL): é and è as a dictionary writes them, required in an answer (the owner's answer to ADR 0174,
   question 2: check that no accept set needs an unaccented word), a final a never o (sega, lunga: sego is the right sound with the wrong letter), doubled words with a hyphen.
7. **Accept sets.** A time word first, after the subject or last; a yes-or-no question with or without its apa
   (punapa); ana (wonten) before ing optional; kana (ngrika) and kaé taken for an English "there" and "that" beside
   kono (ngriku) and kuwi. Javanese drops a subject the context gives and orders a sentence more
   freely than the sets allow: a natural sentence missing is a learner marked wrong.
8. **The stories' levels**: Budi speaks krama alus to his mother, his teacher and his grandfather and is answered in
   ngoko or krama lugu; he speaks krama lugu to strangers (Pak Rudi, Pak Heri) and ngoko to Sari. Check that each
   line's level fits who speaks to whom, and the questions about the levels.
9. **The alphabet track** (units/abc.yaml): the carakan's order (ha na ca ra ka …) over four lessons with suku, wulu,
   taling and pangkon among them, then the other sandhangan, then cakra, keret, pa cerek and nga lelet, then the 22
   pasangan over four lessons, by where a word writes them; the words chosen to show each sign and pasangan, and each
   pasangan's note (where it stands: beside the letter for ha, sa, pa and pa cerek, under it for the rest, as the
   course's font draws them). The last lesson's pasangan (nga, nya, ya, tha, pa cerek's, nga lelet's) are written only
   where two words meet, so its words are review. Pengkal is not taught: the course writes no word with it.
10. **Left out** for a later pass (packages/katantra/languages/jv/notes/rules.md, docs/rules/jv-closed.md): the suffixes -i, -aké, -an and -a; ka-
    and -in-; krama madya; dialects (ADR 0174, question 4); Tradisional (question 1).
11. **No audio.** No voice reads the course; there are no listening or speaking cards (ADR 0174, question 3).
12. **The gate sentences** (817, ADR 0173; jv/README.md, "Gate sentences"): sentences no lesson shows, which a learner
    is asked once the words in them are learned. Each should be something a speaker would say, in the level it is
    tagged with. Check first the actives of the verbs the lessons write only in the passive (Budi methik kembang, Sari
    njaluk teh, Ibu nggoreng gedhang), the numbers standing after their noun (Anaké Bu Wulan telu: Mrs Wulan has
    three children) and the questions with an object last (Kowé nggoreng apa?).
- What makes sense with what (katantra's `semantic` on nouns, `frame` on verbs and adjectives; ADR 0186): a composed line whose
  noun is of no class its verb or adjective expects ships with a note that it is silly
  (*Srengéngé nyapu kamar*, *Kabaré ombénen!*). Check that none so marked is ordinary (`"absurd": true` in the
  bundle), and that no class is missing from a slot.
