import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import VistaOfficina from './VistaOfficina.jsx';
import VistaOperatore from './VistaOperatore.jsx';
import FoglioRMA from './FoglioRMA.jsx';

const supabase = createClient(
  'https://' + 'cpangkzkcomcmaihjgkq' + '.supabase.co',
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
            supabase={supabase}
            officina={officinaCorrente}
            setOfficina={setOfficinaCorrente}
            resi={resi.filter((r) => r.officina_id === officinaCorrente?.id)}
            onNuovoReso={caricaDati}
            onApriRma={setRmaSelezionato}
          />
        ) : (
          <VistaOperatore
            supabase={supabase}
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
