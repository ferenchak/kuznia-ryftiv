"""The air of a place: python3 beds.py <folder of takes> <public/audio/sfx>. Each take is a 16 s loop as it was made; the file
gets the loop and its first second again (air.ts loops from .5 to 16.5 s, away from what mp3 adds at a file's ends)."""
import subprocess, sys
import numpy as np
SR = 44100; BEDS = {'town': 'ambtown_eCl9Qb', 'forge': 'ambforge_08fdoL', 'temple': 'ambtemple_1v3ZOD', 'cave': 'ambhall_UFmbTk'}
src, out = sys.argv[1:]
for name, take in BEDS.items():
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{src}/{take}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[:16 * SR]
    step = abs(x[0] - x[-1]) / (np.abs(np.diff(x)).max() + 1e-9); y = np.concatenate([x] * 3)  # filters settle on the pass before
    r = subprocess.run(['ffmpeg', '-v', 'info', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'highpass=f=90,ebur128', '-f', 'null', '-'], input=y.tobytes(), capture_output=True).stderr.decode(); lufs = float(r.rsplit('I:', 1)[1].split()[0])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'highpass=f=90,volume={-24 - lufs:.1f}dB,alimiter=limit=0.7:level=0,atrim=16:33,asetpts=PTS-STARTPTS', '-b:a', '64k', f'{out}/air-{name}.mp3'], input=y.tobytes(), check=True)
    print(name, 'was %.1f LUFS' % lufs, 'join %.2f' % step)
