import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { NumberLineLesson } from './NumberLineLesson';

// useHeldStatus (drag.ts): Pip's box holds its height only while a press on a drawing or slider
// lasts, and lets go when the press ends or the window is resized, so no gap is left behind.
const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const setup = () => {
  render(<NumberLineLesson lesson={{ topic: 'n1', hints }} onFinish={() => {}} />, {
    wrapper: MemoryRouter,
  });
  return { status: screen.getByRole('status'), slider: screen.getByRole('slider') };
};

describe("Pip's box holds its height during a press on a drawing or slider", () => {
  it('holds from the press until it ends', () => {
    const { status, slider } = setup();
    fireEvent.pointerDown(slider);
    expect(status.style.minHeight).not.toBe('');
    expect(document.documentElement.style.overflowAnchor).toBe('none');
    fireEvent.pointerUp(window);
    expect(status.style.minHeight).toBe('');
    expect(document.documentElement.style.overflowAnchor).toBe('');
  });

  it('lets go on a resize or rotation', () => {
    const { status, slider } = setup();
    fireEvent.pointerDown(slider);
    fireEvent(window, new Event('resize'));
    expect(status.style.minHeight).toBe('');
  });

  it('does not hold for a press on a button', () => {
    const { status } = setup();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Check' }));
    expect(status.style.minHeight).toBe('');
  });
});
