/**
 * RevisionDen database schema (Drizzle, Postgres).
 *
 * Privacy rule: no table stores a student's real name, date of birth, email, photo or school
 * name. Students have only a nickname, an avatar code and a year group. The schema guard test
 * (`schema-guard.test.ts`) fails if a column like that appears.
 *
 * The parent's identity lives in the `auth_*` tables owned by Better Auth. Only the sign-in
 * email is kept: the API blanks the provider's display name and never stores the picture.
 */
import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

// ---------------------------------------------------------------------------------------------
// Better Auth tables (parent sign-in). Column names follow Better Auth's core schema.
// ---------------------------------------------------------------------------------------------

export const authUsers = pgTable('auth_users', {
  id: text('id').primaryKey(),
  // Required by Better Auth; always stored as an empty string (see apps/api auth config).
  name: text('name').notNull().default(''),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  // Required by Better Auth's schema; always null (we never store the provider's picture).
  image: text('image'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const authSessions = pgTable(
  'auth_sessions',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
  },
  (t) => [index('auth_sessions_user_id_idx').on(t.userId)],
);

export const authAccounts = pgTable(
  'auth_accounts',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    // Better Auth's schema has a password column; it stays null (no passwords anywhere).
    password: text('password'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('auth_accounts_user_id_idx').on(t.userId)],
);

export const authVerifications = pgTable('auth_verifications', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// ---------------------------------------------------------------------------------------------
// Families, parents and students
// ---------------------------------------------------------------------------------------------

export const families = pgTable('families', {
  id: uuid('id').primaryKey().defaultRandom(),
  createdAt: createdAt(),
  // Last time a parent or student used the account (updated at most hourly). A family unused
  // for 12 months is deleted by the scheduled clean-up (docs/legal/data-retention.md).
  lastActiveAt: timestamp('last_active_at', { withTimezone: true }).notNull().defaultNow(),
  // The value lastActiveAt had before its latest update, so the app can warn a parent who
  // comes back after a long gap. Null until the second update.
  previousActiveAt: timestamp('previous_active_at', { withTimezone: true }),
  // A request to delete the whole family waits here until the other parent confirms
  // (docs/PRODUCT_RULES.md "Two parents"). The position (1 or 2) of the parent who asked.
  deletionRequestedBy: integer('deletion_requested_by'),
  deletionRequestedAt: timestamp('deletion_requested_at', { withTimezone: true }),
  // The family picture (PL18): off until a parent turns it on, and the date that first happened.
  questOn: boolean('quest_on').notNull().default(false),
  questSince: date('quest_since'),
});

export const parents = pgTable(
  'parents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    authUserId: text('auth_user_id')
      .notNull()
      .unique()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    // "Parent 1" or "Parent 2": how the activity log names a parent (never by name or email).
    position: integer('position').notNull().default(1),
    // Important changes by the other parent after this time show as new in the parent home.
    eventsSeenAt: timestamp('events_seen_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('parents_family_id_idx').on(t.familyId),
    unique('parents_family_position_unique').on(t.familyId, t.position),
    check('parents_position_range', sql`${t.position} in (1, 2)`),
  ],
);

/** One-time invites for a second parent (7 days, single use). Only a hash of the code is kept. */
export const parentInvites = pgTable(
  'parent_invites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    codeHash: text('code_hash').notNull().unique(),
    createdByParentId: uuid('created_by_parent_id').references(() => parents.id, {
      onDelete: 'cascade',
    }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index('parent_invites_family_id_idx').on(t.familyId)],
);

/** A parent removed by the other parent, kept only until they have seen the notice. */
export const parentRemovalNotices = pgTable('parent_removal_notices', {
  authUserId: text('auth_user_id')
    .primaryKey()
    .references(() => authUsers.id, { onDelete: 'cascade' }),
  removedAt: timestamp('removed_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Family activity log: what changed and which parent did it ("Parent 1" or "Parent 2"). Rows
 * about a child go with the child (student_id cascades); a removed child is never named.
 */
export const familyEvents = pgTable(
  'family_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // Order of the log (several rows can share a time).
    seq: integer('seq').generatedAlwaysAsIdentity(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    actorPosition: integer('actor_position'),
    kind: text('kind').notNull(),
    studentId: uuid('student_id').references((): AnyPgColumn => students.id, {
      onDelete: 'cascade',
    }),
    // Important changes are pushed to the other parent (if they turned push on).
    important: boolean('important').notNull().default(false),
    pushedAt: timestamp('pushed_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index('family_events_family_id_idx').on(t.familyId, t.createdAt)],
);

export const students = pgTable(
  'students',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    nickname: text('nickname').notNull(),
    avatarCode: text('avatar_code').notNull(),
    yearGroup: integer('year_group').notNull(),
    // Two-part title (workstream R8): curated words the student picked, never free text.
    titleFirst: text('title_first'),
    titleLast: text('title_last'),
    // Friends league (workstream FL, docs/FRIENDS_LEAGUE.md): off until a parent turns it on;
    // the child can hide from the league.
    friendsAllowed: boolean('friends_allowed').notNull().default(false),
    leagueHidden: boolean('league_hidden').notNull().default(false),
    // Weekly league wins so far (FL PR 3); lasts after league_weeks rows are cleared.
    leagueWins: integer('league_wins').notNull().default(0),
    // Bug button rest (L13, packages/core bugButtonState): when a parent or the operator last
    // switched the bug button back on. Not-a-bug outcomes before it no longer count.
    bugButtonResetAt: timestamp('bug_button_reset_at', { withTimezone: true }),
    // L13: when the bug button was removed (the third rest in 90 days). Kept on the student, so
    // the 12-month feedback clean-up never brings it back; only a switch-on after it counts.
    bugButtonRemovedAt: timestamp('bug_button_removed_at', { withTimezone: true }),
    // L13: a tester account (an adult testing the app), set only in the operator console. Its bug
    // reports earn no XP or Bug Hunter steps, and Not-a-bug outcomes never rest its bug button.
    tester: boolean('tester').notNull().default(false),
    // W10: when the student last opened "What's new for you"; unset until then (created_at
    // stands in). Only this time is kept, never what they looked at.
    whatsNewSeenAt: timestamp('whats_new_seen_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique('students_family_nickname_unique').on(t.familyId, t.nickname),
    check(
      'students_nickname_format',
      sql`${t.nickname} ~ '^[A-Za-z0-9_]+( [A-Za-z0-9_]+)*$' and char_length(${t.nickname}) between 2 and 16`,
    ),
    check('students_year_group_range', sql`${t.yearGroup} between 9 and 13`),
    check('students_title_first_format', sql`${t.titleFirst} ~ '^[A-Z][A-Za-z-]{0,15}$'`),
    check('students_title_last_format', sql`${t.titleLast} ~ '^[A-Z][A-Za-z-]{0,15}$'`),
  ],
);

/*
 * Friends league (workstream FL, docs/FRIENDS_LEAGUE.md). Friends see only nickname, avatar,
 * title and weekly league XP. Every row goes with either child (cascade).
 */

/** A one-time friend code a child shares in person: stored hashed, 48 hours, used once. */
export const friendCodes = pgTable(
  'friend_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    codeHash: text('code_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index('friend_codes_student_id_idx').on(t.studentId)],
);

/** Each typed code (for the wrong-try limits); deleted by the daily clean-up after a day. */
export const friendCodeTries = pgTable(
  'friend_code_tries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    ok: boolean('ok').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('friend_code_tries_student_idx').on(t.studentId, t.createdAt),
    index('friend_code_tries_family_idx').on(t.familyId, t.createdAt),
  ],
);

/**
 * A friend request: made when child B types child A's code. B confirms it is their friend, then
 * one parent in each family approves (parent number only, as in the activity log).
 */
export const friendRequests = pgTable(
  'friend_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fromStudentId: uuid('from_student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    toStudentId: uuid('to_student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    // 'child_confirm' (B checks it is their friend), 'parents' (waiting on parents),
    // 'started', 'declined'.
    status: text('status').notNull().default('child_confirm'),
    fromApprovedBy: integer('from_approved_by'),
    toApprovedBy: integer('to_approved_by'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('friend_requests_from_idx').on(t.fromStudentId),
    index('friend_requests_to_idx').on(t.toStudentId),
    check(
      'friend_requests_status',
      sql`${t.status} in ('child_confirm', 'parents', 'started', 'declined')`,
    ),
  ],
);

/** A friendship, stored once with the lower id first; each side's parents may add a label. */
export const friendships = pgTable(
  'friendships',
  {
    studentA: uuid('student_a')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    studentB: uuid('student_b')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    // Private labels: label_a is set by student_a's parents about student_b, and so on.
    labelA: text('label_a'),
    labelB: text('label_b'),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.studentA, t.studentB] }),
    index('friendships_student_b_idx').on(t.studentB),
    check('friendships_order', sql`${t.studentA} < ${t.studentB}`),
    check('friendships_label_a_length', sql`char_length(${t.labelA}) between 1 and 30`),
    check('friendships_label_b_length', sql`char_length(${t.labelB}) between 1 and 30`),
  ],
);

/** A block: the blocked child cannot become friends with the blocker again. */
export const friendBlocks = pgTable(
  'friend_blocks',
  {
    blockerId: uuid('blocker_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    blockedId: uuid('blocked_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.blockerId, t.blockedId] }),
    index('friend_blocks_blocked_idx').on(t.blockedId),
  ],
);

/** A report about a friend: fixed reasons only, never free text. */
export const friendReports = pgTable(
  'friend_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    reportedId: uuid('reported_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    reason: text('reason').notNull(),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('friend_reports_reporter_idx').on(t.reporterId),
    index('friend_reports_reported_idx').on(t.reportedId),
    check(
      'friend_reports_reason',
      sql`${t.reason} in ('upsetting_name', 'do_not_know', 'pressured', 'other')`,
    ),
  ],
);

/**
 * A child's friends league result for a finished week (FL PR 3): kept 8 weeks; each win also
 * counts towards the league rewards (weeksTopOfLeague).
 */
export const leagueWeeks = pgTable(
  'league_weeks',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    weekStart: date('week_start').notNull(),
    xp: integer('xp').notNull(),
    place: integer('place'),
    won: boolean('won').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.weekStart] })],
);

export const enrolments = pgTable(
  'enrolments',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id').notNull(),
    // Exam board as in core's BoardSchema (for example 'AQA'), or 'not_sure'.
    board: text('board').notNull().default('not_sure'),
    // As in core's TierSchema: 'none' when the subject has no tiers.
    tier: text('tier').notNull().default('not_sure'),
    specVersion: text('spec_version'),
    // Target grades (workstream K8), each checked against the cited grade scale in
    // packages/core/src/target-grades.ts; null until set. One is set by either parent, the
    // other is the child's own.
    parentTargetGrade: text('parent_target_grade'),
    studentTargetGrade: text('student_target_grade'),
    // F36: 'study' counts in grading; 'interest' never does (no targets, no predicted grade, not in
    // study effort figures) but earns rewards as normal. Only a parent sets or changes it; a pupil
    // can only add interest subjects.
    kind: text('kind', { enum: ['study', 'interest'] })
      .notNull()
      .default('study'),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.subjectId] }),
    check('enrolments_tier_values', sql`${t.tier} in ('foundation', 'higher', 'none', 'not_sure')`),
    check('enrolments_kind_values', sql`${t.kind} in ('study', 'interest')`),
  ],
);

// ---------------------------------------------------------------------------------------------
// Devices and device linking
// ---------------------------------------------------------------------------------------------

export const devices = pgTable(
  'devices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    // WebAuthn passkey credential (public part only). Not unique: a passkey synced between the
    // student's own devices (iCloud Keychain, Google Password Manager) has one row per device (I5b).
    credentialId: text('credential_id').notNull(),
    publicKey: text('public_key').notNull(),
    counter: integer('counter').notNull().default(0),
    transports: jsonb('transports').$type<string[]>(),
    // Coarse type the device reported when linking ('phone', 'tablet' or 'computer'); never
    // the browser or model.
    deviceType: text('device_type'),
    linkedAt: timestamp('linked_at', { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  },
  (t) => [
    index('devices_student_id_idx').on(t.studentId),
    check('devices_device_type_values', sql`${t.deviceType} in ('phone', 'tablet', 'computer')`),
    index('devices_credential_id_idx').on(t.credentialId),
  ],
);

/**
 * A random marker kept in the student device's browser storage (only its hash here), so a synced
 * passkey used on another device is seen as a new device (I5b). When a parent unlinks the device,
 * the marker stays with no device, so that browser is refused until a parent links it again.
 */
export const deviceMarkers = pgTable(
  'device_markers',
  {
    markerHash: text('marker_hash').primaryKey(),
    deviceId: uuid('device_id').references(() => devices.id, { onDelete: 'set null' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [index('device_markers_device_id_idx').on(t.deviceId)],
);

/**
 * The latest time a synced passkey was let onto a new device (B7). One row per passkey; the API
 * claims it with a single conditional upsert, so two new browsers unlocking at the same moment
 * cannot both add a device (and alert the parents twice). Old claims are cleared after 24 hours.
 */
export const passkeyNewDeviceClaims = pgTable('passkey_new_device_claims', {
  credentialId: text('credential_id').primaryKey(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  claimedAt: timestamp('claimed_at', { withTimezone: true }).notNull(),
});

/** One-time tokens a parent shows as a QR code to link a student device. */
export const deviceLinkTokens = pgTable(
  'device_link_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // SHA-256 of the token; the token itself is never stored.
    tokenHash: text('token_hash').notNull().unique(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    // 'qr' (shown on screen, 10 minutes) or 'share' (sent as a link, 24 hours).
    kind: text('kind').notNull().default('qr'),
    // SHA-256 of the short code a child can type at /link; the code itself is never stored.
    codeHash: text('code_hash').unique(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    // When the device that used this link finished setting up its passkey.
    linkedAt: timestamp('linked_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('device_link_tokens_student_id_idx').on(t.studentId),
    check('device_link_tokens_kind_values', sql`${t.kind} in ('qr', 'share')`),
  ],
);

/** WebAuthn challenges waiting for a device's response (registration or unlock). */
export const passkeyChallenges = pgTable('passkey_challenges', {
  id: uuid('id').primaryKey().defaultRandom(),
  kind: text('kind', { enum: ['register', 'unlock'] }).notNull(),
  challenge: text('challenge').notNull(),
  // Set for registration (the student being linked); null for unlock.
  studentId: uuid('student_id').references(() => students.id, { onDelete: 'cascade' }),
  // Registration only: the link that started it, so cancelling the link stops the set-up too.
  linkTokenId: uuid('link_token_id').references(() => deviceLinkTokens.id, {
    onDelete: 'cascade',
  }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: createdAt(),
});

/** Sessions for a linked, unlocked student device. */
export const studentSessions = pgTable(
  'student_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tokenHash: text('token_hash').notNull().unique(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    deviceId: uuid('device_id')
      .notNull()
      .references(() => devices.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('student_sessions_student_id_idx').on(t.studentId)],
);

// ---------------------------------------------------------------------------------------------
// Content (topic trees and items come from content/ via workstream D)
// ---------------------------------------------------------------------------------------------

export const topics = pgTable(
  'topics',
  {
    id: text('id').primaryKey(),
    subjectId: text('subject_id').notNull(),
    board: text('board').notNull(),
    specRef: text('spec_ref'),
    title: text('title').notNull(),
    parentTopicId: text('parent_topic_id').references((): AnyPgColumn => topics.id, {
      onDelete: 'cascade',
    }),
    // Added by workstream F2: order in the topic tree (specification order) for the topic map.
    position: integer('position').notNull().default(0),
    // F39 (Combined Science): in the separate science only, or in Combined Science only; a mark
    // on a topic applies to every topic below it (set by content sync).
    separateOnly: boolean('separate_only').notNull().default(false),
    combinedOnly: boolean('combined_only').notNull().default(false),
    // PL2: Higher tier only, itself or through a topic above it (set by content sync), so a topic
    // with no questions yet is known to be out of a Foundation pupil's course.
    higherOnly: boolean('higher_only').notNull().default(false),
  },
  (t) => [index('topics_subject_board_idx').on(t.subjectId, t.board)],
);

/**
 * F39: a subject with `draws_on` in content/subjects (for example Combined Science) and the
 * subjects whose topics make up its view, in display order. Synced from content/; code reads
 * this, never a subject id.
 */
export const subjectViews = pgTable('subject_views', {
  subjectId: text('subject_id').primaryKey(),
  drawsOn: jsonb('draws_on').$type<string[]>().notNull(),
  /** F40: the subject's award from content (`double` for GCSE Combined Science), else null. */
  award: text('award'),
});

export const items = pgTable(
  'items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    topicId: text('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    body: jsonb('body').notNull(),
    answer: jsonb('answer').notNull(),
    sourceRef: text('source_ref'),
    checkedBy: text('checked_by'),
    // Added by workstream F. The item's id in content/ (for example gcse-maths-h-n7-0001).
    contentId: text('content_id').unique(),
    version: integer('version').notNull().default(1),
    // Verification status from content/ (docs/VERIFICATION.md). Only 'verified' is served to
    // students, unless the development flag serves drafts too.
    status: text('status').notNull().default('draft'),
    difficulty: integer('difficulty'),
    tags: jsonb('tags').$type<string[]>(),
    // Added by workstream F5: an optional finer learning point (the topic is used without one)
    // and an optional expected answer time; without it a rough time per type is used.
    learningPoint: text('learning_point'),
    expectedSeconds: integer('expected_seconds'),
    // Workstream S2. The full content item (citations, checks, exemplars, linked mark scheme as
    // mark_scheme_detail) as synced, used only to build human review batches. Never served.
    reviewSnapshot: jsonb('review_snapshot').$type<Record<string, unknown>>(),
    // Added by workstream F30: true when the item, its learning point or its topic is for the
    // Higher tier only (content `tier` / `higher_only`). Foundation pupils are never served one.
    higherOnly: boolean('higher_only').notNull().default(false),
    // F39: from the item's topic (and those above it) and its learning point. A Combined pupil
    // never gets a separate-only item; a separate-science pupil never gets a combined-only one.
    separateOnly: boolean('separate_only').notNull().default(false),
    combinedOnly: boolean('combined_only').notNull().default(false),
    // W10: when content sync first saw the item as verified (cleared when it stops being
    // verified, set again when it returns). "What's new for you" lists topics with items newer
    // than the student's last look. Items verified before W10 are backfilled to 2000-01-01.
    servableSince: timestamp('servable_since', { withTimezone: true }),
  },
  (t) => [
    index('items_topic_id_idx').on(t.topicId),
    check(
      'items_status_values',
      sql`${t.status} in ('draft', 'verified', 'quarantined', 'retired')`,
    ),
  ],
);

// ---------------------------------------------------------------------------------------------
// Learning records
// ---------------------------------------------------------------------------------------------

export const attempts = pgTable(
  'attempts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    itemId: uuid('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
    correct: boolean('correct').notNull(),
    score: real('score'),
    timeMs: integer('time_ms'),
    createdAt: createdAt(),
    // Added by workstream F: the item version the student saw (docs/VERIFICATION.md), the
    // mode, the XP earned and, for starting test answers, which test.
    itemVersion: integer('item_version'),
    mode: text('mode'),
    xpEarned: integer('xp_earned').notNull().default(0),
    startingTestId: uuid('starting_test_id').references((): AnyPgColumn => startingTests.id, {
      onDelete: 'set null',
    }),
    // F5: a retry in the lesson after a wrong answer (counts at half weight for mastery).
    retry: boolean('retry').notNull().default(false),
    // Added by workstream F10: answered after "Help me understand" (half XP, practised like a miss).
    helped: boolean('helped').notNull().default(false),
  },
  (t) => [index('attempts_student_created_idx').on(t.studentId, t.createdAt)],
);

/**
 * Learning points coming back on the review ladder (workstream F5): after a wrong or slow answer
 * a point is due the next day, then 3 days, then 7 days; it leaves the table once cleared.
 */
export const reviewPoints = pgTable(
  'review_points',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    learningPoint: text('learning_point').notNull(),
    topicId: text('topic_id').notNull(),
    rung: integer('rung').notNull().default(0),
    dueDay: date('due_day').notNull(),
    // Ladder visits missed since last parked; after 3 the point is parked a week and flagged.
    misses: integer('misses').notNull().default(0),
    flagged: boolean('flagged').notNull().default(false),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.learningPoint] }),
    index('review_points_student_due_idx').on(t.studentId, t.dueDay),
  ],
);

export const mastery = pgTable(
  'mastery',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    topicId: text('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    value: real('value').notNull().default(0),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.topicId] }),
    check('mastery_value_range', sql`${t.value} between 0 and 1`),
  ],
);

export const exams = pgTable(
  'exams',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['exam', 'mock', 'assessment'] }).notNull(),
    subjectId: text('subject_id').notNull(),
    date: date('date').notNull(),
    result: text('result'),
  },
  (t) => [index('exams_student_id_idx').on(t.studentId)],
);

export const schoolReports = pgTable(
  'school_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    // Extracted grades only, never the school's name or the report image.
    values: jsonb('values').notNull(),
  },
  (t) => [index('school_reports_student_id_idx').on(t.studentId)],
);

export const plans = pgTable(
  'plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    weekStart: date('week_start').notNull(),
    sessions: jsonb('sessions').notNull(),
    editedBy: text('edited_by', { enum: ['auto', 'parent', 'student'] })
      .notNull()
      .default('auto'),
  },
  (t) => [unique('plans_student_week_unique').on(t.studentId, t.weekStart)],
);

export const rewards = pgTable(
  'rewards',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    rewardId: text('reward_id').notNull(),
    earnedAt: timestamp('earned_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.rewardId] })],
);

export const streaks = pgTable('streaks', {
  studentId: uuid('student_id')
    .primaryKey()
    .references(() => students.id, { onDelete: 'cascade' }),
  current: integer('current').notNull().default(0),
  best: integer('best').notNull().default(0),
  skipDays: integer('skip_days').notNull().default(0),
  giftDays: integer('gift_days').notNull().default(0),
  // Added by workstream F so the streak rules in packages/core can carry on between days.
  skipsInARow: integer('skips_in_a_row').notNull().default(0),
  lastDate: date('last_date'),
  lastSettledWeek: date('last_settled_week'),
});

// ---------------------------------------------------------------------------------------------
// Learning loop (workstream F)
// ---------------------------------------------------------------------------------------------

/** XP earned per student per calendar day (UK time), for the daily goal and streak. */
export const dailyXp = pgTable(
  'daily_xp',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    day: date('day').notNull(),
    xp: integer('xp').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.day] })],
);

/**
 * A student's daily 5-a-day set (workstream Q): the item ids chosen for one local day, kept so a
 * reload shows the same set. Done once every item has an attempt since `created_at`.
 */
export const dailySets = pgTable(
  'daily_sets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    day: date('day').notNull(),
    itemIds: jsonb('item_ids').$type<string[]>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique('daily_sets_student_day_unique').on(t.studentId, t.day)],
);

/** A student's starting test for one subject (about 5 minutes; sets first mastery). */
export const startingTests = pgTable(
  'starting_tests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id').notNull(),
    itemIds: jsonb('item_ids').$type<string[]>().notNull(),
    startedAt: createdAt(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (t) => [index('starting_tests_student_id_idx').on(t.studentId)],
);

/**
 * A flashcard review session (workstream F3). Deck XP is paid per completed session, not per
 * card: card_ids counts each card once (at most 20); xp_earned and finished_at are set when the
 * session is finished, so reward XP can apply the late-night and daily rules to it.
 */
export const flashcardSessions = pgTable(
  'flashcard_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    cardIds: jsonb('card_ids').$type<string[]>().notNull().default([]),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    completed: boolean('completed').notNull().default(false),
    xpEarned: integer('xp_earned').notNull().default(0),
    /** Set when the session reviews one deck: completion is checked within that deck only. */
    topicId: text('topic_id'),
    /** "10 more" cards asked for today (F11b): complete when today's offered cards are done. */
    extraCards: integer('extra_cards').notNull().default(0),
    /**
     * A rewarded session takes one of the student's daily reward slots (UK day, slot 1 or 2).
     * The unique key means two finishes at the same time can never both take the same slot,
     * so the 2-a-day limit holds without a transaction (the Neon HTTP driver has none).
     */
    rewardedDay: date('rewarded_day'),
    rewardSlot: integer('reward_slot'),
  },
  (t) => [
    index('flashcard_sessions_student_started_idx').on(t.studentId, t.startedAt),
    unique('flashcard_sessions_reward_slot').on(t.studentId, t.rewardedDay, t.rewardSlot),
    check('flashcard_sessions_reward_slot_range', sql`${t.rewardSlot} between 1 and 2`),
  ],
);

/**
 * A student's flashcards with their SM-2 state. Deck and wrong-answer cards point at an item
 * (their text comes from the content); a student's own cards keep their own front and back.
 */
export const flashcards = pgTable(
  'flashcards',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    itemId: uuid('item_id').references(() => items.id, { onDelete: 'cascade' }),
    topicId: text('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    origin: text('origin', { enum: ['deck', 'wrong_answer', 'own'] }).notNull(),
    front: text('front'),
    back: text('back'),
    repetitions: integer('repetitions').notNull().default(0),
    intervalDays: integer('interval_days').notNull().default(0),
    ease: real('ease').notNull().default(2.5),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull().defaultNow(),
    lastReviewedAt: timestamp('last_reviewed_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    unique('flashcards_student_item_unique').on(t.studentId, t.itemId),
    index('flashcards_student_due_idx').on(t.studentId, t.dueAt),
    check('flashcards_origin_values', sql`${t.origin} in ('deck', 'wrong_answer', 'own')`),
  ],
);

// ---------------------------------------------------------------------------------------------
// Reminders (web push) and AI usage (workstream H)
// ---------------------------------------------------------------------------------------------

const hhmm = (column: unknown) => sql`${column} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`;

/** Web push subscriptions, one per linked device (the push service's endpoint and keys). */
export const pushSubscriptions = pgTable(
  'push_subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    deviceId: uuid('device_id')
      .notNull()
      .references(() => devices.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull().unique(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('push_subscriptions_student_id_idx').on(t.studentId)],
);

/**
 * Web push subscriptions on a parent's own devices (workstream H2), turned on from the parent
 * home. Used only to tell the parent a parent-set reward target was met. No payload is sent.
 */
export const parentPushSubscriptions = pgTable(
  'parent_push_subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    parentId: uuid('parent_id')
      .notNull()
      .references(() => parents.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull().unique(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('parent_push_subscriptions_parent_id_idx').on(t.parentId)],
);

/**
 * Reminder settings per student, set by the parent. Times are local "HH:MM" in `time_zone`.
 * Quiet hours (no reminders): every night, and on weekdays during the daytime window (school
 * hours by default). At most two reminders a day (fixed in apps/api).
 */
export const reminderSettings = pgTable(
  'reminder_settings',
  {
    studentId: uuid('student_id')
      .primaryKey()
      .references(() => students.id, { onDelete: 'cascade' }),
    enabled: boolean('enabled').notNull().default(true),
    streakReminders: boolean('streak_reminders').notNull().default(true),
    sessionReminders: boolean('session_reminders').notNull().default(true),
    quietStart: text('quiet_start').notNull().default('21:00'),
    quietEnd: text('quiet_end').notNull().default('07:30'),
    weekdayQuietStart: text('weekday_quiet_start').notNull().default('08:30'),
    weekdayQuietEnd: text('weekday_quiet_end').notNull().default('15:30'),
    sessionReminderTime: text('session_reminder_time').notNull().default('16:30'),
    streakReminderTime: text('streak_reminder_time').notNull().default('19:00'),
    timeZone: text('time_zone').notNull().default('Europe/London'),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('reminder_settings_quiet_start_format', hhmm(t.quietStart)),
    check('reminder_settings_quiet_end_format', hhmm(t.quietEnd)),
    check('reminder_settings_weekday_quiet_start_format', hhmm(t.weekdayQuietStart)),
    check('reminder_settings_weekday_quiet_end_format', hhmm(t.weekdayQuietEnd)),
    check('reminder_settings_session_time_format', hhmm(t.sessionReminderTime)),
    check('reminder_settings_streak_time_format', hhmm(t.streakReminderTime)),
  ],
);

/** Reminders sent, used for the daily limit and so each kind is sent once a day at most. */
export const reminderLog = pgTable(
  'reminder_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['streak', 'session'] }).notNull(),
    localDate: date('local_date').notNull(),
    // Our own reminder wording (no personal data), shown by the service worker.
    message: text('message').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('reminder_log_student_kind_day_unique').on(t.studentId, t.kind, t.localDate),
    index('reminder_log_student_day_idx').on(t.studentId, t.localDate),
  ],
);

/** AI calls per child: tokens and cost only. Prompts and answers are never stored. */
export const aiUsage = pgTable(
  'ai_usage',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    job: text('job').notNull(),
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    inputTokens: integer('input_tokens').notNull(),
    outputTokens: integer('output_tokens').notNull(),
    // Cost in millionths of a US dollar (providers bill in USD).
    costMicroUsd: integer('cost_micro_usd').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('ai_usage_student_created_idx').on(t.studentId, t.createdAt)],
);

// ---------------------------------------------------------------------------------------------
// Verification: reports, quarantine, review queue and re-checks (workstream V,
// docs/VERIFICATION.md sections 3 and 6). Content ids are the text ids from content/.
// Reviewers are recorded by role only, never by name.
// ---------------------------------------------------------------------------------------------

export const REVIEWER_ROLES = ['subject-specialist', 'content-lead', 'parent-reviewer'] as const;
export const REPORT_REASONS = [
  'wrong_answer',
  'wrong_explanation',
  'unclear',
  'typo',
  'not_on_my_course',
  'other',
] as const;

/** Signed-in parent accounts allowed to use the review queue, and their role. */
export const reviewerRoles = pgTable(
  'reviewer_roles',
  {
    authUserId: text('auth_user_id')
      .primaryKey()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    role: text('role', { enum: REVIEWER_ROLES }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      'reviewer_roles_role_values',
      sql`${t.role} in ('subject-specialist', 'content-lead', 'parent-reviewer')`,
    ),
  ],
);

/** "Report a problem". Only the reason is stored: no free text, so no personal data. */
export const itemReports = pgTable(
  'item_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    itemId: text('item_id').notNull(),
    itemVersion: integer('item_version').notNull(),
    reason: text('reason', { enum: REPORT_REASONS }).notNull(),
    reportedBy: text('reported_by', { enum: ['student', 'parent'] }).notNull(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    status: text('status', { enum: ['open', 'no_error', 'confirmed_error'] })
      .notNull()
      .default('open'),
    decidedByRole: text('decided_by_role', { enum: REVIEWER_ROLES }),
    decisionNotes: text('decision_notes'),
    createdAt: createdAt(),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    // F34: false when the report came over the family's daily cap, so it hid the item only for
    // that family; such a report never keeps an item hidden for everyone.
    hidesGlobally: boolean('hides_globally').notNull().default(true),
  },
  (t) => [
    index('item_reports_item_idx').on(t.itemId, t.status),
    // F34: one report per family per item version (a repeat adds nothing).
    uniqueIndex('item_reports_family_item_version_idx').on(t.familyId, t.itemId, t.itemVersion),
    check('item_reports_version_positive', sql`${t.itemVersion} >= 1`),
  ],
);

/**
 * F34: how many reports each family has made that hid an item for everyone, per UTC day. Claimed
 * with one atomic upsert per report, so a burst of reports at once can't pass the daily cap.
 */
export const reportAllowances = pgTable(
  'report_allowances',
  {
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    day: date('day').notNull(),
    used: integer('used').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.familyId, t.day] })],
);

/**
 * Items hidden from every student until a reviewer decides. While a row is here the item's
 * status in items is 'quarantined' (the learning loop's content gate never serves it), and
 * every content sync puts that status back (reapplyQuarantine in apps/api).
 */
export const quarantinedItems = pgTable('quarantined_items', {
  itemId: text('item_id').primaryKey(),
  itemVersion: integer('item_version').notNull(),
  cause: text('cause', { enum: ['report', 'confirmed_error', 'batch_failed'] }).notNull(),
  // The item's status in items before it was hidden, put back when a reviewer finds no error.
  previousStatus: text('previous_status'),
  since: timestamp('since', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * A batch of generated items released by the sampling rule (10%, at least 30; 3%, at least 10 when
 * every item is from an approved template, decision 0010).
 */
export const reviewBatches = pgTable('review_batches', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  // Writer prompt and source the batch came from, so a confirmed error can re-check siblings.
  writerPrompt: text('writer_prompt'),
  sourceUrl: text('source_url'),
  status: text('status', { enum: ['in_review', 'passed', 'failed'] })
    .notNull()
    .default('in_review'),
  // Seed of the random sample, so the draw can be replayed for audit.
  sampleSeed: integer('sample_seed').notNull(),
  createdAt: createdAt(),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
});

export const reviewBatchItems = pgTable(
  'review_batch_items',
  {
    batchId: uuid('batch_id')
      .notNull()
      .references(() => reviewBatches.id, { onDelete: 'cascade' }),
    itemId: text('item_id').notNull(),
    itemVersion: integer('item_version').notNull(),
    needsHumanApproval: boolean('needs_human_approval').notNull().default(false),
    inSample: boolean('in_sample').notNull(),
    // The item as the reviewer sees it (question, answer, citations), from content/.
    snapshot: jsonb('snapshot').notNull(),
    decision: text('decision', { enum: ['approved', 'confirmed_error'] }),
    decidedByRole: text('decided_by_role', { enum: REVIEWER_ROLES }),
    decisionNotes: text('decision_notes'),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.batchId, t.itemId] })],
);

/** Requests to send items back through pipeline steps 3 to 5 (picked up by the offline tools). */
export const recheckRequests = pgTable('recheck_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  scope: text('scope', { enum: ['batch', 'item', 'writer_prompt', 'source'] }).notNull(),
  scopeValue: text('scope_value').notNull(),
  cause: text('cause').notNull(),
  status: text('status', { enum: ['pending', 'done'] })
    .notNull()
    .default('pending'),
  createdAt: createdAt(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
});

/** Scores and mastery to recalculate after a confirmed error in an item. */
export const recalculationJobs = pgTable('recalculation_jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  itemId: text('item_id').notNull(),
  itemVersion: integer('item_version').notNull(),
  status: text('status', { enum: ['pending', 'done'] })
    .notNull()
    .default('pending'),
  createdAt: createdAt(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
});

// ---------------------------------------------------------------------------------------------
// Five-year rewards (workstream R)
// ---------------------------------------------------------------------------------------------

/**
 * Real-world rewards a parent ties to a target: a catalogue reward id, a stat reaching a number,
 * or a date. The parent can edit or delete one until it is marked as given; then it is history.
 * Only a short title and an optional note are stored.
 */
export const parentRewards = pgTable(
  'parent_rewards',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    note: text('note'),
    targetKind: text('target_kind', { enum: ['reward', 'stat', 'date'] }).notNull(),
    rewardId: text('reward_id'),
    stat: text('stat'),
    atLeast: integer('at_least'),
    targetDate: date('target_date'),
    createdAt: createdAt(),
    givenAt: timestamp('given_at', { withTimezone: true }),
    // When the parent was told the target was met (workstream H2); set once, so they are told once.
    reachedNotifiedAt: timestamp('reached_notified_at', { withTimezone: true }),
  },
  (t) => [
    index('parent_rewards_student_idx').on(t.studentId),
    check(
      'parent_rewards_target',
      sql`(${t.targetKind} = 'reward' and ${t.rewardId} is not null) or (${t.targetKind} = 'stat' and ${t.stat} is not null and ${t.atLeast} >= 1) or (${t.targetKind} = 'date' and ${t.targetDate} is not null)`,
    ),
  ],
);

// Feedback and policy acceptance (workstream L, docs/PRODUCT_RULES.md "About page, policies and
// feedback"). Feedback text is checked for personal details before it is saved; it is deleted
// 12 months after it is closed.
// ---------------------------------------------------------------------------------------------

/**
 * lesson_helped / lesson_not_helped: the one-tap "Did this help?" after an interactive lesson
 * (W8). They carry the item and never any text.
 */
export const FEEDBACK_KINDS = [
  'bug',
  'idea',
  'confusing',
  'other',
  'lesson_helped',
  'lesson_not_helped',
] as const;
export const LESSON_FEEDBACK_KINDS = ['lesson_helped', 'lesson_not_helped'] as const;
export const FEEDBACK_STATUSES = ['new', 'looking_into_it', 'fixed', 'will_not_fix'] as const;
export const FEEDBACK_OUTCOMES = ['confirmed', 'duplicate', 'not_a_bug'] as const;
export const FEEDBACK_MAX_TEXT = 500;

/** Device details a sender may include: never IP address, location or contacts. */
export interface FeedbackDevice {
  appVersion?: string;
  route?: string;
  browserFamily?: string;
  screenSize?: string;
  online?: boolean;
  /** E8, F16: short codes and settings only, never free text (see the feedback route schema). */
  lastProblem?: string;
  contentId?: string;
  look?: string;
  theme?: string;
  pattern?: string;
  pixelRatio?: number;
  zoom?: number;
  textScale?: number;
}

export const feedback = pgTable(
  'feedback',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    senderRole: text('sender_role', { enum: ['student', 'parent'] }).notNull(),
    // Set when a student sent it.
    studentId: uuid('student_id').references(() => students.id, { onDelete: 'cascade' }),
    // Set when a parent sent it (for the daily limit per account).
    senderAuthUserId: text('sender_auth_user_id').references(() => authUsers.id, {
      onDelete: 'cascade',
    }),
    kind: text('kind', { enum: FEEDBACK_KINDS }).notNull(),
    text: text('text'),
    // Lesson feedback (W8): the interactive lesson item it is about.
    itemId: uuid('item_id').references(() => items.id, { onDelete: 'cascade' }),
    device: jsonb('device').$type<FeedbackDevice>(),
    status: text('status', { enum: FEEDBACK_STATUSES }).notNull().default('new'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    // Set when the status becomes fixed or will_not_fix; the row is deleted 12 months later.
    closedAt: timestamp('closed_at', { withTimezone: true }),
    // Bug Hunter (L7): the operator confirms a bug report, or marks it a duplicate of an earlier
    // confirmed one. reward_xp and track_step record what the student earned (packages/core
    // bugReward); reward_seen_at is set once the student has seen the thank-you in the app.
    // L13: or marks it Not a bug (no reward); not_a_bug_at feeds the bug button rest.
    outcome: text('outcome', { enum: FEEDBACK_OUTCOMES }),
    duplicateOf: uuid('duplicate_of').references((): AnyPgColumn => feedback.id, {
      onDelete: 'set null',
    }),
    rewardXp: integer('reward_xp').notNull().default(0),
    trackStep: boolean('track_step').notNull().default(false),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    rewardSeenAt: timestamp('reward_seen_at', { withTimezone: true }),
    notABugAt: timestamp('not_a_bug_at', { withTimezone: true }),
    // L14: who set the outcome, the operator or the lead's triage (token); a triage outcome can be
    // undone in the operator console within 7 days.
    reviewedBy: text('reviewed_by', { enum: ['operator', 'triage'] }),
  },
  (t) => [
    index('feedback_family_id_idx').on(t.familyId),
    index('feedback_created_at_idx').on(t.createdAt),
    check(
      'feedback_kind_values',
      sql`${t.kind} in ('bug', 'idea', 'confusing', 'other', 'lesson_helped', 'lesson_not_helped')`,
    ),
    // A lesson tap has an item and no text; other feedback has no item.
    check(
      'feedback_lesson_tap',
      sql`case when ${t.kind} in ('lesson_helped', 'lesson_not_helped') then ${t.itemId} is not null and ${t.text} is null else ${t.itemId} is null end`,
    ),
    check('feedback_sender_role_values', sql`${t.senderRole} in ('student', 'parent')`),
    check(
      'feedback_status_values',
      sql`${t.status} in ('new', 'looking_into_it', 'fixed', 'will_not_fix')`,
    ),
    check('feedback_text_length', sql`char_length(${t.text}) <= 500`),
    check('feedback_outcome_values', sql`${t.outcome} in ('confirmed', 'duplicate', 'not_a_bug')`),
    index('feedback_student_not_a_bug_idx').on(t.studentId, t.notABugAt),
    check('feedback_reviewed_by_values', sql`${t.reviewedBy} in ('operator', 'triage')`),
    index('feedback_student_confirmed_idx').on(t.studentId, t.confirmedAt),
    // One "Did this help?" tap per student and item (W8b): a second tap updates the first. The
    // route's ON CONFLICT repeats this WHERE exactly, so Postgres can use the partial index.
    uniqueIndex('feedback_lesson_tap_unique')
      .on(t.studentId, t.itemId)
      .where(sql`${t.kind} in ('lesson_helped', 'lesson_not_helped')`),
  ],
);

export const POLICIES_TO_ACCEPT = ['privacy-notice', 'terms-of-use'] as const;

/** The version of each policy a parent confirmed. No other data. */
export const policyAcceptances = pgTable(
  'policy_acceptances',
  {
    authUserId: text('auth_user_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    policy: text('policy').notNull(),
    version: text('version').notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.authUserId, t.policy] })],
);

// ---------------------------------------------------------------------------------------------
// Daily limit (workstream K7, docs/PRODUCT_RULES.md "Daily limit (wellbeing)"). Null limits use
// the defaults for the student's level. Any parent of the family can change it; the app only
// suggests changes (at most one a week), which the parent accepts, changes or dismisses.
// ---------------------------------------------------------------------------------------------

const limitRange = (column: unknown) => sql`${column} is null or ${column} between 15 and 360`;

export const dailyLimits = pgTable(
  'daily_limits',
  {
    studentId: uuid('student_id')
      .primaryKey()
      .references(() => students.id, { onDelete: 'cascade' }),
    // School days (Monday to Friday, not holidays). The column avoids the word "school", which
    // the privacy schema guard reserves for school names.
    schoolDayMinutes: integer('weekday_minutes'),
    otherDayMinutes: integer('other_day_minutes'),
    examSeasonExtra: boolean('exam_season_extra').notNull().default(false),
    // When a parent last changed it, and when the student last saw the change.
    changedAt: timestamp('changed_at', { withTimezone: true }),
    studentSeenAt: timestamp('student_seen_at', { withTimezone: true }),
    // The weekly suggestion: when it was last worked out, the last rise, and the one waiting.
    lastSuggestedOn: date('last_suggested_on'),
    lastRaiseOn: date('last_raise_on'),
    pendingSuggestion: jsonb('pending_suggestion').$type<{
      kind: 'raise' | 'ease';
      change: number;
      schoolDayMinutes: number;
      otherDayMinutes: number;
      reason: string;
    }>(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('daily_limits_weekday_range', limitRange(t.schoolDayMinutes)),
    check('daily_limits_other_range', limitRange(t.otherDayMinutes)),
  ],
);

/** Browser families an error report may name (no versions). */
export const ERROR_REPORT_BROWSERS = ['Chrome', 'Edge', 'Firefox', 'Safari', 'Other'] as const;

/**
 * Error reports sent with the "Send error report" button (workstream I). Anonymous: no family,
 * student, account or free text; screen and API path have ids masked. Deleted after 90 days.
 */
export const errorReports = pgTable(
  'error_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ref: text('ref').notNull().unique('error_reports_ref_unique'),
    screen: text('screen').notNull(),
    apiPath: text('api_path'),
    status: integer('status'),
    build: text('build').notNull(),
    browser: text('browser', { enum: ERROR_REPORT_BROWSERS }).notNull(),
    online: boolean('online').notNull(),
    // When the error happened, by the device's clock.
    reportedAt: timestamp('reported_at', { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('error_reports_created_at_idx').on(t.createdAt),
    check(
      'error_reports_browser_values',
      sql`${t.browser} in ('Chrome', 'Edge', 'Firefox', 'Safari', 'Other')`,
    ),
  ],
);

// ---------------------------------------------------------------------------------------------
// Workstream O: operator bridge for the owner's AppDeck Admin console (docs/OPERATOR_CONSOLE.md).
// ---------------------------------------------------------------------------------------------

export const OPERATOR_ROLES = ['agent', 'manager'] as const;
export const OPERATOR_AUDIT_OUTCOMES = ['ok', 'denied'] as const;

/**
 * Every operator read of a family and every operator action, kept 2 years. The operator's work
 * email is staff data from AppDeck, never a family's. The target is a plain id (no foreign key),
 * so the record outlives a deleted family; it never holds the search text or any content.
 */
export const operatorAuditLog = pgTable(
  'operator_audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    operatorEmail: text('operator_email').notNull(),
    operatorRole: text('operator_role', { enum: OPERATOR_ROLES }).notNull(),
    action: text('action').notNull(),
    targetType: text('target_type'),
    targetId: text('target_id'),
    requestId: text('request_id').notNull(),
    outcome: text('outcome', { enum: OPERATOR_AUDIT_OUTCOMES }).notNull(),
    // L14: the reason the lead's triage gave (actor `triage-bot`); null for console actions.
    reason: text('reason'),
    createdAt: createdAt(),
  },
  (t) => [
    index('operator_audit_log_created_at_idx').on(t.createdAt),
    index('operator_audit_log_target_idx').on(t.targetType, t.targetId),
    check('operator_audit_log_role_values', sql`${t.operatorRole} in ('agent', 'manager')`),
    check('operator_audit_log_outcome_values', sql`${t.outcome} in ('ok', 'denied')`),
    check('operator_audit_log_reason_length', sql`char_length(${t.reason}) <= 300`),
  ],
);

/**
 * Request ids seen from AppDeck, kept 1 day (well past the 5-minute signing window). A read's id
 * may not be used twice; a change sent again with the same id and body gets the stored answer
 * instead of running twice. Only change answers are stored, never a read's.
 */
export const operatorRequests = pgTable(
  'operator_requests',
  {
    requestId: text('request_id').primaryKey(),
    method: text('method').notNull(),
    path: text('path').notNull(),
    // SHA-256 of the operator email, role and raw body, to tell a true retry from a reused id.
    bodyHash: text('body_hash').notNull(),
    // Null while the change is running.
    responseStatus: integer('response_status'),
    responseBody: text('response_body'),
    createdAt: createdAt(),
  },
  (t) => [index('operator_requests_created_at_idx').on(t.createdAt)],
);

/**
 * O3: internal notes an operator keeps on a family (never shown to the family). The author is
 * the operator's work email from AppDeck. Deleted with the family; included in the family's
 * data export.
 */
export const operatorNotes = pgTable(
  'operator_notes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    authorEmail: text('author_email').notNull(),
    text: text('text').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('operator_notes_family_id_idx').on(t.familyId, t.createdAt),
    check('operator_notes_text_length', sql`char_length(${t.text}) between 1 and 2000`),
  ],
);

/**
 * O3: replies from RevisionDen support to a ticket (feedback), shown in the sender's app. The
 * family sees only the text and time, never the operator's email. Deleted with the ticket.
 */
export const feedbackReplies = pgTable(
  'feedback_replies',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    feedbackId: uuid('feedback_id')
      .notNull()
      .references(() => feedback.id, { onDelete: 'cascade' }),
    authorEmail: text('author_email').notNull(),
    body: text('body').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('feedback_replies_feedback_id_idx').on(t.feedbackId, t.createdAt),
    check('feedback_replies_body_length', sql`char_length(${t.body}) between 1 and 5000`),
  ],
);

export const DATA_REQUEST_KINDS = ['export', 'deletion'] as const;

/**
 * O3b: an export or deletion request a family sent by email, logged by an operator, with the
 * statutory deadline (one calendar month). The family id is a plain id (no foreign key), so the
 * record of handling a deletion outlives the family. Kept 2 years.
 */
export const dataRequests = pgTable(
  'data_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    familyId: uuid('family_id').notNull(),
    kind: text('kind', { enum: DATA_REQUEST_KINDS }).notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull(),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
    // Work email of the operator who logged it (staff, from AppDeck).
    loggedBy: text('logged_by').notNull(),
    handledAt: timestamp('handled_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('data_requests_due_idx').on(t.handledAt, t.dueAt),
    check('data_requests_kind_values', sql`${t.kind} in ('export', 'deletion')`),
  ],
);

export const COMPLAINT_CHANNELS = ['app', 'email'] as const;
export const COMPLAINT_STATUSES = ['new', 'acknowledged', 'resolved', 'escalated'] as const;

/**
 * O4: formal complaints from a parent (in the app) or logged by an operator from an email
 * (`docs/legal/complaints-policy.md`). Deleted with the family; otherwise 12 months after it is
 * resolved. An emailed complaint may not match a family (family_id null).
 */
export const complaints = pgTable(
  'complaints',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    familyId: uuid('family_id').references(() => families.id, { onDelete: 'cascade' }),
    channel: text('channel', { enum: COMPLAINT_CHANNELS }).notNull(),
    status: text('status', { enum: COMPLAINT_STATUSES }).notNull().default('new'),
    summary: text('summary').notNull(),
    aboutPersonalData: boolean('about_personal_data').notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull(),
    acknowledgeDueAt: timestamp('acknowledge_due_at', { withTimezone: true }).notNull(),
    resolveDueAt: timestamp('resolve_due_at', { withTimezone: true }).notNull(),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
    escalatedAt: timestamp('escalated_at', { withTimezone: true }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    outcome: text('outcome'),
    createdAt: createdAt(),
  },
  (t) => [
    index('complaints_family_id_idx').on(t.familyId),
    index('complaints_status_idx').on(t.status, t.acknowledgeDueAt),
    check('complaints_channel_values', sql`${t.channel} in ('app', 'email')`),
    check(
      'complaints_status_values',
      sql`${t.status} in ('new', 'acknowledged', 'resolved', 'escalated')`,
    ),
    check('complaints_summary_length', sql`char_length(${t.summary}) between 1 and 500`),
    check('complaints_outcome_length', sql`char_length(${t.outcome}) <= 2000`),
  ],
);

/**
 * O4: the conversation on a complaint. `sender` is the family or support; support messages keep
 * the operator's work email (staff) for the audit, never shown to the family.
 */
export const complaintMessages = pgTable(
  'complaint_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    complaintId: uuid('complaint_id')
      .notNull()
      .references(() => complaints.id, { onDelete: 'cascade' }),
    sender: text('sender', { enum: ['family', 'operator'] }).notNull(),
    authorEmail: text('author_email'),
    body: text('body').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('complaint_messages_complaint_idx').on(t.complaintId, t.createdAt),
    check('complaint_messages_sender_values', sql`${t.sender} in ('family', 'operator')`),
    check('complaint_messages_body_length', sql`char_length(${t.body}) between 1 and 5000`),
  ],
);

export const COMPLAINT_REQUEST_TOPICS = [
  'marking',
  'unfair',
  'app_problem',
  'my_data',
  'something_else',
] as const;

/**
 * O4 (owner, 2026-11-25): a student asks their parents to raise a complaint. Shown to both
 * parents in the parent area only; never sent to AppDeck. Deleted when a parent dismisses it or
 * starts the complaint, with the student, and after 90 days.
 */
export const complaintRequests = pgTable(
  'complaint_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    topic: text('topic', { enum: COMPLAINT_REQUEST_TOPICS }).notNull(),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [
    index('complaint_requests_family_idx').on(t.familyId, t.createdAt),
    check(
      'complaint_requests_topic_values',
      sql`${t.topic} in ('marking', 'unfair', 'app_problem', 'my_data', 'something_else')`,
    ),
    check('complaint_requests_note_length', sql`char_length(${t.note}) <= 300`),
  ],
);

/**
 * O5: discount codes, created by a Manager in AppDeck (`docs/OPERATOR_CONSOLE.md`). Stored in
 * upper case. Applied at checkout by payments (workstream $), which records redemptions.
 */
export const discountCodes = pgTable(
  'discount_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull().unique('discount_codes_code_unique'),
    kind: text('kind', { enum: ['percent', 'fixed'] }).notNull(),
    // A percentage (1–100), or pence when the kind is fixed.
    amount: integer('amount').notNull(),
    // How many months it lasts; null for forever.
    months: integer('months'),
    // The last UK day it can be used; null for no expiry.
    expiresOn: date('expires_on'),
    maxUses: integer('max_uses'),
    // Work email of the Manager who created it (staff, from AppDeck).
    createdBy: text('created_by').notNull(),
    disabledAt: timestamp('disabled_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    check('discount_codes_code_format', sql`${t.code} ~ '^[A-Z0-9]{6,16}$'`),
    check('discount_codes_kind_values', sql`${t.kind} in ('percent', 'fixed')`),
    check(
      'discount_codes_amount_range',
      sql`${t.amount} >= 1 and (${t.kind} <> 'percent' or ${t.amount} <= 100)`,
    ),
    check('discount_codes_months_positive', sql`${t.months} is null or ${t.months} >= 1`),
    check('discount_codes_max_uses_positive', sql`${t.maxUses} is null or ${t.maxUses} >= 1`),
  ],
);

/**
 * O5: a family using a code. One active code per family at a time (ended_at null). When the family
 * is deleted the row stays with no family, so a capped code's use is still counted.
 */
export const discountRedemptions = pgTable(
  'discount_redemptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    codeId: uuid('code_id')
      .notNull()
      .references(() => discountCodes.id),
    familyId: uuid('family_id').references(() => families.id, { onDelete: 'set null' }),
    redeemedAt: timestamp('redeemed_at', { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
  },
  (t) => [
    index('discount_redemptions_code_idx').on(t.codeId),
    uniqueIndex('discount_redemptions_one_active_per_family')
      .on(t.familyId)
      .where(sql`${t.endedAt} is null`),
  ],
);

/**
 * O6: internal family tags (`docs/OPERATOR_CONSOLE.md` "Family tags"). Never personal
 * information. A retired tag keeps its links for the record but has no effects and is no longer
 * shown on families.
 */
export const familyTags = pgTable(
  'family_tags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull().unique('family_tags_name_unique'),
    colour: text('colour').notNull(),
    description: text('description').notNull().default(''),
    betaProgramme: boolean('beta_programme').notNull().default(false),
    earlyAccess: boolean('early_access').notNull().default(false),
    complimentaryPremium: boolean('complimentary_premium').notNull().default(false),
    excludeFromMetrics: boolean('exclude_from_metrics').notNull().default(false),
    // Work email of the Manager who created it (staff, from AppDeck).
    createdBy: text('created_by').notNull(),
    retiredAt: timestamp('retired_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    check('family_tags_name_length', sql`char_length(${t.name}) between 1 and 40`),
    check('family_tags_colour_format', sql`${t.colour} ~ '^#[0-9a-f]{6}$'`),
    check('family_tags_description_length', sql`char_length(${t.description}) <= 200`),
  ],
);

/** O6: which tags are on which family. Deleted with the family. */
export const familyTagLinks = pgTable(
  'family_tag_links',
  {
    familyId: uuid('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => familyTags.id),
    // Work email of the operator who added it (staff, from AppDeck).
    addedBy: text('added_by').notNull(),
    addedAt: timestamp('added_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.familyId, t.tagId], name: 'family_tag_links_pkey' }),
    index('family_tag_links_tag_idx').on(t.tagId),
  ],
);
