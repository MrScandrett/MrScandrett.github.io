// Uncompressed Windows bitmap. Rows are bottom-up BGR, padded to 4 bytes.
export function bitmap({width:w,height:h,data}) {
  const stride = (w*3+3)&~3;
  const bytes = new Uint8Array(54+stride*h);
  const view = new DataView(bytes.buffer);
  bytes.set([66,77]);
  for (const [offset,value] of [[2,bytes.length],[10,54],[14,40],[18,w],[22,h],[34,stride*h]]) {
    view.setUint32(offset,value,true);
  }
  bytes[26]=1;
  bytes[28]=24;
  for (let y=0; y<h; y++) {
    let out = 54+(h-1-y)*stride;
    for (let i=y*w*4; i<(y+1)*w*4; i+=4) {
      bytes[out++]=data[i+2];
      bytes[out++]=data[i+1];
      bytes[out++]=data[i];
    }
  }
  return new Blob([bytes],{type:'image/bmp'});
}

// GIF89a with a 6×7×6 palette and a transparent index. Reset the LZW
// dictionary before its code width grows, keeping all codes at nine bits.
export function stillGif({width:w,height:h,data}) {
  const bytes = new Uint8Array(1024+Math.ceil(w*h*1.16));
  bytes.set([71,73,70,56,57,97,w,w>>8,h,h>>8,247,0,0]);
  for (let k=0;k<252;k++) {
    bytes[13+3*k]=Math.floor(k/42)*51;
    bytes[14+3*k]=Math.round(Math.floor(k/6)%7*42.5);
    bytes[15+3*k]=(k%6)*51;
  }
  bytes.set([33,249,4,1,0,0,255,0,44,0,0,0,0,w,w>>8,h,h>>8,0,8],781);
  let pos=800,block=0,bits=0,count=0;
  function byte(value) {
    if (!block || bytes[block]===255) block=pos++;
    bytes[block]++;
    bytes[pos++]=value;
  }
  function code(value) {
    bits |= value<<count;
    count+=9;
    while (count>=8) {
      byte(bits);
      bits>>>=8;
      count-=8;
    }
  }
  for (let i=0;i<data.length;i+=4) {
    if (i%1000===0) code(256);
    code(data[i+3]<128 ? 255 : Math.round(data[i]/51)*42 +
      Math.round(data[i+1]/42.5)*6 + Math.round(data[i+2]/51));
  }
  code(257);
  if (count) byte(bits);
  bytes[pos++]=0;
  bytes[pos++]=59;
  return new Blob([bytes.subarray(0,pos)],{type:'image/gif'});
}

export function icon(png) {
  // Zero width and height in an ICO directory denote 256 px.
  const header = new Uint8Array(22);
  header.set([0,0,1,0,1,0,0,0,0,0,1,0,32,0]);
  new DataView(header.buffer).setUint32(14,png.size,true);
  header[18]=22;
  return new Blob([header,png],{type:'image/x-icon'});
}

export async function encodeImage(img,type,limit,quality) {
  const canvas = document.createElement('canvas');
  const w = img.naturalWidth, h = img.naturalHeight;
  const scale = type==='ICO' ? 256/Math.max(w,h) : Math.min(1,limit/Math.max(w,h));
  const width = Math.max(1,Math.round(w*scale)), height = Math.max(1,Math.round(h*scale));
  canvas.width = type==='ICO' ? 256 : width;
  canvas.height = type==='ICO' ? 256 : height;
  try {
    const ctx = canvas.getContext('2d');
    if (['JPG','BMP'].includes(type)) {
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,width,height);
    }
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,Math.floor((canvas.width-width)/2),Math.floor((canvas.height-height)/2),width,height);
    if (type==='BMP' || type==='GIF') {
      const pixels = ctx.getImageData(0,0,width,height);
      return type==='BMP' ? bitmap(pixels) : stillGif(pixels);
    }
    if (type==='SVG') {
      const png = canvas.toDataURL('image/png');
      if (!png.startsWith('data:image/png;')) throw Error();
      return new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><image width="100%" height="100%" href="'+png+'"/></svg>'],{type:'image/svg+xml'});
    }
    const mime = 'image/'+({JPG:'jpeg',ICO:'png',HEIC:'heic'}[type] || type.toLowerCase());
    const blob = await new Promise(resolve => canvas.toBlob(resolve,mime,quality));
    if (blob?.type!==mime) throw Error();
    return type==='ICO' ? icon(blob) : blob;
  } finally {
    canvas.width=0;
  }
}
