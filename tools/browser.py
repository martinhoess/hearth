"""Prüfungen und Fotos in unsichtbarem Chrome. Aufruf:
  python3 tools/browser.py                       alle Prüfungen: Zeilen „ok …“ oder „FEHLT …“ (dann Exit 1)
  python3 tools/browser.py home living fan …     Fotos der Testseite nach test/out/<name>.png (500 × 852, doppelt aufgelöst)
  python3 tools/browser.py demo                  die Bilder der README nach docs/, aus dem erfundenen Haus in demo/
  python3 tools/browser.py page                  baut nur test/out/demo.html, zum Ausprobieren im eigenen Browser
Chrome läuft hier (HEARTH_CHROME oder im Suchpfad) oder mit HEARTH_MAC=<Name> auf einem anderen Rechner über das Werkzeug „tunnel“."""
import base64, io, json, os, pathlib, re, shlex, shutil, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "test/out"; OUT.mkdir(exist_ok=True); WORK = "/tmp/hearth-test"
MAC = os.environ.get("HEARTH_MAC"); APP = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
CHROME = APP if MAC else os.environ.get("HEARTH_CHROME") or next((c for n in ("google-chrome", "chromium", "chromium-browser", APP) if (c := shutil.which(n))), None)
DOCS = {"hero": "room,home,energy", **{n: n for n in ("camera", "fan", "week", "more", "shop", "talk", "batteries", "alarm", "system")}}

def run(cmd, seconds=100):
    if not MAC: return subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=seconds).stdout
    r = subprocess.run(["tunnel", "exec", "--timeout", str(seconds), MAC, cmd], capture_output=True, text=True)
    try: j = json.loads(r.stdout); return j.get("stdout", "") + j.get("stderr", "")
    except ValueError: return r.stdout + r.stderr
def put(name, text):
    if not MAC: pathlib.Path(WORK, name).write_text(text); return
    part, data = 100_000, base64.b64encode(text.encode()).decode()
    for i in range(0, len(data), part):
        subprocess.run(["tunnel", "call", MAC + "__fs__create", json.dumps({"path": f"{WORK}/part{i // part:03}", "file_text": data[i:i + part]})], capture_output=True)
    run(f"cat {WORK}/part* | base64 -D > {WORK}/{name}; rm {WORK}/part*")
def get(name): return base64.b64decode(run(f'base64 -i {WORK}/{name} | tr -d "\\n"')) if MAC else pathlib.Path(WORK, name).read_bytes()

def build(entry, name):
    """Seite in einer Datei: Karte, erfundenes Haus, Schrift und die benutzten Symbole. Mit allen Symbolen wären es 3 MB."""
    words = {w for f in [*ROOT.glob("src/**/*.ts"), *ROOT.glob("test/*.ts"), *ROOT.glob("demo/*.ts")] for w in re.findall(r'"(?:mdi:)?([a-z0-9]+(?:-[a-z0-9]+)*)"', f.read_text())}
    mdi = dict(re.findall(r'export (?:const|var) (mdi\w+) ?= ?"([^"]+)"', (ROOT / "node_modules/@mdi/js/mdi.js").read_text()))
    (OUT / "icons.json").write_text(json.dumps({w: mdi[k] for w in words if (k := "mdi" + "".join(x[:1].upper() + x[1:] for x in w.split("-"))) in mdi}))
    subprocess.run(["node_modules/.bin/esbuild", entry, "--bundle", "--format=esm", "--target=safari17", "--minify", "--define:__VERSION__=\"test\"", f"--outfile={OUT}/{name}.js", "--log-level=error"], cwd=ROOT, check=True)
    js = (OUT / f"{name}.js").read_text().replace("</script", "<\\/script"); font = base64.b64encode((ROOT / "dist/rubik.woff2").read_bytes()).decode()
    page = f'<!doctype html><meta charset="utf-8"><title>hearth</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>@font-face{{font-family:Rubik;font-weight:300 900;src:url(data:font/woff2;base64,{font})}}body{{margin:0;background:#191714}}</style><body><script type="module">{js}</script>'
    (OUT / f"{name}.html").write_text(page); return page  # test.html dient auch dem Simulator

names = sys.argv[1:]
if names == ["page"]: build("demo/demo.ts", "demo"); print(OUT / "demo.html"); sys.exit()
if not CHROME: sys.exit("Kein Chrome gefunden: HEARTH_CHROME oder HEARTH_MAC setzen, siehe oben")
demo = names[:1] == ["demo"]; shots = (ROOT / "test/browser.ts").read_text().split("const shots", 1)[1]
if unknown := [n for n in names[1:] if n not in DOCS] if demo else [n for n in names if not re.search(rf"\b{n}(\(\)|:)", shots)]: sys.exit(f"Ansicht unbekannt: {unknown}")
page = build("demo/demo.ts", "demo") if demo else build("test/browser.ts", "test"); run(f"mkdir -p {WORK}")
chrome = f"{shlex.quote(CHROME)} --headless=new --user-data-dir={WORK}/prof --hide-scrollbars --allow-file-access-from-files "; bad = False
if demo:  # die Karte liest die Ränder des Telefons aus denselben Variablen, die auch die App von Home Assistant setzt
    from PIL import Image
    put("t.html", page.replace("body{margin:0", ":root{--safe-area-inset-top:58px;--safe-area-inset-bottom:34px}hearth-page{--h-move:0s;--h-quick:0s}body{margin:0")); put("frame.html", (ROOT / "demo/frame.html").read_text()); (ROOT / "docs").mkdir(exist_ok=True)
    for n in names[1:] or DOCS:
        count = DOCS[n].count(",") + 1; run(f'{chrome} --window-size={max(500, 52 + count * 415 + (count - 1) * 44)},930 --default-background-color=00000000 --force-device-scale-factor=2 --virtual-time-budget=9000 --screenshot={WORK}/{n}.png "file://{WORK}/frame.html?{DOCS[n]}" >/dev/null 2>&1')
        image = Image.open(io.BytesIO(get(f"{n}.png"))); image.crop(image.getbbox()).save(ROOT / f"docs/{n}.webp", quality=88, method=6)
else:
    put("t.html", page); put("cam.svg", (ROOT / "test/cam.svg").read_text())
    for n in names:
        run(f'{chrome} --window-size=500,852 --force-device-scale-factor=2 --virtual-time-budget=6000 --screenshot={WORK}/{n}.png "file://{WORK}/t.html?do={n}" >/dev/null 2>&1'); (OUT / f"{n}.png").write_bytes(get(f"{n}.png"))
    if not names:
        out = run(f'{chrome} --window-size=500,852 --virtual-time-budget=240000 --dump-dom "file://{WORK}/t.html" 2>/dev/null | grep -o \'<pre id="res">[^<]*\'')
        print("\n".join(out.replace('<pre id="res">', "").strip().split("|"))); bad = "FEHLT" in out or not out.strip().startswith("<pre")
run(f"rm -rf {WORK}"); sys.exit(bad)
