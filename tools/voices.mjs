// Renders every line in src/story/lines.js to assets/voice/*.mp3.
// Renders only missing files; pass --all to redo everything.
// Offline: Windows built-in voices -> own DSP (whisper / child) -> ffmpeg radio chains.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { LINES } from '../src/story/lines.js';

const root = path.resolve(import.meta.dirname, '..');
const tmp = path.join(root, '.cache/voice');
const out = path.join(root, 'assets/voice');
fs.mkdirSync(tmp, { recursive: true });
fs.mkdirSync(out, { recursive: true });

const CAST = {
  doc: { voice: 'Mark', rate: 0.9, pitch: 0.92 },
  fake: { voice: 'Mark', rate: 0.86, pitch: 0.86 },
  hale: { voice: 'David', rate: 1.0, pitch: 0.95 },
  tech: { voice: 'Zira', rate: 1.05, pitch: 0.95 },
  d9884: { voice: 'Zira', rate: 0.78, pitch: 0.95 },
  child: { voice: 'Zira', rate: 0.72, pitch: 1.35 },
};
const RADIO = 'highpass=f=380,lowpass=f=3100,acompressor=threshold=-24dB:ratio=6:attack=3:release=80:makeup=6,acrusher=bits=9:mix=0.35:mode=log,equalizer=f=1700:t=q:w=1:g=5,alimiter=limit=0.85';
const FX = {
  doc: RADIO,
  // almost the same transmission. A little slower, a little too clean at the bottom end.
  fake: `highpass=f=170,lowpass=f=2700,acompressor=threshold=-24dB:ratio=6:attack=3:release=80:makeup=6,acrusher=bits=9:mix=0.3:mode=log,vibrato=f=3.1:d=0.05,aecho=0.9:0.5:23:0.25,alimiter=limit=0.85`,
  hale: 'highpass=f=90,equalizer=f=220:t=q:w=1:g=3,acompressor=threshold=-20dB:ratio=3:makeup=3,aecho=0.9:0.4:31|53:0.16|0.1,alimiter=limit=0.85',
  tech: 'highpass=f=120,lowpass=f=5200,acompressor=threshold=-20dB:ratio=3:makeup=3,aecho=0.9:0.4:19|37:0.18|0.1,alimiter=limit=0.85',
  d9884: 'highpass=f=140,volume=2.2,acompressor=threshold=-26dB:ratio=5:makeup=8,alimiter=limit=0.85',
  child: 'highpass=f=250,vibrato=f=5.5:d=0.35,tremolo=f=3.7:d=0.3,acompressor=threshold=-22dB:ratio=4:makeup=5,alimiter=limit=0.85',
};

// 1 ── batch synth through WinRT (OneCore voices)
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const todo = Object.entries(LINES).filter(([id]) => process.argv.includes('--all') || !fs.existsSync(path.join(out, id + '.mp3')));
if (!todo.length) { console.log('nothing to render'); process.exit(); }
const jobs = todo.map(([id, [who, en, , tts]]) => {
  const c = CAST[who];
  return { id, voice: c.voice, ssml: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><prosody rate="${c.rate}" pitch="${Math.round((c.pitch - 1) * 100)}%">${esc(tts || en)}</prosody></speak>` };
});
fs.writeFileSync(path.join(tmp, 'jobs.json'), JSON.stringify(jobs));
fs.writeFileSync(path.join(tmp, 'synth.ps1'), `
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
[void][Windows.Storage.Streams.DataReader,Windows.Storage.Streams,ContentType=WindowsRuntime]
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$m = [System.WindowsRuntimeSystemExtensions].GetMethods() | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' } | select -First 1
function Wait-Op($op,$t){ $k=$m.MakeGenericMethod($t).Invoke($null,@($op)); $k.Wait() | Out-Null; $k.Result }
$s = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$jobs = Get-Content -Raw -Encoding UTF8 "$PSScriptRoot/jobs.json" | ConvertFrom-Json
foreach($j in $jobs){
  $s.Voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | ? { $_.DisplayName -like ('*'+$j.voice+'*') } | select -First 1
  $st = Wait-Op ($s.SynthesizeSsmlToStreamAsync($j.ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $n = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($st)
  $f = [IO.File]::Create("$PSScriptRoot/$($j.id).raw.wav"); $n.CopyTo($f); $f.Close()
}
`);
execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(tmp, 'synth.ps1')], { stdio: 'inherit' });

// 2 ── DSP
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const readF32 = f => { const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
function writeWav(f, x, sr = 22050) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-1, Math.min(1, x[i])) * 32767 | 0, 44 + i * 2);
  fs.writeFileSync(f, b);
}
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]];[im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (inv ? 2 : -2) * Math.PI / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + len / 2;
      const r = re[q] * c - im[q] * s, t = re[q] * s + im[q] * c;
      re[q] = re[p] - r; im[q] = im[p] - t; re[p] += r; im[p] += t;
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
// keep the spectral envelope, replace the vocal cords with noise -> a true whisper
function whisper(x, voiced = 0.12) {
  const N = 512, hop = 128, y = new Float32Array(x.length + N);
  for (let o = 0; o + N < x.length; o += hop) {
    const re = new Float64Array(N), im = new Float64Array(N), w = i => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    for (let i = 0; i < N; i++) re[i] = x[o + i] * w(i);
    fft(re, im);
    const mag = Array.from({ length: N / 2 + 1 }, (_, k) => Math.hypot(re[k], im[k]));
    for (let k = 0; k <= N / 2; k++) {
      let s = 0, c = 0; for (let j = -5; j <= 5; j++) { const q = k + j; if (q >= 0 && q <= N / 2) { s += mag[q] * mag[q]; c++; } }
      const f = k * 22050 / N, tilt = f < 500 ? f / 500 : 1 + f / 5000;
      const e = Math.sqrt(s / c) * tilt, ph = Math.random() * 2 * Math.PI;
      re[k] = re[k] * voiced + e * Math.cos(ph); im[k] = im[k] * voiced + e * Math.sin(ph);
      if (k && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; }
    }
    im[0] = im[N / 2] = 0;
    fft(re, im, true);
    for (let i = 0; i < N; i++) y[o + i] += re[i] * w(i) * 0.7;
  }
  return y;
}

for (const [id, [who]] of todo) {
  const raw = path.join(tmp, id + '.raw.wav'); let src = raw;
  if (who === 'd9884' || who === 'child') {
    src = path.join(tmp, id + '.dsp.wav');
    writeWav(src, whisper(readF32(raw), who === 'child' ? 0.75 : 0.22));
  }
  ff('-i', src, '-af', `silenceremove=start_periods=1:start_threshold=-50dB,${FX[who]},areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse`, '-ac', '1', '-ar', '24000', '-b:a', '40k', path.join(out, id + '.mp3'));
}
const files = fs.readdirSync(out);
console.log(files.length, 'lines,', (files.reduce((a, f) => a + fs.statSync(path.join(out, f)).size, 0) / 1024 | 0) + ' KB');
