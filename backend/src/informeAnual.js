import crypto from 'crypto';
import xlsx from 'xlsx';
import pptxgen from 'pptxgenjs';
import { query } from './db.js';

// Una "edición" es un nivel en una fecha de evento. La fecha de cada inscripción es su fecha de
// graduación; si todavía no se gradúa, la última fecha de graduación de su ciclo (ciclos 2 en
// adelante). El ciclo 1 es histórico y mezcla años: sin fecha de graduación no se asigna a ningún año.
const BASE = `(SELECT i.id, i.participante_id, i.ciclo, i.registrado_presencial, i.fecha_graduacion, e.orden, e.nombre,
    COALESCE(i.fecha_graduacion, CASE WHEN i.ciclo > 1 THEN ed.fecha END) AS fecha_ed
  FROM inscripciones i
  JOIN eventos e ON e.id = i.evento_id
  LEFT JOIN (SELECT evento_id, ciclo, MAX(fecha_graduacion) AS fecha FROM inscripciones
             WHERE fecha_graduacion IS NOT NULL GROUP BY evento_id, ciclo) ed
    ON ed.evento_id = i.evento_id AND ed.ciclo = i.ciclo) b`;
const ANIO_SQL = 'EXTRACT(YEAR FROM b.fecha_ed)::int';
// Asistió: marcó presencial o tiene fecha de graduación (los ciclos cerrados pierden la marca presencial).
const ASISTIO = '(b.registrado_presencial OR b.fecha_graduacion IS NOT NULL)';

const COLUMNAS = ['estado_civil', 'cargo_fihnec', 'departamento'];

function anioActualHN() {
  return Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tegucigalpa', year: 'numeric' }).format(new Date()));
}

async function distribucionConRequisito(columna, anio, orden) {
  const { rows } = await query(
    `SELECT COALESCE(p.${columna}, 'No especifica') AS etiqueta, COUNT(*)::int AS total
     FROM ${BASE}
     JOIN participantes p ON p.id = b.participante_id
     WHERE ${ASISTIO} AND ${ANIO_SQL} = $1 AND ($2::int IS NULL OR b.orden = $2)
     GROUP BY etiqueta ORDER BY total DESC`,
    [anio, orden]
  );
  return rows;
}

// Sin requisito: mismas personas que cuenta el informe de cierre, pero sólo de los
// nivel+ciclo que tuvieron actividad en el año.
async function distribucionSinRequisito(columna, pares, orden) {
  const filtrados = pares.filter(p => orden == null || p.orden === orden);
  if (filtrados.length === 0) return [];
  const { rows } = await query(
    `SELECT COALESCE(p.${columna}, pe.${columna}, 'No especifica') AS etiqueta, COUNT(*)::int AS total
     FROM participantes_excepcion pe
     LEFT JOIN participantes p ON p.id = pe.participante_id
     WHERE EXISTS (
       SELECT 1 FROM jsonb_array_elements(pe.eventos_sin_diploma) ev, jsonb_to_recordset($1::jsonb) AS x(orden int, ciclo int)
       WHERE (ev->>'orden')::int = x.orden AND (ev->>'ciclo')::int = x.ciclo
     )
     GROUP BY etiqueta ORDER BY total DESC`,
    [JSON.stringify(filtrados)]
  );
  return rows;
}

export async function calcularSnapshotAnual(anio) {
  const { rows: grupos } = await query(
    `SELECT b.orden, MAX(b.nombre) AS nombre, to_char(b.fecha_ed, 'YYYY-MM-DD') AS fecha,
            MODE() WITHIN GROUP (ORDER BY b.ciclo)::int AS ciclo,
            COUNT(*)::int AS inscritos,
            COUNT(*) FILTER (WHERE ${ASISTIO})::int AS registrados,
            COUNT(*) FILTER (WHERE b.fecha_graduacion IS NOT NULL)::int AS graduados
     FROM ${BASE}
     WHERE ${ANIO_SQL} = $1
     GROUP BY b.orden, b.fecha_ed ORDER BY b.fecha_ed, b.orden`,
    [anio]
  );
  const pares = grupos.map(g => ({ orden: g.orden, ciclo: g.ciclo }));

  const niveles = [];
  for (const g of grupos) {
    const { rows: sr } = await query(
      `SELECT COUNT(*)::int AS total
       FROM participantes_excepcion pe, jsonb_array_elements(pe.eventos_sin_diploma) ev
       WHERE (ev->>'orden')::int = $1 AND (ev->>'ciclo')::int = $2`,
      [g.orden, g.ciclo]
    );
    const sinRequisitos = sr[0]?.total || 0;
    // Deserción: graduados de la edición anterior del nivel previo que nunca se inscribieron en este nivel.
    let desercion = null;
    if (g.orden >= 2) {
      const { rows } = await query(
        `SELECT COUNT(*)::int AS total
         FROM inscripciones ip JOIN eventos ep ON ep.id = ip.evento_id
         WHERE ep.orden = $1
           AND ip.fecha_graduacion = (SELECT MAX(i3.fecha_graduacion) FROM inscripciones i3
                                      JOIN eventos e3 ON e3.id = i3.evento_id
                                      WHERE e3.orden = $1 AND i3.fecha_graduacion < $2::date)
           AND NOT EXISTS (SELECT 1 FROM inscripciones ic JOIN eventos ec ON ec.id = ic.evento_id
                           WHERE ic.participante_id = ip.participante_id AND ec.orden = $3)`,
        [g.orden - 1, g.fecha, g.orden]
      );
      desercion = rows[0]?.total || 0;
    }
    const registrados = g.registrados + sinRequisitos;
    niveles.push({
      orden: g.orden, nombre: g.nombre, fecha: g.fecha, ciclo: g.ciclo,
      inscritos: g.inscritos, registrados, sin_requisitos: sinRequisitos, graduados: g.graduados,
      desercion,
      porcentaje_desercion: (desercion !== null && registrados + desercion > 0)
        ? Math.round((desercion / (registrados + desercion)) * 1000) / 10 : null
    });
  }

  const sum = (k) => niveles.reduce((s, n) => s + n[k], 0);
  const conDes = niveles.filter(n => n.desercion !== null);
  const desTot = conDes.reduce((a, n) => a + n.desercion, 0);
  const regTot = conDes.reduce((a, n) => a + n.registrados, 0);
  const totales = {
    inscritos: sum('inscritos'), registrados: sum('registrados'), sin_requisitos: sum('sin_requisitos'), graduados: sum('graduados'),
    porcentaje_desercion: (desTot + regTot) > 0 ? Math.round((desTot / (desTot + regTot)) * 1000) / 10 : null
  };

  const perfil = async (orden) => {
    const out = {};
    for (const c of COLUMNAS) {
      out[c] = {
        con_requisito: await distribucionConRequisito(c, anio, orden),
        sin_requisito: await distribucionSinRequisito(c, pares, orden)
      };
    }
    return out;
  };
  const porNivel = {};
  for (const o of [...new Set(niveles.map(n => n.orden))]) porNivel[o] = await perfil(o);

  return { anio, niveles, totales, perfil: { todo: await perfil(null), por_nivel: porNivel }, calculado_en: new Date().toISOString() };
}

export async function obtenerOCrearInformeAnual(anio) {
  const { rows } = await query('SELECT * FROM informes_anuales WHERE anio = $1', [anio]);
  if (rows[0]) return rows[0];
  const token = crypto.randomBytes(18).toString('hex');
  const { rows: nuevo } = await query('INSERT INTO informes_anuales (anio, token) VALUES ($1,$2) RETURNING *', [anio, token]);
  return nuevo[0];
}

export async function congelarInformeAnual(fila) {
  const snapshot = await calcularSnapshotAnual(fila.anio);
  await query('UPDATE informes_anuales SET congelado = TRUE, snapshot = $1, congelado_en = now() WHERE id = $2',
    [JSON.stringify(snapshot), fila.id]);
}

export async function obtenerInformeAnualPorToken(token) {
  const { rows } = await query('SELECT * FROM informes_anuales WHERE token = $1', [token]);
  let fila = rows[0];
  if (!fila) return null;
  // Un año que ya terminó se congela solo la primera vez que alguien lo abre.
  if (!fila.congelado && fila.anio < anioActualHN()) {
    await congelarInformeAnual(fila);
    fila = (await query('SELECT * FROM informes_anuales WHERE id = $1', [fila.id])).rows[0];
  }
  const datos = fila.congelado ? fila.snapshot : await calcularSnapshotAnual(fila.anio);
  return { token: fila.token, congelado: fila.congelado, generado_en: fila.generado_en, congelado_en: fila.congelado_en, ...datos };
}

export async function aniosConDatos() {
  const { rows } = await query(`SELECT DISTINCT ${ANIO_SQL} AS anio FROM ${BASE} ORDER BY anio DESC`);
  const anios = rows.map(r => r.anio).filter(Boolean);
  const actual = anioActualHN();
  if (!anios.includes(actual)) anios.unshift(actual);
  return anios;
}

const ROMANO = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };
const fechaCorta = (f) => f ? f.split('-').reverse().join('/') : '';

export function generarExcelAnual(d) {
  const wb = xlsx.utils.book_new();
  const filas = d.niveles.map(n => ({
    Nivel: `SFL ${ROMANO[n.orden] || n.orden}`, Fecha: fechaCorta(n.fecha), Inscritos: n.inscritos, Registrados: n.registrados,
    'Sin requisito': n.sin_requisitos, Graduados: n.graduados, 'Deserción': n.desercion ?? '', '% Deserción': n.porcentaje_desercion ?? ''
  }));
  filas.push({ Nivel: 'TOTAL', Fecha: '', Inscritos: d.totales.inscritos, Registrados: d.totales.registrados,
    'Sin requisito': d.totales.sin_requisitos, Graduados: d.totales.graduados, 'Deserción': '', '% Deserción': d.totales.porcentaje_desercion ?? '' });
  xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(filas), 'Resumen por nivel');
  const nombres = { estado_civil: 'Estado civil', cargo_fihnec: 'Cargo en FIHNEC', departamento: 'Departamento' };
  for (const c of COLUMNAS) {
    const mapa = new Map();
    for (const f of d.perfil.todo[c].con_requisito) mapa.set(f.etiqueta, { Categoría: f.etiqueta, 'Con requisito': f.total, 'Sin requisito': 0 });
    for (const f of d.perfil.todo[c].sin_requisito) {
      const x = mapa.get(f.etiqueta) || { Categoría: f.etiqueta, 'Con requisito': 0, 'Sin requisito': 0 };
      x['Sin requisito'] = f.total; mapa.set(f.etiqueta, x);
    }
    xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet([...mapa.values()]), nombres[c]);
  }
  return xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

export async function generarPptxAnual(d) {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  const W = 13.33;
  const NEGRO = '10161E', ACENTO = '2BB5A0', BLANCO = 'FFFFFF', GRIS = 'B8C4D0', CREMA = 'D3F0EA';
  const nuevo = () => { const s = pres.addSlide(); s.background = { color: NEGRO }; s.addShape('rect', { x: 0, y: 7.28, w: W, h: 0.22, fill: { color: ACENTO } }); return s; };

  let s = nuevo();
  s.addText('INFORME ANUAL · FIHNEC', { x: 0.6, y: 0.7, w: W - 1.2, h: 0.4, align: 'center', fontFace: 'Calibri', fontSize: 14, color: ACENTO, bold: true, charSpacing: 4 });
  s.addText(`SFL Hombres ${d.anio}`, { x: 0.6, y: 1.2, w: W - 1.2, h: 0.9, align: 'center', fontFace: 'Calibri', fontSize: 40, color: BLANCO, bold: true });
  const kpis = [['Inscritos', d.totales.inscritos], ['Registrados', d.totales.registrados], ['Graduados', d.totales.graduados],
    ['% Deserción', d.totales.porcentaje_desercion != null ? `${d.totales.porcentaje_desercion}%` : '—']];
  const kw = 2.85, gap = 0.28, x0 = (W - (kw * 4 + gap * 3)) / 2;
  kpis.forEach(([et, v], i) => {
    const x = x0 + i * (kw + gap);
    s.addShape('roundRect', { x, y: 2.6, w: kw, h: 2.0, rectRadius: 0.08, fill: { color: '1B2430' }, line: { color: '2B3747', width: 1 } });
    s.addText(String(v), { x, y: 2.85, w: kw, h: 1.0, align: 'center', fontFace: 'Calibri', fontSize: 40, bold: true, color: ACENTO, margin: 0 });
    s.addText(et.toUpperCase(), { x, y: 3.95, w: kw, h: 0.4, align: 'center', fontFace: 'Calibri', fontSize: 12, color: GRIS, charSpacing: 1.5, margin: 0 });
  });

  s = nuevo();
  s.addText('Resumen por nivel', { x: 0.6, y: 0.45, w: 10, h: 0.6, fontFace: 'Calibri', fontSize: 26, color: BLANCO, bold: true });
  const enc = ['Nivel', 'Fecha', 'Inscritos', 'Registrados', 'Sin req.', 'Graduados', '% Deserción'];
  const cab = enc.map(t => ({ text: t, options: { bold: true, color: NEGRO, fill: { color: ACENTO }, align: 'center' } }));
  const celda = (t, o = {}) => ({ text: String(t), options: { color: BLANCO, align: 'center', ...o } });
  const filas = d.niveles.map(n => [`SFL ${ROMANO[n.orden] || n.orden}`, fechaCorta(n.fecha), n.inscritos, n.registrados, n.sin_requisitos, n.graduados,
    n.porcentaje_desercion != null ? `${n.porcentaje_desercion}%` : '—'].map(t => celda(t)));
  filas.push(['TOTAL', '', d.totales.inscritos, d.totales.registrados, d.totales.sin_requisitos, d.totales.graduados,
    d.totales.porcentaje_desercion != null ? `${d.totales.porcentaje_desercion}%` : '—'].map(t => celda(t, { bold: true, color: CREMA })));
  s.addTable([cab, ...filas], { x: 0.6, y: 1.3, w: W - 1.2, fontFace: 'Calibri', fontSize: 14, border: { type: 'solid', color: '2B3747', pt: 1 }, rowH: 0.45 });

  const perfil = (titulo, c) => {
    const sl = nuevo();
    sl.addText(titulo, { x: 0.6, y: 0.45, w: 10, h: 0.6, fontFace: 'Calibri', fontSize: 26, color: BLANCO, bold: true });
    const dibujar = (datos, x, etiqueta, color) => {
      sl.addText(`${etiqueta} (${datos.reduce((a, f) => a + f.total, 0)})`, { x, y: 1.4, w: 5.8, h: 0.35, fontFace: 'Calibri', fontSize: 12, color: CREMA, bold: true });
      const filas8 = datos.slice(0, 8);
      if (!filas8.length) { sl.addText('Sin datos.', { x, y: 3.5, w: 5.8, h: 0.4, align: 'center', fontFace: 'Calibri', fontSize: 12, color: GRIS, italic: true }); return; }
      sl.addChart(pres.ChartType.bar, [{ name: 'Participantes', labels: filas8.map(f => f.etiqueta), values: filas8.map(f => f.total) }],
        { x, y: 1.85, w: 5.9, h: 4.9, barDir: 'bar', showLegend: false, showValue: true, dataLabelColor: BLANCO, dataLabelFontSize: 10,
          catAxisLabelColor: CREMA, catAxisLabelFontSize: 11, valAxisHidden: true, valGridLine: { style: 'none' }, chartColors: [color], catAxisOrientation: 'maxMin' });
    };
    dibujar(d.perfil.todo[c].con_requisito, 0.6, 'CON REQUISITO', ACENTO);
    dibujar(d.perfil.todo[c].sin_requisito, 6.8, 'SIN REQUISITO', 'D9534F');
  };
  perfil('Estado civil', 'estado_civil');
  perfil('Cargo en FIHNEC', 'cargo_fihnec');
  perfil('Distribución por departamento', 'departamento');
  return pres.write({ outputType: 'nodebuffer' });
}
