import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../api';
import { numeroARomano } from '../romano';
import HondurasMapa from '../components/HondurasMapa';

function MiniGrafica({ datos, color }) {
  if (!datos || datos.length === 0) {
    return <p className="py-8 text-center text-sm text-ink/30">Sin datos en esta categoría.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={Math.max(140, datos.length * 40)}>
      <BarChart data={datos} layout="vertical" margin={{ left: 10, right: 30 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#DCE3EA" />
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7787' }} />
        <YAxis type="category" dataKey="etiqueta" width={140} tick={{ fontSize: 12, fill: '#17202B' }} />
        <Tooltip cursor={{ fill: '#E6ECF2' }} />
        <Bar dataKey="total" radius={[0, 6, 6, 0]} fill={color} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function TarjetaCategoria({ titulo, conRequisito, sinRequisito, color }) {
  const totalCR = (conRequisito || []).reduce((s, f) => s + f.total, 0);
  const totalSR = (sinRequisito || []).reduce((s, f) => s + f.total, 0);
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink/50">{titulo}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold text-palm">Con Requisito ({totalCR})</p>
          <MiniGrafica datos={conRequisito} color={color} />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold text-ember">Sin Requisito ({totalSR})</p>
          <MiniGrafica datos={sinRequisito} color="#B23A2E" />
        </div>
      </div>
    </div>
  );
}

function Kpi({ valor, etiqueta }) {
  return (
    <div className="rounded-xl bg-white/10 px-3 py-3 text-center">
      <p className="font-display text-3xl font-bold">{valor}</p>
      <p className="mt-0.5 text-xs text-white/60">{etiqueta}</p>
    </div>
  );
}

function fusionarPorDepartamento(cr, sr) {
  const mapa = {};
  for (const f of cr || []) mapa[f.etiqueta] = (mapa[f.etiqueta] || 0) + f.total;
  for (const f of sr || []) mapa[f.etiqueta] = (mapa[f.etiqueta] || 0) + f.total;
  return Object.entries(mapa).map(([departamento, total]) => ({ departamento, total }));
}

const fecha = (iso) => iso ? new Date(iso).toLocaleDateString('es-HN', { day: '2-digit', month: 'long', year: 'numeric' }) : '';

export default function InformeAnual() {
  const { token } = useParams();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [nivel, setNivel] = useState('todo');

  useEffect(() => {
    api.get(`/informe-anual-publico/${token}`)
      .then(r => setDatos(r.data))
      .catch(() => setError('Este enlace no existe o ya no es válido. Verifica que lo copiaste completo.'));
  }, [token]);

  if (error) {
    return <div className="flex min-h-screen items-center justify-center bg-parchment px-6 text-center"><p className="text-ink/60">{error}</p></div>;
  }
  if (!datos) {
    return <div className="flex min-h-screen items-center justify-center bg-parchment"><p className="text-ink/40">Cargando informe…</p></div>;
  }

  const niveles = [...new Set(datos.niveles.map(n => n.orden))];
  const perfil = nivel === 'todo' ? datos.perfil.todo : (datos.perfil.por_nivel[nivel] || datos.perfil.todo);
  const graduadosPorNivel = niveles.map(o => ({
    etiqueta: `SFL ${numeroARomano(o)}`,
    total: datos.niveles.filter(n => n.orden === o).reduce((s, n) => s + n.graduados, 0)
  }));
  const base = api.defaults.baseURL;
  const pct = (v) => v != null ? `${v}%` : '—';
  const celda = 'px-2 py-2.5 text-center';

  return (
    <div className="min-h-screen bg-parchment">
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="rounded-2xl bg-night p-6 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-light">FIHNEC · Informe anual</p>
          <h1 className="mt-2 font-display text-4xl font-bold">SFL Hombres {datos.anio}</h1>
          <div className="mt-3 flex justify-center">
            {datos.congelado ? (
              <span className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-white/70">
                Cerrado el {fecha(datos.congelado_en)} · los datos no cambian
              </span>
            ) : (
              <span className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-gold-light">
                ● En vivo — se actualiza automáticamente hasta que termine el año
              </span>
            )}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Kpi valor={datos.totales.inscritos} etiqueta="Inscritos" />
            <Kpi valor={datos.totales.registrados} etiqueta="Registrados" />
            <Kpi valor={datos.totales.graduados} etiqueta="Graduados" />
            <Kpi valor={pct(datos.totales.porcentaje_desercion)} etiqueta="Deserción promedio" />
          </div>
        </div>

        <p className="mb-3 mt-10 font-display text-xl font-bold text-ink">Resumen por nivel</p>
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white p-3 shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-xs text-ink/50">
                {['Nivel', 'Ciclo', 'Inscritos', 'Registrados', 'Sin req.', 'Graduados', '% Deserción'].map(h => <th key={h} className={`${celda} font-semibold`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {datos.niveles.map(n => (
                <tr key={`${n.orden}-${n.ciclo}`} className="border-b border-ink/5">
                  <td className={`${celda} font-semibold`}>SFL {numeroARomano(n.orden)}</td>
                  <td className={celda}>{n.ciclo}</td>
                  <td className={celda}>{n.inscritos}</td>
                  <td className={celda}>{n.registrados}</td>
                  <td className={celda}>{n.sin_requisitos}</td>
                  <td className={celda}>{n.graduados}</td>
                  <td className={celda}>{pct(n.porcentaje_desercion)}</td>
                </tr>
              ))}
              {datos.niveles.length === 0 && (
                <tr><td colSpan={7} className="py-6 text-center text-ink/40">Aún no hay datos en {datos.anio}.</td></tr>
              )}
            </tbody>
            {datos.niveles.length > 0 && (
              <tfoot>
                <tr className="font-bold">
                  <td className={celda}>Total</td><td className={celda}></td>
                  <td className={celda}>{datos.totales.inscritos}</td>
                  <td className={celda}>{datos.totales.registrados}</td>
                  <td className={celda}>{datos.totales.sin_requisitos}</td>
                  <td className={celda}>{datos.totales.graduados}</td>
                  <td className={celda}>{pct(datos.totales.porcentaje_desercion)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <p className="mb-3 mt-8 font-display text-xl font-bold text-ink">Graduados por nivel</p>
        <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm">
          <MiniGrafica datos={graduadosPorNivel} color="#14A08C" />
        </div>

        <div className="mb-3 mt-10 flex flex-wrap items-center justify-between gap-3">
          <p className="font-display text-xl font-bold text-ink">Perfil de los participantes</p>
          <label className="flex items-center gap-2 text-sm text-ink/60">
            Ver:
            <select value={nivel} onChange={e => setNivel(e.target.value === 'todo' ? 'todo' : Number(e.target.value))}
              className="rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-sm text-ink">
              <option value="todo">Todo el año</option>
              {niveles.map(o => <option key={o} value={o}>SFL {numeroARomano(o)}</option>)}
            </select>
          </label>
        </div>
        <div className="space-y-4">
          <TarjetaCategoria titulo="Estado civil" conRequisito={perfil.estado_civil.con_requisito} sinRequisito={perfil.estado_civil.sin_requisito} color="#14918A" />
          <TarjetaCategoria titulo="Cargo en FIHNEC" conRequisito={perfil.cargo_fihnec.con_requisito} sinRequisito={perfil.cargo_fihnec.sin_requisito} color="#14A08C" />
        </div>

        <p className="mb-3 mt-8 font-display text-xl font-bold text-ink">Distribución por departamento</p>
        <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm">
          <HondurasMapa datos={fusionarPorDepartamento(perfil.departamento.con_requisito, perfil.departamento.sin_requisito)} />
        </div>
        <div className="mt-4">
          <TarjetaCategoria titulo="Desglose por departamento" conRequisito={perfil.departamento.con_requisito} sinRequisito={perfil.departamento.sin_requisito} color="#0F766E" />
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <a href={`${base}/informe-anual-publico/${token}/pptx`} download
            className="rounded-full bg-night px-8 py-3 text-sm font-semibold text-parchment shadow-sm transition hover:bg-ink">⬇ Descargar PPTX</a>
          <a href={`${base}/informe-anual-publico/${token}/excel`} download
            className="rounded-full border border-ink/15 bg-white px-8 py-3 text-sm font-semibold text-ink shadow-sm transition hover:bg-ink/5">⬇ Descargar Excel</a>
        </div>
        <p className="mt-10 text-center text-xs text-ink/30">FIHNEC · Seminario para la Formación de Líderes · Informe anual {datos.anio}</p>
      </div>
    </div>
  );
}
