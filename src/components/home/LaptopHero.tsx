import { AnimatedCanvas } from '@/components/bg/AnimatedCanvas';
import type { SceneId } from '@/components/bg/scenes';

/** Home page picture: a laptop showing the animated logo (or the picture of the pointed-at subject), with a slowly turning gear behind its corner. */

const TEETH = 14;

/** outline of a spur gear around (0, 0) */
const GEAR = (() => {
  const step = (2 * Math.PI) / TEETH;
  const point = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  const teeth = Array.from({ length: TEETH }, (_, i) => {
    const a = i * step;
    return `L${point(40, a)} L${point(50, a + 0.14 * step)} L${point(50, a + 0.42 * step)} L${point(40, a + 0.56 * step)}`;
  });
  return `M${teeth.join(' ').slice(1)} Z`;
})();

export function LaptopHero({ scene }: { scene: SceneId | null }) {
  return (
    <div className="mx-auto w-full max-w-xl" aria-hidden>
     {/* gear centre sits just inside the lid's rounded top-right corner */}
     <div className="relative pt-[12%]">
      <svg
        viewBox="-50 -50 100 100"
        className="absolute right-[2%] top-[4%] w-[24%] text-plant-300 motion-safe:animate-[spin_40s_linear_infinite]"
        fill="currentColor"
      >
        <path d={GEAR} />
        <circle r="29" className="fill-plant-900" />
        <path d="M-3-30h6v60h-6zM-30-3h60v6h-60z" />
        <circle r="11" />
        <circle r="4" className="fill-plant-900" />
      </svg>

      {/* lid */}
      <div className="relative mx-[12%] rounded-t-[18px] border border-[#3a3f47] bg-[#0d0f12] p-[2.2%] shadow-[0_30px_60px_-30px_rgba(15,23,42,0.45)]">
        <div className="grid aspect-[16/10] grid-cols-[100%] grid-rows-[100%] place-items-center overflow-hidden rounded-[6px] bg-[#fff] dark:bg-[#000]">
          {scene ? (
            <div className="h-full min-h-0 w-full min-w-0 [grid-area:1/1]">
              <AnimatedCanvas key={scene} scene={scene} pointer="none" labels={false} />
            </div>
          ) : (
            // made from animation/animation_logo.gif, with the white paper transparent; loops without a pause.
            // Two plain images instead of <picture>: Firefox never starts an animation inside a <picture> built by React
            <>
              <img
                src={`${import.meta.env.BASE_URL}logo-animation.webp`}
                alt=""
                className="h-full w-full object-cover motion-reduce:hidden dark:brightness-[1.9] dark:saturate-[1.15]"
                draggable={false}
              />
              <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="hidden w-[66%] motion-reduce:block dark:brightness-[1.9] dark:saturate-[1.15]" draggable={false} />
            </>
          )}
        </div>
      </div>
      {/* base */}
      <div className="relative h-4 rounded-b-[14px] rounded-t-[3px] bg-gradient-to-b from-[#e3e6ea] to-[#a9afb8]">
        <div className="mx-auto h-1.5 w-[16%] rounded-b-lg bg-[#9aa0aa]" />
      </div>
     </div>
    </div>
  );
}
