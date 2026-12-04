import { useEffect, useState } from 'react';
import api from '../api';

// Envuelve cualquier página que dependa del backend nada más cargar. Mientras Render/Neon
// no hayan respondido, tapa TODO el contenido con una pantalla de espera — así, sin importar
// qué haga la página de adentro mientras carga sus propios datos, nadie ve nunca un estado a
// medias ni datos viejos/incorrectos (ej. "Evento 1 cerrado" antes de que cargue el real).
// Usa /api/salud-completa porque revisa Render Y Neon en una sola llamada mínima.
const REINTENTO_MS = 3000;
const LIMITE_MS = 60000; // si pasa de esto, algo más serio que un cold-start está fallando

export default function EsperaServidor({ children, tema = 'claro', mensaje = 'para tu sesión' }) {
  const [listo, setListo] = useState(false);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let cancelado = false;
    const inicio = Date.now();

    const intentar = () => {
      api.get('/salud-completa')
        .then(() => { if (!cancelado) setListo(true); })
        .catch(() => {
          if (cancelado) return;
          if (Date.now() - inicio > LIMITE_MS) { setFallo(true); return; }
          setTimeout(intentar, REINTENTO_MS);
        });
    };
    intentar();

    return () => { cancelado = true; };
  }, []);

  if (listo) return children;

  const oscuro = tema === 'oscuro';
  const colorFondo = oscuro ? '#17202B' : '#F1F4F7';
  const colorCirculo = oscuro ? '#2B3747' : '#E6ECF2';
  const colorIcono = oscuro ? '#2BB5A0' : '#0F766E';
  const colorTitulo = oscuro ? '#F1F4F7' : '#1B2430';
  const colorSubtitulo = oscuro ? '#B8C2CE' : '#6B7787';
  const colorMensaje = oscuro ? '#A79A80' : '#6B7787';
  const colorBotonTexto = oscuro ? '#17202B' : '#F1F4F7';

  return (
    <div style={{ minHeight: '100vh', background: colorFondo, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: 320, textAlign: 'center' }}>
        <div style={{
          height: 6, borderRadius: 999, overflow: 'hidden', display: 'flex', marginBottom: 28
        }}>
          <div style={{ flex: 1, background: '#14A08C' }} />
          <div style={{ flex: 1, background: '#0F766E' }} />
          <div style={{ flex: 1, background: '#F59D24' }} />
          <div style={{ flex: 1, background: '#0F766E' }} />
        </div>

        <div style={{
          width: 52, height: 52, borderRadius: '50%', background: colorCirculo,
          display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px'
        }}>
          <span style={{ fontSize: 24, color: colorIcono }} aria-hidden="true">🔥</span>
        </div>

        <p style={{ fontFamily: 'Fraunces, serif', fontSize: 19, fontWeight: 500, color: colorTitulo, margin: '0 0 2px' }}>
          SFL · FIHNEC
        </p>
        <p style={{ fontSize: 12, color: colorSubtitulo, margin: '0 0 24px' }}>
          Seminario para la Formación de Líderes
        </p>

        {fallo ? (
          <>
            <p style={{ fontSize: 13, color: colorMensaje, lineHeight: 1.6, margin: '0 0 14px' }}>
              Esto está tardando más de lo normal. Puede ser tu conexión, o el servidor está
              teniendo un problema.
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                background: '#14A08C', border: 'none', borderRadius: 999, padding: '10px 24px',
                fontSize: 13, fontWeight: 600, color: colorBotonTexto, cursor: 'pointer'
              }}
            >
              Reintentar
            </button>
          </>
        ) : (
          <>
            <div style={{
              width: 28, height: 28, margin: '0 auto 16px', borderRadius: '50%',
              border: `3px solid ${oscuro ? '#4A3B28' : '#DCE3EA'}`, borderTopColor: '#14A08C',
              animation: 'espera-servidor-spin 0.9s linear infinite'
            }} />
            <p style={{ fontSize: 13, color: colorMensaje, lineHeight: 1.6, margin: 0 }}>
              Preparando el entorno {mensaje}. Estaremos listos en un máximo de 50 segundos.
            </p>
          </>
        )}
      </div>
      <style>{`@keyframes espera-servidor-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
