#!/usr/bin/env python3
"""Fails if a Markdown or HTML file in this repo links to a local file that
does not exist. External links are not checked (they change too often to
gate CI on). Submodule folders are skipped."""
import pathlib, re, sys
from urllib.parse import unquote

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIP = ('Multi-Store-', 'node_modules', '.git/')
LINK = re.compile(r'\]\(([^)\s]+)(?:\s+"[^"]*")?\)|(?:href|src)="([^"]+)"')

bad = []
for f in sorted(list(ROOT.rglob('*.md')) + list(ROOT.rglob('*.html'))):
    rel = f.relative_to(ROOT).as_posix()
    if any(s in rel for s in SKIP):
        continue
    text = re.sub(r'```.*?```', '', f.read_text(encoding='utf-8'), flags=re.S)
    for m in LINK.finditer(text):
        target = m.group(1) or m.group(2)
        if re.match(r'^(https?:|mailto:|#|data:|tel:|/|\{)', target):
            continue
        path = unquote(target.split('#')[0].split('?')[0])
        if not path:
            continue
        dest = (f.parent / path)
        if path.startswith(SKIP[0]) or any(p.name.startswith('Multi-Store-') for p in dest.resolve().parents):
            continue
        if not dest.exists():
            bad.append(f'{rel}: {target}')

if bad:
    print('Broken local links:')
    print('\n'.join(f'  {b}' for b in bad))
    sys.exit(1)
print('All local links resolve.')
