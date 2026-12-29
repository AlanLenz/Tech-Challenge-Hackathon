import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { FONT_SCALES, RADII, SPACING } from '@parenting-tools/design-tokens';
import { useMobileAccessibility } from '../../accessibility/AccessibilityProvider';
import { TactileButton } from './TactileButton';

function OptionRow<T extends string | number | boolean>({
  title,
  description,
  value,
  options,
  onSelect,
}: {
  title: string;
  description: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onSelect: (next: T) => void;
}) {
  const { theme } = useMobileAccessibility();
  const { palette } = theme;

  return (
    <View
      style={[
        styles.group,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          borderWidth: theme.borderWidth,
        },
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[
          styles.groupTitle,
          {
            color: palette.textPrimary,
            fontFamily: theme.fonts.display,
            fontSize: theme.scale(18),
          },
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.groupDesc,
          {
            color: palette.textSecondary,
            fontFamily: theme.fonts.body,
            fontSize: theme.scale(14),
            letterSpacing: theme.letterSpacing,
          },
        ]}
      >
        {description}
      </Text>
      <View style={styles.optionsWrap}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              accessibilityRole="radio"
              accessibilityLabel={`${title}: ${option.label}`}
              accessibilityState={{ selected }}
              onPress={() => onSelect(option.value)}
              style={[
                styles.pill,
                {
                  minHeight: theme.minTouchTargetDp,
                  backgroundColor: selected ? palette.primary : palette.surface,
                  borderColor: selected ? palette.primary : palette.border,
                  borderWidth: theme.preferences.highContrast ? 2 : 1,
                },
              ]}
            >
              <Text
                style={{
                  color: selected ? palette.onPrimary : palette.textPrimary,
                  fontFamily: theme.fonts.bodyBold,
                  fontSize: theme.scale(15),
                }}
              >
                {selected ? `✓ ${option.label}` : option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function AccessibilityModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { preferences, theme, setPreference } = useMobileAccessibility();
  const { palette } = theme;

  return (
    <Modal
      visible={visible}
      animationType={preferences.reducedMotion ? 'none' : 'slide'}
      onRequestClose={onClose}
    >
      <View style={[styles.screen, { backgroundColor: palette.background }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Text
              accessibilityRole="header"
              style={{
                color: palette.textPrimary,
                fontFamily: theme.fonts.displayExtraBold,
                fontSize: theme.typeScale.h2,
              }}
            >
              Preferências de Acessibilidade
            </Text>
            <TactileButton label="Fechar" iconSymbol="✕" onPress={onClose} />
          </View>

          <OptionRow
            title="Leitura (tamanho da fonte)"
            description="4 níveis escaláveis respeitando o tamanho do aparelho."
            value={preferences.fontScale}
            options={FONT_SCALES.map((scale) => ({
              value: scale,
              label: `${Math.round(scale * 100)}%`,
            }))}
            onSelect={(value) => setPreference('fontScale', value)}
          />

          <OptionRow
            title="Cores e Contraste"
            description="Alterne entre tema claro/escuro e alto contraste."
            value={preferences.theme}
            options={[
              { value: 'light', label: 'Claro' },
              { value: 'dark', label: 'Escuro' },
            ]}
            onSelect={(value) => setPreference('theme', value)}
          />

          <View
            style={[
              styles.group,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                borderWidth: theme.borderWidth,
              },
            ]}
          >
            <View style={styles.switchRow}>
              <Text
                style={{
                  color: palette.textPrimary,
                  fontFamily: theme.fonts.bodyBold,
                  fontSize: theme.scale(16),
                }}
              >
                Alto contraste (AAA)
              </Text>
              <Switch
                accessibilityLabel="Alto contraste"
                value={preferences.highContrast}
                onValueChange={(value) => setPreference('highContrast', value)}
              />
            </View>
          </View>

          <OptionRow
            title="Tipografia"
            description="Use Lexend para facilitar a leitura em casos de dislexia."
            value={preferences.dyslexiaFont}
            options={[
              { value: false, label: 'Atkinson Padrão' },
              { value: true, label: 'Lexend (Dislexia)' },
            ]}
            onSelect={(value) => setPreference('dyslexiaFont', value)}
          />

          <OptionRow
            title="Complexidade"
            description="Modo Simples destaca 1 tarefa por tela e botões maiores."
            value={preferences.simpleMode}
            options={[
              { value: true, label: 'Simples' },
              { value: false, label: 'Padrão' },
            ]}
            onSelect={(value) => setPreference('simpleMode', value)}
          />

          <View
            style={[
              styles.group,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                borderWidth: theme.borderWidth,
              },
            ]}
          >
            <Text
              accessibilityRole="header"
              style={[
                styles.groupTitle,
                {
                  color: palette.textPrimary,
                  fontFamily: theme.fonts.display,
                  fontSize: theme.scale(18),
                },
              ]}
            >
              Baixo estímulo
            </Text>
            <View style={styles.switchRow}>
              <Text
                style={{
                  color: palette.textPrimary,
                  fontFamily: theme.fonts.bodyBold,
                  fontSize: theme.scale(16),
                }}
              >
                Movimento reduzido
              </Text>
              <Switch
                accessibilityLabel="Movimento reduzido"
                value={preferences.reducedMotion}
                onValueChange={(value) => setPreference('reducedMotion', value)}
              />
            </View>
            <View style={styles.switchRow}>
              <Text
                style={{
                  color: palette.textPrimary,
                  fontFamily: theme.fonts.bodyBold,
                  fontSize: theme.scale(16),
                }}
              >
                Sons do aplicativo
              </Text>
              <Switch
                accessibilityLabel="Sons do aplicativo"
                value={preferences.soundEnabled}
                onValueChange={(value) => setPreference('soundEnabled', value)}
              />
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: SPACING.xl, gap: SPACING.md },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  group: {
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    gap: SPACING.sm,
  },
  groupTitle: {},
  groupDesc: { lineHeight: 20 },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  pill: {
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchRow: {
    minHeight: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
  },
});
