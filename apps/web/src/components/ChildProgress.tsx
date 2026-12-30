import type {
  Achievement,
  ChildBalanceSummary,
  PointLedgerEntry,
  SkillCategory,
  SkillProgress,
  SkillStage,
} from '@parenting-tools/domain';
import type { FamilyNames } from './family-names';
import { SKILL_LABELS } from './routine-model';
import { formatTime, pluralize } from './task-presentation';
import { Card } from './ui/Card';
import { Icon } from './ui/Icon';

/** Same thresholds as the domain's `resolveSkillStage`. */
const STAGES: Record<SkillStage, { label: string; next?: number }> = {
  SEED: { label: 'Semente', next: 30 },
  SPROUT: { label: 'Broto', next: 80 },
  TREE: { label: 'Árvore', next: 160 },
  GUARDIAN: { label: 'Guardião' },
};

const LEDGER_LABELS: Record<PointLedgerEntry['type'], string> = {
  TASK_CREDIT: 'Ganho',
  TASK_REVERSAL: 'Estorno',
  REDEMPTION_DEBIT: 'Troca',
};

const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });

function SkillMeter({ category, progress }: { category: SkillCategory; progress?: SkillProgress }) {
  const xp = progress?.xp ?? 0;
  const stage = STAGES[progress?.stage ?? 'SEED'];
  const percent = stage.next ? (xp / stage.next) * 100 : 100;
  const detail = stage.next
    ? `${xp} XP · faltam ${stage.next - xp} para o próximo estágio`
    : `${xp} XP · estágio máximo`;

  return (
    <li className="space-y-1">
      <p className="flex flex-wrap justify-between gap-2 text-ink">
        <span className="font-semibold">{SKILL_LABELS[category]}</span>
        <span>{stage.label}</span>
      </p>
      <div
        role="meter"
        aria-label={`${SKILL_LABELS[category]}: ${stage.label}`}
        aria-valuemin={0}
        aria-valuemax={stage.next ?? xp}
        aria-valuenow={xp}
        aria-valuetext={detail}
        className="h-3 overflow-hidden rounded-full border border-border bg-surface-muted"
      >
        <div className="h-full rounded-r-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm text-ink-muted">{detail}</p>
    </li>
  );
}

export function ChildProgress({
  name,
  balance,
  skills,
  achievements,
  ledger,
  names,
}: {
  name: string;
  balance: ChildBalanceSummary;
  skills: readonly SkillProgress[];
  achievements: readonly Achievement[];
  ledger: readonly PointLedgerEntry[];
  names: FamilyNames;
}) {
  const totals = [
    { label: 'Disponíveis', value: balance.availablePoints },
    { label: 'Reservados em trocas', value: balance.reservedPoints },
    { label: 'Saldo total', value: balance.totalPoints },
  ];

  return (
    <div className="space-y-4">
      <ul className="grid gap-4 sm:grid-cols-3" aria-label={`Pontos de ${name}`}>
        {totals.map((total) => (
          <li
            key={total.label}
            className="rounded-[20px] border-[length:var(--border-width)] border-border bg-surface p-6"
          >
            <p className="font-display text-[2.5rem] font-extrabold leading-[3rem] text-ink">
              {total.value}
            </p>
            <p className="text-sm text-ink-muted">{total.label}</p>
          </li>
        ))}
      </ul>

      <Card title={`Habilidades de ${name}`}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(SKILL_LABELS) as SkillCategory[]).map((category) => (
            <SkillMeter
              key={category}
              category={category}
              progress={skills.find((skill) => skill.category === category)}
            />
          ))}
        </ul>
        {achievements.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="Conquistas">
            {achievements.map((achievement) => (
              <li
                key={achievement.code}
                title={achievement.description}
                className="inline-flex items-center gap-2 rounded-full bg-achievement-bg px-3 py-2 font-semibold text-achievement-text"
              >
                <Icon name="star" className="h-[1.125em] w-[1.125em]" />
                {achievement.title}
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      <Card title={`Extrato de ${name}`}>
        {ledger.length === 0 ? (
          <p className="text-ink-muted">Nenhum lançamento ainda.</p>
        ) : (
          <div
            className="max-h-96 overflow-auto"
            tabIndex={0}
            role="region"
            aria-label={`Lançamentos de ${name}`}
          >
            <table className="w-full min-w-[32rem] text-left text-ink">
              <thead>
                <tr className="text-sm text-ink-muted">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Quando
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Lançamento
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Por
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Pontos
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...ledger].reverse().map((entry) => (
                  <tr key={entry.id} className="border-t border-border align-top">
                    <td className="whitespace-nowrap py-2 pr-4 text-sm">
                      {dateFormat.format(new Date(entry.createdAt))} {formatTime(entry.createdAt)}
                    </td>
                    <td className="py-2 pr-4">
                      <span className="font-semibold">{LEDGER_LABELS[entry.type]}</span> ·{' '}
                      {entry.reason}
                    </td>
                    <td className="py-2 pr-4 text-sm">{names.person(entry.createdBy)}</td>
                    <td className="whitespace-nowrap py-2 text-right font-semibold tabular-nums">
                      {entry.amount > 0 ? '+' : ''}
                      {entry.amount}
                      <span className="sr-only">
                        {' '}
                        {pluralize(Math.abs(entry.amount), 'ponto', 'pontos').replace(/^\d+ /, '')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
