import { formatEffect } from '../lib/format';

/** N, effect with 95% CI and achieved power. Missing stats are left out, never shown as "—". */
export default function StatsStrip({ record }) {
  const effect = formatEffect(record.effect);
  const stats = [
    record.n != null && { label: 'Sample', value: `N = ${record.n.toLocaleString('en-US')}` },
    effect && { label: 'Effect, 95% CI', value: effect },
    record.power?.value != null && {
      label: record.power.target ? `Power (${record.power.target})` : 'Power',
      value: record.power.value.toFixed(2),
    },
  ].filter(Boolean);
  if (!stats.length) return null;
  return (
    <dl className="fd-stats">
      {stats.map((s) => (
        <div className="fd-stat" key={s.label}>
          <dt><span>{s.label}</span></dt>
          <dd><b>{s.value}</b></dd>
        </div>
      ))}
    </dl>
  );
}
