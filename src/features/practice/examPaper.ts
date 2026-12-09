import { questionCategory, questionPoints, type MockTestConfig, type Question } from '@/types/content';
import { drawVaried } from './lessonOrder';

export function canBuildExam(bank: Question[], config: MockTestConfig): boolean {
  if (bank.length < config.questionCount) return false;
  if (config.weights) {
    return Object.entries(config.weights).every(([category, grid]) =>
      Object.entries(grid).every(([points, count]) => bank.filter((q) =>
        questionCategory(q) === category && questionPoints(q) === Number(points)).length >= count));
  }
  if (config.composition) return Object.entries(config.composition).every(([category, count]) =>
    bank.filter((q) => questionCategory(q) === category).length >= count);
  return true;
}

/** Never disguise an incomplete package as a full, differently weighted exam. */
export function buildExamPaper(bank: Question[], config: MockTestConfig, random = Math.random): Question[] {
  if (!canBuildExam(bank, config)) return [];
  if (config.weights) {
    const sections: Question[] = [];
    for (const category of ['basic', 'specialist'] as const) {
      const selected: Question[] = [];
      for (const [points, count] of Object.entries(config.weights[category])) {
        const pool = bank.filter((q) => questionCategory(q) === category && questionPoints(q) === Number(points));
        selected.push(...drawVaried(pool, count, random));
      }
      // Polish basic questions precede specialist ones; randomize within each class.
      sections.push(...drawVaried(selected, selected.length, random));
    }
    return sections;
  }
  if (config.composition) return (['basic', 'specialist'] as const).flatMap((category) =>
    drawVaried(bank.filter((q) => questionCategory(q) === category), config.composition![category], random));
  return drawVaried(bank, config.questionCount, random);
}
