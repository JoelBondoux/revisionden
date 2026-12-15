### What's new

- A new "What's new for you" page on Me shows new questions in your subjects, with a "Try it" button, and the latest app updates. A small dot on Me tells you when there is something you haven't seen.

### Added

- "What's new for you" (W10, owner approved 2026-12-15): `/settings/whats-new`, reached from a "What's new" tile on Me. New challenges lists study-subject topics with questions verified since the student last opened the page (or since they joined), with "Try it" links and a friendly empty state; App updates shows the newest five What's new lines, with About linked for the rest. A dot on the Me nav button (its name ends "something new for you") shows when either has something unseen; opening the page clears it.
- `GET /v1/student/whats-new` and `POST /v1/student/whats-new/seen`, with `WhatsNewResponseSchema` in core.
- Migration 0041: `items.servable_since` (set by content sync when an item becomes verified, kept while it stays verified, cleared when it stops; verified rows backfilled to 2000-01-01 so existing content never counts as new) and `students.whats_new_seen_at` (the only per-student data kept).
