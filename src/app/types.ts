export const VIEW_IDS = ["home"] as const;

export type ViewId = (typeof VIEW_IDS)[number];
