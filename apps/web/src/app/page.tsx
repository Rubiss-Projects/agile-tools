import Link from 'next/link';
import { getPrismaClient, listFlowScopes, listJiraConnections } from '@agile-tools/db';
import { getAuthProvider, isHostedModeFromEnv } from '@agile-tools/shared';
import { getWorkspaceContext } from '@/server/auth';
import { getLocalDemoDefaultPath, isLocalDemoEnabled } from '@/server/dev-demo';
import { LocalBootstrapForm } from '@/components/app/demo-bootstrap-form';
import { EntryPage } from '@/components/app/entry-page';
import { ScopeDirectory, type HomeScopeSummary } from '@/components/app/scope-directory';
import { buildJiraBoardUrl } from '@/lib/jira-links';
import { getAppBranding } from '@/server/branding';
import {
  buttonStyle,
  codeStyle,
  eyebrowStyle,
  heroCardStyle,
  heroCopyStyle,
  heroTitleStyle,
  pageShellStyle,
  sectionCardStyle,
  statCardStyle,
  statGridStyle,
  statLabelStyle,
  statValueStyle,
} from '@/components/app/chrome';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const branding = getAppBranding();
  const authProvider = getAuthProvider();
  const hosted = isHostedModeFromEnv();
  const ctx = await getWorkspaceContext();
  const demoEnabled = isLocalDemoEnabled();

  if (!ctx) {
    return <EntryPage hosted={hosted} sso={authProvider === 'oidc'} demoEnabled={demoEnabled} />;
  }

  const db = getPrismaClient();
  const [workspace, connections, scopes] = await Promise.all([
    db.workspace.findUnique({
      where: { id: ctx.workspaceId },
      select: { name: true, defaultTimezone: true },
    }),
    listJiraConnections(db, ctx.workspaceId),
    listFlowScopes(db, ctx.workspaceId),
  ]);
  const jiraBaseUrlByConnectionId = new Map(
    connections.map((connection) => [connection.id, connection.siteUrl ?? connection.baseUrl]),
  );
  const scopeSummaries: HomeScopeSummary[] = scopes.map((scope) => {
    const jiraBaseUrl = jiraBaseUrlByConnectionId.get(scope.connectionId);

    return {
      id: scope.id,
      boardId: scope.boardId,
      boardName: scope.boardName,
      timezone: scope.timezone,
      includedIssueTypeNames: scope.includedIssueTypeNames,
      syncIntervalMinutes: scope.syncIntervalMinutes,
      status: scope.status,
      jiraDashboardUrl: jiraBaseUrl ? buildJiraBoardUrl(jiraBaseUrl, scope.boardId) : null,
    };
  });

  return (
    <main id="main" style={{ ...pageShellStyle, maxWidth: '1040px' }}>
      <section style={heroCardStyle}>
        <p style={eyebrowStyle}>
          Workspace Home
        </p>
        <h1 style={heroTitleStyle}>
          {workspace?.name ?? branding.name}
        </h1>
        <p style={heroCopyStyle}>
          Signed in as {ctx.role} · <span style={codeStyle}>{ctx.workspaceId}</span>
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.25rem' }}>
          {ctx.role === 'admin' && (
            <Link
              href="/admin/jira"
              style={{
                ...buttonStyle('primary'),
                display: 'inline-flex',
                alignItems: 'center',
                textDecoration: 'none',
              }}
            >
              Open Jira setup
            </Link>
          )}
          {demoEnabled && (
            <LocalBootstrapForm
              label="Reset local demo data"
              nextPath={getLocalDemoDefaultPath()}
              mode="demo"
              variant="secondary"
            />
          )}
          {authProvider === 'oidc' && (
            <form action="/api/oidc/logout" method="post" style={{ margin: 0 }}>
              <button type="submit" style={buttonStyle('secondary')}>
                Sign out
              </button>
            </form>
          )}
        </div>
      </section>

      <section style={statGridStyle}>
        <article style={statCardStyle}>
          <p style={statLabelStyle}>Connections</p>
          <p style={statValueStyle}>{connections.length}</p>
        </article>
        <article style={statCardStyle}>
          <p style={statLabelStyle}>Scopes</p>
          <p style={statValueStyle}>{scopes.length}</p>
        </article>
        <article style={statCardStyle}>
          <p style={statLabelStyle}>Timezone</p>
          <p style={{ ...statValueStyle, fontSize: '1.2rem' }}>{workspace?.defaultTimezone ?? 'Unknown'}</p>
        </article>
      </section>

      <section style={{ ...sectionCardStyle, marginTop: '1.5rem' }}>
        <ScopeDirectory workspaceId={ctx.workspaceId} scopes={scopeSummaries} />
      </section>
    </main>
  );
}
