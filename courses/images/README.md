# Course images

Pictures for `select-image` (gameplan §8.2), shared by the fixture courses: `lexemes/<lang>.yaml` gives a
language's lexemes their pictures by id (`file` relative to this folder: `sunrise.svg`). The words themselves are
Katantra's (ADR 0192).
Simple SVGs drawn for Nabu by an LLM (`llm:` provenance, status draft), released under CC0-1.0.
No text inside any image: the word under the picture is language data and comes from the course.

A picture shows one meaning, whichever course uses it (the Means column). A gloss's senses are its
parts split on `;` and the words each part lists split on `,` (house, home); a parenthesis that
opens or closes a sense says how or where a word is said, not what it means (sun (Persian), name
(honouring), (university) student).

- In one course, two lexemes share a picture only where they share a `concept` (jv ꦧꦚꦸ and ꦠꦺꦴꦪ)
  or one's English gloss is a sense of the other's (chg کون "day; sun" beside آفتاب "sun
  (Persian)"); the compiler's `image.meanings` stops the build otherwise.
- Across courses, every lexeme that uses a picture has its meaning as a sense (tok suno "sun; light;
  shine, bright" on sun.svg, never hbo אוֹר "light"); the compiler's `image.meanings-across` warns
  otherwise, reading every language's pictures, and `pipeline/tests/test_pictures.py` checks the
  whole folder.

Where a meaning cannot be drawn, the lexeme has no picture. A new picture is drawn as these are: a
96×96 view box, a 3-unit #1d1d1b outline, the same few fills; check it beside its neighbours.

| File | Shows | Means | Used for (each lexeme's first spelling and gloss) |
|---|---|---|---|
| book.svg | A closed book | book | apc كْتاب (book); bar Buach (book); chg کتاب (book); fa کِتاب (book); jv ꦧꦸꦏꦸ (book); mnc ᠪᡳᡨᡥᡝ (book; letter; writing); mr पुस्तक (book); sk kniha (book); tok lipu (book, paper, page; document, card); uz kitob (book); yue 書 (book) |
| coffee.svg | A cup of coffee | coffee | apc قَهْوِة (coffee); bar Kaffee (coffee); es café (coffee); fa قَهوِه (coffee); jv ꦏꦺꦴꦥꦶ (coffee); mr कॉफी (coffee); sk káva (coffee); uz qahva (coffee); yue 咖啡 (coffee) |
| tea.svg | A glass of tea | tea | apc شاي (tea); chg چای (tea); fa چای (tea); jv ꦠꦺꦃ (tea); mnc ᠴᠠᡳ (tea); mr चहा (tea); sk čaj (tea); uz choy (tea); yue 茶 (tea) |
| teapot.svg | A teapot and cup | to go for dim sum | yue 飲茶 (to go for dim sum (yum cha)) |
| student.svg | A mortarboard | student | fa دانِشجو ((university) student); jv ꦩꦸꦫꦶꦢ꧀ (pupil, student); lzh 弟子 (disciple, student); mnc ᡧᠠᠪᡳ (pupil, student); mr विद्यार्थी (student (a man or boy)); sk študent (student (a man)); uz talaba (student); yue 學生 (student) |
| teacher.svg | A person at a board | teacher | fa مُعَلِّم (teacher); jv ꦒꦸꦫꦸ (teacher); mnc ᠰᡝᡶᡠ (teacher, master); mr शिक्षक (teacher (a man)); sk učiteľ (teacher (a man)); uz oʻqituvchi (teacher); yue 老師 (teacher) |
| wave.svg | A waving hand | hello | apc مَرْحَبا (hello); bar griaß di (hello (to one person you say du to)); es hola (hello; hi); fa سَلام (hello); tok toki (hello; talk, speak, say; language); uz salom (hello); yue 你好 (hello) |
| sunrise.svg | The sun rising | morning | apc صُبُح (morning); fa صُبح (morning); hbo בֹּקֶר (morning); jv ꦲꦺꦤ꧀ꦗꦶꦁ (morning); jv ꦲꦺꦱꦸꦏ꧀ (morning) |
| good-morning.svg | A hand waving at the rising sun | good morning | bar guatn Morgn (good morning); es buenos días (good morning); sk dobré ráno (good morning); yue 早晨 (good morning) |
| smile.svg | A smiling face | happy | lzh 樂 (joyful, happy; joy); yue 開心 (happy) |
| good.svg | A thumbs-up | good | apc مْنيح (good; fine); es bien (well; good; fine); fa خوب (good; well); hbo טוֹב (good; well); jv ꦲꦥꦶꦏ꧀ (good, nice, pretty); jv ꦱꦲꦺ (good, nice, pretty); mr चांगला (good); tok pona (good, nice, simple; fix); uz yaxshi (good) |
| name-tag.svg | A name badge | name | apc اِسِم (name); fa اِسم (name); hbo שֵׁם (name); jv ꦲꦱ꧀ꦩ (name (honouring)); jv ꦗꦼꦤꦼꦁ (name); jv ꦤꦩꦶ (name); mr नाव (name); tok nimi (name; word); yue 名 (name) |
| sun.svg | The sun | sun | bar Sunn (sun); chg آفتاب (sun (Persian)); chg کون (day; sun); jv ꦱꦽꦔꦺꦔꦺ (sun); lzh 日 (sun; day); mnc ᡧᡠᠨ (sun); sk slnko (sun); tok suno (sun; light; shine, bright) |
| day.svg | A calendar page, one day marked | day | grc ἡμέρα (day); jv ꦢꦶꦤ (day); jv ꦢꦶꦤ꧀ꦠꦼꦤ꧀ (day); mr दिवस (day) |
| light.svg | A lit light bulb | light | hbo אוֹר (light) |
| moon.svg | A crescent moon and stars at night | moon | chg آی (month; moon); mnc ᠪᡳᠶᠠ (moon; month); sk mesiac (month; moon); tok mun (moon, star; light in the night sky) |
| night.svg | A house under the night sky, its window lit | night | grc νύξ (night); hbo לַיְלָה (night); jv ꦧꦼꦔꦶ (night); jv ꦢꦭꦸ (night) |
| star.svg | A star | star | jv ꦭꦶꦤ꧀ꦠꦁ (star); mnc ᡠᠰᡳᡥᠠ (star) |
| sky.svg | Clouds in a blue sky | heaven | hbo שָׁמַיִם (heaven, heavens; sky) |
| water.svg | A drop of water | water | bar Wosser (water); chg سو (water); hbo מַיִם (water, waters); jv ꦧꦚꦸ (water); jv ꦠꦺꦴꦪ (water); mnc ᠮᡠᡴᡝ (water); mr पाणी (water); sk voda (water); tok telo (water; liquid, drink; wash) |
| waves.svg | Water with waves, a crest curling over | sea | hbo יָם (sea); mr समुद्र (sea) |
| river.svg | A river winding through green land | river | chg دریا (river) |
| lake.svg | A lake with reeds on its shore | lake | chg کول (lake); mnc ᠣᠮᠣ (lake, pond) |
| fire.svg | A fire on logs | fire | hbo אֵשׁ (fire); jv ꦒꦼꦤꦶ (fire); jv ꦭꦠꦸ (fire); mnc ᡨᡠᠸᠠ (fire); tok seli (hot, warm; fire, heat) |
| thermometer.svg | A thermometer reading high, heat rising beside it | hot | jv ꦧꦼꦤ꧀ꦠꦺꦂ (hot); jv ꦥꦤꦱ꧀ (hot) |
| tree.svg | A fruit tree | tree | jv ꦮꦶꦠ꧀ (tree); mnc ᠮᠣᠣ (tree; wood); tok kasi (plant, tree, grass; leaf) |
| garden.svg | Flowers along a garden fence | garden | chg باغ (garden, orchard); hbo גַּן (garden); mr बाग (garden, park); sk záhrada (garden) |
| mountain.svg | A mountain | mountain | bar Berg (mountain); chg تاغ (mountain); grc ὄρος (mountain); hbo הַר (mountain; hill country); jv ꦒꦸꦤꦸꦁ (mountain); jv ꦉꦢꦶ (mountain); mnc ᠠᠯᡳᠨ (mountain); sk hora (mountain; (in the plural) the mountains); tok nena (hill, mountain; bump, button; nose) |
| sheep.svg | A sheep | sheep | chg قوی (sheep); mnc ᡥᠣᠨᡳᠨ (sheep) |
| house.svg | A house | house | bar Haus (house); chg اوی (house; room); grc οἰκία (house; household); hbo בַּיִת (house; household, family); jv ꦢꦊꦩ꧀ (house, home (honouring)); jv ꦒꦿꦶꦪ (house, home); jv ꦲꦺꦴꦩꦃ (house, home); mnc ᠪᠣᠣ (house, home; family); mr घर (house, home); sk dom (house; home); tok tomo (house, home, room, building) |
| bread.svg | A loaf of bread | bread | bar Brot (bread); chg نان (bread); jv ꦫꦺꦴꦠꦶ (bread); mnc ᡝᡶᡝᠨ (bread, cake (of steamed dough)); sk chlieb (bread) |
| eat.svg | A face eating from a spoon | to eat | hbo אָכַל (to eat) |
| hand.svg | An open hand | hand | hbo יָד (hand); jv ꦲꦱ꧀ꦠ (hand, arm (honouring)); jv ꦠꦔꦤ꧀ (hand, arm); mnc ᡤᠠᠯᠠ (hand, arm); tok luka (hand, arm; five) |
| sword.svg | A sword | sword | hbo חֶרֶב (sword) |
| fight.svg | Two swords crossed, clashing | fight | tok utala (fight, battle, war; compete; challenge) |
| ship.svg | A sailing ship on the sea | ship | hbo אֳנִיָּה (ship); mnc ᠴᡠᠸᠠᠨ (boat, ship) |
| boat.svg | A rowing boat with its oars | boat | chg کیمه (boat; ferry) |
| fish.svg | A fish | fish | chg بالیق (fish); jv ꦲꦶꦮꦏ꧀ (fish; meat (as food)); jv ꦲꦸꦭꦩ꧀ (fish; meat (as food)); mnc ᠨᡳᠮᠠᡥᠠ (fish); tok kala (fish; sea creature) |
| eye.svg | An eye | eye | hbo עַיִן (eye; spring (of water)); jv ꦩꦿꦶꦥꦠ꧀ (eye); jv ꦱꦺꦴꦕ (eye (honouring)); mnc ᠶᠠᠰᠠ (eye); tok lukin (see, look at, watch; eye; read) |
| bird.svg | A bird | bird | chg قوش (bird); jv ꦩꦤꦸꦏ꧀ (bird); jv ꦥꦼꦏ꧀ꦱꦶ (bird); mnc ᡤᠠᠰᡥᠠ (bird) |
