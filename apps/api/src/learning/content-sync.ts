/**
 * Loads content/ (topic trees and items) into the database. Items keep their verification
 * status: what students may see is decided when items are served (see `servableItem`), so a
 * draft or quarantined item can sit in the database without ever reaching a student.
 */
import { inArray, notInArray, sql } from 'drizzle-orm';
import {
  ItemTypeSchema,
  itemIsHigherOnly,
  ProgramLanguageSchema,
  type Diagram,
  type ProgramLanguage,
} from '@revisionden/core';
import { items, subjectViews, topics, type Database } from '@revisionden/db';
import { reapplyQuarantine } from '../routes/quarantine';

export interface ContentTopic {
  id: string;
  title: string;
  spec_ref?: string[];
  children?: ContentTopic[];
  /** S4: the whole topic is assessed only at Higher tier. */
  higher_only?: boolean;
  /** S4: finer skills; a point with tier "higher" is Higher tier only. */
  learning_points?: { id: string; tier?: string; separate_only?: boolean }[];
  /** S8/S5 (F39): in the separate science only, or in Combined Science only (and all below). */
  separate_only?: boolean;
  combined_only?: boolean;
  [key: string]: unknown;
}

export interface ContentTopicTree {
  id: string;
  subject: string;
  board: string;
  topics: ContentTopic[];
  [key: string]: unknown;
}

/** A subject from content/subjects (F39 reads `draws_on`; other fields are not synced). */
export interface ContentSubject {
  id: string;
  /** Subjects whose topic trees make up this subject's view, in display order. */
  draws_on?: string[];
  /** F40: `double` for a double-award qualification (GCSE Combined Science). */
  award?: string;
  [key: string]: unknown;
}

export interface ContentItem {
  id: string;
  topic: string;
  type: string;
  difficulty: number;
  source_ref: string;
  checked_by: string[];
  verification: { status: string; version: number; [key: string]: unknown };
  tags?: string[];
  /** Optional finer learning point (F5); items without one use their topic. */
  learning_point?: string;
  /** Optional expected answer time in seconds (F5); without it a rough time per type is used. */
  expected_seconds?: number;
  /** S4: narrows the item to Higher tier ("higher" is the only value). */
  tier?: string;
  prompt?: string;
  options?: string[];
  front?: string;
  back?: string;
  hint?: string;
  explanation?: string;
  answer?: Record<string, unknown>;
  verify?: Record<string, unknown>;
  steps?: string[];
  mark_scheme?: string[];
  /** Maths flashcards: the back as a formula, with the conditions it needs. */
  back_formula?: { formula: string; conditions?: string[] };
  /** A-Level Computer Science program tracing: the program, shown under the prompt (W29). */
  code?: string;
  code_language?: string;
  /** The diagram in content/diagrams/ shown under the prompt (docs/DIAGRAMS.md). */
  diagram_ref?: string;
  [key: string]: unknown;
}

/**
 * The item JSON format in the items table (shared by the content sync, the learning loop and AI
 * marking; round trip tested in ai/items-roundtrip.test.ts).
 * body: what the student sees (never the answer, except a flashcard's back).
 */
export interface ItemBody {
  prompt?: string;
  marks?: number;
  options?: string[];
  unit?: string;
  hint?: string;
  front?: string;
  back?: string;
  /** Area model items (lesson pilot W8): explore or guided, and the quadratic x^2 + bx + c. */
  source?: Extract<import('@revisionden/core').LearnItem, { type: 'balance' }>['source'];
  mode?: 'explore' | 'guided';
  quadratic?: { b: number; c: number };
  askHelped?: true;
  /** W29: a program to trace, shown under the prompt (newlines and indentation kept). */
  code?: string;
  /** The program's language: OCR pseudocode or Little Man Computer (S5, content `code_language`). */
  codeLanguage?: ProgramLanguage;
  /** The question's diagram: the drawing and its words. */
  diagram?: Diagram;
}

/** answer: kept on the server. key is the content item's answer; markScheme its mark points. */
export interface ItemAnswer {
  key?: Record<string, unknown>;
  verify?: Record<string, unknown>;
  explanation?: string;
  steps?: string[];
  markScheme?: string[];
  /** A maths flashcard's formula and conditions, for its Explain steps (F7). */
  backFormula?: { formula: string; conditions?: string[] };
}

const defined = <T extends object>(value: T): T =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;

/** A diagram from content/diagrams/. Only its drawing and its words ever leave the content folder. */
export interface ContentDiagram extends Diagram {
  id: string;
  [key: string]: unknown;
}

export type Diagrams = ReadonlyMap<string, Diagram>;

export const diagramsById = (diagrams: readonly ContentDiagram[]): Diagrams =>
  new Map(diagrams.map(({ id, svg, alt }) => [id, { svg, alt }]));

/**
 * The diagram a question points at. A missing one fails the sync: a question must never be served
 * without the diagram it was written for. With no diagrams given at all (a partial sync, as in
 * tests of other parts) none is attached.
 */
function diagramOf(item: ContentItem, diagrams?: Diagrams): Diagram | undefined {
  if (!item.diagram_ref || !diagrams) return undefined;
  const diagram = diagrams.get(item.diagram_ref);
  if (!diagram) throw new Error(`${item.id}: diagram ${item.diagram_ref} does not exist`);
  return diagram;
}

export function itemBody(item: ContentItem, diagrams?: Diagrams): ItemBody {
  const unit = typeof item.answer?.unit === 'string' ? item.answer.unit : undefined;
  return defined({
    prompt: item.prompt,
    marks: typeof item.marks === 'number' ? item.marks : undefined,
    options: item.options,
    unit: item.type === 'numeric' ? unit : undefined,
    hint: item.hint,
    front: item.front,
    back: item.back,
    source: item.type === 'balance' ? (item.source as ItemBody['source']) : undefined,
    mode: item.type === 'area_model' ? (item.mode as ItemBody['mode']) : undefined,
    quadratic: item.type === 'area_model' ? (item.quadratic as ItemBody['quadratic']) : undefined,
    askHelped: item.type === 'area_model' && item.ask_helped === true ? true : undefined,
    code: item.code,
    // Only a language the app can caption and read aloud is kept (ProgramLanguageSchema).
    codeLanguage: ProgramLanguageSchema.safeParse(item.code_language).data,
    diagram: diagramOf(item, diagrams),
  });
}

export function itemAnswer(item: ContentItem): ItemAnswer {
  return defined({
    key: item.answer,
    verify: item.verify,
    explanation: item.explanation,
    steps: item.steps,
    markScheme: item.mark_scheme,
    backFormula: item.back_formula,
  });
}

function flattenTopics(tree: ContentTopicTree) {
  const rows: (typeof topics.$inferInsert)[] = [];
  const walk = (
    nodes: ContentTopic[],
    parentTopicId: string | null,
    parent: { separateOnly: boolean; combinedOnly: boolean; higherOnly: boolean },
  ) => {
    for (const node of nodes) {
      // F39, PL2: a course or tier mark on a topic applies to every topic below it.
      const marks = {
        separateOnly: parent.separateOnly || node.separate_only === true,
        combinedOnly: parent.combinedOnly || node.combined_only === true,
        higherOnly: parent.higherOnly || node.higher_only === true,
      };
      rows.push({
        id: node.id,
        subjectId: tree.subject,
        board: tree.board,
        title: node.title,
        specRef: node.spec_ref?.join(', ') ?? null,
        parentTopicId,
        position: rows.length,
        ...marks,
      });
      walk(node.children ?? [], node.id, marks);
    }
  };
  walk(tree.topics, null, { separateOnly: false, combinedOnly: false, higherOnly: false });
  return rows;
}

/**
 * Tier marks from the topic trees (F30): which topics are Higher-only (a topic under a
 * Higher-only topic is too) and each learning point's tier.
 */
export function tierMarks(trees: readonly ContentTopicTree[]) {
  const higherTopics = new Set<string>();
  const pointTiers = new Map<string, string>();
  const walk = (nodes: ContentTopic[], parentHigher: boolean) => {
    for (const node of nodes) {
      const higher = parentHigher || node.higher_only === true;
      if (higher) higherTopics.add(node.id);
      for (const point of node.learning_points ?? [])
        if (point.tier) pointTiers.set(point.id, point.tier);
      walk(node.children ?? [], higher);
    }
  };
  for (const tree of trees) walk(tree.topics, false);
  return {
    higherOnly: (item: ContentItem) =>
      itemIsHigherOnly({
        itemTier: item.tier,
        learningPointTier: item.learning_point ? pointTiers.get(item.learning_point) : undefined,
        topicHigherOnly: higherTopics.has(item.topic),
      }),
  };
}

/**
 * Course marks (F39, Combined Science): an item is separate only when its topic (or one above
 * it) or its learning point is, and combined only when its topic (or one above it) is.
 */
export function courseMarks(trees: readonly ContentTopicTree[]) {
  const topicMarks = new Map<string, { separateOnly: boolean; combinedOnly: boolean }>();
  const separatePoints = new Set<string>();
  for (const tree of trees) {
    for (const row of flattenTopics(tree)) {
      topicMarks.set(row.id, {
        separateOnly: row.separateOnly === true,
        combinedOnly: row.combinedOnly === true,
      });
    }
    const walk = (nodes: ContentTopic[]) => {
      for (const node of nodes) {
        for (const point of node.learning_points ?? [])
          if (point.separate_only) separatePoints.add(point.id);
        walk(node.children ?? []);
      }
    };
    walk(tree.topics);
  }
  return (item: ContentItem) => {
    const topic = topicMarks.get(item.topic);
    return {
      separateOnly:
        (topic?.separateOnly ?? false) ||
        (item.learning_point !== undefined && separatePoints.has(item.learning_point)),
      combinedOnly: topic?.combinedOnly ?? false,
    };
  };
}

const excluded = (column: string) => sql.raw(`excluded.${column}`);

/** A mark scheme from content/mark-schemes/ (points or levels). */
export interface ContentMarkScheme {
  id: string;
  [key: string]: unknown;
}

/**
 * What a human reviewer sees (workstream S2): the whole content item, with its linked mark
 * scheme copied in as mark_scheme_detail and its diagram as diagram_detail. Kept server-side for
 * review batches only.
 */
export function reviewSnapshot(
  item: ContentItem,
  schemes: ReadonlyMap<string, ContentMarkScheme>,
  diagrams?: Diagrams,
): Record<string, unknown> {
  const ref = typeof item.mark_scheme_ref === 'string' ? item.mark_scheme_ref : undefined;
  const scheme = ref ? schemes.get(ref) : undefined;
  const diagram = diagramOf(item, diagrams);
  return {
    ...item,
    ...(scheme ? { mark_scheme_detail: scheme } : {}),
    ...(diagram ? { diagram_detail: diagram } : {}),
  };
}

/** F54: Postgres takes at most this many parameters ($1 to $65535) in one statement. */
export const MAX_QUERY_PARAMETERS = 65535;

/**
 * F54: how many rows of `columns` parameters each fit in one statement under `limit`
 * (at least one). Sized from the column count, so a new column shrinks the batch by itself.
 */
export function rowsPerStatement(columns: number, limit = MAX_QUERY_PARAMETERS): number {
  return Math.max(1, Math.floor(limit / Math.max(1, columns)));
}

/** Splits rows into batches that each fit in one statement (columns from the widest row). */
function statementBatches<T extends object>(rows: readonly T[]): T[][] {
  // A reduce, not Math.max(...rows), so a very large bank can't exceed the argument limit.
  const columns = rows.reduce((most, row) => Math.max(most, Object.keys(row).length), 0);
  const size = rowsPerStatement(columns);
  const batches: T[][] = [];
  for (let i = 0; i < rows.length; i += size) batches.push(rows.slice(i, i + size));
  return batches;
}

export async function syncContent(
  db: Database,
  content: {
    topicTrees: ContentTopicTree[];
    items: ContentItem[];
    markSchemes?: ContentMarkScheme[];
    diagrams?: ContentDiagram[];
    /** content/subjects (F39); when left out, the stored subject views are kept as they are. */
    subjects?: ContentSubject[];
  },
  options: { now?: Date } = {},
): Promise<{ topics: number; items: number }> {
  const now = options.now ?? new Date();
  const schemes = new Map((content.markSchemes ?? []).map((m) => [m.id, m]));
  const diagrams = content.diagrams && diagramsById(content.diagrams);
  const topicRows = content.topicTrees.flatMap(flattenTopics);
  const tiers = tierMarks(content.topicTrees);
  const course = courseMarks(content.topicTrees);
  // Parents come before children in the flattened list, so foreign keys hold row by row.
  for (const row of topicRows) {
    await db
      .insert(topics)
      .values(row)
      .onConflictDoUpdate({
        target: topics.id,
        set: {
          subjectId: excluded('subject_id'),
          board: excluded('board'),
          title: excluded('title'),
          specRef: excluded('spec_ref'),
          parentTopicId: excluded('parent_topic_id'),
          position: excluded('position'),
          separateOnly: excluded('separate_only'),
          combinedOnly: excluded('combined_only'),
          higherOnly: excluded('higher_only'),
        },
      });
  }

  const itemRows = content.items.map((item) => ({
    contentId: item.id,
    topicId: item.topic,
    // Content files and the app share the item type names (packages/core ItemTypeSchema).
    type: ItemTypeSchema.parse(item.type),
    body: itemBody(item, diagrams),
    answer: itemAnswer(item),
    sourceRef: item.source_ref,
    checkedBy: item.checked_by.join(','),
    version: item.verification.version,
    status: item.verification.status,
    difficulty: item.difficulty,
    tags: item.tags ?? [],
    learningPoint: item.learning_point ?? null,
    expectedSeconds: item.expected_seconds ?? null,
    reviewSnapshot: reviewSnapshot(item, schemes, diagrams),
    higherOnly: tiers.higherOnly(item),
    ...course(item),
    // W10: when the item became servable; see the update below for later syncs.
    servableSince: item.verification.status === 'verified' ? now : null,
  }));
  // F54: one statement per batch; the whole bank outgrew Postgres's parameter limit.
  for (const batch of statementBatches(itemRows)) {
    await db
      .insert(items)
      .values(batch)
      .onConflictDoUpdate({
        target: items.contentId,
        set: {
          topicId: excluded('topic_id'),
          type: excluded('type'),
          body: excluded('body'),
          answer: excluded('answer'),
          sourceRef: excluded('source_ref'),
          checkedBy: excluded('checked_by'),
          version: excluded('version'),
          status: excluded('status'),
          difficulty: excluded('difficulty'),
          tags: excluded('tags'),
          learningPoint: excluded('learning_point'),
          expectedSeconds: excluded('expected_seconds'),
          reviewSnapshot: excluded('review_snapshot'),
          higherOnly: excluded('higher_only'),
          separateOnly: excluded('separate_only'),
          combinedOnly: excluded('combined_only'),
          // W10: keep the first time while the item stays verified, set it when the item
          // becomes verified, and clear it when it stops being verified.
          servableSince: sql`case
            when excluded.status <> 'verified' then null
            when ${items.status} = 'verified' then coalesce(${items.servableSince}, excluded.servable_since)
            else excluded.servable_since
          end`,
        },
      });
  }
  if (content.subjects) await syncSubjectViews(db, content.subjects);
  // Reports and confirmed errors (workstream V) outrank the status copied from content/.
  await reapplyQuarantine(db);
  // Fail closed (F32): never leave a Higher-only item marked as for both tiers.
  await assertTierFlags(db, content);
  return { topics: topicRows.length, items: itemRows.length };
}

/**
 * F39: stores each subject with `draws_on` and the subjects it draws on, and drops views that
 * content no longer has. Single statements (no transactions on the production driver).
 */
async function syncSubjectViews(db: Database, subjects: readonly ContentSubject[]) {
  const views = subjects.filter(
    (s): s is ContentSubject & { draws_on: string[] } =>
      Array.isArray(s.draws_on) && s.draws_on.length > 0,
  );
  const kept = views.map((v) => v.id);
  await db
    .delete(subjectViews)
    .where(kept.length > 0 ? notInArray(subjectViews.subjectId, kept) : undefined);
  for (const view of views) {
    // F40: only a double award is stored; any other value is no award (single).
    const award = view.award === 'double' ? 'double' : null;
    await db
      .insert(subjectViews)
      .values({ subjectId: view.id, drawsOn: view.draws_on, award })
      .onConflictDoUpdate({
        target: subjectViews.subjectId,
        set: { drawsOn: view.draws_on, award },
      });
  }
}

type SyncedContent = { topicTrees: ContentTopicTree[]; items: ContentItem[] };

/**
 * Tier audit (F32): the content ids of synced items that content/ marks Higher-only but the
 * database stores as for both tiers, so the tier filter would let a Foundation pupil see them.
 */
export async function auditTierFlags(db: Database, content: SyncedContent): Promise<string[]> {
  const tiers = tierMarks(content.topicTrees);
  const higher = content.items.filter((item) => tiers.higherOnly(item)).map((item) => item.id);
  if (higher.length === 0) return [];
  const rows = await db
    .select({ contentId: items.contentId, higherOnly: items.higherOnly })
    .from(items)
    .where(inArray(items.contentId, higher));
  return rows
    .filter((r) => !r.higherOnly)
    .map((r) => r.contentId!)
    .sort();
}

/** Throws, naming the items, when the tier audit finds any (run by every content sync). */
export async function assertTierFlags(db: Database, content: SyncedContent): Promise<void> {
  const wrong = await auditTierFlags(db, content);
  if (wrong.length > 0) {
    throw new Error(
      `Tier audit failed: ${wrong.length} Higher-only item(s) stored as for both tiers: ${wrong.join(', ')}`,
    );
  }
}
