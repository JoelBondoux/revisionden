### What's new

- Foundation students no longer get Higher-only questions. If a child's tier is set to "Not sure", they get Foundation questions until a parent picks a tier.

### Fixed

- F30: a Foundation pupil (and a Not sure pupil, until a tier is chosen) could be served Higher-only items, because lessons and the 5-a-day never read the pupil's tier. Content sync now stores `items.higher_only` (migration 0036) from the item's `tier`, its learning point's `tier` or its topic's `higher_only` (S4, #539), and every route that picks items for a pupil adds the tier filter (`apps/api/src/learning/tier-filter.ts`): topic, unit and subject lessons, command words, starting test, 5-a-day (including a stored set), warm-ups, recall,, the similar, easier and confidence questions after a miss, and new Cards deck cards; Higher-only cards a pupil already holds are hidden, not deleted. The map and topic list count only items the pupil may get, so a Higher-only topic stays locked. Not sure counts as Foundation (`NOT_SURE_SEES_HIGHER` in core). Tests: core `tier.test.ts`, API `tier-filter.test.ts` (every path, Foundation and Not sure pupils who had answered Higher items before).
