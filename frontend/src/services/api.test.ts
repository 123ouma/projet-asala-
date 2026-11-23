import { describe, expect, it } from 'vitest';
import { serializeParams, errorMessage } from './api';
import { AxiosError } from 'axios';
import { clientSchema, roomSchema, reservationSchema, validPeriod } from '../validations';
describe('Contrat API Spring Boot', () => {
  it('sérialise les tris répétés et supprime les filtres vides', () => {
    expect(
      serializeParams({
        page: 0,
        size: 10,
        sort: ['nom,asc', 'id,desc'],
        keyword: '',
        statut: undefined,
      }),
    ).toBe('page=0&size=10&sort=nom%2Casc&sort=id%2Cdesc');
  });
  it('présente une erreur réseau compréhensible', () => {
    expect(errorMessage(new AxiosError('Network Error', 'ERR_NETWORK'))).toContain(
      'Connexion au serveur impossible',
    );
  });
  it('affiche le message métier retourné par le backend', () => {
    const error = new AxiosError('Conflict', 'ERR_BAD_REQUEST');
    error.response = {
      data: { message: 'Cette chambre est déjà réservée.' },
      status: 409,
      statusText: 'Conflict',
      headers: {},
      config: { headers: {} } as never,
    };
    expect(errorMessage(error)).toBe('Cette chambre est déjà réservée.');
  });
  it('valide les coordonnées et refuse un email invalide', () => {
    expect(
      clientSchema.safeParse({
        nom: 'Diallo',
        prenom: 'Aminata',
        telephone: '+229 12345678',
        email: 'client@example.com',
      }).success,
    ).toBe(true);
    expect(
      clientSchema.safeParse({ nom: '', prenom: 'A', telephone: 'x', email: 'bad' }).success,
    ).toBe(false);
  });
  it('distingue les états modifiables des états calculés', () => {
    expect(
      roomSchema.safeParse({ numero: '101', type: 'DOUBLE', prix: 100, etat: 'OCCUPEE' }).success,
    ).toBe(false);
    expect(
      roomSchema.safeParse({ numero: '101', type: 'DOUBLE', prix: -1, etat: 'DISPONIBLE' }).success,
    ).toBe(false);
    expect(
      roomSchema.safeParse({ numero: '101', type: 'DOUBLE', prix: 12.345, etat: 'DISPONIBLE' })
        .success,
    ).toBe(false);
  });
  it('refuse une période inversée ou sans nuit', () => {
    expect(validPeriod('2027-01-01', '2027-01-01')).toBe(false);
    expect(
      reservationSchema.safeParse({
        clientId: 1,
        chambreId: 1,
        dateArrivee: '2027-01-03',
        dateDepart: '2027-01-02',
      }).success,
    ).toBe(false);
    expect(validPeriod('2027-01-01', '2027-01-03')).toBe(true);
  });
});
