### What's new

- Each subject now has a Past papers page with links to the exam boards' own past papers and mark schemes. Your board comes first, and the other boards are there too if you're not sure which one you're on.

### Added

- Past papers (Q7): `packages/core/src/past-papers.ts` (`PAST_PAPER_PAGES`, one checked public finder per board, fetched 200 on 2026-11-27; `pastPaperLinks`, own board first), `features/past-papers/PastPapersPage` at `/learn/subject/:subjectId/past-papers`, and a Past papers button on the subject's Learn page. Links only, new tab, no PDFs or teacher-only deep links.
