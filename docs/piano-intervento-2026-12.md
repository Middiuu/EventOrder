# Piano di intervento — EventOrder (dicembre 2026)

Piano di riferimento per sistemare e portare avanti il progetto. Aggiornare la sezione
«Stato» man mano che le fasi chiudono, coerentemente con `docs/audit-debito-tecnico-2026-07.md`.

## Contesto: cosa è già a posto e cosa è aperto

I finding **verificati** del doc di robustezza (luglio 2026) sono in gran parte già
induriti nel codice attuale (post merge #12). Non vanno rifatti: vanno consolidati con
test di regressione.

| Finding (luglio 2026) | Severità | Stato attuale |
|---|---|---|
| #1 Race backup/restore → 500 | Alta | **Indurito**: `maintenanceMiddleware` blocca tutte le route (503 + Retry-After) in restore; lock tenuto fino al `finally` |
| #2 Auth: PIN come chiave HMAC + segreto casuale + logout | Alta | **Indurito**: sessione casuale `crypto.randomBytes(32)` + `logoutHandler` |
| #5 Configurazione SQLite (WAL + busy_timeout) | Media | **Presente**: pragma `busy_timeout` / `journal_mode=WAL` / `synchronous=FULL` in `src/db.js` |
| #3 Focus trap nelle modali | Media | Parziale: focus iniziale presente in `public/app.js`; verificare il trap completo (Tab) |
| #4 Modali annidate rompono lo scroll lock | Media | Verificare il contatore di scroll lock |
| #6 329 KB per navigare (due badge) | Media | Aperto: `/api/sales?limit=500` restituisce tutte le righe di dettaglio |
| P1.9 Stampante reale | Alta se richiesta | **Differito per decisione prodotto**: stub console in `src/printer.js` |

Backlog audit: P0.1–P0.4 e P1.1–P1.8 chiusi; P1.9 è l'unico item intenzionalmente non
implementato.

## Fasi

### Fase 0 — Igiene e baseline
- [x] Decidere il destino di `graphify-out/`: aggiunto a `.gitignore` (output locale del grafo, non committato).
- [x] Baseline verde: `npm test` 132/132 e `npm run coverage` sopra il gate; numeri in «Baseline».

### Fase 1 — Consolidare i fix già fatti (sicurezza regression, effort basso)
- [x] #1: aggiunti test in `test/maintenance.test.js` — «GET durante restore → 503 + Retry-After» e «fuori restore prosegue» (4/4 verdi).
- [x] #2: già coperto da `test/auth.test.js` (token casuale non derivato dal PIN, logout, sessioni in DB) — nessuna modifica necessaria.
- [x] #5: già coperto dai test di durability (`db.test.js`, `restore-drill.test.js`) su WAL/busy_timeout — nessuna modifica necessaria.
- Obiettivo: nessun regression; test che congelano il comportamento già corretto.

### Fase 2 — Decisione prodotto: stampante (P1.9)
- [ ] Scegliere stampante + protocollo, o formalizzare il mantenimento dello stub.
- [ ] Aggiornare lo stato dell'audit. Non aggiungere stampa hardware di nascosto (vincolo AGENTS.md).

### Fase 3 — Performance e UX (verificati, media)
- [x] #6: già mitigato — i badge usano `/api/shell/summary` (COUNT dal DB) e la tabella vendite è limitata a 100; regression test in `test/app-flows.test.js:733` («il vecchio frontend richiedeva /api/sales?limit=500»). Verde in `npm test`.
- [x] #3: focus-trap implementato (handler Tab first/last + `isolateModal`/`managedInert`); coperto da `test/frontend.test.js` ed e2e.
- [x] #4: scroll-lock ricalcolato dallo `modalStack` in `syncModalState` (gestisce l'annidamento senza contatore); e2e «Back con una modale aperta» + nuovo test e2e «modali annidate: lo scroll resta bloccato finche' l'ultima modale si chiude» (11/11 verdi).
- Esito: raggiunto senza modifiche al codice — solo verifica.

### Fase 4 — Architettura (ratchet, non alzare i gate)
- [x] Ratchet **bloccato ai conteggi attuali** in `test/architecture.test.js` (router ≤109–262, controller frontend ≤62–1216, `db.js` ≤783, `database-recovery.js` ≤160): ogni crescita futura impone l'estrazione di un modulo, non l'innalzamento del gate. `npm test` 134/134 verde.
- [ ] Follow-up (opzionale, rifattorizzazione più rischiosa): estrarre il sistema di modali/dialogo da `public/app.js` in un modulo focused per spezzare la community `SPA App Bootstrap` (0.067); richiede toccare gli HTML e rileseguire gli e2e.

### Fase 5 — Documenti e continuità
- [x] Aggiornato «Stato corrente» di `audit-debito-tecnico-2026-07.md` (gate 134/134, e2e 11/11, nota dicembre 2026) e aggiunto lo stato dei finding #1–#6 in `docs/analisi-robustezza-2026-07.md`.
- [x] Runbook e note operative invariati (nessuna modifica operativa richiesta).

## Stato

- Fase 0: **completata** (2026-12-11)
- Fase 1: **completata** (2026-12-11, branch `codex/piano-fase-1-consolidamento`)
- Fase 3: **completata** (verifica; nessuna modifica al codice richiesta)
- Fase 4: **completata** (ratchet bloccato ai valori attuali; split delle community come follow-up)
- Fase 5: **completata** (doc audit e robustezza aggiornati)
- Fase 2: non iniziata (decisione prodotto)

## Regole trasversali (da AGENTS.md)

- Niente monetaria in floating point: centesimi interi con validazione.
- Test con database temporanei; mai mutare `pos.sqlite`.
- Non alzare i ratchet di architettura per far stare il nuovo codice: estrarre moduli.
- Non committare `pos.sqlite`, WAL/SHM, backup, marker di restore/migrazione.
- La stampa resta lo stub di `src/printer.js` finché non è scelta una stampante.

## Baseline (da compilare dopo Fase 0)

- `npm test`: 132/132 passati, 0 falliti (~5,9 s)
- `npm run coverage`: 93,82% lines / 79,94% branches / 98,12% functions (gate 90/70/90 soddisfatto)
- Data baseline: 2026-12-11