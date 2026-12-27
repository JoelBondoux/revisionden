import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { NumberLineLesson } from './NumberLineLesson';

// useHeldStatus (drag.ts): Pip's box holds its height only while a press on a drawing or slider
// lasts, and lets go when the press ends or the window is resized, so no gap is left behind.
// jsdom has no PointerEvent, so a pointer's id would be dropped: a small stand-in keeps it.
if (!('PointerEvent' in globalThis))
  Object.assign(globalThis, {
    PointerEvent: class extends MouseEvent {
      pointerId: number;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 0;
      }
    },
  });
const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const setup = () => {
  return mount();
};
const mount = () => {
  const view = render(<NumberLineLesson lesson={{ topic: 'n1', hints }} onFinish={() => {}} />, {
    wrapper: MemoryRouter,
  });
  return {
    status: screen.getByRole('status'),
    slider: screen.getByRole('slider'),
    unmount: view.unmount,
  };
};

describe("Pip's box holds its height during a press on a drawing or slider", () => {
  it('holds from the press until it ends', () => {
    const { status, slider } = setup();
    fireEvent.pointerDown(slider, { pointerId: 1 });
    expect(status.style.minHeight).not.toBe('');
    expect(document.documentElement.style.overflowAnchor).toBe('none');
    fireEvent.pointerUp(window, { pointerId: 1 });
    expect(status.style.minHeight).toBe('');
    expect(document.documentElement.style.overflowAnchor).toBe('');
  });

  it('lets go on a resize or rotation', () => {
    const { status, slider } = setup();
    fireEvent.pointerDown(slider, { pointerId: 1 });
    fireEvent(window, new Event('resize'));
    expect(status.style.minHeight).toBe('');
  });

  it('does not hold for a press on a button', () => {
    const { status } = setup();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Check' }));
    expect(status.style.minHeight).toBe('');
  });

  it('lets go only for the pointer that started the hold', () => {
    const { status, slider } = setup();
    fireEvent.pointerDown(slider, { pointerId: 1 });
    // A second finger presses and lifts: the hold stays, and is not taken over.
    fireEvent.pointerDown(slider, { pointerId: 2 });
    fireEvent.pointerUp(window, { pointerId: 2 });
    fireEvent.pointerCancel(window, { pointerId: 2 });
    expect(status.style.minHeight).not.toBe('');
    fireEvent.pointerUp(window, { pointerId: 1 });
    expect(status.style.minHeight).toBe('');
  });

  it('lets go when the lesson closes mid-press', () => {
    const { slider, unmount } = setup();
    fireEvent.pointerDown(slider, { pointerId: 1 });
    unmount();
    expect(document.documentElement.style.overflowAnchor).toBe('');
  });
});
