import { z } from 'zod';

/**
 * W10 "What's new for you": topics in the student's study subjects with questions that became
 * servable since `seenAt` (or since the student joined, while `seenAt` is null). Newest first.
 */
export const WhatsNewTopicSchema = z.object({
  topicId: z.string(),
  subjectId: z.string(),
  title: z.string(),
});
export type WhatsNewTopic = z.infer<typeof WhatsNewTopicSchema>;

export const WhatsNewResponseSchema = z.object({
  seenAt: z.string().datetime().nullable(),
  topics: z.array(WhatsNewTopicSchema),
});
export type WhatsNewResponse = z.infer<typeof WhatsNewResponseSchema>;
