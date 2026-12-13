// Quartiles use linear interpolation at (n - 1) p, as in PERCENTILE.INC.
export function boxStats(values) {
  const a = values.filter(Number.isFinite).sort((a,b) => a-b);
  if (!a.length) return null;
  function quantile(p) {
    const pos = p*(a.length-1), i = Math.floor(pos);
    return a[i] + (a[Math.ceil(pos)]-a[i])*(pos-i);
  }
  const q1 = quantile(.25), median = quantile(.5), q3 = quantile(.75);
  const fence = 1.5*(q3-q1);
  const low = a.find(v => v >= q1-fence);
  const high = a.findLast(v => v <= q3+fence);
  return {q1,median,q3,low,high,outliers:a.filter(v => v < low || v > high)};
}

// Center before fitting so large X offsets (timestamps, for example) retain precision.
export function linearRegression(points) {
  const n = points.length;
  if (n < 2) return null;
  let mx = 0, my = 0;
  for (const [x,y] of points) { mx += x/n; my += y/n; }
  let xx = 0, xy = 0, yy = 0;
  for (const [x,y] of points) {
    xx += (x-mx)**2;
    xy += (x-mx)*(y-my);
    yy += (y-my)**2;
  }
  if (!xx || points.every(p => p[0] === points[0][0])) return null;
  const slope = xy/xx;
  const predict = x => my+slope*(x-mx);
  const residual = points.reduce((s,[x,y]) => s+(y-predict(x))**2,0);
  const r2 = points.every(p => p[1] === points[0][1]) ? null : Math.max(0,1-residual/yy);
  const halfWidth = n > 2 ? critical95(n-2)*Math.sqrt(residual/(n-2)) : null;
  return {slope, intercept:my-slope*mx, r2, predict,
    margin:x => halfWidth === null ? null : halfWidth*Math.sqrt(1/n+(x-mx)**2/xx)};
}

// Two-sided 95% Student t critical value. Substitute t = sqrt(df) tan(theta)
// and integrate cos(theta)^(df-1). Use the large-df expansion beyond 100.
function critical95(df) {
  if (df > 100) {
    const z = 1.95996398454;
    return z+(z**3+z)/(4*df)+(5*z**5+16*z**3+3*z)/(96*df**2);
  }
  function integral(a) {
    const s = Math.sin(a), c = Math.cos(a);
    let v = df%2 ? a : s;
    for (let k = df%2 ? 2 : 3; k < df; k += 2) v = (s*c**(k-1)+(k-1)*v)/k;
    return v;
  }
  let lo = 0, hi = Math.PI/2;
  const target = .95*integral(hi);
  for (let i=0;i<44;i++) {
    const mid = (lo+hi)/2;
    if (integral(mid)<target) lo=mid;
    else hi=mid;
  }
  return Math.sqrt(df)*Math.tan(hi);
}

// Binary treemap subdivision. Split near half the total along the longer axis.
export function tileLayout(items,x,y,w,h) {
  if (items.length < 2) return items.map(item => ({...item,x,y,w,h}));
  const total = items.reduce((s,d) => s+d.value,0);
  let split=1, sum=items[0].value;
  while (split < items.length-1 && sum + items[split].value/2 < total/2) sum+=items[split++].value;
  const dx = w>=h ? w*sum/total : 0;
  const dy = w<h ? h*sum/total : 0;
  return [...tileLayout(items.slice(0,split),x,y,dx||w,dy||h),
    ...tileLayout(items.slice(split),x+dx,y+dy,w-dx,h-dy)];
}
