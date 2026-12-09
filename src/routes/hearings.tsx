import { createFileRoute, Outlet } from "@tanstack/react-router";

/** Layout for /hearings and /hearings/$videoId/$topicIndex. */
export const Route = createFileRoute("/hearings")({
  component: () => <Outlet />,
});
