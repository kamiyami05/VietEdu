import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  applyAddParentAssignment,
  applyAttemptRecorded,
  applyLessonCompleted,
  applyLessonViewed,
  applySimilarMastered,
  createInitialProgress,
  getLocalDateKey,
  loadProgress,
  normalizeProgressData,
  saveProgress,
} from '../engine/storage';
import { RouteMatch, navigateTo, parseHashRoute } from '../engine/router';
import { Attempt, StudentProgress, SubjectId } from '../types/curriculum';

interface LearningContextValue {
  progress: StudentProgress;
  route: RouteMatch;
  navigate: (path: string) => void;
  markLessonViewed: (lessonId: string) => void;
  markLessonCompleted: (lessonId: string) => void;
  submitAttempt: (attempt: Attempt) => void;
  markSimilarMastered: (originalQuestionId: string) => void;
  assignParentTask: (subjectId: SubjectId, lessonId: string, note: string) => void;
  removeParentTask: (taskId: string) => void;
  updateNickname: (nickname: string) => void;
  toggleLargeText: () => void;
  resetAllProgress: () => void;
  importProgressJson: (rawJson: string) => { ok: boolean; message: string };
  lastSavedAt: string | null;
}

const LearningContext = createContext<LearningContextValue | null>(null);

export function LearningProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<StudentProgress>(() => loadProgress());
  const [route, setRoute] = useState<RouteMatch>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { page: 'home' }
  );
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  // Listen for hash changes (browser back/forward & links)
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Persist every progress change to localStorage
  useEffect(() => {
    saveProgress(progress);
    setLastSavedAt(new Date().toISOString());
  }, [progress]);

  // Apply root font-size scaling for largeText accessibility toggle
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('large-text-mode', progress.uiSettings.largeText);
    }
  }, [progress.uiSettings.largeText]);

  // Track real active study time on learning/practice/test pages every 15s while tab visible
  useEffect(() => {
    const isActiveStudyPage =
      route.page === 'lesson' ||
      route.page === 'practice' ||
      route.page === 'topic-quiz' ||
      route.page === 'quick-practice' ||
      route.page === 'review-mistakes' ||
      route.page === 'tests';

    if (!isActiveStudyPage) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        const key = getLocalDateKey();
        setProgress((prev) => ({
          ...prev,
          studySecondsByDate: {
            ...prev.studySecondsByDate,
            [key]: (prev.studySecondsByDate[key] ?? 0) + 15,
          },
        }));
      }
    }, 15000);

    return () => window.clearInterval(timer);
  }, [route.page]);

  const navigate = useCallback((path: string) => {
    navigateTo(path);
    setRoute(parseHashRoute(`#${path.startsWith('/') ? path : `/${path}`}`));
  }, []);

  const markLessonViewed = useCallback((lessonId: string) => {
    setProgress((prev) => applyLessonViewed(prev, lessonId));
  }, []);

  const markLessonCompleted = useCallback((lessonId: string) => {
    setProgress((prev) => applyLessonCompleted(prev, lessonId));
  }, []);

  const submitAttempt = useCallback((attempt: Attempt) => {
    setProgress((prev) => applyAttemptRecorded(prev, attempt));
  }, []);

  const markSimilarMastered = useCallback((originalQuestionId: string) => {
    setProgress((prev) => applySimilarMastered(prev, originalQuestionId));
  }, []);

  const assignParentTask = useCallback((subjectId: SubjectId, lessonId: string, note: string) => {
    setProgress((prev) => applyAddParentAssignment(prev, subjectId, lessonId, note));
  }, []);

  const removeParentTask = useCallback((taskId: string) => {
    setProgress((prev) => ({
      ...prev,
      parentAssignments: prev.parentAssignments.filter((t) => t.id !== taskId),
    }));
  }, []);

  const updateNickname = useCallback((nickname: string) => {
    const clean = nickname.trim().slice(0, 24) || 'Bạn nhỏ lớp 3';
    setProgress((prev) => ({
      ...prev,
      studentNickname: clean,
    }));
  }, []);

  const toggleLargeText = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      uiSettings: {
        ...prev.uiSettings,
        largeText: !prev.uiSettings.largeText,
      },
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    const fresh = createInitialProgress();
    saveProgress(fresh);
    setProgress(fresh);
  }, []);

  const importProgressJson = useCallback((rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<StudentProgress>;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.attempts)) {
        return { ok: false, message: 'Tệp sao lưu không đúng định dạng của Vườn Tri Thức Lớp 3.' };
      }
      const merged = normalizeProgressData(parsed);
      saveProgress(merged);
      setProgress(merged);
      return { ok: true, message: 'Đã khôi phục tiến độ học tập thành công!' };
    } catch {
      return { ok: false, message: 'Không thể đọc tệp JSON. Vui lòng kiểm tra lại tệp đã chọn.' };
    }
  }, []);

  return (
    <LearningContext.Provider
      value={{
        progress,
        route,
        navigate,
        markLessonViewed,
        markLessonCompleted,
        submitAttempt,
        markSimilarMastered,
        assignParentTask,
        removeParentTask,
        updateNickname,
        toggleLargeText,
        resetAllProgress,
        importProgressJson,
        lastSavedAt,
      }}
    >
      <div className={progress.uiSettings.largeText ? 'text-[17px] sm:text-[18px]' : 'text-[15px] sm:text-[16px]'}>
        {children}
      </div>
    </LearningContext.Provider>
  );
}

export function useLearning(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error('useLearning must be used inside LearningProvider');
  }
  return ctx;
}
