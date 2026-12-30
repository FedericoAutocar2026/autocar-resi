import React, { useState } from 'react';

export default function VistaOfficina({ supabase, officina, setOfficina, resi, onNuovoReso, onApriRma }) {
  const [formReg, setFormReg] = useState({
    ragione_sociale: '', partita_iva: '', email: '', telefono: '', indirizzo_ritiro: '', referente: ''
  });
  const [formReso, setFormReso] = useState({
    codice_articolo: '', numero_ddt: '', data_ddt: '', tipo_reso: 'ERRORE_ORDINE',
    note_giustificativo: '', targa: '', modello_veicolo: '', km_veicolo: '',
    data_montaggio: '', data_smontaggio: '', difetto_riscontrato: '', diagnosi: ''
  });
  const [files, setFiles] = useState([]);
  const [errore, setErrore] = useState('');
  const [invioInCorso, setInvioInCorso] = useState(false);

  async function registraOfficina(e) {
    e.preventDefault();
    const { data, error } = await supabase
      .from('officine')
      .upsert(formReg, { onConflict: 'partita_iva' })
      .select()
      .single();
    if (error) return setErrore('Errore registrazione: ' + error.message);
    setOfficina(data);
    setErrore('');
  }

  async function inviaReso(e) {
    e.preventDefault();
    setErrore('');
    if (!formReso.codice_articolo || !formReso.numero_ddt || !formReso.data_ddt || !formReso.note_giustificativo) {
      return setErrore('Compila tutti i campi obbligatori del ricambio e del DDT.');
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
      codice_articolo: '', numero_ddt: '', data_ddt: '', tipo_reso: 'ERRORE_ORDINE',
      note_giustificativo: '', targa: '', modello_veicolo: '', km_veicolo: '',
      data_montaggio: '', data_smontaggio: '', difetto_riscontrato: '', diagnosi: ''
    });
    setFiles([]);
    onNuovoReso();
  }
  if (!officina) {
    return (
      <form onSubmit={registraOfficina} className="bg-white p-6 rounded-xl shadow max-w-xl mx-auto space-y-4">
        <h2 className="text-xl font-bold text-indigo-950">Registrazione / Accesso Officina</h2>
        <p className="text-sm text-slate-600">Inserisci i dati della tua officina per gestire i resi e prenotare il ritiro.</p>
        {errore && <div className="p-3 bg-red-100 text-red-700 rounded text-sm">{errore}</div>}
        <input required placeholder="Ragione Sociale Officina *" className="w-full border p-2.5 rounded"
          value={formReg.ragione_sociale} onChange={(e) => setFormReg({ ...formReg, ragione_sociale: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <input required placeholder="Partita IVA *" className="border p-2.5 rounded"
            value={formReg.partita_iva} onChange={(e) => setFormReg({ ...formReg, partita_iva: e.target.value })} />
          <input required placeholder="Telefono *" className="border p-2.5 rounded"
            value={formReg.telefono} onChange={(e) => setFormReg({ ...formReg, telefono: e.target.value })} />
        </div>
        <input required type="email" placeholder="Email per notifiche RMA *" className="w-full border p-2.5 rounded"
          value={formReg.email} onChange={(e) => setFormReg({ ...formReg, email: e.target.value })} />
        <input required placeholder="Indirizzo completo per ritiro corriere *" className="w-full border p-2.5 rounded"
          value={formReg.indirizzo_ritiro} onChange={(e) => setFormReg({ ...formReg, indirizzo_ritiro: e.target.value })} />
        <input required placeholder="Nome Referente *" className="w-full border p-2.5 rounded"
          value={formReg.referente} onChange={(e) => setFormReg({ ...formReg, referente: e.target.value })} />
        <button type="submit" className="w-full bg-indigo-900 hover:bg-indigo-800 text-white font-bold py-3 rounded-lg">
          Accedi al Portale Resi
        </button>
      </form>
    );
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={inviaReso} className="lg:col-span-2 bg-white p-6 rounded-xl shadow space-y-4">
        <div className="flex justify-between items-center border-b pb-3">
          <div>
            <h2 className="text-lg font-bold text-indigo-950">Nuova Richiesta di Reso</h2>
            <p className="text-xs text-slate-500">Officina: {officina.ragione_sociale} (P.IVA {officina.partita_iva})</p>
          </div>
          <button type="button" onClick={() => setOfficina(null)} className="text-xs text-red-600 underline">Cambia officina</button>
        </div>

        {errore && <div className="p-3 bg-red-100 text-red-700 rounded text-sm font-medium">{errore}</div>}

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold mb-1">Codice Articolo *</label>
            <input required className="w-full border p-2 rounded" placeholder="Es. BOS-0986479"
              value={formReso.codice_articolo} onChange={(e) => setFormReso({ ...formReso, codice_articolo: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Numero DDT Acquisto *</label>
            <input required className="w-full border p-2 rounded" placeholder="Es. DDT-4512"
              value={formReso.numero_ddt} onChange={(e) => setFormReso({ ...formReso, numero_ddt: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Data DDT Acquisto *</label>
            <input required type="date" className="w-full border p-2 rounded"
              value={formReso.data_ddt} onChange={(e) => setFormReso({ ...formReso, data_ddt: e.target.value })} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Tipologia di Reso *</label>
          <select className="w-full border p-2.5 rounded bg-slate-50 font-medium"
            value={formReso.tipo_reso} onChange={(e) => setFormReso({ ...formReso, tipo_reso: e.target.value })}>
            <option value="ERRORE_ORDINE">Errore Ordine / Ricambio non necessario</option>
            <option value="DIFETTOSO">Prodotto Difettoso / Garanzia</option>
          </select>
        </div>

        {formReso.tipo_reso === 'DIFETTOSO' && (
          <div className="bg-amber-50 border border-amber-300 p-4 rounded-lg space-y-3">
            <h3 className="text-sm font-bold text-amber-900">Scheda Tecnica Obbligatoria (Prodotto Difettoso)</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <input required placeholder="Targa Veicolo *" className="border p-2 rounded bg-white uppercase"
                value={formReso.targa} onChange={(e) => setFormReso({ ...formReso, targa: e.target.value })} />
              <input required placeholder="Modello Auto *" className="border p-2 rounded bg-white"
                value={formReso.modello_veicolo} onChange={(e) => setFormReso({ ...formReso, modello_veicolo: e.target.value })} />
              <input required type="number" placeholder="Km Veicolo *" className="border p-2 rounded bg-white"
                value={formReso.km_veicolo} onChange={(e) => setFormReso({ ...formReso, km_veicolo: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Data Montaggio *</label>
                <input required type="date" className="w-full border p-2 rounded bg-white"
                  value={formReso.data_montaggio} onChange={(e) => setFormReso({ ...formReso, data_montaggio: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Data Smontaggio *</label>
                <input required type="date" className="w-full border p-2 rounded bg-white"
                  value={formReso.data_smontaggio} onChange={(e) => setFormReso({ ...formReso, data_smontaggio: e.target.value })} />
              </div>
            </div>
            <input required placeholder="Difetto Riscontrato *" className="w-full border p-2 rounded bg-white"
              value={formReso.difetto_riscontrato} onChange={(e) => setFormReso({ ...formReso, difetto_riscontrato: e.target.value })} />
            <textarea required rows={2} placeholder="Diagnosi effettuata e codici errore rilevati *" className="w-full border p-2 rounded bg-white"
              value={formReso.diagnosi} onChange={(e) => setFormReso({ ...formReso, diagnosi: e.target.value })} />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold mb-1">Note / Giustificativo *</label>
          <textarea required rows={2} placeholder="Spiega dettagliatamente il motivo del reso..." className="w-full border p-2 rounded"
            value={formReso.note_giustificativo} onChange={(e) => setFormReso({ ...formReso, note_giustificativo: e.target.value })} />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Allega Foto (Facoltativo)</label>
          <input type="file" multiple accept="image/*" onChange={(e) => setFiles(Array.from(e.target.files))} className="text-sm" />
        </div>

        <button disabled={invioInCorso} type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg">
          {invioInCorso ? 'Invio in corso...' : 'Invia Richiesta di Reso'}
        </button>
      </form>

      <div className="bg-white p-5 rounded-xl shadow space-y-3">
        <h3 className="font-bold text-indigo-950 border-b pb-2">Le tue richieste ({resi.length})</h3>
        {resi.map((r) => (
          <div key={r.id} className="border rounded-lg p-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-bold text-sm">{r.codice_rma}</span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                r.stato === 'APPROVATO' ? 'bg-green-100 text-green-800' :
                r.stato === 'RIFIUTATO' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
              }`}>{r.stato}</span>
            </div>
            <p className="text-xs text-slate-600">Art: <b>{r.codice_articolo}</b> - DDT {r.numero_ddt} del {r.data_ddt}</p>
            {r.stato === 'APPROVATO' && (
              <button onClick={() => onApriRma(r)} className="w-full bg-indigo-900 text-white text-xs font-bold py-2 rounded">
                Stampa Autorizzazione Corriere
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
