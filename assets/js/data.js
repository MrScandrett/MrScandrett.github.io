let cache = null;
let loadingPromise = null;
const PLACEHOLDER_THUMB = "/assets/thumbs/showcase/student-showcase-thumb.png";
// Source-reviewed showcase lessons. Keyed by the public project id so links
// survive regeneration of apps/ from student-projects/.
const PROJECT_LESSONS = {
  "app-classic-snake": "lessons/computer-science/graphics-and-games/inside-classic-snake.html",
  "app-mars-rover-lander": "lessons/cosmology/mars-rover-lander.html",
  "app-bridge-over-troubled-water": "lessons/engineering/mechanical-and-civil-design/bridge-over-troubled-water.html",
};

function getAvatarForProject(projectSlug) {
  const avatars = [
    "/assets/thumbs/showcase/avatar-monkey.svg",
    "/assets/thumbs/showcase/avatar-astronaut.svg",
    "/assets/thumbs/showcase/avatar-octopus.svg",
    "/assets/thumbs/showcase/avatar-music.svg",
    "/assets/thumbs/showcase/avatar-racecar.svg",
    "/assets/thumbs/showcase/avatar-dog.svg",
    "/assets/thumbs/showcase/avatar-cat.svg",
    "/assets/thumbs/showcase/avatar-robot.svg",
    "/assets/thumbs/showcase/avatar-dinosaur.svg",
    "/assets/thumbs/showcase/avatar-rocket.svg"
  ];
  if (!projectSlug) return avatars[0];
  let hash = 0;
  for (let i = 0; i < projectSlug.length; i++) {
    hash = projectSlug.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % avatars.length;
  return avatars[index];
}

function resolveThumbPath(value, slug) {
  const raw = String(value || "").trim();
  if (!raw || raw === PLACEHOLDER_THUMB) return getAvatarForProject(slug);

  // Normalise all recognised shorthand forms to /assets/thumbs/...
  if (raw.startsWith("/thumbs/"))          return `/assets${raw}`;
  if (raw.startsWith("thumbs/"))           return `/assets/${raw}`;
  if (raw.startsWith("./thumbs/"))         return `/assets/${raw.slice(2)}`;
  if (raw.startsWith("/assets/thumbs/"))   return raw;
  if (raw.startsWith("./assets/thumbs/"))  return raw.slice(1);
  if (raw.startsWith("assets/thumbs/"))    return `/${raw}`;

  // Allow app-relative paths (manifest thumbnails live inside /apps/<slug>/)
  if (raw.startsWith("/apps/"))            return raw;
  if (raw.startsWith("./apps/"))           return raw.slice(1);
  if (raw.startsWith("apps/"))             return `/${raw}`;

  // Any other path is rejected — use random avatar.
  return getAvatarForProject(slug);
}

function titleFromSlug(slug) {
  return String(slug || "")
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function creatorGroupFor(student, explicitGroup) {
  const supplied = String(explicitGroup || "").trim().toLowerCase();
  if (supplied === "teacher" || supplied === "student") return supplied;
  return /^mr\.?\s+scandrett$/i.test(String(student || "").trim()) ? "teacher" : "student";
}

function normalizeProjects(projects) {
  return projects
    .slice()
    .map((p) => {
      const slug = p.id || p.title || "";
      return {
        id: p.id,
        title: p.title || "Untitled Project",
        student: p.student || "Student",
        creatorGroup: creatorGroupFor(p.student, p.creatorGroup),
        year: p.year || new Date().getFullYear(),
        term: p.term || "Q1",
        program: p.program || "Independent",
        cohort: p.cohort || "25-26 School Year",
        category: p.category || "Web",
        type: p.type || "Solo",
        jam: Boolean(p.jam),
        difficulty: p.difficulty || "Beginner",
        tech: Array.isArray(p.tech) ? p.tech : [],
        tags: Array.isArray(p.tags) ? p.tags : [],
        thumbnail: resolveThumbPath(p.thumbnail, slug),
        hero: resolveThumbPath(p.hero || p.thumbnail, slug),
        short_description: p.short_description || "Student project submission.",
        long_description: p.long_description || "Built and published as part of the classroom showcase.",
        links: p.links || {},
        gallery: Array.isArray(p.gallery) ? p.gallery : [],
        featured: Boolean(p.featured),
        date_added: p.date_added || "1970-01-01",
        appUrl: p.appUrl || null,
        lessonUrl: PROJECT_LESSONS[p.id] || null,
        remixZip: p.remixZip || null,
      };
    })
    .sort((a, b) => new Date(b.date_added).getTime() - new Date(a.date_added).getTime());
}

function buildLoadError(error) {
  const message = error && error.message ? error.message : String(error || "Unknown error");
  return new Error(
    `Could not load project data. ${message}. If running from file://, start a local server (examples: \`python3 -m http.server 8080\` or \`node serve-local.js\`).`
  );
}

async function fetchJsonOrNull(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`${url} HTTP ${res.status}`);
  }
  return res.json();
}

function normalizeManifestApps(payload) {
  if (!Array.isArray(payload)) return [];
  const today = new Date().toISOString().slice(0, 10);
  const year = new Date().getFullYear();

  return payload
    .filter((item) => item && item.slug && item.url)
    .map((item) => {
      const slug = String(item.slug).trim();
      const rawStudent = item.student && String(item.student).trim() ? String(item.student).trim() : titleFromSlug(slug) || "Student";
      const prettyStudent = /[A-Z]/.test(rawStudent) ? rawStudent : titleFromSlug(rawStudent.replace(/\s+/g, "-")) || rawStudent;
      const title = item.name && String(item.name).trim() ? String(item.name).trim() : `${prettyStudent} Project`;
      const tech = Array.isArray(item.tech) && item.tech.length > 0 ? item.tech : ["HTML", "CSS", "JavaScript"];
      const tags = Array.isArray(item.tags) && item.tags.length > 0 ? item.tags : ["student-upload"];
      const category = item.category && String(item.category).trim() ? String(item.category).trim() : "Web";
      const term = item.term && String(item.term).trim() ? String(item.term).trim() : "Live";
      const program = item.program && String(item.program).trim() ? String(item.program).trim() : "Student Upload";
      const difficulty = item.difficulty && String(item.difficulty).trim() ? String(item.difficulty).trim() : "Beginner";
      const cohort = item.cohort && String(item.cohort).trim() ? String(item.cohort).trim() : "25-26 School Year";

      return {
        id: `app-${slug}`,
        title,
        student: prettyStudent,
        creatorGroup: creatorGroupFor(prettyStudent, item.creatorGroup),
        year,
        term,
        program,
        cohort,
        category,
        type: item.type && String(item.type).trim() ? String(item.type).trim() : "Solo",
        jam: false,
        difficulty,
        tech,
        tags,
        thumbnail: resolveThumbPath(item.thumbnail, slug),
        hero: resolveThumbPath(item.thumbnail, slug),
        short_description: "Student project uploaded to the classroom showcase.",
        long_description: "Open the app to play or explore the student build.",
        links: { play: item.url },
        gallery: [],
        featured: false,
        date_added: item.date_added || today,
        appUrl: item.url,
        lessonUrl: PROJECT_LESSONS[`app-${slug}`] || null,
        remixZip: item.remixZip || null,
      };
    });
}

export async function loadProjects() {
  if (cache) return cache;
  if (loadingPromise) return loadingPromise;

  loadingPromise = Promise.all([fetchJsonOrNull("./data/projects.json"), fetchJsonOrNull("./apps/manifest.json")])
    .then(([dataPayload, appsPayload]) => {
      const dataProjects = dataPayload && Array.isArray(dataPayload.projects) ? dataPayload.projects : [];
      const appProjects = normalizeManifestApps(appsPayload);
      const merged = normalizeProjects(dataProjects.concat(appProjects));
      cache = merged;
      return cache;
    })
    .catch((error) => {
      loadingPromise = null;
      throw buildLoadError(error);
    });

  return loadingPromise;
}

export async function getProjectById(id) {
  const projects = await loadProjects();
  return projects.find((project) => project.id === id) || null;
}

export function clearProjectCache() {
  cache = null;
  loadingPromise = null;
}
