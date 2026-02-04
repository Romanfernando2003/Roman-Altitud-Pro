
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { NavData, AltitudeHistoryEntry, AIAnalysis } from './types';
import { DisplayCard } from './components/DisplayCard';
import { analyzeTerrain, getTacticalBriefing } from './services/geminiService';
import { TacticalCamera } from './components/TacticalCamera';

const App: React.FC = () => {
  const [navData, setNavData] = useState<NavData>({
    altitude: null,
    altitudeAccuracy: null,
    latitude: null,
    longitude: null,
    heading: null,
    speed: null,
    timestamp: Date.now()
  });
  const [history, setHistory] = useState<AltitudeHistoryEntry[]>([]);
  const [pressure, setPressure] = useState<number | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [briefing, setBriefing] = useState<{ text: string, sources: any[] } | null>(null);
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');
  const [cameraMode, setCameraMode] = useState(false);
  const [orientation, setOrientation] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const watchId = useRef<number | null>(null);
  const barometerRef = useRef<any>(null);

  const formatAltitude = (meters: number | null) => {
    if (meters === null) return null;
    return unitSystem === 'metric' ? Math.round(meters) : Math.round(meters * 3.28084);
  };

  const getAltitudeUnit = () => unitSystem === 'metric' ? 'M' : 'FT';

  const updateHistory = useCallback((alt: number) => {
    setHistory(prev => {
      const newEntry = {
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        alt: unitSystem === 'metric' ? alt : alt * 3.28084
      };
      return [...prev, newEntry].slice(-30);
    });
  }, [unitSystem]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocalización no soportada.");
      return;
    }

    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { altitude, altitudeAccuracy, latitude, longitude, heading, speed } = pos.coords;
        setNavData({ altitude, altitudeAccuracy, latitude, longitude, heading, speed, timestamp: pos.timestamp });
        if (altitude !== null) updateHistory(altitude);
      },
      (err) => setError("Acceso GPS denegado. Activa el GPS."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha !== null) setOrientation(Math.round(e.alpha));
    };
    window.addEventListener('deviceorientation', handleOrientation);

    if ('Barometer' in window) {
      try {
        // @ts-ignore
        barometerRef.current = new Barometer({ frequency: 1 });
        barometerRef.current.addEventListener('reading', () => setPressure(barometerRef.current.pressure));
        barometerRef.current.start();
      } catch (e) {}
    }

    return () => {
      if (watchId.current) navigator.geolocation.clearWatch(watchId.current);
      window.removeEventListener('deviceorientation', handleOrientation);
      if (barometerRef.current) barometerRef.current.stop();
    };
  }, [updateHistory]);

  const runTacticalBriefing = async () => {
    if (!navData.altitude || !navData.latitude || !navData.longitude) return;
    setIsAnalyzing(true);
    const result = await getTacticalBriefing(navData.altitude, navData.latitude, navData.longitude);
    if (result) setBriefing(result);
    setIsAnalyzing(false);
  };

  return (
    <div className={`min-h-screen transition-colors duration-500 ${cameraMode ? 'bg-transparent' : 'bg-slate-950'} pb-24`}>
      <TacticalCamera isActive={cameraMode} altitude={navData.altitude} unit={getAltitudeUnit()} />

      <div className="relative z-10 max-w-lg mx-auto px-5 pt-10">
        {/* Header Táctico */}
        <header className="flex justify-between items-start mb-6">
          <div className="flex flex-col">
            <h1 className="text-3xl font-black italic tracking-tighter text-orange-500 leading-none">
              Roman Altitud <span className="text-white">PRO</span>
            </h1>
            <span className="text-[10px] font-bold tracking-[0.4em] text-slate-500 uppercase mt-1">SISTEMA DE NAVEGACIÓN v4.0</span>
          </div>
          <div className="flex gap-2">
             <button 
              onClick={() => setCameraMode(!cameraMode)}
              className={`w-10 h-10 rounded-xl flex items-center justify-center glass border transition-all ${cameraMode ? 'border-cyan-400 text-cyan-400' : 'border-slate-800 text-slate-500'}`}
            >
              <i className="fas fa-camera"></i>
            </button>
            <button 
              onClick={() => setUnitSystem(prev => prev === 'metric' ? 'imperial' : 'metric')}
              className="glass px-4 h-10 rounded-xl text-[10px] font-black tracking-widest border border-slate-800 active:scale-95"
            >
              {unitSystem === 'metric' ? 'METRIC' : 'IMPERIAL'}
            </button>
          </div>
        </header>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-200 p-4 rounded-2xl mb-6 text-xs flex items-center gap-4 sos-pulse">
            <i className="fas fa-satellite-dish"></i>
            <div>
              <p className="font-bold uppercase">Error de Señal</p>
              <p className="opacity-80">{error}</p>
            </div>
          </div>
        )}

        {/* Pantalla Principal de Altitud */}
        <div className="relative glass rounded-[48px] p-10 mb-6 overflow-hidden border-orange-500/20 shadow-2xl">
          <div className="absolute top-0 right-0 p-6 flex flex-col items-end">
             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Brújula</div>
             <div className="text-xl font-mono font-bold text-cyan-400">{orientation}°</div>
          </div>

          <div className="flex flex-col items-center justify-center text-center">
            <div className="text-[10px] text-orange-500 font-black tracking-[0.5em] uppercase mb-1">Altitud Actual</div>
            <div className="flex items-baseline relative">
              <span className="text-9xl font-black italic tracking-tighter text-white glow-orange leading-none">
                {formatAltitude(navData.altitude) ?? '---'}
              </span>
              <span className="text-2xl font-black ml-2 text-orange-500/50 italic absolute -right-10 bottom-4">{getAltitudeUnit()}</span>
            </div>
            <div className="mt-6 flex gap-4">
              <div className="bg-white/5 px-4 py-1 rounded-full border border-white/10 flex items-center gap-2">
                <i className="fas fa-bullseye text-[10px] text-cyan-400"></i>
                <span className="text-[10px] font-mono text-slate-400">±{navData.altitudeAccuracy ? Math.round(navData.altitudeAccuracy) : '0'}m ACC</span>
              </div>
            </div>
          </div>
        </div>

        {/* Grilla de Datos Secundarios */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <DisplayCard label="PRESIÓN" value={pressure ? Math.round(pressure) : '---'} unit="hPa" icon="fas fa-wind" />
          <DisplayCard label="VELOCIDAD" value={navData.speed ? Math.round(navData.speed * (unitSystem === 'metric' ? 3.6 : 2.237)) : 0} unit={unitSystem === 'metric' ? 'km/h' : 'mph'} icon="fas fa-gauge-simple-high" />
          <DisplayCard label="LATITUD" value={navData.latitude?.toFixed(5)} icon="fas fa-map-location-dot" color="text-cyan-400" />
          <DisplayCard label="LONGITUD" value={navData.longitude?.toFixed(5)} icon="fas fa-location-crosshairs" color="text-cyan-400" />
        </div>

        {/* Historial Visual */}
        <div className="glass rounded-3xl p-6 mb-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Log de Ascensión</h3>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
              <span className="text-[8px] font-bold text-orange-500/80 uppercase">Recopilando</span>
            </div>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" opacity={0.3} />
                <XAxis dataKey="time" hide />
                <YAxis domain={['auto', 'auto']} hide />
                <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '12px', fontSize: '10px' }} />
                <Area type="stepAfter" dataKey="alt" stroke="#f97316" fillOpacity={1} fill="url(#chartGrad)" strokeWidth={4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* IA - Informe Táctico */}
        <div className="glass rounded-3xl p-7 mb-32 border-l-4 border-l-cyan-500">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 bg-cyan-500/10 rounded-2xl flex items-center justify-center text-cyan-400 text-xl glow-cyan">
              <i className="fas fa-robot"></i>
            </div>
            <div>
              <h3 className="text-sm font-black uppercase tracking-tight">IA Roman Altitud - Informe Táctico</h3>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest">Información en Tiempo Real</p>
            </div>
          </div>

          {!briefing ? (
            <div className="text-center py-4">
              <p className="text-xs text-slate-400 mb-6 px-4">Análisis de clima, terreno y supervivencia basado en tu ubicación exacta.</p>
              <button 
                onClick={runTacticalBriefing}
                disabled={isAnalyzing}
                className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-black text-[10px] uppercase tracking-[0.2em] rounded-2xl transition-all shadow-lg shadow-cyan-500/20"
              >
                {isAnalyzing ? (
                  <span className="flex items-center justify-center gap-3">
                    <i className="fas fa-cog animate-spin"></i> PROCESANDO DATOS...
                  </span>
                ) : 'INICIAR ANÁLISIS TÁCTICO'}
              </button>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-700">
              <div className="text-xs leading-relaxed text-slate-200 border-l border-white/10 pl-4 whitespace-pre-wrap">
                {briefing.text}
              </div>
              
              {briefing.sources.length > 0 && (
                <div className="pt-4 border-t border-white/5">
                  <p className="text-[8px] font-black text-slate-500 uppercase mb-3">Fuentes de Datos Grounded</p>
                  <div className="flex flex-wrap gap-2">
                    {briefing.sources.map((s, i) => (
                      <a key={i} href={s.uri} target="_blank" className="text-[9px] bg-slate-900 px-3 py-1.5 rounded-lg border border-white/5 text-cyan-400 hover:text-white truncate max-w-[150px]">
                        <i className="fas fa-link mr-1"></i> {s.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <button 
                onClick={() => setBriefing(null)}
                className="w-full py-2 text-[9px] text-slate-500 uppercase font-black tracking-widest border border-white/5 rounded-xl hover:bg-white/5"
              >
                Actualizar Informe
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dock Inferior */}
      <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[92%] glass rounded-[24px] p-2 flex justify-between items-center border border-white/10 shadow-2xl z-50">
        <button className="flex-1 flex flex-col items-center justify-center p-3 text-orange-500">
          <i className="fas fa-mountain-sun text-lg"></i>
          <span className="text-[8px] mt-1 font-black">NAV</span>
        </button>
        <button className="flex-1 flex flex-col items-center justify-center p-3 text-slate-500">
          <i className="fas fa-map-marked-alt text-lg"></i>
          <span className="text-[8px] mt-1 font-black">MAPA</span>
        </button>
        
        <div className="relative -mt-12">
            <div className="w-16 h-16 bg-gradient-to-br from-orange-400 to-orange-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-orange-500/50 border-[6px] border-slate-950 active:scale-90 transition-all">
                <i className="fas fa-compass text-white text-2xl"></i>
            </div>
        </div>

        <button className="flex-1 flex flex-col items-center justify-center p-3 text-slate-500">
          <i className="fas fa-bolt text-lg"></i>
          <span className="text-[8px] mt-1 font-black">KIT</span>
        </button>
        <button className="flex-1 flex flex-col items-center justify-center p-3 text-red-500/60">
          <i className="fas fa-triangle-exclamation text-lg"></i>
          <span className="text-[8px] mt-1 font-black">S.O.S</span>
        </button>
      </nav>
    </div>
  );
};

export default App;
