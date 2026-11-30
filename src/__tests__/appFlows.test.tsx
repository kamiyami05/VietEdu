import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { createInitialProgress, saveProgress } from '../engine/storage';

describe('Vườn Tri Thức Lớp 3 End-to-End UI Flows', () => {
  it('renders HomePage and completes lesson -> practice -> results -> similar question flow', async () => {
    render(<App />);

    expect(screen.getByText(/Chào Bạn nhỏ lớp 3! Hôm nay mình học gì nào\?/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Toán lớp 3' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tiếng Việt lớp 3' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tiếng Anh lớp 3' })).toBeInTheDocument();

    // Navigate via "Bắt đầu học"
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu học/i }));
    expect(await screen.findByText(/Kiến thức trọng tâm/i)).toBeInTheDocument();
    expect(screen.getByText(/Con cần nhớ/i)).toBeInTheDocument();

    // Mark lesson complete
    fireEvent.click(screen.getByRole('button', { name: /Đánh dấu đã hiểu bài học/i }));
    expect(screen.getByText(/Đã hoàn thành bài học/i)).toBeInTheDocument();

    // Enter PracticePage from lesson CTA
    fireEvent.click(screen.getByRole('button', { name: /Luyện tập ngay/i }));
    expect(await screen.findByRole('heading', { name: /Luyện tập:/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Mức 1: Nhận biết/i).length).toBeGreaterThan(0);

    // Start tier 1
    fireEvent.click(screen.getAllByRole('button', { name: /Bắt đầu mức này/i })[0]);
    expect(await screen.findByText(/Câu 1 \//i)).toBeInTheDocument();

    // Answer questions in tier 1 until finished
    for (let step = 0; step < 5; step++) {
      const checkBtn = screen.queryByRole('button', { name: /Kiểm tra câu này/i });
      if (!checkBtn) break;

      const radios = screen.queryAllByRole('radio');
      const textbox = screen.queryByRole('textbox');
      const selects = screen.queryAllByRole('combobox');

      if (radios.length > 0) {
        fireEvent.click(radios[0]);
      } else if (textbox) {
        fireEvent.change(textbox, { target: { value: '100' } });
      } else if (selects.length > 0) {
        for (const sel of selects) {
          const opts = (sel as HTMLSelectElement).options;
          if (opts.length > 1) {
            fireEvent.change(sel, { target: { value: opts[1].value } });
          }
        }
      }

      fireEvent.click(checkBtn);
      const nextOrFinish = screen.getByRole('button', {
        name: /Câu tiếp theo|Hoàn thành & Xem kết quả/i,
      });
      fireEvent.click(nextOrFinish);
    }

    // Should land on ResultsPage
    expect(await screen.findByText(/Kết quả & Chữa bài chi tiết/i)).toBeInTheDocument();
    expect(screen.getByText(/Chữa bài từng câu/i)).toBeInTheDocument();

    // Open SimilarQuestionModal
    fireEvent.click(screen.getAllByRole('button', { name: /Thử câu tương tự/i })[0]);
    expect(await screen.findByText(/Thử câu tương tự để hiểu chắc hơn/i)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText(/Thử câu tương tự để hiểu chắc hơn/i)).not.toBeInTheDocument();

    // Retry practice preserves previous history and adds new attempt
    fireEvent.click(screen.getByRole('button', { name: /Làm lại bài/i }));
    expect(await screen.findByRole('heading', { name: /Luyện tập:/i })).toBeInTheDocument();
  });

  it('supports empty ParentPage state, persistence across remount, topic-quiz, and writing rubric UI', async () => {
    // 1. Fresh ParentPage with zero saved attempts
    window.location.hash = '#/parent';
    const { unmount } = render(<App />);
    expect(await screen.findByText(/Góc phụ huynh – Theo dõi tiến độ thực tế/i)).toBeInTheDocument();
    expect(screen.getByText(/Chưa có chủ đề yếu nào được ghi nhận/i)).toBeInTheDocument();
    expect(screen.getByText(/Chưa có kết quả theo từng môn/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Lời nhắn cho con/i), {
      target: { value: 'Làm bài tập Toán sáng nay nhé' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Giao nhiệm vụ ngay/i }));
    expect(screen.getByText(/Làm bài tập Toán sáng nay nhé/i)).toBeInTheDocument();

    // Verify localStorage persistence across unmount/remount ("reload")
    unmount();
    window.location.hash = '#/parent';
    const secondRender = render(<App />);
    expect(await screen.findByText(/Làm bài tập Toán sáng nay nhé/i)).toBeInTheDocument();
    secondRender.unmount();

    // 2. Topic mini-quiz route from LessonPage works cleanly
    window.location.hash = '#/lesson/toan-l1';
    const lessonRender = render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Kiểm tra ngắn cuối chủ đề/i }));
    expect(await screen.findByText(/Kiểm tra ngắn cuối chủ đề:/i)).toBeInTheDocument();
    lessonRender.unmount();

    // 3. Writing prompt interactive UI with rubric evaluation (with unlocked van-dung tier)
    const seeded = createInitialProgress();
    seeded.attemptedDifficultiesByLesson['tv-l9'] = ['nhan-biet', 'thong-hieu', 'van-dung'];
    saveProgress(seeded);

    window.location.hash = '#/practice/tv-l9?level=van-dung';
    render(<App />);
    const tierButtons = await screen.findAllByRole('button', { name: /Bắt đầu mức này/i });
    fireEvent.click(tierButtons[2]);

    let sawWritingPrompt = false;
    for (let guard = 0; guard < 10; guard++) {
      const writingArea = document.querySelector('textarea');
      if (writingArea) {
        sawWritingPrompt = true;
        fireEvent.change(writingArea, {
          target: {
            value:
              'Chiều qua em giúp mẹ dọn bàn học và gấp quần áo rất gọn gàng. Mẹ khen em chăm chỉ phụ giúp gia đình nên em rất vui. Em tự hứa mỗi ngày sẽ làm thêm một việc tốt nữa.',
          },
        });
        fireEvent.click(screen.getByRole('button', { name: /Kiểm tra câu này/i }));
        expect(await screen.findByText(/Đoạn viết đạt/i)).toBeInTheDocument();
        break;
      }
      const checkBtn = screen.queryByRole('button', { name: /Kiểm tra câu này/i });
      if (!checkBtn) break;
      const radios = screen.queryAllByRole('radio');
      const textbox = screen.queryByRole('textbox');
      const selects = screen.queryAllByRole('combobox');
      if (radios.length > 0) fireEvent.click(radios[0]);
      else if (textbox) fireEvent.change(textbox, { target: { value: 'a' } });
      else if (selects.length > 0) {
        for (const s of selects) {
          const opts = (s as HTMLSelectElement).options;
          if (opts.length > 1) fireEvent.change(s, { target: { value: opts[1].value } });
        }
      }
      fireEvent.click(checkBtn);
      fireEvent.click(screen.getByRole('button', { name: /Câu tiếp theo|Hoàn thành & Xem kết quả/i }));
    }
    expect(sawWritingPrompt).toBe(true);
  });

  it('supports Test builder flow from ParentPage', async () => {
    window.location.hash = '#/parent';
    render(<App />);
    expect(await screen.findByText(/Góc phụ huynh – Theo dõi tiến độ thực tế/i)).toBeInTheDocument();

    // Go to TestsPage
    fireEvent.click(screen.getAllByRole('button', { name: /Kiểm tra/i })[0]);
    expect(await screen.findByText(/Kiểm tra định kỳ & Đề luyện tập/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu làm bài kiểm tra/i }));
    expect(await screen.findByText(/Bảng câu hỏi/i)).toBeInTheDocument();

    // Large text accessibility toggle applies root scaling class
    const largeTextBtn = screen.getByRole('button', { name: /Bật cỡ chữ lớn dễ đọc/i });
    fireEvent.click(largeTextBtn);
    expect(document.documentElement.classList.contains('large-text-mode')).toBe(true);
  });
});
