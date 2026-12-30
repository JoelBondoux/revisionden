# Terms check: sources for GCSE Biology fact rows (2026-12-08)

Workstream S8. Which sources may back a biology fact row when the DfE subject content does not
state the fact. Only terms, licence and robots pages were read for this note, plus one book's
front-matter page (see OpenStax below). Rulings are the lead's, 2026-12-08.

## Summary

| Source                                                                                                  | Ruling                                                                               | Why                                                                                            |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| gov.uk documents                                                                                        | **Permitted**                                                                        | Open Government Licence v3.0                                                                   |
| NHS website (nhs.uk)                                                                                    | **Permitted**, with the rules below                                                  | Open Government Licence under its own terms; no AI clause found                                |
| OpenStax (openstax.org)                                                                                 | **Ruled out** by the lead                                                            | Non-commercial, share-alike licence; explicit ban on AI use without written permission         |
| NHGRI (genome.gov), MedlinePlus, NCI (cancer.gov)                                                       | **Permitted**, text only, with the conditions below                                  | Public domain text with credit; third-party material excluded; no AI clause found              |
| NHLBI (nhlbi.nih.gov), SEER training (training.seer.cancer.gov), USGS (usgs.gov), NIDDK (niddk.nih.gov) | **Permitted**, text only (terms read 2026-12-08; the lead accepted the SEER reading) | US federal text, public domain or copyright free, with credit; third-party pictures excluded   |
| HSE, NICE                                                                                               | Not opened, terms not read                                                           | Not asked for yet                                                                              |
| ECDC (ecdc.europa.eu)                                                                                   | **Permitted** by the lead, text only                                                 | CC BY 4.0: credit ECDC, link the licence, mark changes                                         |
| Serlo (de.serlo.org)                                                                                    | **Not a source on its own** (lead): not an official body; content not to be read     | CC BY-SA 4.0                                                                                   |
| NDLA (ndla.no), ZPE (zpe.gov.pl)                                                                        | No ruling yet                                                                        | NDLA: one page's text is CC BY-SA 4.0. ZPE: licence line not reached. See the European section |
| AQA, Oak                                                                                                | Never                                                                                | Decision 0014 and the lead's ruling                                                            |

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

## Four more US government sites: NHLBI, SEER training, USGS, NIDDK

The owner opened these four hosts on 2026-12-08 after a short trial that used Wikipedia's
reference lists only to find where official pages might be (Wikipedia itself is never cited,
quoted or stored). Each site's reuse page was read before any content page.

| Site                       | Publisher                                                                                           | What its terms say                                                                                                                                                                                                 | Credit asked                                                                                                                                   | Excluded                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `www.nhlbi.nih.gov`        | National Heart, Lung, and Blood Institute (US National Institutes of Health)                        | "Most of the information on the NHLBI website is in the public domain and can be used without restriction."                                                                                                        | "Source: National Heart, Lung, and Blood Institute; National Institutes of Health; U.S. Department of Health and Human Services."              | Pictures and animations marked as third-party copyright; logos      |
| `training.seer.cancer.gov` | National Cancer Institute (SEER training modules)                                                   | No terms page of its own. The institute's policy is applied: "Unless otherwise indicated, all text within National Cancer Institute (NCI) products is free of copyright and may be reused without our permission." | "Credit the National Cancer Institute as the source." Each SEER page also ends with its own citation line naming the institute, which is kept. | Anything marked third-party; graphics not credited to the institute |
| `www.usgs.gov`             | US Geological Survey                                                                                | "USGS-authored or produced data and information are considered to be in the U.S. Public Domain."                                                                                                                   | "Credit: U.S. Geological Survey"                                                                                                               | Non-USGS pictures and graphics, which are marked as copyrighted     |
| `www.niddk.nih.gov`        | National Institute of Diabetes and Digestive and Kidney Diseases (US National Institutes of Health) | "The majority of information on this site is copyright free and can be freely downloaded and reproduced."                                                                                                          | Unchanged content "should acknowledge" the institute as the source                                                                             | Co-sponsored documents; third-party graphics; logos                 |

Terms pages read (2026-12-08), with SHA-256 of each as fetched:

- NHLBI: <https://www.nhlbi.nih.gov/about/contact/trademark-branding-and-logo> (`564e0c0d…1f7b24`).
- National Cancer Institute, applied to SEER: <https://www.cancer.gov/policies/copyright-reuse>
  (`e8a33b79…2d1b35`).
- USGS: <https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits>
  (`db9e5b90…a5d358`).
- NIDDK: <https://www.niddk.nih.gov/copyright> (`977bc7ff…1c2126`).

Notes:

- **The SEER reading is S8's, accepted by the lead (2026-12-08):** the policy applied is the
  National Cancer Institute's, each page's own citation line is kept, and anything marked
  third-party is excluded.
- NHLBI asks that its "publications, videos, images, or other formatted multimedia products" are
  not changed. A short word-for-word quote used as a citation changes nothing.
- No clause about AI or text mining was found on any of the four pages or in the sites'
  `robots.txt` files. NIDDK's `robots.txt` asks crawlers to wait 10 seconds between requests.
- The solicitor's open question on US public-domain text used in the UK covers these four too.
- What the pages state, row by row, is in `docs/drafts/biology-us-federal-check.md` (12 of 19
  reviewed rows stated, 6 half stated).

## NASA's archived Space Math pages (2026-12-29)

`science.gsfc.nasa.gov` holds NASA Goddard's archive of its Space Math activities, a US federal site.
The owner opened the host on 2026-12-29 for one page: "Exploring Light Brightness and the
Inverse-Square Law", <https://science.gsfc.nasa.gov/attic/spacemath.gsfc.nasa.gov/IRAD/IRAD-3.pdf>.

**Lead's ruling, 2026-12-29:** permitted for biology fact rows, **text only**, credit "NASA".

- **NASA's terms page was not opened.** Its media guidelines are on `www.nasa.gov`, which this
  environment does not allow. A search summary of that page says NASA material is generally not
  under copyright in the United States, that NASA should be acknowledged as the source, that
  third-party material is marked, and that logos are excluded. Read the page itself before citing
  anything more from NASA.
- The site's `robots.txt` names no AI crawler. It asks for 5 seconds between requests.
- The solicitor's open question on US public-domain text used in the UK covers this source too.

## European sources: ECDC, Serlo, NDLA, ZPE

The owner asked whether European sources could fill the gap ("They don't have to be in English if
you can translate") and opened four hosts on 2026-12-08. Only licence, terms, copyright, about
and robots pages were read; **no subject content**. Verdicts in the table are S8's reading; the lead's rulings (2026-12-08) follow it.

| Site                       | Publisher                                                                                                                      | Licence found                                                                                      | Site-wide or per page                                                                                 | Conditions                                                                                                                                                                                                                                                                                | AI, text-mining or scraping clause                                                      | S8's verdict                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| ECDC, `www.ecdc.europa.eu` | European Centre for Disease Prevention and Control, an EU agency                                                               | **CC BY 4.0**                                                                                      | Site-wide for material ECDC owns, "unless otherwise stated"                                           | Acknowledge ECDC as creator, link to the licence, say if modified. Third-party content excluded. Logo not to be used.                                                                                                                                                                     | None found on the copyright page or in `robots.txt`                                     | **Usable.** Covers infectious disease only.                                                                                     |
| Serlo, `de.serlo.org`      | Gesellschaft für freie Bildung e. V., a German non-profit association (not a government body)                                  | **CC BY-SA 4.0**                                                                                   | Site-wide for contributed content; some maths exercises carry another licence, marked on the exercise | Attribution and share-alike                                                                                                                                                                                                                                                               | None found in the terms; `robots.txt` bars `/license` and history pages to all crawlers | **Usable with conditions on licence, but not an official body.** Whether it counts as an "official" source is the lead's call.  |
| NDLA, `ndla.no`            | Nasjonal digital læringsarena, a collaboration of Norwegian county councils ("et fylkeskommunalt samarbeid")                   | Says only "åpne lisenser" (open licences); **the licence itself is per resource** and was not read | Per resource                                                                                          | Unknown until a resource's licence box is read                                                                                                                                                                                                                                            | None found about others' use. NDLA describes its own use of AI (see below).             | **No verdict yet.** Needs a look at one resource's licence line.                                                                |
| ZPE, `zpe.gov.pl`          | Run for Poland's Minister of National Education by two of its units (Ośrodek Rozwoju Edukacji, Centrum Informatyczne Edukacji) | **None in the terms.**                                                                             | Per material, if at all                                                                               | The terms say a Material may be used "tylko i wyłącznie w zakresie dozwolonym przepisami ustawy o prawie autorskim i prawach pokrewnych" (only as far as copyright law allows), and registered users undertake to use an account "w celach niekomercyjnych" (for non-commercial purposes) | None found; `robots.txt` allows everything                                              | **Not usable on the terms alone.** A material might carry its own open licence; that needs a look at a material's licence line. |

Pages read (2026-12-08), with SHA-256 of each as fetched:

- ECDC copyright: <https://www.ecdc.europa.eu/en/copyright> (`b4a0b690…a18e77`). "Unless otherwise
  stated, information and documents made publicly available on ECDC web pages and for which ECDC
  owns the copyright are licenced in accordance with the CC BY 4.0 licence". The three conditions:
  "ECDC is always acknowledged as the creator of the licenced material; you provide a link to the
  CC BY 4.0 licence; and you indicate if you modified the licence material." And: "The
  above-mentioned permission DOES NOT apply to content supplied by third parties."
- Serlo terms: <https://de.serlo.org/nutzungsbedingungen> (`94e12191…bfc937`). Contributors agree
  to put their content under "http://creativecommons.org/licenses/by-sa/4.0/"; re-users: "Du
  kannst den Inhalt von Serlo-Angeboten frei weiternutzen" (you may freely reuse the content of
  Serlo's offerings), with the exception noted for some maths exercises.
- NDLA: <https://ndla.no/om/hva-gjr-vi> (`a121f2b9…690fbe`) and <https://ndla.no/om/about-us>.
  "Fordi vi har valgt åpne lisenser, kan både lærere, elever og andre bruke, endre og dele
  ressursene våre" (because we have chosen open licences, teachers, pupils and others can use,
  change and share our resources). The "cite or reuse" box on its pages is filled in by script
  and could not be read.
- ZPE terms: <https://zpe.gov.pl/regulamin> (`8d559874…7347f3`).

Two things worth knowing before the ruling:

- **NDLA says it uses AI in making its resources**, as support: for ideas, structure, language
  polishing, adapting existing resources, and "enkle kontrolloppgaver" (simple check questions),
  with subject specialists always responsible and AI never the factual source. That is their
  statement about quality control, not a restriction on us, but it bears on how much weight an
  NDLA sentence should carry as an "official" source.
- **None of the four is an English exam authority.** Like the US sources, they can show a fact is
  true; the DfE bullet still shows it is in the course. School courses differ between countries,
  so a foreign textbook may teach a fact in more or less depth than GCSE.

### The lead's rulings (2026-12-08)

- **ECDC: permitted**, text only. Credit ECDC, link the CC BY 4.0 licence, mark changes.
- **Serlo: not a source on its own.** It is not an official body under rule 7 of `CLAUDE.md`, so
  its content is not read.
- **NDLA and ZPE:** one resource page on each may be opened only to read its licence line and
  attribution box. Results below; no ruling yet on either as a source.
- **If a non-English source is ever used:** two independent translations must agree, a row whose
  translation is in doubt stays draft, and the translated line is marked as changed.

### One licence line each from NDLA and ZPE (read 2026-12-08)

Only the licence and attribution data were pulled out of the page; the lesson text was not read.

- **NDLA.** Page: <https://ndla.no/r/biologi-1/eukaryote-celler/c0eb89928a> (found through the
  site's own sitemap; SHA-256 as fetched `cd929fc6…ac6d3c`). The page's own description of itself
  gives the article's licence as `"license":"https://creativecommons.org/licenses/by-sa/4.0/"`,
  that is **CC BY-SA 4.0**, with publisher "NDLA" ("Nasjonal digital læringsarena"), two named
  authors, two named contributors and no separate copyright holder. **Pictures on the same page
  carry different licences**: one `CC-BY-NC-4.0` (rights held by a picture agency) and two
  `CC-BY-NC-SA-4.0`, each with its own credit. So on this page: text is attribution plus
  share-alike; pictures are non-commercial and would not be usable. The licence is set per
  article and per picture, so one page does not prove the rest of the site.
- **ZPE. Not reached.** The site has no sitemap and its pages, including search, are an empty
  shell filled in by script, so no e-material address could be found by ordinary reading. Trying
  the site's internal data addresses was stopped by this session's safety check and was not
  pursued. To finish this, someone needs to supply the address of one biology e-material; even
  then its licence line may only appear in a browser.

### Quoting a source that is not in English (S8's view; accepted by the lead as the rule)

1. **Citation shape.** Store the original-language quote word for word, with its language, as the
   citation. Store our English translation beside it, marked as ours. The quote checker runs on
   the original. The "source states the fact in its own words" check is made against the
   original, never against our translation.
2. **The weak point is who reads the original.** The owner approves the English row; nobody on
   the project reads Polish, Norwegian or German. The link from quote to row would rest on a
   machine translation, which is a weaker guarantee than an English quote the owner can read. If
   this route is used, the translation should be checked independently (two separate
   translations that must agree), and a row whose translation is in any doubt stays draft.
3. **Translation is adaptation.** Under Creative Commons licences a translation is an adapted
   work, so the translated quote must say it was changed ("translated by RevisionDen") and, under
   a share-alike licence, be offered under the same licence.

### What share-alike would oblige for a short quoted line (S8's view; a question for the solicitor)

- For the quoted line itself and our translation of it: credit the source and authors as the
  licence asks, link to the licence, say what was changed, and license the translated line under
  CC BY-SA 4.0. That is a small, separable piece.
- It should **not** turn a whole question or the question bank share-alike, provided the quote
  sits beside our own material as a citation and is not merged into it. A fact is not
  copyrightable; a row sentence written independently in our own words is ours.
- The risk to avoid: a row sentence that is really a translation or close paraphrase of the
  source. That could be an adapted work, and share-alike would then reach the row and anything
  built on it. So rows must be written first, from general knowledge, and only then matched to a
  quote, which is how the drafts are made now.
- A very short quote may also be lawful as quotation without relying on the licence at all. Which
  basis to rely on, and how the credit must appear to families, is for the owner's solicitor,
  with the NHS and US-law points.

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

Lead's first ruling was that they stay draft with no "owner-attested" route. The owner replaced
that on 2026-12-08 (decision 0015): such a row may be verified as "curriculum-cited,
human-approved" (DfE scope citation, the owner's approval and two model checks;
`docs/VERIFICATION.md` section 3). Until those are recorded a row stays draft and is excluded
from question generation. Rows 16 and 17 of the first batch (Petri dish taping; incubating at 25 °C) are in this
state.

### A web research tool as a finding aid (owner's test, 2026-12-09, as relayed by the lead)

The owner ran a web research tool (Google Deep Research) over the first 25 curriculum-route
biology rows, asking for official pages that state each fact word for word. Result: 0 complete
matches; 14 partial (genome.gov glossary entries, one NHS trust leaflet, the DfE line already
cited, and journal articles hosted on PubMed Central, which are publishers' papers and not a
public body's own statement); 11 not found, including all five microbiology practical rows, the
magnification formula and the cell-size and microscope comparisons. A partial match never counts
as stating, so no row changes route and no dropped row returns. The tool's output is a finding
aid only, never a source. The other batches are not being run. S8 did not see the tool's output.
