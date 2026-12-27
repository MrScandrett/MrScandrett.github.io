// After publishing: do class links answer, and is the teacher desk still behind its sign-in?
// It can't sign in, so it doesn't prove the owner gets through. Usage: npm run check:desk-live
const GIVE_UP = Date.now() + 60_000;
const get = (url) => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000) });

const checks = {
  "class links": async () => {
    const res = await get("https://mrscandrett.fun/class/no-such-class-link");
    const text = await res.text();
    return res.status === 404 && text.startsWith("This class link is unavailable") ? "" : `answered ${res.status}`;
  },
  "teacher desk sign-in": async () => {
    const res = await get("https://teacher.mrscandrett.fun/");
    const host = new URL(res.headers.get("location") || "https://none.invalid", "https://teacher.mrscandrett.fun").hostname;
    return res.status === 302 && host.endsWith(".cloudflareaccess.com") ? "" : `answered ${res.status} without the sign-in redirect`;
  },
};

let failed = false;
for (const [name, check] of Object.entries(checks)) {
  let problem;
  for (;;) {
    problem = await check().catch((error) => `could not be read (${error.message})`);
    if (!problem || Date.now() > GIVE_UP) break;
    await new Promise((resolve) => setTimeout(resolve, 4000));
  }
  console.log(`${problem ? "✗" : "✓"} ${name}${problem ? `: ${problem}` : ""}`);
  failed ||= Boolean(problem);
}
process.exit(failed ? 1 : 0);
