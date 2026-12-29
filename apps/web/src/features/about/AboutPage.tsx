import { useState } from 'react';
import changelogText from '../../../../../CHANGELOG.md?raw';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { BugIcon, DocumentIcon, IdeaIcon, ShieldIcon } from '../../components/icons';
import { LinkTile, TextLink } from '../../components/links';
import { usePolicyLibrary } from '../legal/PolicyLibraryContext';
import { SUPPORT_EMAIL } from '../legal/supportEmail';
import { buildInfo, type BuildInfo } from './buildInfo';
import { parseWhatsNew, type WhatsNewVersion } from './whatsNew';
import './about.css';

const OGL_URL = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';

/** How many changes show before "Show all": the whole list is several screens long. */
const LATEST = 5;

/** The first `count` lines across the versions, newest first. */
function latest(versions: WhatsNewVersion[], count: number): WhatsNewVersion[] {
  let left = count;
  return versions.flatMap((v) => {
    const lines = v.lines.slice(0, left);
    left -= lines.length;
    return lines.length > 0 ? [{ ...v, lines }] : [];
  });
}

interface AboutPageProps {
  info?: BuildInfo;
  changelog?: string;
}

/** Version facts, the plain-English changelog, policies, licences and feedback links. */
export function AboutPage({ info = buildInfo, changelog = changelogText }: AboutPageProps) {
  const versions = parseWhatsNew(changelog);
  const total = versions.reduce((n, v) => n + v.lines.length, 0);
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? versions : latest(versions, LATEST);
  const policies = usePolicyLibrary().available();

  return (
    <div className="stack about">
      <h1>About RevisionDen</h1>

      <Card title="This version">
        <dl className="about__facts">
          <dt>Version</dt>
          <dd>{info.version}</dd>
          <dt>Environment</dt>
          <dd>{info.environment}</dd>
          <dt>Built on</dt>
          <dd>{info.buildDate}</dd>
          <dt>Commit</dt>
          <dd>
            <code>{info.commit}</code>
          </dd>
        </dl>
      </Card>

      <Card title="What's new">
        {versions.length === 0 ? (
          <p className="secondary-text">Nothing to show yet.</p>
        ) : (
          shown.map((v) => (
            <div key={v.version} className="about__version">
              <h3>
                {v.version === 'Unreleased'
                  ? 'Latest changes (not released yet)'
                  : `Version ${v.version}${v.date ? ` · ${v.date}` : ''}`}
              </h3>
              <ul>
                {v.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))
        )}
        {total > LATEST && (
          <Button variant="secondary" onClick={() => setShowAll((all) => !all)}>
            {showAll ? 'Show fewer' : `Show all ${total} changes`}
          </Button>
        )}
      </Card>

      <Card title="Tell us what you think">
        <p>
          Need help? Email <TextLink href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</TextLink>
        </p>
        <ul className="link-tiles">
          <li>
            <LinkTile
              to="/feedback?kind=bug"
              icon={<BugIcon />}
              title="Report a bug"
              description="Something broken or wrong"
            />
          </li>
          <li>
            <LinkTile
              to="/feedback?kind=idea"
              icon={<IdeaIcon />}
              title="Send an idea"
              description="Something you'd like us to add"
            />
          </li>
        </ul>
      </Card>

      <Card title="Policies">
        <ul className="link-tiles">
          {policies.map((p) => (
            <li key={p.name}>
              <LinkTile to={`/legal/${p.name}`} icon={<DocumentIcon />} title={p.title} />
            </li>
          ))}
          <li>
            <LinkTile to="/legal" icon={<ShieldIcon />} title="All policies" />
          </li>
        </ul>
      </Card>

      <Card title="Content credits">
        {/* Decision 0013: the OGL v3.0 default attribution, word for word, for quoted DfE text. */}
        <p>
          Contains public sector information licensed under the{' '}
          <TextLink href={OGL_URL} newTab>
            Open Government Licence v3.0
          </TextLink>
          .
        </p>
        <p className="secondary-text">
          Exam board specifications are referred to by section number only. Their text is not
          copied.
        </p>
      </Card>

      <Card title="Open-source licences">
        <p className="secondary-text">RevisionDen is built with these open-source packages.</p>
        <ul className="about__licences">
          {info.licences.map((l) => (
            <li key={l.name}>
              {l.name} {l.version} <span className="secondary-text">({l.licence})</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
