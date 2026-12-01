### Added

- F29: `rankTopicItems` in `packages/core/src/topic-ranking.ts`, a pure rule for the order of questions within a topic: tier filter first (a Foundation pupil never gets a Higher-only item), a level band from topic mastery, unseen items first, and an item answered right in the last 7 days only as a last resort. Not used by the API yet; it waits for the owner's approval and S4's item tiers (#539). Nothing changes for pupils.
