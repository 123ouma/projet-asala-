// Rebuild the distributable collection without credentials.
const fs = require('node:fs');
const items = [];
function add(name, method, path, data, token='receptionToken', save) {
  const request = {method, header: [], url: '{{baseUrl}}'+path};
  if (token) request.auth = {type:'bearer',bearer:[{key:'token',value:'{{'+token+'}}',type:'string'}]};
  else request.auth = {type:'noauth'};
  if (data) {
    request.header.push({key:'Content-Type',value:'application/json'});
    request.body={mode:'raw',raw:JSON.stringify(data,null,2),options:{raw:{language:'json'}}};
  }
  const test=[`pm.test('Réponse réussie', () => pm.expect(pm.response.code).to.be.within(200, 299));`];
  if(save) test.push(`if (pm.response.code < 300) pm.collectionVariables.set('${save[0]}', pm.response.json().${save[1]});`);
  items.push({name,request,event:[{listen:'test',script:{type:'text/javascript',exec:test}}]});
}
add('01 Connexion réception','POST','/api/auth/login',{email:'{{receptionEmail}}',password:'{{receptionPassword}}'},null,['receptionToken','accessToken']);
add('02 Connexion direction','POST','/api/auth/login',{email:'{{directionEmail}}',password:'{{directionPassword}}'},null,['directionToken','accessToken']);
add('03 Profil','GET','/api/auth/me');
const client={nom:'Diallo',prenom:'Aminata',telephone:'+229 12345678',email:'postman.client@example.com'};
add('04 Créer client','POST','/api/clients',client,'receptionToken',['clientId','idClient']);
add('05 Lister clients','GET','/api/clients?page=0&size=20&sort=nom,asc');
add('06 Rechercher client','GET','/api/clients/recherche?keyword=Diallo');
add('07 Consulter client','GET','/api/clients/{{clientId}}');
add('08 Modifier client','PUT','/api/clients/{{clientId}}',{...client,prenom:'Amina'});
const room={numero:'PM-101',type:'DOUBLE',prix:125.50,etat:'DISPONIBLE'};
add('09 Créer chambre','POST','/api/chambres',room,'receptionToken',['chambreId','idChambre']);
add('10 Lister chambres','GET','/api/chambres?type=DOUBLE&etat=DISPONIBLE');
add('11 Consulter chambre','GET','/api/chambres/{{chambreId}}');
add('12 Modifier chambre','PUT','/api/chambres/{{chambreId}}',{...room,prix:130});
add('13 Disponibilités','GET','/api/chambres/disponibles?dateArrivee={{dateArrivee}}&dateDepart={{dateDepart}}');
// Template numeric IDs are emitted as JSON numbers, rather than quoted strings.
const stay={clientId:'__CLIENT_ID__',chambreId:'__ROOM_ID__',dateArrivee:'{{dateArrivee}}',dateDepart:'{{dateDepart}}'};
add('14 Créer réservation','POST','/api/reservations',stay,'receptionToken',['reservationId','idReservation']);
add('15 Lister réservations','GET','/api/reservations?clientId={{clientId}}&chambreId={{chambreId}}&statut=CONFIRMEE&dateDebut={{dateArrivee}}&dateFin={{dateDepart}}&keyword=Diallo');
add('16 Consulter réservation','GET','/api/reservations/{{reservationId}}');
add('17 Modifier réservation','PUT','/api/reservations/{{reservationId}}',stay);
add('18 KPI','GET','/api/statistiques/kpi?date={{dateArrivee}}',null,'directionToken');
add('19 Occupation','GET','/api/statistiques/occupation?dateDebut={{dateArrivee}}&dateFin={{dateDepart}}',null,'directionToken');
add('20 Graphiques','GET','/api/statistiques/graphiques?dateDebut={{dateArrivee}}&dateFin={{dateDepart}}',null,'directionToken');
add('21 Rapport','GET','/api/rapports/occupation?dateDebut={{dateArrivee}}&dateFin={{dateDepart}}',null,'directionToken');
add('22 Annuler réservation','PATCH','/api/reservations/{{reservationId}}/annulation');
// Independent rows exercise deletion without destroying reservation history.
add('23 Client sans historique','POST','/api/clients',{...client,email:'postman.temporary@example.com'},'receptionToken',['temporaryClientId','idClient']);
add('24 Supprimer client sans historique','DELETE','/api/clients/{{temporaryClientId}}');
add('25 Chambre sans historique','POST','/api/chambres',{...room,numero:'PM-TEMP'},'receptionToken',['temporaryRoomId','idChambre']);
add('26 Supprimer chambre sans historique','DELETE','/api/chambres/{{temporaryRoomId}}');
add('27 Déconnexion réception','POST','/api/auth/logout');
add('28 Déconnexion direction','POST','/api/auth/logout',null,'directionToken');
for (const item of items) if(item.request.body) item.request.body.raw=item.request.body.raw.replace('"__CLIENT_ID__"','{{clientId}}').replace('"__ROOM_ID__"','{{chambreId}}');
const values={baseUrl:'http://localhost:8080',receptionEmail:'',receptionPassword:'',directionEmail:'',directionPassword:'',receptionToken:'',directionToken:'',clientId:'',chambreId:'',reservationId:'',dateArrivee:'',dateDepart:''};
const collection={info:{name:'Gestion hôtelière — API complète',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',description:'Renseigner les quatre variables de connexion. Les dates par défaut sont initialisées à J+10 et J+13. Exécuter dans l’ordre sur une base de développement ; les données avec historique sont conservées. Changer email/numéro si vous relancez la collection.'},variable:Object.entries(values).map(([key,value])=>({key,value,type:'string'})),event:[{listen:'prerequest',script:{type:'text/javascript',exec:["if (!pm.collectionVariables.get('dateArrivee')) { const d = new Date(); d.setUTCDate(d.getUTCDate()+10); pm.collectionVariables.set('dateArrivee',d.toISOString().slice(0,10)); d.setUTCDate(d.getUTCDate()+3); pm.collectionVariables.set('dateDepart',d.toISOString().slice(0,10)); }"]}}],item:items};
fs.mkdirSync('postman',{recursive:true});
fs.writeFileSync('postman/Hotel.postman_collection.json',JSON.stringify(collection,null,2)+'\n');
