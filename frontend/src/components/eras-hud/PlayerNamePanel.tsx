/** Cadastro do visitante antes de jogar: o nome identifica a pessoa no ranking. */
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Delete, Pencil, UserPlus } from 'lucide-react';
import { EventBus } from '../../core/EventBus';
import { ApiError, NAME_MAX, NAME_MIN, clearSessionPlayer, enterWithName, forgetPlayer, getSavedPlayer, normalizeName } from '../../core/api';
import type { Jogador } from '../../core/api';
import { PixelPanel } from './screenKit';
import { useInputMode } from './hooks';

const ACCENT = '#22D3EE';

export default function PlayerNamePanel({ onDone, onBack }: { onDone: (j: Jogador | null) => void; onBack: () => void }) {
  /** Jogador salvo neste aparelho: entra direto, sem digitar de novo. */
  const [saved, setSaved] = useState(() => getSavedPlayer());
  const [nome, setNome] = useState(() => saved?.nome ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  /**
   * Celular/tablet: teclado arcade do próprio jogo em vez do teclado do sistema. Com o celular deitado
   * o teclado do iPhone deixa ~86 px visíveis e cobre o campo: não há layout que caiba nisso.
   */
  const inputMode = useInputMode();
  const touch = inputMode === 'touch' || !!window.matchMedia?.('(pointer: coarse)').matches;

  useEffect(() => {
    if (saved || touch) return;
    inputRef.current?.focus();
  }, [saved, touch]);

  // Tela "bem-vindo de volta": Enter continua, Esc volta.
  const submitRef = useRef<(raw?: string) => Promise<void>>();
  useEffect(() => {
    if (!saved) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.repeat) {
        e.preventDefault();
        void submitRef.current?.(saved.nome);
      } else if (e.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saved, onBack]);

  const switchPlayer = () => {
    EventBus.emit('PLAY_SFX', { sound: 'click' });
    forgetPlayer();
    setSaved(null);
    setNome('');
    setError(null);
    setOffline(false);
  };

  const len = normalizeName(nome).length;
  const valid = len >= NAME_MIN && len <= NAME_MAX;

  const submit = async (raw = nome) => {
    if (busy) return;
    const n = normalizeName(raw).length;
    if (n < NAME_MIN || n > NAME_MAX) {
      setError(`Use de ${NAME_MIN} a ${NAME_MAX} caracteres.`);
      EventBus.emit('PLAY_SFX', { sound: 'error' });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const j = await enterWithName(raw);
      EventBus.emit('PLAY_SFX', { sound: 'click' });
      onDone(j);
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError('server', 'Erro inesperado.');
      EventBus.emit('PLAY_SFX', { sound: 'error' });
      if (err.kind === 'conflict') setError('Esse nome já está no ranking. Escolha outro (ex.: adicione um sobrenome).');
      else if (err.kind === 'offline' || err.kind === 'server') {
        setOffline(true);
        setError('Não foi possível falar com o ranking agora.');
      } else setError(err.message);
      if (!touch) inputRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  submitRef.current = submit;

  const skip = () => {
    EventBus.emit('PLAY_SFX', { sound: 'click' });
    clearSessionPlayer();
    onDone(null);
  };

  if (saved) {
    return (
      <motion.div className="w-full max-w-md" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <PixelPanel accent={ACCENT}>
          <div className="flex flex-col gap-4 text-left">
            <div>
              <div className="font-pixel text-[12px] text-cyan-300 sm:text-[14px]">BEM-VINDO DE VOLTA!</div>
              <p className="mt-2 font-terminal text-[20px] leading-tight text-slate-300">Você está jogando como:</p>
              {/* Tocar no nome também troca de jogador (atalho óbvio para quem quer outro nome). */}
              <button
                type="button"
                onClick={switchPlayer}
                className="mt-2 flex w-full items-center gap-3 bg-[#05060A] px-3 py-3 text-left hover:brightness-125"
                style={{ boxShadow: `inset 0 0 0 2px ${ACCENT}` }}
                aria-label={`Jogando como ${saved.nome}. Tocar para trocar de jogador`}
              >
                <span className="min-w-0 flex-1 truncate font-pixel text-[14px] uppercase tracking-wider text-white sm:text-[16px]">{saved.nome}</span>
                <span className="flex shrink-0 items-center gap-1.5 font-pixel text-[9px] text-cyan-300">
                  <Pencil size={14} /> TROCAR
                </span>
              </button>
              {error && (
                <p className="mt-2 font-terminal text-[18px] text-rose-400" role="alert">
                  {error}
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit(saved.nome)}
              className="truncate px-4 py-3 font-pixel text-[13px] text-[#07080D] disabled:opacity-60 sm:text-[15px]"
              style={{ background: ACCENT, boxShadow: `0 0 24px ${ACCENT}55, inset 0 -4px 0 rgba(0,0,0,.25)` }}
            >
              {busy ? 'CONECTANDO…' : '▶ CONTINUAR'}
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={onBack} className="flex-1 px-3 py-2 font-pixel text-[10px] text-slate-300" style={{ boxShadow: 'inset 0 0 0 2px #33415588' }}>
                VOLTAR
              </button>
              <button
                type="button"
                onClick={switchPlayer}
                className="flex flex-1 items-center justify-center gap-2 px-3 py-2 font-pixel text-[10px] text-cyan-300"
                style={{ boxShadow: `inset 0 0 0 2px ${ACCENT}88` }}
              >
                <UserPlus size={14} /> NOVO JOGADOR
              </button>
            </div>
            {offline && (
              <button type="button" onClick={skip} className="font-pixel text-[9px] text-amber-300 underline">
                JOGAR SEM RANKING
              </button>
            )}
          </div>
        </PixelPanel>
      </motion.div>
    );
  }

  const help = (
    <span id="nome-ajuda" className="flex justify-between gap-3 font-terminal text-[18px] leading-tight">
      <span className={error ? 'text-rose-400' : 'text-slate-500'} role={error ? 'alert' : undefined}>
        {error ?? `${NAME_MIN} a ${NAME_MAX} caracteres`}
      </span>
      <span className={len > NAME_MAX || (len > 0 && len < NAME_MIN) ? 'text-rose-400' : 'text-slate-500'}>
        {len}/{NAME_MAX}
      </span>
    </span>
  );

  const secondary = (
    <div className="flex gap-2">
      <button type="button" onClick={onBack} className="flex-1 px-3 py-2 font-pixel text-[10px] text-slate-300" style={{ boxShadow: 'inset 0 0 0 2px #33415588' }}>
        VOLTAR
      </button>
      <button
        type="button"
        onClick={skip}
        className="flex-1 px-3 py-2 font-pixel text-[10px]"
        style={{ color: offline ? '#FACC15' : '#94A3B8', boxShadow: `inset 0 0 0 2px ${offline ? '#FACC1588' : '#33415588'}` }}
      >
        JOGAR SEM RANKING
      </button>
    </div>
  );

  if (touch) {
    const type = (k: ArcadeKey) => {
      if (busy) return;
      setError(null);
      if (k === 'OK') {
        void submit();
        return;
      }
      if (k === 'DEL') {
        setNome((n) => n.slice(0, -1));
        return;
      }
      setNome((n) => {
        if (n.length >= NAME_MAX) return n;
        if (k === ' ') return n.length === 0 || n.endsWith(' ') ? n : `${n} `;
        // Primeira letra de cada palavra maiúscula, o resto minúscula ("Maria Clara").
        const startWord = n.length === 0 || n.endsWith(' ') || n.endsWith('-');
        return n + (startWord ? k : k.toLowerCase());
      });
    };
    return (
      // Largo de propósito: no celular as teclas precisam de área de toque (≈80×60 px).
      <motion.div className="w-full max-w-4xl" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <PixelPanel accent={ACCENT}>
          <div className="flex flex-col gap-2.5 text-left">
            <div className="flex items-baseline justify-between gap-3">
              <span className={`font-pixel text-[13px] ${error ? 'text-rose-400' : 'text-cyan-300'}`} role={error ? 'alert' : undefined}>
                {error ? <span className="font-terminal text-[22px] leading-none">{error}</span> : 'QUEM ESTÁ JOGANDO?'}
              </span>
              <span className={`shrink-0 font-terminal text-[20px] ${len > 0 && len < NAME_MIN ? 'text-rose-400' : 'text-slate-500'}`}>
                {len}/{NAME_MAX} · mín. {NAME_MIN}
              </span>
            </div>
            {/* "Visor" do nome no lugar do campo de texto: não abre o teclado do sistema. */}
            <div
              className="flex min-h-[52px] items-center bg-[#05060A] px-4 font-pixel text-[20px] uppercase tracking-wider text-white"
              style={{ boxShadow: `inset 0 0 0 2px ${error ? '#F43F5E' : valid ? ACCENT : '#334155'}` }}
              aria-live="polite"
            >
              {nome ? <span className="truncate">{nome}</span> : <span className="text-slate-600">TOQUE AS LETRAS</span>}
              <span className="eras-blink ml-0.5" style={{ color: ACCENT }}>
                _
              </span>
            </div>
            <ArcadeKeyboard onKey={type} canSubmit={valid && !busy} busy={busy} />
            {secondary}
          </div>
        </PixelPanel>
      </motion.div>
    );
  }

  return (
    <motion.div className="w-full max-w-md" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
      <PixelPanel accent={ACCENT}>
        <form
          className="flex flex-col gap-4 text-left"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div>
            <div className="font-pixel text-[12px] text-cyan-300 sm:text-[14px]">QUEM ESTÁ JOGANDO?</div>
            <p className="mt-2 font-terminal text-[20px] leading-tight text-slate-300">
              Seu nome entra no ranking. Vale a sua <span className="text-cyan-300">melhor partida</span>, e o que decide a
              posição é o <span className="text-cyan-300">tempo</span>.
            </p>
          </div>
          <label className="flex flex-col gap-2">
            <span className="font-pixel text-[9px] text-slate-400">SEU NOME</span>
            <input
              ref={inputRef}
              value={nome}
              maxLength={NAME_MAX}
              autoComplete="nickname"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="go"
              disabled={busy}
              // Impede que as teclas cheguem ao jogo (Phaser captura Espaço/setas na janela).
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Escape') onBack();
              }}
              onChange={(e) => {
                setNome(e.target.value);
                setError(null);
              }}
              className="w-full bg-[#05060A] px-3 py-3 font-pixel text-[14px] uppercase tracking-wider text-white outline-none sm:text-[16px]"
              style={{ boxShadow: `inset 0 0 0 2px ${error ? '#F43F5E' : valid ? ACCENT : '#334155'}` }}
              placeholder="DIGITE AQUI"
              aria-invalid={!!error}
              aria-describedby="nome-ajuda"
            />
            {help}
          </label>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-3 font-pixel text-[13px] text-[#07080D] transition-opacity disabled:opacity-60 sm:text-[15px]"
            style={{ background: valid ? ACCENT : '#475569', boxShadow: `0 0 24px ${ACCENT}55, inset 0 -4px 0 rgba(0,0,0,.25)` }}
          >
            {busy ? 'CONECTANDO…' : '▶ CONFIRMAR'}
          </button>
          {secondary}
        </form>
      </PixelPanel>
    </motion.div>
  );
}

type ArcadeKey = string;
const ROWS = ['QWERTYUIOP', 'ASDFGHJKLÇ', 'ZXCVBNM-'];

/** Teclado em pixel na própria tela (celular): letras, Ç, hífen, espaço, apagar e OK. */
function ArcadeKeyboard({ onKey, canSubmit, busy }: { onKey: (k: ArcadeKey) => void; canSubmit: boolean; busy: boolean }) {
  const press = (k: ArcadeKey) => (e: ReactPointerEvent) => {
    e.preventDefault(); // resposta imediata no toque, sem esperar o "click"
    EventBus.emit('PLAY_SFX', { sound: 'click' });
    onKey(k);
  };
  const key = (label: ReactNode, k: ArcadeKey, extra = '', style?: CSSProperties) => (
    <button
      key={k}
      type="button"
      aria-label={k === 'DEL' ? 'Apagar' : k === ' ' ? 'Espaço' : k === 'OK' ? 'Confirmar' : k}
      onPointerDown={press(k)}
      className={`flex h-[60px] min-w-0 flex-1 select-none items-center justify-center font-pixel text-[20px] text-slate-100 active:brightness-150 ${extra}`}
      style={{ background: '#151826', boxShadow: 'inset 0 0 0 1px #33415599, inset 0 -3px 0 #0008', touchAction: 'manipulation', ...style }}
    >
      {label}
    </button>
  );
  return (
    <div className="flex flex-col gap-2">
      {ROWS.map((row, i) => (
        <div key={row} className="flex gap-2">
          {[...row].map((c) => key(c, c))}
          {i === 2 && key(<Delete size={30} />, 'DEL', 'flex-[2]', { color: '#FDA4AF' })}
        </div>
      ))}
      <div className="flex gap-2">
        {key('ESPAÇO', ' ', 'flex-[5] text-[15px]')}
        {key(busy ? '…' : 'OK ▶', 'OK', 'flex-[3]', {
          background: canSubmit ? ACCENT : '#334155',
          color: canSubmit ? '#07080D' : '#94A3B8',
        })}
      </div>
    </div>
  );
}
