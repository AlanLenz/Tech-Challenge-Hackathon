import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  completeTask,
  getWeeklyOrDailyTimeline,
  pauseTask,
  requestTaskHelp,
  startOrResumeTask,
  toggleTaskStep,
} from '@parenting-tools/application';
import { RADII, SPACING } from '@parenting-tools/design-tokens';
import type { HelpRequestTag, SchoolEvent, TaskInstance } from '@parenting-tools/domain';
import { useMobileAccessibility } from '../accessibility/AccessibilityProvider';
import { AccessibilityModal } from '../components/ui/AccessibilityModal';
import { GuidedTaskModal } from '../components/guided-task/GuidedTaskModal';
import { PinGateModal } from '../components/ui/PinGateModal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { TactileButton } from '../components/ui/TactileButton';
import type { RootStackParamList } from '../navigation/types';
import { toMobileDateStr } from '../session/mobile-family-store';
import { useMobileSession } from '../session/MobileSessionContext';
import { buildMeuDiaModel, isTaskOpen, PERIOD_LABELS } from './meu-dia-model';

type Props = NativeStackScreenProps<RootStackParamList, 'ChildHome'>;

const TASK_EMOJI: Record<string, string> = {
  toothbrush: '🪥',
  sprout: '🌱',
  blocks: '🧱',
  bed: '🛏',
  book: '📚',
  backpack: '🎒',
  star: '⭐',
};

const HELP_OPTIONS: readonly { tag: HelpRequestTag; label: string; symbol: string }[] = [
  { tag: 'DID_NOT_UNDERSTAND', label: 'Não entendi', symbol: '🤔' },
  { tag: 'NEED_MATERIAL', label: 'Falta material', symbol: '📦' },
  { tag: 'TOO_TIRED', label: 'Estou com cansaço', symbol: '😮‍💨' },
  { tag: 'OTHER', label: 'Outra coisa', symbol: '💬' },
];

const SCHOOL_EVENT_LABEL: Record<SchoolEvent['type'], string> = {
  EXAM: 'Prova',
  ASSIGNMENT: 'Entrega',
  EVENT: 'Evento',
};

function greetingByHour(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function ChildHomeScreen({ route, navigation }: Props) {
  const { childId } = route.params;
  const { preferences, theme } = useMobileAccessibility();
  const { palette } = theme;
  const { store, familyId, childrenList, clearActiveChild, unlockGuardianWithPin } =
    useMobileSession();

  const child = childrenList.find((item) => item.id === childId);
  const actorUid = child?.authUid ?? `${childId}-uid`;
  const firstName = child?.name.split(' ')[0] ?? 'Você';

  const [tasks, setTasks] = useState<TaskInstance[]>([]);
  const [schoolEvents, setSchoolEvents] = useState<SchoolEvent[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [helpTask, setHelpTask] = useState<TaskInstance | null>(null);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [guidedOpen, setGuidedOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  const todayStr = useMemo(() => toMobileDateStr(new Date()), []);

  const loadData = useCallback(async () => {
    if (!store) return;
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 6);
    const timeline = await getWeeklyOrDailyTimeline(store, {
      familyId,
      actorUid,
      startDate: todayStr,
      endDate: toMobileDateStr(endDate),
      childId,
    });
    setTasks(timeline.tasks.filter((task) => task.scheduledDate === todayStr));
    setSchoolEvents(timeline.schoolEvents);
  }, [store, familyId, actorUid, todayStr, childId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const model = useMemo(
    () =>
      buildMeuDiaModel({
        tasks,
        schoolEvents,
        todayDateStr: todayStr,
        selectedTaskId,
        simpleMode: preferences.simpleMode,
      }),
    [tasks, schoolEvents, todayStr, selectedTaskId, preferences.simpleMode],
  );

  const runTaskAction = async (
    task: TaskInstance,
    action: (nowIso: string) => Promise<unknown>,
    message: string,
  ) => {
    if (!store) return;
    setSelectedTaskId(task.id);
    await action(new Date().toISOString());
    await loadData();
    setFeedback(message);
  };

  const handleSendHelp = async (tag: HelpRequestTag) => {
    if (!store || !helpTask) return;
    const target = helpTask;
    setHelpTask(null);
    await runTaskAction(
      target,
      (nowIso) =>
        requestTaskHelp(store, {
          familyId,
          actorUid,
          instanceId: target.id,
          tag,
          nowIso,
        }),
      'Pedido enviado! Seu responsável foi avisado e você não perde pontos.',
    );
  };

  const handleToggleStep = async (task: TaskInstance, stepId: string, completed: boolean) => {
    if (!store) return;
    await toggleTaskStep(store, {
      familyId,
      actorUid,
      instanceId: task.id,
      stepId,
      completed,
      nowIso: new Date().toISOString(),
    });
    await loadData();
  };

  const closeGuided = () => {
    setGuidedOpen(false);
    setFocusMode(false);
  };

  const featured = model.featuredTask;
  const featuredCanStart = featured?.status === 'PENDING';
  const featuredCanResume =
    featured !== null && ['PAUSED', 'HELP_REQUESTED', 'NEEDS_REVISION'].includes(featured.status);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          style={{
            color: palette.textPrimary,
            fontFamily: theme.fonts.displayExtraBold,
            fontSize: theme.typeScale.h1,
            letterSpacing: theme.letterSpacing,
          }}
        >
          {greetingByHour()}, {firstName}!
        </Text>
        <Text
          style={{
            color: palette.textSecondary,
            fontFamily: theme.fonts.body,
            fontSize: theme.scale(15),
            letterSpacing: theme.letterSpacing,
          }}
        >
          Meu Dia ·{' '}
          {preferences.simpleMode
            ? 'Modo Simples (uma atividade por vez)'
            : `${model.completedCount} de ${model.totalTasks} feitas hoje`}
        </Text>
        <View style={styles.topActions}>
          <TactileButton
            label="Preferências"
            iconSymbol="♿"
            onPress={() => setPrefsOpen(true)}
            style={styles.topBtn}
          />
          <TactileButton
            label="Área dos Pais (PIN)"
            iconSymbol="🔒"
            variant="primary"
            onPress={() => setPinOpen(true)}
            style={styles.topBtn}
          />
        </View>
      </View>

      {feedback ? (
        <View
          accessibilityRole="alert"
          style={[
            styles.feedbackBox,
            { backgroundColor: palette.accentSoft, borderColor: palette.accent },
          ]}
        >
          <Text
            style={{
              color: palette.accentOnSoft,
              fontFamily: theme.fonts.bodyBold,
              fontSize: theme.scale(15),
            }}
          >
            {feedback}
          </Text>
        </View>
      ) : null}

      {featured ? (
        <SurfaceCard highlighted>
          <View style={styles.featuredTop}>
            <View
              style={[
                styles.periodBadge,
                {
                  backgroundColor:
                    featured.period === 'MORNING'
                      ? palette.periodMorning
                      : featured.period === 'AFTERNOON'
                        ? palette.periodAfternoon
                        : palette.periodNight,
                },
              ]}
            >
              <Text
                style={{
                  color:
                    featured.period === 'NIGHT' ? palette.periodNightText : palette.textPrimary,
                  fontFamily: theme.fonts.bodyBold,
                  fontSize: theme.scale(14),
                }}
              >
                {PERIOD_LABELS[featured.period].symbol} {PERIOD_LABELS[featured.period].label}
              </Text>
            </View>
            <StatusBadge status={featured.status} />
          </View>

          <View style={styles.featuredBody}>
            <View style={[styles.bigIcon, { backgroundColor: palette.accentSoft }]}>
              <Text style={styles.bigEmoji}>{TASK_EMOJI[featured.icon] ?? '🌱'}</Text>
            </View>
            <Text
              accessibilityRole="header"
              style={{
                color: palette.textPrimary,
                fontFamily: theme.fonts.displayExtraBold,
                fontSize: theme.typeScale.childFeatured,
                textAlign: 'center',
                letterSpacing: theme.letterSpacing,
              }}
            >
              {featured.title}
            </Text>
            <Text
              style={{
                color: palette.achievementText,
                fontFamily: theme.fonts.bodyBold,
                fontSize: theme.scale(16),
              }}
            >
              ★ {featured.points} pontos
              {featured.timerMinutes ? ` · ${featured.timerMinutes} min` : ''}
            </Text>
          </View>

          <View style={styles.featuredActions}>
            {featuredCanStart || featuredCanResume ? (
              <TactileButton
                label={featuredCanStart ? 'Começar' : 'Continuar'}
                iconSymbol="▶"
                variant="accent"
                size="child"
                onPress={() =>
                  void runTaskAction(
                    featured,
                    (nowIso) =>
                      startOrResumeTask(store!, {
                        familyId,
                        actorUid,
                        instanceId: featured.id,
                        nowIso,
                      }),
                    `Bora lá! "${featured.title}" está em andamento.`,
                  )
                }
              />
            ) : null}

            {featured.steps.length > 0 || featured.timerMinutes ? (
              <>
                <TactileButton
                  label="Tarefa Guiada"
                  iconSymbol="▦"
                  variant="secondary"
                  size="child"
                  onPress={() => {
                    setFocusMode(false);
                    setGuidedOpen(true);
                  }}
                />
                {featured.status === 'IN_PROGRESS' ? (
                  <TactileButton
                    label="Modo Foco"
                    iconSymbol="◎"
                    variant="primary"
                    size="child"
                    onPress={() => {
                      setFocusMode(true);
                      setGuidedOpen(true);
                    }}
                  />
                ) : null}
              </>
            ) : null}

            {featured.status === 'IN_PROGRESS' ? (
              <>
                <TactileButton
                  label="Terminei!"
                  iconSymbol="✓"
                  variant="accent"
                  size="child"
                  onPress={() =>
                    void runTaskAction(
                      featured,
                      (nowIso) =>
                        completeTask(store!, {
                          familyId,
                          actorUid,
                          instanceId: featured.id,
                          nowIso,
                        }),
                      featured.confirmationLevel === 'AUTO'
                        ? `Feito! Você ganhou ${featured.points} pontos.`
                        : 'Enviado! Seu responsável vai confirmar.',
                    )
                  }
                />
                <TactileButton
                  label="Preciso de ajuda"
                  iconSymbol="✋"
                  variant="help"
                  size="child"
                  onPress={() => setHelpTask(featured)}
                />
                <TactileButton
                  label="Pausar"
                  iconSymbol="⏸"
                  variant="secondary"
                  size="child"
                  onPress={() =>
                    void runTaskAction(
                      featured,
                      (nowIso) =>
                        pauseTask(store!, {
                          familyId,
                          actorUid,
                          instanceId: featured.id,
                          nowIso,
                        }),
                      'Pausada. Você pode retomar quando quiser.',
                    )
                  }
                />
              </>
            ) : null}

            {!isTaskOpen(featured) ? (
              <Text
                style={{
                  color: palette.textSecondary,
                  fontFamily: theme.fonts.body,
                  fontSize: theme.scale(15),
                  textAlign: 'center',
                }}
              >
                {featured.status === 'AWAITING_CONFIRMATION'
                  ? 'Agora é só esperar seu responsável confirmar.'
                  : 'Esta atividade já está concluída!'}
              </Text>
            ) : null}
          </View>
        </SurfaceCard>
      ) : (
        <SurfaceCard title="Nada pendente hoje">
          <Text style={{ color: palette.textSecondary, fontFamily: theme.fonts.body }}>
            Aproveite o tempo livre!
          </Text>
        </SurfaceCard>
      )}

      {preferences.simpleMode && model.totalTasks > 1 ? (
        <View style={styles.simpleNav}>
          <TactileButton
            label="Anterior"
            size="child"
            disabled={!model.canGoPrevious}
            onPress={() => setSelectedTaskId(tasks[model.positionIndex - 1]?.id ?? null)}
            style={styles.navBtn}
          />
          <Text
            style={{
              color: palette.textPrimary,
              fontFamily: theme.fonts.bodyBold,
              fontSize: theme.scale(16),
            }}
          >
            {model.positionIndex + 1} / {model.totalTasks}
          </Text>
          <TactileButton
            label="Próxima"
            size="child"
            disabled={!model.canGoNext}
            onPress={() => setSelectedTaskId(tasks[model.positionIndex + 1]?.id ?? null)}
            style={styles.navBtn}
          />
        </View>
      ) : null}

      {preferences.simpleMode && model.todaySchoolReminder ? (
        <SurfaceCard title="Lembrete da escola">
          <Text
            style={{
              color: palette.textPrimary,
              fontFamily: theme.fonts.bodyBold,
              fontSize: theme.scale(15),
            }}
          >
            📚 {SCHOOL_EVENT_LABEL[model.todaySchoolReminder.type]}:{' '}
            {model.todaySchoolReminder.title}
          </Text>
        </SurfaceCard>
      ) : null}

      {model.showFullTimeline
        ? model.sections.map((section) => (
            <SurfaceCard key={section.period} title={`${section.symbol} ${section.label}`}>
              {section.tasks.length === 0 && section.schoolEvents.length === 0 ? (
                <Text
                  style={{
                    color: palette.textSecondary,
                    fontFamily: theme.fonts.body,
                    fontSize: theme.scale(14),
                  }}
                >
                  Nenhuma atividade neste turno.
                </Text>
              ) : (
                <View style={styles.sectionItems}>
                  {section.tasks.map((task) => (
                    <View
                      key={task.id}
                      style={[
                        styles.timelineRow,
                        {
                          backgroundColor: palette.background,
                          borderColor: task.id === featured?.id ? palette.accent : palette.border,
                        },
                      ]}
                    >
                      <View style={styles.rowText}>
                        <Text
                          style={{
                            color: palette.textPrimary,
                            fontFamily: theme.fonts.bodyBold,
                            fontSize: theme.scale(16),
                          }}
                        >
                          {TASK_EMOJI[task.icon] ?? '🌱'} {task.title}
                        </Text>
                        <Text
                          style={{
                            color: palette.textSecondary,
                            fontFamily: theme.fonts.body,
                            fontSize: theme.scale(13),
                          }}
                        >
                          {task.scheduledTime ? `${task.scheduledTime} · ` : ''}
                          {task.points} pontos
                        </Text>
                        <StatusBadge status={task.status} />
                      </View>
                      {task.id !== featured?.id && isTaskOpen(task) ? (
                        <TactileButton
                          label="Fazer"
                          accessibilityLabel={`Fazer agora: ${task.title}`}
                          onPress={() => setSelectedTaskId(task.id)}
                        />
                      ) : null}
                    </View>
                  ))}

                  {section.schoolEvents.map((event) => (
                    <View
                      key={event.id}
                      style={[
                        styles.eventRow,
                        { backgroundColor: palette.primarySoft, borderColor: palette.primary },
                      ]}
                    >
                      <Text
                        style={{
                          color: palette.primaryOnSoft,
                          fontFamily: theme.fonts.bodyBold,
                          fontSize: theme.scale(14),
                        }}
                      >
                        📚 {SCHOOL_EVENT_LABEL[event.type]} · {event.title}
                        {event.time ? ` (${event.time})` : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </SurfaceCard>
          ))
        : null}

      <TactileButton
        label="Voltar aos Perfis"
        iconSymbol="←"
        variant="secondary"
        onPress={() => {
          clearActiveChild();
          navigation.navigate('ProfileSelector');
        }}
      />

      <Modal
        visible={helpTask !== null}
        transparent
        animationType={preferences.reducedMotion ? 'none' : 'fade'}
        onRequestClose={() => setHelpTask(null)}
      >
        <View style={styles.modalBackdrop}>
          <SurfaceCard title="Como podemos ajudar?">
            <Text
              style={{
                color: palette.textSecondary,
                fontFamily: theme.fonts.body,
                fontSize: theme.scale(15),
              }}
            >
              Pedir ajuda nunca tira pontos! Escolha uma opção:
            </Text>
            <View style={styles.helpOptions}>
              {HELP_OPTIONS.map((option) => (
                <TactileButton
                  key={option.tag}
                  label={option.label}
                  iconSymbol={option.symbol}
                  variant="help"
                  size="child"
                  onPress={() => void handleSendHelp(option.tag)}
                />
              ))}
              <TactileButton label="Voltar" onPress={() => setHelpTask(null)} />
            </View>
          </SurfaceCard>
        </View>
      </Modal>

      <PinGateModal
        visible={pinOpen}
        onVerify={unlockGuardianWithPin}
        onCancel={() => setPinOpen(false)}
        onSuccess={() => {
          setPinOpen(false);
          clearActiveChild();
          navigation.navigate('GuardianQuick');
        }}
      />

      <AccessibilityModal visible={prefsOpen} onClose={() => setPrefsOpen(false)} />

      <GuidedTaskModal
        task={featured}
        visible={guidedOpen}
        focusMode={focusMode}
        onClose={closeGuided}
        onStartOrResume={() => {
          if (!featured) return;
          void runTaskAction(
            featured,
            (nowIso) =>
              startOrResumeTask(store!, {
                familyId,
                actorUid,
                instanceId: featured.id,
                nowIso,
              }),
            featured.status === 'PAUSED'
              ? 'Continuando a tarefa.'
              : 'Bora lá! A tarefa está em andamento.',
          );
        }}
        onPause={() => {
          if (!featured) return;
          void runTaskAction(
            featured,
            (nowIso) =>
              pauseTask(store!, {
                familyId,
                actorUid,
                instanceId: featured.id,
                nowIso,
              }),
            'Pausada. Você pode retomar quando quiser.',
          );
        }}
        onComplete={() => {
          if (!featured) return;
          void runTaskAction(
            featured,
            (nowIso) =>
              completeTask(store!, {
                familyId,
                actorUid,
                instanceId: featured.id,
                nowIso,
              }),
            featured.confirmationLevel === 'AUTO'
              ? `Feito! Você ganhou ${featured.points} pontos.`
              : 'Enviado! Seu responsável vai confirmar.',
          ).then(() => closeGuided());
        }}
        onToggleStep={(stepId, completed) => {
          if (!featured) return;
          void handleToggleStep(featured, stepId, completed);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.xl,
    gap: SPACING.lg,
  },
  header: {
    gap: SPACING.sm,
  },
  topActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  topBtn: {
    flexGrow: 1,
  },
  feedbackBox: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  featuredTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  periodBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADII.pill,
  },
  featuredBody: {
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  bigIcon: {
    width: 96,
    height: 96,
    borderRadius: RADII.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bigEmoji: {
    fontSize: 48,
  },
  featuredActions: {
    gap: SPACING.sm,
  },
  simpleNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  navBtn: {
    flex: 1,
  },
  sectionItems: {
    gap: SPACING.sm,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  rowText: {
    flex: 1,
    gap: SPACING.xs,
  },
  eventRow: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  helpOptions: {
    gap: SPACING.sm,
  },
});
