import { NewProjectForm } from "@/components/NewProjectForm";
import { ProjectCard } from "@/components/ProjectCard";
import { listProjectSummaries } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const summaries = await listProjectSummaries();
  return (
    <>
      <h1>Projects</h1>
      <NewProjectForm />
      {summaries.length === 0 ? (
        <p className="empty">No projects yet. Create one above to start tracking purchase orders and labor.</p>
      ) : (
        <div className="project-grid">
          {summaries.map((s) => (
            <ProjectCard key={s.project.id} summary={s} />
          ))}
        </div>
      )}
    </>
  );
}
