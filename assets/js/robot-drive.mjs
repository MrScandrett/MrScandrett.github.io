// Metres, seconds, clockwise radians from -Z. Boxes are [centerX, centerZ, width, depth].
export const courses = {
  open: [],
  slalom: [[-.8,.55,2.4,.25],[.8,-.55,2.4,.25]],
  depot: [[-1.25,0,.65,1.9],[1.25,0,.65,1.9],[0,0,.8,.6]]
};
export const radius = .2, track = .32, wheelRadius = .09;
export function spawn() {
  return {x:0,z:1.5,yaw:0,left:0,right:0,distance:0,contact:false};
}
const clamp = (v,limit) => Math.max(-limit,Math.min(limit,v));
export function advance(bot, boxes, left, right, seconds) {
  // Limit motor acceleration and subdivide for reliable contacts at low frame rates.
  const count = Math.ceil(seconds * 120);
  if (!count) return;
  const dt = seconds / count;
  for (let i=0;i<count;i++) {
    bot.left += clamp(left-bot.left, 3*dt);
    bot.right += clamp(right-bot.right, 3*dt);
    const turn = (bot.left-bot.right)*dt/track;
    const travel = (bot.left+bot.right)*dt/2;
    const x = bot.x + Math.sin(bot.yaw+turn/2)*travel;
    const z = bot.z - Math.cos(bot.yaw+turn/2)*travel;
    bot.yaw += turn;
    bot.contact = Math.max(Math.abs(x),Math.abs(z)) > 2-radius || boxes.some(([cx,cz,w,d]) =>
      Math.hypot(Math.max(0,Math.abs(x-cx)-w/2), Math.max(0,Math.abs(z-cz)-d/2)) < radius);
    if (!bot.contact) {
      bot.x=x; bot.z=z; bot.distance+=Math.abs(travel);
    }
  }
}

// Ray from the front bumper to the first box or perimeter wall.
export function clearance(bot, boxes) {
  const dx=Math.sin(bot.yaw), dz=-Math.cos(bot.yaw);
  let nearest=Infinity;
  for (const [x,z,w,d] of [[0,0,4,4],...boxes]) {
    let enter=-Infinity, exit=Infinity;
    for (const [offset,dir,half] of [[x-bot.x,dx,w/2],[z-bot.z,dz,d/2]]) {
      if (Math.abs(dir)<1e-9) {
        if (Math.abs(offset)>half) exit=-Infinity;
        continue;
      }
      const a=(offset-half)/dir, b=(offset+half)/dir;
      enter=Math.max(enter,Math.min(a,b));
      exit=Math.min(exit,Math.max(a,b));
    }
    if (exit>=Math.max(0,enter)) nearest=Math.min(nearest,enter<0?exit:enter);
  }
  return Math.max(0,nearest-radius);
}
