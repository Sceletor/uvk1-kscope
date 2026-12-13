#!/usr/bin/env python3
"""Every relative link and picture in the repository's markdown files points at a file that is there, and every #anchor at a heading.

    python3 tools/dev/links.py          (the repository; or a folder as the first argument)
"""
import os, re, sys
root = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); bad = []; n = 0
def anchors(path):
    out = set()
    for line in open(path, encoding='utf-8'):
        m = re.match(r'#{1,6}\s+(.*)', line)
        if m:
            t = re.sub(r'[`*_]', '', m.group(1).strip()).lower()
            t = re.sub(r'[^\w\- ]', '', t, flags=re.U).replace(' ', '-')
            out.add(t)
    return out
for d, _, files in os.walk(root):
    if 'node_modules' in d or '/.git' in d: continue
    for f in files:
        if not f.endswith('.md'): continue
        p = os.path.join(d, f); text = open(p, encoding='utf-8').read()
        text = re.sub(r'```.*?```', '', text, flags=re.S)
        for m in re.finditer(r'!?\[[^\]]*\]\(([^)\s]+)\)', text):
            url = m.group(1)
            if url.startswith(('http://', 'https://', 'mailto:')): continue
            n += 1
            target, _, frag = url.partition('#')
            t = os.path.normpath(os.path.join(d, target)) if target else p
            if not os.path.exists(t): bad.append((os.path.relpath(p, root), url, 'no such file')); continue
            if frag and t.endswith('.md') and frag not in anchors(t): bad.append((os.path.relpath(p, root), url, 'no such heading'))
print(n, 'relative links and pictures checked;', len(bad), 'bad')
for b in bad: print('  ', b)
sys.exit(1 if bad else 0)
