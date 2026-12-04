import { useEffect, useState } from 'react';
import api from '../api';

// Entrada del Informe anual en el Dashboard: elige el año y abre/copia el enlace público.
export default function TarjetaInformeAnual() {
  const [anios, setAnios] = useState([]);
  const [anio, setAnio] = useState('');
  const [informe, setInforme] = useState(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    api.get('/admin/informe-anual/anios').then(r => {
      setAnios(r.data.anios);
      setAnio(String(r.data.anios[0]));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!anio) return;
    setInforme(null);
    api.get(`/admin/informe-anual/${anio}`).then(r => setInforme(r.data)).catch(() => {});
  }, [anio]);

  if (anios.length === 0) return null;
  const url = informe ? `${window.location.origin}/informe-anual/${informe.token}` : '';
  const base = api.defaults.baseURL;
  const boton = 'inline-flex min-h-[36px] items-center rounded-full border border-ink/15 bg-white px-4 text-sm font-semibold text-palm hover:bg-ink/5 disabled:opacity-50';

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink/10 bg-white p-3.5 shadow-sm">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">Informe anual</p>
        <p className="text-sm text-ink/70">{informe?.congelado ? 'Cerrado · los datos no cambian' : 'En vivo hasta el 31 de diciembre'}</p>
      </div>
      <select value={anio} onChange={e => setAnio(e.target.value)}
        className="rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-sm font-semibold text-ink">
        {anios.map(a => <option key={a} value={a}>{a}</option>)}
      </select>
      <div className="ml-auto flex flex-wrap gap-2">
        <button disabled={!informe} className={boton}
          onClick={() => { navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }}>
          {copiado ? '✓ Copiado' : 'Copiar enlace'}
        </button>
        <a className={boton} href={informe ? `${base}/informe-anual-publico/${informe.token}/excel` : undefined} download>Excel</a>
        <a className={boton} href={informe ? `${base}/informe-anual-publico/${informe.token}/pptx` : undefined} download>PPTX</a>
        <a href={url || undefined} target="_blank" rel="noreferrer"
          className="inline-flex min-h-[36px] items-center rounded-full bg-palm px-5 text-sm font-semibold text-white hover:bg-palm-light">Ver informe</a>
      </div>
    </div>
  );
}
