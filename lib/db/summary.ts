import {
  cardHardwarePlaced,
  cardReceivedValue,
  cardTaxPlaced,
  cardTotal,
} from "../card-math";
import { materialsBudgetTotal } from "../materials-budget";
import { round2 } from "../money";
import { poHardwarePlaced, poReceivedValue, poTaxPlaced, poTotal } from "../po-math";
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
  const hardwareCommitted = round2(
    pos.reduce((sum, po) => sum + poHardwarePlaced(po), 0) +
      cards.reduce((sum, c) => sum + cardHardwarePlaced(c), 0),
  );
  const taxCommitted = round2(
    pos.reduce((sum, po) => sum + poTaxPlaced(po), 0) +
      cards.reduce((sum, c) => sum + cardTaxPlaced(c), 0),
  );
  const cardReceived = round2(cards.reduce((sum, c) => sum + cardReceivedValue(c), 0));
  const committed = round2(hardwareCommitted + taxCommitted);
  const receivedValue = round2(pos.reduce((sum, po) => sum + poReceivedValue(po), 0) + cardReceived);
  const laborSpent = round2(labor.reduce((sum, e) => sum + e.amount, 0));
  const laborHours = round2(labor.reduce((sum, e) => sum + e.hours, 0));
  const totalBudget = materialsBudgetTotal(project);
  const hardwareRemaining = round2(project.budget - hardwareCommitted);
  const taxRemaining = round2(project.materialsTax - taxCommitted);
  return {
    project,
    budget: project.budget,
    materialsTax: project.materialsTax,
    materialsBudgetTotal: totalBudget,
    poCount: pos.length,
    poTotal: poTotalValue,
    cardTotal: cardPlaced,
    committed,
    hardwareCommitted,
    taxCommitted,
    hardwareRemaining,
    taxRemaining,
    receivedValue,
    remaining: round2(hardwareRemaining + taxRemaining),
    laborBudget: project.laborBudget,
    laborHours,
    laborSpent,
    laborRemaining: round2(project.laborBudget - laborSpent),
  };
}
