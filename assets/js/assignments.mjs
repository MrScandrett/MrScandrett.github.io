// No uploads. Students choose which response and attachment to hand in.
const prefix = "mw-assignment:v1:";
const decisions = {revise:"Revision requested",complete:"Complete",showcase:"Recommended for Showcase · not published"};
const uuid = value => typeof value === "string" && /^[a-f0-9-]{36}$/.test(value);
const text = (value,max) => typeof value === "string" && value.length <= max;
export function readTask(raw) {
  if (!text(raw,20000)) throw Error();
  const {v,id,slug,title,instructions,starter,due} = JSON.parse(decodeURIComponent(raw));
  if (v !== 1 || !uuid(id) || !text(slug,48) || !/^[a-z0-9][a-z0-9-]*$/.test(slug) ||
      !text(title,60) || !title.trim() || !text(instructions,800) || !instructions.trim() || !text(starter,500) ||
      !(due === null || (Number.isSafeInteger(due) && due>0 && due<8640000000000000))) throw Error();
  return {v,id,slug,title,instructions,starter,due};
}

export function feedbackFor(task, data) {
  if (data?.kind !== "class-feedback-v1" || !uuid(data.attempt) || data.id !== task.id ||
      task.attempt !== data.attempt || typeof data.decision !== "string" || !Object.hasOwn(decisions,data.decision) ||
      !text(data.message,2000) || !data.message.trim()) throw Error();
  return {decision:data.decision,message:data.message};
}

async function attachment(file) {
  if (!file) return "";
  if (file.size > 5*1024*1024) throw Error("For ZIPs over 5 MB, remove the attachment and hand it in separately.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0]!==80 || bytes[1]!==75 || bytes[2]!==3 || bytes[3]!==4) throw Error("Choose a project ZIP.");
  let binary="";
  for(let i=0;i<bytes.length;i+=16384) binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(binary);
}

export function mountAssignments(doc, storage) {
  const get = id => doc.getElementById(id);
  const tasks = new Map();
  const status = value => { get("taskStatus").textContent = value; };
  const node = (parent,tag,value="") => {
    const n=doc.createElement(tag);
    n.textContent=value;
    parent.append(n);
    return n;
  };
  function persist(task) {
    storage.setItem(prefix+task.id,JSON.stringify(task));
    tasks.set(task.id,task);
  }
  function card(task) {
    const box=node(get("taskList"),"article");
    box.id="task-"+task.id;
    const summary=node(box,"div");
    const heading=node(summary,"h2",task.title);
    heading.tabIndex=-1;
    const state=node(summary,"span");
    const update=()=>{
      const due=task.due ? " · Due "+new Date(task.due).toLocaleString() : "";
      const stage=task.decision ? decisions[task.decision] : task.attempt ? "Response prepared" : "Draft";
      state.textContent=" · "+stage+due+(task.due && task.due<Date.now() && !task.attempt?" · Past due":"");
    };
    update();
    node(box,"p",task.instructions);
    const link=node(box,"a","Open class lessons");
    link.href="/class/"+task.slug;
    if(task.message) node(box,"p","Feedback · "+task.message);
    const code=node(node(box,"label","Student code (use a class nickname)"),"input");
    code.maxLength=32;
    code.value=task.code||"";
    const answer=node(node(box,"label","My response"),"textarea");
    answer.rows=5;
    answer.maxLength=5000;
    answer.value=task.answer;
    const file=node(node(box,"label","Optional project ZIP · up to 5 MB"),"input");
    file.type="file";
    file.accept=".zip";
    node(box,"small","Attachments are included only in the downloaded response. Choose the ZIP again for each revision.");
    const buttons=node(box,"div");
    buttons.className="mw-actions";
    const send=node(buttons,"button","Download hand-in");
    const remove=node(buttons,"button","Remove from browser");
    const note=node(box,"p");
    note.role="status";
    function save() {
      try {
        persist({...task,answer:answer.value,code:code.value,attempt:null,decision:null});
        Object.assign(task,tasks.get(task.id));
        update();
        note.textContent="Draft saved in this browser.";
      } catch { note.textContent="Draft not saved. Copy your response before leaving."; }
    }
    answer.oninput=code.oninput=file.onchange=save;
    send.onclick=async()=>{
      if(!answer.value.trim() || !code.value.trim()){note.textContent="Enter a student code and response first.";return;}
      send.disabled=true;
      try {
        const input=file.files[0];
        const zip=await attachment(input);
        if(input!==file.files[0] || !box.isConnected) return;
        const attempt=task.attempt || crypto.randomUUID();
        const response={kind:"class-response-v1",id:task.id,title:task.title,attempt,code:code.value,answer:answer.value,zip};
        const next={...task,code:code.value,answer:answer.value,attempt};
        persist(next);
        Object.assign(task,next);
        update();
        const a=doc.createElement("a");
        a.download=task.slug+"-"+attempt.slice(0,8)+".json";
        a.href=URL.createObjectURL(new Blob([JSON.stringify(response)],{type:"application/json"}));
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),60000);
        note.textContent="Give the downloaded JSON file privately to your teacher. Nothing was sent automatically.";
      } catch(err){note.textContent=err.message || "Could not prepare hand-in.";}
      finally {send.disabled=false;}
    };
    remove.onclick=()=>{
      if (!confirm("Remove this assignment, draft and feedback from this browser?"))return;
      storage.removeItem(prefix+task.id);
      tasks.delete(task.id);
      box.remove();
      get("mw-tasks").querySelector("summary").focus();
      count();
    };
    return box;
  }
  function count(){get("taskCount").textContent=tasks.size?"("+tasks.size+")":"";}
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(prefix))continue;
    try {
      const task=JSON.parse(storage.getItem(key));
      readTask(encodeURIComponent(JSON.stringify(task)));
      if(key===prefix+task.id && text(task.answer,5000)){tasks.set(task.id,task);card(task);}
    } catch {status("A saved assignment could not be read.");}
  }
  count();
  get("feedbackFile").onchange=async e=>{
    const file=e.target.files[0];
    e.target.value="";
    if(!file)return;
    try {
      if(file.size>20000)throw Error();
      const data=JSON.parse(await file.text());
      const task=tasks.get(data.id);
      const next={...task,...feedbackFor(task,data)};
      persist(next);
      const old=get("task-"+task.id);
      const updated=card(next);
      old.replaceWith(updated);
      updated.querySelector("h2").focus();
      status("Feedback opened for "+task.title+".");
    } catch {status("Choose feedback for the latest hand-in saved in this browser.");}
  };
  function incoming(){
    const panel=get("incoming");
    panel.replaceChildren();
    if(!doc.location.hash.startsWith("#assignment="))return;
    get("mw-tasks").open=true;
    try {
      const task=readTask(doc.location.hash.slice(12));
      if(tasks.has(task.id)){
        get("task-"+task.id).querySelector("h2").focus();
        return;
      }
      node(panel,"strong",task.title);
      node(panel,"p",task.instructions);
      const add=node(panel,"button","Add assignment");
      add.onclick=()=>{
        try {
          const next={...task,answer:task.starter};
          persist(next);
          panel.replaceChildren();
          count();
          card(next).querySelector("h2").focus();
          doc.defaultView.history.replaceState(null,"",doc.location.pathname+doc.location.search);
        } catch {status("Could not save this assignment. Check browser storage.");}
      };
      add.focus();
    } catch {status("Invalid assignment link. Ask your teacher for another copy.");}
  }
  incoming();
  doc.defaultView.addEventListener("hashchange",incoming);
}
if(typeof document!=="undefined"){
  try {mountAssignments(document,localStorage);}
  catch {document.getElementById("taskStatus").textContent="Assignments need browser storage. Check this browser’s settings.";}
}
