import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { curveReader } from '@revisionden/core';
import { LinePlotterLesson } from './LinePlotterLesson';

const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const status = () => screen.getByRole('status');
type User = ReturnType<typeof userEvent.setup>;
const press = async (user: User, name: string, times = 1) => {
  for (let i = 0; i < times; i++) await user.click(screen.getByRole('button', { name }));
};
const [cube, pick, sine] = curveReader.lessons;

describe('reading a curve (AP10, A12)', () => {
  it('reads y = x³ at −2, picks the graph through (0, 1), reads sine at 270°, then hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<LinePlotterLesson lesson={{ topic: 'a12', hints }} onFinish={onFinish} />, {
      wrapper: MemoryRouter,
    });
    // 0109: the marker starts on the grid, away from the answer.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(cube.prompt);
    expect(status()).toHaveTextContent('x = 1');
    expect(screen.getByTestId('marker')).toHaveAttribute('data-x', '1');
    // Stopping at the wrong x says so, and is not a miss (no "Try again", no hint).
    await press(user, 'Check');
    expect(status()).toHaveTextContent('That is not where the question asks.');
    expect(status()).not.toHaveTextContent('Try again');
    // Off the grid, everyone is told, not only a screen reader.
    await press(user, 'Left', 4);
    expect(status()).toHaveTextContent('Pip: x = −3. The curve is below the grid here.');
    expect(screen.queryByTestId('marker')).toBeNull();
    await press(user, 'Right');
    expect(status()).toHaveTextContent('x = −2');
    // A screen reader hears the gridline count, never the y value.
    expect(status()).toHaveTextContent('8 lines below the x-axis');
    expect(status()).not.toHaveTextContent('−8');
    await press(user, 'Check');
    // Set the reading: the slider starts at the bottom of the axis.
    const slider = screen.getByRole('slider', { name: 'Your reading' });
    expect(slider).toHaveAttribute('aria-valuetext', 'y = −10');
    // The gridline description stays with the slider and the graph all through the reading
    // (Codex on #1108), apart from the changing status line.
    const guide = () => {
      const id = screen
        .getByRole('slider', { name: 'Your reading' })
        .getAttribute('aria-describedby')!;
      return document.getElementById(id)!;
    };
    expect(guide()).toHaveTextContent('8 lines below the x-axis');
    expect(screen.getByRole('group', { name: 'Grid' }).getAttribute('aria-describedby')).toContain(
      guide().id,
    );
    await press(user, 'Higher');
    expect(status()).toHaveTextContent('y = −9');
    expect(guide()).toHaveTextContent('8 lines below the x-axis');
    await press(user, 'Check');
    expect(status()).toHaveTextContent('Try again. First hint');
    await press(user, 'Higher');
    await press(user, 'Check');
    expect(status()).toHaveTextContent('★ Spot on! ' + curveReader.solvedText(cube));
    await press(user, 'Next puzzle');

    // 0104: visit the graphs in any order; 1/x has no point at 0.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(pick.prompt);
    await press(user, 'y = 1/x');
    await press(user, 'Right');
    expect(status()).toHaveTextContent('Pip: y = 1/x has no point at x = 0.');
    // Picking before visiting every graph is allowed, and a wrong pick is a miss.
    await press(user, 'Pick this graph');
    expect(status()).toHaveTextContent('Try again. Second hint');
    await press(user, 'y = 2ˣ');
    expect(screen.getByRole('button', { name: 'y = 2ˣ' })).toHaveAttribute('aria-pressed', 'true');
    expect(status()).toHaveTextContent('1 line above the x-axis');
    // Picked from another x, the marker moves to x = 0 so the picture matches the text.
    await press(user, 'Left');
    await press(user, 'Pick this graph');
    expect(status()).toHaveTextContent(curveReader.solvedText(pick));
    expect(screen.getByTestId('marker')).toHaveAttribute('data-x', '0');
    await press(user, 'Next puzzle');

    // 0106: sine, in degrees; solved text is the pupil's reading alone.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(sine.prompt);
    expect(status()).toHaveTextContent('x = 0°');
    await press(user, 'Right', 9);
    expect(status()).toHaveTextContent('x = 270°');
    expect(status()).toHaveTextContent('2 lines below the x-axis');
    await press(user, 'Check');
    await press(user, 'Higher', 1);
    await press(user, 'Check');
    expect(status()).toHaveTextContent('Spot on! At x = 270°, the curve is at y = −1.');
    expect(status()).toHaveTextContent('Another way: The sine wave takes 360° to repeat.');
    await press(user, 'Try a question');
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('slides the marker with the arrow keys on the graph', async () => {
    render(<LinePlotterLesson lesson={{ topic: 'a12', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    const graph = screen.getByRole('group', { name: 'Grid' });
    fireEvent.keyDown(graph, { key: 'ArrowRight' });
    fireEvent.keyDown(graph, { key: 'ArrowRight' });
    expect(status()).toHaveTextContent('x = 3');
    fireEvent.keyDown(graph, { key: 'ArrowLeft' });
    expect(status()).toHaveTextContent('x = 2');
  });

  it('adds no wording that states maths', () => {
    const source = readFileSync(join(__dirname, 'CurveReader.tsx'), 'utf8');
    const said = [...source.matchAll(/'([^'\n]*[a-z] [^'\n]*)'|>\s*([A-Z][^<{}\n]*)</g)].map((m) =>
      (m[1] ?? m[2])!.trim(),
    );
    const maths =
      /[<>≤≥=]|\d|\b(positive|negative|sign|axis|axes|origin|coordinates?|same|equal\w*|add\w*|subtract\w*|plus|minus|more|less|greater|larger|smaller)\b/i;
    expect(said.filter((s) => maths.test(s))).toEqual([]);
  });
});
