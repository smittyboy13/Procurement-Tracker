import Link from "next/link";
import type { ProjectSummary } from "@/lib/types";
import { DeleteProjectButton } from "./DeleteProjectButton";
import { ProjectBudgetSummary } from "./ProjectBudgetSummary";

export function ProjectCard({ summary }: { summary: ProjectSummary }) {
  const { project } = summary;
  return (
    <article className="card project-card">
      <div className="card-head">
        <h3>
          <Link href={`/projects/${project.id}`}>{project.name}</Link>
        </h3>
        <DeleteProjectButton id={project.id} name={project.name} />
      </div>
      <p className="muted">
        {summary.poCount} purchase order{summary.poCount === 1 ? "" : "s"}
      </p>
      <ProjectBudgetSummary summary={summary} laborHref={`/projects/${project.id}/labor`} />
      <div className="card-actions">
        <Link className="button" href={`/projects/${project.id}`}>
          Purchase orders
        </Link>
        <Link className="button secondary" href={`/projects/${project.id}/labor`}>
          Labor
        </Link>
      </div>
    </article>
  );
}
