import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { confirmTask, getWeeklyOrDailyTimeline } from '@parenting-tools/application';
import { RADII, SPACING } from '@parenting-tools/design-tokens';
import type { FamilyAlert, TaskInstance } from '@parenting-tools/domain';
import { useMobileAccessibility } from '../accessibility/AccessibilityProvider';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { TactileButton } from '../components/ui/TactileButton';
import type { RootStackParamList } from '../navigation/types';
import { toMobileDateStr } from '../session/mobile-family-store';
import { useMobileSession } from '../session/MobileSessionContext';

type Props = NativeStackScreenProps<RootStackParamList, 'GuardianQuick'>;

export function GuardianQuickScreen({ navigation }: Props) {
  const { theme } = useMobileAccessibility();
  const { palette } = theme;
  const { store, familyId, guardianSession, childrenList, signOutDevice } = useMobileSession();

  const [alerts, setAlerts] = useState<FamilyAlert[]>([]);
  const [queue, setQueue] = useState<TaskInstance[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const actorUid = guardianSession?.uid ?? 'ana-uid';

  const loadData = useCallback(async () => {
    if (!store) return;
    const today = toMobileDateStr(new Date());
    const [allAlerts, timeline] = await Promise.all([
      store.alerts.listAlerts(familyId),
      getWeeklyOrDailyTimeline(store, {
        familyId,
        actorUid,
        startDate: today,
        endDate: today,
      }),
    ]);
    setAlerts(allAlerts.filter((item) => item.type === 'HELP_REQUESTED'));
    setQueue(timeline.tasks.filter((task) => task.status === 'AWAITING_CONFIRMATION'));
  }, [store, familyId, actorUid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const childName = (childId: string) =>
    childrenList.find((child) => child.id === childId)?.name.split(' ')[0] ?? childId;

  const handleApprove = async (task: TaskInstance) => {
    if (!store) return;
    await confirmTask(store, {
      familyId,
      actorUid,
      instanceId: task.id,
      nowIso: new Date().toISOString(),
    });
    await loadData();
    setFeedback(`Aprovado! ${childName(task.childId)} ganhou ${task.points} pontos.`);
  };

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
          }}
        >
          Área Rápida dos Pais
        </Text>
        <Text
          style={{
            color: palette.textSecondary,
            fontFamily: theme.fonts.body,
            fontSize: theme.scale(15),
          }}
        >
          {guardianSession?.displayName ?? 'Responsável'} · alertas prioritários e confirmações.
        </Text>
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
            ✓ {feedback}
          </Text>
        </View>
      ) : null}

      <SurfaceCard title="Pedidos de Ajuda">
        {alerts.length === 0 ? (
          <Text style={{ color: palette.textSecondary, fontFamily: theme.fonts.body }}>
            Nenhum pedido de ajuda aberto agora.
          </Text>
        ) : (
          <View style={styles.list}>
            {alerts.map((alert) => (
              <View
                key={alert.id}
                style={[styles.alertItem, { backgroundColor: palette.helpSoft }]}
              >
                <Text
                  style={{
                    color: palette.helpOnSoft,
                    fontFamily: theme.fonts.bodyBold,
                    fontSize: theme.scale(15),
                  }}
                >
                  ✋ {childName(alert.childId)} · {alert.title}
                </Text>
                <Text
                  style={{
                    color: palette.textPrimary,
                    fontFamily: theme.fonts.body,
                    fontSize: theme.scale(14),
                  }}
                >
                  {alert.message}
                </Text>
              </View>
            ))}
          </View>
        )}
      </SurfaceCard>

      <SurfaceCard title="Fila de Confirmação Rápida">
        {queue.length === 0 ? (
          <Text style={{ color: palette.textSecondary, fontFamily: theme.fonts.body }}>
            Tudo em dia! Nada aguardando aprovação.
          </Text>
        ) : (
          <View style={styles.list}>
            {queue.map((task) => (
              <View
                key={task.id}
                style={[
                  styles.queueItem,
                  { backgroundColor: palette.background, borderColor: palette.border },
                ]}
              >
                <View style={styles.queueInfo}>
                  <Text
                    style={{
                      color: palette.textPrimary,
                      fontFamily: theme.fonts.bodyBold,
                      fontSize: theme.scale(16),
                    }}
                  >
                    {task.title}
                  </Text>
                  <Text
                    style={{
                      color: palette.textSecondary,
                      fontFamily: theme.fonts.body,
                      fontSize: theme.scale(14),
                    }}
                  >
                    {childName(task.childId)} · {task.points} pontos
                  </Text>
                </View>
                <TactileButton
                  label="Aprovar"
                  iconSymbol="✓"
                  variant="primary"
                  onPress={() => void handleApprove(task)}
                />
              </View>
            ))}
          </View>
        )}
      </SurfaceCard>

      <View style={styles.footer}>
        <TactileButton
          label="Voltar ao Seletor de Perfis"
          variant="primary"
          onPress={() => navigation.navigate('ProfileSelector')}
        />
        <TactileButton
          label="Desvincular dispositivo (Sair)"
          variant="secondary"
          onPress={signOutDevice}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.xl,
    gap: SPACING.lg,
  },
  header: {
    gap: SPACING.xs,
  },
  feedbackBox: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  list: {
    gap: SPACING.sm,
  },
  alertItem: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    gap: SPACING.xs,
  },
  queueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  queueInfo: {
    flex: 1,
    gap: SPACING.xs,
  },
  footer: {
    gap: SPACING.sm,
  },
});
