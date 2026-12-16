export const videoFormats = {
  mp4: ['video/mp4','libx264','aac'],
  mov: ['video/quicktime','libx264','aac'],
  mkv: ['video/x-matroska','libx264','aac'],
  webm: ['video/webm','libvpx','libopus'],
  avi: ['video/x-msvideo','mpeg4','libmp3lame'],
  gif: ['image/gif','gif',null]
};

export function videoArgs(ext,edge,fps,bitrate,mute) {
  const [,codec,audio] = videoFormats[ext];
  const gif = ext === 'gif';
  const max = gif ? Math.min(edge || 640,640) : edge;
  const filters = [];
  if (fps || gif) filters.push('fps='+ (gif ? Math.min(fps || 12,15) : fps));
  if (max) filters.push("scale=w='min(iw,"+max+")':h='min(ih,"+max+")':force_original_aspect_ratio=decrease:force_divisible_by=2");
  else filters.push('pad=ceil(iw/2)*2:ceil(ih/2)*2');
  const args = ['-map','0:V:0','-map_metadata','-1','-map_chapters','-1','-vf',filters.join(','),'-c:v',codec];
  if (gif) return [...args,'-an','-t','15','-loop','0'];
  args.push('-pix_fmt','yuv420p','-threads','1','-b:v',bitrate+'k');
  if (codec === 'libx264') args.push('-preset','ultrafast');
  if (codec === 'libvpx') args.push('-deadline','realtime','-cpu-used','8');
  if (mute) args.push('-an');
  else args.push('-map','0:a:0?','-c:a',audio,'-ac','2','-b:a','128k');
  if (ext==='mp4' || ext==='mov') args.push('-movflags','+faststart');
  return args;
}

import {encoderArgs} from './audio-options.mjs';

export function trackArgs(ext,bitrate) {
  const args = ['-map','0:a:0','-vn','-map_metadata','-1','-map_chapters','-1','-ac','2'];
  return args.concat(ext === 'wav' ? ['-c:a','pcm_s16le'] : encoderArgs(ext,bitrate));
}
