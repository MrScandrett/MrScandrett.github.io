function rad(deg) { return deg * Math.PI / 180; }
var G_NOTE = 'On Earth it is about 9.8 m/s². On the Moon it is 1.6 and on Jupiter about 24.8.';
var HALF = function (does) { return { t: 'One half', c: 'const', is: 'The fraction ½: multiply by it to cut something in half.', does: does }; };
var SIN = function (does) { return { t: 'Sine', c: 'op', is: 'A function that turns an angle into a number: 0 at 0°, rising to 1 at 90°.', does: does }; };
var COS = function (does) { return { t: 'Cosine', c: 'op', is: 'A function that turns an angle into a number: 1 at 0°, falling to 0 at 90°.', does: does }; };
// Match the physical quantity by name: k can mean charge, stiffness, or entropy.
var constantOrigins = [
  [/^Boltzmann.s constant$/i, 'Boltzmann connected entropy to the number of ways particles can be arranged. In 1900, Planck wrote that link using k to explain the light emitted by hot objects.'],
  [/^(?:reduced )?Planck.s? constant$/i, 'In 1900, Planck explained the colors of light from hot objects by proposing that matter exchanges energy in packets. Their size depends on frequency.'],
  [/^gravitational constant$/i, 'Newton showed how gravity varies with mass and distance. In 1798, Cavendish measured the tiny pull between lead balls to work out Earth’s density, a measurement that also lets us calculate G.'],
  [/^Coulomb.s constant$/i, 'In the 1780s, Coulomb measured how strongly charged objects twisted a suspended wire. Those measurements linked electric force to charge and distance.'],
  [/^(?:ideal |universal |molar )?gas constant$/i, 'Experiments on gases revealed a shared pattern. For one mole of dilute gas, pressure times volume rises by the same amount, R, for every kelvin of warming.'],
  [/^Pi$/i, 'How far does a wheel travel in one turn? Ancient geometers studied this same circle ratio. Archimedes narrowed its value by fitting polygons inside and outside a circle.'],
  [/^Euler.s number/i, 'One route to e came from compound interest. Jacob Bernoulli studied what happens when interest is credited in ever smaller intervals.'],
  [/^(?:vacuum )?speed of light/i, 'In 1676, Ole Rømer used shifts in the timing of eclipses of Jupiter’s moon Io to show that light takes time to travel.'],
  [/^(?:permittivity|permeability) of free space$|^(?:electric|magnetic) constant of vacuum$/i, 'Maxwell connected experiments on electricity and magnetism to a wave prediction. The measured electric and magnetic constants together gave a speed close to the measured speed of light.'],
  [/^Faraday constant$/i, 'Faraday passed current through liquids and weighed the material deposited at an electrode. The amount deposited tracked the total charge that flowed.'],
  [/^cosmological constant/i, 'Einstein introduced Λ in 1917 while seeking a static universe. Today astronomers use it to model the observed acceleration of cosmic expansion.'],
  [/^period-to-size ratio$/i, 'Kepler compared planetary orbits to find a rule linking a planet’s distance from the Sun to the length of its year. He published the relationship in 1619.']
];

var PI_TOKEN = function (does) { return { t: 'Pi', c: 'const', is: 'About 3.14159: the distance around any circle divided by the distance across it. Its digits never end and never repeat.', does: does }; };
var ROOT = function (does) { return { t: 'Square root', c: 'op', role: 'Operator', is: 'Finds the number that, multiplied by itself, gives what is inside.', does: does }; };

export { rad, G_NOTE, HALF, SIN, COS, PI_TOKEN, ROOT, constantOrigins };
