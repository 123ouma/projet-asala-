import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  CalendarCheck2,
  CalendarX2,
  DoorOpen,
  Plus,
  UsersRound,
} from 'lucide-react';
import { clientService } from '../../services/clientService';
import { chambreService } from '../../services/chambreService';
import { reservationService } from '../../services/reservationService';
import { useResource } from '../../hooks/useResource';
import { addDays, dateLabel, labels, money, today } from '../../utils/format';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Metric,
  PageHeading,
  Skeleton,
  TextLink,
} from '../../components/common/UI';
import ReservationTable from '../../components/reservations/ReservationTable';
import { roomImages } from '../../components/common/RoomCard';
import hotel from '../../assets/images/reception.jpg';
export default function DashboardPage() {
  const navigate = useNavigate();
  const date = today();
  const resource = useResource(
    useCallback(
      async (signal) => {
        const [clients, rooms, available, occupied, confirmed, cancelled, latest, preview] =
          await Promise.all([
            clientService.list({ size: 1 }, signal),
            chambreService.list({ size: 1 }, signal),
            chambreService.list({ etat: 'DISPONIBLE', size: 1 }, signal),
            chambreService.list({ etat: 'OCCUPEE', size: 1 }, signal),
            reservationService.list({ statut: 'CONFIRMEE', size: 1 }, signal),
            reservationService.list({ statut: 'ANNULEE', size: 1 }, signal),
            reservationService.list({ size: 5, sort: 'createdAt,desc' }, signal),
            chambreService.available(
              { dateArrivee: date, dateDepart: addDays(date, 1) },
              { size: 3, sort: 'numero,asc' },
              signal,
            ),
          ]);
        return {
          clients: clients.totalElements,
          rooms: rooms.totalElements,
          available: available.totalElements,
          occupied: occupied.totalElements,
          confirmed: confirmed.totalElements,
          cancelled: cancelled.totalElements,
          latest,
          preview,
        };
      },
      [date],
    ),
  );
  const data = resource.data;
  return (
    <>
      <PageHeading
        eyebrow={`VOTRE JOURNÉE · ${dateLabel(date).toUpperCase()}`}
        title="L’accueil commence avec vous."
        description="Une vue claire, pour une journée en toute sérénité."
        action={
          <Button onClick={() => navigate('/reception/reservations?nouvelle=1')}>
            <Plus size={17} />
            Nouvelle réservation
          </Button>
        }
      />
      <div className="dashboard-hero">
        <img src={hotel} alt="Réception et espace d’accueil d’un hôtel élégant" />
        <div>
          <span className="eyebrow">BIENVENUE DANS VOTRE ÉTABLISSEMENT</span>
          <h2>
            Chaque détail compte.
            <br />
            <em>Chaque invité aussi.</em>
          </h2>
          <p>Préparez les séjours d’aujourd’hui, créez les souvenirs de demain.</p>
          <button onClick={() => navigate('/reception/disponibilites')}>
            Explorer les disponibilités
            <ArrowRight size={16} />
          </button>
        </div>
        <span className="hero-corner">
          Palais d’Ambre COLLECTION
          <br />
          <small>L’ART DE RECEVOIR</small>
        </span>
      </div>
      {resource.loading ? (
        <Skeleton />
      ) : resource.error ? (
        <section className="panel">
          <ErrorState message={resource.error} retry={resource.refresh} />
        </section>
      ) : (
        data && (
          <>
            <div className="metrics-grid reception-metrics">
              <Metric
                label="Vos clients"
                value={data.clients}
                icon={<UsersRound size={20} />}
                note="Dans votre carnet d’invités"
              />
              <Metric
                index={1}
                label="Votre collection"
                value={data.rooms}
                icon={<BedDouble size={20} />}
                note="Chambres de l’établissement"
              />
              <Metric
                index={2}
                label="Chambres disponibles"
                value={data.available}
                icon={<DoorOpen size={20} />}
                note="Aujourd’hui"
              />
              <Metric
                index={3}
                label="Chambres occupées"
                value={data.occupied}
                icon={<BedDouble size={20} />}
                note="Aujourd’hui"
              />
              <Metric
                index={4}
                label="Séjours confirmés"
                value={data.confirmed}
                icon={<CalendarCheck2 size={20} />}
                note="Toutes périodes"
              />
              <Metric
                index={5}
                label="Séjours annulés"
                value={data.cancelled}
                icon={<CalendarX2 size={20} />}
                note="Historique conservé"
              />
            </div>
            <section className="panel recent-reservations">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">LE CARNET DES SÉJOURS</p>
                  <h2>Dernières réservations</h2>
                </div>
                <TextLink onClick={() => navigate('/reception/reservations')}>
                  Tout consulter
                </TextLink>
              </div>
              {data.latest.content.length ? (
                <ReservationTable
                  compact
                  reservations={data.latest.content}
                  onView={(r) => navigate(`/reception/reservations?keyword=${r.idReservation}`)}
                />
              ) : (
                <EmptyState
                  title="Votre carnet attend son premier séjour"
                  description="Ajoutez un client et une chambre, puis préparez votre première réservation."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => navigate('/reception/reservations?nouvelle=1')}
                    >
                      Créer une réservation
                    </Button>
                  }
                />
              )}
            </section>
            <div className="section-title">
              <div>
                <p className="eyebrow">PRÊTES À ACCUEILLIR</p>
                <h2>Un aperçu des disponibilités</h2>
              </div>
              <TextLink onClick={() => navigate('/reception/disponibilites')}>
                Voir les chambres
              </TextLink>
            </div>
            {data.preview.content.length ? (
              <div className="preview-rooms">
                {data.preview.content.map((room) => (
                  <button
                    className="preview-room"
                    key={room.idChambre}
                    onClick={() => navigate('/reception/disponibilites')}
                  >
                    <img src={roomImages[room.type]} alt={`Chambre ${labels[room.type]}`} />
                    <div>
                      <Badge value="DISPONIBLE" />
                      <h3>Chambre {room.numero}</h3>
                      <p>
                        {labels[room.type]}
                        <span>
                          {money(room.prix)} <small>/ nuit</small>
                        </span>
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <section className="panel">
                <EmptyState
                  title="Aucune chambre disponible cette nuit"
                  description="Consultez les disponibilités pour une autre période."
                />
              </section>
            )}
          </>
        )
      )}
    </>
  );
}
