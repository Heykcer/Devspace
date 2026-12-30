import { CompetitionsHub } from "@/modules/competitions/CompetitionsHub.jsx";

export default function CompetitionsPage() {
  return <><div className="academy-banner ds-panel mb-5"><h2 className="font-semibold">Competitive Programming Academy</h2><p className="ds-muted">Structured lessons, pattern practice, revision and mock contests.</p><a className="ds-button" href="/learn/dsa">Open academy →</a></div><div className="ds-panel mb-5"><h2 className="font-semibold">Persistent contest training</h2><p className="ds-muted">Timed practice, retrospectives, planner scheduling and upsolving.</p><a href="/training" className="ds-button">Open training</a></div><CompetitionsHub /></>;
}
