import { createFileRoute, Outlet } from "@tanstack/react-router";

/** Layout for /letter and /letter/$slug. */
export const Route = createFileRoute("/letter")({
  component: () => <Outlet />,
});
