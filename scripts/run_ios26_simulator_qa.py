import json
import os
import subprocess
import time
import urllib.parse

APP_PATH = "build/SimDerivedData/Build/Products/Debug-iphonesimulator/App.app"
BUNDLE_ID = "app.elmuslim"
OUT_ROOT = "qa-artifacts"
os.makedirs(OUT_ROOT, exist_ok=True)


def sh(cmd, check=True, timeout=120):
    print(">>", " ".join(cmd), flush=True)
    return subprocess.run(cmd, check=check, text=True, capture_output=True, timeout=timeout)


raw = sh(["xcrun", "simctl", "list", "devices", "available", "-j"]).stdout
data = json.loads(raw)

ios_runtimes = sorted(
    [k for k in data.get("devices", {}).keys() if "iOS" in k and data["devices"][k]],
    reverse=True,
)
if not ios_runtimes:
    raise RuntimeError("No available iOS simulator runtimes found!")
chosen_rt = ios_runtimes[0]
for rt in ios_runtimes:
    if "iOS-26" in rt:
        chosen_rt = rt
        break

devs = [d for d in data["devices"][chosen_rt] if d.get("isAvailable", True) and "iPhone" in d.get("name", "")]
print(f"Selected runtime: {chosen_rt} with {len(devs)} iPhones: {[d['name'] for d in devs]}", flush=True)


def pick_device(prefs, fallback_idx=0):
    for p in prefs:
        for d in devs:
            if d["name"].lower() == p.lower():
                return d
    for p in prefs:
        for d in devs:
            if p.lower() in d["name"].lower():
                return d
    return devs[min(fallback_idx, len(devs) - 1)]


compact = pick_device(["iPhone 16e", "iPhone SE (3rd generation)", "iPhone 17", "iPhone 16"], 0)
pro = pick_device(["iPhone 17 Pro", "iPhone 16 Pro"], min(1, len(devs) - 1))
promax = pick_device(["iPhone 17 Pro Max", "iPhone 16 Pro Max", "iPhone 17 Plus", "iPhone 16 Plus"], len(devs) - 1)

matrix = [
    ("Compact", compact),
    ("Pro", pro),
    ("ProMax", promax),
]

summary_report = {
    "runtime": chosen_rt,
    "devices": {},
}


def send_qa_cmd(data_dir, action, params="", wait_sec=14.0):
    tmp_dir = os.path.join(data_dir, "tmp")
    os.makedirs(tmp_dir, exist_ok=True)
    out_json = os.path.join(tmp_dir, f"elmuslim_qa_{action}.json")
    cmd_json = os.path.join(tmp_dir, "elmuslim_qa_cmd.json")
    if os.path.exists(out_json):
        os.remove(out_json)

    payload = {"action": action}
    if params:
        for k, v in urllib.parse.parse_qsl(params, keep_blank_values=True):
            payload[k] = v

    tmp_write = cmd_json + ".writing"
    with open(tmp_write, "w", encoding="utf-8") as f:
        json.dump(payload, f)
    os.replace(tmp_write, cmd_json)

    deadline = time.time() + wait_sec
    while time.time() < deadline:
        if os.path.exists(out_json) and os.path.getsize(out_json) > 2:
            time.sleep(0.12)
            with open(out_json, "r", encoding="utf-8") as f:
                return json.load(f)
        time.sleep(0.22)
    return {"ok": False, "error": f"Timeout waiting for {action}"}


def snap(udid, folder, filename):
    path = os.path.join(folder, filename)
    sh(["xcrun", "simctl", "io", udid, "screenshot", path])


for tier, dev in matrix:
    udid = dev["udid"]
    dname = dev["name"]
    folder = os.path.join(OUT_ROOT, tier)
    os.makedirs(folder, exist_ok=True)
    print(f"\n================ TESTING {tier}: {dname} ({udid}) ================", flush=True)

    sh(["xcrun", "simctl", "boot", udid], check=False)
    sh(["xcrun", "simctl", "bootstatus", udid, "-b"], timeout=180)
    sh(
        [
            "xcrun", "simctl", "status_bar", udid, "override",
            "--time", "9:41", "--dataNetwork", "wifi", "--wifiBars", "3",
            "--batteryState", "charged", "--batteryLevel", "100",
        ],
        check=False,
    )

    sh(["xcrun", "simctl", "install", udid, APP_PATH])
    sh(["xcrun", "simctl", "launch", udid, BUNDLE_ID])
    time.sleep(4.5)

    data_dir = sh(["xcrun", "simctl", "get_app_container", udid, BUNDLE_ID, "data"]).stdout.strip()

    # 1. Cold launch Home (AR) + Safe Area / CoreText metrics
    snap(udid, folder, "01_home_ar.png")
    metrics = send_qa_cmd(data_dir, "metrics")
    print(f"[{tier}] METRICS:", json.dumps(metrics, ensure_ascii=False), flush=True)

    # 2. Quran Mushaf (AR)
    send_qa_cmd(data_dir, "nav", "view=quran&theme=sanctuary&lang=ar")
    time.sleep(1.8)
    snap(udid, folder, "02_quran_mushaf_ar.png")

    # 3. Adhkar / Hisn Al-Muslim
    send_qa_cmd(data_dir, "nav", "view=adhkar")
    time.sleep(1.5)
    snap(udid, folder, "03_adhkar_hisn_ar.png")

    # 4. Prayer Times & Qibla
    send_qa_cmd(data_dir, "nav", "view=qibla")
    time.sleep(1.5)
    snap(udid, folder, "04_prayer_qibla_ar.png")

    # 5. Hadith & Islamic Library
    send_qa_cmd(data_dir, "nav", "view=library")
    time.sleep(1.5)
    snap(udid, folder, "05_library_hadith_ar.png")

    # 6. Kids & Family Academy
    send_qa_cmd(data_dir, "nav", "view=kids")
    time.sleep(1.4)
    snap(udid, folder, "06_kids_academy_ar.png")

    # 7. Auth Modal (Light Sanctuary)
    auth_light = send_qa_cmd(data_dir, "modal", "target=auth&theme=sanctuary")
    time.sleep(1.0)
    snap(udid, folder, "07_auth_modal_light.png")

    # 8. Auth Modal (Dark Night Mode — verify pure white Apple Sign-In button data-preserve-light="true")
    auth_night = send_qa_cmd(data_dir, "modal", "target=auth&theme=night")
    time.sleep(1.0)
    snap(udid, folder, "08_auth_modal_night_apple_white.png")

    # 9. Settings & Account Deletion Entry (Guideline 5.1.1(v))
    send_qa_cmd(data_dir, "modal", "target=settings&theme=sanctuary")
    time.sleep(1.0)
    snap(udid, folder, "09_settings_account_ar.png")

    # 10. English LTR Mode (Home + Mushaf + Prayer/Qibla)
    send_qa_cmd(data_dir, "nav", "view=home&theme=sanctuary&lang=en")
    time.sleep(1.5)
    snap(udid, folder, "10_home_en_ltr.png")

    send_qa_cmd(data_dir, "nav", "view=quran&lang=en")
    time.sleep(1.5)
    snap(udid, folder, "11_quran_en_ltr.png")

    send_qa_cmd(data_dir, "nav", "view=qibla&lang=en")
    time.sleep(1.5)
    snap(udid, folder, "12_prayer_qibla_en_ltr.png")

    # Restore Arabic for GPS & Audio & Auth E2E tests
    send_qa_cmd(data_dir, "nav", "view=qibla&lang=ar")
    time.sleep(1.0)

    # 11. Location DENIED scenario (Guideline 5.1.1: must work via manual city without crashing)
    sh(["xcrun", "simctl", "privacy", udid, "revoke", "location", BUNDLE_ID], check=False)
    gps_denied = send_qa_cmd(data_dir, "gps")
    snap(udid, folder, "13_location_denied_fallback.png")

    # 12. Location GRANTED scenario (Makkah 21.4225, 39.8262)
    sh(["xcrun", "simctl", "privacy", udid, "grant", "location", BUNDLE_ID], check=False)
    sh(["xcrun", "simctl", "location", udid, "set", "21.4225,39.8262"], check=False)
    gps_granted = send_qa_cmd(data_dir, "gps")
    snap(udid, folder, "14_location_granted_makkah.png")

    # 13. Quran Audio Playback trigger
    audio_check = send_qa_cmd(data_dir, "audio")

    # 14. Full Real Firebase Auth + Firestore Sync + Account Deletion E2E on Pro
    auth_e2e = None
    if tier == "Pro":
        auth_e2e = send_qa_cmd(data_dir, "auth_e2e", wait_sec=18.0)
        print("PRO AUTH E2E RESULT:", json.dumps(auth_e2e, ensure_ascii=False), flush=True)

    summary_report["devices"][tier] = {
        "deviceName": dname,
        "udid": udid,
        "metrics": metrics,
        "authModalLight": auth_light,
        "authModalNight": auth_night,
        "locationDeniedTest": gps_denied,
        "locationGrantedTest": gps_granted,
        "audioTest": audio_check,
        "firebaseAuthE2E": auth_e2e,
    }

    sh(["xcrun", "simctl", "shutdown", udid], check=False)

with open(os.path.join(OUT_ROOT, "ios26_qa_report.json"), "w", encoding="utf-8") as rf:
    json.dump(summary_report, rf, ensure_ascii=False, indent=2)
print("\n=== FULL QA SUMMARY ===")
print(json.dumps(summary_report, ensure_ascii=False, indent=2), flush=True)

pro_e2e_raw = summary_report["devices"]["Pro"]["firebaseAuthE2E"].get("result", "{}")
pro_e2e = json.loads(pro_e2e_raw) if isinstance(pro_e2e_raw, str) and pro_e2e_raw.startswith("{") else {}
if not pro_e2e.get("ok"):
    raise RuntimeError(f"Firebase Auth E2E test failed on iOS 26 simulator: {pro_e2e}")
if pro_e2e.get("hasBlockedAuthIframe"):
    raise RuntimeError("Forbidden /__/auth/iframe detected in native Capacitor WKWebView!")
