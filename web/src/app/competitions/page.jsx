import { CompetitionsHub } from "@/modules/competitions/CompetitionsHub.jsx";

export default function CompetitionsPage() {
  return <><div className="academy-banner ds-panel mb-5"><h2 className="font-semibold">Competitive Programming Academy</h2><p className="ds-muted">Structured lessons, pattern practice, revision and mock contests.</p><a className="ds-button" href="/learn">Open academy →</a></div><CompetitionsHub /></>;
}
