import React from 'react';

export default function FoglioRMA({ reso, onChiudi }) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 print:static print:bg-white print:p-0">
      <div className="bg-white max-w-3xl w-full rounded-xl p-8 shadow-2xl space-y-6 print:shadow-none print:max-w-full">
        <div className="flex justify-between items-start border-b-2 border-red-600 pb-4">
          <img src="/logo.png.jpg" alt="Autocar Quattro Erre Group" className="h-16 w-auto object-contain" />
          <div className="text-right">
            <h2 className="text-xl font-black text-indigo-950">AUTORIZZAZIONE AL RIENTRO (RMA)</h2>
            <p className="text-lg font-bold text-red-600">{reso.codice_rma}</p>
            <p className="text-xs text-slate-500">Data emissione: {new Date().toLocaleDateString('it-IT')}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-lg border">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase">Mittente / Punto di Ritiro</p>
            <p className="font-bold">{reso.officine?.ragione_sociale}</p>
            <p>P.IVA: {reso.officine?.partita_iva}</p>
            <p>{reso.officine?.indirizzo_ritiro}</p>
            <p>Tel: {reso.officine?.telefono}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase">Modalita di Trasporto</p>
            <p className="font-bold text-indigo-900">RITIRO A CURA DEL CORRIERE AUTOCAR</p>
            <p className="text-xs mt-1">Applicare questo foglio all esterno del collo prima dell arrivo del vettore.</p>
          </div>
        </div>

        <div className="border rounded-lg p-4 space-y-2 text-sm">
          <h3 className="font-bold border-b pb-1">Dettaglio Ricambio Autorizzato</h3>
          <p><b>Codice Articolo:</b> {reso.codice_articolo}</p>
          <p><b>Riferimento DDT Acquisto:</b> N. {reso.numero_ddt} del {reso.data_ddt}</p>
          <p><b>Causale Reso:</b> {reso.tipo_reso === 'DIFETTOSO' ? 'Prodotto Difettoso / Garanzia' : 'Errore Ordine'}</p>
          <p><b>Note / Giustificativo:</b> {reso.note_giustificativo}</p>
          {Number(reso.penale_importo) > 0 && (
            <p className="text-red-600 font-bold">Penale applicata: Euro {Number(reso.penale_importo).toFixed(2)}</p>
          )}
        </div>

        <div className="flex justify-end gap-3 print:hidden">
          <button onClick={onChiudi} className="px-4 py-2 bg-slate-200 rounded-lg font-bold text-sm">Chiudi</button>
          <button onClick={() => window.print()} className="px-6 py-2 bg-red-600 text-white rounded-lg font-bold text-sm">
            Stampa Modulo per Corriere
          </button>
        </div>
      </div>
    </div>
  );
}
