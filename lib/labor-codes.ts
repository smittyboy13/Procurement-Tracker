export type LaborCode = { code: string; label: string };

/** RHPS labor codes used when logging hours. */
export const LABOR_CODE_VALUES = ["RHAT", "RHCD", "RHMD", "RHBL"] as const;
export type LaborCodeValue = (typeof LABOR_CODE_VALUES)[number];

export const LABOR_CODES: LaborCode[] = [
  { code: "RHAT", label: "RHPS Atrium General" },
  { code: "RHCD", label: "RHPS Bowl Chandelier" },
  { code: "RHMD", label: "RHPS Bowl MultiDrop" },
  { code: "RHBL", label: "RHPS Bowl General" },
];