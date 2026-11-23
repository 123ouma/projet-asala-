import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, Mail, Pencil, Phone, Plus, Search, Trash2, UsersRound } from 'lucide-react';
import { toast } from 'sonner';
import type { Client, ClientInput } from '../../types';
import { clientService } from '../../services/clientService';
import { errorMessage } from '../../services/api';
import { clientSchema } from '../../validations';
import { useDebounce, useResource } from '../../hooks/useResource';
import {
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

function ClientForm({
  client,
  onClose,
  onSaved,
}: {
  client?: Client;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ClientInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: client
      ? { nom: client.nom, prenom: client.prenom, email: client.email, telephone: client.telephone }
      : { nom: '', prenom: '', email: '', telephone: '' },
  });
  return (
    <Modal
      title={client ? 'Modifier le client' : 'Un nouvel invité'}
      description="L’attention commence par les bonnes informations."
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <form
        noValidate
        onSubmit={handleSubmit(async (values) => {
          setError(undefined);
          try {
            if (client) await clientService.update(client.idClient, values);
            else await clientService.create(values);
            toast.success(
              client ? 'Les informations du client sont à jour.' : 'Le client a été ajouté.',
            );
            onSaved();
          } catch (e) {
            setError(errorMessage(e));
          }
        })}
      >
        <div className="modal-body">
          <div className="form-grid">
            <Field label="Prénom" error={errors.prenom?.message}>
              <input {...register('prenom')} placeholder="Aminata" autoComplete="given-name" />
            </Field>
            <Field label="Nom" error={errors.nom?.message}>
              <input {...register('nom')} placeholder="Diallo" autoComplete="family-name" />
            </Field>
          </div>
          <Field label="Adresse email" error={errors.email?.message}>
            <input
              type="email"
              {...register('email')}
              placeholder="client@exemple.com"
              autoComplete="email"
            />
          </Field>
          <Field label="Téléphone" error={errors.telephone?.message}>
            <input
              type="tel"
              {...register('telephone')}
              placeholder="+229 00 00 00 00"
              autoComplete="tel"
            />
          </Field>
          <InlineError message={error} />
        </div>
        <footer className="modal-footer">
          <Button variant="secondary" type="button" disabled={isSubmitting} onClick={onClose}>
            Fermer
          </Button>
          <Button type="submit" busy={isSubmitting}>
            {client ? 'Enregistrer les modifications' : 'Ajouter le client'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
export default function ClientsPage() {
  const [keyword, setKeyword] = useState('');
  const debounced = useDebounce(keyword);
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState('nom,asc');
  const resource = useResource(
    useCallback(
      (signal) =>
        debounced
          ? clientService.search(debounced, { page, size: 10, sort }, signal)
          : clientService.list({ page, size: 10, sort }, signal),
      [debounced, page, sort],
    ),
  );
  const [editing, setEditing] = useState<Client | 'new'>();
  const [details, setDetails] = useState<Client>();
  const [removing, setRemoving] = useState<Client>();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string>();
  async function detail(id: number) {
    try {
      setDetails(await clientService.get(id));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="LE SENS DE L’ACCUEIL"
        title="Vos clients"
        description="Connaître vos invités. Personnaliser chaque séjour."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus size={17} />
            Ajouter un client
          </Button>
        }
      />
      <section className="panel">
        <div className="toolbar">
          <div className="search-input">
            <Search size={17} />
            <input
              aria-label="Rechercher un client"
              placeholder="Rechercher un nom, un email, un téléphone…"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <select
            aria-label="Trier les clients"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(0);
            }}
          >
            <option value="nom,asc">Nom : A → Z</option>
            <option value="nom,desc">Nom : Z → A</option>
            <option value="createdAt,desc">Plus récents</option>
          </select>
        </div>
        {resource.loading ? (
          <Skeleton />
        ) : resource.error ? (
          <ErrorState message={resource.error} retry={resource.refresh} />
        ) : resource.data?.content.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Coordonnées</th>
                    <th>Référence</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {resource.data.content.map((client) => (
                    <tr key={client.idClient}>
                      <td>
                        <div className="person-cell">
                          <span className="person-avatar">
                            {client.prenom[0]}
                            {client.nom[0]}
                          </span>
                          <div>
                            <strong>
                              {client.prenom} {client.nom}
                            </strong>
                            <small>Client de l’établissement</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="contact-cell">
                          <span>
                            <Mail size={13} />
                            {client.email}
                          </span>
                          <span>
                            <Phone size={13} />
                            {client.telephone}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="reference">
                          CL-{String(client.idClient).padStart(4, '0')}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons justify-end">
                          <button
                            className="icon-button"
                            aria-label={`Détails client ${client.nom}`}
                            onClick={() => void detail(client.idClient)}
                          >
                            <Eye size={17} />
                          </button>
                          <button
                            className="icon-button"
                            aria-label={`Modifier client ${client.nom}`}
                            onClick={() => setEditing(client)}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            className="icon-button danger-text"
                            aria-label={`Supprimer client ${client.nom}`}
                            onClick={() => {
                              setActionError(undefined);
                              setRemoving(client);
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination data={resource.data} onChange={setPage} />
          </>
        ) : (
          <EmptyState
            title={keyword ? 'Aucun client ne correspond' : 'Accueillez votre premier client'}
            description={
              keyword
                ? 'Essayez un autre nom, email ou numéro.'
                : 'Créez une fiche client pour préparer sa première réservation.'
            }
            action={
              !keyword && (
                <Button onClick={() => setEditing('new')}>
                  <UsersRound size={16} />
                  Ajouter un client
                </Button>
              )
            }
          />
        )}
      </section>
      {editing && (
        <ClientForm
          client={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            resource.refresh();
          }}
        />
      )}
      {details && (
        <Modal title={`${details.prenom} ${details.nom}`} onClose={() => setDetails(undefined)}>
          <div className="modal-body detail-list">
            <div>
              <span>Référence client</span>
              <strong>CL-{String(details.idClient).padStart(4, '0')}</strong>
            </div>
            <div>
              <span>Email</span>
              <a href={`mailto:${details.email}`}>{details.email}</a>
            </div>
            <div>
              <span>Téléphone</span>
              <a href={`tel:${details.telephone}`}>{details.telephone}</a>
            </div>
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
          title="Supprimer ce client ?"
          description={`${removing.prenom} ${removing.nom} sera supprimé. Un historique de réservations empêche cette suppression.`}
          action="Supprimer le client"
          busy={busy}
          error={actionError}
          onClose={() => setRemoving(undefined)}
          onConfirm={async () => {
            setBusy(true);
            setActionError(undefined);
            try {
              await clientService.remove(removing.idClient);
              toast.success('Le client a été supprimé.');
              setRemoving(undefined);
              if (resource.data?.content.length === 1 && page > 0) setPage(page - 1);
              else resource.refresh();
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
