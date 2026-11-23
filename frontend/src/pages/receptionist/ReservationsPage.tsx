import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import type { Period, Reservation, ReservationStatus } from '../../types';
import { reservationService } from '../../services/reservationService';
import { errorMessage } from '../../services/api';
import { useDebounce, useResource } from '../../hooks/useResource';
import { dateLabel, money } from '../../utils/format';
import { validPeriod } from '../../validations';
import ReservationForm from '../../components/reservations/ReservationForm';
import ReservationTable from '../../components/reservations/ReservationTable';
import {
  Badge,
  Button,
  Confirm,
  EmptyState,
  ErrorState,
  Field,
  InlineError,
  Modal,
  PageHeading,
  Pagination,
  Skeleton,
} from '../../components/common/UI';
export default function ReservationsPage() {
  const [params] = useSearchParams();
  const [keyword, setKeyword] = useState(params.get('keyword') || '');
  const debounced = useDebounce(keyword);
  const [status, setStatus] = useState<ReservationStatus | ''>('');
  const [page, setPage] = useState(0);
  const [draftDates, setDraftDates] = useState<Period>({ dateDebut: '', dateFin: '' });
  const [period, setPeriod] = useState<Period>();
  const [periodError, setPeriodError] = useState<string>();
  const resource = useResource(
    useCallback(
      (signal) =>
        reservationService.list(
          { keyword: debounced, statut: status, page, size: 10, sort: 'createdAt,desc', ...period },
          signal,
        ),
      [debounced, status, page, period],
    ),
  );
  const [editing, setEditing] = useState<Reservation | 'new' | undefined>(
    params.get('nouvelle') ? 'new' : undefined,
  );
  const [details, setDetails] = useState<Reservation>();
  const [cancelling, setCancelling] = useState<Reservation>();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string>();
  return (
    <>
      <PageHeading
        eyebrow="LES SÉJOURS À VENIR, LES SOUVENIRS À CRÉER"
        title="Vos réservations"
        description="Orchestrez chaque arrivée avec sérénité."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus size={17} />
            Nouvelle réservation
          </Button>
        }
      />
      <section className="panel">
        <div className="toolbar">
          <div className="search-input">
            <Search size={17} />
            <input
              aria-label="Rechercher une réservation"
              placeholder="Un client, une chambre, une référence…"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <select
            aria-label="Filtrer par statut"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ReservationStatus | '');
              setPage(0);
            }}
          >
            <option value="">Tous les statuts</option>
            <option value="CONFIRMEE">Confirmées</option>
            <option value="ANNULEE">Annulées</option>
            <option value="REFUSEE">Refusées</option>
          </select>
        </div>
        <form
          className="inline-date-filter"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draftDates.dateDebut && !draftDates.dateFin) {
              setPeriod(undefined);
              setPeriodError(undefined);
              setPage(0);
            } else if (!validPeriod(draftDates.dateDebut, draftDates.dateFin))
              setPeriodError('Choisissez une période valide, avec une date de fin après le début.');
            else {
              setPeriod(draftDates);
              setPeriodError(undefined);
              setPage(0);
            }
          }}
        >
          <Field label="Du">
            <input
              type="date"
              value={draftDates.dateDebut}
              onChange={(e) => setDraftDates((p) => ({ ...p, dateDebut: e.target.value }))}
            />
          </Field>
          <Field label="Au (exclu)">
            <input
              type="date"
              value={draftDates.dateFin}
              onChange={(e) => setDraftDates((p) => ({ ...p, dateFin: e.target.value }))}
            />
          </Field>
          <Button type="submit" variant="secondary">
            Appliquer
          </Button>
          {period && (
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setPeriod(undefined);
                setDraftDates({ dateDebut: '', dateFin: '' });
                setPeriodError(undefined);
                setPage(0);
              }}
            >
              Réinitialiser
            </Button>
          )}
        </form>
        {periodError && (
          <div className="px-6 pb-4">
            <InlineError message={periodError} />
          </div>
        )}
        {resource.loading ? (
          <Skeleton />
        ) : resource.error ? (
          <ErrorState message={resource.error} retry={resource.refresh} />
        ) : resource.data?.content.length ? (
          <>
            <ReservationTable
              reservations={resource.data.content}
              onView={async (r) => {
                try {
                  setDetails(await reservationService.get(r.idReservation));
                } catch (e) {
                  toast.error(errorMessage(e));
                }
              }}
              onEdit={setEditing}
              onCancel={(r) => {
                setActionError(undefined);
                setCancelling(r);
              }}
            />
            <Pagination data={resource.data} onChange={setPage} />
          </>
        ) : (
          <EmptyState
            title="Aucun séjour à afficher"
            description="Créez une réservation ou ajustez votre recherche."
            action={
              <Button onClick={() => setEditing('new')}>
                <Plus size={16} />
                Préparer un séjour
              </Button>
            }
          />
        )}
      </section>
      {editing && (
        <ReservationForm
          reservation={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            resource.refresh();
          }}
        />
      )}
      {details && (
        <Modal
          title={`Séjour RÉ-${String(details.idReservation).padStart(5, '0')}`}
          onClose={() => setDetails(undefined)}
        >
          <div className="modal-body detail-list">
            <div>
              <span>Invité</span>
              <strong>
                {details.client.prenom} {details.client.nom}
              </strong>
            </div>
            <div>
              <span>Email</span>
              <a href={`mailto:${details.client.email}`}>{details.client.email}</a>
            </div>
            <div>
              <span>Chambre</span>
              <strong>{details.chambre.numero}</strong>
            </div>
            <div>
              <span>Arrivée</span>
              <strong>{dateLabel(details.dateArrivee)}</strong>
            </div>
            <div>
              <span>Départ</span>
              <strong>{dateLabel(details.dateDepart)}</strong>
            </div>
            <div>
              <span>Nuits</span>
              <strong>{details.nombreNuits}</strong>
            </div>
            <div>
              <span>Tarif réservé par nuit</span>
              <strong>{money(details.prixNuit)}</strong>
            </div>
            <div>
              <span>Montant enregistré</span>
              <strong>{money(details.montant)}</strong>
            </div>
            <div>
              <span>Statut</span>
              <Badge value={details.statut} />
            </div>
          </div>
          <footer className="modal-footer">
            <Button variant="secondary" onClick={() => setDetails(undefined)}>
              Fermer
            </Button>
          </footer>
        </Modal>
      )}
      {cancelling && (
        <Confirm
          title="Annuler ce séjour ?"
          description={`La réservation de ${cancelling.client.prenom} ${cancelling.client.nom}, chambre ${cancelling.chambre.numero}, sera annulée. Son historique sera conservé et la chambre libérée pour la période.`}
          action="Annuler la réservation"
          busy={busy}
          error={actionError}
          onClose={() => setCancelling(undefined)}
          onConfirm={async () => {
            setBusy(true);
            setActionError(undefined);
            try {
              await reservationService.cancel(cancelling.idReservation);
              toast.success('La réservation a été annulée.');
              setCancelling(undefined);
              resource.refresh();
            } catch (e) {
              setActionError(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
    </>
  );
}
