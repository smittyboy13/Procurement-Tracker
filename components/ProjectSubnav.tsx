import Link from "next/link";

export function ProjectSubnav({ projectId, active }: { projectId: string; active: "po" | "labor" }) {
  return (
    <nav className="subnav" aria-label="Project sections">
      <Link href={`/projects/${projectId}`} className={active === "po" ? "active" : undefined} aria-current={active === "po" ? "page" : undefined}>
        Purchase orders
      </Link>
      <Link href={`/projects/${projectId}/labor`} className={active === "labor" ? "active" : undefined} aria-current={active === "labor" ? "page" : undefined}>
        Labor
      </Link>
    </nav>
  );
}
