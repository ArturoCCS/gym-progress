import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Envoltorio para filas de scroll horizontal (chips de RPE/RIR, navegador de
 * ejercicios, etc). Oculta la barra de scroll nativa del sistema — que en
 * varios navegadores se ve como una barra gris gruesa poco cuidada — y en su
 * lugar difumina los bordes solo cuando de verdad hay más contenido hacia
 * ese lado, para dar una pista visual sutil de que se puede seguir
 * deslizando sin ensuciar la interfaz.
 */
export default function HScroll({ children, style, contentStyle, fadeBg }) {
  const ref = useRef(null);
  const [fade, setFade] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setFade({
      left: scrollLeft > 4,
      right: scrollLeft < scrollWidth - clientWidth - 4,
    });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, children]);

  return (
    <div className="gpa-hscroll-wrap" style={{ ...style, ...(fadeBg ? { '--fade-bg': fadeBg } : {}) }}>
      <div ref={ref} className="gpa-hscroll" style={{ gap: 6, paddingBottom: 2, ...contentStyle }} onScroll={update}>
        {children}
      </div>
      <div className={`gpa-hscroll-fade left ${fade.left ? 'show' : ''}`} />
      <div className={`gpa-hscroll-fade right ${fade.right ? 'show' : ''}`} />
    </div>
  );
}
