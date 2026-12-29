import { describe, expect, it } from 'vitest';
import { startOrResumeTask, toggleTaskStep, updateChildAccessibilityPrefs } from '@parenting-tools/application';
import { CHILD_TOUCH_TARGET_DP, MIN_TOUCH_TARGET_DP } from '@parenting-tools/design-tokens';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  evaluateTaskTimer,
  type SchoolEvent,
  type TaskInstance,
} from '@parenting-tools/domain';
import { resolveMobileAccessibilityTheme } from '../src/accessibility/mobile-theme';
import { buildMeuDiaModel } from '../src/screens/meu-dia-model';
import {
  authenticateMobileGuardian,
  createMobileDemoStore,
  MOBILE_DEMO_FAMILY_ID,
  MOBILE_DEMO_GUARDIAN_PIN,
  verifyGuardianPin,
} from '../src/session/mobile-family-store';

describe('Mobile Accessibility Theme Engine (Card #07)', () => {
  it('applies all 5 preferences with touch targets >= 48dp (64dp in Simple Mode)', () => {
    const standard = resolveMobileAccessibilityTheme(DEFAULT_ACCESSIBILITY_PREFERENCES);
    expect(standard.minTouchTargetDp).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_DP);
    expect(standard.activeTouchTargetDp).toBe(48);
    expect(standard.fonts.body).toBe('AtkinsonHyperlegibleNext_400Regular');
    expect(standard.borderWidth).toBe(1);
    expect(standard.animationDurationMs).toBeGreaterThan(0);

    for (const scale of [1, 1.15, 1.3, 1.5] as const) {
      const scaled = resolveMobileAccessibilityTheme({
        ...DEFAULT_ACCESSIBILITY_PREFERENCES,
        fontScale: scale,
      });
      expect(scaled.typeScale.body).toBe(Math.round(16 * scale * 100) / 100);
    }

    const custom = resolveMobileAccessibilityTheme({
      fontScale: 1.3,
      theme: 'dark',
      highContrast: true,
      dyslexiaFont: true,
      simpleMode: true,
      reducedMotion: true,
      soundEnabled: false,
    });

    expect(custom.palette.background).toBe('#000000');
    expect(custom.borderWidth).toBe(2);
    expect(custom.fonts.body).toBe('Lexend_400Regular');
    expect(custom.letterSpacing).toBeGreaterThan(0);
    expect(custom.activeTouchTargetDp).toBe(CHILD_TOUCH_TARGET_DP);
    expect(custom.animationDurationMs).toBe(0);
    expect(custom.preferences.soundEnabled).toBe(false);
  });
});

describe('Mobile Device Login, PIN Protection & Meu Dia Model (Card #11)', () => {
  it('authenticates guardian login, protects return with PIN, and persists child preferences', async () => {
    const failLogin = authenticateMobileGuardian('ana@silva.dev', 'errada');
    expect(failLogin.ok).toBe(false);

    const okLogin = authenticateMobileGuardian('ana@silva.dev', 'Demo1234!');
    expect(okLogin.ok).toBe(true);

    const shortPin = verifyGuardianPin('12', MOBILE_DEMO_GUARDIAN_PIN);
    expect(shortPin.ok).toBe(false);
    const wrongPin = verifyGuardianPin('9999', MOBILE_DEMO_GUARDIAN_PIN);
    expect(wrongPin.ok).toBe(false);
    expect(wrongPin.ok === false ? wrongPin.error : '').toContain('PIN incorreto');

    const validPin = verifyGuardianPin('1234', MOBILE_DEMO_GUARDIAN_PIN);
    expect(validPin.ok).toBe(true);

    const store = await createMobileDemoStore(new Date('2026-12-28T10:00:00.000Z'));
    await updateChildAccessibilityPrefs(store, {
      familyId: MOBILE_DEMO_FAMILY_ID,
      actorUid: 'lucas-uid',
      childId: 'lucas',
      prefs: { highContrast: true, fontScale: 1.5 },
      nowIso: '2026-12-28T10:05:00.000Z',
    });
    const lucas = await store.families.getChild(MOBILE_DEMO_FAMILY_ID, 'lucas');
    expect(lucas?.accessibilityPrefs.highContrast).toBe(true);
    expect(lucas?.accessibilityPrefs.fontScale).toBe(1.5);
  });

  it('segments tasks and school reminders across Manhã, Tarde and Noite and simplifies view in Simple Mode', () => {
    const baseTask: Omit<TaskInstance, 'id' | 'period' | 'title' | 'status'> = {
      familyId: MOBILE_DEMO_FAMILY_ID,
      templateId: 'tpl',
      childId: 'marina',
      scheduledDate: '2026-12-28',
      orderIndex: 0,
      icon: 'book',
      skillCategory: 'STUDIES',
      steps: [],
      confirmationLevel: 'AUTO',
      points: 10,
      choiceMode: 'NONE',
      hadHelpRequest: false,
      helpRequests: [],
      createdAt: '2026-12-28T08:00:00.000Z',
      updatedAt: '2026-12-28T08:00:00.000Z',
    };

    const tasks: TaskInstance[] = [
      { ...baseTask, id: 't1', period: 'MORNING', title: 'Escovar dentes', status: 'COMPLETED' },
      {
        ...baseTask,
        id: 't2',
        period: 'AFTERNOON',
        title: 'Estudar',
        status: 'PENDING',
        orderIndex: 1,
      },
      {
        ...baseTask,
        id: 't3',
        period: 'NIGHT',
        title: 'Arrumar mochila',
        status: 'PENDING',
        orderIndex: 2,
      },
    ];

    const schoolEvents: SchoolEvent[] = [
      {
        id: 'e1',
        familyId: MOBILE_DEMO_FAMILY_ID,
        childId: 'marina',
        title: 'Entrega de Ciências',
        type: 'ASSIGNMENT',
        date: '2026-12-28',
        time: '13:30',
        createdBy: 'ana-uid',
        createdAt: '2026-12-28T08:00:00.000Z',
        updatedAt: '2026-12-28T08:00:00.000Z',
      },
    ];

    const standardModel = buildMeuDiaModel({
      tasks,
      schoolEvents,
      todayDateStr: '2026-12-28',
      simpleMode: false,
    });
    expect(standardModel.showSecondaryMetrics).toBe(true);
    expect(standardModel.showFullTimeline).toBe(true);
    expect(standardModel.completedCount).toBe(1);
    expect(standardModel.featuredTask?.id).toBe('t2');
    expect(standardModel.sections.map((s) => s.label)).toEqual(['Manhã', 'Tarde', 'Noite']);
    expect(standardModel.sections[1]?.schoolEvents.map((e) => e.id)).toEqual(['e1']);

    const simpleModel = buildMeuDiaModel({
      tasks,
      schoolEvents,
      todayDateStr: '2026-12-28',
      simpleMode: true,
    });
    expect(simpleModel.showSecondaryMetrics).toBe(false);
    expect(simpleModel.showFullTimeline).toBe(false);
    expect(simpleModel.canGoPrevious).toBe(true);
    expect(simpleModel.canGoNext).toBe(true);
    expect(simpleModel.todaySchoolReminder?.id).toBe('e1');
  });
});

describe('Guided Task and Focus Mode (Card #14)', () => {
  it('provides seeded steps and a timer that warns without failing the task', async () => {
    const store = await createMobileDemoStore(new Date('2026-12-28T10:00:00.000Z'));
    const task = await store.tasks.getInstance(
      MOBILE_DEMO_FAMILY_ID,
      'lucas-escovar_2026-12-28',
    );

    expect(task?.steps).toHaveLength(3);
    expect(task?.timerMinutes).toBe(5);

    await startOrResumeTask(store, {
      familyId: MOBILE_DEMO_FAMILY_ID,
      actorUid: 'lucas-uid',
      instanceId: 'lucas-escovar_2026-12-28',
      nowIso: '2026-12-28T10:01:00.000Z',
    });

    const stepped = await toggleTaskStep(store, {
      familyId: MOBILE_DEMO_FAMILY_ID,
      actorUid: 'lucas-uid',
      instanceId: 'lucas-escovar_2026-12-28',
      stepId: 'pegar-escova',
      completed: true,
      nowIso: '2026-12-28T10:02:00.000Z',
    });
    expect(stepped.steps.find((step) => step.id === 'pegar-escova')?.completed).toBe(true);

    const beforeEnd = evaluateTaskTimer({
      timerMinutes: 5,
      elapsedSeconds: 240,
      soundEnabled: true,
      reducedMotion: false,
    });
    expect(beforeEnd.remainingSeconds).toBe(60);
    expect(beforeEnd.isTimeUp).toBe(false);

    const atEnd = evaluateTaskTimer({
      timerMinutes: 5,
      elapsedSeconds: 301,
      soundEnabled: false,
      reducedMotion: true,
    });
    expect(atEnd.remainingSeconds).toBe(0);
    expect(atEnd.isTimeUp).toBe(true);
    expect(atEnd.shouldEmitSoftWarning).toBe(true);
    expect(atEnd.shouldEmitSound).toBe(false);
    expect(atEnd.shouldFailTask).toBe(false);
  });
});
