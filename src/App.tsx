import React from 'react';
import { LearningProvider, useLearning } from './context/LearningContext';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { SubjectsPage } from './pages/SubjectsPage';
import { LessonPage } from './pages/LessonPage';
import { PracticePage } from './pages/PracticePage';
import { ResultsPage } from './pages/ResultsPage';
import { TestsPage } from './pages/TestsPage';
import { ParentPage } from './pages/ParentPage';
import { CurriculumMapPage } from './pages/CurriculumMapPage';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F9F6]">
          <div className="card-garden p-8 max-w-md text-center space-y-4">
            <h1 className="font-display font-black text-2xl text-slate-900">
              Ôi, trang vừa gặp một trục trặc nhỏ
            </h1>
            <p className="text-sm text-slate-600">
              Dữ liệu học tập của con vẫn được giữ an toàn. Hãy nhấn nút bên dưới để tải lại trang nhé.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.hash = '#/';
              }}
              className="btn-tactile px-5 py-2.5 rounded-xl bg-sky-600 text-white font-bold border border-sky-800 cursor-pointer"
            >
              Quay về Trang chủ
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AppContent() {
  const { route, navigate } = useLearning();

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F9F6] text-slate-900">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 pt-5 sm:pt-7">
        {route.page === 'home' && <HomePage />}
        {route.page === 'subjects' && <SubjectsPage initialSubjectId={route.subjectId} />}
        {route.page === 'lesson' && <LessonPage lessonId={route.lessonId} />}
        {route.page === 'practice' && (
          <PracticePage
            source={{
              kind: 'lesson',
              lessonId: route.lessonId,
              initialLevel: route.level,
            }}
          />
        )}
        {route.page === 'topic-quiz' && (
          <PracticePage
            source={{
              kind: 'topic-quiz',
              lessonId: route.lessonId,
            }}
          />
        )}
        {route.page === 'quick-practice' && (
          <PracticePage
            source={{
              kind: 'quick',
              subjectId: route.subjectId,
            }}
          />
        )}
        {route.page === 'review-mistakes' && (
          <PracticePage source={{ kind: 'mistakes' }} />
        )}
        {route.page === 'results' && <ResultsPage attemptId={route.attemptId} />}
        {route.page === 'tests' && <TestsPage />}
        {route.page === 'parent' && <ParentPage />}
        {route.page === 'curriculum' && <CurriculumMapPage />}
      </main>

      <footer className="mt-10 border-t-2 border-emerald-100 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-slate-600">
          <div className="text-center sm:text-left">
            <strong className="text-slate-900">Vườn Tri Thức Lớp 3</strong> – Nền tảng tự ôn tập miễn
            phí cho học sinh Việt Nam (GDPT 2018 &amp; Kết nối tri thức với cuộc sống).
            <span className="block text-xs text-slate-500 mt-0.5">
              Không thu phí, không quảng cáo, không thu thập dữ liệu cá nhân của trẻ.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-bold text-sky-700">
            <button type="button" onClick={() => navigate('/subjects')} className="hover:underline cursor-pointer">
              Môn học
            </button>
            <button type="button" onClick={() => navigate('/tests')} className="hover:underline cursor-pointer">
              Kiểm tra
            </button>
            <button type="button" onClick={() => navigate('/curriculum')} className="hover:underline cursor-pointer">
              Bản đồ chương trình
            </button>
            <button type="button" onClick={() => navigate('/parent')} className="hover:underline cursor-pointer">
              Góc phụ huynh
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <LearningProvider>
        <AppContent />
      </LearningProvider>
    </AppErrorBoundary>
  );
}
