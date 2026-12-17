import {
  getPrismaClient,
  listFlowScopeUserRoleAssignments,
  listJiraConnections,
  listFlowScopes,
  listWorkspaceUsers,
} from '@agile-tools/db';
import { getConfig, JiraRateStateSchema } from '@agile-tools/shared';
import { getWorkspaceContext } from '@/server/auth';
import { mapConnection } from '@/app/api/v1/admin/jira-connections/_lib';
import { mapFlowScopeOwner, mapScope } from '@/app/api/v1/admin/scopes/_lib';
import { JiraCloudConnectButton } from '@/components/admin/jira-cloud-connect-button';
import { JiraConnectionForm, ValidateConnectionButton } from '@/components/admin/jira-connection-form';
import { FlowScopeForm } from '@/components/admin/flow-scope-form';
import { FlowScopeOwnerForm } from '@/components/admin/flow-scope-owner-form';
import { AuthRequiredPanel } from '@/components/app/auth-required-panel';
import { Breadcrumbs } from '@/components/app/breadcrumbs';
import { getMissingAtlassianOAuthConfig } from '@/server/atlassian-oauth';
import { getHostedBudgetWarnings } from '@/server/hosted-policy';
import { redirect } from 'next/navigation';
import {
  codeStyle,
  eyebrowStyle,
  heroCardStyle,
  heroCopyStyle,
  heroTitleStyle,
  itemCardStyle,
  linkStyle,
  listStyle,
  pageShellStyle,
  sectionCardStyle,
  sectionCopyStyle,
  sectionHeaderRowStyle,
  sectionStackStyle,
  sectionTitleStyle,
  statCardStyle,
  statGridStyle,
  statLabelStyle,
  statValueStyle,
  tonePillStyle,
  palette,
} from '@/components/app/chrome';

export const dynamic = 'force-dynamic';

export default async function AdminJiraPage() {
  const config = getConfig();
  const hostedCloudOnly = config.JIRA_CONNECTION_POLICY === 'cloud_oauth_only';
  const ctx = await getWorkspaceContext();

  if (!ctx) {
    if (config.AUTH_PROVIDER === 'oidc' && config.OIDC_AUTO_LOGIN === 'true') {
      redirect('/api/oidc/login?next=%2Fadmin%2Fjira');
    }
    if (hostedCloudOnly) {
      return (
        <main id="main" style={pageShellStyle}>
          <Breadcrumbs items={[{ label: 'Jira Setup' }]} />
          <section style={sectionCardStyle}>
            <p style={eyebrowStyle}>Hosted Setup</p>
            <h1 style={{ ...heroTitleStyle, fontSize: '2rem' }}>Workspace onboarding required</h1>
            <p style={heroCopyStyle}>Select a Clerk organization and create a hosted workspace before connecting Jira Cloud.</p>
            <a href="/onboarding" style={{ ...linkStyle, display: 'inline-flex', marginTop: '1rem' }}>
              Open onboarding
            </a>
          </section>
        </main>
      );
    }

    return (
      <AuthRequiredPanel
        title="Jira setup requires a workspace session"
        description="The admin area is guarded by the workspace session cookie. For local hosting you can create a local admin session and continue directly into the setup flow."
        adminNextPath="/admin/jira"
        showDemoBootstrap={false}
      />
    );
  }

  if (ctx.role !== 'admin') {
      return (
        <main id="main" style={pageShellStyle}>
          <Breadcrumbs items={[{ label: 'Jira Setup' }]} />
          <section style={sectionCardStyle}>
          <p style={{ ...eyebrowStyle, color: palette.danger }}>Access Control</p>
          <h1 style={{ ...heroTitleStyle, fontSize: '2rem' }}>Administrator access required</h1>
          <p style={heroCopyStyle}>This workspace page is limited to administrators because it can modify Jira connections and scope configuration.</p>
        </section>
      </main>
    );
  }

  const db = getPrismaClient();
  const [connections, scopes, workspaceUsers] = await Promise.all([
    listJiraConnections(db, ctx.workspaceId),
    listFlowScopes(db, ctx.workspaceId),
    listWorkspaceUsers(db, ctx.workspaceId),
  ]);
  const [rateRows, requestDays] = await Promise.all([
    db.jiraRateLimitState.findMany({ where: { connection: { workspaceId: ctx.workspaceId } } }),
    db.jiraRequestDay.findMany({ where: { connection: { workspaceId: ctx.workspaceId }, day: new Date(new Date().toISOString().slice(0, 10)) } }),
  ]);
  const rates = new Map(rateRows.map((row) => [row.connectionId, JiraRateStateSchema.parse(row.state)]));
  const hostedWarnings = hostedCloudOnly ? await getHostedBudgetWarnings() : [];
  const missingAtlassianOAuthConfig = hostedCloudOnly ? getMissingAtlassianOAuthConfig() : [];
  const jiraCloudDisabledReason =
    missingAtlassianOAuthConfig.length > 0
      ? 'Atlassian OAuth is not configured for this deployment yet.'
      : undefined;
  const scopeIntervalProps = hostedCloudOnly
    ? {
        syncIntervalMin: config.HOSTED_BETA_MIN_SCHEDULED_SYNC_INTERVAL_MINUTES,
        syncIntervalMax: config.HOSTED_BETA_MIN_SCHEDULED_SYNC_INTERVAL_MINUTES,
        syncIntervalDefault: config.HOSTED_BETA_MIN_SCHEDULED_SYNC_INTERVAL_MINUTES,
        syncIntervalHelpText: `Hosted beta schedules each scope at most once every ${config.HOSTED_BETA_MIN_SCHEDULED_SYNC_INTERVAL_MINUTES} minutes.`,
      }
    : { syncIntervalDefault: config.DEFAULT_SYNC_INTERVAL_MINUTES };

  const connectionSummaries = connections.map(mapConnection);
  const jiraBaseUrlByConnectionId = new Map(
    connections.map((connection) => [connection.id, connection.siteUrl ?? connection.baseUrl]),
  );
  const ownerAssignmentsByScopeId = new Map(
    await Promise.all(
      scopes.map(async (scope) => [
        scope.id,
        (await listFlowScopeUserRoleAssignments(db, ctx.workspaceId, scope.id, 'owner')).map(mapFlowScopeOwner),
      ] as const),
    ),
  );
  const workspaceUserSummaries = workspaceUsers.map((user) => ({
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
  }));
  const scopeSummaries = scopes.map((scope) => {
    const jiraBaseUrl = jiraBaseUrlByConnectionId.get(scope.connectionId);
    const owners = ownerAssignmentsByScopeId.get(scope.id) ?? [];
    return mapScope(scope, {
      ...(jiraBaseUrl ? { jiraBaseUrl } : {}),
      owners,
    });
  });

  const connectionTone = (status: string) => {
    if (status === 'healthy') return 'positive';
    if (status === 'stale') return 'warning';
    if (status === 'unhealthy') return 'danger';
    if (status === 'validating') return 'info';
    return 'neutral';
  };

  const scopeTone = (status: string) => {
    if (status === 'active') return 'positive';
    if (status === 'paused') return 'warning';
    if (status === 'needs_attention') return 'danger';
    return 'neutral';
  };

  return (
    <main id="main" style={pageShellStyle}>
      <Breadcrumbs items={[{ label: 'Jira Setup' }]} />
      <section style={heroCardStyle}>
        <p style={eyebrowStyle}>Workspace Admin</p>
        <h1 style={heroTitleStyle}>Jira setup</h1>
        <p style={heroCopyStyle}>
          {hostedCloudOnly
            ? 'Connect Jira Cloud with Atlassian OAuth, then create the flow scope that feeds analytics and forecasting.'
            : 'Manage Jira connections, validate access, and create, edit, or delete the flow scopes that feed analytics and forecasting.'}
        </p>
        <div style={statGridStyle}>
          <article style={statCardStyle}>
            <p style={statLabelStyle}>Connections</p>
            <p style={statValueStyle}>{connectionSummaries.length}</p>
          </article>
          <article style={statCardStyle}>
            <p style={statLabelStyle}>Flow Scopes</p>
            <p style={statValueStyle}>{scopeSummaries.length}</p>
          </article>
          <article style={statCardStyle}>
            <p style={statLabelStyle}>Workspace</p>
            <p style={{ ...statValueStyle, fontSize: '1rem' }}>
              <span style={codeStyle}>{ctx.workspaceId}</span>
            </p>
          </article>
        </div>
      </section>

      <div style={sectionStackStyle}>
        {hostedWarnings.length > 0 && (
          <section style={sectionCardStyle}>
            <h2 style={sectionTitleStyle}>Hosted beta budget</h2>
            <ul style={listStyle}>
              {hostedWarnings.map((warning) => (
                <li key={`${warning.code}-${warning.message}`} style={itemCardStyle}>
                  <span style={tonePillStyle(warning.code === 'HOSTED_BUDGET_BLOCKED' ? 'danger' : 'warning')}>
                    {warning.code}
                  </span>
                  <p style={{ ...sectionCopyStyle, marginTop: '0.5rem' }}>{warning.message}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section style={sectionCardStyle}>
          <div style={sectionHeaderRowStyle}>
            <div>
              <h2 style={sectionTitleStyle}>Connections</h2>
              <p style={sectionCopyStyle}>
                {hostedCloudOnly
                  ? 'Hosted beta uses Atlassian OAuth for Jira Cloud connections.'
                  : 'Each connection stores the Jira base URL and PAT used for discovery and sync.'}
              </p>
            </div>
          </div>
        {connectionSummaries.length === 0 ? (
          <p style={sectionCopyStyle}>No Jira connections configured yet.</p>
        ) : (
          <ul style={listStyle}>
            {connectionSummaries.map((conn) => (
              <li
                key={conn.id}
                style={itemCardStyle}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  <div>
                    <strong style={{ display: 'block', fontSize: '1rem', color: palette.ink }}>
                      {conn.displayName ?? conn.baseUrl}
                    </strong>
                    <p style={{ margin: '0.45rem 0 0', color: palette.muted, fontSize: '0.92rem' }}>
                      {conn.siteUrl ?? conn.baseUrl}
                    </p>
                  </div>
                  <span style={tonePillStyle(connectionTone(conn.healthStatus))}>{conn.healthStatus}</span>
                </div>
                <p style={sectionCopyStyle}>
                  Observed bucket: {rates.get(conn.id)?.observedAt ? rates.get(conn.id)?.limit : 'Not observed'} · Remaining: {rates.get(conn.id)?.observedRemaining ?? 'Not observed'}
                  {rates.get(conn.id)?.observedAt ? ' · Last observed ' + new Date(rates.get(conn.id)!.observedAt).toISOString() : ''}
                </p>
                {conn.lastErrorCode && (
                  <p style={{ margin: '0.75rem 0 0', color: palette.warning, fontSize: '0.84rem' }}>
                    Last error: <span style={codeStyle}>{conn.lastErrorCode}</span>
                  </p>
                )}
                <div style={{ marginTop: '0.5rem' }}>
                  <ValidateConnectionButton connectionId={conn.id} />
                </div>
                {!hostedCloudOnly && (
                  <JiraConnectionForm
                    key={`connection-${conn.id}-${conn.baseUrl}-${conn.displayName ?? ''}-${conn.healthStatus}`}
                    initialConnection={conn}
                  />
                )}
              </li>
            ))}
          </ul>
        )}

        {hostedCloudOnly ? (
          <JiraCloudConnectButton disabledReason={jiraCloudDisabledReason} />
        ) : (
          <JiraConnectionForm />
        )}
        </section>

        <section style={sectionCardStyle}>
          <div style={sectionHeaderRowStyle}>
            <div>
              <h2 style={sectionTitleStyle}>Flow scopes</h2>
              <p style={sectionCopyStyle}>Scopes define the board, issue types, start states, and done states used to build projections.</p>
            </div>
          </div>
        {scopeSummaries.length === 0 ? (
          <p style={sectionCopyStyle}>No flow scopes configured yet.</p>
        ) : (
          <ul style={listStyle}>
            {scopeSummaries.map((scope) => (
              <li
                key={scope.id}
                style={{ ...itemCardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}
              >
                <div>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong style={{ color: palette.ink }}>{scope.boardName ?? `Board ${scope.boardId}`}</strong>
                    <span style={tonePillStyle(scopeTone(scope.status))}>{scope.status}</span>
                  </div>
                  <p style={{ margin: '0.45rem 0 0', color: palette.muted, fontSize: '0.92rem' }}>
                    Board {scope.boardId} · every {scope.syncIntervalMinutes} minutes · {requestDays.filter((row) => row.scopeId === scope.id).reduce((sum, row) => sum + row.requests, 0)} Jira requests today (UTC)
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <a href={`/scopes/${scope.id}`} style={linkStyle}>
                    View →
                  </a>
                  {scope.jiraDashboardUrl && (
                    <a
                      href={scope.jiraDashboardUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={linkStyle}
                    >
                      Jira dashboard ↗
                    </a>
                  )}
                </div>
                {scopes.find((item) => item.id === scope.id)?.lastSyncError && (
                  <p style={{ color: palette.warning }}>{scopes.find((item) => item.id === scope.id)?.lastSyncError} Fix Jira access or the board selection, then save this scope to resume.</p>
                )}
                <div style={{ width: '100%' }}>
                  <div style={{ marginTop: '0.75rem' }}>
                    <FlowScopeOwnerForm
                      scopeId={scope.id}
                      owners={scope.owners ?? []}
                      workspaceUsers={workspaceUserSummaries}
                    />
                  </div>
                  <FlowScopeForm
                    key={`scope-${scope.id}-${scope.connectionId}-${scope.boardId}-${scope.timezone}-${scope.syncIntervalMinutes}`}
                    connections={connectionSummaries}
                    initialScope={scope}
                    {...scopeIntervalProps}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}

        {connectionSummaries.length > 0 && (
          <FlowScopeForm connections={connectionSummaries} {...scopeIntervalProps} />
        )}
        {connectionSummaries.length === 0 && (
          <p style={sectionCopyStyle}>
            Add a Jira connection before creating a flow scope.
          </p>
        )}
        </section>
      </div>
    </main>
  );
}
