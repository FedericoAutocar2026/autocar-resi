import React, { useState } from 'react';

export default function VistaOperatore({ supabase, resi, officine, onAggiorna, onApriRma }) {
  const [tab, setTab] = useState('RESI');
  const [ricerca, setRicerca] = useState('');
  const [penali, setPenali] = useState({});

  async function gestisciReso(id, nuovoStato) {
    const importo = Number(penali[id] || 0);
    await supabase.from('resi').update({
      stato: nuovoStato,
      penale_importo: importo,
      letto_da_operatore: true
    }).eq('id', id);
    onAggiorna();
  }

  const resiFiltrati = resi.filter((r) =>
    r.codice_rma.toLowerCase().includes(ricerca.toLowerCase()) ||
    r.codice_articolo.toLowerCase().includes(ricerca.toLowerCase()) ||
    (r.officine?.ragione_sociale || '').toLowerCase().includes(ricerca.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-white p-4 rounded-xl shadow">
        <div className="flex gap-2">
          <button onClick={() => setTab('RESI')} className={`px-4 py-2 rounded-lg text-sm font-bold ${tab === 'RESI' ? 'bg-indigo-900 text-white' : 'bg-slate-100'}`}>
            Gestione Resi ({resi.length})
          </button>
          <button onClick={() => setTab('OFFICINE')} className={`px-4 py-2 rounded-lg text-sm font-bold ${tab === 'OFFICINE' ? 'bg-indigo-900 text-white' : 'bg-slate-100'}`}>
            Anagrafica Officine ({officine.length})
          </button>
        </div>
        <input placeholder="Cerca RMA, articolo o officina..." className="border p-2 rounded-lg text-sm w-64"
          value={ricerca} onChange={(e) => setRicerca(e.target.value)} />
      </div>

      {tab === 'RESI' ? (
        <div className="space-y-3">
          {resiFiltrati.map((r) => (
            <div key={r.id} className="bg-white p-5 rounded-xl shadow border-l-4 border-indigo-900 flex flex-wrap justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-indigo-950">{r.codice_rma}</span>
                  <span className="text-xs bg-slate-200 px-2 py-0.5 rounded font-semibold">{r.tipo_reso}</span>
                  <span className="text-xs font-bold text-red-600">{r.stato}</span>
                </div>
                <p className="text-sm font-bold">{r.officine?.ragione_sociale} - Ritiro: {r.officine?.indirizzo_ritiro}</p>
                <p className="text-xs text-slate-600">Articolo: <b>{r.codice_articolo}</b> | DDT: <b>{r.numero_ddt}</b> del <b>{r.data_ddt}</b></p>
                <p className="text-xs text-slate-700 bg-slate-50 p-2 rounded"><b>Note:</b> {r.note_giustificativo}</p>
                {r.tipo_reso === 'DIFETTOSO' && (
                  <p className="text-xs text-amber-900 bg-amber-50 p-2 rounded">
                    <b>Veicolo:</b> {r.modello_veicolo} ({r.targa}) - {r.km_veicolo} km | Mont: {r.data_montaggio} / Smont: {r.data_smontaggio} | <b>Diagnosi:</b> {r.diagnosi}
                  </p>
                )}
                {r.foto_urls?.length > 0 && (
                  <div className="flex gap-2 pt-1">
                    {r.foto_urls.map((url, idx) => (
                      <a key={idx} href={url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline">Foto {idx + 1}</a>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between items-end gap-2">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold">Penale (Euro):</label>
                  <input type="number" step="0.01" placeholder="0.00" className="border p-1.5 rounded w-24 text-sm"
                    value={penali[r.id] ?? r.penale_importo}
                    onChange={(e) => setPenali({ ...penali, [r.id]: e.target.value })} />
                </div>
                <div className="flex gap-2">
                  <button onClick={() => gestisciReso(r.id, 'APPROVATO')} className="bg-green-600 text-white text-xs font-bold px-3 py-2 rounded">Approva</button>
                  <button onClick={() => gestisciReso(r.id, 'RIFIUTATO')} className="bg-red-600 text-white text-xs font-bold px-3 py-2 rounded">Rifiuta</button>
                  <button onClick={() => onApriRma(r)} className="bg-slate-800 text-white text-xs font-bold px-3 py-2 rounded">Vedi Foglio RMA</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-indigo-950 text-white">
              <tr>
                <th className="p-3">Ragione Sociale</th>
                <th className="p-3">Partita IVA</th>
                <th className="p-3">Indirizzo Ritiro</th>
                <th className="p-3">Contatti</th>
                <th className="p-3">Totale Resi</th>
              </tr>
            </thead>
            <tbody>
              {officine.map((o) => (
                <tr key={o.id} className="border-b">
                  <td className="p-3 font-bold">{o.ragione_sociale}</td>
                  <td className="p-3">{o.partita_iva}</td>
                  <td className="p-3">{o.indirizzo_ritiro}</td>
                  <td className="p-3">{o.email} - {o.telefono}</td>
                  <td className="p-3 font-bold">{resi.filter((r) => r.officina_id === o.id).length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
