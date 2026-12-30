import React, { useState, useEffect } from 'react';

export default function VistaOfficina({ supabase, officina, setOfficina, resi, onNuovoReso, onApriRma }) {
  const [tab, setTab] = useState('NUOVO');
  const [pivaLogin, setPivaLogin] = useState('');
  const [formReg, setFormReg] = useState({
    ragione_sociale: '', partita_iva: '', email: '', telefono: '', indirizzo_ritiro: '', referente: ''
  });
  const [formReso, setFormReso] = useState({
    codice_articolo: '', valore_riga: '', numero_ddt: '', data_ddt: '', tipo_reso: 'ERRORE_ORDINE',
    note_giustificativo: '', targa: '', modello_veicolo: '', km_veicolo: '',
    data_montaggio: '', data_smontaggio: '', difetto_riscontrato: '', diagnosi: ''
  });
  const [files, setFiles] = useState([]);
  const [errore, setErrore] = useState('');
  const [invioInCorso, setInvioInCorso] = useState(false);

  useEffect(() => {
    const salvata = localStorage.getItem('autocar_officina');
    if (salvata && !officina) {
      try { setOfficina(JSON.parse(salvata)); } catch (e) {}
    }
  }, []);

  const aggiornamentiNonLetti = resi.filter((r) => !r.letto_da_cliente && r.stato !== 'IN_ATTESA');

  async function segnaLettiCliente() {
    if (!officina) return;
    await supabase.from('resi').update({ letto_da_cliente: true }).eq('officina_id', officina.id);
    onNuovoReso();
  }

  async function accediConPiva(e) {
    e.preventDefault();
    setErrore('');
    const { data, error } = await supabase.from('officine').select('*').eq('partita_iva', pivaLogin.trim()).single();
    if (error || !data) return setErrore('Partita IVA non trovata. Compila il modulo sotto per registrarti.');
    localStorage.setItem('autocar_officina', JSON.stringify(data));
    setOfficina(data);
  }

  async function registraOfficina(e) {
    e.preventDefault();
    const { data, error } = await supabase.from('officine').upsert(formReg, { onConflict: 'partita_iva' }).select().single();
    if (error) return setErrore('Errore registrazione: ' + error.message);
    localStorage.setItem('autocar_officina', JSON.stringify(data));
    setOfficina(data);
    setErrore('');
  }

  function esciOfficina() {
    localStorage.removeItem('autocar_officina');
    setOfficina(null);
  }

  async function inviaReso(e) {
    e.preventDefault();
    setErrore('');
    if (!formReso.codice_articolo || !formReso.valore_riga || !formReso.numero_ddt || !formReso.data_ddt || !formReso.note_giustificativo) {
      return setErrore('Compila tutti i campi obbligatori inclusi Valore Riga e DDT.');
    }
    if (formReso.tipo_reso === 'DIFETTOSO') {
      const { targa, modello_veicolo, km_veicolo, data_montaggio, data_smontaggio, difetto_riscontrato, diagnosi } = formReso;
      if (!targa || !modello_veicolo || !km_veicolo || !data_montaggio || !data_smontaggio || !difetto_riscontrato || !diagnosi) {
        return setErrore('Per i resi difettosi tutti i dati tecnici del veicolo e la diagnosi sono obbligatori.');
      }
    }
    setInvioInCorso(true);
    let fotoUrls = [];
    for (const file of files) {
      const nomeFile = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      const { data: uploadData } = await supabase.storage.from('foto-resi').upload(nomeFile, file);
      if (uploadData) {
        const { data: pub } = supabase.storage.from('foto-resi').getPublicUrl(nomeFile);
        fotoUrls.push(pub.publicUrl);
      }
    }
    const codiceRma = `RMA-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const payload = {
      ...formReso,
      valore_riga: Number(formReso.valore_riga),
      codice_rma: codiceRma,
      officina_id: officina.id,
      km_veicolo: formReso.tipo_reso === 'DIFETTOSO' ? Number(formReso.km_veicolo) : null,
      data_montaggio: formReso.tipo_reso === 'DIFETTOSO' ? formReso.data_montaggio : null,
      data_smontaggio: formReso.tipo_reso === 'DIFETTOSO' ? formReso.data_smontaggio : null,
      foto_urls: fotoUrls
    };
    const { error } = await supabase.from('resi').insert(payload);
    setInvioInCorso(false);
    if (error) return setErrore('Errore invio richiesta: ' + error.message);
    alert(`Richiesta ${codiceRma} inviata con successo!`);
    setFormReso({
      codice_articolo: '', valore_riga: '', numero_ddt: '', data_ddt: '', tipo_reso: 'ERRORE_ORDINE',
      note_giustificativo: '', targa: '', modello_veicolo: '', km_veicolo: '',
      data_montaggio: '', data_smontaggio: '', difetto_riscontrato: '', diagnosi: ''
    });
    setFiles([]);
    onNuovoReso();
    setTab('ELENCO');
  }
  if (!officina) {
    return (
      <div style={{ maxWidth: '580px', margin: '0 auto' }}>
        {errore && <div className="err-box">{errore}</div>}
        <form onSubmit={accediConPiva} className="card card-red">
          <h2>Sei già registrato? Riapri le tue richieste</h2>
          <p>Inserisci la Partita IVA della tua officina per vedere gli aggiornamenti RMA o inserire un nuovo reso.</p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input required placeholder="Inserisci Partita IVA..." value={pivaLogin} onChange={(e) => setPivaLogin(e.target.value)} />
            <button type="submit" className="btn">Entra</button>
          </div>
        </form>

        <form onSubmit={registraOfficina} className="card">
          <h2>Prima volta? Registra la tua Officina</h2>
          <p>Compila l'anagrafica una sola volta per gestire i resi e il ritiro con corriere Autocar.</p>
          <input required placeholder="Ragione Sociale Officina *" value={formReg.ragione_sociale} onChange={(e) => setFormReg({ ...formReg, ragione_sociale: e.target.value })} />
          <div className="grid-2">
            <input required placeholder="Partita IVA *" value={formReg.partita_iva} onChange={(e) => setFormReg({ ...formReg, partita_iva: e.target.value })} />
            <input required placeholder="Telefono *" value={formReg.telefono} onChange={(e) => setFormReg({ ...formReg, telefono: e.target.value })} />
          </div>
          <input required type="email" placeholder="Email per notifiche RMA *" value={formReg.email} onChange={(e) => setFormReg({ ...formReg, email: e.target.value })} />
          <input required placeholder="Indirizzo completo per ritiro corriere *" value={formReg.indirizzo_ritiro} onChange={(e) => setFormReg({ ...formReg, indirizzo_ritiro: e.target.value })} />
          <input required placeholder="Nome Referente *" value={formReg.referente} onChange={(e) => setFormReg({ ...formReg, referente: e.target.value })} />
          <button type="submit" className="btn btn-navy" style={{ width: '100%', marginTop: '8px' }}>Registra Officina e Accedi</button>
        </form>
      </div>
    );
  }

  return (
    <div>
      {aggiornamentiNonLetti.length > 0 && (
        <div className="notif-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <b>Aggiornamenti sulle tue richieste ({aggiornamentiNonLetti.length}):</b>{' '}
            {aggiornamentiNonLetti.map((r) => `${r.codice_rma} (${r.stato})`).join(', ')}
          </div>
          <button type="button" onClick={() => { segnaLettiCliente(); setTab('ELENCO'); }} className="btn btn-navy btn-sm">
            Vedi dettagli e segna come letto
          </button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
        <div className="tabs" style={{ marginBottom: 0 }}>
          <button type="button" onClick={() => setTab('NUOVO')} className={`tab-btn ${tab === 'NUOVO' ? 'active' : ''}`}>
            + Nuova Richiesta Reso
          </button>
          <button type="button" onClick={() => { setTab('ELENCO'); segnaLettiCliente(); }} className={`tab-btn ${tab === 'ELENCO' ? 'active' : ''}`}>
            Le mie Richieste RMA ({resi.length})
          </button>
        </div>
        <div style={{ fontSize: '13px' }}>
          Officina: <b>{officina.ragione_sociale}</b> ({officina.partita_iva}){' '}
          <button type="button" onClick={esciOfficina} className="btn btn-gray btn-sm" style={{ marginLeft: '8px' }}>Esci</button>
        </div>
      </div>

      {tab === 'NUOVO' ? (
        <form onSubmit={inviaReso} className="card">
          <h2>Compila Modulo Richiesta di Reso</h2>
          {errore && <div className="err-box">{errore}</div>}

          <div className="grid-2">
            <div>
              <label>Codice Articolo *</label>
              <input required placeholder="Es. BOS-0986479" value={formReso.codice_articolo} onChange={(e) => setFormReso({ ...formReso, codice_articolo: e.target.value })} />
            </div>
            <div>
              <label>Valore Riga (€ imponibile) *</label>
              <input required type="number" step="0.01" placeholder="Es. 85.50" value={formReso.valore_riga} onChange={(e) => setFormReso({ ...formReso, valore_riga: e.target.value })} />
            </div>
          </div>

          <div className="grid-3">
            <div>
              <label>Numero DDT Acquisto *</label>
              <input required placeholder="Es. DDT-4512" value={formReso.numero_ddt} onChange={(e) => setFormReso({ ...formReso, numero_ddt: e.target.value })} />
            </div>
            <div>
              <label>Data DDT Acquisto *</label>
              <input required type="date" value={formReso.data_ddt} onChange={(e) => setFormReso({ ...formReso, data_ddt: e.target.value })} />
            </div>
            <div>
              <label>Tipologia di Reso *</label>
              <select value={formReso.tipo_reso} onChange={(e) => setFormReso({ ...formReso, tipo_reso: e.target.value })}>
                <option value="ERRORE_ORDINE">Errore Ordine / Non necessario</option>
                <option value="DIFETTOSO">Prodotto Difettoso / Garanzia</option>
              </select>
            </div>
          </div>

          {formReso.tipo_reso === 'DIFETTOSO' && (
            <div className="tech-box">
              <h3 style={{ color: '#854d0e', fontSize: '14px' }}>Scheda Tecnica Obbligatoria (Prodotto Difettoso)</h3>
              <div className="grid-3">
                <input required placeholder="Targa Veicolo *" value={formReso.targa} onChange={(e) => setFormReso({ ...formReso, targa: e.target.value.toUpperCase() })} />
                <input required placeholder="Modello Auto *" value={formReso.modello_veicolo} onChange={(e) => setFormReso({ ...formReso, modello_veicolo: e.target.value })} />
                <input required type="number" placeholder="Km Veicolo *" value={formReso.km_veicolo} onChange={(e) => setFormReso({ ...formReso, km_veicolo: e.target.value })} />
              </div>
              <div className="grid-2">
                <div>
                  <label>Data Montaggio *</label>
                  <input required type="date" value={formReso.data_montaggio} onChange={(e) => setFormReso({ ...formReso, data_montaggio: e.target.value })} />
                </div>
                <div>
                  <label>Data Smontaggio *</label>
                  <input required type="date" value={formReso.data_smontaggio} onChange={(e) => setFormReso({ ...formReso, data_smontaggio: e.target.value })} />
                </div>
              </div>
              <input required placeholder="Difetto Riscontrato *" style={{ marginTop: '8px' }} value={formReso.difetto_riscontrato} onChange={(e) => setFormReso({ ...formReso, difetto_riscontrato: e.target.value })} />
              <textarea required rows={2} placeholder="Diagnosi effettuata e codici errore rilevati *" style={{ marginTop: '8px' }} value={formReso.diagnosi} onChange={(e) => setFormReso({ ...formReso, diagnosi: e.target.value })} />
            </div>
          )}

          <div>
            <label>Note / Giustificativo *</label>
            <textarea required rows={2} placeholder="Spiega dettagliatamente il motivo del reso..." value={formReso.note_giustificativo} onChange={(e) => setFormReso({ ...formReso, note_giustificativo: e.target.value })} />
          </div>

          <div style={{ margin: '10px 0 16px 0' }}>
            <label>Allega Foto (Facoltativo)</label>
            <input type="file" multiple accept="image/*" onChange={(e) => setFiles(Array.from(e.target.files))} />
          </div>

          <button disabled={invioInCorso} type="submit" className="btn" style={{ width: '100%' }}>
            {invioInCorso ? 'Invio in corso...' : 'Invia Richiesta di Reso'}
          </button>
        </form>
      ) : (
        <div className="card card-red">
          <h2>Storico Richieste RMA e Aggiornamenti</h2>
          {resi.length === 0 ? <p>Nessuna richiesta inserita.</p> : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Codice RMA</th>
                    <th>Articolo / Valore</th>
                    <th>DDT</th>
                    <th>Stato</th>
                    <th>Risposta Autocar / Penale</th>
                    <th>Documento</th>
                  </tr>
                </thead>
                <tbody>
                  {resi.map((r) => (
                    <tr key={r.id}>
                      <td><b>{r.codice_rma}</b><br /><small>{new Date(r.created_at).toLocaleDateString('it-IT')}</small></td>
                      <td><b>{r.codice_articolo}</b><br />€ {Number(r.valore_riga || 0).toFixed(2)}</td>
                      <td>{r.numero_ddt}<br /><small>{r.data_ddt}</small></td>
                      <td>
                        <span className={`badge ${r.stato === 'APPROVATO' ? 'badge-ok' : r.stato === 'RIFIUTATO' ? 'badge-no' : 'badge-wait'}`}>
                          {r.stato}
                        </span>
                      </td>
                      <td>
                        {r.risposta_operatore ? <span>{r.risposta_operatore}</span> : <small style={{ color: '#94a3b8' }}>In valutazione</small>}
                        {Number(r.penale_importo) > 0 && <div style={{ color: '#dc2626', fontWeight: 700 }}>Penale: € {Number(r.penale_importo).toFixed(2)}</div>}
                      </td>
                      <td>
                        {r.stato === 'APPROVATO' && (
                          <button type="button" onClick={() => onApriRma(r)} className="btn btn-navy btn-sm">Stampa RMA</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
