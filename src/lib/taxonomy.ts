export const BLOG_CATEGORIES = [
  'Graph Engineering',
  'Coding Agents',
  'Program Analysis',
  'Evidence Graphs',
  'Impact Analysis',
  'Agent Infrastructure',
] as const;

export const BLOG_TAGS = [
  'Agent Infrastructure',
  'Blast Radius',
  'Call Graphs',
  'Code Intelligence',
  'Coding Agents',
  'Deterministic Analysis',
  'Evidence Graphs',
  'Graph Engineering',
  'Impact Analysis',
  'Program Analysis',
  'Static Analysis',
  'Symbol Graphs',
  'Workflow Graphs',
] as const;

export const PUBLICATION_STATUSES = ['published', 'draft'] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];
export type BlogTag = (typeof BLOG_TAGS)[number];
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];
