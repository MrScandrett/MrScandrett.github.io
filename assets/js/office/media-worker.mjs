// Load the single-thread build only on request. No cross-origin isolation needed.
const base = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/ffmpeg-core';
let core;
self.onmessage = async ({data}) => {
  if (data.init) {
    try {
      const {default:createCore} = await import(base+'.js');
      core = await createCore({
        mainScriptUrlOrBlob: base+'.js#'+btoa(JSON.stringify({wasmURL:base+'.wasm'})),
        locateFile: path => path.endsWith('.wasm') ? base+'.wasm' : path
      });
      postMessage({ready:true});
    } catch {
      postMessage({failed:true});
    }
    return;
  }
  const input = data.video ? 'source.'+data.video : 'source.wav';
  const output = 'result.'+data.extension;
  try {
    core.FS.writeFile(input,new Uint8Array(data.buffer));
    const code = core.exec('-v','error','-protocol_whitelist','file','-i',input,...data.args,output);
    if (code !== 0) throw Error();
    const bytes = core.FS.readFile(output);
    if (!bytes.length) throw Error();
    postMessage({bytes},[bytes.buffer]);
  } catch {
    postMessage({failed:true});
  } finally {
    for (const path of [input,output]) {
      try { core.FS.unlink(path); } catch {}
    }
    core.reset();
  }
};
