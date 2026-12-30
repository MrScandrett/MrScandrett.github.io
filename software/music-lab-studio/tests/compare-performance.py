"""Usage: python3 tests/compare-performance.py /path/to/before /path/to/after > results.csv"""
import csv
import statistics
import subprocess
import sys

def run(binary):
    return list(csv.DictReader(subprocess.check_output([binary], text=True).splitlines()))

before, after = [], []
for i in range(3):
    order = [1, 2] if i != 1 else [2, 1]
    for which in order:
        (before if which == 1 else after).append(run(sys.argv[which]))

out = csv.writer(sys.stdout)
keys = ['Frames', 'Inserts', 'RateHz', 'Factor']
out.writerow(keys + ['Before median mean ms', 'After median mean ms', 'Reduction percent',
                     'After worst block ms', 'After mean budget percent', 'After peak budget percent', 'Insert latency frames'])
ratios = []
for j, row in enumerate(after[0]):
    for table in before+after:
        assert all(row[k] == table[j][k] for k in keys)
    m, n = [statistics.median(float(run[j]['MeanMs']) for run in t) for t in (before, after)]
    peak = max(float(run[j]['PeakMs']) for run in after)
    budget = 1000*float(row['Frames'])/float(row['RateHz'])
    ratios.append(100*(1-n/m))
    out.writerow([row[k] for k in keys] + [m,n,round(ratios[-1],1),peak,round(100*n/budget,1),
                                         round(100*peak/budget,1),row['InsertLatencyFrames']])
print('Median reduction', statistics.median(ratios), file=sys.stderr)
