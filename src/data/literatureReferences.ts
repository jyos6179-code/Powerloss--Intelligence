import type { LiteratureReference } from '../types/energy';

/**
 * We intentionally do NOT fabricate or invent research papers.
 * The original project presentation's eight references were not attached in this session.
 * Users/team members can paste their exact 8 references in the About Project page,
 * where they are persisted locally in the browser.
 */
export const DEFAULT_LITERATURE_SLOTS: LiteratureReference[] = Array.from({ length: 8 }, (_, idx) => ({
  slot: idx + 1,
  title: '',
  authors: '',
  publication: '',
  year: '',
  citation: '',
  isConfigured: false,
}));
