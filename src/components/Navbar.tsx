import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Home,
  Map,
  Menu,
  Search,
  Type,
  Users,
  X,
} from 'lucide-react';
import { ALL_LESSONS } from '../data';
import { SUBJECT_MAP } from '../data/subjects';
import { useLearning } from '../context/LearningContext';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const { route, navigate, progress, toggleLargeText } = useLearning();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_LESSONS.filter(
      (lesson) =>
        lesson.title.toLowerCase().includes(q) ||
        lesson.skill.toLowerCase().includes(q) ||
        SUBJECT_MAP[lesson.subjectId].name.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  const navItems = [
    { id: 'home', label: 'Trang chủ', path: '/', icon: Home },
    { id: 'subjects', label: 'Môn học', path: '/subjects', icon: BookOpen },
    { id: 'tests', label: 'Kiểm tra', path: '/tests', icon: ClipboardCheck },
    { id: 'curriculum', label: 'Chương trình', path: '/curriculum', icon: Map },
    { id: 'parent', label: 'Góc phụ huynh', path: '/parent', icon: Users },
  ] as const;

  const isActive = (id: string) => {
    if (id === 'home') return route.page === 'home';
    if (id === 'subjects')
      return (
        route.page === 'subjects' ||
        route.page === 'lesson' ||
        route.page === 'practice' ||
        route.page === 'topic-quiz'
      );
    return route.page === id;
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b-2 border-emerald-100 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-between min-h-16 py-1.5 gap-2 xl:gap-3">
          {/* Logo */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-left focus:outline-none cursor-pointer shrink-0"
            aria-label="Về Trang chủ Vườn Tri Thức Lớp 3"
          >
            <BrandLogo />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 shrink-0" aria-label="Điều hướng chính">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Search & Accessibility Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Search input on md+ */}
            <div className="relative hidden md:block w-44 xl:w-52">
              <label htmlFor="global-lesson-search" className="sr-only">
                Tìm kiếm bài học theo tên hoặc chủ đề
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="global-lesson-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Tìm bài học..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-sm text-slate-800"
              />
              {searchFocused && searchQuery.trim() && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border-2 border-slate-200 rounded-2xl shadow-lg overflow-hidden z-50">
                  {searchResults.length > 0 ? (
                    <ul className="divide-y divide-slate-100">
                      {searchResults.map((lesson) => {
                        const subj = SUBJECT_MAP[lesson.subjectId];
                        return (
                          <li key={lesson.id}>
                            <button
                              type="button"
                              onMouseDown={() => {
                                setSearchQuery('');
                                navigate(`/lesson/${lesson.id}`);
                              }}
                              className="w-full text-left px-3.5 py-2.5 hover:bg-sky-50 flex flex-col gap-0.5 cursor-pointer"
                            >
                              <span className="text-xs font-bold text-sky-700">{subj.shortName}</span>
                              <span className="text-sm font-semibold text-slate-800 line-clamp-1">
                                {lesson.title}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="px-4 py-3 text-sm text-slate-500">
                      Không thấy bài học "{searchQuery}". Thử tìm "nhân", "so sánh" hoặc "family" nhé!
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* XP Pill */}
            <button
              type="button"
              onClick={() => navigate('/curriculum')}
              title="Xem hành trình Vườn Tri Thức và huy hiệu"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold whitespace-nowrap cursor-pointer hover:bg-amber-100"
            >
              <Award className="w-4 h-4 text-orange-600 shrink-0" />
              <span>{progress.xp} XP</span>
            </button>

            {/* Font size toggle */}
            <button
              type="button"
              onClick={toggleLargeText}
              aria-pressed={progress.uiSettings.largeText}
              aria-label={progress.uiSettings.largeText ? 'Chuyển về cỡ chữ chuẩn' : 'Bật cỡ chữ lớn dễ đọc'}
              title={progress.uiSettings.largeText ? 'Chuyển về cỡ chữ chuẩn' : 'Bật cỡ chữ lớn dễ đọc'}
              className={`p-2 rounded-xl border-2 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                progress.uiSettings.largeText
                  ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Type className="w-4 h-4 shrink-0" />
              <span className="hidden 2xl:inline">Chữ lớn</span>
            </button>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              className="lg:hidden p-2 rounded-xl border-2 border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden pb-4 pt-2 border-t border-slate-100 space-y-3">
            {/* Mobile search */}
            <div className="relative md:hidden">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm bài học lớp 3..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm"
              />
              {searchQuery.trim() && (
                <div className="mt-1.5 bg-white border-2 border-slate-200 rounded-xl overflow-hidden">
                  {searchResults.length > 0 ? (
                    searchResults.map((lesson) => (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setMobileMenuOpen(false);
                          navigate(`/lesson/${lesson.id}`);
                        }}
                        className="w-full text-left px-3.5 py-2.5 border-b last:border-b-0 border-slate-100 hover:bg-sky-50"
                      >
                        <span className="text-xs font-bold text-sky-700 block">
                          {SUBJECT_MAP[lesson.subjectId].shortName}
                        </span>
                        <span className="text-sm font-semibold text-slate-800">{lesson.title}</span>
                      </button>
                    ))
                  ) : (
                    <p className="px-3.5 py-2.5 text-sm text-slate-500">Không tìm thấy bài phù hợp.</p>
                  )}
                </div>
              )}
            </div>

            <nav className="grid grid-cols-2 sm:grid-cols-3 gap-2" aria-label="Menu di động">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate(item.path);
                    }}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold border-2 cursor-pointer ${
                      active
                        ? 'bg-sky-600 border-sky-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-sky-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
