# OCR terms for reusing specification text, and for AI or text and data mining (November 2026)

> Research document (S5, read 2026-12-01). Question from the lead: may RevisionDen quote the OCR
> H446 specification in its topic tree and items, and do OCR's terms say anything about AI,
> AI training or text and data mining? Pearson Edexcel's terms forbid reuse and reserve text and
> data mining and AI training; decision 0013 moved Pearson subjects to location-only citations
> (carried out by S4 in #475). This page records what OCR publishes, word for word, so a decision
> could be made. It is not legal advice.
>
> **Ruling (lead, 2026-12-01):** OCR documents are cited by location only, with no quoted text.
> The reason is OCR's lack of any permission to republish, not an AI or text and data mining
> clause (OCR has none). Quoted support comes from the DfE subject content for computer science
> (Open Government Licence) where it covers the point; otherwise the facts go through engine
> proofs and individual review. Carried out in `feature/S5-ocr-location-cites`.

## Summary

- **No AI or text and data mining clause.** None of the pages read mentions artificial
  intelligence, machine learning, AI training, text and data mining, scraping or crawling. OCR's
  `robots.txt` blocks no AI crawlers. The only AI wording in the specification is about learners'
  use of AI in the non-exam assessment (section 4e). This differs from Pearson.
- **No general permission to republish specification text either.** The specification says "All
  rights reserved". The permissions OCR gives are for its registered centres, for their own
  internal use. Specifications may go on a centre's intranet, but not on a public website. The
  website terms forbid copying or redistributing page content without OCR's prior written
  consent, and say that distributed material must not be "commercially exploited in any way".
  Publishers are asked to email OCR's Publisher Relationship Manager.
- **What this means for us.** RevisionDen is not an OCR centre, and the app is public. Nothing OCR
  publishes grants us a right to quote the specification. Nothing forbids AI use as such. Whether
  our short quotes fall under a UK copyright exception (such as quotation) is a legal question
  for the owner. The safe options are listed under "Options".

## Sources read

| Page                                                       | URL                                                                                                 | Read       |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------- |
| Copyright policy (the site footer's "Copyright statement") | https://www.ocr.org.uk/about/our-policies/copyright/index.aspx                                      | 2026-12-01 |
| Terms and conditions (website)                             | https://www.ocr.org.uk/about/our-policies/website-policies/terms-and-conditions/index.aspx          | 2026-12-01 |
| H446 specification, version 3.0 (April 2026)               | https://www.ocr.org.uk/Images/170844-specification-accredited-a-level-gce-computer-science-h446.pdf | 2026-11-27 |
| robots.txt                                                 | https://www.ocr.org.uk/robots.txt                                                                   | 2026-12-01 |

The specification is the copy the quote checker fetched on 2026-11-27 (SHA-256
`8551bc2636fa4d8718d97901b462b0642b4bb6148e06407f662c507750764a44`). It is not committed.
`https://www.ocr.org.uk/copyright/` and `https://www.ocr.org.uk/terms-and-conditions/` return
404; the working pages are the ones above.

## What OCR says, word for word

### The H446 specification (back cover, PDF page 56)

> © Cambridge OCR 2026. All rights reserved. We retain the copyright on all our publications.
> However, our registered centres are permitted to copy and distribute our material for their own
> internal use, in line with any specific restrictions detailed in the publication. Find out more
> about our copyright policies.

The only AI wording in the specification is section 4e, "AI use in the NEA", about learners'
coursework. For example: "Teachers delivering NEA components must follow the JCQ guidelines: AI
Use in Assessments: Your role in protecting the integrity of qualifications."

### Copyright policy

> All the materials we publish are protected by copyright legislation. However, we allow Cambridge
> OCR centres to access our materials for some purposes and in certain contexts.

> This policy covers all material published by Cambridge OCR, whether in print, on CD-ROM or
> digitally on the Cambridge OCR website, our secure website, Interchange and all other secure
> sites.

Under "Intranets and virtual learning environments (VLEs)":

> You may publish Cambridge OCR materials including past papers, mark schemes, specifications and
> handbooks onto your centre’s intranet or virtual learning environment (VLEs) as long as you
> observe the following conditions:

> Materials are used for teaching and learning purposes only.

> Materials are restricted to access within the centre only and cannot be accessed publicly – you
> must not publish any Cambridge OCR materials on your public website.

> Materials are not offered for sale in any format.

> The integrity of the original materials must be retained; no alterations or abridgements can be
> made.

Under "Publishers":

> If you would like to reproduce our material, please email our Publisher Relationship Manager at

(The address follows on the page; it is not copied here.)

Under "Past question papers and mark schemes" (centres only):

> If you are from an approved Cambridge OCR centre, you don’t need to apply for permission to
> reproduce past question papers or mark schemes, as long as you observe the following conditions:

> You don’t charge students or anyone else for any of these materials.

### Website terms and conditions, section 4 "Copyright and intellectual property"

> 4.1 The copyright and other intellectual property in material contained in the Site, including
> without limitation in text, images, scripts and sounds, is owned by Cambridge OCR except where
> otherwise stated. © Cambridge OCR.

> 4.2 You may print extracts from the Site or any of its pages for your personal internal business
> use only.

> 4.3 You may distribute copies of the material on this Site provided that all copyright and other
> proprietary notices remain intact, and that such material shall not be commercially exploited
> in any way. Please consult our full Copyright Policy for more details.

> 4.4 You may make a temporary copy of these pages for the purposes of viewing the pages with
> browser software, but must not otherwise copy, reproduce or re-distribute the contents of these
> pages in whole or in part without the prior written consent of Cambridge OCR.

> 4.6 All other rights are reserved.

### robots.txt

`User-agent: *` with path-specific `Disallow` lines only (internal sections and a few PDFs). No
rule names an AI crawler (for example GPTBot or CCBot), and the specification PDF is not
disallowed.

## What is not there

- No clause on artificial intelligence, machine learning, AI training, text and data mining,
  scraping or databases, on any page read.
- No permission for anyone other than an OCR centre to reproduce a specification, in whole or in
  part.
- No statement that short quotations are allowed.

## How we used OCR text before the ruling

- The H446 topic tree (merged, #419) had 111 leaves, each with a verbatim quote of at most 50
  words from the specification. Strand 1 items (merged, #437) and the strand 2 items in review
  repeated their leaf's quote as their citation. After the ruling, every leaf and item cites by
  location only.
- The specification PDF itself is never committed; the quote checker caches it outside the
  repository.
- The question pipeline sends a quote and the question to the model checks (OpenAI), as for every
  subject.

## Options for the owner

1. **Location-only citations** (the same citation form decision 0013 uses for Pearson, though
   for a different reason: OCR has no AI clause, only no permission to republish). Keep the citation's URL, document reference,
   location and SHA-256, and drop the `quote` from public content. The quote check would then
   need its quotes from somewhere else, or would check locations only.
2. **Ask OCR.** Email the Publisher Relationship Manager (the copyright policy's route for
   publishers) for permission to show short specification quotes in a free family revision app.
3. **Rely on a copyright exception.** The owner, ideally with legal advice, decides whether short
   attributed quotes are allowed under UK law. This page does not answer that.

Option 1 was chosen (ruling above). Options 2 and 3 remain open if short quotes are wanted later.
