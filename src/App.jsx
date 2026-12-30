import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://supabase.co',
  'sb_publishable_ZhTDaEcDKd3uEuU8vKL6Bw_BdXnkpU3'
);

export default function App() {
  const [ruolo, setRuolo] = useState('OFFICINA');
  const [officinaCorrente, setOfficinaCorrente] = useState(null);
  const [resi, setResi] = useState([]);
  const [officine, setOfficine] = useState([]);
  const [rmaSelezionato, setRmaSelezionato] = useState(null);
  const [notificheNonLette, setNotificheNonLette] = useState(0);

  useEffect(() => {
    caricaDati();
    const channel = supabase
      .channel('nuovi-resi')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'resi' }, () => {
        caricaDati();
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, []);

  async function caricaDati() {
    const { data: listaResi } = await supabase
      .from('resi')
      .select('*, officine(*)')
      .order('created_at', { ascending: false });
    const { data: listaOfficine } = await supabase
      .from('officine')
      .select('*')
      .order('ragione_sociale');
    if (listaResi) {
      setResi(listaResi);
      setNotificheNonLette(listaResi.filter((r) => !r.letto_da_operatore).length);
    }
    if (listaOfficine) setOfficine(listaOfficine);
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans">
      <header className="bg-white border-b-4 border-red-600 shadow-sm px-6 py-3 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <img src="/logo.png.jpg" alt="Autocar Quattro Erre Group" className="h-14 w-auto object-contain" />
          <div className="hidden sm:block border-l-2 border-slate-200 pl-4">
            <h1 className="font-bold text-lg text-slate-800">Portale Gestione Resi B2B</h1>
            <p className="text-xs text-slate-500">Ritiro garantito con corriere Autocar</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setRuolo('OFFICINA')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition ${
              ruolo === 'OFFICINA' ? 'bg-indigo-900 text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            Area Officina
          </button>
          <button
            onClick={() => setRuolo('OPERATORE')}
            className={`relative px-4 py-2 rounded-lg font-semibold text-sm transition ${
              ruolo === 'OPERATORE' ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            Area Interna Autocar
            {notificheNonLette > 0 && (
              <span className="ml-2 bg-amber-400 text-slate-950 text-xs font-extrabold px-2 py-0.5 rounded-full">
                {notificheNonLette}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 print:hidden">
        {ruolo === 'OFFICINA' ? (
          <VistaOfficina
            officina={officinaCorrente}
            setOfficina={setOfficinaCorrente}
            resi={resi.filter((r) => r.officina_id === officinaCorrente?.id)}
            onNuovoReso={caricaDati}
            onApriRma={setRmaSelezionato}
          />
        ) : (
          <VistaOperatore
            resi={resi}
            officine={officine}
            onAggiorna={caricaDati}
            onApriRma={setRmaSelezionato}
          />
        )}
      </main>

      {rmaSelezionato && (
        <FoglioRMA reso={rmaSelezionato} onChiudi={() => setRmaSelezionato(null)} />
      )}
    </div>
  );
}

function VistaOfficina({ officina, setOfficina, resi, onNuovoReso, onApriRma }) {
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
