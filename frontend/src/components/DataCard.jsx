import { useRef, useState } from 'react';
import { api } from '../api.js';

// Export/import de todos los datos en JSON. La app es local-first: el backup
// es del usuario, no de un servicio. El import reemplaza todo (con confirmación).
export default function DataCard({ onImported }) {
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const exportData = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const payload = await api.get('/api/export');
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `recomp-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage('Backup descargado.');
    } catch (err) {
      setMessage(`No se pudo exportar: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const importFile = async (file) => {
    if (!file) return;
    const ok = window.confirm(
      'Esto reemplaza TODOS los datos actuales por los del archivo. ¿Querés seguir?'
    );
    if (!ok) {
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const result = await api.post('/api/import?mode=replace', payload);
      const total = Object.values(result.counts || {}).reduce((sum, count) => sum + count, 0);
      setMessage(`Importado: ${total} registros.`);
      onImported?.();
    } catch (err) {
      setMessage(`No se pudo importar: ${err.message}`);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="card">
      <h2>Datos</h2>
      <p className="muted">
        Tus datos viven solo en tu servidor. Exportalos cuando quieras y restauralos en otra
        instalación.
      </p>
      <div className="row">
        <button className="primary shrink" onClick={exportData} disabled={busy}>
          Exportar JSON
        </button>
        <label className="file-button">
          {busy ? 'Procesando…' : 'Importar JSON'}
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            disabled={busy}
            onChange={(event) => importFile(event.target.files?.[0])}
          />
        </label>
      </div>
      {message ? <p className="note">{message}</p> : null}
    </div>
  );
}
