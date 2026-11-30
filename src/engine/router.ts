export type RouteMatch =
  | { page: 'home' }
  | { page: 'subjects'; subjectId?: string }
  | { page: 'lesson'; lessonId: string }
  | { page: 'practice'; lessonId: string; level?: string }
  | { page: 'topic-quiz'; lessonId: string }
  | { page: 'quick-practice'; subjectId?: string }
  | { page: 'review-mistakes' }
  | { page: 'results'; attemptId: string }
  | { page: 'tests' }
  | { page: 'parent' }
  | { page: 'curriculum' };

export function parseHashRoute(hashOrPath: string): RouteMatch {
  const cleaned = hashOrPath.replace(/^#/, '').split('?')[0] || '/';
  const queryPart = hashOrPath.includes('?') ? hashOrPath.split('?')[1] : '';
  const params = new URLSearchParams(queryPart);
  const parts = cleaned.split('/').filter(Boolean);

  if (parts.length === 0) return { page: 'home' };

  switch (parts[0]) {
    case 'subjects':
      return { page: 'subjects', subjectId: parts[1] };
    case 'lesson':
      return parts[1] ? { page: 'lesson', lessonId: parts[1] } : { page: 'subjects' };
    case 'practice':
      return parts[1]
        ? { page: 'practice', lessonId: parts[1], level: params.get('level') ?? undefined }
        : { page: 'subjects' };
    case 'topic-quiz':
      return parts[1] ? { page: 'topic-quiz', lessonId: parts[1] } : { page: 'subjects' };
    case 'quick-practice':
      return { page: 'quick-practice', subjectId: params.get('subject') ?? parts[1] };
    case 'review-mistakes':
      return { page: 'review-mistakes' };
    case 'results':
      return parts[1] ? { page: 'results', attemptId: parts[1] } : { page: 'home' };
    case 'tests':
      return { page: 'tests' };
    case 'parent':
      return { page: 'parent' };
    case 'curriculum':
      return { page: 'curriculum' };
    default:
      return { page: 'home' };
  }
}

export function navigateTo(path: string): void {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (typeof window !== 'undefined') {
    window.location.hash = `#${normalized}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
