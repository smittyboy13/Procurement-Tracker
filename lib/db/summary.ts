import { round2 } from "../money";
import { poReceivedValue, poTotal } from "../po-math";
import type {
  CardPurchase,
  LaborEntry,
  Project,
  ProjectSummary,
  PurchaseOrder,
} from "../types";

export function buildProjectSummary(
  project: Project,
  pos: PurchaseOrder[],
  cards: CardPurchase[],
  labor: LaborEntry[],
): ProjectSummary {
  const poTotalValue = round2(pos.reduce((sum, po) => sum + poTotal(po), 0));
  const cardTotal = round2(cards.reduce((sum, c) => sum + c.amount, 0));
  const committed = round2(poTotalValue + cardTotal);
  const receivedValue = round2(pos.reduce((sum, po) => sum + poReceivedValue(po), 0) + cardTotal);
  const laborSpent = round2(labor.reduce((sum, e) => sum + e.amount, 0));
  const laborHours = round2(labor.reduce((sum, e) => sum + e.hours, 0));
  return {
    project,
    budget: project.budget,
    poCount: pos.length,
    poTotal: poTotalValue,
    cardTotal,
    committed,
    receivedValue,
    remaining: round2(project.budget - committed),
    laborBudget: project.laborBudget,
    laborHours,
    laborSpent,
    laborRemaining: round2(project.laborBudget - laborSpent),
  };
}
