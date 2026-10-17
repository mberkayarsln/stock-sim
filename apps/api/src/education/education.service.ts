import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CONTENT, LEVELS, LESSON_BY_ID, LESSON_ORDER, Lesson, lessonEntry } from './content';
import { Language } from '../common/i18n/language';
import { ProgramDayState, ProgramState, programState } from './program';
import { EntitlementService } from '../billing/entitlement.service';
import { ProRequiredException } from '../billing/pro-required.exception';
import { FREE_LESSON_LEVELS } from '../billing/pro-limits';

export interface LessonRef {
  id: string;
  code: string;
  title: string;
}

export interface LessonListItem {
  id: string;
  code: string;
  title: string;
  duration: number;
  completed: boolean;
  hasTask: boolean;
  taskCompleted: boolean;
  locked: boolean;
  pro: boolean;
  current: boolean;
}

export interface LevelView {
  n: number;
  title: string;
  sub: string;
  soon: boolean;
  locked: boolean;
  pro: boolean;
  lessonCount: number;
  completedCount: number;
  lessons: LessonListItem[];
}

export interface ContinueView {
  lessonId: string;
  levelTitle: string;
  code: string;
  title: string;
  goal: string;
  steps: number;
  pro: boolean;
}

export interface ProgramView {
  streak: number;
  done: number;
  finished: boolean;
  next: { day: number; available: boolean; unlocksAt: string | null } | null;
  days: { day: number; state: ProgramDayState }[];
  missed: boolean;
}

export interface OverviewView {
  program: ProgramView;
  completedCount: number;
  totalCount: number;
  continue: ContinueView | null;
  levels: LevelView[];
}

function levelTitle(n: number, lang: Language): string {
  return lang === 'tr' ? `Seviye ${n}` : `Level ${n}`;
}

function lessonSteps(lesson: Lesson): number {
  return lesson.cards.length + lesson.quiz.length + (lesson.task ? 1 : 0);
}

@Injectable()
export class EducationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementService,
  ) {}

  private proLocked(levelN: number, lessonId: string, done: Set<string>, limited: boolean): boolean {
    return limited && levelN > FREE_LESSON_LEVELS && !done.has(lessonId);
  }

  lessonRef(id: string, lang: Language): LessonRef | null {
    const entry = lessonEntry(id, lang);
    return entry ? { id, code: entry.lesson.code, title: entry.lesson.title } : null;
  }

  async canOpen(userId: string, id: string): Promise<boolean> {
    const entry = LESSON_BY_ID.get(id);
    if (!entry) return false;
    const done = await this.completedIds(userId);
    if (this.proLocked(entry.level.n, id, done, await this.entitlements.limited(userId))) return false;
    return this.isUnlocked(id, done, entry.level.soon);
  }

  private async programState(userId: string, checkFinished = true): Promise<ProgramState> {
    const rows = await this.prisma.programDay.findMany({ where: { userId }, select: { day: true, completedAt: true } });
    const finished = checkFinished && (await this.prisma.lessonProgress.count({ where: { userId } })) >= LESSON_ORDER.length;
    return programState(rows, new Date(), finished);
  }

  private programView(state: ProgramState): ProgramView {
    return {
      streak: state.streak,
      done: state.done,
      finished: state.finished,
      next: state.next ? { day: state.next.day, available: state.next.available, unlocksAt: state.next.unlocksAt?.toISOString() ?? null } : null,
      days: state.days,
      missed: state.missed,
    };
  }

  private async completedIds(userId: string): Promise<Set<string>> {
    const rows = await this.prisma.lessonProgress.findMany({ where: { userId }, select: { lessonId: true } });
    return new Set(rows.map((r) => r.lessonId));
  }

  async getOverview(userId: string, lang: Language): Promise<OverviewView> {
    const done = await this.completedIds(userId);
    const program = await this.programState(userId);
    const taskRows = await this.prisma.lessonProgress.findMany({
      where: { userId, taskCompletedAt: { not: null } },
      select: { lessonId: true },
    });
    const tasksDone = new Set(taskRows.map((r) => r.lessonId));
    const limited = await this.entitlements.limited(userId);

    let previousLevelComplete = true;
    let currentAssigned = false;
    const levels: LevelView[] = [];

    for (const level of CONTENT[lang]) {
      const levelLocked = level.soon || !previousLevelComplete;
      let previousLessonComplete = true;
      const lessons: LessonListItem[] = level.lessons.map((lesson) => {
        const completed = done.has(lesson.id);
        const locked = levelLocked || !previousLessonComplete;
        const current = !locked && !completed && !currentAssigned;
        if (current) currentAssigned = true;
        previousLessonComplete = completed;
        return {
          id: lesson.id,
          code: lesson.code,
          title: lesson.title,
          duration: lesson.duration,
          completed,
          hasTask: !!lesson.task,
          taskCompleted: tasksDone.has(lesson.id),
          locked,
          pro: this.proLocked(level.n, lesson.id, done, limited),
          current,
        };
      });
      const completedCount = lessons.filter((l) => l.completed).length;
      levels.push({
        n: level.n,
        title: level.title,
        sub: level.sub,
        soon: level.soon,
        locked: levelLocked,
        pro: limited && level.n > FREE_LESSON_LEVELS,
        lessonCount: level.lessons.length,
        completedCount,
        lessons,
      });
      previousLevelComplete = level.lessons.length > 0 && completedCount === level.lessons.length;
    }

    let cont: ContinueView | null = null;
    for (const level of CONTENT[lang]) {
      const target = level.lessons.find((l) => !done.has(l.id));
      if (target && !level.soon) {
        cont = { lessonId: target.id, levelTitle: levelTitle(level.n, lang), code: target.code, title: target.title, goal: target.goal, steps: lessonSteps(target), pro: this.proLocked(level.n, target.id, done, limited) };
        break;
      }
    }

    const totalCount = LEVELS.reduce((s, l) => s + l.lessons.length, 0);
    return { program: this.programView(program), completedCount: done.size, totalCount, continue: cont, levels };
  }

  async getLesson(userId: string, id: string, lang: Language) {
    const entry = lessonEntry(id, lang);
    if (!entry) {
      throw new NotFoundException('Lesson not found');
    }
    const done = await this.completedIds(userId);
    if (!this.isUnlocked(entry.lesson.id, done, entry.level.soon)) {
      throw new ForbiddenException('Lesson is locked');
    }
    if (this.proLocked(entry.level.n, entry.lesson.id, done, await this.entitlements.limited(userId))) {
      throw new ProRequiredException('LESSONS');
    }
    const progress = await this.prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId: id } },
    });
    return {
      taskCompleted: !!progress?.taskCompletedAt,
      id: entry.lesson.id,
      code: entry.lesson.code,
      levelTitle: levelTitle(entry.level.n, lang),
      title: entry.lesson.title,
      goal: entry.lesson.goal,
      duration: entry.lesson.duration,
      cards: entry.lesson.cards,
      quiz: entry.lesson.quiz,
      task: entry.lesson.task ?? null,
      completed: done.has(entry.lesson.id),
    };
  }

  async complete(userId: string, id: string): Promise<{ completed: boolean; programDay: number | null }> {
    const entry = LESSON_BY_ID.get(id);
    if (!entry) {
      throw new NotFoundException('Lesson not found');
    }
    if (entry.level.n > FREE_LESSON_LEVELS && (await this.entitlements.limited(userId)) && !(await this.completedIds(userId)).has(id)) {
      throw new ProRequiredException('LESSONS');
    }
    const existing = await this.prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId, lessonId: id } }, select: { id: true } });
    await this.prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId: id } },
      update: {},
      create: { userId, lessonId: id },
    });
    let programDay: number | null = null;
    if (!existing) {
      const state = await this.programState(userId, false);
      if (state.next?.available) {
        const created = await this.prisma.programDay.createMany({ data: [{ userId, day: state.next.day, lessonId: id }], skipDuplicates: true });
        if (created.count > 0) programDay = state.next.day;
      }
    }
    return { completed: true, programDay };
  }

  async completeTask(userId: string, id: string): Promise<{ taskCompleted: boolean }> {
    const entry = LESSON_BY_ID.get(id);
    if (!entry || !entry.lesson.task) {
      throw new NotFoundException('Task not found');
    }
    const existing = await this.prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId: id } },
    });
    if (existing?.taskCompletedAt) {
      return { taskCompleted: true };
    }
    await this.prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId: id } },
      update: { taskCompletedAt: new Date() },
      create: { userId, lessonId: id, taskCompletedAt: new Date() },
    });
    return { taskCompleted: true };
  }

  private isUnlocked(lessonId: string, done: Set<string>, soon: boolean): boolean {
    if (soon) return false;
    let previousLevelComplete = true;
    for (const level of LEVELS) {
      const levelLocked = level.soon || !previousLevelComplete;
      let previousLessonComplete = true;
      for (const lesson of level.lessons) {
        if (lesson.id === lessonId) return !levelLocked && previousLessonComplete;
        previousLessonComplete = done.has(lesson.id);
      }
      previousLevelComplete = level.lessons.length > 0 && level.lessons.every((l) => done.has(l.id));
    }
    return false;
  }
}
