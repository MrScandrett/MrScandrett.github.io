/* TitrationMath: strong acid + strong base, for the Titration lesson.
 * Volumes in mL, concentrations in mol/L. No page needed: tests/titration-math.test.mjs. */
window.TitrationMath = (function () {
  function pH(vAcid_mL, mAcid, vBase_mL, mBase) {
    var molesAcid = mAcid * (vAcid_mL / 1000);
    var molesBase = mBase * (vBase_mL / 1000);
    var totalVol  = (vAcid_mL + vBase_mL) / 1000; // L
    if (totalVol <= 0) return 7;
    var diff = molesAcid - molesBase;
    if (Math.abs(diff) < 1e-10) return 7.0; // equivalence
    if (diff > 0) return -Math.log10(diff / totalVol); // excess acid
    return 14 + Math.log10(-diff / totalVol);          // excess base: 14 - pOH
  }

  // mL of base that uses up all the acid.
  function equivalenceVolume(vAcid_mL, mAcid, mBase) {
    return (mAcid * vAcid_mL) / mBase;
  }

  return { pH: pH, equivalenceVolume: equivalenceVolume };
})();
