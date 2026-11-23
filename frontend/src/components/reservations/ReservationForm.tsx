import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarRange, Search } from 'lucide-react';
import { toast } from 'sonner';
import type { Client, Reservation, ReservationInput, Room, StayPeriod } from '../../types';
import { clientService } from '../../services/clientService';
import { chambreService } from '../../services/chambreService';
import { reservationService } from '../../services/reservationService';
import { errorMessage } from '../../services/api';
import { useDebounce, useResource } from '../../hooks/useResource';
import { reservationSchema, validPeriod } from '../../validations';
import { addDays, labels, money, today } from '../../utils/format';
import { Button, Field, InlineError, Modal } from '../common/UI';

export default function ReservationForm({
  reservation,
  initialRoom,
  dates,
  onClose,
  onSaved,
}: {
  reservation?: Reservation;
  initialRoom?: Room;
  dates?: StayPeriod;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string>();
  const [clientSearch, setClientSearch] = useState('');
  const keyword = useDebounce(clientSearch);
  const [clientPage, setClientPage] = useState(0);
  const [roomPage, setRoomPage] = useState(0);
  const initialDates = dates || { dateArrivee: today(), dateDepart: addDays(today(), 1) };
  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReservationInput>({
    resolver: zodResolver(reservationSchema),
    defaultValues: reservation
      ? {
          clientId: reservation.client.idClient,
          chambreId: reservation.chambre.idChambre,
          dateArrivee: reservation.dateArrivee,
          dateDepart: reservation.dateDepart,
          statut: reservation.statut === 'REFUSEE' ? 'REFUSEE' : 'CONFIRMEE',
        }
      : {
          clientId: 0,
          chambreId: initialRoom?.idChambre || 0,
          ...initialDates,
          statut: 'CONFIRMEE',
        },
  });
  const arrival = watch('dateArrivee'),
    departure = watch('dateDepart'),
    roomId = watch('chambreId');
  const clients = useResource(
    useCallback(
      (signal) =>
        clientService.list({ keyword, page: clientPage, size: 20, sort: 'nom,asc' }, signal),
      [keyword, clientPage],
    ),
  );
  const periodValid = validPeriod(arrival, departure);
  const rooms = useResource(
    useCallback(
      (signal) =>
        periodValid
          ? chambreService.available(
              { dateArrivee: arrival, dateDepart: departure },
              { page: roomPage, size: 20, sort: 'numero,asc' },
              signal,
            )
          : Promise.resolve({
              content: [] as Room[],
              page: 0,
              size: 20,
              totalElements: 0,
              totalPages: 0,
            }),
      [periodValid, arrival, departure, roomPage],
    ),
  );
  const [selectedRoom, setSelectedRoom] = useState<Room | undefined>(
    reservation?.chambre || initialRoom,
  );
  const [selectedClient, setSelectedClient] = useState<Client | undefined>(reservation?.client);
  useEffect(() => {
    if (Number(roomId) === 0) setSelectedRoom(undefined);
    else {
      const found = rooms.data?.content.find((r) => r.idChambre === Number(roomId));
      if (found) setSelectedRoom(found);
    }
  }, [roomId, rooms.data]);
  const numberOfNights = periodValid ? (Date.parse(departure) - Date.parse(arrival)) / 86400000 : 0;
  const quotedPrice =
    reservation && selectedRoom?.idChambre === reservation.chambre.idChambre
      ? reservation.prixNuit
      : selectedRoom?.prix;
  function changeDates() {
    setRoomPage(0);
    if (!reservation) {
      setValue('chambreId', 0);
      setSelectedRoom(undefined);
    }
  }
  return (
    <Modal
      wide
      title={
        reservation
          ? `Modifier le séjour #${reservation.idReservation}`
          : 'Préparer un nouveau séjour'
      }
      description="Les plus beaux séjours commencent par les bons détails."
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <form
        noValidate
        onSubmit={handleSubmit(async (data) => {
          setError(undefined);
          try {
            const result = reservation
              ? await reservationService.update(reservation.idReservation, data)
              : await reservationService.create(data);
            toast.success(
              `${reservation ? 'Séjour mis à jour' : 'Réservation enregistrée'} · ${money(result.montant)} · ${labels[result.statut]}`,
            );
            onSaved();
          } catch (e) {
            setError(errorMessage(e));
            if (!reservation) {
              setValue('chambreId', 0);
              setSelectedRoom(undefined);
            }
            rooms.refresh();
          }
        })}
      >
        <div className="modal-body">
          <div className="form-section-label">
            <span>01</span>Votre invité
          </div>
          <div className="search-input compact-search">
            <Search size={15} />
            <input
              aria-label="Rechercher un client pour la réservation"
              value={clientSearch}
              placeholder="Rechercher un client par nom ou email…"
              onChange={(e) => {
                setClientSearch(e.target.value);
                setClientPage(0);
              }}
            />
          </div>
          <Field label="Client" error={errors.clientId?.message}>
            <select
              {...register('clientId', {
                valueAsNumber: true,
                onChange: (e) =>
                  setSelectedClient(
                    clients.data?.content.find((c) => c.idClient === Number(e.target.value)),
                  ),
              })}
              disabled={clients.loading}
            >
              <option value={0}>
                {clients.loading ? 'Chargement des clients…' : 'Sélectionner un client'}
              </option>
              {selectedClient &&
                !clients.data?.content.some((c) => c.idClient === selectedClient.idClient) && (
                  <option value={selectedClient.idClient}>
                    {selectedClient.prenom} {selectedClient.nom}
                  </option>
                )}
              {clients.data?.content.map((c) => (
                <option key={c.idClient} value={c.idClient}>
                  {c.prenom} {c.nom} · {c.email}
                </option>
              ))}
            </select>
          </Field>
          {clients.error && (
            <div className="selection-error">
              <InlineError message={clients.error} />
              <Button type="button" variant="ghost" onClick={clients.refresh}>
                Réessayer
              </Button>
            </div>
          )}
          {clients.data && clients.data.totalPages > 1 && (
            <div className="selector-paging">
              <Button
                type="button"
                variant="ghost"
                disabled={!clientPage}
                onClick={() => setClientPage((p) => p - 1)}
              >
                Précédents
              </Button>
              <small>
                Clients · {clientPage + 1}/{clients.data.totalPages}
              </small>
              <Button
                type="button"
                variant="ghost"
                disabled={clientPage + 1 >= clients.data.totalPages}
                onClick={() => setClientPage((p) => p + 1)}
              >
                Suivants
              </Button>
            </div>
          )}
          <div className="form-section-label">
            <span>02</span>Les dates du séjour
          </div>
          <div className="form-grid">
            <Field label="Date d’arrivée" error={errors.dateArrivee?.message}>
              <input type="date" {...register('dateArrivee', { onChange: changeDates })} />
            </Field>
            <Field label="Date de départ" error={errors.dateDepart?.message}>
              <input type="date" {...register('dateDepart', { onChange: changeDates })} />
            </Field>
          </div>
          <div className="form-section-label">
            <span>03</span>Un espace pour votre invité
          </div>
          <Field
            label="Chambre disponible"
            error={errors.chambreId?.message}
            hint={
              reservation
                ? 'La chambre actuelle reste sélectionnable. Sa disponibilité sera revalidée lors de l’enregistrement.'
                : 'La disponibilité est vérifiée pour les dates choisies.'
            }
          >
            <select
              {...register('chambreId', { valueAsNumber: true })}
              disabled={!periodValid || rooms.loading || !!rooms.error}
            >
              <option value={0}>
                {!periodValid
                  ? 'Choisissez une période valide'
                  : rooms.loading
                    ? 'Recherche des disponibilités…'
                    : 'Sélectionner une chambre'}
              </option>
              {selectedRoom &&
                !rooms.data?.content.some((r) => r.idChambre === selectedRoom.idChambre) && (
                  <option value={selectedRoom.idChambre}>
                    Chambre {selectedRoom.numero} · {labels[selectedRoom.type]}
                    {reservation ? ' · chambre actuelle' : ''}
                  </option>
                )}
              {rooms.data?.content.map((r) => (
                <option key={r.idChambre} value={r.idChambre}>
                  Chambre {r.numero} · {labels[r.type]} · {money(r.prix)}/nuit
                </option>
              ))}
            </select>
          </Field>
          {rooms.error && (
            <div className="selection-error">
              <InlineError message={rooms.error} />
              <Button variant="ghost" type="button" onClick={rooms.refresh}>
                Réessayer
              </Button>
            </div>
          )}
          {periodValid &&
            !rooms.loading &&
            !rooms.error &&
            rooms.data?.totalElements === 0 &&
            !reservation && (
              <p className="field-hint">
                Aucune chambre disponible pour cette période. Essayez d’autres dates.
              </p>
            )}
          {rooms.data && rooms.data.totalPages > 1 && (
            <div className="selector-paging">
              <Button
                type="button"
                variant="ghost"
                disabled={!roomPage}
                onClick={() => setRoomPage((p) => p - 1)}
              >
                Précédentes
              </Button>
              <small>
                Chambres · {roomPage + 1}/{rooms.data.totalPages}
              </small>
              <Button
                type="button"
                variant="ghost"
                disabled={roomPage + 1 >= rooms.data.totalPages}
                onClick={() => setRoomPage((p) => p + 1)}
              >
                Suivantes
              </Button>
            </div>
          )}
          <Field label="Statut du séjour">
            <select {...register('statut')}>
              <option value="CONFIRMEE">Confirmée</option>
              <option value="REFUSEE">Refusée</option>
            </select>
          </Field>
          {selectedRoom && periodValid && quotedPrice !== undefined && (
            <div className="stay-estimate">
              <CalendarRange size={22} />
              <div>
                <strong>
                  {numberOfNights} nuit{numberOfNights > 1 ? 's' : ''} · Chambre{' '}
                  {selectedRoom.numero}
                </strong>
                <small>{money(quotedPrice)} par nuit · estimation indicative</small>
              </div>
              <strong>{money(quotedPrice * numberOfNights)}</strong>
            </div>
          )}
          <InlineError message={error} />
          <p className="field-hint">
            Le montant et la disponibilité définitifs sont confirmés par l’établissement à
            l’enregistrement.
          </p>
        </div>
        <footer className="modal-footer">
          <Button variant="secondary" type="button" disabled={isSubmitting} onClick={onClose}>
            Fermer
          </Button>
          <Button
            type="submit"
            busy={isSubmitting}
            disabled={rooms.loading || !!rooms.error || !periodValid}
          >
            {reservation ? 'Enregistrer les modifications' : 'Confirmer la réservation'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
