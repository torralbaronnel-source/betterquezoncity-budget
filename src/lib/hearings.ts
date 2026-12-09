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

export async function searchHearings(
  q: string,
  opts: { status?: string; offset?: number; limit?: number; fiscalYear?: number } = {},
): Promise<{ items: HearingMatch[]; returned: number }> {
  const env = await budgetClient.json<RawHearingSearch>('/api/v1/hearings/search', {
    q,
    fiscal_year: opts.fiscalYear ?? 2027,
    ...(opts.status ? { status: opts.status } : {}),
    limit: opts.limit ?? 10,
    offset: opts.offset ?? 0,
  });
  return {
    returned: env.data.length,
    items: env.data.map((d) => ({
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
    })),
  };
}
