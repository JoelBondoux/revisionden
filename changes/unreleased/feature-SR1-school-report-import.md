### What's new

- Parents can add a child's school report: choose a photo or PDF, cover the names, check the grades and save. You can type it in too.

### Added

- School report page (`/parent/school-report/:studentId`) and its API. Names are covered on the parent's device before a photo is read by Claude, and the photo is never stored (SR1).
- Effort scores from the latest report on the parent stats dashboard.
- PDF reports: a page is turned into a picture on the parent's device with pdf.js (Apache-2.0), downloaded only when a PDF is chosen.
- AI gateway job `school_report_reading`, the first that can send a picture.

### Changed

- Policies updated for school reports: privacy notice 1.14, AI and marking 1.2, data retention 1.13, services we use 1.2, Children's Code 1.3, young people's notice 1.11 (drafts, not yet reviewed by a solicitor).
- Set-up says where to add a report instead of "coming in a later update".
