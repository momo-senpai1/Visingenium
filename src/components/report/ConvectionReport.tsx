/** Solution path of a convection case for the PDF report: dimensionless numbers, Nusselt number, α and heat flow. */

import { Tex } from '@/components/balance/Tex';
import { nf } from '@/components/mechanics/common';
import type { ConvResult, ConvSpec } from '@/engine/heat/convection';
import { t } from '@/i18n';

const sci = (v: number) => {
  if (!v) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  return e >= -2 && e <= 3 ? nf(v, 3) : `${nf(v / 10 ** e, 3)}\\cdot 10^{${e}}`;
};

export function ConvectionEquations({ s, r }: { s: ConvSpec; r: ConvResult }) {
  const forced = r.Re > 0;
  const len = s.kind === 'pipe' || s.kind === 'cylinder' || s.kind === 'freeCylinder' ? 'd' : s.kind === 'freePlate' ? 'H' : 'L';
  const fluid = s.kind === 'pipe' ? 'T_m' : 'T_\\infty';
  const p = r.p;
  return (
    <div data-report-flow className="text-[13px] text-plant-100">
      <div>
        <p className="text-[12px] font-semibold">{t('Given')}</p>
        <Tex
          block
          math={`\\text{${t(s.fluid === 'air' ? 'Air' : 'Water')}},\\quad ${fluid} = ${nf(s.Tf, 1)}\\,^\\circ\\mathrm{C},\\quad T_W = ${nf(s.Tw, 1)}\\,^\\circ\\mathrm{C},\\quad ${len} = ${nf(s.L, 4)}\\,\\mathrm{m}${forced ? `,\\quad u = ${nf(s.u, 3)}\\,\\mathrm{m/s}` : ''},\\quad ${s.kind === 'pipe' ? `L = ${nf(s.Lpipe, 3)}` : `b = ${nf(s.b, 3)}`}\\,\\mathrm{m}`}
        />
      </div>
      <div>
        <p className="text-[12px] font-semibold">
          {t('Fluid properties')} ({nf(r.Tm, 1)} °C)
        </p>
        <Tex
          block
          math={`\\rho = ${nf(p.rho, 3)}\\,\\tfrac{\\mathrm{kg}}{\\mathrm{m^3}},\\quad c_p = ${nf(p.cp, 0)}\\,\\tfrac{\\mathrm{J}}{\\mathrm{kg\\,K}},\\quad \\lambda = ${nf(p.lambda, 4)}\\,\\tfrac{\\mathrm{W}}{\\mathrm{m\\,K}},\\quad \\nu = ${sci(p.nu)}\\,\\tfrac{\\mathrm{m^2}}{\\mathrm{s}},\\quad Pr = ${nf(p.Pr, 3)}`}
        />
      </div>
      <div>
        {forced ? (
          <Tex block math={`Re = \\frac{u\\,${len}}{\\nu} = \\frac{${nf(s.u, 3)}\\cdot ${nf(s.L, 4)}}{${sci(p.nu)}} = ${sci(r.Re)}\\quad \\text{(${t(r.regime)})}`} />
        ) : (
          <>
            <Tex block math={`Gr = \\frac{g\\,\\beta\\,|T_W - ${fluid}|\\,${len}^3}{\\nu^2} = \\frac{9.81\\cdot ${sci(p.beta)}\\cdot ${nf(Math.abs(s.Tw - s.Tf), 2)}\\cdot ${nf(s.L, 4)}^3}{(${sci(p.nu)})^2} = ${sci(r.Gr)}`} />
            <Tex block math={`Ra = Gr\\,Pr = ${sci(r.Ra)}\\quad \\text{(${t(r.regime)})}`} />
          </>
        )}
      </div>
      <div>
        <p className="font-mono text-[12px]">{r.correlation}</p>
        <Tex block math={`Nu = ${nf(r.Nu, 2)}`} />
      </div>
      <div>
        <Tex block math={`\\alpha = \\frac{Nu\\,\\lambda}{${len}} = \\frac{${nf(r.Nu, 2)}\\cdot ${nf(p.lambda, 4)}}{${nf(s.L, 4)}} = ${nf(r.alpha, 2)}\\ \\mathrm{W/(m^2K)}`} />
        <Tex block math={`\\dot Q = \\alpha\\,A\\,(T_W - ${fluid}) = ${nf(r.alpha, 2)}\\cdot ${nf(r.A, 4)}\\cdot (${nf(s.Tw - s.Tf, 2)}) = ${nf(r.Q, 1)}\\ \\mathrm{W}`} />
      </div>
    </div>
  );
}
