import { round2 } from "./money";
import type { Project } from "./types";

export function materialsBudgetTotal(project: Pick<Project, "budget" | "materialsTax">): number {
  return round2(project.budget + project.materialsTax);
}