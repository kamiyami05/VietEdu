import { ALL_QUESTIONS, QUESTION_BY_ID } from '../data';
import { Question } from '../types/curriculum';
import { evaluateAnswer } from './grading';

function isValidGeneratedQuestion(q: Question): boolean {
  if (!q.prompt.trim() || !q.explanation.trim()) return false;
  if (q.type === 'single-choice' || q.type === 'reading' || q.type === 'image-choice') {
    if (!q.options || q.options.length < 2) return false;
    if (new Set(q.options).size !== q.options.length) return false;
    if (typeof q.correctAnswer !== 'string' || !q.options.includes(q.correctAnswer)) return false;
  }
  return evaluateAnswer(q, q.correctAnswer);
}

function pickValidatedFallback(
  original: Question,
  suffixId: string,
  excludeBaseIds?: Set<string>
): Question {
  const isExcluded = (candId: string) =>
    candId === original.id || Boolean(excludeBaseIds?.has(candId));

  if (original.similarSiblingId && QUESTION_BY_ID[original.similarSiblingId] && !isExcluded(original.similarSiblingId)) {
    const picked = QUESTION_BY_ID[original.similarSiblingId];
    return { ...picked, id: `${picked.id}__sim_${suffixId}` };
  }

  const sameLessonCandidates = ALL_QUESTIONS.filter(
    (q) => q.lessonId === original.lessonId && !isExcluded(q.id)
  );
  if (sameLessonCandidates.length > 0) {
    const picked = sameLessonCandidates[0];
    return { ...picked, id: `${picked.id}__sim_${suffixId}` };
  }

  const sameSubjectCandidates = ALL_QUESTIONS.filter(
    (q) => q.subjectId === original.subjectId && q.difficulty === original.difficulty && !isExcluded(q.id)
  );
  if (sameSubjectCandidates.length > 0) {
    const picked = sameSubjectCandidates[0];
    return { ...picked, id: `${picked.id}__sim_${suffixId}` };
  }

  if (original.similarSiblingId && QUESTION_BY_ID[original.similarSiblingId]) {
    const picked = QUESTION_BY_ID[original.similarSiblingId];
    return { ...picked, id: `${picked.id}__sim_${suffixId}` };
  }

  const fallbackSameLesson = ALL_QUESTIONS.find(
    (q) => q.lessonId === original.lessonId && q.id !== original.id
  );
  if (fallbackSameLesson) {
    return { ...fallbackSameLesson, id: `${fallbackSameLesson.id}__sim_${suffixId}` };
  }
  return { ...original, id: `${original.id}__sim_${suffixId}` };
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function uniqueChoiceOptions(correct: string, candidates: string[]): string[] {
  const set = new Set<string>([correct]);
  for (const c of candidates) {
    if (set.size >= 4) break;
    if (c !== correct) set.add(c);
  }
  // deterministic/simple shuffle
  return Array.from(set).sort(() => Math.random() - 0.5);
}

function toRoman(num: number): string {
  const table: Array<[number, string]> = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = num;
  let out = '';
  for (const [val, sym] of table) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

export function generateSimilarQuestion(
  original: Question,
  excludeBaseIds?: Set<string>
): Question {
  const suffix = `${Date.now()}_${randInt(10, 999)}`;
  const candidate = buildSimilarQuestionCandidate(original, suffix, excludeBaseIds);
  if (isValidGeneratedQuestion(candidate)) {
    return candidate;
  }
  return pickValidatedFallback(original, suffix, excludeBaseIds);
}

function buildSimilarQuestionCandidate(
  original: Question,
  suffix: string,
  excludeBaseIds?: Set<string>
): Question {
  const spec = original.similarTemplate;
  const id = `${original.id}__sim_${suffix}`;

  if (!spec) {
    return pickValidatedFallback(original, suffix, excludeBaseIds);
  }

  switch (spec.kind) {
    case 'add-3digit': {
      const a = randInt(spec.min ?? 140, spec.max ?? 480);
      const isFourDigit = (spec.min ?? 0) >= 1000;
      const b = isFourDigit ? randInt(1120, 3890) : randInt(125, 395);
      const sum = a + b;
      return {
        ...original,
        id,
        type: 'single-choice',
        diagram: undefined,
        prompt: `Câu tương tự: Tính giá trị phép cộng ${a} + ${b} = ?`,
        options: uniqueChoiceOptions(String(sum), [
          String(sum - 10),
          String(sum + 10),
          String(sum + 100),
          String(sum - 1),
        ]),
        correctAnswer: String(sum),
        explanation: `Cộng lần lượt từ hàng đơn vị sang hàng lớn hơn: ${a} + ${b} = ${sum}.`,
        solutionSteps: [
          `Bước 1: Đặt tính ${a} + ${b} thẳng cột.`,
          `Bước 2: Cộng từ phải sang trái được kết quả ${sum}.`,
        ],
      };
    }

    case 'sub-3digit': {
      const isFourDigit = (spec.min ?? 0) >= 1000;
      const b = isFourDigit ? randInt(1150, 3250) : randInt(135, 385);
      const ans = isFourDigit
        ? randInt(Math.max(1000, Math.floor((spec.min ?? 2000) / 2)), Math.max(2000, Math.floor((spec.max ?? 8000) / 2)))
        : randInt(140, 480);
      const a = b + ans;
      return {
        ...original,
        id,
        type: 'fill-blank',
        diagram: undefined,
        prompt: `Câu tương tự: Tính giá trị phép trừ ${a} − ${b} = ...`,
        correctAnswer: String(ans),
        acceptedVariants: [String(ans)],
        explanation: `${a} − ${b} = ${ans} (Thử lại: ${ans} + ${b} = ${a}).`,
        solutionSteps: [
          `Bước 1: Đặt tính ${a} − ${b} thẳng hàng.`,
          `Bước 2: Trừ lần lượt từ phải sang trái được ${ans}.`,
        ],
      };
    }

    case 'find-unknown-add': {
      const known = randInt(125, 390);
      const x = randInt(140, 420);
      const total = known + x;
      return {
        ...original,
        id,
        type: 'fill-blank',
        prompt: `Câu tương tự: Tìm x biết x + ${known} = ${total}. Nhập giá trị của x:`,
        correctAnswer: String(x),
        acceptedVariants: [String(x)],
        explanation: `Muốn tìm số hạng chưa biết x, ta lấy Tổng trừ số hạng đã biết: x = ${total} − ${known} = ${x}.`,
        solutionSteps: [
          `Bước 1: x + ${known} = ${total}`,
          `Bước 2: x = ${total} − ${known}`,
          `Bước 3: x = ${x}.`,
        ],
      };
    }

    case 'find-unknown-mul-div': {
      const divisor = randInt(6, 9);
      const quotient = randInt(4, 9);
      const dividend = divisor * quotient;
      return {
        ...original,
        id,
        type: 'fill-blank',
        prompt: `Câu tương tự: Tìm x biết x × ${divisor} = ${dividend}. Nhập giá trị của x:`,
        correctAnswer: String(quotient),
        acceptedVariants: [String(quotient)],
        explanation: `Muốn tìm thừa số chưa biết, lấy tích chia cho thừa số đã biết: x = ${dividend} : ${divisor} = ${quotient}.`,
        solutionSteps: [
          `Bước 1: x × ${divisor} = ${dividend}`,
          `Bước 2: x = ${dividend} : ${divisor} = ${quotient}.`,
        ],
      };
    }

    case 'mul-table': {
      const a = randInt(spec.tableMin, spec.tableMax);
      const b = randInt(3, 9);
      const prod = a * b;
      return {
        ...original,
        id,
        type: 'single-choice',
        prompt: `Câu tương tự: Tính nhẩm ${a} × ${b} = ?`,
        options: uniqueChoiceOptions(String(prod), [
          String(prod + a),
          String(prod - a),
          String(prod + 2),
          String(a + b),
        ]),
        correctAnswer: String(prod),
        explanation: `Theo bảng nhân ${a}, ${a} × ${b} = ${prod}.`,
        solutionSteps: [`Áp dụng bảng nhân ${a}: ${a} × ${b} = ${prod}.`],
      };
    }

    case 'div-table': {
      const divisor = randInt(spec.tableMin, spec.tableMax);
      const q = randInt(4, 9);
      const dividend = divisor * q;
      return {
        ...original,
        id,
        type: 'fill-blank',
        prompt: `Câu tương tự: Có ${dividend} quyển vở chia đều vào ${divisor} phần. Mỗi phần có bao nhiêu quyển vở?`,
        correctAnswer: String(q),
        acceptedVariants: [`${q} quyển`, `${q} quyển vở`],
        explanation: `Số vở mỗi phần là ${dividend} : ${divisor} = ${q} quyển.`,
        solutionSteps: [`Phép chia: ${dividend} : ${divisor} = ${q}.`],
      };
    }

    case 'div-remainder': {
      const divisor = randInt(spec.divisorMin, spec.divisorMax);
      const q = randInt(4, 9);
      const rem = randInt(1, divisor - 1);
      const dividend = divisor * q + rem;
      const ans = `Thương ${q}, dư ${rem}`;
      return {
        ...original,
        id,
        type: 'single-choice',
        prompt: `Câu tương tự: Phép chia ${dividend} : ${divisor} có thương và số dư là:`,
        options: uniqueChoiceOptions(ans, [
          `Thương ${q - 1}, dư ${rem + divisor}`,
          `Thương ${q + 1}, dư 1`,
          `Thương ${q}, dư ${rem === 1 ? 2 : rem - 1}`,
          `Thương ${q}, dư 0`,
        ]),
        correctAnswer: ans,
        explanation: `${divisor} × ${q} = ${divisor * q}, còn dư ${dividend} − ${divisor * q} = ${rem} (${rem} < ${divisor}).`,
        solutionSteps: [
          `Bước 1: ${divisor} × ${q} = ${divisor * q} (gần ${dividend} nhất).`,
          `Bước 2: Số dư = ${dividend} − ${divisor * q} = ${rem}.`,
        ],
      };
    }

    case 'expr-order': {
      const a = randInt(20, 60);
      const b = randInt(4, 9);
      const c = randInt(2, 6);
      const val = a + b * c;
      const wrong = (a + b) * c;
      return {
        ...original,
        id,
        type: 'single-choice',
        prompt: `Câu tương tự: Tính giá trị biểu thức ${a} + ${b} × ${c}`,
        options: uniqueChoiceOptions(String(val), [
          String(wrong),
          String(val + 10),
          String(val - 4),
          String(a + b + c),
        ]),
        correctAnswer: String(val),
        explanation: `Thực hiện nhân trước: ${b} × ${c} = ${b * c}, sau đó cộng: ${a} + ${b * c} = ${val}.`,
        solutionSteps: [
          `Bước 1: ${a} + ${b} × ${c} = ${a} + ${b * c}`,
          `Bước 2: ${a} + ${b * c} = ${val}.`,
        ],
      };
    }

    case 'rect-perimeter': {
      const w = randInt(4, 8);
      const l = w + randInt(2, 6);
      const p = (l + w) * 2;
      return {
        ...original,
        id,
        type: 'fill-blank',
        diagram: { kind: 'rectangle', widthCm: l, heightCm: w },
        prompt: `Câu tương tự: Tính chu vi hình chữ nhật có chiều dài ${l} cm và chiều rộng ${w} cm (nhập số cm).`,
        correctAnswer: String(p),
        acceptedVariants: [`${p} cm`, `${p}cm`],
        explanation: `Chu vi hình chữ nhật = (${l} + ${w}) × 2 = ${l + w} × 2 = ${p} cm.`,
        solutionSteps: [
          `Bước 1: Nửa chu vi là ${l} + ${w} = ${l + w} (cm).`,
          `Bước 2: Chu vi là ${l + w} × 2 = ${p} (cm).`,
        ],
      };
    }

    case 'square-perimeter': {
      const side = randInt(4, 9);
      const p = side * 4;
      const area = side * side;
      return {
        ...original,
        id,
        type: 'single-choice',
        diagram: { kind: 'square', sideCm: side },
        prompt: `Câu tương tự: Hình vuông có cạnh dài ${side} cm. Chu vi của hình vuông đó là bao nhiêu?`,
        options: uniqueChoiceOptions(`${p} cm`, [
          `${area} cm`,
          `${side * 2} cm`,
          `${p + 4} cm`,
          `${p - 4} cm`,
        ]),
        correctAnswer: `${p} cm`,
        explanation: `Chu vi hình vuông = cạnh × 4 = ${side} × 4 = ${p} cm (còn ${area} cm² là diện tích).`,
        solutionSteps: [`Chu vi = ${side} × 4 = ${p} (cm).`],
      };
    }

    case 'rect-area': {
      const w = randInt(3, 7);
      const l = w + randInt(2, 5);
      const area = l * w;
      return {
        ...original,
        id,
        type: 'fill-blank',
        diagram: { kind: 'rectangle', widthCm: l, heightCm: w },
        prompt: `Câu tương tự: Hình chữ nhật có chiều dài ${l} cm và chiều rộng ${w} cm. Diện tích hình chữ nhật là bao nhiêu cm²?`,
        correctAnswer: String(area),
        acceptedVariants: [`${area} cm2`, `${area} cm²`],
        explanation: `Diện tích hình chữ nhật = ${l} × ${w} = ${area} cm².`,
        solutionSteps: [`Diện tích = chiều dài × chiều rộng = ${l} × ${w} = ${area} (cm²).`],
      };
    }

    case 'unit-length-mm': {
      const cm = randInt(3, 12);
      const mm = cm * 10;
      return {
        ...original,
        id,
        type: 'fill-blank',
        prompt: `Câu tương tự: Đổi đơn vị ${cm} cm = ... mm (nhập số)`,
        correctAnswer: String(mm),
        acceptedVariants: [`${mm} mm`],
        explanation: `Vì 1 cm = 10 mm nên ${cm} cm = ${cm} × 10 = ${mm} mm.`,
        solutionSteps: [`1 cm = 10 mm => ${cm} cm = ${mm} mm.`],
      };
    }

    case 'unit-mass-g': {
      const kg = randInt(1, 4);
      const g = randInt(150, 850);
      const total = kg * 1000 + g;
      return {
        ...original,
        id,
        type: 'fill-blank',
        prompt: `Câu tương tự: Đổi ${kg} kg ${g} g = ... g (nhập số)`,
        correctAnswer: String(total),
        acceptedVariants: [`${total} g`],
        explanation: `${kg} kg = ${kg * 1000} g. Cộng thêm ${g} g được ${total} g.`,
        solutionSteps: [`Bước 1: ${kg} kg = ${kg * 1000} g.`, `Bước 2: ${kg * 1000} + ${g} = ${total} (g).`],
      };
    }

    case 'word-two-step-more': {
      const first = randInt(14, 35);
      const diff = randInt(5, 14);
      const second = first + diff;
      const total = first + second;
      return {
        ...original,
        id,
        type: 'word-problem',
        prompt: `Câu tương tự: Tổ Một trồng được ${first} cây xanh, Tổ Hai trồng được nhiều hơn Tổ Một ${diff} cây xanh. Hỏi cả hai tổ trồng được bao nhiêu cây xanh?`,
        correctAnswer: String(total),
        acceptedVariants: [`${total} cây`, `${total} cây xanh`],
        explanation: `Tổ Hai trồng: ${first} + ${diff} = ${second} (cây). Cả hai tổ trồng: ${first} + ${second} = ${total} (cây).`,
        solutionSteps: [
          `Bước 1: Số cây Tổ Hai trồng được là: ${first} + ${diff} = ${second} (cây).`,
          `Bước 2: Cả hai tổ trồng được là: ${first} + ${second} = ${total} (cây).`,
          `Đáp số: ${total} cây xanh.`,
        ],
      };
    }

    case 'compare-10000': {
      const thousands = randInt(2, 8);
      const hundreds = randInt(1, 8);
      const tens = randInt(5, 9);
      const num = thousands * 1000 + hundreds * 100 + tens * 10;
      const rounded = thousands * 1000 + (hundreds + 1) * 100;
      return {
        ...original,
        id,
        type: 'fill-blank',
        prompt: `Câu tương tự: Làm tròn số ${num} đến hàng trăm ta được số nào?`,
        correctAnswer: String(rounded),
        acceptedVariants: [rounded.toLocaleString('vi-VN').replace(/\./g, ' ')],
        explanation: `Chữ số hàng chục là ${tens} (>= 5) nên làm tròn lên thành ${rounded}.`,
        solutionSteps: [
          `Bước 1: Hàng chục của ${num} là ${tens}.`,
          `Bước 2: Vì ${tens} >= 5 nên làm tròn lên hàng trăm được ${rounded}.`,
        ],
      };
    }

    case 'roman-numeral': {
      const n = randInt(4, 19);
      const roman = toRoman(n);
      return {
        ...original,
        id,
        type: 'single-choice',
        prompt: `Câu tương tự: Số La Mã ${roman} biểu diễn số tự nhiên nào?`,
        options: uniqueChoiceOptions(String(n), [
          String(n + 1),
          String(Math.max(1, n - 1)),
          String(n + 2),
          String(n === 14 ? 16 : 14),
        ]),
        correctAnswer: String(n),
        explanation: `Trong chữ số La Mã, I = 1, V = 5, X = 10 nên ${roman} = ${n}.`,
        solutionSteps: [`Giải mã từng kí hiệu của ${roman} ta được số ${n}.`],
      };
    }
  }
}
