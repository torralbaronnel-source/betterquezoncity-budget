import { createFileRoute } from "@tanstack/react-router";

import HearingVideo from "../../../pages/HearingVideo";

export const Route = createFileRoute("/hearings/$videoId/")({
  component: HearingVideo,
});
