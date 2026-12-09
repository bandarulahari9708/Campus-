export * from './database';

export interface ComplaintStats {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
}

export interface AIClassificationResult {
  suggestedCategory: import('./database').ComplaintCategory;
  priority: import('./database').ComplaintPriority;
  summary: string;
  possibleDuplicateHint?: string | null;
  source: 'gemini' | 'local-fallback';
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}
