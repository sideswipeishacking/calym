"""Calym research pipeline (local analysis only; nothing here is published).

reels  Download each Instagram video listed in research/sources/ig_gravitydefiancex.json,
       transcribe it on the GPU (faster-whisper), OCR the on-screen text (RapidOCR),
       build a 12-frame contact sheet, save research/raw/ig/<code>.json, then delete the video.
yt     For YouTube videos with missing or music-only captions: download 480p with yt-dlp, then the same
       Whisper + OCR + contact sheet treatment, saved to research/raw/yt_av/<id>.json.
vtt    Turn YouTube .vtt subtitle files in a folder into clean "[mm:ss] text" .txt files.

Run with the scratchpad venv's python, e.g.
  python research/tools/pipeline.py reels
  python research/tools/pipeline.py vtt research/raw/yt_yellowdude
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RESEARCH = ROOT / "research"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0 Safari/537.36"


def add_cuda_dlls():
    import site
    for sp in site.getsitepackages():
        for sub in ("nvidia/cublas/bin", "nvidia/cudnn/bin", "nvidia/cuda_runtime/bin"):
            p = Path(sp) / sub
            if p.is_dir():
                os.add_dll_directory(str(p))
                os.environ["PATH"] = str(p) + os.pathsep + os.environ.get("PATH", "")


def mmss(t):
    t = int(t)
    return f"{t // 60:02d}:{t % 60:02d}"


def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


# ---------------------------------------------------------------- reels
def download(url, dest):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": "https://www.instagram.com/"})
    with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
        shutil.copyfileobj(r, f)
    return dest.stat().st_size


def extract_frames(video, outdir, fps=1.0):
    outdir.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-i", str(video), "-vf", f"fps={fps},scale=540:-2", str(outdir / "%04d.jpg")],
        check=True,
    )
    return sorted(outdir.glob("*.jpg"))


def ocr_frames(ocr, frames, fps=1.0):
    out, last = [], ""
    for i, fp in enumerate(frames):
        res, _ = ocr(str(fp))
        if not res:
            continue
        lines = sorted((r for r in res if float(r[2]) >= 0.6), key=lambda r: (r[0][0][1], r[0][0][0]))
        text = " ".join(r[1] for r in lines).strip()
        if text and norm(text) != norm(last):
            out.append({"t": round(i / fps, 1), "text": text})
            last = text
    return out


def contact_sheet(frames, dest, n=12, cols=4, tile_h=320, fps=1.0):
    from PIL import Image, ImageDraw
    if not frames:
        return None
    idx = sorted({round(i * (len(frames) - 1) / max(n - 1, 1)) for i in range(n)})
    imgs = [(i, Image.open(frames[i]).convert("RGB")) for i in idx]
    w = int(imgs[0][1].width * tile_h / imgs[0][1].height)
    rows = (len(imgs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w, rows * tile_h), (10, 10, 14))
    d = ImageDraw.Draw(sheet)
    for k, (i, im) in enumerate(imgs):
        x, y = (k % cols) * w, (k // cols) * tile_h
        sheet.paste(im.resize((w, tile_h)), (x, y))
        d.rectangle([x, y, x + 46, y + 18], fill=(0, 0, 0))
        d.text((x + 4, y + 3), mmss(i / fps), fill=(0, 255, 230))
    dest.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(dest, quality=80)
    return dest


def load_audio(video):
    """16 kHz mono float32 via ffmpeg (avoids PyAV, whose newer releases break faster-whisper)."""
    import numpy as np
    pcm = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", str(video), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(pcm, np.int16).astype(np.float32) / 32768.0


def transcribe(model, video):
    audio = load_audio(video)
    if audio.size == 0:  # silent / no audio track
        return [], 0.0
    segs, info = model.transcribe(audio, language="en", vad_filter=True, condition_on_previous_text=False, beam_size=5)
    out = [{"t": round(s.start, 1), "text": s.text.strip()} for s in segs if s.text.strip()]
    return out, round(info.duration, 1)


def cmd_reels(args):
    add_cuda_dlls()
    from faster_whisper import WhisperModel
    from rapidocr_onnxruntime import RapidOCR

    src = json.loads((RESEARCH / "sources" / "ig_gravitydefiancex.json").read_text(encoding="utf-8"))
    outdir = RESEARCH / "raw" / "ig"
    sheets = RESEARCH / "raw" / "ig_sheets"
    outdir.mkdir(parents=True, exist_ok=True)

    jobs = []
    for it in src["items"]:
        vids = [it["video_url"]] if it.get("video_url") else []
        vids += [c["video_url"] for c in it.get("children", []) if c.get("video_url")]
        for part, url in enumerate(vids):
            key = it["code"] if len(vids) == 1 else f"{it['code']}_{part + 1}"
            jobs.append((key, it, url))
    if args.limit:
        jobs = jobs[: args.limit]

    model = WhisperModel(args.model, device="cuda", compute_type="float16")
    ocr = RapidOCR()
    work = Path(tempfile.mkdtemp(prefix="calym_"))
    done = skipped = failed = 0
    t0 = time.time()
    for n, (key, it, url) in enumerate(jobs, 1):
        dest = outdir / f"{key}.json"
        if dest.exists():
            skipped += 1
            continue
        video = work / f"{key}.mp4"
        frames_dir = work / key
        try:
            size = download(url, video)
            transcript, duration = transcribe(model, video)
            frames = extract_frames(video, frames_dir)
            ocr_text = ocr_frames(ocr, frames)
            sheet = contact_sheet(frames, sheets / f"{key}.jpg")
            dest.write_text(json.dumps({
                "code": it["code"], "key": key,
                "url": f"https://www.instagram.com/p/{it['code']}/",
                "taken_at": it.get("taken_at"), "caption": it.get("caption", ""),
                "duration_s": duration, "bytes": size,
                "transcript": transcript, "ocr": ocr_text,
                "sheet": f"ig_sheets/{key}.jpg" if sheet else None,
            }, ensure_ascii=False, indent=1), encoding="utf-8")
            done += 1
            print(f"[{n}/{len(jobs)}] {key} {duration}s speech={len(transcript)} ocr={len(ocr_text)}", flush=True)
        except Exception as e:  # keep going; report at the end
            failed += 1
            print(f"[{n}/{len(jobs)}] {key} FAILED: {e}", flush=True)
        finally:
            video.unlink(missing_ok=True)
            shutil.rmtree(frames_dir, ignore_errors=True)
    shutil.rmtree(work, ignore_errors=True)
    print(f"done={done} skipped={skipped} failed={failed} in {round(time.time() - t0)}s", flush=True)


# ---------------------------------------------------------------- yt (videos without usable subtitles)
def cmd_yt(args):
    """Videos whose captions are missing or music-only: download 480p, Whisper + OCR + 16-frame sheet."""
    add_cuda_dlls()
    from faster_whisper import WhisperModel
    from rapidocr_onnxruntime import RapidOCR

    jobs = []
    for line in Path(args.list).read_text(encoding="utf-8").splitlines():
        parts = [p.strip() for p in line.split("|")]
        if len(parts) >= 3 and parts[0] and not parts[0].startswith("#"):
            jobs.append(parts[:3])  # id | title | source
    outdir = RESEARCH / "raw" / "yt_av"
    sheets = RESEARCH / "raw" / "yt_av_sheets"
    outdir.mkdir(parents=True, exist_ok=True)
    model = WhisperModel(args.model, device="cuda", compute_type="float16")
    ocr = RapidOCR()
    work = Path(tempfile.mkdtemp(prefix="calym_yt_"))
    fps = 0.5
    done = skipped = failed = 0
    t0 = time.time()
    for n, (vid, title, source) in enumerate(jobs, 1):
        dest = outdir / f"{vid}.json"
        if dest.exists():
            skipped += 1
            continue
        frames_dir = work / vid
        try:
            # a fresh request often lands on a CDN node that resolves, so try the download up to 3 times
            for attempt in range(3):
                dl = subprocess.run(
                    ["yt-dlp", "-q", "--no-warnings", "--no-playlist", "--sleep-requests", "1",
                     "--retries", "3", "--fragment-retries", "3", "--socket-timeout", "30",
                     "-f", "bv*[height<=480][ext=mp4]+ba[ext=m4a]/b[height<=480]/b",
                     "--merge-output-format", "mp4", "-o", str(work / f"{vid}.%(ext)s"),
                     f"https://www.youtube.com/watch?v={vid}"],
                    capture_output=True, text=True, encoding="utf-8", errors="replace",
                )
                if dl.returncode == 0:
                    break
                for part in work.glob(f"{vid}.*"):
                    part.unlink(missing_ok=True)
                time.sleep(5)
            else:
                err = [l for l in dl.stderr.splitlines() if "ERROR" in l]
                raise RuntimeError("download failed: " + (err[-1][:200] if err else dl.stderr[-200:]))
            video = next(p for p in work.glob(f"{vid}.*") if p.is_file())
            transcript, duration = transcribe(model, video)
            frames = extract_frames(video, frames_dir, fps=fps)
            ocr_text = ocr_frames(ocr, frames, fps=fps)
            sheet = contact_sheet(frames, sheets / f"{vid}.jpg", n=16, cols=4, tile_h=270, fps=fps)
            dest.write_text(json.dumps({
                "id": vid, "source": source, "title": title,
                "url": f"https://www.youtube.com/watch?v={vid}",
                "duration_s": duration,
                "transcript": transcript, "ocr": ocr_text,
                "sheet": f"yt_av_sheets/{vid}.jpg" if sheet else None,
            }, ensure_ascii=False, indent=1), encoding="utf-8")
            done += 1
            print(f"[{n}/{len(jobs)}] {vid} {duration}s speech={len(transcript)} ocr={len(ocr_text)}", flush=True)
        except Exception as e:
            failed += 1
            print(f"[{n}/{len(jobs)}] {vid} FAILED: {e}", flush=True)
        finally:
            for p in work.glob(f"{vid}.*"):
                p.unlink(missing_ok=True)
            shutil.rmtree(frames_dir, ignore_errors=True)
    shutil.rmtree(work, ignore_errors=True)
    print(f"done={done} skipped={skipped} failed={failed} in {round(time.time() - t0)}s", flush=True)


# ---------------------------------------------------------------- vtt
TS = re.compile(r"(\d+):(\d\d):(\d\d)\.\d+ -->")


def vtt_to_lines(text):
    lines, last, cur_t = [], "", 0
    for raw in text.splitlines():
        m = TS.match(raw)
        if m:
            h, mi, s = map(int, m.groups())
            cur_t = h * 3600 + mi * 60 + s
            continue
        if not raw.strip() or raw.startswith(("WEBVTT", "Kind:", "Language:", "NOTE")):
            continue
        clean = re.sub(r"<[^>]+>", "", raw).strip()
        if clean and clean != last:
            lines.append((cur_t, clean))
            last = clean
    # merge into ~20 s paragraphs, dropping the rolling duplicates auto-captions create
    out, buf, start, seen = [], [], None, set()
    for t, s in lines:
        if s in seen:
            continue
        seen.add(s)
        if start is None:
            start = t
        buf.append(s)
        if t - start >= 20:
            out.append(f"[{mmss(start)}] " + " ".join(buf))
            buf, start = [], None
    if buf:
        out.append(f"[{mmss(start or 0)}] " + " ".join(buf))
    return out


def cmd_vtt(args):
    folder = Path(args.folder)
    files = sorted(folder.glob("*.vtt"))
    by_id = {}
    for f in files:  # prefer manual "en" over auto "en-orig" etc.
        vid = f.name.split(".")[0]
        by_id.setdefault(vid, []).append(f)
    for vid, fs in by_id.items():
        fs.sort(key=lambda p: (0 if p.name.endswith(".en.vtt") else 1, p.name))
        lines = vtt_to_lines(fs[0].read_text(encoding="utf-8", errors="replace"))
        (folder / f"{vid}.txt").write_text("\n".join(lines), encoding="utf-8")
    print(f"converted {len(by_id)} videos from {len(files)} vtt files")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("reels")
    r.add_argument("--model", default="large-v3-turbo")
    r.add_argument("--limit", type=int, default=0)
    y = sub.add_parser("yt")
    y.add_argument("list", help="text file with lines 'id | title | source'")
    y.add_argument("--model", default="large-v3-turbo")
    v = sub.add_parser("vtt")
    v.add_argument("folder")
    args = ap.parse_args()
    {"reels": cmd_reels, "yt": cmd_yt, "vtt": cmd_vtt}[args.cmd](args)


if __name__ == "__main__":
    sys.exit(main())
