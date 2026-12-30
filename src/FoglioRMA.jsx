import React from 'react';

export default function FoglioRMA({ reso, onChiudi }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 50 }}>
      <div className="card" style={{ maxWidth: '760px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #dc2626', paddingBottom: '14px', marginBottom: '16px' }}>
          <img src="/logo.png.jpg" alt="Autocar Quattro Erre Group" style={{ height: '64px', width: 'auto' }} />
          <div style={{ textAlign: 'right' }}>
            <h2 style={{ margin: 0 }}>AUTORIZZAZIONE AL RIENTRO (RMA)</h2>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#dc2626' }}>{reso.codice_rma}</div>
            <small>Data emissione: {new Date().toLocaleDateString('it-IT')}</small>
          </div>
        </div>

        <div className="grid-2" style={{ background: '#f8fafc', padding: '14px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
          <div>
            <small><b>MITTENTE / PUNTO DI RITIRO</b></small>
            <div><b>{reso.officine?.ragione_sociale}</b></div>
            <div>P.IVA: {reso.officine?.partita_iva}</div>
            <div>{reso.officine?.indirizzo_ritiro}</div>
            <div>Tel: {reso.officine?.telefono}</div>
          </div>
          <div>
            <small><b>MODALITA DI TRASPORTO</b></small>
            <div style={{ color: '#1e1b4b', fontWeight: 800 }}>RITIRO A CURA DEL CORRIERE AUTOCAR</div>
            <p style={{ fontSize: '12px' }}>Applicare questo documento ben visibile all'esterno del collo prima dell'arrivo del vettore.</p>
          </div>
        </div>

        <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '14px', marginBottom: '16px' }}>
          <h3>Dettaglio Ricambio Autorizzato</h3>
          <p><b>Codice Articolo:</b> {reso.codice_articolo} — <b>Valore Riga:</b> € {Number(reso.valore_riga || 0).toFixed(2)}</p>
          <p><b>Riferimento DDT Acquisto:</b> N° {reso.numero_ddt} del {reso.data_ddt}</p>
          <p><b>Causale Reso:</b> {reso.tipo_reso === 'DIFETTOSO' ? 'Prodotto Difettoso / Garanzia' : 'Errore Ordine'}</p>
          <p><b>Note Officina:</b> {reso.note_giustificativo}</p>
          {reso.risposta_operatore && <p><b>Note Autorizzazione Autocar:</b> {reso.risposta_operatore}</p>}
          {Number(reso.penale_importo) > 0 && (
            <p style={{ color: '#dc2626', fontWeight: 800 }}>Penale di gestione / ripristino applicata: € {Number(reso.penale_importo).toFixed(2)}</p>
          )}
        </div>

        <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" onClick={onChiudi} className="btn btn-gray">Chiudi</button>
          <button type="button" onClick={() => window.print()} className="btn">Stampa Modulo per Corriere</button>
        </div>
      </div>
    </div>
  );
}
