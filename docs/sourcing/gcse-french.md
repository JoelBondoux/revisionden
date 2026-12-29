# Sourcing record: GCSE French (AQA)

> Live record (workstream S10, started 2026-12-29). What was read, what it backs and what is open.

## Board and source

- Target board: **AQA** (8652), used as a label only. As decision 0014 does for the sciences, no AQA
  document was read, quoted or cited.
- Only quoted source: DfE, "French, German and Spanish GCSE subject content" (September 2025, Open
  Government Licence v3.0),
  https://assets.publishing.service.gov.uk/media/68da4b56dadf7616351e4b48/French_German_and_Spanish_GCSE_subject_content_2025.pdf,
  SHA-256 `805c9b4075117eefa34a71f5f517a16a91e129a9f5b14606470d2112eeae9a09`.
- **Quote checks are carried over, not re-run.** The session that wrote set 1 could not download the
  file. Each quote is one that passed the quote checker in pull request 1131 on 2026-12-27, with the same
  page and file. Re-run `pnpm content:quote-check` where gov.uk can be reached.

## Topic list

`content/topic-trees/gcse-french-aqa.json`: 4 units and 9 topics, from the draft in pull request 1131.
The topic on translation, dictation and inferring meaning was left out, because its draft questions asked about the
exam's rules and none was kept. Higher-only flags are provisional: no topic is Higher only as a whole,
and Higher-only learning points are added with the sets that need them.

## Set 1: nouns and articles

**12 draft questions (2026-12-29)** in `content/items/gcse-french/nouns-articles.json`, three on each of
four skills, reworked from `gcse-fr-nouns-articles-01` to `-04`: "l’" before a vowel, plurals in -x,
"du / de la" after jouer and faire, and "de" after negatives and quantities. Eight are typed and four are
multiple choice.

The DfE line gives each rule. The example words, their genders and their meanings are the writer's, so every
question needed the owner's approval: given for all 12 on 2026-12-29, a `human-approval` check on each. They
stay draft until the rest of the verification pipeline runs. A missing accent is accepted ("gateaux"); a wrong article or ending
is not.

## Set 2: adjectives

**12 draft questions (2026-12-29)** in `content/items/gcse-french/adjectives.json`, three on each of four
skills, reworked from `gcse-fr-adjectives-agreement-01` to `-04`: position, feminine of -f, plural of
-al, and comparatives. Eight are typed and four are multiple choice. Sourced, quote-checked and marked as
set 1. "Mieux" is only offered as a wrong option before a noun, because "c'est mieux" is good French.
The owner approved all 12 on 2026-12-29, with their wording changes made; they stay draft until the rest of the
pipeline runs.

## Set 3: pronouns and negatives

**12 draft questions (2026-12-29)** in `content/items/gcse-french/pronouns.json`, three on each of four
skills, reworked from `gcse-fr-pronouns-negation-01` to `-04`: object pronouns, negatives, "qui", and "y" and
"en". Eight are typed and four are multiple choice. Sourced, quote-checked and marked as set 1. "Y" and
"en" are Higher only, from the Higher tier heading they sit under in the DfE annex (page 17); the flag is
provisional. The owner approved all 12 on 2026-12-29; they stay draft until the rest of the pipeline runs.

## Set 4: present and future

**12 draft questions (2026-12-29)** in `content/items/gcse-french/present-future.json`, three on each of
four skills, reworked from `gcse-fr-present-future-01` to `-04`: the present tense, "aller" with an
infinitive, modal verbs, and "venir de". Eight are typed and four are multiple choice. Sourced, quote-checked
and marked as set 1. "Venir de" is Higher only, from its Higher tier heading in the DfE annex (page 17);
the flag is provisional. The owner approved all 12 on 2026-12-29; they stay draft until the rest of the
pipeline runs.

## Set 5: past tenses

**12 draft questions (2026-12-29)** in `content/items/gcse-french/past.json`, three on each of four skills,
reworked from `gcse-fr-perfect-imperfect-01` to `-04`: the perfect tense, the irregular participles "été",
"eu" and "fait", the imperfect tense, and "depuis" with the present. Eight are typed and four are multiple
choice. Sourced, quote-checked and marked as set 1. "Depuis" is Higher only, from its Higher tier heading in
the DfE annex (page 18); the flag is provisional. The owner approved all 12 on 2026-12-29; they stay draft
until the rest of the pipeline runs.

Verbs that take "être" in the perfect tense are in set 6.

## Set 6: conditional, commands and passive

**12 draft questions (2026-12-29)** in `content/items/gcse-french/conditional.json`, three on each of four
skills, reworked from `gcse-fr-conditional-imperative-01` to `-04`: "voudrais" and "voudrait", "let's", the
passive with "par", and "avant de". All but the first skill are Higher only, from their Higher tier headings
in the DfE annex (pages 17 to 19); the flags are provisional.

**3 draft questions on verbs that take "être" in the perfect tense**, in
`content/items/gcse-french/past-etre.json`. They are new, because no draft in pull request 1131 tested these verbs.
Their quote is the DfE line on the perfect tense ("he went"); it does not name "être", so that rule rests on
the owner's approval until a more exact line is quote-checked.

Ten of the 15 are typed and five are multiple choice. Sourced, quote-checked and marked as set 1. The owner
approved all 15 on 2026-12-29; they stay draft until the rest of the pipeline runs.

## Set 7: vowel sounds

**12 draft questions (2026-12-29)** in `content/items/gcse-french/vowel-sounds.json`, three on each of four
skills, reworked from `gcse-fr-vowels-nasals-01` to `-04`: the closed "o" (au, eau, ô), the open "è" (è, ê,
ai), the nasal sound in "dans" (en, an, em, am), and the silent final "e". Eight are typed and four are
multiple choice. Sourced, quote-checked and marked as set 1. The owner approved all 12 on 2026-12-29; they stay
draft until the rest of the pipeline runs.

The DfE annex (pages 19 and 20) lists each sound and its spellings. Which words have the sound is the
writer's, and there is no audio, so the questions compare words or ask for a spelling. Sounds the drafts did
not test, such as "u" and "ou", are not covered yet.

## Set 8: consonant sounds, word families and cognates

**12 draft questions (2026-12-29)** in `content/items/gcse-french/consonant-sounds.json`, three on each of
four skills, reworked from `gcse-fr-consonants-liaison-01` to `-04`: liaison with "s", "ç" and soft "c",
"qu", and silent final consonants.

**6 draft questions** in `content/items/gcse-french/word-families.json`, three on each of two skills,
reworked from `gcse-fr-vocab-tiers-02` and `-03`: adverbs in "-ment", and cognates. The DfE document says
these word-building patterns are normally for reading only, so the "-ment" questions ask what a word means, not for
the student to build one. Its cognate line does not mention look-alike words with a different meaning ("chat",
"pain"); those are the writer's.

Twelve of the 18 are typed and six are multiple choice. Sourced, quote-checked and marked as set 1; no audio,
as set 7. The owner approved all 18 on 2026-12-29; they stay draft until the rest of the pipeline runs.

## Still to do

All 34 kept drafts are now reworked. All eight sets are approved by the owner. Open:
re-running the quote checks where gov.uk can be reached, and the blind-answer and adversarial-review checks.
