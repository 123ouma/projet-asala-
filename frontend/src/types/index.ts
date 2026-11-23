export type Role = 'RECEPTIONNISTE' | 'DIRECTION';
export type RoomType = 'SIMPLE' | 'DOUBLE' | 'SUITE';
export type RoomState = 'DISPONIBLE' | 'OCCUPEE' | 'MAINTENANCE';
export type ReservationStatus = 'CONFIRMEE' | 'REFUSEE' | 'ANNULEE';
export interface User {
  id: number;
  email: string;
  role: Role;
}
export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  utilisateur: User;
}
export interface ClientInput {
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
}
export interface Client extends ClientInput {
  idClient: number;
}
export interface RoomInput {
  numero: string;
  type: RoomType;
  prix: number;
  etat: Exclude<RoomState, 'OCCUPEE'>;
}
export interface Room extends Omit<RoomInput, 'etat'> {
  idChambre: number;
  etat: RoomState;
}
export interface ReservationInput {
  clientId: number;
  chambreId: number;
  dateArrivee: string;
  dateDepart: string;
  statut?: Exclude<ReservationStatus, 'ANNULEE'>;
}
export interface Reservation {
  idReservation: number;
  dateArrivee: string;
  dateDepart: string;
  statut: ReservationStatus;
  client: Client;
  chambre: Room;
  nombreNuits: number;
  prixNuit: number;
  montant: number;
}
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface ListParams {
  page?: number;
  size?: number;
  sort?: string | string[];
  keyword?: string;
}
export interface RoomParams extends ListParams {
  numero?: string;
  type?: RoomType | '';
  etat?: RoomState | '';
}
export interface ReservationParams extends ListParams {
  clientId?: number;
  chambreId?: number;
  statut?: ReservationStatus | '';
  dateDebut?: string;
  dateFin?: string;
}
export interface Period {
  dateDebut: string;
  dateFin: string;
}
export interface StayPeriod {
  dateArrivee: string;
  dateDepart: string;
}
export interface Kpi {
  date: string;
  totalChambres: number;
  chambresDisponibles: number;
  chambresOccupees: number;
  chambresMaintenance: number;
  totalClients: number;
  totalReservations: number;
  reservationsConfirmees: number;
  reservationsAnnulees: number;
  reservationsRefusees: number;
  tauxOccupation: number;
}
export interface OccupationDay {
  date: string;
  chambresOccupees: number;
  chambresDisponibles: number;
  chambresMaintenance: number;
  chambresReservables: number;
  tauxOccupation: number;
}
export interface Occupation {
  dateDebut: string;
  dateFin: string;
  chambresNuitsOccupees: number;
  chambresNuitsReservables: number;
  tauxOccupation: number;
  evolution: OccupationDay[];
  occupationParType: Record<
    RoomType,
    { chambresNuitsOccupees: number; chambresNuitsReservables: number; tauxOccupation: number }
  >;
  reservationsParStatut: Record<ReservationStatus, number>;
  reservationsParPeriode: { date: string; reservations: number }[];
}
export interface Report {
  genereLe: string;
  global: Occupation;
  periodesMensuelles: Occupation[];
}
