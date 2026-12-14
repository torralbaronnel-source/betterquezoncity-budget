/**
 * /hearings/$videoId — one hearing video: its record header and every
 * deliberation topic, from the Budget API (/hearings/{id} and
 * /hearings/{id}/topics). Each topic opens its minute page with the
 * timestamped thread and the video embedded at that moment.
 */
import { useSuspenseQuery } from '@tanstack/react-query';
import { Link, useParams } from '@tanstack/react-router';
import { External } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { date } from '../lib/format';
import {
  HEARING_STATUS_LABELS,
  hearingVideoQueryOptions,
} from '../lib/hearings';

export default function HearingVideoPage() {
  const { videoId } = useParams({ strict: false }) as { videoId: string };
  // Suspense (not useQuery): the route loader fetches this record during
  // SSR and on navigation, SSR/client suspend identically, so hydration
  // matches. A 404 video id is thrown as notFound() by the loader; other
  // failures surface through the root error component.
  const query = useSuspenseQuery(hearingVideoQueryOptions(videoId));

  const { video, topics } = query.data;
  const hours = video.durationSeconds ? `${Math.floor(video.durationSeconds / 3600)}h ${Math.floor((video.durationSeconds % 3600) / 60)}m` : null;

  return (
    <main className="page main">
      <p className="crumbs">
        <Link to="/hearings">Hearings</Link> <span aria-hidden="true">→</span> {video.agency}
      </p>
      <PageHead
        eyebrow={
          <>
            Budget hearing<span className="sep">·</span>
            {video.agency}
            {video.date ? (
              <>
                <span className="sep">·</span>
                {date(video.date)}
              </>
            ) : null}
            {hours ? (
              <>
                <span className="sep">·</span>
                {hours}
              </>
            ) : null}
          </>
        }
        title={video.title}
      >
        <p>
          {video.topicCount} deliberation topics, built from the transcript: the question at issue, who said what and
          when, the agency’s position, figures as spoken, and where each item landed. Transcripts are machine-made —
          treat names and figures as leads to verify against the video.
        </p>
      </PageHead>

      <p className="small" style={{ marginBottom: '1.5rem' }}>
        <External href={video.youtubeUrl}>Watch on YouTube</External> · <External href={video.pageUrl}>Full record on budget.bettergov.ph</External>
      </p>

      <div className="ogrid">
        {topics.map((t) => (
          <article className="ocard" key={t.index}>
            <p className="label">
              Topic {t.index + 1} · {HEARING_STATUS_LABELS[t.status] ?? t.status}
            </p>
            <h3>
              <Link to={`/hearings/${videoId}/${t.index}`}>{t.topic}</Link>
            </h3>
            <p>{t.summary.slice(0, 320)}{t.summary.length > 320 ? '…' : ''}</p>
          </article>
        ))}
      </div>
      {topics.length === 0 && <p className="state">This hearing has no topic records yet.</p>}
    </main>
  );
}
