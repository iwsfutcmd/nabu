# 0100. Known words: each skill shown on a later day

- Status: Accepted (2026-11-18)
- Date: 2026-11-12
- Amends: gameplan §8.2 (gap-fill's facet), §9 (the learner state), the word list (Phase 4 notes)
- Amended by ADRs 0145–0151 (accepted 2026-11-20): [0146](0146-what-is-learned.md) (what is known: every
  part no rule gives, per part and skill): built per lexeme and skill (2026-11-21; lexemes the only parts since ADR
  0159, a spelling or reading leftover asked by a script skill, ADR 0153); a rule's branches are no part yet (ADR
  0172, Proposed)

## Context

The word list called a word "learned" once any of its cards had a review, and FSRS counts a wrong
answer as one (the 2026-11 review's L4). After 30 simulated days it listed 251 es words, of which
111 had ever been recognized and produced; fa listed 237 against 46. Nothing in the app had a
stricter idea of knowing a word.

The owner decided (2026-11-12):
- **D2.** Getting a word right in the session it was first met doesn't count: each skill must be
  shown in a later session, after at least a night.
- **D3.** A known word that is missed again goes back to learning until that skill is shown again.
- **D4.** Production is only supplying the form: typing it, or saying it from its meaning once
  scored speech exists. Gap-fill, which picks the form among options, becomes recognition (L10).
- A word is known once it has been recognized and produced, whatever the modality, and, in a course
  whose voice may be relied on, recognized by sound.

## Decision

**The skills.** A word (a KC of kind sense or form) is known by its `recognize`, `produce` and
`listen` cards. `skillsAsked(course)` says which a course asks of each word:
- **recognize:** always, where the course practises recognition.
- **produce:** where a sentence uses the word (a word is produced by typing a sentence).
- **listen:** where the course plans listening and the word can be heard in its own clip or in a
  sentence's. A course plans listening when its facets include it (ADR 0071) and its voice is good
  (ADR 0091). iffy and bad voices, and Classical Chinese, ask no listening.

It is derived from the course's facets, voice rating and clips, with no per-course list.

**The fold** (`replay`) records three maps, all projections of the log:
- `met`: the local date each KC was first answered.
- `shown`: for each skill card, the local date it was last shown. That means a first try, right,
  not self-rated, on a later local date than the word was met and than the skill was last missed.
- `missed`: the local date each skill card was last missed. A miss takes the skill away (D3), and
  it can be shown again only on a later day.

**A miss counts against a word only where the grading pins it there:**
- a card about one word;
- the word a card asks about (a blank, a pronunciation card's word: `askedKcs`);
- a word typed or said wrong among words that were right (word-level credit).

A sentence missed as a whole says nothing about which word failed, so it leaves its words alone,
though FSRS still rates them Again. A revealed answer ("Skip") is a miss for a one-word card. Retries
and self-ratings show nothing and miss nothing.

**Known** means every skill the course asks of the word has been shown. `learnedWords` gives each
word `known` and its `skills`, each shown or not.

**Gap-fill is recognition.** Its facet is `recognize`. Production is typing a sentence
(`translate-type.l1-l2`) or a blank (`complete-translation`); speaking from the meaning will join it
once scored speech exists.

**A word is presented by a card credited to it.** In a lesson, a new word counts as presented only
by a card that credits it. Being the context of a pronunciation card's word doesn't count. Such a
word got no card from that pronunciation card, so it stayed unseen, and later sentences with it were
never admissible. In fa, لطفاً was "presented" this way, and آب, found only in sentences with لطفاً,
then went unpresented.

**The simulator** logs credits as the player does: the words a card asks about are right or wrong,
the rest given.

**The word list** shows:
- each word as Known or Learning, and for a learning word the skills it has yet to show (Reading,
  Writing, Listening), in words, never by colour alone;
- a filter (All, Known, Learning) with counts;
- how many of each unit's words are known.

Search also matches readings (Jyutping, pinyin, SBL, sitelen Lasina), with or without tone digits,
spaces and marks. The link to the list moves up to Practice on the course page, with the number of
known words (S14).

## Consequences

- **The golden state** (`fa-lesson-1.state.json`) carries `met`, `shown` and `missed`: one lesson on
  one day shows nothing.
- **Known words come slowly.** After 30 simulated days, the runs know 1–83 words. Weaker learners in
  good-voice courses know the fewest: every word must also be typed and heard, and the simulated
  learner takes almost only new lessons. The planner now aims at the skills words lack
  ([ADR 0101](0101-skill-targets.md)); adaptive pacing (L2) and review sized to the backlog (L3) are
  the next steps.
- **No server change.** Known status is replayed from the device's log like the rest of the state.
- **"Practise these" from the word list (S14) is not part of this.** It waits for L3's review
  sessions.

## Amendment: hinted answers (2026-11-12)

A first try after a word's meaning was looked up on the card before answering (D16, `input.hinted`;
[ADR 0043](0043-stories.md)'s amendment) shows nothing and misses nothing, as retries and
self-ratings do; FSRS rates a hinted right answer Hard at best. It still counts in recent practice.

## Amendment: listening turned off for good (2026-11-12)

Preferences can now turn listening exercises off on a device until the learner turns them back on
(S8 in the 2026-11 review), through the same planner exclusion as "Can't listen now". Listening is a
skill words are asked for in fa, yue, uz, apc and es, so for such a learner no word there could ever
become known. The listening cards practised before also kept coming due, though no session could
practise them.

The owner decided (D41): **while listening is turned off for good, leave it out of what words are
asked for and of what is due.** The functions take the facets the learner turned off (`facetsOff`;
none by default, which changes nothing):
- `skillsAsked(course, facetsOff)` asks no listening, so a word is known once it is recognized and,
  where a sentence uses it, produced. It is memoised per course and per skills turned off.
- The word list's skills and "Still to show" follow, and so do the words the end of a session counts
  as now known and the words whose vowel marks a course shows as new (P12).
- `learnedWords` and the planner's `dueFacets` count no listen card as due. A word's strength leaves
  listening out too, unless the word was practised in nothing else.
- The planner (`PlanOptions.facetsOff`) asks words for no listening ([ADR 0101](0101-skill-targets.md)),
  and counts no listen card as due when it sizes a review session or chooses what a session or a
  lesson brings back.

Only the lasting switch does this (the web app's `facetsOffOf`, breaks.ts). A break leaves only the
listening exercises out of the sessions planned meanwhile: what is known and due stays as it was.

The fold is unchanged: `shown` and `missed` still record listening. Turning listening back on brings
back exactly what the log says.

Speaking is no skill a word is known by, and D41 is about listening: turning speaking off for good
leaves its exercises out and nothing else. [ADR 0105](0105-learning-pace.md)'s amendment says what
this does to the pace, and what it leaves open for speaking.
