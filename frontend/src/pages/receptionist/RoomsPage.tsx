import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import type { Room, RoomInput, RoomState, RoomType } from '../../types';
import { chambreService } from '../../services/chambreService';
import { errorMessage } from '../../services/api';
import { roomSchema } from '../../validations';
import { useDebounce, useResource } from '../../hooks/useResource';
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
import { RoomCard, roomImages } from '../../components/common/RoomCard';
import { labels, money } from '../../utils/format';
function RoomForm({
  room,
  onClose,
  onSaved,
}: {
  room?: Room;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RoomInput>({
    resolver: zodResolver(roomSchema),
    defaultValues: room
      ? {
          numero: room.numero,
          type: room.type,
          prix: room.prix,
          etat: room.etat === 'MAINTENANCE' ? 'MAINTENANCE' : 'DISPONIBLE',
        }
      : { numero: '', type: 'DOUBLE', prix: 100, etat: 'DISPONIBLE' },
  });
  return (
    <Modal
      title={room ? `Modifier la chambre ${room.numero}` : 'Agrandir votre collection'}
      description="Des espaces pensés pour chaque séjour."
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <form
        noValidate
        onSubmit={handleSubmit(async (data) => {
          setError(undefined);
          try {
            if (room) await chambreService.update(room.idChambre, data);
            else await chambreService.create(data);
            toast.success(room ? 'La chambre a été mise à jour.' : 'La chambre a été ajoutée.');
            onSaved();
          } catch (e) {
            setError(errorMessage(e));
          }
        })}
      >
        <div className="modal-body">
          <div className="form-grid">
            <Field label="Numéro de chambre" error={errors.numero?.message}>
              <input {...register('numero')} placeholder="101" />
            </Field>
            <Field label="Catégorie" error={errors.type?.message}>
              <select {...register('type')}>
                <option value="SIMPLE">Simple</option>
                <option value="DOUBLE">Double</option>
                <option value="SUITE">Suite</option>
              </select>
            </Field>
          </div>
          <Field label="Prix par nuit" error={errors.prix?.message}>
            <input
              type="number"
              min="0.01"
              step="0.01"
              {...register('prix', { valueAsNumber: true })}
            />
          </Field>
          <Field
            label="État administratif"
            error={errors.etat?.message}
            hint="L’état « Occupée » est déterminé automatiquement par les réservations."
          >
            <select {...register('etat')}>
              <option value="DISPONIBLE">En service</option>
              <option value="MAINTENANCE">En maintenance</option>
            </select>
          </Field>
          <InlineError message={error} />
        </div>
        <footer className="modal-footer">
          <Button variant="secondary" type="button" onClick={onClose} disabled={isSubmitting}>
            Fermer
          </Button>
          <Button type="submit" busy={isSubmitting}>
            {room ? 'Enregistrer les modifications' : 'Ajouter la chambre'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
export default function RoomsPage() {
  const [numero, setNumero] = useState('');
  const keyword = useDebounce(numero);
  const [type, setType] = useState<RoomType | ''>('');
  const [etat, setEtat] = useState<RoomState | ''>('');
  const [page, setPage] = useState(0);
  const resource = useResource(
    useCallback(
      (signal) =>
        chambreService.list(
          { numero: keyword, type, etat, page, size: 9, sort: 'numero,asc' },
          signal,
        ),
      [keyword, type, etat, page],
    ),
  );
  const [editing, setEditing] = useState<Room | 'new'>();
  const [details, setDetails] = useState<Room>();
  const [removing, setRemoving] = useState<Room>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <>
      <PageHeading
        eyebrow="LA COLLECTION Palais d’Ambre"
        title="Vos chambres"
        description="Un espace pour chaque envie. Une attention dans chaque détail."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus size={17} />
            Ajouter une chambre
          </Button>
        }
      />
      <div className="toolbar room-toolbar">
        <div className="search-input">
          <Search size={17} />
          <input
            aria-label="Rechercher par numéro"
            value={numero}
            placeholder="Numéro exact de chambre…"
            onChange={(e) => {
              setNumero(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <div className="filter-group">
          <select
            aria-label="Filtrer par type"
            value={type}
            onChange={(e) => {
              setType(e.target.value as RoomType | '');
              setPage(0);
            }}
          >
            <option value="">Toutes les catégories</option>
            <option value="SIMPLE">Simples</option>
            <option value="DOUBLE">Doubles</option>
            <option value="SUITE">Suites</option>
          </select>
          <select
            aria-label="Filtrer par état"
            value={etat}
            onChange={(e) => {
              setEtat(e.target.value as RoomState | '');
              setPage(0);
            }}
          >
            <option value="">Tous les états</option>
            <option value="DISPONIBLE">Disponibles</option>
            <option value="OCCUPEE">Occupées</option>
            <option value="MAINTENANCE">Maintenance</option>
          </select>
        </div>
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
            {resource.data.totalElements} espace{resource.data.totalElements > 1 ? 's' : ''} dans
            votre collection
          </p>
          <div className="room-grid">
            {resource.data.content.map((room, i) => (
              <RoomCard
                key={room.idChambre}
                room={room}
                index={i}
                onEdit={() => setEditing(room)}
                onView={async () => {
                  try {
                    setDetails(await chambreService.get(room.idChambre));
                  } catch (e) {
                    toast.error(errorMessage(e));
                  }
                }}
                onDelete={() => {
                  setError(undefined);
                  setRemoving(room);
                }}
              />
            ))}
          </div>
          <Pagination data={resource.data} onChange={setPage} />
        </>
      ) : (
        <section className="panel">
          <EmptyState
            title="Aucune chambre à afficher"
            description="Ajoutez une chambre ou ajustez vos filtres."
          />
        </section>
      )}
      {editing && (
        <RoomForm
          room={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            resource.refresh();
          }}
        />
      )}
      {details && (
        <Modal title={`Chambre ${details.numero}`} onClose={() => setDetails(undefined)}>
          <img
            className="detail-room-image"
            src={roomImages[details.type]}
            alt={`Ambiance ${labels[details.type]}`}
          />
          <div className="modal-body detail-list">
            <div>
              <span>Catégorie</span>
              <strong>{labels[details.type]}</strong>
            </div>
            <div>
              <span>État aujourd’hui</span>
              <Badge value={details.etat} />
            </div>
            <div>
              <span>Tarif par nuit</span>
              <strong>{money(details.prix)}</strong>
            </div>
            <p className="field-hint">
              Photographie d’ambiance de la catégorie, non contractuelle.
            </p>
          </div>
          <footer className="modal-footer">
            <Button variant="secondary" onClick={() => setDetails(undefined)}>
              Fermer
            </Button>
          </footer>
        </Modal>
      )}
      {removing && (
        <Confirm
          title={`Supprimer la chambre ${removing.numero} ?`}
          description="Cette action est possible uniquement si la chambre ne possède aucun historique de réservation ou de maintenance."
          action="Supprimer la chambre"
          busy={busy}
          error={error}
          onClose={() => setRemoving(undefined)}
          onConfirm={async () => {
            setBusy(true);
            setError(undefined);
            try {
              await chambreService.remove(removing.idChambre);
              toast.success('La chambre a été supprimée.');
              setRemoving(undefined);
              if (resource.data?.content.length === 1 && page > 0) setPage(page - 1);
              else resource.refresh();
            } catch (e) {
              setError(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
    </>
  );
}
