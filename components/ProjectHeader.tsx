import Link from "next/link";
import { DeleteProjectButton } from "./DeleteProjectButton";
import { ProjectSubnav } from "./ProjectSubnav";

export function ProjectHeader({
  id,
  name,
  active,
}: {
  id: string;
  name: string;
  active: "po" | "labor";
}) {
  return (
    <>
      <p className="breadcrumb">
        <Link href="/">&larr; All projects</Link>
      </p>
      <div className="page-title">
        <h1>{name}</h1>
        <DeleteProjectButton id={id} name={name} redirectTo="/" />
      </div>
      <ProjectSubnav projectId={id} active={active} />
    </>
  );
}
