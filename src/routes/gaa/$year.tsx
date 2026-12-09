import { createFileRoute, redirect } from "@tanstack/react-router";
import { GAA_YEARS } from "../../api/types";

/** /gaa/<year> (the national site's per-year pages) opens the enacted-budgets page filtered to that year. */
export const Route = createFileRoute("/gaa/$year")({
  beforeLoad: ({ params }) => {
    const year = Number(params.year);
    const valid = (GAA_YEARS as readonly number[]).includes(year);
    throw redirect({
      to: "/gaa",
      search: valid ? { year: params.year } : {},
      replace: true,
    });
  },
});
