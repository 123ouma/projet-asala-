import { useCallback, useState } from 'react';
import { CalendarRange, Search } from 'lucide-react';
import type { Room, StayPeriod } from '../../types';
import { chambreService } from '../../services/chambreService';
import { useResource } from '../../hooks/useResource';
import { validPeriod } from '../../validations';
import { addDays, dateLabel, today } from '../../utils/format';
import {
  Button,
  EmptyState,
  ErrorState,
  Field,
  InlineError,
  PageHeading,
  Pagination,
  Skeleton,
} from '../../components/common/UI';
import { RoomCard } from '../../components/common/RoomCard';
import ReservationForm from '../../components/reservations/ReservationForm';
import lounge from '../../assets/images/lounge.jpg';
export default function AvailabilityPage() {
  const [draft, setDraft] = useState<StayPeriod>({
    dateArrivee: today(),
    dateDepart: addDays(today(), 1),
  });
  const [period, setPeriod] = useState<StayPeriod>(draft);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string>();
  const [selected, setSelected] = useState<Room>();
  const resource = useResource(
    useCallback(
      (signal) => chambreService.available(period, { page, size: 9, sort: 'numero,asc' }, signal),
      [period, page],
    ),
  );
  return (
    <>
      <PageHeading
        eyebrow="FAITES PLACE AUX BEAUX SÉJOURS"
        title="Trouver le bon espace"
        description="Une période, une envie, la chambre qui lui correspond."
      />
      <div className="availability-banner">
        <img src={lounge} alt="Architecture et espaces de détente d’un hôtel" />
        <div>
          <span className="eyebrow">CHAQUE SÉJOUR EST UNE NOUVELLE HISTOIRE</span>
          <h2>Le prochain commence ici.</h2>
          <p>Des disponibilités vérifiées, pour accueillir en toute confiance.</p>
        </div>
      </div>
      <section className="panel availability-search">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!validPeriod(draft.dateArrivee, draft.dateDepart)) {
              setError(
                'Le départ doit être après l’arrivée, sur une période de 3660 nuits maximum.',
              );
              return;
            }
            setError(undefined);
            setPeriod({ ...draft });
            setPage(0);
          }}
        >
          <div className="search-calendar-icon">
            <CalendarRange size={26} />
          </div>
          <Field label="Date d’arrivée">
            <input
              type="date"
              required
              value={draft.dateArrivee}
              onChange={(e) => setDraft((p) => ({ ...p, dateArrivee: e.target.value }))}
            />
          </Field>
          <Field label="Date de départ">
            <input
              type="date"
              required
              value={draft.dateDepart}
              onChange={(e) => setDraft((p) => ({ ...p, dateDepart: e.target.value }))}
            />
          </Field>
          <Button type="submit">
            <Search size={17} />
            Rechercher une chambre
          </Button>
        </form>
        <InlineError message={error} />
      </section>
      <div className="section-title">
        <div>
          <p className="eyebrow">VOTRE SÉLECTION</p>
          <h2>Les portes vous sont ouvertes</h2>
        </div>
        <span className="period-pill">
          {dateLabel(period.dateArrivee)} — {dateLabel(period.dateDepart)}
        </span>
      </div>
      {resource.loading ? (
        <Skeleton cards />
      ) : resource.error ? (
        <section className="panel">
          <ErrorState message={resource.error} retry={resource.refresh} />
        </section>
      ) : resource.data?.content.length ? (
        <>
          <p className="results-label">
            {resource.data.totalElements} chambre
            {resource.data.totalElements > 1 ? 's disponibles' : ' disponible'} pour ce séjour
          </p>
          <div className="room-grid">
            {resource.data.content.map((room, i) => (
              <RoomCard
                key={room.idChambre}
                room={room}
                index={i}
                onReserve={() => setSelected(room)}
              />
            ))}
          </div>
          <Pagination data={resource.data} onChange={setPage} />
        </>
      ) : (
        <section className="panel">
          <EmptyState
            title="Tout est réservé pour cette période"
            description="Aucune chambre disponible. Choisissez d’autres dates pour découvrir les possibilités."
          />
        </section>
      )}
      {selected && (
        <ReservationForm
          initialRoom={selected}
          dates={period}
          onClose={() => setSelected(undefined)}
          onSaved={() => {
            setSelected(undefined);
            resource.refresh();
          }}
        />
      )}
    </>
  );
}
