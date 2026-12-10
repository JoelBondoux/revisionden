# Terms for PubChem as a source of chemical formulas (December 2026)

> Research document (S8, read 2026-12-10, after the owner allowed the two hosts). Question from
> the lead: may RevisionDen cite or quote PubChem for a compound's formula? It is not legal
> advice. Owner's decision (2026-12-10, relayed by the lead): "leave PubChem parked for now".
> Parked, not rejected. No compound page was opened and no further requests are to be made.

## Summary

PubChem is **not used**. The 29 GCSE Chemistry fact rows are verified on the curriculum route
with the owner's approval, so PubChem would only be an optional second citation. Nothing read
forbids citing it, commercially or otherwise. The one caution is that some PubChem content comes
from third parties who may hold their own rights.

## What was read

Only terms pages. No compound page and no data was opened.

| Page                           | URL                                                       | Page's own date            | How it was read                                                                                                        |
| ------------------------------ | --------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| NCBI, Policies and Disclaimers | https://www.ncbi.nlm.nih.gov/home/about/policies/         | none shown                 | plain fetch; hash not recorded                                                                                         |
| PubChem, Citation Guidelines   | https://pubchem.ncbi.nlm.nih.gov/docs/citation-guidelines | Last updated: July 7, 2026 | headless Chromium, default user agent; text SHA-256 `a4450c5e364771733944b63511f360851af2e38596ccae3fe049b635f6691d51` |
| PubChem, Programmatic Access   | https://pubchem.ncbi.nlm.nih.gov/docs/programmatic-access | Last updated: May 19, 2025 | headless Chromium, default user agent; text SHA-256 `ff6546bb69af9375adaab654d37b20a61a4659191d6237d949a0ef5a300da1db` |

The two PubChem pages draw their text with JavaScript, so a plain fetch returns only a title. The
lead allowed one load of each in the container's headless browser, undisguised. The hashes are
of the text as rendered and will change whenever the pages do.

## What the pages say

**NCBI policies (covers PubChem by name)**

- "Information that is created by or for the US government on this site is within the public
  domain." It may be copied freely; "it is requested that in any subsequent use of this work, NLM
  be given appropriate acknowledgment."
- On molecular data: "NCBI itself places no restrictions on the use or distribution of the data
  contained therein."
- The site also holds material "contributed or licensed by individuals, companies, or
  organizations that may be protected by U.S. and foreign copyright laws". Submitters "may claim
  patent, copyright, or other intellectual property rights in all or a portion of the data", and
  NCBI cannot judge those claims or give permission for them.
- Automated access: "Make no more than 3 requests every 1 second"; name the tool and a contact
  email; more than 100 requests in a row belong off-peak; a service built on NCBI data must show
  NCBI's disclaimer and copyright notice.
- No warranty of accuracy, no endorsement of commercial products, not medical advice.
- Nothing about the United Kingdom or about commercial use in particular.

**PubChem citation guidelines**

- General reference "for most PubChem data and services": Kim S, Chen J, Cheng T, et al. PubChem
  2025 update. Nucleic Acids Res. 2025;53(D1):D1516-D1525. doi:10.1093/nar/gkae1059.
- One record is cited by its numbered address, for example
  `https://pubchem.ncbi.nlm.nih.gov/compound/2244`, not by a name. A section is cited by its
  name in the address, never by a section number.
- "Some records in PubChem are directly assembled from the contributing organization with
  attribution provided on the record. Other records, like Compound records, contain derived data
  in addition to collected annotations with attribution."
- Structure images may be reused "without any special permission from PubChem". The page says
  nothing about a licence for text or formulas.

**PubChem programmatic access**

- "We ask that any user, application, or organization not make more than 5 requests per second";
  requests are throttled automatically and no key lifts the limit.
- PUG-REST "supplies specific bits of information on one or more PubChem records". PUG-View
  "provides full reports, including third-party textual annotation".

## If PubChem is ever used

Recommendation sent to the lead on 2026-12-10. The owner parked PubChem the same day, so none
of this has been acted on:

- Take only the molecular formula, from PUG-REST, for a numbered compound record. That is
  PubChem's own computed value, with no third-party text.
- Cite the numbered record address, give the "PubChem 2025 update" reference and acknowledge the
  National Library of Medicine on the credits page.
- Three things need settling first: a verification rule that lets a value from a data service
  count as a stating source (S4 and the owner); how formulas are compared, because PubChem writes
  ethanol as C2H6O and we write C2H5OH, so a match must mean the same atoms; and a check that
  each name leads to the intended record (the owner's link for hydrogen chloride is the
  hydrochloric acid page).
- A quote from a compound page is the weaker route: the pages need a browser to read, mix in
  third-party text and change over time.
