import { useCallback, useState } from 'react';
import {
  Download,
  Printer,
  BedDouble,
  Percent,
  CalendarCheck2,
  CalendarX2,
  DoorOpen,
} from 'lucide-react';
import type { Period } from '../../types';
import { reportService } from '../../services/reportService';
import { useResource } from '../../hooks/useResource';
import { dateLabel, exportCsv, monthPeriod } from '../../utils/format';
import { Button, ErrorState, Metric, PageHeading, Skeleton } from '../../components/common/UI';
import PeriodFilter from '../../components/statistics/PeriodFilter';
import OccupationCharts from '../../components/statistics/OccupationCharts';
export default function ReportsPage() {
  const [period, setPeriod] = useState<Period>(monthPeriod);
  const resource = useResource(
    useCallback((signal) => reportService.occupation(period, signal), [period]),
  );
  const report = resource.data;
  return (
    <>
      <PageHeading
        eyebrow="UNE VISION QUI SE PARTAGE"
        title="Rapports d’occupation"
        description="Des données claires. Des décisions éclairées."
        action={
          <div className="heading-actions">
            <Button
              variant="secondary"
              disabled={!report || resource.loading || !!resource.error}
              onClick={() => {
                if (!report) return;
                exportCsv(
                  `palais-ambre-occupation-${report.global.dateDebut}-${report.global.dateFin}.csv`,
                  [
                    [
                      'Date',
                      'Chambres occupées',
                      'Disponibles',
                      'Maintenance',
                      'Réservables',
                      'Occupation (%)',
                    ],
                    ...report.global.evolution.map((day) => [
                      day.date,
                      day.chambresOccupees,
                      day.chambresDisponibles,
                      day.chambresMaintenance,
                      day.chambresReservables,
                      day.tauxOccupation,
                    ]),
                  ],
                );
              }}
            >
              <Download size={16} />
              Exporter CSV
            </Button>
            <Button
              variant="secondary"
              disabled={!report || resource.loading || !!resource.error}
              onClick={() => window.print()}
            >
              <Printer size={16} />
              Imprimer
            </Button>
          </div>
        }
      />
      <PeriodFilter
        value={period}
        onApply={setPeriod}
        busy={resource.loading}
        label="Générer le rapport"
      />
      {resource.loading ? (
        <Skeleton />
      ) : resource.error ? (
        <section className="panel">
          <ErrorState message={resource.error} retry={resource.refresh} />
        </section>
      ) : (
        report && (
          <>
            <div className="report-title">
              <div>
                <p className="eyebrow">RAPPORT Palais d’Ambre · OCCUPATION</p>
                <h2>
                  Du {dateLabel(report.global.dateDebut)} au {dateLabel(report.global.dateFin)}{' '}
                  <small>(fin exclue)</small>
                </h2>
              </div>
              <span>
                Généré le{' '}
                {new Intl.DateTimeFormat('fr-FR', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(report.genereLe))}
              </span>
            </div>
            <div className="metrics-grid report-metrics">
              <Metric
                label="Taux d’occupation"
                value={`${report.global.tauxOccupation} %`}
                icon={<Percent size={20} />}
              />
              <Metric
                label="Chambres-nuits occupées"
                value={report.global.chambresNuitsOccupees}
                icon={<BedDouble size={20} />}
                index={1}
              />
              <Metric
                label="Chambres-nuits réservables"
                value={report.global.chambresNuitsReservables}
                icon={<DoorOpen size={20} />}
                index={2}
              />
              <Metric
                label="Séjours confirmés"
                value={report.global.reservationsParStatut.CONFIRMEE}
                icon={<CalendarCheck2 size={20} />}
                index={3}
              />
              <Metric
                label="Séjours annulés"
                value={report.global.reservationsParStatut.ANNULEE}
                icon={<CalendarX2 size={20} />}
                index={4}
              />
            </div>
            <OccupationCharts data={report.global} />
            <section className="panel report-table">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">CHAQUE JOUR, EN DÉTAIL</p>
                  <h2>Le registre d’occupation</h2>
                </div>
                <span className="period-pill">{report.global.evolution.length} jours</span>
              </div>
              <div className="table-wrap report-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Occupées</th>
                      <th>Disponibles</th>
                      <th>Maintenance</th>
                      <th>Réservables</th>
                      <th>Taux d’occupation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.global.evolution.map((day) => (
                      <tr key={day.date}>
                        <td>{dateLabel(day.date)}</td>
                        <td>{day.chambresOccupees}</td>
                        <td>{day.chambresDisponibles}</td>
                        <td>{day.chambresMaintenance}</td>
                        <td>{day.chambresReservables}</td>
                        <td>
                          <div className="occupation-cell">
                            <span className="progress-track">
                              <i style={{ width: `${day.tauxOccupation}%` }} />
                            </span>
                            <strong>{day.tauxOccupation} %</strong>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="panel report-table">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">LE RECUL DU TEMPS</p>
                  <h2>Synthèse mensuelle</h2>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Période</th>
                      <th>Chambres-nuits occupées</th>
                      <th>Réservables</th>
                      <th>Confirmées</th>
                      <th>Annulées</th>
                      <th>Occupation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.periodesMensuelles.map((month) => (
                      <tr key={month.dateDebut}>
                        <td>
                          {dateLabel(month.dateDebut)} — {dateLabel(month.dateFin)}
                        </td>
                        <td>{month.chambresNuitsOccupees}</td>
                        <td>{month.chambresNuitsReservables}</td>
                        <td>{month.reservationsParStatut.CONFIRMEE}</td>
                        <td>{month.reservationsParStatut.ANNULEE}</td>
                        <td>{month.tauxOccupation} %</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <p className="data-note">
              Les séjours sont comptés lorsqu’ils intersectent la période. Un séjour peut apparaître
              dans plusieurs synthèses mensuelles. Fin de période exclusive.
            </p>
          </>
        )
      )}
    </>
  );
}
