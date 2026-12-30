import React, { useState, useEffect } from 'react';

export default function VistaOfficina({ supabase, officina, setOfficina, resi, onNuovoReso, onApriRma }) {
  const [pivaLogin, setPivaLogin] = useState('');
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

  // Rientro automatico se l'officina aveva già effettuato l'accesso su questo dispositivo
  useEffect(() => {
    const salvata = localStorage.getItem('autocar_officina');
    if (salvata && !officina) {
      try {
        setOfficina(JSON.parse(salvata));
      } catch (e) {}
    }
  }, []);

  async function accediConPiva(e) {
    e.preventDefault();
    setErrore('');
    const { data, error } = await supabase
      .from('officine')
      .select('*')
      .eq('partita_iva', pivaLogin.trim())
      .single();
    if (error || !data) {
      return setErrore('Partita IVA non trovata. Compila il modulo qui sotto per registrarti.');
    }
    localStorage.setItem('autocar_officina', JSON.stringify(data));
    setOfficina(data);
  }

  async function registraOfficina(e) {
    e.preventDefault();
    const { data, error } = await supabase
      .from('officine')
      .upsert(formReg, { onConflict: 'partita_iva' })
      .select()
      .single();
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
      <div className="max-w-xl mx-auto space-y-6">
        {errore && <div className="p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm font-medium">{errore}</div>}

        <form onSubmit={accediConPiva} className="bg-white p-6 rounded-xl shadow-md border-t-4 border-red-600 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Sei già registrato? Riapri le tue richieste</h2>
          <p className="text-xs text-gray-500">Inserisci la Partita IVA della tua officina per visualizzare lo storico resi o inserirne di nuovi.</p>
          <div className="flex gap-2">
            <input required placeholder="Inserisci Partita IVA..." className="flex-1 border border-gray-300 p-2.5 rounded-lg"
              value={pivaLogin} onChange={(e) => setPivaLogin(e.target.value)} />
            <button type="submit" className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2.5 rounded-lg">
              Entra
            </button>
          </div>
        </form>

        <form onSubmit={registraOfficina} className="bg-white p-6 rounded-xl shadow-md border-t-4 border-indigo-900 space-y-4">
          <h2 className="text-lg font-bold text-indigo-900">Prima volta? Registra la tua Officina</h2>
          <p className="text-xs text-gray-500">Compila l'anagrafica una sola volta per gestire i resi e il ritiro con corriere Autocar.</p>
          <input required placeholder="Ragione Sociale Officina *" className="w-full border border-gray-300 p-2.5 rounded-lg"
            value={formReg.ragione_sociale} onChange={(e) => setFormReg({ ...formReg, ragione_sociale: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Partita IVA *" className="border border-gray-300 p-2.5 rounded-lg"
              value={formReg.partita_iva} onChange={(e) => setFormReg({ ...formReg, partita_iva: e.target.value })} />
            <input required placeholder="Telefono *" className="border border-gray-300 p-2.5 rounded-lg"
              value={formReg.telefono} onChange={(e) => setFormReg({ ...formReg, telefono: e.target.value })} />
          </div>
          <input required type="email" placeholder="Email per notifiche RMA *" className="w-full border border-gray-300 p-2.5 rounded-lg"
            value={formReg.email} onChange={(e) => setFormReg({ ...formReg, email: e.target.value })} />
          <input required placeholder="Indirizzo completo per ritiro corriere *" className="w-full border border-gray-300 p-2.5 rounded-lg"
            value={formReg.indirizzo_ritiro} onChange={(e) => setFormReg({ ...formReg, indirizzo_ritiro: e.target.value })} />
          <input required placeholder="Nome Referente *" className="w-full border border-gray-300 p-2.5 rounded-lg"
            value={formReg.referente} onChange={(e) => setFormReg({ ...formReg, referente: e.target.value })} />
          <button type="submit" className="w-full bg-indigo-900 hover:bg-indigo-800 text-white font-bold py-3 rounded-lg shadow">
            Registra Officina e Accedi
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={inviaReso} className="lg:col-span-2 bg-white p-6 rounded-xl shadow-md border-t-4 border-indigo-900 space-y-4">
        <div className="flex justify-between items-center border-b pb-3">
          <div>
            <h2 className="text-lg font-bold text-indigo-900">Nuova Richiesta di Reso</h2>
            <p className="text-xs text-gray-500">Officina: <b>{officina.ragione_sociale}</b> (P.IVA {officina.partita_iva})</p>
          </div>
          <button type="button" onClick={esciOfficina} className="text-xs bg-gray-100 hover:bg-gray-200 text-red-600 font-semibold px-3 py-1.5 rounded">
            Esci / Cambia officina
          </button>
        </div>

        {errore && <div className="p-3 bg-red-100 text-red-700 rounded-lg text-sm font-medium">{errore}</div>}

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Codice Articolo *</label>
            <input required className="w-full border border-gray-300 p-2 rounded-lg" placeholder="Es. BOS-0986479"
              value={formReso.codice_articolo} onChange={(e) => setFormReso({ ...formReso, codice_articolo: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Numero DDT Acquisto *</label>
            <input required className="w-full border border-gray-300 p-2 rounded-lg" placeholder="Es. DDT-4512"
              value={formReso.numero_ddt} onChange={(e) => setFormReso({ ...formReso, numero_ddt: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Data DDT Acquisto *</label>
            <input required type="date" className="w-full border border-gray-300 p-2 rounded-lg"
              value={formReso.data_ddt} onChange={(e) => setFormReso({ ...formReso, data_ddt: e.target.value })} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">Tipologia di Reso *</label>
          <select className="w-full border border-gray-300 p-2.5 rounded-lg bg-gray-50 font-medium"
            value={formReso.tipo_reso} onChange={(e) => setFormReso({ ...formReso, tipo_reso: e.target.value })}>
            <option value="ERRORE_ORDINE">Errore Ordine / Ricambio non necessario</option>
            <option value="DIFETTOSO">Prodotto Difettoso / Garanzia</option>
          </select>
        </div>

        {formReso.tipo_reso === 'DIFETTOSO' && (
          <div className="bg-yellow-50 border border-yellow-300 p-4 rounded-xl space-y-3">
            <h3 className="text-sm font-bold text-yellow-900">Scheda Tecnica Obbligatoria (Prodotto Difettoso)</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <input required placeholder="Targa Veicolo *" className="border border-gray-300 p-2 rounded-lg bg-white uppercase"
                value={formReso.targa} onChange={(e) => setFormReso({ ...formReso, targa: e.target.value })} />
              <input required placeholder="Modello Auto *" className="border border-gray-300 p-2 rounded-lg bg-white"
                value={formReso.modello_veicolo} onChange={(e) => setFormReso({ ...formReso, modello_veicolo: e.target.value })} />
              <input required type="number" placeholder="Km Veicolo *" className="border border-gray-300 p-2 rounded-lg bg-white"
                value={formReso.km_veicolo} onChange={(e) => setFormReso({ ...formReso, km_veicolo: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Data Montaggio *</label>
                <input required type="date" className="w-full border border-gray-300 p-2 rounded-lg bg-white"
                  value={formReso.data_montaggio} onChange={(e) => setFormReso({ ...formReso, data_montaggio: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Data Smontaggio *</label>
                <input required type="date" className="w-full border border-gray-300 p-2 rounded-lg bg-white"
                  value={formReso.data_smontaggio} onChange={(e) => setFormReso({ ...formReso, data_smontaggio: e.target.value })} />
              </div>
            </div>
            <input required placeholder="Difetto Riscontrato *" className="w-full border border-gray-300 p-2 rounded-lg bg-white"
              value={formReso.difetto_riscontrato} onChange={(e) => setFormReso({ ...formReso, difetto_riscontrato: e.target.value })} />
            <textarea required rows={2} placeholder="Diagnosi effettuata e codici errore rilevati *" className="w-full border border-gray-300 p-2 rounded-lg bg-white"
              value={formReso.diagnosi} onChange={(e) => setFormReso({ ...formReso, diagnosi: e.target.value })} />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">Note / Giustificativo *</label>
          <textarea required rows={2} placeholder="Spiega dettagliatamente il motivo del reso..." className="w-full border border-gray-300 p-2 rounded-lg"
            value={formReso.note_giustificativo} onChange={(e) => setFormReso({ ...formReso, note_giustificativo: e.target.value })} />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">Allega Foto (Facoltativo)</label>
          <input type="file" multiple accept="image/*" onChange={(e) => setFiles(Array.from(e.target.files))} className="text-sm" />
        </div>

        <button disabled={invioInCorso} type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg shadow">
          {invioInCorso ? 'Invio in corso...' : 'Invia Richiesta di Reso'}
        </button>
      </form>

            <div className="bg-white p-5 rounded-xl shadow-md border-t-4 border-red-600 space-y-3">
        <h3 className="font-bold text-gray-900 border-b pb-2">Le tue richieste ({resi.length})</h3>
        {resi.length === 0 && <p className="text-xs text-gray-400">Nessun reso inserito finora.</p>}
        {resi.map((r) => (
          <div key={r.id} className="border border-gray-200 rounded-lg p-3 space-y-2 bg-gray-50">
            <div className="flex justify-between items-center">
              <span className="font-bold text-sm text-indigo-900">{r.codice_rma}</span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                r.stato === 'APPROVATO' ? 'bg-green-100 text-green-800' :
                r.stato === 'RIFIUTATO' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
              }`}>{r.stato}</span>
            </div>
            <p className="text-xs text-gray-600">Art: <b>{r.codice_articolo}</b> - DDT {r.numero_ddt} del {r.data_ddt}</p>
            {r.stato === 'APPROVATO' && (
              <button onClick={() => onApriRma(r)} className="w-full bg-indigo-900 hover:bg-indigo-800 text-white text-xs font-bold py-2 rounded-lg shadow">
                Stampa Autorizzazione Corriere
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
