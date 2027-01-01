import type { Route } from '@/lib/route';

/** one short line and the info text per module, shown on the home cards */
export const MODULE_TEXT: Partial<Record<Route, { short: string; info: string }>> = {
  'flowsheet': {
    short: 'Build a plant',
    info: 'Simulate a plant or solve a balance task. Drag units onto the sheet, connect them and enter feed values. You get every stream and the solution steps.',
  },
  'mccabe-thiele': {
    short: 'Count column stages',
    info: 'Designs a distillation column graphically. Choose mixture, purities and reflux. You get the number of stages and the feed stage.',
  },
  'batch': {
    short: 'Distil one charge',
    info: 'Distils a single charge over time. Choose mixture and operating mode. You see how compositions and amounts change.',
  },
  'distillation-lines': {
    short: 'Three component maps',
    info: 'Shows which products a three component mixture can give. Choose the mixture. You see distillation lines in a triangle diagram.',
  },
  'extraction': {
    short: 'Separate with solvent',
    info: 'Moves a substance from one liquid into a solvent. Enter feed, solvent and stages. You get compositions and the stage construction.',
  },
  'absorption': {
    short: 'Gas into liquid',
    info: 'Washes a substance out of a gas with a liquid. Enter flows and target. You get stages, column height and the loading diagram.',
  },
  'evaporation': {
    short: 'Concentrate a solution',
    info: 'Boils off solvent to concentrate a solution. Enter feed and operating conditions. You get steam demand and heating area.',
  },
  'crystallization': {
    short: 'Solids from solution',
    info: 'Recovers a solid from a solution. Enter the solution and conditions. You get the amount of crystals.',
  },
  'drying': {
    short: 'Remove moisture',
    info: 'Dries a wet solid with air. Enter material and air conditions. You get the drying behaviour and time.',
  },
  'conduction': {
    short: 'Walls, pipes, spheres',
    info: 'Heat flow through layers. Add layers and enter temperatures. You get heat flow, U value and the temperature profile.',
  },
  'fin': {
    short: 'Cooling fins',
    info: 'Heat given off by a fin or rod. Enter size, material and temperatures. You get heat flow, efficiency and temperature along the fin.',
  },
  'transient': {
    short: 'Heating over time',
    info: 'How a body heats or cools with time. Choose shape, material and fluid temperature. You get centre and surface temperatures.',
  },
  'convection': {
    short: 'Heat by flow',
    info: 'Heat transfer between a wall and a flowing fluid. Choose the case, velocity and temperatures. You get Nu, α and heat flow.',
  },
  'radiation': {
    short: 'Heat by radiation',
    info: 'Heat exchange by radiation. Enter temperatures and emissivities. You get the heat flow, with or without shields.',
  },
  'exchanger': {
    short: 'Two fluid streams',
    info: 'Rates a heat exchanger. Enter both streams, k and area. You get duty, outlet temperatures and profiles.',
  },
  'diffusion': {
    short: 'Substances spreading',
    info: 'Transport of a substance by diffusion. Enter concentrations, length and D. You get flux and concentration profile.',
  },
  'circuits': {
    short: 'Build any circuit',
    info: 'Place and connect components, then simulate. You get node voltages, branch currents and step by step simplification.',
  },
  'ee-ohm': {
    short: 'Current and voltage',
    info: 'Shows Ohm’s and Kirchhoff’s laws with moving charges. Change source and resistors to see currents and voltages.',
  },
  'ee-divider': {
    short: 'Split a voltage',
    info: 'Voltage divider and Wheatstone bridge. Change resistors or add a load. You see output voltage and balance.',
  },
  'ee-rc': {
    short: 'Charging and switching',
    info: 'What happens after switching a capacitor or coil. Enter values and see current and voltage over time.',
  },
  'ee-phasor': {
    short: 'Rotating pointers',
    info: 'Links phasors to sine curves. Choose R, L or C and the frequency to see the phase shift.',
  },
  'ee-rlc': {
    short: 'Find resonance',
    info: 'A circuit with R, L and C. Change values or frequency to see resonance, bandwidth and voltage rise.',
  },
  'ee-power': {
    short: 'Active and reactive',
    info: 'Power in AC circuits. Enter the load and add a capacitor. You see the power triangle and compensation.',
  },
  'ee-3phase': {
    short: 'Star and delta',
    info: 'Three phase systems. Choose star or delta and the loads. You see voltages, currents and neutral current.',
  },
  'ee-transformer': {
    short: 'Change voltage levels',
    info: 'How a transformer works. Change turns and load to see voltages, currents and losses.',
  },
  'ee-diode': {
    short: 'Make direct current',
    info: 'Diodes and rectifiers. Choose circuit and capacitor. You see which diodes conduct and the output voltage.',
  },
  'ee-transistor': {
    short: 'Switch or amplify',
    info: 'A transistor as switch or amplifier. Set bias and input to see operating point and output signal.',
  },
  'ee-motor': {
    short: 'Rotating field',
    info: 'How an induction motor turns. Change the load torque to see slip, speed and torque curve.',
  },
  'mech-forces': {
    short: 'Combine forces',
    info: 'Adds forces on a plate. Enter forces and directions. You get resultant, moment and force polygon.',
  },
  'beam': {
    short: 'Supports and loads',
    info: 'Add supports and loads to a beam. You get reactions, internal force diagrams, stress and deflection.',
  },
  'truss': {
    short: 'Forces in members',
    info: 'Build a framework and load it. You get member forces, tension, compression and determinacy.',
  },
  'mech-centroid': {
    short: 'Area properties',
    info: 'Compose a cross section from parts. You get centroid, area moments and principal axes.',
  },
  'mech-friction': {
    short: 'Will it slide?',
    info: 'A block on an incline. Change angle, friction and force to see whether it rests or slides.',
  },
  'mech-virtual-work': {
    short: 'Forces through work',
    info: 'Finds forces using small virtual movements, for example in a toggle press. Change angle and load.',
  },
  'mech-stress': {
    short: 'Principal stresses',
    info: 'Enter the stresses on an element. You get Mohr’s circle, principal and equivalent stresses.',
  },
  'mech-bar': {
    short: 'Stretch a bar',
    info: 'A bar under load and temperature change. Enter segments and loads. You get force, stress and displacement.',
  },
  'torsion': {
    short: 'Twisting shafts',
    info: 'Enter shaft segments and torques. You get shear stress, twist angle and reactions.',
  },
  'mech-thinwalled': {
    short: 'Shear flow',
    info: 'Open and closed thin sections. Change dimensions to see shear flow and stiffness.',
  },
  'mech-energy': {
    short: 'Deflection from energy',
    info: 'Uses strain energy to find deflections. Change force and positions to see energy and reciprocity.',
  },
  'mech-buckling': {
    short: 'Column stability',
    info: 'Choose support case and cross section. You get the critical load and safety.',
  },
  'mech-kinematics': {
    short: 'Motion of a point',
    info: 'A point on a curved path. You see velocity and acceleration in several coordinate systems.',
  },
  'mech-rigid': {
    short: 'Moving mechanisms',
    info: 'Motion of rigid bodies such as a slider crank. Change dimensions and speed to see velocities and the instantaneous centre.',
  },
  'mech-kinetics': {
    short: 'Forces and rolling',
    info: 'Bodies rolling down a slope. Choose shape and angle to see acceleration and whether they slip.',
  },
  'mech-impact': {
    short: 'Collisions',
    info: 'Two bodies collide. Enter masses, speeds and restitution. You get final speeds and energy loss.',
  },
  'mech-fall': {
    short: 'Drop and throw a ball',
    info: 'A ball falls or is thrown, with or without air. Choose height, size, mass and bounce. You see forces, speed and energy over time.',
  },
  'bubbles': {
    short: 'Rising and sinking',
    info: 'An air bubble or a sphere in a liquid. Choose size, liquid and depth. You get its final speed and how a bubble grows on its way up.',
  },
  'chem-reaction': {
    short: 'Balance and calculate',
    info: 'Enter a reaction or only two substances. The equation is balanced, and you see which substance runs out and how much is formed.',
  },
  'chem-redox': {
    short: 'Follow the electrons',
    info: 'Choose or type two half reactions. You get oxidation numbers, the balanced equation in acid or base, and its voltage.',
  },
  'chem-acid': {
    short: 'pH and titration',
    info: 'Mix an acid with a base. You get what is left, the pH and the whole titration curve with its equivalence points.',
  },
  'chem-cell': {
    short: 'Voltage from metals',
    info: 'Combine two half cells and change the concentrations. You see the electrons flow and the voltage by the Nernst equation.',
  },
  'chem-electrolysis': {
    short: 'Split with current',
    info: 'Choose electrolyte, current and time. You see what forms at each electrode, and mass or gas volume by Faraday.',
  },
  'mech-vibration': {
    short: 'Springs and damping',
    info: 'A mass on spring and damper. Change damping and excitation to see motion and resonance.',
  },
  'control-sim': {
    short: 'Wire control blocks',
    info: 'Drag blocks and connect outputs to inputs. Simulate to see signals and the transfer function.',
  },
  'control': {
    short: 'Tune a controller',
    info: 'Combine a P, PI or PID controller with a plant. You get step response, margins and stability.',
  },
  'bode': {
    short: 'Frequency response',
    info: 'Add factors of a transfer function. You see magnitude and phase, exact and approximated.',
  },
  'filters': {
    short: 'Design filters',
    info: 'Choose type, order and frequency. You get the response and component values.',
  },
  'kalman': {
    short: 'Estimate from noise',
    info: 'Estimates a motion from noisy measurements. Change noise settings to see the estimate and its uncertainty.',
  },
  'fourier': {
    short: 'Signal spectra',
    info: 'Choose a signal and sampling. You see its harmonics and spectrum.',
  },
  'cycles': {
    short: 'Power and heat cycles',
    info: 'Choose a cycle such as Carnot or Otto and set values. You see diagrams and efficiency.',
  },
  'steam': {
    short: 'Steam table lookup',
    info: 'Choose two known values such as p and T. You get the state of water or steam and a saturation table.',
  },
  'realgas': {
    short: 'Beyond ideal gas',
    info: 'Choose substance, temperature and pressure. You compare equations of state and see phase change.',
  },
  'mixtures': {
    short: 'Mixing and demixing',
    info: 'Set temperature and composition. You see whether one or two phases form and how much of each.',
  },
  'humidair': {
    short: 'Moist air processes',
    info: 'Choose a process such as heating or mixing. You see it in the h,x diagram with the end state.',
  },
  'pipe': {
    short: 'Flow and pressure loss',
    info: 'Set pipe, fluid and flow rate. You get Reynolds number, pressure loss and cavitation warnings.',
  },
  'pilot-plant': {
    short: 'One whole column',
    info: 'One rectification column with process, thermodynamics, electrics and control. Change operating values and see the effect.',
  },
  'formulas': {
    short: 'Search all formulas',
    info: 'Type a name or term. You get the formula, its symbols and a link to the simulator.',
  },
  'units': {
    short: 'Convert units',
    info: 'Choose a quantity, enter a value and see it in all units.',
  },
};
