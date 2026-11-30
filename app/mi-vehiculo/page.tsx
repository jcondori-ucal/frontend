'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search, Car, Clock, ShieldCheck, Wrench, CheckCircle2,
  MessageSquare, AlertTriangle, CalendarPlus, CalendarDays,
} from 'lucide-react';
import Plate from '../../components/Plate';
import ServiceStageTracker from '../../components/ServiceStageTracker';
import { api } from '../../lib/api';
import { formatearFechaHora, textoEtapa } from '../../lib/seguimiento';
import { validarCelular, validarPlaca } from '../../lib/validaciones';
import { CitaPublica, fechaDeCita } from '../../lib/citas';
import { texto, useIdioma } from '../../lib/i18n';
import { Seguimiento } from '../../types';

type Resultado =
  | { tipo: 'encontrado'; seguimiento: Seguimiento }
  | { tipo: 'sin_ordenes'; placa: string }
  | { tipo: 'error'; mensaje: string };

/** Placa como la escribe el MTC: ABC-123 (se acepta sin guion). */
function normalizarPlaca(texto: string): string {
  const limpio = texto.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return limpio.length > 3 ? `${limpio.slice(0, 3)}-${limpio.slice(3, 6)}` : limpio;
}

function MiVehiculoContent() {
  const searchParams = useSearchParams();
  const placaInicial = normalizarPlaca(searchParams.get('placa') || '');

  const [inputPlaca, setInputPlaca] = useState<string>(placaInicial);
  const [activePlaca, setActivePlaca] = useState<string>(placaInicial || '---');
  const [loading, setLoading] = useState<boolean>(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [animating, setAnimating] = useState<boolean>(false);
  const [inputCelular, setInputCelular] = useState<string>('');
  const [citas, setCitas] = useState<CitaPublica[] | null>(null);
  const [errorCitas, setErrorCitas] = useState<boolean>(false);
  const idioma = useIdioma();

  // Solo datos reales: la etapa de la última orden de esa placa. Nada se inventa si no hay orden.
  // El celular es opcional: con la placa sola se ve el seguimiento de la orden; con placa + celular, además, las citas.
  const buscarPlaca = async (textoPlaca: string, textoCelular: string = '') => {
    const placa = normalizarPlaca(textoPlaca);
    const celular = textoCelular.trim();
    const error = validarPlaca(placa) || (celular ? validarCelular(celular) : null);
    if (error) {
      setResultado({ tipo: 'error', mensaje: error });
      setCitas(null);
      setErrorCitas(false);
      return;
    }

    setLoading(true);
    setAnimating(true);
    setActivePlaca(placa);
    setTimeout(() => setAnimating(false), 600);

    const [orden, misCitas] = await Promise.allSettled([
      api.getSeguimiento(placa),
      celular ? api.getMisCitas(placa, celular) : Promise.resolve(null),
    ]);

    if (orden.status === 'fulfilled') {
      setResultado({ tipo: 'encontrado', seguimiento: orden.value });
    } else if ((orden.reason as any)?.status === 404) {
      setResultado({ tipo: 'sin_ordenes', placa });
    } else {
      setResultado({ tipo: 'error', mensaje: (orden.reason as any)?.message || 'No se pudo consultar. Intenta en unos minutos.' });
    }

    setErrorCitas(misCitas.status === 'rejected');
    setCitas(misCitas.status === 'fulfilled' && misCitas.value ? misCitas.value.citas : null);
    setLoading(false);
  };

  useEffect(() => {
    if (placaInicial) buscarPlaca(placaInicial);
  }, []);

  const seguimiento = resultado?.tipo === 'encontrado' ? resultado.seguimiento : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 border border-accent/25 text-xs font-head text-accent mb-3 uppercase tracking-wider">
          <Car className="w-3.5 h-3.5" />
          Seguimiento en Vivo del Auto
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Portal "Mi Vehículo" en Taller
        </h1>
        <p className="text-sm text-white/60 mt-2">
          Consulta en tiempo real la etapa de atención de tu auto sin contraseña. Trazabilidad completa desde el ingreso hasta el lavado final.
        </p>
      </div>

      <div className="card-glass p-6 md:p-8 rounded-3xl border border-white/10 text-center space-y-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            buscarPlaca(inputPlaca, inputCelular);
          }}
          className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <input
              type="text"
              maxLength={7}
              value={inputPlaca}
              onChange={(e) => setInputPlaca(normalizarPlaca(e.target.value))}
              placeholder="ABC-123"
              className="input input-plate !h-12 !text-xl"
            />
          </div>
          <div className="relative flex-1">
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={9}
              value={inputCelular}
              onChange={(e) => setInputCelular(e.target.value.replace(/\D/g, ''))}
              placeholder={texto('celularPlaceholder', idioma)}
              aria-label={texto('celularPlaceholder', idioma)}
              className="input !h-12 !text-lg text-center"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn !h-12 !px-6 shadow-[0_0_20px_rgba(243,255,52,0.25)]"
          >
            <Search className="w-4 h-4 mr-1" />
            {loading ? 'Buscando...' : 'Consultar'}
          </button>
        </form>

        {/* Airport Mechanical Flapboard Animation */}
        <div className="py-4">
          <div className="text-[11px] font-head uppercase tracking-widest text-white/40 mb-3">
            Matrícula Identificada
          </div>
          <div className="inline-flex items-center gap-1 sm:gap-2 p-2 sm:p-3 rounded-2xl bg-[#09090b] border border-white/15 shadow-inner">
            <span className="text-xs font-head font-bold text-accent px-2">PERÚ</span>
            {activePlaca.split('').map((char, idx) => (
              <div
                key={idx}
                className={`w-7 h-11 sm:w-10 sm:h-14 md:w-12 md:h-16 rounded-lg bg-gradient-to-b from-[#18181b] to-[#0a0a0c] border border-white/20 flex items-center justify-center text-xl sm:text-2xl md:text-3xl font-head font-bold text-white shadow-lg relative overflow-hidden ${
                  animating ? 'animate-pulse scale-95' : ''
                }`}
              >
                <div className="absolute inset-x-0 top-1/2 h-px bg-black/60" />
                <span className="relative z-10">{char}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {resultado?.tipo === 'error' && (
        <div className="p-4 rounded-xl bg-bad/15 border border-bad/30 text-bad text-sm flex items-center gap-3 max-w-xl mx-auto">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>{resultado.mensaje}</span>
        </div>
      )}

      {(citas !== null || errorCitas) && (
        <div className="card p-6 md:p-8 rounded-3xl border border-white/10 space-y-4 max-w-2xl mx-auto">
          <h3 className="text-lg font-bold text-white font-head flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-accent" />
            {texto('citasTitulo', idioma)}
          </h3>
          {errorCitas && (
            <div className="p-3 rounded-xl bg-bad/15 border border-bad/30 text-bad text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{texto('citasError', idioma)}</span>
            </div>
          )}
          {citas !== null && citas.length === 0 && (
            <p className="text-sm text-white/60">{texto('citasVacio', idioma)}</p>
          )}
          {citas !== null && citas.length > 0 && (
            <ul className="space-y-3">
              {citas.map((cita) => (
                <li key={cita.id} className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white first-letter:uppercase">{fechaDeCita(cita.fecha, idioma)}</span>
                    <span className="text-[11px] font-head uppercase tracking-wider px-2.5 py-1 rounded-full bg-accent/10 border border-accent/25 text-accent">
                      {texto(cita.estado === 'confirmada' ? 'estadoConfirmada' : 'estadoPendiente', idioma)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-white/40 block">{texto('citaHora', idioma)}</span>
                      <span className="font-semibold text-white text-sm flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-accent" />
                        {cita.hora}
                      </span>
                    </div>
                    <div>
                      <span className="text-white/40 block">{texto('citaSede', idioma)}</span>
                      <span className="font-semibold text-white text-sm">{cita.sede}</span>
                    </div>
                    <div>
                      <span className="text-white/40 block">{texto('citaServicio', idioma)}</span>
                      <span className="font-semibold text-white text-sm">{cita.servicio}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {resultado?.tipo === 'sin_ordenes' && (
        <div className="card p-6 md:p-8 rounded-3xl border border-white/10 text-center space-y-4 max-w-xl mx-auto">
          <Car className="w-8 h-8 text-white/40 mx-auto" />
          <h3 className="text-lg font-bold text-white font-head">
            Aún no hay órdenes para la placa {resultado.placa}
          </h3>
          <p className="text-sm text-white/60">
            Si ya reservaste, tu auto aparecerá aquí cuando el taller lo reciba. Si todavía no tienes cita, agéndala en menos de 90 segundos.
          </p>
          {citas === null && !errorCitas && (
            <p className="text-xs text-white/50">{texto('celularAyuda', idioma)}</p>
          )}
          <Link href="/reservar" className="btn !h-11 !px-6 inline-flex">
            <CalendarPlus className="w-4 h-4 mr-1" />
            Reservar una cita
          </Link>
        </div>
      )}

      {seguimiento && (
        <div className="card p-6 md:p-8 rounded-3xl border border-white/10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-head uppercase tracking-wider text-accent font-semibold mb-1">
                Estado de tu Mazda · etapa {seguimiento.etapa} de {seguimiento.total_etapas}
              </div>
              <h3 className="text-2xl font-bold text-white font-head flex items-center gap-3">
                <span>{seguimiento.vehiculo_modelo}</span>
                <span className="text-white/30">•</span>
                <Plate plate={seguimiento.vehiculo_placa} size="normal" />
              </h3>
            </div>
            <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 text-right max-w-xs">
              <div className="text-[10px] font-head uppercase tracking-wider text-white/40">Ahora mismo</div>
              <div className="text-sm font-semibold text-accent mt-0.5 flex items-center justify-end gap-1.5">
                {seguimiento.estado === 'listo' || seguimiento.estado === 'entregado'
                  ? <CheckCircle2 className="w-4 h-4" />
                  : <Wrench className="w-4 h-4" />}
                <span>{textoEtapa(seguimiento.estado)}</span>
              </div>
            </div>
          </div>

          <ServiceStageTracker currentStage={seguimiento.estado} />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-white/5 text-xs">
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
              <span className="text-white/40 block mb-1">Sede:</span>
              <span className="font-semibold text-white text-sm">{seguimiento.sede_nombre}</span>
              <span className="text-white/40 block">{seguimiento.sede_distrito}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
              <span className="text-white/40 block mb-1">Servicio:</span>
              <span className="font-semibold text-white text-sm flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-accent" />
                {seguimiento.servicio_nombre}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
              <span className="text-white/40 block mb-1">
                {seguimiento.fecha_entrega ? 'Entregado:' : 'Ingresó al taller:'}
              </span>
              <span className="font-semibold text-white text-sm flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-accent" />
                {formatearFechaHora(seguimiento.fecha_entrega || seguimiento.fecha_ingreso)}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-[11px] text-white/40">
              Por tu privacidad aquí no se muestran montos ni datos personales. Tu asesor te los da por WhatsApp.
            </span>
            <a
              href={`https://wa.me/51987654321?text=${encodeURIComponent(
                `Hola Kodo Motors, deseo consultar el estado de mi auto Mazda placa ${seguimiento.vehiculo_placa}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn !h-11 !px-5 text-xs font-bold bg-[#25D366] text-black hover:bg-[#2fe673]"
            >
              <MessageSquare className="w-4 h-4 mr-1 fill-black" />
              Contactar Asesor por WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MiVehiculoPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-white/50">Cargando Mi Vehículo...</div>}>
      <MiVehiculoContent />
    </Suspense>
  );
}

