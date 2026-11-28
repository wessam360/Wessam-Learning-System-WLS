/**
 * Deterministic per-student random question selector + option shuffler.
 * Uses FNV-1a hash + Mulberry32 PRNG + Fisher-Yates shuffle so:
 *  - Every student gets a distinct random subset of questions from the bulk pool.
 *  - Options within each question are shuffled per student.
 *  - The same (quizId, studentId) always gets the exact same subset, order,
 *    and option permutation across page refreshes, submission grading,
 *    and post-deadline review.
 *  - shuffleSeed (incremented on tab switch) reshuffles questions and options.
 */

function fnv1aHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function selectQuestionsForStudent<T>(
  allQuestions: T[],
  questionsPerStudent: number | null | undefined,
  quizId: string,
  studentId: string,
  shuffleSeed: number = 0
): T[] {
  const seedSuffix = shuffleSeed > 0 ? `:${shuffleSeed}` : '';
  if (!questionsPerStudent || questionsPerStudent <= 0 || questionsPerStudent >= allQuestions.length) {
    // Still shuffle all questions for order variation
    const copy = allQuestions.slice();
    const rng = mulberry32(fnv1aHash(`${quizId}:${studentId}:order${seedSuffix}`));
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const copy = allQuestions.slice();
  const rng = mulberry32(fnv1aHash(`${quizId}:${studentId}${seedSuffix}`));

  // Partial Fisher-Yates shuffle to pick `questionsPerStudent` items
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy.slice(0, questionsPerStudent);
}

/**
 * Deterministically shuffle options for a given question per student.
 * shuffleSeed changes the permutation (used on tab switch).
 */
export function shuffleOptionsForStudent(
  options: string[],
  correctOption: number,
  quizId: string,
  studentId: string,
  questionId: string,
  shuffleSeed: number = 0
): { shuffledOptions: string[]; shuffledCorrect: number } {
  const seedSuffix = shuffleSeed > 0 ? `:${shuffleSeed}` : '';
  const copy = options.slice();
  const rng = mulberry32(fnv1aHash(`${quizId}:${studentId}:${questionId}:opts${seedSuffix}`));

  // Fisher-Yates shuffle
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  // Find new correct index
  const shuffledCorrect = copy.indexOf(options[correctOption]);

  return { shuffledOptions: copy, shuffledCorrect };
}