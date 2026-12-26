// The Google Drive box on the reader's own-books shelf.

const TROUBLE = {
  signin: "Google’s sign-in has run out. Reconnect to keep syncing. Books on this device still open.",
  offline: "Couldn’t reach Google Drive. Books on this device still open.",
  full: "Your Google Drive is full, so some books weren’t copied. Your places and notes still sync.",
  cancelled: "Google sign-in was closed before it finished.",
  popup: "This browser blocked Google’s sign-in window. Allow pop-ups for this site, then try again.",
  permission: "Google didn’t give permission to save files. Try again and leave the Drive box ticked.",
  blocked: "Google didn’t allow this sign-in. A school or family account may need an adult to approve it.",
};
const ago = (at) => {
  const minutes = Math.floor((Date.now() - at) / 60000);
  if (!at) return "Not synced yet";
  if (minutes < 1) return "Synced just now";
  if (minutes < 60) return `Synced ${minutes} min ago`;
  return `Synced ${new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`;
};

export function createPanel(box, drive) {
  let explaining = false;
  let ready = false;
  let turn = 0;

  // Google's code is fetched only for someone who uses sync, or has just asked about it.
  const prepare = () => drive.ready().then(() => { ready = true; update(); }, () => { ready = false; update("offline"); });

  function button(text, action, primary) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "rd-btn" + (primary ? " rd-primary" : "");
    b.textContent = text;
    b.dataset.act = text;
    b.addEventListener("click", action);
    return b;
  }
  const line = (text) => Object.assign(document.createElement("p"), { textContent: text });

  async function update(problem) {
    const mine = ++turn;
    const others = drive.state ? await drive.strangers().catch(() => []) : [];
    if (mine !== turn) return;
    const parts = [];
    const actions = document.createElement("div");
    actions.className = "rd-drive-actions";
    const trouble = problem || drive.status;
    const working = drive.status === "working";

    if (!drive.state && !explaining) {
      parts.push(line("Want to read these books on your phone or another computer too?"));
      actions.append(button("Sync with Google Drive", () => { explaining = true; prepare(); update(); }));
    } else if (!drive.state) {
      parts.push(line("Sign in with Google and your books follow you."));
      const list = document.createElement("ul");
      for (const text of [
        "Books you add, your place, bookmarks and highlights are saved in a “ClassroomOS” folder in your own Drive.",
        "This site can only see files it put there, not the rest of your Drive.",
        "Under 13? Ask a parent or teacher first. On a shared computer, turn sync off when you finish.",
      ]) list.append(Object.assign(document.createElement("li"), { textContent: text }));
      const more = document.createElement("li");
      more.append(Object.assign(document.createElement("a"), { href: "privacy.html", textContent: "What we save and how to remove it" }));
      list.append(more);
      parts.push(list);
      const go = button("Continue with Google", () => drive.connect(), true);
      go.disabled = !ready || working;
      actions.append(go, button("Not now", () => { explaining = false; update(); }));
    } else {
      const p = line("");
      const strong = document.createElement("strong");
      strong.textContent = "Google Drive sync is on";
      const small = document.createElement("small");
      small.textContent = [drive.state.email, working ? drive.detail : ago(drive.state.at)].filter(Boolean).join(" · ");
      p.append(strong, document.createElement("br"), small);
      parts.push(p);
      if (drive.signedIn) {
        const now = button("Sync now", () => drive.sync());
        now.disabled = working;
        actions.append(now);
        if (others.length) {
          const adopt = button(others.length === 1 ? "Copy 1 book already here to my Drive" : `Copy ${others.length} books already here to my Drive`, () => drive.adopt(), true);
          adopt.disabled = working;
          actions.append(adopt);
        }
      } else {
        const again = button("Reconnect", () => drive.connect(), true);
        again.disabled = !ready || working;
        actions.append(again);
      }
      const hub = document.createElement("a");
      hub.className = "rd-btn";
      hub.href = "my-work.html";
      hub.textContent = "All my work";
      actions.append(hub, button("Turn off", () => {
        if (!confirm("Turn off sync on this device? Your Drive keeps its copies, and books already on this device stay here. On a shared computer, remove those books too.")) return;
        explaining = false;
        drive.disconnect();
      }));
    }
    box.dataset.state = !drive.state ? "off" : !drive.signedIn ? "signin" : trouble; // for tests and styling
    const idle = trouble === "idle" || trouble === "working";
    const notice = !idle ? TROUBLE[trouble] || "Something went wrong talking to Google Drive. Try again in a moment." : drive.state && !drive.signedIn ? TROUBLE.signin : "";
    if (notice) parts.push(line(notice));

    const focused = box.contains(document.activeElement) ? document.activeElement.dataset.act : "";
    box.replaceChildren(...parts, actions);
    if (focused) ([...actions.children].find((b) => b.dataset.act === focused && !b.disabled) || actions.querySelector("button:not(:disabled), a"))?.focus();
  }

  return {
    update: () => update(),
    show() { box.hidden = false; update(); if (drive.state) prepare(); },
  };
}
