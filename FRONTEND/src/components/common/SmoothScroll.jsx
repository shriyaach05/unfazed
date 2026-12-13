import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

let lenis = null;

// Mount once inside <BrowserRouter>. Adds inertial mouse-wheel scrolling,
// smooth "#section" jumps (offset matches the 68px public nav) and scroll-to-top on route change.
export default function SmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    // honour the OS "reduce motion" setting: keep plain native scrolling
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    lenis = new Lenis({
      lerp: 0.09,
      // these keep their own native scrolling instead of being hijacked
      prevent: (node) =>
        !!node.closest(
          '[data-lenis-prevent], .chat-messages, .table-wrap, .days, .ProseMirror, .modal, .side, textarea, select'
        ),
    });

    let raf;
    const loop = (time) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      const href = a?.getAttribute('href');
      const target = href && href.length > 1 ? document.querySelector(href) : null;
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: -68 });
      }
    };
    document.addEventListener('click', onClick);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('click', onClick);
      lenis.destroy();
      lenis = null;
    };
  }, []);

  // new page = start at the top
  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
