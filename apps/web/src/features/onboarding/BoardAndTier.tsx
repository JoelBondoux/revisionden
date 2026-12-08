import {
  BOARD_LABELS,
  TIER_LABELS,
  boardsFor,
  findSubject,
  type BoardChoice,
  type StudentAddSubjectRequest,
  type TierChoice,
  type UpdateSubjectChoiceRequest,
} from '@revisionden/core';
import { ChoiceGroup } from './ChoiceGroup';

type PickedTier = Exclude<TierChoice, 'none'>;

/** A new subject starts like onboarding: its only board if it has one, otherwise Not sure. */
export function newChoice(subjectId: string): StudentAddSubjectRequest {
  const boards = boardsFor(subjectId);
  return {
    subjectId,
    board: boards.length === 1 ? boards[0]! : 'not_sure',
    tier: findSubject(subjectId)?.tiered ? 'not_sure' : 'none',
  };
}

/** The exam board and (for a tiered GCSE) tier rows, each ending in Not sure. */
export function BoardAndTier({
  name,
  subjectId,
  board,
  tier,
  onChange,
}: {
  name: string;
  subjectId: string;
  board: string;
  tier: string;
  onChange: (change: UpdateSubjectChoiceRequest) => void;
}) {
  const subject = findSubject(subjectId);
  // Both rows end in "Not sure", so each has a visible heading and its own fieldset.
  return (
    <>
      <fieldset className="choice-fieldset">
        <legend className="choice-fieldset__legend">Exam board</legend>
        <ChoiceGroup<BoardChoice>
          label={`${name} exam board`}
          showLabel={false}
          options={[...(subject?.boards ?? []), 'not_sure' as const].map((b) => ({
            value: b,
            label: BOARD_LABELS[b],
          }))}
          value={board as BoardChoice}
          onChange={(value) => onChange({ board: value })}
        />
      </fieldset>
      {subject?.tiered && (
        <fieldset className="choice-fieldset">
          <legend className="choice-fieldset__legend">Tier</legend>
          <ChoiceGroup<PickedTier>
            label={`${name} tier`}
            showLabel={false}
            options={(['foundation', 'higher', 'not_sure'] as const).map((t) => ({
              value: t,
              label: TIER_LABELS[t],
            }))}
            value={tier as PickedTier}
            onChange={(value) => onChange({ tier: value })}
          />
        </fieldset>
      )}
    </>
  );
}
