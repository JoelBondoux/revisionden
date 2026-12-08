# Terms check: sources for GCSE Biology fact rows (2026-12-08)

Workstream S8. Which sources may back a biology fact row when the DfE subject content does not
state the fact. Only terms, licence and robots pages were read for this note, plus one book's
front-matter page (see OpenStax below). Rulings are the lead's, 2026-12-08.

## Summary

| Source                                            | Ruling                                              | Why                                                                                    |
| ------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------- |
| gov.uk documents                                  | **Permitted**                                       | Open Government Licence v3.0                                                           |
| NHS website (nhs.uk)                              | **Permitted**, with the rules below                 | Open Government Licence under its own terms; no AI clause found                        |
| OpenStax (openstax.org)                           | **Ruled out** by the lead                           | Non-commercial, share-alike licence; explicit ban on AI use without written permission |
| NHGRI (genome.gov), MedlinePlus, NCI (cancer.gov) | **Permitted**, text only, with the conditions below | Public domain text with credit; third-party material excluded; no AI clause found      |
| HSE, NICE                                         | Not opened, terms not read                          | Not asked for yet                                                                      |
| AQA, Oak                                          | Never                                               | Decision 0014 and the lead's ruling                                                    |

## NHS website

- Terms page: <https://www.nhs.uk/our-policies/terms-and-conditions/>, read 2026-12-08 ("Page
  last reviewed: 12 January 2021"). SHA-256 of the page as fetched:
  `55588de9807248d308f1b23d9596090c7c73c16af77982d5b6b795e8eaf2dc07`.
- Clause 3.3: "Copyright and database rights in NHS Website Content are released free-of-charge
  under the current version of the Open Government Licence ("OGL"), except where specified".
- Clause 3.4: "you can use NHS Website Content, except where specified, including copying it,
  adapting it, and using it for any purpose, including commercially, provided you follow these
  terms and conditions and the terms of the OGL."
- **Excluded** (clause 3.5): logos, visuals, images and design styles; personal data; third-party
  information (the page links a list, and warns the list may be incomplete; "Many images on the
  NHS website" are stock images); medical devices (software tools).
- **No clause about AI, machine learning or automated reading was found** on the terms page.
  `robots.txt` has no rule naming an AI crawler; its general rules bar some service-search and
  form pages, and a path spelled `/Conditions/` with a capital C.
- **Attribution has two cases** (clause 3.6), and they pull in opposite directions:
  - (a) Content copied **unchanged**, and either dated or refreshed at least every 7 days: attribute
    "Information from the NHS website", with "as at DDMMYY" when it is dated rather than
    refreshed, for every separate use, linked back to the NHS page where a link is possible, and
    kept clearly apart from our own content. The site must also show, somewhere prominent:
    "Information from the NHS website is licensed under the Open Government Licence v3.0".
  - (b) Content that is **adapted, updated or not refreshed**: use the standard line "Contains
    public sector information licensed under the Open Government Licence v3.0." and "You must
    not attribute the content to the NHS website or cite the NHS specifically as the source of
    the adapted, updated or non-refreshed content." (The opening list of clause 3.6(b) is
    missing its first items on the page as served; the quoted sentence is intact.)
  - The terms count as adaptation: "Any change to wording that serves to change its meaning or
    impact", "Taking wording out of a context that is important to its meaning", and translation.

What this means for fact rows (S8's reading, for the lead to confirm):

1. A citation holds a **short, word-for-word, dated quote** with a link to the page. That is case
   (a): "Information from the NHS website, as at" the date read.
2. The row's own sentence is **ours**. It must not be shown to a family as something the NHS
   says. On screen, the row is our statement; the NHS quote, where shown at all, is shown as a
   quote, apart from it, with the case (a) attribution.
3. A quoted NHS line must state the fact in its own words, with no chain of inference (lead's
   ruling), and must not be lifted out of a context that changes its meaning.
4. The credits page needs the clause 3.6(a) site-wide statement (workstreams L and W).
5. **Lead's ruling, 2026-12-08:** this reading is accepted for draft and checking work only.
   Because clause 3.6 touches how a citation is shown to families, **no NHS-cited row ships to
   families until the owner's solicitor has looked at clause 3.6**
   (`project_memory/operations/contradictions.md`).
6. NHS pages are written as health advice for the public, not as teaching text. A quote is
   evidence that a fact is true; it is never medical advice in RevisionDen.

## OpenStax

The owner opened `openstax.org` so its terms could be read first. Read 2026-12-08:

- `https://openstax.org/robots.txt` has a rule for one AI crawler: "User-agent: GPTBot" /
  "Disallow: /books/".
- Terms of use (`https://openstax.org/tos`): "Each individual work in the Service is offered for
  license to you by the author of that work on the terms and conditions set forth in the Creative
  Commons license associated with that individual work."
- Licence page (`https://openstax.org/license`): "Our licensing has recently changed."
- The front-matter (preface) page of "Biology 2e" was fetched to read its licence statement. Only
  the licence and attribution lines were read, no subject content. It says the book "is licensed
  under a Creative Commons Attribution-NonCommercial-ShareAlike 4.0 (CC BY-NC-SA) license", that
  "Commercial use requires permission", and:

  > "This book may not be used in the training of large language models or otherwise be ingested
  > into large language models or generative AI offerings without OpenStax's prior written
  > permission."

Reading: not the expected CC BY 4.0. It is non-commercial and share-alike, and it reserves rights
against AI use in terms. Under the lead's rule ("nothing from sites that reserve rights against AI
use") OpenStax is **not usable**, and no book content has been or will be read. The lead ruled OpenStax out on 2026-12-08 and the
host was removed from the environment. Honest note: the
preface page sits under `/books/`, which the robots file bars to one named AI crawler; it was
fetched once, before the robots file had been read, and nothing but its licence lines was used.

## US government sites: NHGRI, MedlinePlus, NCI

The owner opened these three hosts on 2026-12-08. Only their copyright or reuse pages and robots
files were read for this section.

| Site                                          | Page read                                                                              | What it says                                                                                                                                                                                                                                                                            | Exceptions                                                                                                                                                                                                                        | AI or text-mining clause                          | Credit asked for                                                                                                        |
| --------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| National Human Genome Research Institute      | <https://www.genome.gov/about-nhgri/Policies-Guidance/Copyright>                       | "Text, graphics, videos, illustrations and other information on National Human Genome Research Institute (NHGRI) websites are in the public domain, unless otherwise indicated. You may freely use and distribute this information"                                                     | Previously copyrighted text published with permission "will carry a credit line indicating that it did not originate at NHGRI"                                                                                                    | None found on the page or in `robots.txt`         | "Courtesy: National Human Genome Research Institute" with a link back to genome.gov                                     |
| MedlinePlus (US National Library of Medicine) | <https://medlineplus.gov/about/using/usingcontent/> ("Last updated November 23, 2026") | "Works produced by the federal government are not copyrighted under U.S. law. You may reproduce, redistribute, and link freely to non-copyrighted content". Public domain areas include "Summaries on health topic pages", "Medical test information" and "Summaries on Genetics pages" | **Copyrighted, not usable:** "Any content from the A.D.A.M. Medical Encyclopedia", drug monographs, herbs and supplements monographs, and most images. "Copyrighted materials are labeled, generally near the bottom of the page" | None found on the page or in `robots.txt`         | "Courtesy of MedlinePlus from the National Library of Medicine" or "Source: MedlinePlus, National Library of Medicine." |
| National Cancer Institute                     | <https://www.cancer.gov/policies/copyright-reuse> ("Reviewed: March 12, 2025")         | "Unless otherwise indicated, all text within National Cancer Institute (NCI) products is free of copyright and may be reused without our permission. Credit the National Cancer Institute as the source."                                                                               | Graphics are "a mix of copyrighted and copyright-free materials"; the NCI logo and PDQ trademark only on unchanged products; adapted patient publications must say they are adapted                                               | None found on the page; `robots.txt` has no rules | Credit NCI, and for digital use link to the original by its title                                                       |

Page hashes as fetched (SHA-256): genome.gov `62b0b55c…c7f6dc`, MedlinePlus `46df3760…afdd5b`,
cancer.gov `e8a33b79…2d1b35`.

**Lead's ruling, 2026-12-08:** all three are permitted as official citation sources for biology
fact rows, **text only** (no images or graphics). genome.gov: credit "Courtesy: National Human
Genome Research Institute" with a link; skip anything carrying a third-party credit line.
cancer.gov: credit the National Cancer Institute and link by title. medlineplus.gov: only pages
with no copyright label, never the A.D.A.M. encyclopedia, drug or supplement monographs or images;
record the "no copyright label" check with each quote; credit "Source: MedlinePlus, National
Library of Medicine." Same standard as DfE and NHS quotes: the source states the fact in its own
words. The US-law point below goes to the owner's solicitor with the NHS clause.

Points raised for the ruling:

- All three are US federal sites whose own text is public domain, with a requested credit. None
  reserves rights against AI use on the pages read.
- **MedlinePlus is mixed.** Its Medical Encyclopedia is licensed from a company (A.D.A.M.) and
  must not be used; only pages without a copyright label near the bottom are public domain. Each
  quote would need that check recorded.
- "Public domain under U.S. law" is a statement about US copyright. Whether anything further is
  needed for use in the UK is a question for the owner's solicitor, not one this note can answer.
- These are American sources for an English exam course. They can show a fact is true; they do
  not show it is in the GCSE course. The DfE bullet on the row's topic still does that job.
- NCI asks adapted material to be marked as adapted. A short verbatim quote in a citation is not
  an adaptation; our own row sentence is ours.

## First test: do NHS pages state the reworded rows?

Read 2026-12-08, after the lead's ruling: `nhs.uk/conditions/cancer/` (page last reviewed 27 May
2025), `nhs.uk/conditions/benign-brain-tumour/` (27 February 2025) and the stem cell transplant
pages `nhs.uk/conditions/stem-cell-transplant/risks/` and `/what-happens/`.

| Row | Draft fact                                                           | What the NHS page says, in its own words                                                                                                                                 | Covered?                                                                                                   |
| --- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| 27  | Benign tumours stay in one place; malignant ones spread (metastasis) | "Sometimes cancer spreads from one place to another. This is called secondary cancer, or metastasis." Benign tumours "are less likely to spread than cancerous tumours." | Half. Spread and the word metastasis: yes. "Stays in one place": no, the NHS says "less likely to spread". |
| 33  | Rejection and infection risks depend on the source of the cells      | "If you had a transplant that used stem cells from a donor, there is a risk the transplanted cells may attack the other cells in your body."                             | Not as worded. That is the donated cells attacking the patient, not the patient rejecting them.            |
| 24  | Animal cells differentiate early; some adult stem cells remain       | Nothing found                                                                                                                                                            | No                                                                                                         |
| 30  | Adult stem cells are multipotent, not pluripotent                    | Nothing found                                                                                                                                                            | No                                                                                                         |
| 32  | Stem cells could treat diabetes or paralysis                         | Nothing found (the pages are about transplants for blood and bone marrow conditions)                                                                                     | No                                                                                                         |

So of the five rows the NHS website might have covered, it states **half of one**. Two lessons:
NHS pages are patient advice and seldom state textbook biology; and checking a row against a
source can show the row itself is too absolute (row 27 would need splitting and softening, then
the owner's eye again). With OpenStax ruled out, most cell-biology rows have no permitted source
yet.

## Rows with no permitted source

Lead's ruling: they stay draft, are listed so a source can be added later, and are excluded from
question generation. There is no "owner-attested" route: verified content needs an official
citation. Rows 16 and 17 of the first batch (Petri dish taping; incubating at 25 °C) are in this
state.
