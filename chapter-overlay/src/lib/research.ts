export const researchReports = {
  "moe-ep-research-survey-2026": "moe-ep-systems-survey-2026",
  "research-survey-abe-2026": "llm-systems-survey-abe-2026",
} as const;

export function researchSource(slug: string) {
  return Object.hasOwn(researchReports, slug)
    ? researchReports[slug as keyof typeof researchReports]
    : undefined;
}
