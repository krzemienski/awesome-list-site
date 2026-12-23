import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface Period {
  recent: boolean;
  automated: boolean;
}
interface Report<T> {
  comparison: { end: string; rows: (Period & T)[] };
}

function range(end: string, startDays: number) {
  const date = (days: number) => new Date(Date.parse(end) - days * 86400000).toISOString().slice(0, 10);
  return `${date(startDays)} – ${date(startDays - 13)}`;
}

export function AudienceReport() {
  const traffic = useQuery<Report<{ documents: number; errors: number; days: number }>>({
    queryKey: ['/api/admin/traffic'],
  });
  const usage = useQuery<Report<{ signups: number; submissions: number }>>({
    queryKey: ['/api/admin/usage'],
  });
  const visits = traffic.data?.comparison;
  const conversions = usage.data?.comparison;
  if (traffic.isError || usage.isError || visits?.end && conversions?.end && visits.end !== conversions.end) {
    return <p role="alert">Could not load matching reporting periods. <Button variant="outline" onClick={() => {
      void traffic.refetch();
      void usage.refetch();
    }}>Try again</Button></p>;
  }
  if (!visits || !conversions) return <p role="status">Loading traffic and conversions…</p>;
  return <Card>
    <CardHeader>
      <CardTitle>Traffic and conversions</CardTitle>
      <p className="text-sm text-muted-foreground">Two complete 14-day periods, UTC. Counts are estimates, not unique visitors or conversion rates.</p>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid gap-5 lg:grid-cols-2">
        {[false, true].map(automated => <div key={String(automated)}>
          <h3 className="font-semibold">{automated ? 'Likely automation and tests' : 'Likely people, plus unmarked bots'}</h3>
          <table className="w-full text-sm tabular-nums">
            <thead><tr className="text-right"><th scope="col" className="text-left">Activity</th><th scope="col">Previous</th><th scope="col">Latest</th></tr></thead>
            <tbody>{(['documents', 'errors', 'signups', 'submissions'] as const).map(metric =>
              <tr key={metric} className="border-b text-right">
                <th scope="row" className="py-2 font-normal text-left">{{ documents: 'Page requests', errors: '4xx / 5xx', signups: 'Sign-ups', submissions: 'Submissions' }[metric]}</th>
                {[false, true].map(recent => {
                  const matches = (row: Period) => row.automated === automated && row.recent === recent;
                  const count = metric === 'documents' || metric === 'errors'
                    ? visits.rows.find(matches)?.[metric] : conversions.rows.find(matches)?.[metric];
                  return <td key={String(recent)}>{(count ?? 0).toLocaleString()}</td>;
                })}
              </tr>)}</tbody>
          </table>
        </div>)}
      </div>
      <p className="text-sm">Previous: {range(visits.end, 28)}. Latest: {range(visits.end, 14)}.</p>
      {(visits.rows.length < 4 || visits.rows.some(row => row.days < 14)) && <p role="status">Some days have no records in at least one group. Counts may be incomplete.</p>}
      <p className="text-sm text-muted-foreground">Page requests and errors use crawler, headless, empty user-agent or QA markers. Sign-ups and submissions use QA accounts, test email patterns and the two observed bulk sender domains (thereisnomoat.fyi and 546899.xyz). Everything else counts as likely people. The server cannot see screen size, so bots that look like ordinary browsers are still in that group, and shared domains can include real contributors.</p>
      <p className="text-sm text-muted-foreground">Visitor analytics can separate more of them. It marks three desktop screen sizes that no active visitor has used (Windows 1280 × 1200, Mac 1366 × 1366, Linux 1280 × 1280) as likely automation, and desktop systems with phone-sized screens as uncertain. Use those counts for visitors.</p>
    </CardContent>
  </Card>;
}
