import { queryOptions } from '@tanstack/react-query';

import { budgetClient } from './queries';

/**
 * House budget hearings deliberation records (FY2027 season), via the
 * Budget API's hearings search. Transcripts are machine-made: names and
 * figures are as heard, every moment carries a timestamped video link —
 * treat matches as leads to verify, not findings.
 */
export interface HearingMoment {
  timestamp: string;
  speaker: string;
  said: string;
  url: string;
}

export interface HearingMatch {
  videoId: string;
  title: string;
  agency: string;
  date: string | null;
  pageUrl: string;
  topicIndex: number;
  topicTitle: string;
  status: string;
  summary: string;
  moments: HearingMoment[];
}

interface RawHearingSearch {
  data: {
    hearing: {
      video_id: string;
      title: string;
      agency: string;
      hearing_date: string | null;
      page_url: string;
    };
    topic: { index: number; topic: string; status: string; summary: string; url?: string };
    matching_moments?: {
      timestamp: string;
      speaker: string;
      said: string;
      url: string;
    }[];
  }[];
}

export interface HearingThreadMoment {
  seconds: number;
  timestamp: string;
  speaker: string;
  side: string;
  kind: string;
  said: string;
  url: string;
}

export interface HearingFigure {
  amount_text: string;
  amount: number | null;
  what: string;
  speaker: string;
  timestamp: string;
  url: string;
}

export interface HearingAction {
  action: string;
  kind: string;
  who: string;
  timestamp: string;
  url: string;
}

export interface HearingTopicDetail {
  videoId: string;
  index: number;
  topic: string;
  status: string;
  summary: string;
  question: string;
  agencyPosition: string;
  outcome: string;
  firstSeconds: number | null;
  url: string;
  positions: { who: string; position: string }[];
  figures: HearingFigure[];
  actions: HearingAction[];
  momentCount: number;
  thread: HearingThreadMoment[];
}

interface RawTopicDetail {
  data: {
    video_id: string;
    index: number;
    topic: string;
    status: string;
    summary: string;
    question: string;
    agency_position: string;
    outcome: string;
    first_seconds: number | null;
    url: string;
    positions?: { who: string; position: string }[];
    figures?: HearingFigure[];
    actions?: HearingAction[];
    moment_count?: number;
    thread?: HearingThreadMoment[];
  };
  meta?: { title?: string; agency?: string; hearing_date?: string | null };
}

export async function getHearingTopic(
  videoId: string,
  topicIndex: number,
): Promise<HearingTopicDetail & { hearingTitle: string; agency: string; date: string | null }> {
  const [env, video] = await Promise.all([
    budgetClient.json<RawTopicDetail>(
      `/api/v1/hearings/${encodeURIComponent(videoId)}/topics/${topicIndex}`,
    ),
    // The topic response carries no title/agency/date in meta; the video record does.
    getHearingVideo(videoId).catch(() => null),
  ]);
  const d = env.data;
  return {
    videoId: d.video_id,
    index: d.index,
    topic: d.topic,
    status: d.status,
    summary: d.summary ?? '',
    question: d.question ?? '',
    agencyPosition: d.agency_position ?? '',
    outcome: d.outcome ?? '',
    firstSeconds: d.first_seconds ?? null,
    url: d.url ?? '',
    positions: d.positions ?? [],
    figures: d.figures ?? [],
    actions: d.actions ?? [],
    momentCount: d.moment_count ?? d.thread?.length ?? 0,
    thread: d.thread ?? [],
    hearingTitle: video?.title ?? env.meta?.title ?? '',
    agency: video?.agency ?? env.meta?.agency ?? '',
    date: video?.date ?? env.meta?.hearing_date ?? null,
  };
}

export interface TranscriptSegment {
  seconds: number;
  timestamp: string;
  speaker: string;
  text: string;
  url: string;
}

/** Raw machine transcript window (speaker codes only — see HearingTopic page note). */
export async function getTranscript(
  videoId: string,
  from: number,
  to: number,
): Promise<TranscriptSegment[]> {
  const env = await budgetClient.json<{ data: TranscriptSegment[] }>(
    `/api/v1/hearings/${encodeURIComponent(videoId)}/transcript`,
    { from, to },
  );
  return env.data ?? [];
}

export const HEARING_STATUS_LABELS: Record<string, string> = {
  resolved: 'Naresolba sa hearing',
  committed: 'May pangako/kumitment ang ahensya',
  parked: 'Ipinagpaliban',
  unresolved: 'Hindi pa naresolba',
  informational: 'Pang-impormasyon lang',
};

export interface HearingVideo {
  videoId: string;
  title: string;
  agency: string;
  date: string | null;
  durationSeconds: number | null;
  youtubeUrl: string;
  pageUrl: string;
  topicCount: number;
  hasTranscript: boolean;
}

export interface HearingTopicSummary {
  index: number;
  topic: string;
  status: string;
  summary: string;
}

/** One hearing video's record (GET /hearings/{video_id}). */
export async function getHearingVideo(videoId: string): Promise<HearingVideo> {
  const env = await budgetClient.json<{
    data: {
      video_id: string;
      title: string;
      agency: string;
      hearing_date: string | null;
      duration_seconds: number | null;
      youtube_url: string;
      page_url: string;
      topic_count: number;
      has_transcript: boolean;
    };
  }>(`/api/v1/hearings/${encodeURIComponent(videoId)}`);
  const d = env.data;
  return {
    videoId: d.video_id,
    title: d.title,
    agency: d.agency,
    date: d.hearing_date,
    durationSeconds: d.duration_seconds,
    youtubeUrl: d.youtube_url,
    pageUrl: d.page_url,
    topicCount: d.topic_count,
    hasTranscript: d.has_transcript,
  };
}

/** Every deliberation topic in one hearing video (GET /hearings/{video_id}/topics). */
export async function getHearingTopics(videoId: string): Promise<HearingTopicSummary[]> {
  const env = await budgetClient.json<{
    data: { index: number; topic: string; status: string; summary: string }[];
  }>(`/api/v1/hearings/${encodeURIComponent(videoId)}/topics`);
  return (env.data ?? []).map((d) => ({
    index: d.index,
    topic: d.topic,
    status: d.status,
    summary: d.summary ?? '',
  }));
}

/** Shared query options so route loaders (SSR) and pages fetch identically.
 * staleTime matters: with the default 0, dehydrated loader data is stale on
 * hydration and the client re-renders in its pending state, mismatching the
 * server HTML. */
export const hearingVideoQueryOptions = (videoId: string) =>
  queryOptions({
    staleTime: 5 * 60 * 1000,
    queryKey: ['hearing-video', videoId],
    queryFn: async () => {
      const [video, topics] = await Promise.all([getHearingVideo(videoId), getHearingTopics(videoId)]);
      return { video, topics };
    },
  });

export const hearingTopicQueryOptions = (videoId: string, index: number) =>
  queryOptions({
    staleTime: 5 * 60 * 1000,
    queryKey: ['hearing-topic', videoId, index],
    queryFn: () => getHearingTopic(videoId, index),
  });

export async function searchHearings(
  q: string,
  opts: { status?: string; offset?: number; limit?: number; fiscalYear?: number } = {},
): Promise<{ items: HearingMatch[]; returned: number }> {
  // The search endpoint has no offset parameter (checked against the live
  // OpenAPI spec: q, fiscal_year, agency, status, limit only), so it is
  // paginated here: fetch the maximum page once, slice client-side.
  const limit = opts.limit ?? 10;
  const offset = opts.offset ?? 0;
  const env = await budgetClient.json<RawHearingSearch>('/api/v1/hearings/search', {
    q,
    fiscal_year: opts.fiscalYear ?? 2027,
    ...(opts.status ? { status: opts.status } : {}),
    limit: 100,
  });
  const seen = new Set<string>();
  const all = env.data.flatMap((d) => {
    const key = `${d.hearing.video_id}:${d.topic.index}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [
      {
        videoId: d.hearing.video_id,
        title: d.hearing.title,
        agency: d.hearing.agency,
        date: d.hearing.hearing_date,
        pageUrl: d.hearing.page_url,
        topicIndex: d.topic.index,
        topicTitle: d.topic.topic,
        status: d.topic.status,
        summary: d.topic.summary ?? '',
        moments: (d.matching_moments ?? []).map((m) => ({
          timestamp: m.timestamp,
          speaker: m.speaker,
          said: m.said,
          url: m.url,
        })),
      },
    ];
  });
  const items = all.slice(offset, offset + limit);
  return { items, returned: items.length };
}
