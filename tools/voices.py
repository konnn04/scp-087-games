"""Acts every line in src/story/lines.js and writes assets/voice/*.mp3.

  python tools/voices.py                 only the missing lines
  python tools/voices.py --all           everything
  python tools/voices.py p13 e04         just these

Kokoro (Apache 2.0) speaks, on the CPU. What makes it acting: every character is a blend of two voices, each sentence
is spoken on its own with its own pace, the silences between them are written per line, and several readings are made of
every sentence. A speech recogniser throws out readings with wrong words; the one whose pitch moves most is kept
(the flattest for the voice that is not Control). Setup: see README. Needs ffmpeg and node."""
import json, os, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TTS, OUT = ROOT / ".cache/tts", ROOT / "assets/voice"
os.environ.setdefault("HF_HOME", str(TTS / "hf"))
import numpy as np, librosa, pyloudnorm

# voice, second voice, share of the second, speed, pitch in semitones, seconds between sentences
CAST = {
    "doc": ("bm_george", "bm_lewis", .30, .97, -.6, .34),
    "fake": ("bm_george", "bm_lewis", .30, .90, -1.0, .26),
    "hale": ("am_michael", "am_onyx", .35, .97, -1.2, .30),
    "tech": ("af_sarah", "af_nova", .25, 1.05, 0, .22),
    "d9884": ("af_nicole", "af_heart", .45, .92, .4, .55),
    "child": ("af_nicole", "af_sky", .55, .86, 4.2, .60),
}
# line: (speed, pause) as multiples of the character's own. Fast and tight is panic, slow and open is something hard to say.
ACT = {
    # Control: by the book, then something slips, then he stops hiding it
    "p02": (.97, 1.4), "a12": (.94, 2.2), "a17": (.92, 1.8), "a18": (.95, 2.4), "a18b": (.92, 1.8), "r01": (.90, 2.4), "b02": (.88, 1), "b03": (.93, 1.8), "b08": (1.10, .8), "b09": (.92, 2.4), "a13": (.86, 1.3), "c02": (.95, 1.8), "c03": (1.04, 1), "c05": (1.06, 1.2), "c06": (.92, 1.6),
    "d05": (.96, 1.6), "d08": (1.02, 1), "d09": (.95, 1.8), "e04": (1.12, .5), "e06": (1.14, .7), "f01": (1.08, .8), "f01b": (1.0, 1.4), "f03": (1.10, .7), "f05": (1.08, .8), "f07": (.98, 1), "f10": (1.0, 1.2), "f09": (.84, 2), "k04": (1.05, 1), "h02": (.92, 1), "h03": (.90, 1),
    # Hale: tired and kind, then ashamed, then certain
    "p07": (.98, 1.4), "p09": (.92, 1.7), "p10": (.90, 1.6), "p13": (1.0, 1.3), "j04": (1.05, 1.4), "j05": (1.14, .7), "j06": (.98, 1.5), "j09": (1.02, 1.8), "f04": (1.06, 1), "f06": (.92, 1.7), "f08": (.98, 1.3), "k03": (1.14, .8), "k05": (.98, 1.4), "k06": (1.10, .8), "k07": (.94, 1.7), "r02": (.98, 1.2),
    # the voice that is not Control, and the child
    "c10": (.86, 1), "f02": (1.12, 1),
    # June
    "a03": (.90, 1.4),
    "z01": (1.0, .9), "z02": (.96, 1), "z03": (1.02, 1), "z04": (.94, 1.2), "z08": (.94, 1.2), "z07": (.88, 1),
}
RADIO = "highpass=f=300,lowpass=f=3600,acompressor=threshold=-22dB:ratio=3:attack=8:release=140:makeup=3,acrusher=bits=11:mix=0.18:mode=log,equalizer=f=1900:t=q:w=1:g=3"
FX = {
    "doc": RADIO,
    # almost the same transmission: a little too clean at the bottom end, and it wavers
    "fake": "highpass=f=160,lowpass=f=2800,acompressor=threshold=-24dB:ratio=5:attack=3:release=80:makeup=4,vibrato=f=3.1:d=0.05,aecho=0.9:0.5:23:0.22",
    "hale": "highpass=f=80,acompressor=threshold=-20dB:ratio=2.5:makeup=2,aecho=0.9:0.35:31|53:0.13|0.08",
    "tech": "highpass=f=100,lowpass=f=9000,acompressor=threshold=-20dB:ratio=2.5:makeup=2,aecho=0.9:0.35:19|37:0.14|0.08",
    "d9884": "highpass=f=110,acompressor=threshold=-26dB:ratio=3:makeup=5",
    "child": "highpass=f=220,vibrato=f=5.2:d=0.12,acompressor=threshold=-24dB:ratio=3:makeup=4",
}
LUFS = {"doc": -17, "fake": -18, "hale": -17, "tech": -18, "d9884": -20, "child": -20}

LINES = json.loads(subprocess.run(["node", "--input-type=module", "-e", f"import('{(ROOT/'src/story/lines.js').as_uri()}').then(m=>process.stdout.write(JSON.stringify(m.LINES)))"], capture_output=True, check=True).stdout.decode("utf8"))
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split()
def say_num(n):
    if n in (7714, 115): return " ".join(ONES[int(c)] for c in str(n))
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10 - 2] + (" " + ONES[n % 10] if n % 10 else "")
    return say_num(n // 100) + " hundred" + (" and " + say_num(n % 100) if n % 100 else "") if n < 1000 else str(n)
def words(s):
    s = re.sub(r"(?<=\d)[ ,-](?=\d)", "", s.lower().replace("’", "'"))
    s = re.sub(r"(\d+)(?:st|nd|rd|th)?", lambda m: " " + say_num(int(m[1])) + " ", s).replace("okay", "ok").replace("all right", "alright")
    return re.sub(r"[^a-z ]", " ", s.replace("'", "").replace("-", " ")).split()
def wer(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))
def trim(x):
    _, (a, b) = librosa.effects.trim(x, top_db=42, frame_length=1024, hop_length=256); return x[max(0, a - 480):min(len(x), b + 2000)]
def melody(x):  # spread of the pitch in semitones
    f, v, _ = librosa.pyin(x, fmin=60, fmax=500, sr=24000, frame_length=1024); f = f[v]
    return float(np.std(12 * np.log2(f / np.median(f)))) if len(f) > 8 else 0.

def main():
    ids = [a for a in sys.argv[1:] if a in LINES] or [i for i in LINES if "--all" in sys.argv or not (OUT / f"{i}.mp3").exists()]
    if not ids: return print("nothing to render")
    from kokoro_onnx import Kokoro
    from faster_whisper import WhisperModel
    k, ear, logf = Kokoro(str(TTS / "kokoro.onnx"), str(TTS / "voices.bin")), WhisperModel("base.en", device="cpu", compute_type="int8"), TTS / f"log{os.getpid()}.json"
    log = json.loads(logf.read_text()) if logf.exists() else {}; OUT.mkdir(parents=True, exist_ok=True)
    hear = lambda x: " ".join(s.text for s in ear.transcribe(librosa.resample(x, orig_sr=24000, target_sr=16000), language="en", beam_size=3)[0]).strip()
    for i in ids:
        who, en = LINES[i][:2]; v1, v2, mix, speed, semi, gap = CAST[who]; sp, pa = ACT.get(i, (1, 1)); text = (LINES[i][3] if len(LINES[i]) > 3 else en).replace("...", ",").strip(", ")
        text = re.sub(r",\s*,", ",", text); parts = [p for p in re.split(r"(?<=[.!?])\s+", text) if p]; out = []
        for n, part in enumerate(parts):
            takes = []
            for m, s in ((mix, 1), (mix + .2, 1.03), (mix - .2, .97)) if who != "fake" else ((mix, 1), (mix + .1, 1), (mix - .1, 1)):
                m = float(np.clip(m, 0, 1)); x, _ = k.create(part, voice=(k.get_voice_style(v1) * (1 - m) + k.get_voice_style(v2) * m).astype(np.float32), speed=speed * sp * s, lang="en-gb" if v1[0] == "b" else "en-us")
                x = trim(x); takes.append((melody(x), x))
            takes.sort(key=lambda t: t[0], reverse=who != "fake"); want = words(part); scored = []
            for me, x in takes:
                e = wer(want, words(hear(np.pad(x, 6000)))); scored.append((e, me, x))
                if e == 0: break
            e, me, x = min(scored, key=lambda t: t[0]); f = np.minimum(1, np.minimum(np.arange(len(x)), np.arange(len(x))[::-1]) / 200); out.append(x * f)
            if n < len(parts) - 1: out.append(np.zeros(int(24000 * gap * pa * (.7 if len(want) < 3 else 1)), np.float32))
        x = np.concatenate(out).astype(np.float32)
        if semi: x = librosa.effects.pitch_shift(x, sr=24000, n_steps=semi)
        y = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "-", "-af", FX[who], "-ar", "24000", "-f", "f32le", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout, np.float32)
        y = y * 10 ** ((LUFS[who] - pyloudnorm.Meter(24000).integrated_loudness(np.pad(y, (0, max(0, 12000 - len(y)))))) / 20)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "-", "-af", "alimiter=limit=0.85:level=0", "-b:a", "48k", "-map_metadata", "-1", str(OUT / f"{i}.mp3")], input=y.astype(np.float32).tobytes(), check=True)
        z, _ = librosa.load(OUT / f"{i}.mp3", sr=24000); heard = hear(z); e = wer(words(en), words(heard)); m = melody(z); log[i] = dict(who=who, wer=round(e, 2), melody=round(m, 2), sec=round(len(z) / 24000, 2), heard=heard)
        print(f"{i:5}{who:6} wer {e:.2f}  melody {m:4.1f}  {len(z)/24000:5.2f}s  {heard}", flush=True)
        old = json.loads(logf.read_text()) if logf.exists() else {}; old[i] = log[i]; logf.write_text(json.dumps(old, indent=1))

if __name__ == "__main__": main()
