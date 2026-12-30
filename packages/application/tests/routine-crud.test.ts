import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  InMemoryStore,
  type TaskTemplate,
} from '@parenting-tools/domain';
import {
  createFamily,
  listTaskTemplates,
  materializeDailyTasks,
  retireTaskTemplates,
  saveTaskActivity,
  startOrResumeTask,
  upsertChildProfile,
} from '../src/index.js';

const familyId = 'fam';
const actorUid = 'ana';
const today = '2026-12-28'; // Monday
const tomorrow = '2026-12-29';
const nowIso = `${today}T12:00:00.000Z`;

async function setup() {
  const store = new InMemoryStore();
  await createFamily(store, {
    familyId,
    familyName: 'F',
    ownerUid: actorUid,
    ownerName: 'Ana',
    ownerEmail: 'ana@silva.dev',
    nowIso,
  });
  for (const childId of ['lucas', 'marina']) {
    await upsertChildProfile(store, {
      familyId,
      actorUid,
      childId,
      authUid: `${childId}-uid`,
      name: childId,
      age: 9,
      avatarIcon: 'sprout',
      pinHash: '1234',
      accessibilityPrefs: DEFAULT_ACCESSIBILITY_PREFERENCES,
      nowIso,
    });
  }
  return store;
}

function template(id: string, patch: Partial<TaskTemplate> = {}): TaskTemplate {
  return {
    id,
    familyId,
    childId: 'lucas',
    title: id,
    icon: 'bed',
    skillCategory: 'ORGANIZATION',
    steps: [],
    recurrence: { frequency: 'DAILY', startDate: today },
    period: 'MORNING',
    confirmationLevel: 'AUTO',
    points: 10,
    choiceMode: 'NONE',
    active: true,
    createdBy: actorUid,
    createdAt: nowIso,
    updatedAt: nowIso,
    ...patch,
  };
}

const save = (store: InMemoryStore, templates: TaskTemplate[], replace: string[] = []) =>
  saveTaskActivity(store, {
    familyId,
    actorUid,
    templates,
    replaceTemplateIds: replace,
    todayStr: today,
    nowIso,
  });

const day = (store: InMemoryStore, date: string, childId = 'lucas') =>
  store.tasks.listInstancesByChildAndDate(familyId, childId, date);

const materialize = (store: InMemoryStore, dateStr: string) =>
  materializeDailyTasks(store, { familyId, childId: 'lucas', dateStr, nowIso });

const block = (ids: string[]) =>
  ids.map((id) => template(id, { choiceMode: 'PICK_ONE_OF_THREE', choiceGroupId: 'grp' }));

describe('Routine CRUD', () => {
  it('shows a new task today right away', async () => {
    const store = await setup();
    await save(store, [template('cama')]);
    expect((await day(store, today)).map((t) => t.title)).toEqual(['cama']);
  });

  it('edits only PENDING occurrences and keeps started ones as they were', async () => {
    const store = await setup();
    await save(store, [template('cama')]);
    await materialize(store, tomorrow);
    const [current] = await day(store, today);
    await startOrResumeTask(store, {
      familyId,
      actorUid: 'lucas-uid',
      instanceId: current!.id,
      nowIso,
    });

    await save(store, [template('cama', { title: 'Novo', points: 30 })], ['cama']);

    expect((await day(store, today))[0]).toMatchObject({ title: 'cama', points: 10 });
    expect((await day(store, tomorrow))[0]).toMatchObject({ title: 'Novo', points: 30 });
  });

  it('removes pending occurrences on days the new recurrence drops', async () => {
    const store = await setup();
    await save(store, [template('cama')]);
    await materialize(store, tomorrow);
    const tuesdaysOnly = { frequency: 'WEEKLY' as const, daysOfWeek: [2], startDate: today };

    await save(store, [template('cama', { recurrence: tuesdaysOnly })], ['cama']);

    expect(await day(store, today)).toEqual([]);
    expect(await day(store, tomorrow)).toHaveLength(1);
  });

  it('deleting hides the task and keeps history', async () => {
    const store = await setup();
    await save(store, [template('cama')]);
    await materialize(store, tomorrow);
    const [current] = await day(store, today);
    await startOrResumeTask(store, {
      familyId,
      actorUid: 'lucas-uid',
      instanceId: current!.id,
      nowIso,
    });

    await retireTaskTemplates(store, {
      familyId,
      actorUid,
      templateIds: ['cama'],
      todayStr: today,
      nowIso,
    });

    expect(await listTaskTemplates(store, { familyId, actorUid })).toEqual([]);
    expect(await day(store, today)).toHaveLength(1);
    expect(await day(store, tomorrow)).toEqual([]);
  });

  it('moves a task to another child without rewriting the first child history', async () => {
    const store = await setup();
    await save(store, [template('cama')]);

    const [moved] = await save(store, [template('cama', { childId: 'marina' })], ['cama']);

    expect(moved!.id).not.toBe('cama');
    expect(await day(store, today)).toEqual([]);
    expect(await day(store, today, 'marina')).toHaveLength(1);
    expect((await store.tasks.getTemplate(familyId, 'cama'))?.active).toBe(false);
  });

  it('turns a task into a 3-option block and back', async () => {
    const store = await setup();
    await save(store, [template('a')]);

    await save(store, block(['a', 'b', 'c']), ['a']);
    expect(await day(store, today)).toHaveLength(3);
    expect(new Set((await day(store, today)).map((t) => t.orderIndex)).size).toBe(3);

    await save(store, [template('a')], ['a', 'b', 'c']);
    expect((await day(store, today)).map((t) => t.templateId)).toEqual(['a']);
    expect(await listTaskTemplates(store, { familyId, actorUid })).toHaveLength(1);
  });

  it('rejects an incomplete block and non-guardians', async () => {
    const store = await setup();
    await expect(save(store, block(['a', 'b']))).rejects.toThrow(/exactly 3/);
    await expect(
      saveTaskActivity(store, {
        familyId,
        actorUid: 'lucas-uid',
        templates: [template('x')],
        todayStr: today,
        nowIso,
      }),
    ).rejects.toThrow(/not authorized/);
  });
});
