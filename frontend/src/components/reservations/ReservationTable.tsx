import { Eye, Pencil, Ban } from 'lucide-react';
import type { Reservation } from '../../types';
import { dateLabel, money } from '../../utils/format';
import { Badge } from '../common/UI';
export default function ReservationTable({
  reservations,
  onView,
  onEdit,
  onCancel,
  compact = false,
}: {
  reservations: Reservation[];
  onView: (r: Reservation) => void;
  onEdit?: (r: Reservation) => void;
  onCancel?: (r: Reservation) => void;
  compact?: boolean;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Client & référence</th>
            <th>Chambre</th>
            <th>Arrivée</th>
            <th>Départ</th>
            {!compact && (
              <>
                <th>Nuits</th>
                <th>Montant</th>
              </>
            )}
            <th>Statut</th>
            <th className="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {reservations.map((r) => (
            <tr key={r.idReservation}>
              <td>
                <div className="person-cell">
                  <span className="person-avatar">
                    {r.client.prenom[0]}
                    {r.client.nom[0]}
                  </span>
                  <div>
                    <strong>
                      {r.client.prenom} {r.client.nom}
                    </strong>
                    <small>RÉ-{String(r.idReservation).padStart(5, '0')}</small>
                  </div>
                </div>
              </td>
              <td>
                <span className="table-room">{r.chambre.numero}</span>
              </td>
              <td className="date-cell">{dateLabel(r.dateArrivee)}</td>
              <td className="date-cell">{dateLabel(r.dateDepart)}</td>
              {!compact && (
                <>
                  <td>{r.nombreNuits}</td>
                  <td className="amount-cell">{money(r.montant)}</td>
                </>
              )}
              <td>
                <Badge value={r.statut} />
              </td>
              <td>
                <div className="action-buttons justify-end">
                  <button
                    className="icon-button"
                    aria-label={`Détails réservation ${r.idReservation}`}
                    onClick={() => onView(r)}
                  >
                    <Eye size={16} />
                  </button>
                  {onEdit && r.statut !== 'ANNULEE' && (
                    <button
                      className="icon-button"
                      aria-label={`Modifier réservation ${r.idReservation}`}
                      onClick={() => onEdit(r)}
                    >
                      <Pencil size={16} />
                    </button>
                  )}
                  {onCancel && r.statut !== 'ANNULEE' && (
                    <button
                      className="icon-button danger-text"
                      aria-label={`Annuler réservation ${r.idReservation}`}
                      onClick={() => onCancel(r)}
                    >
                      <Ban size={16} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
