import React, { useMemo, useState } from 'react';
import type { MiniLabId } from '../types';

interface PhysicsMiniLabProps {
  labId: MiniLabId;
}

const G = 9.8;

const KinematicsLab: React.FC = () => {
  const [v0, setV0] = useState(4);
  const [a, setA] = useState(-2);

  const T = 5;
  const x5 = v0 * T + 0.5 * a * T * T;
  const v5 = v0 + a * T;
  const tTurn = a !== 0 ? -v0 / a : NaN;
  const hasTurn = Number.isFinite(tTurn) && tTurn > 0 && tTurn < T;

  const { xPath, vPath, xZeroY, vZeroY, turnPx, xMin, xMax, vMin, vMax } = useMemo(() => {
    const N = 50;
    const xs: number[] = [];
    const vs: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = (T * i) / N;
      xs.push(v0 * t + 0.5 * a * t * t);
      vs.push(v0 + a * t);
    }
    const rawXMin = Math.min(0, ...xs);
    const rawXMax = Math.max(0, ...xs);
    const xPad = Math.max(2, (rawXMax - rawXMin) * 0.12);
    const _xMin = rawXMin - xPad;
    const _xMax = rawXMax + xPad;

    const rawVMin = Math.min(0, ...vs);
    const rawVMax = Math.max(0, ...vs);
    const vPad = Math.max(2, (rawVMax - rawVMin) * 0.12);
    const _vMin = rawVMin - vPad;
    const _vMax = rawVMax + vPad;

    const W = 220;
    const H = 110;
    const padL = 28;
    const padR = 10;
    const padT = 12;
    const padB = 20;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const mapX = (t: number) => padL + (t / T) * plotW;
    const mapYx = (val: number) => padT + (1 - (val - _xMin) / Math.max(1e-6, _xMax - _xMin)) * plotH;
    const mapYv = (val: number) => padT + (1 - (val - _vMin) / Math.max(1e-6, _vMax - _vMin)) * plotH;

    const _xPath = xs
      .map((val, i) => `${i === 0 ? 'M' : 'L'}${mapX((T * i) / N).toFixed(1)},${mapYx(val).toFixed(1)}`)
      .join(' ');
    const _vPath = vs
      .map((val, i) => `${i === 0 ? 'M' : 'L'}${mapX((T * i) / N).toFixed(1)},${mapYv(val).toFixed(1)}`)
      .join(' ');

    return {
      xPath: _xPath,
      vPath: _vPath,
      xZeroY: mapYx(0),
      vZeroY: mapYv(0),
      turnPx: hasTurn ? mapX(tTurn) : null,
      xMin: _xMin,
      xMax: _xMax,
      vMin: _vMin,
      vMax: _vMax,
    };
  }, [v0, a, hasTurn, tTurn]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded p-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1" dir="ltr">
            <span>x(t) [m]</span>
            <span className="font-mono text-[10px]">t ∈ [0, 5] s</span>
          </div>
          <svg style={{ direction: 'ltr' }} viewBox="0 0 220 110" className="w-full h-auto block" role="img" aria-label="x(t) graph">
            <rect x="28" y="12" width="182" height="78" fill="none" stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
            <line x1="28" y1={xZeroY} x2="210" y2={xZeroY} stroke="currentColor" className="text-slate-400 dark:text-slate-600" strokeWidth="1" strokeDasharray="3 3" />
            {turnPx !== null && (
              <line x1={turnPx} y1="12" x2={turnPx} y2="90" stroke="#D97706" strokeWidth="1" strokeDasharray="3 2" />
            )}
            <path d={xPath} fill="none" stroke="#1D4ED8" strokeWidth="2" />
            <text x="24" y="18" textAnchor="end" fontSize="8" fill="currentColor" className="text-slate-500 font-mono">{xMax.toFixed(0)}</text>
            <text x="24" y="90" textAnchor="end" fontSize="8" fill="currentColor" className="text-slate-500 font-mono">{xMin.toFixed(0)}</text>
            <text x="28" y="102" fontSize="8" fill="currentColor" className="text-slate-500 font-mono">0</text>
            <text x="210" y="102" textAnchor="end" fontSize="8" fill="currentColor" className="text-slate-500 font-mono">5s</text>
          </svg>
        </div>

        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded p-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1" dir="ltr">
            <span>v(t) [m/s]</span>
            <span className="font-mono text-[10px]">slope = a</span>
          </div>
          <svg style={{ direction: 'ltr' }} viewBox="0 0 220 110" className="w-full h-auto block" role="img" aria-label="v(t) graph">
            <rect x="28" y="12" width="182" height="78" fill="none" stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
            <line x1="28" y1={vZeroY} x2="210" y2={vZeroY} stroke="currentColor" className="text-slate-400 dark:text-slate-600" strokeWidth="1" strokeDasharray="3 3" />
            {turnPx !== null && (
              <>
                <line x1={turnPx} y1="12" x2={turnPx} y2="90" stroke="#D97706" strokeWidth="1" strokeDasharray="3 2" />
                <circle cx={turnPx} cy={vZeroY} r="3" fill="#D97706" />
              </>
            )}
            <path d={vPath} fill="none" stroke="#059669" strokeWidth="2" />
            <text x="24" y="18" textAnchor="end" fontSize="8" fill="currentColor" className="text-slate-500 font-mono">{vMax.toFixed(0)}</text>
            <text x="24" y="90" textAnchor="end" fontSize="8" fill="currentColor" className="text-slate-500 font-mono">{vMin.toFixed(0)}</text>
            <text x="28" y="102" fontSize="8" fill="currentColor" className="text-slate-500 font-mono">0</text>
            <text x="210" y="102" textAnchor="end" fontSize="8" fill="currentColor" className="text-slate-500 font-mono">5s</text>
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs" dir="ltr">
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>v₀</span>
            <span>{v0.toFixed(1)} m/s</span>
          </div>
          <input type="range" min={-10} max={10} step={0.5} value={v0} onChange={(e) => setV0(parseFloat(e.target.value))} className="w-full accent-blue-700" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>a</span>
            <span>{a.toFixed(1)} m/s²</span>
          </div>
          <input type="range" min={-5} max={5} step={0.5} value={a} onChange={(e) => setA(parseFloat(e.target.value))} className="w-full accent-emerald-700" />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono tabular-nums" dir="ltr">
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">x(5)</div>
          <div className="font-bold text-blue-700 dark:text-blue-400">{x5.toFixed(1)} m</div>
        </div>
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">v(5)</div>
          <div className="font-bold text-emerald-700 dark:text-emerald-400">{v5.toFixed(1)} m/s</div>
        </div>
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">t_turn</div>
          <div className="font-bold text-amber-700 dark:text-amber-400">{hasTurn ? `${tTurn.toFixed(2)} s` : '—'}</div>
        </div>
      </div>
    </div>
  );
};

const ProjectileLab: React.FC = () => {
  const [v0, setV0] = useState(25);
  const [theta, setTheta] = useState(35);

  const rad = (theta * Math.PI) / 180;
  const compDeg = 90 - theta;
  const radC = (compDeg * Math.PI) / 180;

  const tFlight = (2 * v0 * Math.sin(rad)) / G;
  const hMax = (v0 * v0 * Math.sin(rad) * Math.sin(rad)) / (2 * G);
  const range = (v0 * v0 * Math.sin(2 * rad)) / G;

  const { mainPath, compPath, maxR, maxH } = useMemo(() => {
    const _maxR = Math.max(10, (40 * 40) / G);
    const _maxH = Math.max(5, (40 * 40 * 0.94) / (2 * G));
    const W = 420;
    const H = 165;
    const padL = 32;
    const padR = 14;
    const padT = 14;
    const padB = 24;
    const pW = W - padL - padR;
    const pH = H - padT - padB;

    const buildPath = (angleRad: number) => {
      const tf = (2 * v0 * Math.sin(angleRad)) / G;
      const pts: string[] = [];
      for (let i = 0; i <= 40; i++) {
        const t = (tf * i) / 40;
        const x = v0 * Math.cos(angleRad) * t;
        const y = Math.max(0, v0 * Math.sin(angleRad) * t - 0.5 * G * t * t);
        const px = padL + (x / _maxR) * pW;
        const py = padT + (1 - y / _maxH) * pH;
        pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
      }
      return pts.join(' ');
    };

    return {
      mainPath: buildPath(rad),
      compPath: buildPath(radC),
      maxR: _maxR,
      maxH: _maxH,
    };
  }, [v0, rad, radC]);

  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded p-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1" dir="ltr">
          <span>y(x) trajectory</span>
          <span className="font-mono text-[10px]">
            <span className="text-blue-700 dark:text-blue-400">― {theta}°</span>
            {' · '}
            <span className="text-slate-500">╌ {compDeg}°</span>
          </span>
        </div>
        <svg style={{ direction: 'ltr' }} viewBox="0 0 420 165" className="w-full h-auto block" role="img" aria-label="Projectile trajectory">
          <rect x="32" y="14" width="374" height="127" fill="none" stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
          <path d={compPath} fill="none" stroke="currentColor" className="text-slate-400 dark:text-slate-500" strokeWidth="1.5" strokeDasharray="5 4" />
          <path d={mainPath} fill="none" stroke="#1D4ED8" strokeWidth="2.2" />
          <text x="27" y="20" textAnchor="end" fontSize="9" fill="currentColor" className="text-slate-500 font-mono">{maxH.toFixed(0)}m</text>
          <text x="27" y="141" textAnchor="end" fontSize="9" fill="currentColor" className="text-slate-500 font-mono">0</text>
          <text x="32" y="155" fontSize="9" fill="currentColor" className="text-slate-500 font-mono">0</text>
          <text x="406" y="155" textAnchor="end" fontSize="9" fill="currentColor" className="text-slate-500 font-mono">{maxR.toFixed(0)} m</text>
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs" dir="ltr">
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>v₀</span>
            <span>{v0} m/s</span>
          </div>
          <input type="range" min={10} max={40} step={1} value={v0} onChange={(e) => setV0(parseFloat(e.target.value))} className="w-full accent-blue-700" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>θ</span>
            <span>{theta}° (comp {compDeg}°)</span>
          </div>
          <input type="range" min={15} max={75} step={1} value={theta} onChange={(e) => setTheta(parseFloat(e.target.value))} className="w-full accent-blue-700" />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono tabular-nums" dir="ltr">
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">R</div>
          <div className="font-bold text-blue-700 dark:text-blue-400">{range.toFixed(1)} m</div>
        </div>
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">H_max</div>
          <div className="font-bold text-emerald-700 dark:text-emerald-400">{hMax.toFixed(1)} m</div>
        </div>
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">t_flight</div>
          <div className="font-bold text-amber-700 dark:text-amber-400">{tFlight.toFixed(2)} s</div>
        </div>
      </div>
    </div>
  );
};

const InclineLab: React.FC = () => {
  const [theta, setTheta] = useState(30);
  const [muS, setMuS] = useState(0.45);
  const [muK, setMuK] = useState(0.3);

  const rad = (theta * Math.PI) / 180;
  const isSliding = Math.tan(rad) > muS;
  const accel = isSliding ? Math.max(0, G * (Math.sin(rad) - muK * Math.cos(rad))) : 0;

  // Geometry for SVG ramp
  const bx1 = 70;
  const by1 = 150;
  const baseLen = 220;
  const rampH = Math.min(115, baseLen * Math.tan(rad));
  const actualBase = rampH / Math.tan(rad);
  const bx2 = bx1 + actualBase;
  const by2 = by1;
  const topX = bx2;
  const topY = by1 - rampH;

  // Block center halfway along slope
  const midX = (bx1 + topX) / 2;
  const midY = (by1 + topY) / 2;

  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded p-2">
        <div className="flex items-center justify-between text-xs font-bold mb-1">
          <span
            className={`px-2 py-0.5 rounded border text-[11px] font-bold ${
              isSliding
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
            }`}
          >
            {isSliding ? 'ينزلق' : 'ساكن'}
          </span>
          <span dir="ltr" className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
            a = {accel.toFixed(2)} m/s²
          </span>
        </div>

        <svg style={{ direction: 'ltr' }} viewBox="0 0 360 170" className="w-full h-auto block" role="img" aria-label="Inclined plane force diagram">
          <defs>
            <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#1D4ED8" />
            </marker>
            <marker id="arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#DC2626" />
            </marker>
            <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#059669" />
            </marker>
            <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#D97706" />
            </marker>
          </defs>

          {/* Wedge */}
          <polygon
            points={`${bx1},${by1} ${bx2},${by2} ${topX},${topY}`}
            fill="currentColor"
            className="text-slate-100 dark:text-slate-800/70"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <polyline
            points={`${bx1},${by1} ${bx2},${by2} ${topX},${topY} ${bx1},${by1}`}
            fill="none"
            stroke="#64748B"
            strokeWidth="1.5"
          />
          <text x={bx1 + 30} y={by1 - 6} fontSize="10" fill="#475569" className="font-mono">{theta}°</text>

          {/* Block & rotated forces */}
          <g transform={`translate(${midX}, ${midY}) rotate(${-theta})`}>
            <rect x="-18" y="-24" width="36" height="24" rx="2" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
            <text x="0" y="-9" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0F172A">m</text>
            {/* Normal force */}
            <line x1="0" y1="-24" x2="0" y2="-62" stroke="#1D4ED8" strokeWidth="2" markerEnd="url(#arr-blue)" />
            <text x="6" y="-56" fontSize="10" fontWeight="bold" fill="#1D4ED8">N</text>
            {/* Friction up the slope */}
            <line x1="18" y1="-12" x2={isSliding ? 46 : 56} y2="-12" stroke="#D97706" strokeWidth="2" markerEnd="url(#arr-amber)" />
            <text x={isSliding ? 48 : 58} y="-14" fontSize="10" fontWeight="bold" fill="#D97706">{isSliding ? 'f_k' : 'f_s'}</text>
            {/* mg sin theta down the slope */}
            <line x1="-18" y1="-12" x2="-58" y2="-12" stroke="#059669" strokeWidth="2" markerEnd="url(#arr-green)" />
            <text x="-60" y="-17" textAnchor="end" fontSize="9" fontWeight="bold" fill="#059669">mg sinθ</text>
          </g>

          {/* Gravity vector straight down */}
          <line x1={midX} y1={midY - 8} x2={midX} y2={Math.min(162, midY + 46)} stroke="#DC2626" strokeWidth="2" markerEnd="url(#arr-red)" />
          <text x={midX + 6} y={Math.min(160, midY + 42)} fontSize="10" fontWeight="bold" fill="#DC2626">mg</text>
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs" dir="ltr">
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>θ</span>
            <span>{theta}°</span>
          </div>
          <input type="range" min={5} max={60} step={1} value={theta} onChange={(e) => setTheta(parseFloat(e.target.value))} className="w-full accent-blue-700" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>μ_s</span>
            <span>{muS.toFixed(2)}</span>
          </div>
          <input type="range" min={0} max={0.8} step={0.05} value={muS} onChange={(e) => setMuS(parseFloat(e.target.value))} className="w-full accent-amber-600" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>μ_k</span>
            <span>{muK.toFixed(2)}</span>
          </div>
          <input type="range" min={0} max={0.6} step={0.05} value={muK} onChange={(e) => setMuK(parseFloat(e.target.value))} className="w-full accent-emerald-700" />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono tabular-nums" dir="ltr">
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">tan θ</div>
          <div className="font-bold text-slate-900 dark:text-slate-100">{Math.tan(rad).toFixed(2)}</div>
        </div>
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">μ_s</div>
          <div className="font-bold text-amber-700 dark:text-amber-400">{muS.toFixed(2)}</div>
        </div>
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">a</div>
          <div className="font-bold text-blue-700 dark:text-blue-400">{accel.toFixed(2)} m/s²</div>
        </div>
      </div>
    </div>
  );
};

const CollisionLab: React.FC = () => {
  const [m1, setM1] = useState(4);
  const [m2, setM2] = useState(2);
  const [v1i, setV1i] = useState(6);
  const [v2i, setV2i] = useState(-2);
  const [mode, setMode] = useState<'elastic' | 'inelastic'>('elastic');

  const p1i = m1 * v1i;
  const p2i = m2 * v2i;
  const pTot = p1i + p2i;
  const kInit = 0.5 * m1 * v1i * v1i + 0.5 * m2 * v2i * v2i;

  const v1f =
    mode === 'elastic'
      ? ((m1 - m2) / (m1 + m2)) * v1i + ((2 * m2) / (m1 + m2)) * v2i
      : pTot / (m1 + m2);
  const v2f =
    mode === 'elastic'
      ? ((2 * m1) / (m1 + m2)) * v1i + ((m2 - m1) / (m1 + m2)) * v2i
      : pTot / (m1 + m2);

  const p1f = m1 * v1f;
  const p2f = m2 * v2f;
  const kFinal = 0.5 * m1 * v1f * v1f + 0.5 * m2 * v2f * v2f;
  const deltaK = Math.max(0, kInit - kFinal);

  const maxAbsP = Math.max(10, Math.abs(p1i), Math.abs(p2i), Math.abs(p1f), Math.abs(p2f), Math.abs(pTot));
  const zeroX = 210;
  const barScale = 145 / maxAbsP;

  const bar = (val: number, y: number, color: string, label: string) => {
    const w = Math.abs(val) * barScale;
    const x = val >= 0 ? zeroX : zeroX - w;
    return (
      <g>
        <text x="8" y={y + 11} fontSize="10" fontWeight="bold" fill="currentColor" className="text-slate-600 dark:text-slate-400 font-mono">
          {label}
        </text>
        <rect x={x} y={y} width={Math.max(1, w)} height="14" rx="1" fill={color} />
        <text x={val >= 0 ? x + w + 4 : x - 4} y={y + 11} textAnchor={val >= 0 ? 'start' : 'end'} fontSize="9" fill="currentColor" className="text-slate-700 dark:text-slate-300 font-mono">
          {val.toFixed(1)}
        </text>
      </g>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('elastic')}
            className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
              mode === 'elastic' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            مرن
          </button>
          <button
            type="button"
            onClick={() => setMode('inelastic')}
            className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
              mode === 'inelastic' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            غير مرن
          </button>
        </div>
        <span dir="ltr" className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
          p_tot = {pTot.toFixed(1)} kg·m/s
        </span>
      </div>

      <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded p-2">
        <svg style={{ direction: 'ltr' }} viewBox="0 0 420 120" className="w-full h-auto block" role="img" aria-label="1D momentum bars">
          <line x1={zeroX} y1="6" x2={zeroX} y2="114" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />
          {bar(p1i, 10, '#1D4ED8', 'p₁ᵢ')}
          {bar(p2i, 30, '#059669', 'p₂ᵢ')}
          <line x1="6" y1="52" x2="414" y2="52" stroke="#CBD5E1" strokeWidth="1" />
          {bar(p1f, 60, '#1D4ED8', 'p₁f')}
          {bar(p2f, 80, '#059669', 'p₂f')}
          {bar(pTot, 100, '#D97706', 'p_tot')}
        </svg>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs" dir="ltr">
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>m₁</span><span>{m1.toFixed(1)}kg</span>
          </div>
          <input type="range" min={1} max={10} step={0.5} value={m1} onChange={(e) => setM1(parseFloat(e.target.value))} className="w-full accent-blue-700" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>m₂</span><span>{m2.toFixed(1)}kg</span>
          </div>
          <input type="range" min={1} max={10} step={0.5} value={m2} onChange={(e) => setM2(parseFloat(e.target.value))} className="w-full accent-emerald-700" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>v₁ᵢ</span><span>{v1i.toFixed(1)}</span>
          </div>
          <input type="range" min={1} max={10} step={0.5} value={v1i} onChange={(e) => setV1i(parseFloat(e.target.value))} className="w-full accent-blue-700" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between font-mono font-bold text-slate-700 dark:text-slate-300">
            <span>v₂ᵢ</span><span>{v2i.toFixed(1)}</span>
          </div>
          <input type="range" min={-10} max={5} step={0.5} value={v2i} onChange={(e) => setV2i(parseFloat(e.target.value))} className="w-full accent-emerald-700" />
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs font-mono tabular-nums" dir="ltr">
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">v₁f</div>
          <div className="font-bold text-blue-700 dark:text-blue-400">{v1f.toFixed(2)} m/s</div>
        </div>
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">v₂f</div>
          <div className="font-bold text-emerald-700 dark:text-emerald-400">{v2f.toFixed(2)} m/s</div>
        </div>
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">p_tot</div>
          <div className="font-bold text-amber-700 dark:text-amber-400">{pTot.toFixed(1)}</div>
        </div>
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded py-1.5 px-2">
          <div className="text-[10px] text-slate-500">ΔK_lost</div>
          <div className="font-bold text-rose-700 dark:text-rose-400">{deltaK.toFixed(1)} J</div>
        </div>
      </div>
    </div>
  );
};

const LAB_TITLE: Record<MiniLabId, string> = {
  kinematics: 'مختبر الحركة',
  projectile: 'مختبر المقذوفات',
  incline: 'مختبر السطح المائل',
  collision: 'مختبر التصادمات',
};

export const PhysicsMiniLab: React.FC<PhysicsMiniLabProps> = ({ labId }) => {
  return (
    <div
      data-mini-lab={labId}
      className="border border-slate-200 dark:border-slate-800 rounded-md bg-[#FAFAF9] dark:bg-[#0B0F14] p-3 space-y-2.5 overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-extrabold text-slate-800 dark:text-slate-200">
          {LAB_TITLE[labId]}
        </span>
        <span className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-400">
          تفاعلي
        </span>
      </div>

      {labId === 'kinematics' && <KinematicsLab />}
      {labId === 'projectile' && <ProjectileLab />}
      {labId === 'incline' && <InclineLab />}
      {labId === 'collision' && <CollisionLab />}
    </div>
  );
};
