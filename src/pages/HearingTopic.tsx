import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { External, safeHref } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { date } from '../lib/format';
import {
  HEARING_STATUS_LABELS,
  getHearingTopic,
  getTranscript,
  type TranscriptSegment,
} from '../lib/hearings';

export default function HearingTopic() {
  const { videoId = '', topicIndex = '' } = useParams({ strict: false });
  const index = Number(topicIndex);
  const [transcript, setTranscript] = useState<TranscriptSegment[] | null>(null);
  const [transcriptLoading, setTranscriptLoading] = useState(false);
  const [transcriptError, setTranscriptError] = useState<string | null>(null);

  // A different topic starts with no transcript loaded. The generation
  // counter also discards any in-flight fetch for the previous topic.
  const transcriptGenRef = useRef(0);
  useEffect(() => {
    transcriptGenRef.current += 1;
    setTranscript(null);
    setTranscriptLoading(false);
    setTranscriptError(null);
  }, [videoId, index]);

  const query = useQuery({
    queryKey: ['hearing-topic', videoId, index],
    queryFn: () => getHearingTopic(videoId, index),
    enabled: videoId !== '' && Number.isInteger(index) && index >= 0,
  });

  const topic = query.data;

  const loadTranscript = async () => {
    if (transcript || transcriptLoading || !topic) return;
    const generation = transcriptGenRef.current;
    setTranscriptLoading(true);
    setTranscriptError(null);
    try {
      const from = topic.firstSeconds ?? 0;
      const segments = await getTranscript(videoId, from, from + 600);
      if (transcriptGenRef.current !== generation) return;
      setTranscript(segments);
    } catch (e) {
      if (transcriptGenRef.current !== generation) return;
      setTranscriptError(e instanceof Error ? e.message : 'Transcript unavailable right now.');
    } finally {
      if (transcriptGenRef.current === generation) setTranscriptLoading(false);
    }
  };

  if (!Number.isInteger(index) || index < 0) {
    return (
      <main className="page main">
        <p className="crumbs">
          <Link to="/hearings">← All hearing matches</Link>
        </p>
        <p className="state">This hearing topic does not exist.</p>
      </main>
    );
  }

  return (
    <main className="page main">
      <p className="crumbs">
        <Link to="/hearings">← All hearing matches</Link>
      </p>
      {query.isLoading && <p className="state">Loading hearing topic…</p>}
      {query.error && (
        (query.error as { status?: number })?.status === 404 ? (
          <p className="state">This hearing topic does not exist. <Link to="/hearings">Back to hearing matches →</Link></p>
        ) : (
        <div className="state" role="alert">
          <p>
            <strong>Hearing topic unavailable right now.</strong>{' '}
            {query.error instanceof Error ? query.error.message : 'Something went wrong.'}
          </p>
          <button type="button" className="button button-primary" onClick={() => void query.refetch()}>
            Try again
          </button>
        </div>
        )
      )}
      {topic && (
        <>
          <PageHead
            eyebrow={
              <>
                FY 2027<span className="sep">·</span>House budget hearings
                {topic.agency && <><span className="sep">·</span>{topic.agency}</>}
                {topic.date && <><span className="sep">·</span>{date(topic.date)}</>}
              </>
            }
            title={topic.topic}
          >
            <p>
              {HEARING_STATUS_LABELS[topic.status] ?? topic.status} · {topic.momentCount} moments
              in the record. Buod ng deliberation record ng BetterGov — hindi ito eksaktong
              transcript; i-verify ang mga sinabi sa video sa timestamps.
            </p>
          </PageHead>

          {/^[\w-]{6,20}$/.test(videoId) && (
            <section className="section" aria-labelledby="panoorin">
              <h2 id="panoorin" className="section-h">Panoorin ang hearing</h2>
              <p className="muted">
                Kung may mali sa spelling o sa buod ng transcript, pakinggan dito ang aktwal
                na audio at video. Nagsisimula ang player sa simula ng topic na ito.
              </p>
              <iframe
                className="hearing-video"
                src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0${
                  topic.firstSeconds != null ? `&start=${topic.firstSeconds}` : ''
                }`}
                title={`FY2027 budget hearing video — ${topic.topic}`}
                loading="lazy"
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
              <p className="muted">
                <a
                  href={`https://www.youtube.com/watch?v=${videoId}${
                    topic.firstSeconds != null ? `&t=${topic.firstSeconds}s` : ''
                  }`}
                  target="_blank"
                  rel="noopener"
                >
                  Open on YouTube ↗
                </a>
              </p>
            </section>
          )}

          <section className="section" aria-labelledby="sa-madaling-salita">
            <h2 id="sa-madaling-salita" className="section-h">Sa madaling salita</h2>
            {topic.summary && <p>{topic.summary}</p>}
            {topic.question && (
              <>
                <h3 className="sub-h">Ano ang tinanong ng Komite</h3>
                <p>{topic.question}</p>
              </>
            )}
            {topic.agencyPosition && (
              <>
                <h3 className="sub-h">Sagot ng ahensya</h3>
                <p>{topic.agencyPosition}</p>
              </>
            )}
            {topic.outcome && (
              <>
                <h3 className="sub-h">Paano ito natapos</h3>
                <p>{topic.outcome}</p>
              </>
            )}
          </section>

          {topic.positions.length > 0 && (
            <section className="section" aria-labelledby="posisyon">
              <h2 id="posisyon" className="section-h">Posisyon ng bawat isa</h2>
              <ul className="flags">
                {topic.positions.map((p) => (
                  <li key={p.who}>
                    <strong>{p.who}:</strong> {p.position}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {topic.figures.length > 0 && (
            <section className="section" aria-labelledby="mga-numero">
              <h2 id="mga-numero" className="section-h">Mga numerong binanggit</h2>
              <p className="muted">Amounts as spoken in the hearing; verify against the video.</p>
              <ul className="flags">
                {topic.figures.map((f, i) => (
                  <li key={i}>
                    {f.what} — <strong>{f.amount_text}</strong> ({f.speaker},{' '}
                    {safeHref(f.url) ? <a href={f.url} target="_blank" rel="noopener">{f.timestamp} ↗</a> : <span className="muted">{f.timestamp}</span>})
                  </li>
                ))}
              </ul>
            </section>
          )}

          {topic.actions.length > 0 && (
            <section className="section" aria-labelledby="mga-aksyon">
              <h2 id="mga-aksyon" className="section-h">Mga aksyon at pangako</h2>
              <ul className="flags">
                {topic.actions.map((a, i) => (
                  <li key={i}>
                    {a.action} <span className="muted">({a.who} ·{' '}
                      {safeHref(a.url) ? <a href={a.url} target="_blank" rel="noopener">{a.timestamp} ↗</a> : <span>{a.timestamp}</span>})</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="section" aria-labelledby="usapan">
            <h2 id="usapan" className="section-h">Usapan, ayon sa pagkakasunod</h2>
            <p className="muted">
              Buod ng sinabi ng bawat isa mula sa speaker-labelled thread ng BetterGov hearing
              records — hindi ito verbatim transcript. Ang timestamps ay nagbubukas ng video sa
              YouTube sa moment na iyon.
            </p>
            {topic.thread.map((m, i) => {
              const prev = topic.thread[i - 1];
              const newSpeaker = !prev || prev.speaker !== m.speaker || prev.side !== m.side;
              return (
                <div key={`${m.seconds}-${i}`}>
                  {newSpeaker && (
                    <h3 className="sub-h">
                      {m.speaker} <span className="muted">({m.side})</span>
                    </h3>
                  )}
                  <p>
                    {m.said}{' '}
                    {safeHref(m.url) ? (
                      <a href={m.url} target="_blank" rel="noopener" className="muted">
                        {m.timestamp} ↗
                      </a>
                    ) : (
                      <span className="muted">{m.timestamp}</span>
                    )}
                  </p>
                </div>
              );
            })}
          </section>

          <section className="section" aria-labelledby="raw-transcript">
            <h2 id="raw-transcript" className="section-h">Raw transcript (machine-made)</h2>
            <p className="muted">
              Verbatim machine transcript with diarization codes (S0, S1…) — speaker names are
              not identified here; the named thread above is the attributed record. Taglish is
              preserved as heard.
            </p>
            <details
              key={`${videoId}:${index}`}
              onToggle={(e) => {
                if ((e.currentTarget as HTMLDetailsElement).open) void loadTranscript();
              }}
            >
              <summary>Basahin ang raw transcript sa bahaging ito</summary>
              {transcriptLoading && <p className="state">Loading transcript…</p>}
              {transcriptError && (
                <p className="state" role="alert">
                  {transcriptError}{' '}
                  <button type="button" className="button" onClick={() => void loadTranscript()}>
                    Try again
                  </button>
                </p>
              )}
              {transcript &&
                (transcript.length === 0 ? (
                  <p className="state">No transcript segments in this window.</p>
                ) : (
                  <div>
                    {transcript.map((s, i) => (
                      <p key={`${s.seconds}-${i}`}>
                        <span className="muted">
                          [{s.speaker} · {s.timestamp}]<br />
                        </span>
                        {s.text}
                      </p>
                    ))}
                  </div>
                ))}
            </details>
          </section>

          <p>
            <External href={topic.url}>Open this topic in the full hearing record</External>
          </p>
        </>
      )}
    </main>
  );
}
