import { createFileRoute, redirect } from "@tanstack/react-router";

/** The source's legacy districts page now lives in the home page's office section. */
export const Route = createFileRoute("/districts")({
  beforeLoad: () => {
    throw redirect({ to: "/", hash: "offices", replace: true });
  },
});
