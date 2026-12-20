// Stylized performance profiles, not measurements of individual people.
// Jaw, tongue and rounding are fractional offsets to vowel resonances.
export const identities={
  rowan:{label:'Rowan · warm',jaw:-.065,tongue:-.065,rounding:.06,ring:-.13,
    tilt:.09,closure:-.06,attack:.32,air:.025},
  june:{label:'June · clear',jaw:.045,tongue:.075,rounding:-.025,ring:.17,
    tilt:-.07,closure:.08,attack:-.22,air:0},
  ellis:{label:'Ellis · mellow',jaw:.085,tongue:-.035,rounding:.085,ring:-.08,
    tilt:.15,closure:-.13,attack:.65,air:.065},
  mira:{label:'Mira · resonant',jaw:-.04,tongue:.04,rounding:.015,ring:.28,
    tilt:-.12,closure:.12,attack:-.10,air:.012}
};

export function singerIdentity(opts){
  if(['robot','vintage'].includes(opts.singerVoice) || !Object.hasOwn(identities,opts.singerIdentity)) return null;
  const amount=Math.max(0,Math.min(1,(opts.singerIdentityAmount ?? 75)/100));
  if(!amount) return null;
  const p=identities[opts.singerIdentity];
  return {
    jaw:p.jaw*amount, tongue:p.tongue*amount, rounding:p.rounding*amount,
    ring:p.ring*amount, tilt:p.tilt*amount, closure:p.closure*amount,
    attack:1+p.attack*amount, air:p.air*amount
  };
}
