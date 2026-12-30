import { cardReceivedValue, cardTotal } from "../card-math";
import { materialsBudgetTotal } from "../materials-budget";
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
  const cardPlaced = round2(cards.reduce((sum, c) => sum + cardTotal(c), 0));
  const cardReceived = round2(cards.reduce((sum, c) => sum + cardReceivedValue(c), 0));
  const committed = round2(poTotalValue + cardPlaced);
  const receivedValue = round2(pos.reduce((sum, po) => sum + poReceivedValue(po), 0) + cardReceived);
  const laborSpent = round2(labor.reduce((sum, e) => sum + e.amount, 0));
  const laborHours = round2(labor.reduce((sum, e) => sum + e.hours, 0));
  const totalBudget = materialsBudgetTotal(project);
  return {
    project,
    budget: project.budget,
    materialsTax: project.materialsTax,
    materialsBudgetTotal: totalBudget,
    poCount: pos.length,
    poTotal: poTotalValue,
    cardTotal: cardPlaced,
    committed,
    receivedValue,
    remaining: round2(totalBudget - committed),
    laborBudget: project.laborBudget,
    laborHours,
    laborSpent,
    laborRemaining: round2(project.laborBudget - laborSpent),
  };
}
