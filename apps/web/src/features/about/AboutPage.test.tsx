import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { createPolicyLibrary } from '../legal/library';
import { PolicyLibraryProvider } from '../legal/PolicyLibraryContext';
import { AboutPage } from './AboutPage';
import type { BuildInfo } from './buildInfo';

const info: BuildInfo = {
  version: '00.04.012',
  environment: 'Staging',
  buildDate: '2026-12-01',
  commit: 'abc1234',
  licences: [{ name: 'react', version: '18.3.1', licence: 'MIT' }],
};

const changelog = `## [Unreleased]

### What's new

- Something on the way.

## [00.04.012] - 2026-12-01

### What's new

- You can send us feedback.

## [00.04.011] - 2026-11-30

### Added

- Technical only.
`;

function show(log = changelog) {
  render(
    <PolicyLibraryProvider
      library={createPolicyLibrary(
        { 'x/privacy-notice.md': '# Privacy notice\n\nVersion: 1.0\n' },
        {},
      )}
    >
      <MemoryRouter>
        <AboutPage info={info} changelog={log} />
      </MemoryRouter>
    </PolicyLibraryProvider>,
  );
}

describe('About page', () => {
  it('shows the version, environment, build date and commit', () => {
    show();
    expect(
      screen.getByRole('heading', { level: 1, name: 'About RevisionDen' }),
    ).toBeInTheDocument();
    const facts = screen.getByRole('region', { name: 'This version' });
    expect(within(facts).getByText('00.04.012')).toBeInTheDocument();
    expect(within(facts).getByText('Staging')).toBeInTheDocument();
    expect(within(facts).getByText('2026-12-01')).toBeInTheDocument();
    expect(within(facts).getByText('abc1234')).toBeInTheDocument();
  });

  it("lists What's new per version, newest first, hiding versions without it", () => {
    show();
    const news = screen.getByRole('region', { name: "What's new" });
    const headings = within(news)
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(headings).toEqual([
      'Latest changes (not released yet)',
      'Version 00.04.012 · 2026-12-01',
    ]);
    expect(within(news).getByText('You can send us feedback.')).toBeInTheDocument();
    expect(within(news).queryByText('Technical only.')).not.toBeInTheDocument();
  });

  it('shows the latest few changes and folds the rest away', async () => {
    const lines = Array.from({ length: 12 }, (_, i) => `- Change ${i + 1}.`).join('\n');
    show(
      `## [Unreleased]\n\n### What's new\n\n${lines}\n\n${changelog.split('\n\n').slice(3).join('\n\n')}`,
    );
    const news = screen.getByRole('region', { name: "What's new" });
    expect(within(news).getByText('Change 5.')).toBeInTheDocument();
    expect(within(news).queryByText('Change 6.')).not.toBeInTheDocument();
    expect(within(news).queryByText('You can send us feedback.')).not.toBeInTheDocument();
    await userEvent.click(within(news).getByRole('button', { name: 'Show all 13 changes' }));
    expect(within(news).getByText('Change 12.')).toBeInTheDocument();
    expect(within(news).getByText('You can send us feedback.')).toBeInTheDocument();
    await userEvent.click(within(news).getByRole('button', { name: 'Show fewer' }));
    expect(within(news).queryByText('Change 6.')).not.toBeInTheDocument();
  });

  it('shows the support email for help', () => {
    show();
    expect(screen.getByText(/Need help\? Email/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'help@revisionden.com' })).toHaveAttribute(
      'href',
      'mailto:help@revisionden.com',
    );
  });

  it('links to every policy, the licences and the feedback form', () => {
    show();
    expect(screen.getByRole('link', { name: 'Privacy notice' })).toHaveAttribute(
      'href',
      '/legal/privacy-notice',
    );
    expect(screen.getByRole('link', { name: 'All policies' })).toHaveAttribute('href', '/legal');
    expect(screen.getByRole('link', { name: 'Report a bug' })).toHaveAttribute(
      'href',
      '/feedback?kind=bug',
    );
    expect(screen.getByRole('link', { name: 'Send an idea' })).toHaveAttribute(
      'href',
      '/feedback?kind=idea',
    );
    const licences = screen.getByRole('region', { name: 'Open-source licences' });
    expect(within(licences).getByText(/react 18.3.1/)).toHaveTextContent('MIT');
  });

  it('credits the government content under the Open Government Licence', () => {
    show();
    const credits = screen.getByRole('region', { name: 'Content credits' });
    const link = within(credits).getByRole('link', { name: /Open Government Licence v3\.0/ });
    // The visible sentence, word for word (the screen-reader "new tab" hint left out).
    const sentence = link.closest('p')!.cloneNode(true) as HTMLElement;
    sentence.querySelectorAll('.visually-hidden').forEach((n) => n.remove());
    expect(sentence.textContent).toBe(
      'Contains public sector information licensed under the Open Government Licence v3.0.',
    );
    expect(link).toHaveAttribute(
      'href',
      'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
    );
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(
      within(credits).getByText(
        /Exam board specifications are referred to by section number only\. Their text is not copied\./,
      ),
    ).toBeInTheDocument();
  });

  it('says so when there is nothing new to show', () => {
    render(
      <MemoryRouter>
        <AboutPage info={info} changelog="## [00.01.000]\n\n### Added\n\n- x\n" />
      </MemoryRouter>,
    );
    expect(screen.getByText('Nothing to show yet.')).toBeInTheDocument();
  });
});
