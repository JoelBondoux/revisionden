import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StudentProvider } from '../../../session/StudentContext';
import { renderRoute } from '../../../test/render';
import { EffectStyleCard } from './EffectStyleCard';
import { EffectStyleProvider } from './EffectStyleProvider';

const childOnDevice = {
  getItem: (k: string) => (k === 'revisionden.studentId' ? 'student-1' : null),
  setItem: () => undefined,
};

function renderCard(unlocked: string[]) {
  return render(
    <StudentProvider storage={childOnDevice}>
      <EffectStyleProvider loadUnlocked={async () => unlocked}>
        <EffectStyleCard />
      </EffectStyleProvider>
    </StudentProvider>,
  );
}

// J10b: the child picks their effect style in Settings. Locked styles show a preview and how to
// unlock them, and cannot be chosen yet.
describe('effect style picker', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.effectStyle;
  });

  it('offers every style with Doodle Diary chosen by default', async () => {
    renderCard([]);
    const group = screen.getByRole('group', { name: 'Effect style' });
    expect(within(group).getAllByRole('radio')).toHaveLength(10);
    expect(within(group).getByRole('radio', { name: /^Doodle Diary/ })).toBeChecked();
    expect(within(group).getByRole('radio', { name: /^Sticker Book/ })).toHaveAccessibleName(
      expect.stringMatching(/Locked\. Unlock: Get your first right answer/),
    );
  });

  it('checks again for newly earned styles each time it opens', async () => {
    const load = vi
      .fn<() => Promise<readonly string[]>>()
      .mockResolvedValueOnce([])
      .mockResolvedValue(['pop-burst']);
    const view = (open: boolean) => (
      <StudentProvider storage={childOnDevice}>
        <EffectStyleProvider loadUnlocked={load}>{open && <EffectStyleCard />}</EffectStyleProvider>
      </StudentProvider>
    );
    const { rerender } = render(view(false));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    rerender(view(true));
    expect(await screen.findByRole('radio', { name: /^Pop Burst/ })).toBeEnabled();
  });

  // Flaky on CI (seen on #525): opening while the first check was still in flight dropped the
  // card's own check, so a style earned since stayed locked.
  it('still checks again when it opens while an earlier check is in flight', async () => {
    let finishFirst: (styles: readonly string[]) => void = () => undefined;
    const load = vi
      .fn<() => Promise<readonly string[]>>()
      .mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)))
      .mockResolvedValue(['pop-burst']);
    const view = (open: boolean) => (
      <StudentProvider storage={childOnDevice}>
        <EffectStyleProvider loadUnlocked={load}>{open && <EffectStyleCard />}</EffectStyleProvider>
      </StudentProvider>
    );
    const { rerender } = render(view(false));
    expect(load).toHaveBeenCalledTimes(1);
    rerender(view(true));
    finishFirst([]);
    expect(await screen.findByRole('radio', { name: /^Pop Burst/ })).toBeEnabled();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('shows how to unlock a locked style, and it cannot be chosen yet', async () => {
    renderCard(['pop-burst']);
    const starlight = await screen.findByRole('radio', { name: /^Starlight/ });
    expect(starlight).toBeDisabled();
    expect(starlight).toHaveAccessibleName(
      expect.stringMatching(/Locked\. Unlock: Master 10 topics/),
    );
    expect(await screen.findByRole('radio', { name: /^Pop Burst/ })).toBeEnabled();
  });

  it('offers Garden Grow, Comic Pop and Pixel Arcade once unlocked', async () => {
    renderCard(['comic-pop']);
    expect(await screen.findByRole('radio', { name: /^Comic Pop/ })).toBeEnabled();
    expect(screen.getByRole('radio', { name: /^Pixel Arcade/ })).toHaveAccessibleName(
      expect.stringMatching(/Locked\. Unlock: Reach level 10/),
    );
  });

  it('switches to an unlocked style straight away and remembers it', async () => {
    renderCard(['pop-burst']);
    const pop = await screen.findByRole('radio', { name: /^Pop Burst/ });
    await userEvent.click(pop);
    expect(pop).toBeChecked();
    expect(document.documentElement.dataset.effectStyle).toBe('pop-burst');
    expect(localStorage.getItem('revisionden.effectStyle')).toBe('pop-burst');
  });

  // PL9: a locked look could only be read about. One tap shows it on the page itself.
  it('previews a locked look in one tap, unlocks nothing and saves nothing', async () => {
    const { unmount } = renderCard([]);
    const look = () => document.documentElement.dataset.effectStyle;
    await userEvent.click(await screen.findByRole('button', { name: 'Preview Comic Pop' }));
    expect(look()).toBe('comic-pop');
    expect(screen.getByRole('status')).toHaveTextContent(
      'You are looking at Comic Pop. Unlock it: Reach level 6.',
    );
    expect(screen.getByRole('radio', { name: /^Comic Pop/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /^Comic Pop/ })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /^Doodle Diary/ })).toBeChecked();
    expect(localStorage.getItem('revisionden.effectStyle')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Stop previewing Comic Pop' }));
    expect(look()).toBe('doodle-diary');
    await userEvent.click(screen.getByRole('button', { name: 'Preview Starlight' }));
    expect(look()).toBe('starlight');
    unmount();
  });

  it('puts the chosen look back on leaving the page, or on choosing another', async () => {
    const view = (open: boolean) => (
      <StudentProvider storage={childOnDevice}>
        <EffectStyleProvider loadUnlocked={async () => ['pop-burst']}>
          {open && <EffectStyleCard />}
        </EffectStyleProvider>
      </StudentProvider>
    );
    const { rerender } = render(view(true));
    const look = () => document.documentElement.dataset.effectStyle;
    await userEvent.click(await screen.findByRole('button', { name: 'Preview Starlight' }));
    await userEvent.click(await screen.findByRole('radio', { name: /^Pop Burst/ }));
    expect(look()).toBe('pop-burst');
    await userEvent.click(screen.getByRole('button', { name: 'Preview Starlight' }));
    rerender(view(false));
    expect(look()).toBe('pop-burst');
  });

  it('appears in Settings for a student, not for a parent', async () => {
    const { unmount } = renderRoute('/settings/look-and-sound');
    expect(await screen.findByRole('heading', { name: 'Effect style' })).toBeInTheDocument();
    unmount();
    renderRoute('/settings/look-and-sound', { studentId: null });
    await screen.findByRole('heading', { name: 'Appearance' });
    expect(screen.queryByRole('heading', { name: 'Effect style' })).not.toBeInTheDocument();
  });
});
