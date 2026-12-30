import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { BarModelLesson } from './BarModelLesson';
import { LinePlotterLesson } from './LinePlotterLesson';
import { NumberLineLesson } from './NumberLineLesson';
import { FrequencyTreeLesson } from './FrequencyTreeLesson';

// The touch follow-up to AP13: a button that reaches an end keeps keyboard focus (a disabled
// button would drop it to the page), says it is unavailable, and pressing it does nothing.
const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const cases: { name: string; ui: ReactElement; away: string; toEnd: string }[] = [
  {
    name: 'bar model parts (R5)',
    ui: <BarModelLesson lesson={{ topic: 'r5', hints }} onFinish={() => {}} />,
    away: 'Another part',
    toEnd: 'Remove a part',
  },
  {
    name: 'percentage bar parts (R9)',
    ui: <BarModelLesson lesson={{ topic: 'r9', hints }} onFinish={() => {}} />,
    away: 'Another part',
    toEnd: 'Remove a part',
  },
  {
    name: 'curve reader slide (A12)',
    ui: <LinePlotterLesson lesson={{ topic: 'a12', hints }} onFinish={() => {}} />,
    away: 'Right',
    toEnd: 'Left',
  },
  {
    name: 'place-value digits (N2)',
    ui: <NumberLineLesson lesson={{ topic: 'n2', hints }} onFinish={() => {}} />,
    away: 'Right',
    toEnd: 'Left',
  },
  {
    name: 'frequency tree counts (P9)',
    ui: <FrequencyTreeLesson lesson={{ topic: 'p9', hints }} onFinish={() => {}} />,
    away: 'More',
    toEnd: 'Fewer',
  },
];

describe('buttons at an end keep keyboard focus', () => {
  for (const c of cases)
    it(c.name, async () => {
      const user = userEvent.setup();
      render(c.ui, { wrapper: MemoryRouter });
      const status = () => screen.getByRole('status').textContent;
      // Walk to the end, then one step back, so a press reaches it again.
      const toEnd = screen.getByRole('button', { name: c.toEnd });
      for (let i = 0; i < 30 && toEnd.getAttribute('aria-disabled') !== 'true'; i++)
        await user.click(toEnd);
      expect(toEnd).toHaveAttribute('aria-disabled', 'true');
      await user.click(screen.getByRole('button', { name: c.away }));
      expect(toEnd).toHaveAttribute('aria-disabled', 'false');
      toEnd.focus();
      await user.keyboard('{Enter}');
      expect(toEnd).toHaveFocus();
      expect(toEnd).toHaveAttribute('aria-disabled', 'true');
      expect(toEnd).not.toBeDisabled();
      const said = status();
      await user.keyboard('{Enter}');
      expect(status()).toBe(said);
      expect(toEnd).toHaveFocus();
    });
});
