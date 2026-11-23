import { useCallback, useState } from 'react';
import {
  BedDouble,
  DoorOpen,
  Percent,
  Wrench,
  UsersRound,
  CalendarCheck2,
  CalendarX2,
  CalendarRange,
} from 'lucide-react';
import { useResource } from '../../hooks/useResource';
import { statisticsService } from '../../services/statisticsService';
import { monthPeriod, today } from '../../utils/format';
import type { Period } from '../../types';
import { ErrorState, Metric, PageHeading, Skeleton } from '../../components/common/UI';
import PeriodFilter from '../../components/statistics/PeriodFilter';
import OccupationCharts from '../../components/statistics/OccupationCharts';
export default function DirectionDashboard({
  statisticsOnly = false,
}: {
  statisticsOnly?: boolean;
}) {
  const [period, setPeriod] = useState<Period>(monthPeriod);
  const resource = useResource(
    useCallback(
      async (signal) => {
        const [kpi, occupation] = await Promise.all([
          statisticsService.kpi(today(), signal),
          statisticsService.occupation(period, signal),
        ]);
        return { kpi, occupation };
      },
      [period],
    ),
  );
  const data = resource.data;
  return (
    <>
      <PageHeading
        eyebrow="PRENDRE DU RECUL, VOIR PLUS LOIN"
        title={
          statisticsOnly
            ? 'L’histoire derrière les chiffres.'
            : 'Votre établissement, en perspective.'
        }
        description={
          statisticsOnly
            ? 'Comprenez le rythme et les préférences de vos invités.'
            : 'Les bons indicateurs pour éclairer vos décisions.'
        }
      />
      <PeriodFilter value={period} onApply={setPeriod} busy={resource.loading} />
      {resource.loading ? (
        <Skeleton />
      ) : resource.error ? (
        <section className="panel">
          <ErrorState message={resource.error} retry={resource.refresh} />
        </section>
      ) : (
        data && (
          <>
            <div className="section-title">
              <div>
                <p className="eyebrow">
                  {statisticsOnly
                    ? 'SUR LA PÉRIODE SÉLECTIONNÉE'
                    : 'LE POULS DE VOTRE ÉTABLISSEMENT'}
                </p>
                <h2>{statisticsOnly ? 'Une vision mesurée' : 'L’essentiel, aujourd’hui'}</h2>
              </div>
              <span className="period-pill">{data.kpi.date}</span>
            </div>
            <div className="metrics-grid direction-metrics">
              <Metric
                label="Chambres de l’hôtel"
                value={data.kpi.totalChambres}
                icon={<BedDouble size={20} />}
                note="Votre capacité totale"
              />
              <Metric
                index={1}
                label="Chambres occupées"
                value={data.kpi.chambresOccupees}
                icon={<BedDouble size={20} />}
                note="Aujourd’hui"
              />
              <Metric
                index={2}
                label="Chambres disponibles"
                value={data.kpi.chambresDisponibles}
                icon={<DoorOpen size={20} />}
                note="Aujourd’hui"
              />
              <Metric
                index={3}
                label="Taux d’occupation"
                value={`${data.occupation.tauxOccupation.toLocaleString('fr-FR')} %`}
                icon={<Percent size={20} />}
                note="Période sélectionnée"
              />
            </div>
            <section className="panel secondary-kpis">
              <div>
                <UsersRound size={19} />
                <span>
                  Clients<strong>{data.kpi.totalClients}</strong>
                </span>
              </div>
              <div>
                <CalendarRange size={19} />
                <span>
                  Réservations<strong>{data.kpi.totalReservations}</strong>
                </span>
              </div>
              <div>
                <CalendarCheck2 size={19} />
                <span>
                  Confirmées<strong>{data.kpi.reservationsConfirmees}</strong>
                </span>
              </div>
              <div>
                <CalendarX2 size={19} />
                <span>
                  Annulées<strong>{data.kpi.reservationsAnnulees}</strong>
                </span>
              </div>
              <div>
                <Wrench size={19} />
                <span>
                  En maintenance<strong>{data.kpi.chambresMaintenance}</strong>
                </span>
              </div>
            </section>
            <p className="data-note">
              Les compteurs globaux décrivent l’établissement. Les graphiques et le taux
              d’occupation portent sur la période sélectionnée.
            </p>
            <OccupationCharts data={data.occupation} />
            <div className="insight-strip">
              <span>✦</span>
              <p>
                Une occupation calculée avec précision.
                <small>
                  {data.occupation.chambresNuitsOccupees} chambres-nuits occupées sur{' '}
                  {data.occupation.chambresNuitsReservables} réservables. Les maintenances sont
                  prises en compte par le backend.
                </small>
              </p>
            </div>
          </>
        )
      )}
    </>
  );
}
