export type LaborCode = { code: string; label: string };

/** RHPS labor codes used when logging hours. */
export const LABOR_CODES: LaborCode[] = [
  { code: "RHAT", label: "RHPS Atrium General" },
  { code: "RHCD", label: "RHPS Bowl Chandelier" },
  { code: "RHMD", label: "RHPS Bowl MultiDrop" },
  { code: "RHBL", label: "RHPS Bowl General" },
];