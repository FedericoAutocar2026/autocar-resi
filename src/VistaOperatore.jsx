import React, { useState } from 'react';

export default function VistaOperatore({ supabase, resi, officine, onAggiorna, onApriRma }) {
  const [tab, setTab] = useState('RESI');
  const [ricerca, setRicerca] = useState('');
  const [selezionati, setSelezionati] = useState([]);
  const [penali, setPenali] = useState({});
  const [risposte, setRisposte] = useState({});

  const nonLetti = resi.filter((r) => !r.letto_da_operatore);

  function toggleSelezione(id) {
    setSelezionati((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }

  async function segnaLetto(id) {
    await supabase.from('resi').update({ letto_da_operatore: true }).eq('id', id);
    onAggiorna();
  }

  async function gestisciReso(r, nuovoStato) {
    const importo = Number(penali[r.id] ?? r.penale_importo ?? 0);
    const notaRisposta = risposte[r.id] ?? r.risposta_operatore ?? (nuovoStato === 'APPROVATO' ? 'Reso autorizzato al rientro' : 'Reso non accettato');

    await supabase.from('resi').update({
      stato: nuovoStato,
      penale_importo: importo,
      risposta_operatore: notaRisposta,
      letto_da_operatore: true,
      letto_da_cliente: false
    }).eq('id', r.id);

    if (r.officine?.email) {
      const oggetto = encodeURIComponent(`Aggiornamento Pratica Reso ${r.codice_rma} - ${nuovoStato}`);
      const corpo = encodeURIComponent(
        `Gentile ${r.officine.ragione_sociale},\n\n` +
        `La vostra richiesta di reso ${r.codice_rma} (Art. ${r.codice_articolo}) e stata aggiornata.\n` +
        `Esito: ${nuovoStato}\n` +
        `Note Autocar: ${notaRisposta}\n` +
        (importo > 0 ? `Penale applicata: Euro ${importo.toFixed(2)}\n` : '') +
        `\nAccedete al portale resi per scaricare e stampare il documento di autorizzazione per il corriere.\n\nCordiali saluti,\nAutocar Quattro Erre Group`
      );
      window.open(`mailto:${r.officine.email}?subject=${oggetto}&body=${corpo}`, '_blank');
    }

    onAggiorna();
  }

  async function azioneMultipla(nuovoStato) {
    if (selezionati.length === 0) return alert('Seleziona almeno una riga con la spunta.');
    for (const id of selezionati) {
      const r = resi.find((item) => item.id === id);
      if (r) await gestisciReso(r, nuovoStato);
    }
    setSelezionati([]);
  }
  const resiFiltrati = resi.filter((r) =>
    r.codice_rma.toLowerCase().includes(ricerca.toLowerCase()) ||
    r.codice_articolo.toLowerCase().includes(ricerca.toLowerCase()) ||
    (r.officine?.ragione_sociale || '').toLowerCase().includes(ricerca.toLowerCase())
  );

  return (
    <div>
      {nonLetti.length > 0 && (
        <div className="notif-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <b style={{ color: '#92400e' }}>Nuove richieste da verificare ({nonLetti.length})</b>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {nonLetti.map((n) => (
              <span key={n.id} style={{ background: '#fff', border: '1px solid #fcd34d', padding: '4px 10px', borderRadius: '6px', fontSize: '12px' }}>
                <b>{n.codice_rma}</b> - {n.officine?.ragione_sociale} (€ {Number(n.valore_riga || 0).toFixed(2)}){' '}
                <button type="button" onClick={() => segnaLetto(n.id)} style={{ marginLeft: '6px', background: 'none', border: 'none', color: '#1e1b4b', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}>
                  Segna letto
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div className="tabs" style={{ marginBottom: 0 }}>
          <button type="button" onClick={() => setTab('RESI')} className={`tab-btn ${tab === 'RESI' ? 'active' : ''}`}>
            Elenco Resi ({resi.length})
          </button>
          <button type="button" onClick={() => setTab('OFFICINE')} className={`tab-btn ${tab === 'OFFICINE' ? 'active' : ''}`}>
            Officine Iscritte ({officine.length})
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {selezionati.length > 0 && (
            <>
              <button type="button" onClick={() => azioneMultipla('APPROVATO')} className="btn btn-green btn-sm">Approva selezionati ({selezionati.length})</button>
              <button type="button" onClick={() => azioneMultipla('RIFIUTATO')} className="btn btn-sm">Rifiuta selezionati ({selezionati.length})</button>
            </>
          )}
          <input placeholder="Cerca RMA, articolo, officina..." style={{ width: '240px', marginBottom: 0 }} value={ricerca} onChange={(e) => setRicerca(e.target.value)} />
        </div>
      </div>

      {tab === 'RESI' ? (
        <div className="card card-red" style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th style={{ width: '36px' }}></th>
                <th>RMA / Data</th>
                <th>Officina</th>
                <th>Articolo / Valore</th>
                <th>Dettagli & Note</th>
                <th>Giustificazione Risposta & Penale (€)</th>
                <th>Azioni</th>
              </tr>
            </thead>
            <tbody>
              {resiFiltrati.map((r) => (
                <tr key={r.id} style={{ background: !r.letto_da_operatore ? '#fffbeb' : undefined }}>
                  <td>
                    <input type="checkbox" checked={selezionati.includes(r.id)} onChange={() => toggleSelezione(r.id)} />
                  </td>
                  <td>
                    <b>{r.codice_rma}</b><br />
                    <small>{new Date(r.created_at).toLocaleDateString('it-IT')}</small><br />
                    <span className={`badge ${r.stato === 'APPROVATO' ? 'badge-ok' : r.stato === 'RIFIUTATO' ? 'badge-no' : 'badge-wait'}`}>{r.stato}</span>
                  </td>
                  <td>
                    <b>{r.officine?.ragione_sociale}</b><br />
                    <small>{r.officine?.indirizzo_ritiro}</small><br />
                    <small>{r.officine?.email}</small>
                  </td>
                  <td>
                    <b>{r.codice_articolo}</b><br />
                    <span style={{ color: '#1e1b4b', fontWeight: 700 }}>Valore: € {Number(r.valore_riga || 0).toFixed(2)}</span><br />
                    <small>DDT {r.numero_ddt} del {r.data_ddt}</small>
                  </td>
                  <td style={{ maxWidth: '240px' }}>
                    <b>{r.tipo_reso}</b>: {r.note_giustificativo}
                    {r.tipo_reso === 'DIFETTOSO' && (
                      <div style={{ fontSize: '11px', background: '#fefce8', padding: '4px', marginTop: '4px', borderRadius: '4px' }}>
                        {r.modello_veicolo} ({r.targa}) - {r.km_veicolo}km | Diagnosi: {r.diagnosi}
                      </div>
                    )}
                    {r.foto_urls?.length > 0 && (
                      <div>{r.foto_urls.map((u, i) => <a key={i} href={u} target="_blank" rel="noreferrer" style={{ fontSize: '11px', marginRight: '6px' }}>Foto {i + 1}</a>)}</div>
                    )}
                  </td>
                  <td style={{ minWidth: '210px' }}>
                    <input
                      placeholder="Giustificazione / risposta..."
                      style={{ marginBottom: '6px', fontSize: '12px', padding: '6px 8px' }}
                      value={risposte[r.id] ?? r.risposta_operatore ?? ''}
                      onChange={(e) => setRisposte({ ...risposte, [r.id]: e.target.value })}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <small><b>Penale €:</b></small>
                      <input
                        type="number" step="0.01" placeholder="0.00"
                        style={{ width: '90px', marginBottom: 0, fontSize: '12px', padding: '5px 8px' }}
                        value={penali[r.id] ?? r.penale_importo ?? ''}
                        onChange={(e) => setPenali({ ...penali, [r.id]: e.target.value })}
                      />
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      <button type="button" onClick={() => gestisciReso(r, 'APPROVATO')} className="btn btn-green btn-sm">Approva & Mail</button>
                      <button type="button" onClick={() => gestisciReso(r, 'RIFIUTATO')} className="btn btn-sm">Rifiuta & Mail</button>
                      <button type="button" onClick={() => onApriRma(r)} className="btn btn-navy btn-sm">Foglio RMA</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <h2>Anagrafica Officine Registrate</h2>
          <table>
            <thead>
              <tr>
                <th>Ragione Sociale</th>
                <th>Partita IVA</th>
                <th>Indirizzo Ritiro</th>
                <th>Contatti</th>
                <th>Resi Totali</th>
              </tr>
            </thead>
            <tbody>
              {officine.map((o) => (
                <tr key={o.id}>
                  <td><b>{o.ragione_sociale}</b></td>
                  <td>{o.partita_iva}</td>
                  <td>{o.indirizzo_ritiro}</td>
                  <td>{o.email} • {o.telefono}</td>
                  <td><b>{resi.filter((r) => r.officina_id === o.id).length}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
