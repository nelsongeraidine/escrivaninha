import { useEffect, useState } from 'react';

const VISIBLE_MS = 10_000;

interface Props {
  page: number;
  onReturn: () => void;
  /** Precisa ser estável entre renders: mudá-lo reinicia a contagem. */
  onExpire: () => void;
}

/** Atalho temporário para desfazer um salto feito pelo sumário ou pela busca. */
export function ReturnPill({ page, onReturn, onExpire }: Props) {
  // Mouse em cima ou foco: quem está prestes a clicar não pode ver o alvo sumir.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  useEffect(() => {
    if (paused) return;
    const t = window.setTimeout(onExpire, VISIBLE_MS);
    return () => window.clearTimeout(t);
  }, [paused, page, onExpire]);

  return (
    <div className="return-pill" role="status">
      <button type="button" onClick={onReturn}
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
        Voltar à página {page}
      </button>
    </div>
  );
}
