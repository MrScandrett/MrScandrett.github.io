function seek(video,seconds,signal) {
  signal.throwIfAborted();
  if (video.currentTime === seconds && !video.seeking && video.readyState >= 2) return;
  return new Promise((resolve,reject) => {
    const finish = error => {
      clearTimeout(timer);
      signal.removeEventListener('abort',fail);
      video.removeEventListener('error',fail);
      video.removeEventListener('seeked',done);
      if (error) reject(Error('Frame unavailable'));
      else resolve();
    };
    const fail = () => finish(true), done = () => finish(false);
    const timer = setTimeout(fail,10000);
    signal.addEventListener('abort',fail);
    video.addEventListener('error',fail);
    video.addEventListener('seeked',done);
    try { video.currentTime = seconds; } catch { fail(); }
  });
}

export async function captureFrames(video,{type,edge,step,count,signal,progress}) {
  const start = video.currentTime;
  if (video.seeking || video.readyState < 2 || !video.videoWidth) throw Error();
  const scale = edge ? Math.min(1,edge/Math.max(video.videoWidth,video.videoHeight)) : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1,Math.round(video.videoWidth*scale));
  canvas.height = Math.max(1,Math.round(video.videoHeight*scale));
  const ctx = canvas.getContext('2d');
  const zip = count > 1 && new window.JSZip();
  const mime = type === 'jpg' ? 'image/jpeg' : 'image/png';
  let total = 0;
  try {
    for (let i=0;i<count;i++) {
      const time = start+i*step;
      if (i && time >= video.duration) break;
      progress(i+1);
      if (i) await seek(video,time,signal);
      signal.throwIfAborted();
      ctx.drawImage(video,0,0,canvas.width,canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve,mime,.93));
      signal.throwIfAborted();
      if (blob?.type !== mime) throw Error();
      const suffix = '-'+Math.round(time*1000)+'ms.'+type;
      if (!zip) return {blob,suffix};
      total += blob.size;
      if (total > 100*1024**2) throw RangeError();
      zip.file('frame-'+String(i+1).padStart(2,'0')+suffix,await blob.arrayBuffer());
    }
    return {blob:await zip.generateAsync({type:'blob'}),suffix:'-frames.zip'};
  } finally {
    canvas.width = 0;
    if (!signal.aborted && video.currentTime !== start) video.currentTime = start;
  }
}
