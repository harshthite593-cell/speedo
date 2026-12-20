import { useEffect, useRef, useState } from "react";

function reducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

// Decorative only: no content, typed values, coordinates or location are sent anywhere.
export default function CommuterBackground() {
  const mountRef = useRef(null);
  const [reduced, setReduced] = useState(reducedMotion);

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onChange = (event) => setReduced(event.matches);
    media?.addEventListener?.("change", onChange);
    return () => media?.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    if (reduced) return undefined;
    let cancelled = false;
    let scene;
    let detach = () => {};
    const mount = mountRef.current;

    import("../commuters/Playground.ts").then(({ Playground }) => {
      if (cancelled || !mount) return;
      scene = new Playground(mount);
      scene.setVisible(document.visibilityState !== "hidden");
      let lastPointer = -Infinity;
      let lastWindowScroll = window.scrollY;
      const positions = new WeakMap();
      const onPointer = (event) => {
        if (event.pointerType !== "mouse" || performance.now() - lastPointer < 45) return;
        lastPointer = performance.now();
        scene.pointAt(event.clientX, event.clientY);
      };
      const onClick = (event) => {
        const element = event.target instanceof Element ? event.target.closest("button, a, [role='button'], input[type='submit'], input[type='button']") : null;
        if (!element) return;
        const box = element.getBoundingClientRect();
        const x = event.detail === 0 ? box.left + box.width / 2 : event.clientX;
        const y = event.detail === 0 ? box.top + box.height / 2 : event.clientY;
        scene.pointAt(x, y);
      };
      const onScroll = (event) => {
        const target = event.target;
        let delta = 0;
        if (target === document || target === window) {
          delta = window.scrollY - lastWindowScroll;
          lastWindowScroll = window.scrollY;
        } else if (target instanceof Element) {
          const previous = positions.get(target) ?? 0;
          delta = target.scrollTop - previous;
          positions.set(target, target.scrollTop);
        }
        if (delta) scene.scrollBy(delta);
      };
      const onVisibility = () => scene.setVisible(document.visibilityState !== "hidden");
      document.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("click", onClick, { capture: true, passive: true });
      document.addEventListener("scroll", onScroll, { capture: true, passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      detach = () => {
        document.removeEventListener("pointermove", onPointer);
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("scroll", onScroll, true);
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }).catch(() => {
      // WebGL is optional; the CSS background keeps the site usable.
      if (!cancelled) mount?.replaceChildren();
    });
    return () => {
      cancelled = true;
      detach();
      scene?.dispose();
    };
  }, [reduced]);

  return <div className="commuter-background" aria-hidden="true"><div className="commuter-background__scene" ref={mountRef} /><div className="commuter-background__veil" /></div>;
}
