/* Prépare des données de démonstration idempotentes pour la vidéo. */
const path = require('path');
const crypto = require('crypto');
const BACK = path.resolve(__dirname, '..', 'Gestion-Formation-Back-main', 'node_modules');
const mysql = require(path.join(BACK, 'mysql2', 'promise'));
const bcrypt = require(path.join(BACK, 'bcrypt'));

const COMPLETED_SESSION = '4f5767b8-2d04-4808-bd0e-3d6129edee0a';
const FORMATION_BC = '9581b0f0-b96c-4abe-a8d9-6d69ab3cfe91';
const FORMATION_HSE = 'cc19d8e4-1bd7-4c67-bc39-53415e8dcf68';
const ADMIN = '87f35a6a-d72c-4b5b-ac46-d790793d6d64';
const FORMATEUR = 'c7e8d976-284e-4694-a83d-7619f073e90d';
const FORMATEUR2 = '0ab403f7-58cf-401d-beae-7fb6dab32ebb';
const PARTICIPANT = 'd80ed8cc-0def-4c08-b6d0-8adff95e5c7a';
const MARKER = 'DEMO_VIDEO';

const uuid = () => crypto.randomUUID();
const now = new Date();

async function upsertUser(conn, u) {
  const [rows] = await conn.query('SELECT id FROM users WHERE email = ?', [u.email]);
  if (rows.length) {
    await conn.query(
      'UPDATE users SET username=?, nom=?, prenom=?, role=?, isActive=?, password=? WHERE email=?',
      [u.username, u.nom, u.prenom, u.role, u.isActive, u.password, u.email],
    );
    return rows[0].id;
  }
  const id = uuid();
  await conn.query(
    `INSERT INTO users (id,username,email,password,role,isActive,nom,prenom,noteGlobale,createdAt,updatedAt)
     VALUES (?,?,?,?,?,?,?,?,0,NOW(),NOW())`,
    [id, u.username, u.email, u.password, u.role, u.isActive, u.nom, u.prenom],
  );
  return id;
}

async function ensureSession(conn, s) {
  const [rows] = await conn.query('SELECT id FROM sessions WHERE notes LIKE ? AND formationId = ? LIMIT 1', [
    `${MARKER}%${s.slot}`,
    s.formationId,
  ]);
  if (rows.length) {
    await conn.query(
      'UPDATE sessions SET dateDebut=?, dateFin=?, heureDebut=?, heureFin=?, lieu=?, salle=?, nombreParticipants=?, capaciteMax=?, isCompleted=0, isCancelled=0 WHERE id=?',
      [s.debut, s.fin, s.heureDebut, s.heureFin, s.lieu, s.salle, s.participants.length, s.capacite, rows[0].id],
    );
    return rows[0].id;
  }
  const id = uuid();
  await conn.query(
    `INSERT INTO sessions (id,dateDebut,dateFin,heureDebut,heureFin,lieu,salle,nombreParticipants,capaciteMax,isCompleted,isCancelled,notes,createdAt,updatedAt,formationId)
     VALUES (?,?,?,?,?,?,?,?,?,0,0,?,NOW(),NOW(),?)`,
    [id, s.debut, s.fin, s.heureDebut, s.heureFin, s.lieu, s.salle, s.participants.length, s.capacite, `${MARKER} — ${s.slot}`, s.formationId],
  );
  return id;
}

async function main() {
  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '',
    database: 'gestion_formations',
  });
  const hash = await bcrypt.hash('123456', 10);

  // 1) Compte participant : identifiants de démo propres
  await conn.query(
    'UPDATE users SET password=?, username=?, nom=?, prenom=?, isActive=1 WHERE id=?',
    [hash, '84920', 'Trabelsi', 'Sarra', PARTICIPANT],
  );

  // 2) Participants supplémentaires (données de satisfaction / KPI)
  const sami = await upsertUser(conn, { username: '85114', email: 'sami.benamor@steg.tn', password: hash, role: 'participant', isActive: 1, nom: 'Ben Amor', prenom: 'Sami' });
  const ines = await upsertUser(conn, { username: '86207', email: 'ines.gharbi@steg.tn', password: hash, role: 'participant', isActive: 1, nom: 'Gharbi', prenom: 'Inès' });
  const pending = await upsertUser(conn, { username: '87310', email: 'mounir.jelassi@steg.tn', password: hash, role: 'participant', isActive: 0, nom: 'Jelassi', prenom: 'Mounir' });

  // 3) Nettoyage idempotent des sessions de démo créées précédemment
  const [oldSessions] = await conn.query('SELECT id FROM sessions WHERE notes LIKE ?', [`${MARKER}%`]);
  for (const { id } of oldSessions) {
    await conn.query('DELETE FROM session_participants WHERE session_id=?', [id]);
    await conn.query('DELETE FROM session_formateurs WHERE session_id=?', [id]);
    await conn.query('DELETE FROM inscriptions WHERE sessionId=?', [id]);
  }
  await conn.query('DELETE FROM sessions WHERE notes LIKE ?', [`${MARKER}%`]);

  // 4) Sessions à venir
  const sA = await ensureSession(conn, {
    slot: 'BC/CBR décembre',
    formationId: FORMATION_BC,
    debut: '2026-12-15 09:00:00',
    fin: '2026-12-18 17:00:00',
    heureDebut: '09:00',
    heureFin: '17:00',
    lieu: 'Centre de Formation STEG — Bizerte',
    salle: 'Salle B2',
    capacite: 12,
    participants: [PARTICIPANT, sami],
  });
  const sB = await ensureSession(conn, {
    slot: 'HSE janvier',
    formationId: FORMATION_HSE,
    debut: '2027-01-05 08:30:00',
    fin: '2027-01-06 16:30:00',
    heureDebut: '08:30',
    heureFin: '16:30',
    lieu: 'Centre de Formation STEG — Tunis',
    salle: 'Salle A1',
    capacite: 15,
    participants: [sami, ines],
  });

  // 5) Affectations formateurs / participants
  const links = [
    [sA, FORMATEUR], [sA, FORMATEUR2],
    [sB, FORMATEUR2],
    [COMPLETED_SESSION, FORMATEUR],
  ];
  for (const [sid, uid] of links) {
    await conn.query('INSERT IGNORE INTO session_formateurs (session_id,user_id) VALUES (?,?)', [sid, uid]);
  }
  const parts = [
    [sA, PARTICIPANT], [sA, sami],
    [sB, sami], [sB, ines],
    [COMPLETED_SESSION, PARTICIPANT], [COMPLETED_SESSION, sami], [COMPLETED_SESSION, ines],
  ];
  for (const [sid, uid] of parts) {
    await conn.query('INSERT IGNORE INTO session_participants (session_id,user_id) VALUES (?,?)', [sid, uid]);
  }
  await conn.query('UPDATE sessions SET nombreParticipants = (SELECT COUNT(*) FROM session_participants WHERE session_id=sessions.id) WHERE id IN (?,?,?)', [sA, sB, COMPLETED_SESSION]);

  // 6) Inscriptions (paiements en attente + historique)
  const ins = [
    [PARTICIPANT, COMPLETED_SESSION, 49, 'paye', 'especes', '2026-11-20 10:15:00', '2026-11-05 09:00:00'],
    [sami, COMPLETED_SESSION, 49, 'paye', 'virement', '2026-11-21 14:00:00', '2026-11-06 10:30:00'],
    [ines, COMPLETED_SESSION, 49, 'paye', 'especes', '2026-11-22 09:45:00', '2026-11-07 11:00:00'],
    [PARTICIPANT, sA, 49, 'en_attente', 'especes', null, '2026-12-04 16:20:00'],
    [sami, sA, 49, 'paye', 'virement', '2026-12-05 08:30:00', '2026-12-04 15:00:00'],
    [ines, sB, 90, 'en_attente', 'especes', null, '2026-12-06 13:40:00'],
  ];
  await conn.query('DELETE FROM inscriptions WHERE userId=? AND sessionId=?', [PARTICIPANT, COMPLETED_SESSION]);
  for (const [uid, sid, montant, statut, methode, datePaiement, dateInscription] of ins) {
    const [dup] = await conn.query('SELECT id FROM inscriptions WHERE userId=? AND sessionId=?', [uid, sid]);
    if (dup.length) continue;
    await conn.query(
      'INSERT INTO inscriptions (id,userId,sessionId,montant,statutPaiement,methodePaiement,datePaiement,dateInscription) VALUES (?,?,?,?,?,?,?,?)',
      [uuid(), uid, sid, montant, statut, methode, datePaiement, dateInscription],
    );
  }

  // 7) Évaluations de la session terminée (KPI + page Évaluations)
  await conn.query('DELETE FROM evaluations WHERE sessionId=?', [COMPLETED_SESSION]);
  const evals = [
    [PARTICIPANT, 'formation très utile', 4, 4, 4, 4, 3, 4, 4, 4, 4, 4, 'Animation claire et exercices concrets sur le terrain.', 'Prévoir plus de temps sur les essais pratiques.'],
    [sami, 'excellente session', 4, 3, 4, 4, 4, 4, 3, 4, 4, 4, 'Les mises en situation correspondent parfaitement au poste.', 'Support PDF à envoyer avant la session.'],
    [ines, 'à recommander', 3, 4, 4, 3, 3, 4, 4, 3, 4, 3, 'Formateur disponible et pédagogie structurée.', 'Salle un peu juste pour les travaux pratiques.'],
  ];
  for (const [pid, comment, nc, nsupp, no, nco, ne, nm, ncl, na, ncap, nglob, forts, ameliorer] of evals) {
    const note = Math.round(((nc + nsupp + no + nco + ne + nm + ncl + na + ncap + nglob + 2 * 4) / 12) * 10) / 10;
    await conn.query(
      `INSERT INTO evaluations (id,note,commentaire,noteContenu,notePedagogie,noteSupports,noteOrganisation,recommande,dateEvaluation,isValidated,
        noteObjectifClarte,noteUtilite,noteDureeRythme,noteConfortSalle,noteEquipements,noteMaitriseSujet,noteClarteExplications,noteAnimation,
        noteCapaciteReponse,noteSatisfactionGlobale,pointsForts,pointsAmeliorer,noteCfpStir,createdAt,updatedAt,formateurId,sessionId,participantId)
       VALUES (?,?,?,?,?,?,?,1,?,1,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),NOW(),?,?,?)`,
      [uuid(), note, comment, nc, nsupp, no, nco, '2026-11-28 12:00:00', 4, 4, 3, nco, ne, nm, ncl, na, ncap, nglob, forts, ameliorer, 4, FORMATEUR, COMPLETED_SESSION, pid],
    );
  }

  // 8) Une notification fraîche pour l'admin
  await conn.query(
    'INSERT INTO notifications (id,type,userId,titre,message,isRead,dateEnvoi,createdAt,updatedAt) VALUES (?,?,?,?,?,0,NOW(),NOW(),NOW())',
    [uuid(), 'paiement', ADMIN, 'Paiement à encaisser', 'Une inscription est en attente de règlement (BC/CBR — décembre).'],
  ).catch(() => {});

  console.log('Données de démo OK');
  console.log({ sami, ines, pending, sA, sB });
  await conn.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
