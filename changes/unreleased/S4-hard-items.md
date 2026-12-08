### Added

- Content (S4, lead ruling 2026-12-01): 65 new GCSE Maths Higher items so that every topic with Higher-only content has at least 2 hard (difficulty 4 or 5) questions; a new test keeps it that way. 56 are at difficulty 4 and 9 came out at 3. Six more (surd and inequality answers in a19, a22, a24 and n8) are held in their own draft PR until the app marks an equivalent form as right, so those four topics are below the floor for now. Each was rated blind against the difficulty guide; the results and differences are logged in `docs/DIFFICULTY_REPITCH.md`. The items go through the usual checks and stay drafts until approved.

### Fixed

- S4 blind answer: an exact answer such as a surd ("2 + sqrt(3) cm") is now accepted with the item's own unit in any spelling; another unit still fails (n8-0203).

### What's new

- Higher students get more challenging problem-solving questions on topics such as surds, vectors, iteration, histograms and conditional probability. Blind-answer triage: of 42 blind fails, none has a wrong answer; 39 are the blind model getting a hard item wrong, 2 are answers the check could not read, and 1 (n7-0202) was reworded. Every hard item with a calculation now carries a maths-engine record (63, all pass).
