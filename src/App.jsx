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
  const isStaffUrl = new URLSearchParams(window.location.search).get('staff') === 'autocar';
  const [autorizzatoStaff, setAutorizzatoStaff] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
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

  function verificaPassword(e) {
    e.preventDefault();
    if (passwordInput === 'autocar2026') {
      setAutorizzatoStaff(true);
    } else {
      alert('Password errata');
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 font-sans">
      <header className="bg-white border-b-4 border-red-600 shadow-sm px-6 py-3 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <img src="/logo.png.jpg" alt="Autocar Quattro Erre Group" style={{ height: '56px', width: 'auto' }} />
          <div className="border-l-2 border-gray-200 pl-4">
            <h1 className="font-bold text-lg text-gray-800">
              {isStaffUrl ? 'Area Riservata Operatori - Gestione Resi' : 'Portale Resi Officine B2B'}
            </h1>
            <p className="text-xs text-gray-500">Ritiro garantito con corriere Autocar</p>
          </div>
        </div>

        {isStaffUrl && autorizzatoStaff && (
          <div className="bg-red-600 text-white px-4 py-2 rounded-lg font-semibold text-sm">
            Notifiche nuovi resi: {notificheNonLette}
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 print:hidden">
        {isStaffUrl ? (
          !autorizzatoStaff ? (
            <form onSubmit={verificaPassword} className="bg-white p-6 rounded-xl shadow max-w-md mx-auto space-y-4 mt-10">
              <h2 className="text-xl font-bold text-indigo-900">Accesso Staff Autocar</h2>
              <p className="text-sm text-gray-600">Inserisci la password interna per gestire i resi.</p>
              <input
                type="password"
                required
                placeholder="Password operatore"
                className="w-full border p-2.5 rounded"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
              />
              <button type="submit" className="w-full bg-red-600 text-white font-bold py-2.5 rounded-lg">
                Entra nella Dashboard
              </button>
            </form>
          ) : (
            <VistaOperatore
              supabase={supabase}
              resi={resi}
              officine={officine}
              onAggiorna={caricaDati}
              onApriRma={setRmaSelezionato}
            />
          )
        ) : (
          <VistaOfficina
            supabase={supabase}
            officina={officinaCorrente}
            setOfficina={setOfficinaCorrente}
            resi={resi.filter((r) => r.officina_id === officinaCorrente?.id)}
            onNuovoReso={caricaDati}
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
