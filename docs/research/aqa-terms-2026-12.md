# AQA terms for reusing its material, and for AI or text and data mining (December 2026)

> Research document (S8, read 2026-12-08). Question from the lead before GCSE sciences start: do
> AQA's website terms say anything about AI, text and data mining or reuse? This page records what
> AQA publishes so a decision can be made. It is not legal advice. **No ruling yet**: the open
> entry "AQA's AI clause and our content pipeline" in
> `project_memory/operations/contradictions.md` stays open.

## Summary

- **AQA has an explicit AI clause, unchanged since it was first read on 2026-11-25.** It has two
  parts: no use of AQA material "in connection with the training" of AI tools, and no use of AQA
  material "in or on" a third-party work any part of which is AI-generated.
- **The same clause is in two places**: the copyright web page and the PDF "Policy on the use of
  AQA material" (version 4.0, February 2024).
- **New this time: the website terms (last updated 16 September 2026) limit downloading itself.**
  Clause 3.1 allows downloading "for your own personal non-commercial use or that of your school
  or college". Clause 3.2 forbids copying, downloading or storing AQA material "for any other
  purpose whatsoever" without written permission. The copyright policy is part of these terms.
- **No reuse permission for us.** Materials "may only be reproduced with written permission" and
  "must not be reproduced on third party websites – in any format". Linking to AQA documents is
  allowed.
- **No text and data mining wording, and nothing in `robots.txt` about AI crawlers.** The pages
  have no `tdm-reservation` tag; `robots.txt` allows all agents and blocks only search-filter
  addresses and site scripts.
- **AQA has a permission route**: email `copyright@aqa.org.uk`; at least four working weeks; a
  £100 standard charge for brief specification extracts. The policy says AQA "does not encourage
  the use of extracts from specifications".

## What was read (all on 2026-12-08)

| Page                                             | URL                                                                                                 | Dated                           | SHA-256 as fetched (web pages change on every fetch)               |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------ |
| Copyright and intellectual property policy       | https://www.aqa.org.uk/about-us/who-we-are/our-standards/copyright-and-intellectual-property-policy | no date shown                   | `c3468b204598dc6f467493322761b920a26d66fd4ba057e82305e66cea912ec0` |
| Terms and conditions                             | https://www.aqa.org.uk/terms-and-conditions                                                         | Last updated: 16 September 2026 | `c6f9a1cf6796d5e515083589bc656aee75c9c719cd4176b3b05de30de2ffd1d0` |
| Policy on the use of AQA material (PDF, 5 pages) | https://filestore.aqa.org.uk/admin/library/AQA-MAT-USE-POLICY.PDF                                   | Version 4.0, February 2024      | `996552d52a45f29c81e79620b952a2ddbc45d3949e09c18934f32e0a21075975` |
| robots.txt                                       | https://www.aqa.org.uk/robots.txt                                                                   | none                            | `159752ee9c67a262a07d6fea48aed8bbb0f5bc3ed31889022fc8c5929b31ef21` |

Not read: any AQA specification, question paper or mark scheme (none was downloaded), the
"copyright policy for centres" (we are not a centre) and the authors' application form.

## The wording

Copyright page, section "Artificial Intelligence (AI)" (the PDF policy, section "AI", has the
same two sentences):

> "AQA does not permit the use of any AQA material in any manner or for any purposes in connection
> with the training of Artificial Intelligence powered tools or technologies. AQA will not allow
> the use of any AQA material in or on any edition of a third-party work where any part of that
> work is generated or produced using Artificial Intelligence or similar tools or technologies."

Copyright page, opening lines:

> "All AQA materials are protected by copyright, and may only be reproduced with written
> permission."

> "AQA materials must not be reproduced on third party websites – in any format."

> "You may link to documents on the AQA public website from your own website."

Terms and conditions, clause 3.1 (part):

> "you agree that you may only download the content for your own personal non-commercial use or
> that of your school or college or other educational institution"

Terms and conditions, clause 3.2 (part):

> "You are not permitted to adapt, alter, copy, print, broadcast, download, store (in any medium),
> transmit, loan, [...] the content on the Website(s) or any AQA Materials or Products for any
> other purpose whatsoever without the prior written permission of AQA"

Terms and conditions, clause 3.3 (part):

> "Requests to reproduce AQA Material [...] must be made in the first instance by email to
> copyright@aqa.org.uk."

## What this means for GCSE sciences

- **Quoting or storing AQA specification text is out.** This was already the working rule for S8.
- **Citing a section number does not reproduce AQA text**, and linking is expressly allowed. But
  to know which number belongs to which topic, someone has to read the specification. If a build
  session downloads and reads it, that is a download for a purpose other than "personal
  non-commercial use" (clause 3.2), and the result is an AI-assisted work that draws on AQA
  material (the AI clause). Whether numbers alone count as "use of AQA material" is a legal
  question this page cannot answer.
- **The calculation work does not need AQA at all.** Physics and chemistry calculations can be
  built and quoted from the DfE subject content (Open Government Licence), as decision 0010
  item 6 already allows.

## Options for the topic trees (for the lead and the owner)

1. **DfE-first trees (recommended to start).** Build the trees from the DfE subject content: our
   own titles, DfE quotes, tier flags from the DfE's own Higher-only marking, and
   Combined/separate flags from comparing the two DfE documents. No AQA document is opened. AQA
   section numbers are added later, by option 2 or 3.
2. **Ask AQA.** The owner emails `copyright@aqa.org.uk` asking whether an AI-assisted revision
   app may cite specification section numbers (no text). Four working weeks or more.
3. **The owner reads the specification** and gives the section numbers to the build by hand, so
   no AI session opens an AQA document. This still leaves the "third-party work" sentence to
   judge.
4. **A build session reads the specification for section numbers only.** Not recommended without
   a legal answer or AQA's permission.
