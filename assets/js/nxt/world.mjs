// Practice mat courses, virtual sensor raycasting, and Sequence kinematic path prediction.
export const obstacles = [
  { x: -180, y: -230, w: 170, h: 24 },
  { x: 150, y: -100, w: 24, h: 250 },
];

export const lineX = y => 18 + 40 * Math.sin(y / 100);

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (!lenSq) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function ovalTrackDist(px, py) {
  // Rounded-rectangle loop centered at (160, 0), half-width 160, half-height 190, corner radius 90.
  // Its left vertical leg runs right along x = 0 so the rover starts on the line facing north.
  const cx = 160;
  const cy = 0;
  const hx = 160 - 90;
  const hy = 190 - 90;
  const r = 90;
  const qx = Math.abs(px - cx) - hx;
  const qy = Math.abs(py - cy) - hy;
  const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inDist = Math.min(Math.max(qx, qy), 0);
  const signedDist = outDist + inDist - r;
  return Math.abs(signedDist);
}

export const COURSES = {
  default: {
    label: 'Line + Barriers',
    obstacles,
    onLine: (x, y) => Math.abs(x - lineX(y)) < 12,
    drawLine(c) {
      c.beginPath();
      for (let y = -400; y <= 400; y += 5) {
        const x = lineX(y);
        if (y === -400) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    },
  },
  fll: {
    label: 'FLL Wall-Square',
    obstacles: [
      { x: -280, y: -270, w: 560, h: 24 },
      { x: -210, y: -90, w: 64, h: 24 },
      { x: 130, y: -190, w: 72, h: 24 },
    ],
    onLine: (x, y) =>
      distToSegment(x, y, 0, -245, 0, 220) < 12 ||
      distToSegment(x, y, -220, -150, 220, -150) < 12,
    drawLine(c) {
      c.beginPath();
      c.moveTo(0, -245);
      c.lineTo(0, 220);
      c.moveTo(-220, -150);
      c.lineTo(220, -150);
      c.stroke();
    },
  },
  oval: {
    label: 'Oval Track',
    obstacles: [
      { x: -150, y: -240, w: 24, h: 120 },
      { x: 345, y: -100, w: 24, h: 180 },
    ],
    onLine: (x, y) => ovalTrackDist(x, y) < 12,
    drawLine(c) {
      c.beginPath();
      c.roundRect(0, -190, 320, 380, 90);
      c.stroke();
    },
  },
  slalom: {
    label: 'Obstacle Slalom',
    obstacles: [
      { x: -160, y: -140, w: 170, h: 24 },
      { x: -10, y: -260, w: 190, h: 24 },
      { x: -250, y: -340, w: 24, h: 280 },
      { x: 230, y: -340, w: 24, h: 280 },
    ],
    onLine: (x, y) => distToSegment(x, y, 0, -320, 0, 200) < 12,
    drawLine(c) {
      c.beginPath();
      c.moveTo(0, -320);
      c.lineTo(0, 200);
      c.stroke();
    },
  },
};

let currentCourse = 'default';

export function getCourse() {
  return currentCourse;
}

export function setCourse(id) {
  currentCourse = Object.hasOwn(COURSES, id) ? id : 'default';
  return currentCourse;
}

function resolveCourse(courseId) {
  return COURSES[courseId] || COURSES[currentCourse] || COURSES.default;
}

export function worldReading(name, pose, courseId = currentCourse) {
  const course = resolveCourse(courseId);
  const x = pose.x + Math.cos(pose.a) * 70;
  const y = pose.y + Math.sin(pose.a) * 70;
  if (name === 'light') return course.onLine(x, y) ? 24 : 76;
  if (name === 'ultrasonic') {
    for (let d = 0; d < 2550; d += 5) {
      const px = x + Math.cos(pose.a) * d;
      const py = y + Math.sin(pose.a) * d;
      if (course.obstacles.some(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h)) {
        return Math.round(d / 10);
      }
    }
    return 255;
  }
  return 0;
}

/** Return exact forward sensor coordinates and raycast hit point for live mat overlays. */
export function sensorGeometry(pose, courseId = currentCourse) {
  const course = resolveCourse(courseId);
  const sensorX = pose.x + Math.cos(pose.a) * 70;
  const sensorY = pose.y + Math.sin(pose.a) * 70;
  const onLine = course.onLine(sensorX, sensorY);
  const light = onLine ? 24 : 76;
  let ultrasonicCm = 255;
  let hitDist = 280;
  let hasEcho = false;
  for (let d = 0; d < 2550; d += 5) {
    const px = sensorX + Math.cos(pose.a) * d;
    const py = sensorY + Math.sin(pose.a) * d;
    if (course.obstacles.some(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h)) {
      ultrasonicCm = Math.round(d / 10);
      hitDist = d;
      hasEcho = true;
      break;
    }
  }
  return {
    sensorX,
    sensorY,
    light,
    onLine,
    ultrasonicCm,
    hasEcho,
    hitX: sensorX + Math.cos(pose.a) * hitDist,
    hitY: sensorY + Math.sin(pose.a) * hitDist,
  };
}

/** Predict the ideal kinematic path of a v1 Sequence project from startPose. */
export function predictSequencePath(project, startPose = { x: 0, y: 0, a: -Math.PI / 2 }) {
  const p = { x: startPose.x || 0, y: startPose.y || 0, a: startPose.a ?? -Math.PI / 2 };
  const waypoints = [{ x: p.x, y: p.y, a: p.a, stepIndex: -1, repeat: 0, kind: 'start' }];
  if (!project || !Array.isArray(project.steps)) return { waypoints, endPose: p };
  const repeat = Math.max(1, Math.min(8, Number(project.repeat) || 1));
  for (let rep = 0; rep < repeat; rep++) {
    for (let i = 0; i < project.steps.length; i++) {
      const s = project.steps[i];
      if (!['forward', 'backward', 'left', 'right'].includes(s.type)) continue;
      const sign = s.type === 'backward' ? -1 : 1;
      const lSign = s.type === 'left' ? -1 : sign;
      const rSign = s.type === 'right' ? -1 : sign;
      const dl = (lSign * s.value * Math.PI * 56) / 360;
      const dr = (rSign * s.value * Math.PI * 56) / 360;
      p.a += (dl - dr) / 120;
      const d = (dl + dr) / 2;
      p.x += Math.cos(p.a) * d;
      p.y += Math.sin(p.a) * d;
      waypoints.push({ x: p.x, y: p.y, a: p.a, stepIndex: i, repeat: rep, kind: s.type });
    }
  }
  return { waypoints, endPose: { ...p } };
}

export function drawWorld(c, courseId = currentCourse) {
  const course = resolveCourse(courseId);
  c.save();
  c.strokeStyle = '#2e3436';
  c.lineWidth = 18;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  course.drawLine(c);
  for (const r of course.obstacles) {
    RoboticsVisuals.barrier(c, r.x, r.y, r.w, r.h, 'wood');
  }
  c.restore();
}
