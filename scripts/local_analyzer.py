import sys
import os
import json
import base64
import subprocess
import tempfile
import wave
import av
import cv2
import numpy as np
import imageio_ffmpeg


def analyze_video(video_path: str) -> dict:
    if not os.path.exists(video_path):
        raise FileNotFoundError(f"Video not found: {video_path}")

    file_size_mb = round(os.path.getsize(video_path) / (1024.0 * 1024.0), 2)
    container = av.open(video_path)
    vs = container.streams.video[0]
    has_audio = len(container.streams.audio) > 0

    width = int(vs.width)
    height = int(vs.height)
    fps = round(float(vs.average_rate), 2) if vs.average_rate else 30.0
    codec = str(vs.codec_context.name)
    if container.duration:
        duration = round(float(container.duration) / av.time_base, 2)
    elif vs.duration and vs.time_base:
        duration = round(float(vs.duration * vs.time_base), 2)
    else:
        duration = 0.0

    # Handle rotation metadata if any
    rot = 0
    if vs.metadata and "rotate" in vs.metadata:
        try:
            rot = int(vs.metadata["rotate"])
        except Exception:
            rot = 0
    if abs(rot) in (90, 270) and width > height:
        width, height = height, width

    ratio = width / max(1, height)
    if ratio < 0.72:
        aspect_ratio = "9:16"
    elif ratio > 1.45:
        aspect_ratio = "16:9"
    elif 0.85 <= ratio <= 1.15:
        aspect_ratio = "1:1"
    else:
        aspect_ratio = f"{width}:{height}"

    # Visual sampling (~4 samples/sec for fast scene-cut & brightness/sharpness inspection)
    sample_interval = 0.25
    next_sample_t = 0.0
    prev_hist = None
    cut_timestamps = []
    brightness_vals = []
    sharpness_vals = []
    bottom_edge_vals = []
    right_edge_vals = []

    keyframe_times = [round(duration * frac, 2) for frac in [0.05, 0.20, 0.40, 0.60, 0.80, 0.94]] if duration > 0.5 else [0.0]
    kf_idx = 0
    keyframes = []

    for frame in container.decode(video=0):
        t = float(frame.pts * frame.time_base) if frame.pts is not None else 0.0
        bgr = None

        if kf_idx < len(keyframe_times) and t >= keyframe_times[kf_idx]:
            bgr = frame.to_ndarray(format="bgr24")
            fh, fw = bgr.shape[:2]
            tw = 240
            th = max(1, int(round(fh * (tw / fw))))
            thumb = cv2.resize(bgr, (tw, th), interpolation=cv2.INTER_AREA)
            ok, buf = cv2.imencode(".jpg", thumb, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
            if ok:
                keyframes.append({
                    "timestamp": round(t, 2),
                    "dataUrl": "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode("ascii"),
                })
            kf_idx += 1

        if t >= next_sample_t:
            if bgr is None:
                bgr = frame.to_ndarray(format="bgr24")
            fh, fw = bgr.shape[:2]
            small = cv2.resize(bgr, (320, max(1, int(round(fh * (320.0 / fw))))), interpolation=cv2.INTER_AREA)
            hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
            hist = cv2.calcHist([hsv], [0, 1], None, [16, 16], [0, 180, 0, 256])
            cv2.normalize(hist, hist)
            if prev_hist is not None:
                corr = float(cv2.compareHist(prev_hist, hist, cv2.HISTCMP_CORREL))
                if corr < 0.72 and (not cut_timestamps or t - cut_timestamps[-1] >= 0.45):
                    cut_timestamps.append(round(t, 2))
            prev_hist = hist

            gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
            brightness_vals.append(float(np.mean(gray)))
            sharpness_vals.append(float(cv2.Laplacian(gray, cv2.CV_64F).var()))

            if aspect_ratio == "9:16":
                sh, sw = gray.shape
                edges = cv2.Canny(gray, 90, 180)
                bottom_roi = edges[int(sh * 0.78):int(sh * 0.96), int(sw * 0.06):int(sw * 0.85)]
                right_roi = edges[int(sh * 0.48):int(sh * 0.86), int(sw * 0.85):sw]
                bottom_edge_vals.append(float(np.mean(bottom_roi) / 255.0))
                right_edge_vals.append(float(np.mean(right_roi) / 255.0))

            next_sample_t = t + sample_interval

    container.close()

    # Calculate longest static stretch without any visual cut
    bounds = [0.0] + cut_timestamps + [duration]
    longest_stretch = {"start": 0.0, "end": 0.0, "duration": 0.0}
    for i in range(len(bounds) - 1):
        d = round(bounds[i + 1] - bounds[i], 2)
        if d > longest_stretch["duration"]:
            longest_stretch = {
                "start": round(bounds[i], 2),
                "end": round(bounds[i + 1], 2),
                "duration": d,
            }

    avg_cut_interval = round(duration / max(1, len(cut_timestamps) + 1), 2) if duration > 0 else 0.0
    mean_bright = float(np.mean(brightness_vals)) if brightness_vals else 115.0
    # Ideal mid-brightness around 105..155
    if 95 <= mean_bright <= 165:
        brightness_score = 90
    elif 70 <= mean_bright < 95 or 165 < mean_bright <= 195:
        brightness_score = 74
    else:
        brightness_score = 52

    mean_sharp = float(np.mean(sharpness_vals)) if sharpness_vals else 120.0
    sharpness_score = int(np.clip(round(45 + min(55, mean_sharp / 4.2)), 35, 98))

    safe_zone_warnings = []
    if bottom_edge_vals and float(np.mean(bottom_edge_vals)) > 0.085:
        safe_zone_warnings.append("bottom_caption_zone")
    if right_edge_vals and float(np.mean(right_edge_vals)) > 0.095:
        safe_zone_warnings.append("right_hud_zone")

    # Audio analysis via FFmpeg 16kHz mono WAV
    audio_stats = {
        "leadingSilenceSec": 0.0,
        "deadAirSegments": [],
        "totalDeadAirSec": 0.0,
        "avgEnergy": 0.0,
        "energyVariance": 0.0,
        "loudnessScore": 0,
    }

    if has_audio:
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
            tmp_wav = tf.name
        try:
            subprocess.run(
                [ff, "-y", "-i", video_path, "-vn", "-ac", "1", "-ar", "16000", tmp_wav],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            with wave.open(tmp_wav, "rb") as wf:
                sr = wf.getframerate()
                pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
            if len(pcm) > 0:
                win = int(sr * 0.05)
                rms = np.array([float(np.sqrt(np.mean(pcm[i:i + win] ** 2))) for i in range(0, len(pcm) - win + 1, win)])
                if len(rms) > 0:
                    thresh = max(0.012, float(np.percentile(rms, 85)) * 0.14)
                    # Leading silence
                    lead_idx = 0
                    while lead_idx < len(rms) and rms[lead_idx] < thresh:
                        lead_idx += 1
                    audio_stats["leadingSilenceSec"] = round(lead_idx * 0.05, 2)

                    # Dead air segments >= 0.75s
                    dead_segs = []
                    in_s = False
                    s_t = 0.0
                    for idx_r, val_r in enumerate(rms):
                        t_r = idx_r * 0.05
                        if val_r < thresh and not in_s:
                            in_s = True
                            s_t = t_r
                        elif val_r >= thresh and in_s:
                            in_s = False
                            dur_s = round(t_r - s_t, 2)
                            if dur_s >= 0.75:
                                dead_segs.append({"start": round(s_t, 2), "end": round(t_r, 2), "duration": dur_s})
                    if in_s:
                        end_t = len(rms) * 0.05
                        dur_s = round(end_t - s_t, 2)
                        if dur_s >= 0.75 and end_t < duration - 0.15:
                            dead_segs.append({"start": round(s_t, 2), "end": round(end_t, 2), "duration": dur_s})

                    audio_stats["deadAirSegments"] = dead_segs[:12]
                    audio_stats["totalDeadAirSec"] = round(sum(x["duration"] for x in dead_segs), 2)
                    avg_e = float(np.mean(rms))
                    var_e = float(np.std(rms))
                    audio_stats["avgEnergy"] = round(avg_e, 4)
                    audio_stats["energyVariance"] = round(var_e, 4)
                    loud_score = int(np.clip(round(50 + min(35, avg_e * 320) + min(15, var_e * 220) - min(25, audio_stats["totalDeadAirSec"] * 5)), 25, 98))
                    audio_stats["loudnessScore"] = loud_score
        finally:
            if os.path.exists(tmp_wav):
                try:
                    os.remove(tmp_wav)
                except Exception:
                    pass

    return {
        "specs": {
            "width": width,
            "height": height,
            "fps": fps,
            "duration": duration,
            "fileSizeMB": file_size_mb,
            "aspectRatio": aspect_ratio,
            "codec": codec,
            "hasAudio": has_audio,
        },
        "audio": audio_stats,
        "visual": {
            "cutTimestamps": cut_timestamps[:40],
            "totalCuts": len(cut_timestamps),
            "avgCutIntervalSec": avg_cut_interval,
            "longestStaticStretch": longest_stretch,
            "brightnessScore": brightness_score,
            "sharpnessScore": sharpness_score,
            "safeZoneWarnings": safe_zone_warnings,
        },
        "keyframes": keyframes,
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing video path argument"}))
        sys.exit(1)
    try:
        res = analyze_video(sys.argv[1])
        print(json.dumps(res, ensure_ascii=False))
    except Exception as exc:
        print(json.dumps({"error": str(exc)}), file=sys.stderr)
        sys.exit(1)
