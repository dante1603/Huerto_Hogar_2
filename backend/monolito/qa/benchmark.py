"""Medición reproducible de GET catálogo. Ejecutar por separado en ambos backends locales."""
import argparse
import concurrent.futures
import json
import os
from pathlib import Path
import statistics
import time
import urllib.request

p = argparse.ArgumentParser()
p.add_argument("--label", required=True, choices=["main","monolito"])
p.add_argument("--sha", required=True)
p.add_argument("--pid", type=int, nargs="+", required=True)
p.add_argument("--jar", type=Path, nargs="+", required=True)
p.add_argument("--requests", type=int, default=200)
p.add_argument("--workers", type=int, default=4)
a = p.parse_args()
assert len(set(a.pid)) == len(a.pid) == len(a.jar) == (5 if a.label == "main" else 1)
assert a.requests >= 20 and 1 <= a.workers <= 32
url = "http://127.0.0.1:8080/api/v1/productos"
def one(_):
    start = time.perf_counter()
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(url, timeout=20) as res:
        assert res.status == 200
        products = json.load(res)
        assert len(products) == 7, "Usar catálogo oficial limpio de siete productos en ambos cortes"
    return (time.perf_counter() - start)*1000
def proc(pid):
    status = Path(f"/proc/{pid}/status").read_text().splitlines()
    fields = {line.split(":")[0]: line.split(":")[1].strip() for line in status if ":" in line}
    stat = Path(f"/proc/{pid}/stat").read_text().rsplit(")",1)[1].split()
    assert fields["Name"].startswith("java"), (pid, fields["Name"])
    return {"pid":pid,"rss_kib":int(fields["VmRSS"].split()[0]),"hwm_kib":int(fields["VmHWM"].split()[0]),
            "threads":int(fields["Threads"]),"cpu_s":(int(stat[11])+int(stat[12]))/os.sysconf("SC_CLK_TCK")}
def snapshot():
    return [proc(pid) for pid in a.pid]
# Calentamiento idéntico y registro antes/después. No representa carga de checkout.
for i in range(20): one(i)
before = snapshot()
start = time.perf_counter()
with concurrent.futures.ThreadPoolExecutor(max_workers=a.workers) as pool:
    times = sorted(pool.map(one, range(a.requests)))
duration = time.perf_counter()-start
after = snapshot()
print(json.dumps({"label":a.label,"sha":a.sha,"requests":a.requests,"workers":a.workers,
    "jar_bytes":sum(j.stat().st_size for j in a.jar),"rss_before_kib":sum(x["rss_kib"] for x in before),
    "rss_after_kib":sum(x["rss_kib"] for x in after),"cpu_seconds_delta":sum(x["cpu_s"] for x in after)-sum(x["cpu_s"] for x in before),
    "p50_ms":statistics.median(times),"p95_ms":times[min(len(times)-1, __import__("math").ceil(.95*len(times))-1)],
    "requests_per_second":a.requests/duration,"processes_before":before,"processes_after":after},indent=2))
