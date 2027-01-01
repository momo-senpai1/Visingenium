import type { Route, Section } from '@/lib/route';

// also read by the build (src/content/prerender.ts): no runtime imports here
export type NavItem = { route: Route; label: string };
export type NavGroup = { label: string; items: NavItem[] };
export const NAV: Record<Section, (NavItem | NavGroup)[]> = {
  thermal: [
    { route: 'flowsheet', label: 'Flowsheet' },
    {
      label: 'Distillation',
      items: [
        { route: 'mccabe-thiele', label: 'McCabe–Thiele' },
        { route: 'batch', label: 'Batch distillation' },
        { route: 'distillation-lines', label: 'Distillation lines' },
      ],
    },
    { route: 'extraction', label: 'Extraction' },
    { route: 'absorption', label: 'Absorption' },
    { route: 'evaporation', label: 'Evaporation' },
    { route: 'crystallization', label: 'Crystallization' },
    { route: 'drying', label: 'Drying' },
  ],
  heat: [
    { route: 'conduction', label: 'Conduction' },
    { route: 'fin', label: 'Fin / rod' },
    { route: 'transient', label: 'Transient' },
    { route: 'convection', label: 'Convection' },
    { route: 'radiation', label: 'Radiation' },
    { route: 'exchanger', label: 'Heat exchanger' },
    { route: 'diffusion', label: 'Mass transfer' },
  ],
  circuits: [
    { route: 'circuits', label: 'Circuit simulator' },
    {
      label: 'DC basics',
      items: [
        { route: 'ee-ohm', label: 'Ohm & Kirchhoff' },
        { route: 'ee-divider', label: 'Divider & bridge' },
        { route: 'ee-rc', label: 'RC & RL switching' },
      ],
    },
    {
      label: 'AC',
      items: [
        { route: 'ee-phasor', label: 'AC & phasors' },
        { route: 'ee-rlc', label: 'Resonant circuit' },
        { route: 'ee-power', label: 'AC power' },
        { route: 'ee-3phase', label: 'Three-phase' },
        { route: 'ee-transformer', label: 'Transformer' },
      ],
    },
    {
      label: 'Electronics & machines',
      items: [
        { route: 'ee-diode', label: 'Diode & rectifier' },
        { route: 'ee-transistor', label: 'Transistor' },
        { route: 'ee-motor', label: 'Induction motor' },
      ],
    },
  ],
  mechanics: [
    {
      label: 'Statics',
      items: [
        { route: 'mech-forces', label: 'Force systems' },
        { route: 'beam', label: 'Beam' },
        { route: 'truss', label: 'Truss' },
        { route: 'mech-centroid', label: 'Centroid & area moments' },
        { route: 'mech-friction', label: 'Friction' },
        { route: 'mech-virtual-work', label: 'Virtual work' },
      ],
    },
    {
      label: 'Strength of materials',
      items: [
        { route: 'mech-stress', label: "Stress & Mohr's circle" },
        { route: 'mech-bar', label: 'Tension & compression' },
        { route: 'torsion', label: 'Shaft & torsion' },
        { route: 'mech-thinwalled', label: 'Thin-walled profiles' },
        { route: 'mech-energy', label: 'Energy methods' },
        { route: 'mech-buckling', label: 'Buckling' },
      ],
    },
    {
      label: 'Dynamics',
      items: [
        { route: 'mech-kinematics', label: 'Particle kinematics' },
        { route: 'mech-rigid', label: 'Rigid-body kinematics' },
        { route: 'mech-fall', label: 'Falling ball' },
        { route: 'mech-kinetics', label: 'Kinetics & rolling' },
        { route: 'mech-impact', label: 'Impact' },
        { route: 'mech-vibration', label: 'Vibrations' },
      ],
    },
  ],
  control: [
    { route: 'control-sim', label: 'Simulator' },
    { route: 'control', label: 'Control loop' },
    { route: 'bode', label: 'Bode diagram' },
    { route: 'filters', label: 'Filters' },
    { route: 'kalman', label: 'Kalman filter' },
    { route: 'fourier', label: 'Fourier / FFT' },
  ],
  thermo: [
    { route: 'cycles', label: 'Cycles (T,s / p,v)' },
    { route: 'steam', label: 'Water and steam' },
    { route: 'realgas', label: 'Real gases' },
    { route: 'mixtures', label: 'Mixtures' },
    { route: 'humidair', label: 'Humid air (h,x)' },
  ],
  fluid: [
    { route: 'pipe', label: 'Pipe flow & Bernoulli' },
    { route: 'bubbles', label: 'Bubbles & spheres' },
  ],
  chemistry: [
    { route: 'chem-reaction', label: 'Reaction & amounts' },
    { route: 'chem-redox', label: 'Redox equations' },
    { route: 'chem-acid', label: 'Acids & bases' },
    { route: 'chem-cell', label: 'Galvanic cell' },
    { route: 'chem-electrolysis', label: 'Electrolysis' },
  ],
  tools: [
    { route: 'pilot-plant', label: 'Pilot plant' },
    { route: 'formulas', label: 'Formula collection' },
    { route: 'units', label: 'Unit converter' },
  ],
};

export const SECTIONS: { id: Section; label: string; home: Route }[] = [
  { id: 'thermal', label: 'Thermal Separation', home: 'flowsheet' },
  { id: 'heat', label: 'Heat & Mass Transfer', home: 'conduction' },
  { id: 'circuits', label: 'Electrical Circuits', home: 'circuits' },
  { id: 'mechanics', label: 'Technical Mechanics', home: 'mech-forces' },
  { id: 'control', label: 'Control Engineering', home: 'control-sim' },
  { id: 'thermo', label: 'Thermodynamics', home: 'cycles' },
  { id: 'fluid', label: 'Fluid Mechanics', home: 'pipe' },
  { id: 'chemistry', label: 'Chemistry', home: 'chem-reaction' },
  { id: 'tools', label: 'Tools', home: 'pilot-plant' },
];

export const topicsOf = (section: Section): NavItem[] => NAV[section].flatMap((n) => ('items' in n ? n.items : [n]));
