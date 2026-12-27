export function saveLabel(state, connected) {
  if (!connected || state === "left" || !state) return "This browser";
  if (state === "synced") return "Last sync confirmed";
  if (["clash", "trouble", "open"].includes(state)) return "Needs attention";
  return state === "unchecked" ? "Check Drive" : "Sync pending";
}

export async function storageEstimate(label, meter, storage = navigator.storage) {
  try {
    const { usage, quota } = await storage.estimate();
    if (!(quota > 0) || !Number.isFinite(usage)) throw new Error();
    const size = n => n >= 1073741824 ? (n / 1073741824).toLocaleString(undefined, { maximumFractionDigits: 1 }) + " GB"
      : (n / 1048576).toLocaleString(undefined, { maximumFractionDigits: 1 }) + " MB";
    meter.value = usage / quota;
    meter.hidden = false;
    label.textContent = "About " + size(usage) + " of " + size(quota) + " used in this browser" +
      (usage / quota >= .85 ? ". Space is low. Save a backup." : "");
  } catch {
    meter.hidden = true;
    label.textContent = "Browser storage estimate unavailable";
  }
}

function download(blob, filename) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export function previewButton(projects, tool, copy) {
  const box = document.createElement("div");
  const preview = document.createElement("button");
  preview.type = "button";
  preview.className = "button";
  preview.textContent = "Preview";
  const status = document.createElement("p");
  status.role = "status";
  box.append(preview, status);
  preview.onclick = async () => {
    preview.disabled = true;
    status.textContent = "Checking files…";
    try {
      const { total, sites, backup, check } = await projects.previewCopy(tool.id, copy.id);
      const options = document.createDocumentFragment();
      const add = (label, getBlob, filename) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button";
        button.textContent = label;
        button.onclick = () => {
          try { check(); download(getBlob(), filename); }
          catch { box.replaceChildren("Reopen My Work and check your account."); }
        };
        options.append(button);
      };
      if (backup) add("Save separate backup", () => backup, tool.id + "-earlier.workspace.json");
      if (sites.length) {
        const { validateProject } = await import("../web-studio/project.mjs");
        for (const site of sites) {
          let project;
          try { project = validateProject(site); } catch { continue; }
          delete project.submission;
          add("Download a copy of " + project.title, () => new Blob([JSON.stringify({
            ...project, id: crypto.randomUUID(), title: project.title.slice(0, 68) + " (recovered)"
          })], { type: "application/json" }), "Recovered.webstudio.json");
        }
      }
      check();
      status.textContent = total + " saved item(s). " + (backup ? "Keep downloads private." : "Too large for a workspace backup.") +
        (sites.length ? " Open downloaded projects in Web Studio as new copies." : "");
      box.append(options);
      preview.remove();
    } catch {
      status.textContent = "Could not verify this copy. Check your connection and sign-in. Current work is unchanged.";
      preview.disabled = false;
    }
  };
  return box;
}
