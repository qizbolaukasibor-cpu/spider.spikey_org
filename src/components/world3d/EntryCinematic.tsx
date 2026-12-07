import React, { useEffect, useState } from 'react';
import { Coins, Crown, Gem, KeyRound, Play, Shield, Sparkles, UserPlus, X } from 'lucide-react';
import { PlayerSaveData, SeasonTheme, SkinDef } from '../../types/spider3d';

interface EntryCinematicProps {
  save: PlayerSaveData;
  equippedSkin: SkinDef;
  season: SeasonTheme;
  onEnterWorld: () => void;
  onRegisterPlayer: (name: string) => { ok: boolean; error?: string };
  onSwitchOwnerVip: () => void;
  onCreatorLogin: (code: string) => { ok: boolean; error?: string };
}

export const EntryCinematic: React.FC<EntryCinematicProps> = ({
  save,
  equippedSkin,
  season,
  onEnterWorld,
  onRegisterPlayer,
  onSwitchOwnerVip,
  onCreatorLogin,
}) => {
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(14);
  const [newName, setNewName] = useState('');
  const [showRegister, setShowRegister] = useState(false);
  const [showCreatorModal, setShowCreatorModal] = useState(false);
  const [creatorCode, setCreatorCode] = useState('');
  const [authFeedback, setAuthFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 140);
    const start = performance.now();
    const durationMs = 950;
    let rafId = 0;

    const step = (now: number) => {
      const ratio = Math.min(1, (now - start) / durationMs);
      const eased = Math.round(14 + ratio * 86);
      setProgress(eased);
      if (ratio < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);

    return () => {
      clearTimeout(t);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onRegisterPlayer(newName);
    if (res.ok) {
      setAuthFeedback({
        ok: true,
        text: `Akkaunt ochildi! Boshlang'ich 1 ta oddiy skin berildi.`,
      });
      setShowRegister(false);
      setNewName('');
    } else {
      setAuthFeedback({ ok: false, text: res.error || 'Ism kiriting.' });
    }
  };

  const handleCreatorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onCreatorLogin(creatorCode);
    if (res.ok) {
      setAuthFeedback({
        ok: true,
        text: 'CREATOR VIP AKKAUNT FAOL! Hamma narsa VIP (Lv.100, hamma skin/aura/case).',
      });
      setShowCreatorModal(false);
      setCreatorCode('');
    } else {
      setAuthFeedback({ ok: false, text: res.error || "Kod noto'g'ri!" });
    }
  };

  const statusLabel =
    progress < 42
      ? 'Initializing 3D Metropolis & Skybox...'
      : progress < 76
        ? 'Calibrating 5-Direction Web Physics...'
        : progress < 100
          ? 'Spawning Suit & Dynamic Traffic...'
          : 'Engine Ready';

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-between px-4 sm:px-6 py-6 sm:py-8 pointer-events-auto bg-gradient-to-b from-[#070B14]/75 via-[#070B14]/25 to-[#060912]/88 overflow-y-auto">
      {/* Top World & Active Account Status Banner */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 px-4 py-1.5 rounded-full border border-sky-400/35 bg-[#0A101D]/92 text-xs font-mono-num tracking-wider text-sky-300">
        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
        <span>SEASON: {season.replace('_', ' ')}</span>
        <span className="text-slate-600">|</span>
        <span className="text-amber-300">SUIT: {equippedSkin.name.toUpperCase()}</span>
        <span className="text-slate-600">|</span>
        <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-300 font-bold">
          {save.role === 'CREATOR' ? 'CREATOR VIP' : save.role === 'OWNER' ? 'OWNER VIP' : 'PLAYER'} · {save.playerName}
        </span>
      </div>

      {/* Upper-Center Hero Title Lockup + Account Gate (leaves lower viewport clear for 3D showcase) */}
      <div
        className={`flex flex-col items-center text-center max-w-2xl mt-2 transition-all duration-700 ${
          ready ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-md bg-rose-600/20 border border-rose-500/40 text-rose-300 text-xs font-bold tracking-[0.22em] mb-2">
          <Shield className="w-3.5 h-3.5" />
          100 LEVELS · AVENGERS · KAIJU BOSSES · PVP
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
          MARVEL <span className="text-amber-400">LEGACY</span>
        </h1>

        {/* Compact Account Gate Card */}
        <div
          data-testid="entry-account-panel"
          className="mt-3 w-full max-w-xl bg-[#080C17]/92 border border-slate-700/85 rounded-2xl p-3.5 text-left shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-sm text-white">
                {save.playerName}
              </span>
              {save.isVip && (
                <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                  {save.role} VIP
                </span>
              )}
              <span className="text-[11px] font-mono-num text-slate-400">LV.{save.level}</span>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono-num font-bold">
              <span className="text-amber-300 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" /> {save.coins.toLocaleString()}
              </span>
              <span className="text-cyan-300 flex items-center gap-1">
                <Gem className="w-3.5 h-3.5" /> {save.gems.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="btn-owner-vip"
              onClick={() => {
                onSwitchOwnerVip();
                setAuthFeedback({ ok: true, text: 'OWNER (VIP Pul) akkauntiga kirildi!' });
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5" /> OWNER (VIP PUL)
            </button>

            <button
              type="button"
              data-testid="btn-open-register"
              onClick={() => {
                setShowRegister((v) => !v);
                setShowCreatorModal(false);
                setAuthFeedback(null);
              }}
              className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> AKKAUNT OCHISH
            </button>

            <button
              type="button"
              data-testid="btn-creator-akk"
              onClick={() => {
                setShowCreatorModal(true);
                setShowRegister(false);
                setAuthFeedback(null);
              }}
              className="ml-auto px-3 py-1.5 rounded-xl bg-purple-600/25 hover:bg-purple-600/35 border border-purple-400/60 text-purple-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" /> CREATOR AKK
            </button>
          </div>

          {showRegister && (
            <form onSubmit={handleRegisterSubmit} className="mt-2.5 flex items-center gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                data-testid="register-name-input"
                maxLength={18}
                placeholder="Ismingizni yozing (1 ta oddiy skin beriladi)..."
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                data-testid="register-submit-btn"
                className="px-3.5 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs cursor-pointer"
              >
                OCHISH
              </button>
            </form>
          )}

          {authFeedback && (
            <div
              data-testid="entry-auth-feedback"
              className={`mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                authFeedback.ok
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-500/15 text-rose-300 border border-rose-500/40'
              }`}
            >
              {authFeedback.text}
            </div>
          )}
        </div>

        {/* Animated Loading Progress Indicator */}
        <div
          data-testid="entry-loading-bar"
          className="mt-3 w-full max-w-md bg-[#080C16]/90 border border-slate-700/75 rounded-xl px-4 py-2"
        >
          <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-300 mb-1">
            <span>{statusLabel}</span>
            <span className="text-amber-300 font-bold">{progress}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-emerald-400 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onEnterWorld}
          data-testid="enter-world-btn"
          className="mt-3.5 group inline-flex items-center gap-3 px-8 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-base sm:text-lg tracking-wide shadow-[0_0_35px_rgba(245,196,81,0.45)] transition-transform active:scale-95 cursor-pointer"
        >
          <Play className="w-5 h-5 fill-slate-950 transition-transform group-hover:translate-x-0.5" />
          ENTER MAIN MENU
        </button>
      </div>

      <div className="flex-1" />

      {/* Minimal Bottom Hint */}
      <div className="text-xs text-slate-300/85 font-mono-num tracking-wider bg-[#080C16]/85 px-4 py-1.5 rounded-lg border border-slate-800">
        WASD MOVE · SPACE JUMP · 1-5 WEB DIRECTION · LEFT CLICK / F SHOOT WEB · Q KILL BOSS · B/T CAR · ESC PAUSE
      </div>

      {/* CREATOR AKK Passcode Modal */}
      {showCreatorModal && (
        <div
          data-testid="creator-code-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <form
            onSubmit={handleCreatorSubmit}
            className="w-full max-w-sm rounded-2xl bg-[#0B101E] border border-purple-400/60 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="font-display font-extrabold text-base text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-purple-400" /> CREATOR AKKAUNT KODI
              </div>
              <button
                type="button"
                onClick={() => setShowCreatorModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-300">
              Creator VIP rejimiga kirish uchun maxfiy kodni kiriting:
            </p>
            <input
              type="text"
              value={creatorCode}
              onChange={(e) => setCreatorCode(e.target.value)}
              data-testid="creator-code-input"
              placeholder="Kodni yozing..."
              autoFocus
              className="mt-3 w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono-num text-sm tracking-widest focus:outline-none focus:border-purple-400"
            />
            {authFeedback && !authFeedback.ok && (
              <div
                data-testid="creator-code-error"
                className="mt-2 text-xs text-rose-400 font-semibold"
              >
                {authFeedback.text}
              </div>
            )}
            <div className="mt-4 flex gap-2">
              <button
                type="submit"
                data-testid="creator-code-submit"
                className="flex-1 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-display font-bold text-xs cursor-pointer"
              >
                CREATOR KIRISH
              </button>
              <button
                type="button"
                onClick={() => setShowCreatorModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                BEKOR
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

