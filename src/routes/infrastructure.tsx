import { createFileRoute, Outlet } from "@tanstack/react-router";

/** Layout for /infrastructure and its per-program children. */
export const Route = createFileRoute("/infrastructure")({
  component: () => <Outlet />,
});
