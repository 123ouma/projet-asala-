import { useState } from 'react';
import { CalendarRange } from 'lucide-react';
import type { Period } from '../../types';
import { validPeriod } from '../../validations';
import { addDays, monthPeriod, today } from '../../utils/format';
import { Button, Field, InlineError } from '../common/UI';
export default function PeriodFilter({
  value,
  onApply,
  busy = false,
  label = 'Actualiser',
}: {
  value: Period;
  onApply: (period: Period) => void;
  busy?: boolean;
  label?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string>();
  return (
    <section className="panel period-filter">
      <div className="period-presets">
        <span>
          <CalendarRange size={16} />
          Votre période
        </span>
        {[
          { name: 'Ce mois-ci', dates: monthPeriod() },
          {
            name: '7 derniers jours',
            dates: { dateDebut: addDays(today(), -6), dateFin: addDays(today(), 1) },
          },
          {
            name: '30 derniers jours',
            dates: { dateDebut: addDays(today(), -29), dateFin: addDays(today(), 1) },
          },
        ].map((preset) => (
          <button
            type="button"
            key={preset.name}
            disabled={busy}
            className={
              value.dateDebut === preset.dates.dateDebut && value.dateFin === preset.dates.dateFin
                ? 'preset active'
                : 'preset'
            }
            onClick={() => {
              setDraft(preset.dates);
              setError(undefined);
              onApply(preset.dates);
            }}
          >
            {preset.name}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!validPeriod(draft.dateDebut, draft.dateFin)) {
            setError('La fin doit suivre le début, sur une période de 3660 jours maximum.');
            return;
          }
          setError(undefined);
          onApply({ ...draft });
        }}
      >
        <Field label="Date de début">
          <input
            type="date"
            required
            value={draft.dateDebut}
            onChange={(e) => setDraft((p) => ({ ...p, dateDebut: e.target.value }))}
          />
        </Field>
        <Field label="Date de fin (exclue)">
          <input
            type="date"
            required
            value={draft.dateFin}
            onChange={(e) => setDraft((p) => ({ ...p, dateFin: e.target.value }))}
          />
        </Field>
        <Button type="submit" busy={busy}>
          {label}
        </Button>
      </form>
      <InlineError message={error} />
    </section>
  );
}
