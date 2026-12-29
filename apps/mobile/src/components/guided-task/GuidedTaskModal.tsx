import { useEffect, useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RADII, SPACING } from '@parenting-tools/design-tokens';
import { evaluateTaskTimer, type TaskInstance } from '@parenting-tools/domain';
import { useMobileAccessibility } from '../../accessibility/AccessibilityProvider';
import { SurfaceCard } from '../ui/SurfaceCard';
import { TactileButton } from '../ui/TactileButton';

interface GuidedTaskModalProps {
  task: TaskInstance | null;
  visible: boolean;
  focusMode: boolean;
  onClose: () => void;
  onStartOrResume: () => void;
  onPause: () => void;
  onComplete: () => void;
  onToggleStep: (stepId: string, completed: boolean) => void;
}

export function GuidedTaskModal({
  task,
  visible,
  focusMode,
  onClose,
  onStartOrResume,
  onPause,
  onComplete,
  onToggleStep,
}: GuidedTaskModalProps) {
  const { preferences, theme } = useMobileAccessibility();
  const { palette } = theme;
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => setElapsedSeconds(0), [task?.id]);

  useEffect(() => {
    if (!visible || !task || task.status !== 'IN_PROGRESS' || !task.timerMinutes) return;
    const interval = setInterval(() => setElapsedSeconds((current) => current + 1), 1000);
    return () => clearInterval(interval);
  }, [visible, task?.id, task?.status, task?.timerMinutes]);

  const timer = useMemo(() => {
    if (!task?.timerMinutes) return null;
    return evaluateTaskTimer({
      timerMinutes: task.timerMinutes,
      elapsedSeconds,
      soundEnabled: preferences.soundEnabled,
      reducedMotion: preferences.reducedMotion,
    });
  }, [task?.timerMinutes, elapsedSeconds, preferences.soundEnabled, preferences.reducedMotion]);

  if (!task) return null;

  const allStepsCompleted =
    task.steps.length === 0 || task.steps.every((step) => step.completed === true);
  const completedSteps = task.steps.filter((step) => step.completed).length;
  const remaining = timer?.remainingSeconds ?? 0;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const countdown = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return (
    <Modal
      visible={visible}
      transparent={!focusMode}
      animationType={preferences.reducedMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, focusMode && { backgroundColor: palette.background }]}>
        <ScrollView contentContainerStyle={[styles.container, focusMode && { flexGrow: 1, justifyContent: 'center' }]}>
          <SurfaceCard title={focusMode ? 'Modo Foco' : 'Tarefa Guiada'} highlighted>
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
              {task.title}
            </Text>

            {timer ? (
              <View style={styles.timerSection}>
                <View
                  accessibilityRole="progressbar"
                  accessibilityLabel={`Tempo restante: ${countdown}`}
                  accessibilityValue={{ min: 0, max: timer.totalSeconds, now: timer.remainingSeconds }}
                  style={[styles.timerCircle, {
                    borderColor: timer.isTimeUp ? palette.warningText : palette.accent,
                    backgroundColor: timer.isTimeUp ? palette.warningBg : palette.accentSoft,
                  }]}
                >
                  <Text style={{ color: palette.textPrimary, fontFamily: theme.fonts.displayExtraBold, fontSize: theme.scale(32) }}>{countdown}</Text>
                  <Text style={{ color: palette.textSecondary, fontFamily: theme.fonts.body, fontSize: theme.scale(13) }}>restantes</Text>
                </View>
                <View
                  style={[styles.timerTrack, { backgroundColor: palette.border }]}
                  accessibilityRole="progressbar"
                  accessibilityLabel="Progresso do temporizador"
                >
                  <View style={[styles.timerProgress, {
                    width: `${Math.min(100, timer.progressRatio * 100)}%`,
                    backgroundColor: palette.accent,
                  }]} />
                </View>
              </View>
            ) : null}

            {timer?.isTimeUp ? (
              <View accessibilityRole="alert" style={[styles.warning, { backgroundColor: palette.warningBg, borderColor: palette.warningText }]}>
                <Text style={{ color: palette.warningText, fontFamily: theme.fonts.bodyBold, fontSize: theme.scale(15), textAlign: 'center' }}>
                  {preferences.reducedMotion
                    ? 'O tempo terminou. Você pode continuar tranquilo.'
                    : 'O tempo terminou — sem pressa, continue fazendo a atividade.'}
                </Text>
              </View>
            ) : null}

            {task.steps.length > 0 ? (
              <View style={styles.stepsSection}>
                <Text style={{ color: palette.textPrimary, fontFamily: theme.fonts.bodyBold, fontSize: theme.scale(17) }}>
                  Etapas · {completedSteps}/{task.steps.length}
                </Text>
                {task.steps.slice().sort((a, b) => a.order - b.order).map((step) => (
                  <TactileButton
                    key={step.id}
                    label={step.title}
                    iconSymbol={step.completed ? '✓' : '○'}
                    size="child"
                    selected={step.completed === true}
                    disabled={task.status !== 'IN_PROGRESS'}
                    variant={step.completed ? 'accent' : 'secondary'}
                    onPress={() => onToggleStep(step.id, step.completed !== true)}
                  />
                ))}
              </View>
            ) : null}

            <View style={styles.actions}>
              {task.status === 'PENDING' || task.status === 'PAUSED' ? (
                <TactileButton
                  label={task.status === 'PAUSED' ? 'Retomar' : 'Começar'}
                  iconSymbol="▶"
                  variant="accent"
                  size="child"
                  onPress={onStartOrResume}
                />
              ) : null}

              {task.status === 'IN_PROGRESS' ? (
                <>
                  <TactileButton label="Pausar" iconSymbol="Ⅱ" variant="secondary" size="child" onPress={onPause} />
                  <TactileButton label="Terminei" iconSymbol="✓" variant="accent" size="child" disabled={!allStepsCompleted} onPress={onComplete} />
                </>
              ) : null}

              <TactileButton
                label={focusMode ? 'Sair do Modo Foco' : 'Fechar'}
                iconSymbol={focusMode ? '←' : '×'}
                variant="secondary"
                size="child"
                onPress={onClose}
              />
            </View>
          </SurfaceCard>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20, 32, 48, 0.72)' },
  container: { flexGrow: 1, justifyContent: 'center', padding: SPACING.xl },
  timerSection: { alignItems: 'center', gap: SPACING.md },
  timerCircle: { width: 160, height: 160, borderRadius: 80, borderWidth: 8, alignItems: 'center', justifyContent: 'center' },
  timerTrack: { width: '100%', height: 10, borderRadius: RADII.pill, overflow: 'hidden' },
  timerProgress: { height: '100%', borderRadius: RADII.pill },
  warning: { padding: SPACING.md, borderRadius: RADII.md, borderWidth: 1 },
  stepsSection: { gap: SPACING.sm },
  actions: { gap: SPACING.sm },
});
