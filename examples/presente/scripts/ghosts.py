"""The dead answering the roll: 'Presente' in several voices, for the mix to layer."""
import soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro("/home/user/lemo-opuscar/core/tts/kokoro-v1.0.onnx", "/home/user/lemo-opuscar/core/tts/voices-v1.0.bin")
vs = k.get_voices(); print([v for v in vs if v[:2] in ("im", "if", "am", "bm")])
takes = [("im_nicola", "it", "Presente.", 0.85), ("im_nicola", "it", "Presente!", 0.7), ("am_onyx", "en-us", "Pray-zen-tay.", 0.8),
         ("bm_george", "en-gb", "Pray-zen-tay.", 0.75), ("am_michael", "en-us", "Pray-zen-tay.", 0.9), ("bm_fable", "en-gb", "Pray-zen-tay.", 0.8),
         ("bm_lewis", "en-gb", "Dah-wit.", 0.8), ("im_nicola", "it", "Presente.", 0.95)]
for n, (v, lang, t, sp) in enumerate(takes):
    if v not in vs: print("skip", v); continue
    a, sr = k.create(t, voice=v, speed=sp, lang=lang); sf.write(f"voices/g{n}.wav", a, sr); print(n, v, round(len(a) / sr, 2))
