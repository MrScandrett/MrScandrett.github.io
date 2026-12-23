export const formats = {
  wav: ['WAV', 'audio/wav', null, 'Uncompressed audio for editing.'],
  mp3: ['MP3', 'audio/mpeg', 'libmp3lame', 'Small files for sharing and playback.'],
  flac: ['FLAC', 'audio/flac', 'flac', 'Lossless compression of the converted 16-bit audio.'],
  ogg: ['OGG', 'audio/ogg', 'libopus', '48 kHz Opus audio for games and web projects.'],
  aac: ['AAC', 'audio/aac', 'aac', 'Raw AAC audio for media workflows.'],
  m4a: ['M4A', 'audio/mp4', 'aac', 'AAC audio in an MP4 container for music players.']
};
export function encoderArgs(extension, bitrate) {
  const codec = formats[extension][2];
  return ['-c:a',codec,...(extension==='flac' ? ['-sample_fmt','s16'] : ['-b:a',bitrate+'k'])];
}
