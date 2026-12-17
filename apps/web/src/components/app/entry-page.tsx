import { SignInButton, SignUpButton } from '@clerk/nextjs';
import Link from 'next/link';
import { DEFAULT_SAMPLE_WINDOW_DAYS } from '@agile-tools/shared';
import { getDemoPreview, getLocalDemoDefaultPath } from '@/server/dev-demo';
import { getLocalAdminDefaultPath, isLocalAdminBootstrapAvailable } from '@/server/local-bootstrap';
import { LocalBootstrapForm } from './demo-bootstrap-form';
import { BoardPreview } from './board-preview';
import './entry-page.css';

interface EntryPageProps {
  hosted: boolean;
  sso: boolean;
  demoEnabled: boolean;
}

export function EntryPage({ hosted, sso, demoEnabled }: EntryPageProps) {
  const local = !hosted && !sso;
  const demoPath = getLocalDemoDefaultPath();
  const adminEnabled = isLocalAdminBootstrapAvailable();

  return (
    <main id="main">
      <section className="hero hero--triptych" data-enter aria-labelledby="entry-title">
        <div className="wrap">
          <div className="hero-text hero__grid">
            <div className="hero__copy">
              <h1 id="entry-title">Kanban analytics for Jira teams</h1>
              <p className="hero__lead">
                Find stalled stories and forecast delivery dates from the last {DEFAULT_SAMPLE_WINDOW_DAYS} days of work.
              </p>
            </div>

            <BoardPreview {...getDemoPreview()} />

            <div className="hero__cta">
              {hosted ? (
                <>
                  <SignInButton><button className="btn btn--primary" type="button">Sign in</button></SignInButton>
                  <SignUpButton><button className="btn btn--secondary" type="button">Create account</button></SignUpButton>
                  <Link href="/onboarding">Set up a workspace</Link>
                </>
              ) : sso ? (
                <a href="/api/oidc/login" className="btn btn--primary">Sign in with SSO</a>
              ) : (
                <>
                  {demoEnabled && (
                    <LocalBootstrapForm className="btn btn--primary" label="Open demo board" nextPath={demoPath} />
                  )}
                  {adminEnabled && (
                    <LocalBootstrapForm
                      className={demoEnabled ? 'btn btn--secondary' : 'btn btn--primary'}
                      label="Set up Jira as admin"
                      nextPath={getLocalAdminDefaultPath()}
                      mode="admin"
                    />
                  )}
                  {!demoEnabled && !adminEnabled && (
                    <Link href="/admin/jira" className="btn btn--primary">Open Jira setup</Link>
                  )}
                </>
              )}
            </div>
          </div>

          {local && demoEnabled && (
            <nav className="entry-shortcuts" aria-label="Local workspace">
              <span>Local workspace</span>
              <Link href="/admin/jira">Jira setup</Link>
              <Link href={demoPath}>Scope analytics</Link>
              <Link href={`${demoPath}/forecast`}>Forecast</Link>
            </nav>
          )}
        </div>
      </section>
    </main>
  );
}
