import { test, expect, type Page } from '@playwright/test';

const API = 'http://localhost:18080/api';
const desk = { email: 'reception@e2e.example', password: 'E2eDesk!2026Temporary' };
const director = { email: 'direction@e2e.example', password: 'E2eDirector!2026Temporary' };
function future(days: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
async function login(page: Page, role: 'desk' | 'director' = 'desk') {
  await page.goto('/connexion');
  const credentials = role === 'desk' ? desk : director;
  await page.getByLabel('Adresse email', { exact: true }).fill(credentials.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page).toHaveURL(role === 'desk' ? /\/reception$/ : /\/direction$/);
}

test('parcours complet PostgreSQL : clients, chambres, séjour, modification, annulation et direction', async ({
  page,
  request,
}) => {
  const runtimeErrors: string[] = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  const id = Date.now().toString().slice(-8);
  const name = `Invité${id}`;
  const email = `invite${id}@example.com`;
  const roomNumber = `AS-${id}`;
  await page.goto('/connexion');
  await page.getByLabel('Adresse email', { exact: true }).fill(desk.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill('incorrect');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Identifiants');
  await page.getByLabel('Mot de passe', { exact: true }).fill(desk.password);
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'L’accueil commence avec vous.' })).toBeVisible();
  await expect(page.getByText('La connexion a besoin d’attention')).toHaveCount(0);
  await page.getByRole('link', { name: 'Clients', exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter un client', exact: true }).first().click();
  let modal = page.getByRole('dialog');
  await modal.getByLabel('Prénom', { exact: true }).fill('Aminata');
  await modal.getByLabel('Nom', { exact: true }).fill(name);
  await modal.getByLabel('Adresse email', { exact: true }).fill(email);
  await modal.getByLabel('Téléphone', { exact: true }).fill('+229 12345678');
  await modal.getByRole('button', { name: 'Ajouter le client', exact: true }).click();
  await expect(modal).toHaveCount(0);
  await page.getByLabel('Rechercher un client').fill(name);
  await expect(page.getByRole('cell', { name: `Aminata ${name}` })).toBeVisible();
  await page.getByRole('button', { name: `Modifier client ${name}`, exact: true }).click();
  modal = page.getByRole('dialog');
  await modal.getByLabel('Prénom', { exact: true }).fill('Amina');
  await modal.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('cell', { name: `Amina ${name}` })).toBeVisible();
  await page.getByRole('button', { name: `Détails client ${name}` }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: email })).toBeVisible();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Fermer', exact: true })
    .last()
    .click();

  const auth = await request.post(`${API}/auth/login`, { data: desk });
  expect(auth.ok()).toBeTruthy();
  const token = (await auth.json()).accessToken as string;
  const headers = { Authorization: `Bearer ${token}` };
  const clients = await request.get(`${API}/clients`, { headers, params: { keyword: email } });
  const clientId = (await clients.json()).content[0].idClient as number;
  await page.getByRole('link', { name: 'Chambres', exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter une chambre', exact: true }).click();
  modal = page.getByRole('dialog');
  await modal.getByLabel('Numéro de chambre', { exact: true }).fill(roomNumber);
  await modal.getByLabel('Catégorie', { exact: true }).selectOption('SUITE');
  await modal.getByLabel('Prix par nuit', { exact: true }).fill('125');
  await modal.getByRole('button', { name: 'Ajouter la chambre', exact: true }).click();
  await expect(modal).toHaveCount(0);
  await page.getByLabel('Rechercher par numéro').fill(roomNumber);
  await expect(page.getByRole('heading', { name: `Chambre ${roomNumber}` })).toBeVisible();
  await page.getByLabel('Filtrer par type').selectOption('SUITE');
  await page.getByLabel('Filtrer par état').selectOption('DISPONIBLE');
  await page.getByRole('button', { name: `Modifier chambre ${roomNumber}` }).click();
  await page.getByRole('dialog').getByLabel('Prix par nuit', { exact: true }).fill('150');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Enregistrer les modifications' })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const roomsResponse = await request.get(`${API}/chambres`, {
    headers,
    params: { numero: roomNumber },
  });
  const roomId = (await roomsResponse.json()).content[0].idChambre as number;

  await page.getByRole('link', { name: 'Disponibilités', exact: true }).click();
  await page.getByLabel('Date d’arrivée', { exact: true }).fill(future(10));
  await page.getByLabel('Date de départ', { exact: true }).fill(future(13));
  await page.getByRole('button', { name: 'Rechercher une chambre' }).click();
  const card = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: `Chambre ${roomNumber}` }) });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Réserver cette chambre' }).click();
  modal = page.getByRole('dialog');
  await modal.getByLabel('Client', { exact: true }).selectOption(String(clientId));
  await expect(modal.getByText('3 nuits', { exact: false })).toBeVisible();
  await modal.getByRole('button', { name: 'Confirmer la réservation' }).click();
  await expect(modal).toHaveCount(0);
  await expect(card).toHaveCount(0);
  const staysResponse = await request.get(`${API}/reservations`, {
    headers,
    params: { chambreId: roomId },
  });
  const booking = (await staysResponse.json()).content[0];
  expect(booking.montant).toBe(450);

  await page.getByRole('link', { name: 'Réservations', exact: true }).click();
  await page.getByLabel('Rechercher une réservation').fill(String(booking.idReservation));
  await page
    .getByRole('button', { name: `Modifier réservation ${booking.idReservation}`, exact: true })
    .click();
  modal = page.getByRole('dialog');
  await modal.getByLabel('Date de départ', { exact: true }).fill(future(14));
  await modal.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(modal).toHaveCount(0);
  const savedResponse = await request.get(`${API}/reservations/${booking.idReservation}`, {
    headers,
  });
  expect((await savedResponse.json()).montant).toBe(600);
  await page
    .getByRole('button', { name: `Annuler réservation ${booking.idReservation}`, exact: true })
    .click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Annuler la réservation', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('table').getByText('Annulée', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Clients', exact: true }).click();
  await page.getByLabel('Rechercher un client').fill(name);
  await page.getByRole('button', { name: `Supprimer client ${name}` }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Supprimer le client', exact: true })
    .click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('historique');
  await page.getByRole('dialog').getByRole('button', { name: 'Conserver' }).click();

  await page.getByRole('button', { name: 'Se déconnecter', exact: true }).click();
  await expect(page).toHaveURL(/connexion/);
  await login(page, 'director');
  await expect(
    page.getByRole('heading', { name: 'Votre établissement, en perspective.' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Évolution de l’occupation' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Clients', exact: true })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/direction-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Statistiques', exact: true }).click();
  await page.getByRole('button', { name: '7 derniers jours', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Occupation par catégorie' })).toBeVisible();
  await page.getByRole('link', { name: 'Rapports d’occupation', exact: true }).click();
  await page.getByLabel('Date de début', { exact: true }).fill(future(10));
  await page.getByLabel('Date de fin (exclue)', { exact: true }).fill(future(14));
  await page.getByRole('button', { name: 'Générer le rapport', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Le registre d’occupation' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter CSV', exact: true }).click();
  expect((await download).suggestedFilename()).toContain('palais-ambre-occupation');
  await page.getByRole('button', { name: 'Se déconnecter', exact: true }).click();
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
  await page.getByRole('link', { name: 'Chambres', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Vos chambres', exact: true })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.screenshot({ path: 'test-results/chambres-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 820, height: 1180 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.screenshot({ path: 'test-results/chambres-tablette.png', fullPage: true });
  expect(runtimeErrors).toEqual([]);
});

test('suppression sans historique et confirmation réelle', async ({ page }) => {
  const id = Date.now().toString().slice(-8);
  await login(page);
  await page.getByRole('link', { name: 'Clients', exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter un client', exact: true }).first().click();
  let modal = page.getByRole('dialog');
  await modal.getByLabel('Prénom', { exact: true }).fill('Test');
  await modal.getByLabel('Nom', { exact: true }).fill(`Temp${id}`);
  await modal.getByLabel('Adresse email', { exact: true }).fill(`temp${id}@example.com`);
  await modal.getByLabel('Téléphone', { exact: true }).fill('12345678');
  await modal.getByRole('button', { name: 'Ajouter le client', exact: true }).click();
  await expect(modal).toHaveCount(0);
  await page.getByLabel('Rechercher un client').fill(`Temp${id}`);
  await page.getByRole('button', { name: `Supprimer client Temp${id}` }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Supprimer le client', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Aucun client ne correspond' })).toBeVisible();
  await page.getByRole('link', { name: 'Chambres', exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter une chambre', exact: true }).click();
  modal = page.getByRole('dialog');
  await modal.getByLabel('Numéro de chambre', { exact: true }).fill(`TMP${id}`);
  await modal.getByRole('button', { name: 'Ajouter la chambre', exact: true }).click();
  await expect(modal).toHaveCount(0);
  await page.getByLabel('Rechercher par numéro').fill(`TMP${id}`);
  await page.getByRole('button', { name: `Supprimer chambre TMP${id}` }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Supprimer la chambre', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Aucune chambre à afficher' })).toBeVisible();
});

test('conflit concurrent signalé, expiration et absence de boucle de connexion', async ({
  page,
  request,
}) => {
  const loginResult = await request.post(`${API}/auth/login`, { data: desk });
  const token = (await loginResult.json()).accessToken as string;
  const headers = { Authorization: `Bearer ${token}` };
  const suffix = Date.now();
  const client = await request.post(`${API}/clients`, {
    headers,
    data: {
      nom: `Conflit${suffix}`,
      prenom: 'Test',
      telephone: '12345678',
      email: `conflict${suffix}@example.com`,
    },
  });
  const room = await request.post(`${API}/chambres`, {
    headers,
    data: { numero: `C${suffix}`, type: 'DOUBLE', prix: 100, etat: 'DISPONIBLE' },
  });
  const c = await client.json(),
    r = await room.json();
  await login(page);
  await page.getByRole('link', { name: 'Réservations', exact: true }).click();
  await page.getByRole('button', { name: 'Nouvelle réservation', exact: true }).click();
  const modal = page.getByRole('dialog');
  await modal.getByLabel('Client', { exact: true }).selectOption(String(c.idClient));
  await modal.getByLabel('Date d’arrivée', { exact: true }).fill(future(20));
  await modal.getByLabel('Date de départ', { exact: true }).fill(future(22));
  await modal.getByLabel('Chambre disponible', { exact: true }).selectOption(String(r.idChambre));
  const blocked = await request.post(`${API}/reservations`, {
    headers,
    data: {
      clientId: c.idClient,
      chambreId: r.idChambre,
      dateArrivee: future(20),
      dateDepart: future(22),
    },
  });
  expect(blocked.status()).toBe(201);
  await modal.getByRole('button', { name: 'Confirmer la réservation' }).click();
  await expect(modal.getByRole('alert')).toContainText('déjà réservée');
  await modal.getByRole('button', { name: 'Fermer', exact: true }).last().click();
  await page.evaluate(() => window.dispatchEvent(new Event('asala:session-expired')));
  await expect(page).toHaveURL(/connexion/);
  await expect(page.getByRole('button', { name: 'Se connecter', exact: true })).toBeVisible();
});

test('backend indisponible et navigation interdite', async ({ page }) => {
  await login(page);
  // Network failure only: never supplies fabricated API data or successful mutations.
  await page.route(`${API}/**`, (route) => route.abort('connectionrefused'));
  await page.getByRole('link', { name: 'Clients', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Vos clients', exact: true })).toBeVisible();
  await expect(page.getByText('Connexion au serveur impossible.', { exact: false })).toBeVisible();
  await page.unroute(`${API}/**`);
  await page.getByRole('button', { name: 'Réessayer', exact: true }).click();
  await expect(page.getByText('La connexion a besoin d’attention')).toHaveCount(0);
  // BrowserRouter navigation without reloading the in-memory authenticated session.
  await page.evaluate(() => {
    history.pushState({}, '', '/direction');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.getByRole('heading', { name: 'Cet espace est réservé.' })).toBeVisible();
});

test('connexion mobile, médias locaux et mouvement réduit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/connexion');
  await expect(page.getByRole('heading', { name: 'Bienvenue dans votre espace.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Afficher le mot de passe' })).toBeVisible();
  await page.getByRole('button', { name: 'Afficher le mot de passe' }).click();
  await expect(page.getByLabel('Mot de passe', { exact: true })).toHaveAttribute('type', 'text');
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.screenshot({ path: 'test-results/connexion-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  await expect
    .poll(() =>
      page
        .locator('.login-poster')
        .evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0),
    )
    .toBe(true);
  await expect
    .poll(() => page.locator('video').evaluate((node: HTMLVideoElement) => node.readyState >= 2))
    .toBe(true);
  await page.screenshot({ path: 'test-results/connexion-desktop.png', fullPage: true });
});
