import { createFileRoute, redirect } from "@tanstack/react-router";

/** The source-documents catalogue lives on the methodology page. */
export const Route = createFileRoute("/sources")({
  beforeLoad: () => {
    throw redirect({ to: "/methodology", hash: "documents", replace: true });
  },
});
