"""
Set motion ids ("pose" fields) in a skill content file without reformatting it.

  python research/tools/set-poses.py src/data/content/cali-push.json --list
      every step and drill with its current motion
  python research/tools/set-poses.py src/data/content/cali-push.json map.json
      apply a mapping:
      {
        "steps":  { "pushup/1": "knee-pushup" },                 # step id -> motion
        "drills": { "pushup": { "0": "plank", "Scapula push-up": "scapula-pushup" } },   # skill -> drill index or name -> motion
        "skills": { "pushup": "pushup" }                         # full-skill motion
      }

Only "pose" fields change; the script checks that the rest of the file still parses to the same data.
"""
import json
import re
import sys


def list_file(path):
    data = json.load(open(path, encoding='utf-8'))
    for sid, c in data.items():
        print(f'skill {sid:28} full-skill motion: {c.get("pose", "-")}')
        for st in c.get('steps', []):
            print(f'  step  {st["id"]:30} {st["name"][:48]:48} [{st.get("pose", "-")}]')
        for i, d in enumerate(c.get('conditioning', [])):
            print(f'  drill {sid}#{i:<26} {d["name"][:48]:48} [{d.get("pose", "-")}]')


def strip(data):
    for c in data.values():
        c.pop('pose', None)
        for st in c.get('steps', []):
            st.pop('pose', None)
        for d in c.get('conditioning', []):
            d.pop('pose', None)
    return data


def skill_span(text, sid):
    """start/end offsets of the skill's top-level object"""
    m = re.search(r'^  ' + re.escape(json.dumps(sid)) + r': \{$', text, re.M)
    if not m:
        raise SystemExit(f'skill {sid} not found')
    end = text.index('\n  }', m.end())
    return m.start(), end


def set_step_line(text, step_id, motion):
    """a step written on one line: { "id": "...", ..., "pose": "..." }"""
    m = re.search(r'^[ \t]*\{ ?"id": ' + re.escape(json.dumps(step_id)) + r',[^\r\n]*', text, re.M)
    if not m:
        raise SystemExit(f'step {step_id} not found')
    line = m.group(0)
    if '"pose": ' in line:
        line = re.sub(r'"pose": "[^"]*"', lambda x: '"pose": ' + json.dumps(motion), line, count=1)
    else:
        line, k = re.subn(r' ?\}(,?)$', lambda x: ', "pose": ' + json.dumps(motion) + ' }' + x.group(1), line)
        if not k:
            raise SystemExit(f'step {step_id}: one-line step does not end in }}; edit by hand')
    return text[:m.start()] + line + text[m.end():]


def set_step(text, step_id, motion):
    m = re.search(r'^(\s*)"id": ' + re.escape(json.dumps(step_id)) + r',\r?\n', text, re.M)
    if not m:
        return set_step_line(text, step_id, motion)
    indent = m.group(1)
    close = re.compile(r'^' + indent[:-2] + r'\}', re.M).search(text, m.end())
    body = text[m.end():close.start()]
    if re.search(r'^' + indent + r'"pose": ', body, re.M):
        body = re.sub(r'^(' + indent + r'"pose": )"[^"]*"', lambda x: x.group(1) + json.dumps(motion), body, count=1, flags=re.M)
    else:
        body = body.rstrip('\n') + ',\n' + indent + '"pose": ' + json.dumps(motion) + '\n'
    return text[:m.end()] + body + text[close.start():]


def set_drill(text, sid, which, motion, data):
    drills = data[sid].get('conditioning', [])
    if which.isdigit():
        idx = int(which)
    else:
        names = [d['name'] for d in drills]
        if which not in names:
            raise SystemExit(f'{sid}: no drill named {which!r}')
        idx = names.index(which)
    s, e = skill_span(text, sid)
    block = text[s:e]
    cm = re.search(r'"conditioning": \[\n', block)
    if not cm:
        raise SystemExit(f'{sid}: no conditioning list')
    lines_start = cm.end()
    lines_end = block.index('\n    ]', lines_start)
    lines = block[lines_start:lines_end].split('\n')
    if len(lines) != len(drills):
        raise SystemExit(f'{sid}: drills are not one per line; edit by hand')
    line = lines[idx]
    if '"pose": ' in line:
        line = re.sub(r'"pose": "[^"]*"', '"pose": ' + json.dumps(motion), line)
    else:
        line = re.sub(r' \}(,?)$', lambda x: ', "pose": ' + json.dumps(motion) + ' }' + x.group(1), line)
    lines[idx] = line
    block = block[:lines_start] + '\n'.join(lines) + block[lines_end:]
    return text[:s] + block + text[e:]


def set_skill(text, sid, motion):
    s, e = skill_span(text, sid)
    block = text[s:e]
    if re.search(r'^    "pose": ', block, re.M):
        block = re.sub(r'^(    "pose": )"[^"]*"', lambda x: x.group(1) + json.dumps(motion), block, count=1, flags=re.M)
    else:
        head = block.index('\n') + 1
        block = block[:head] + '    "pose": ' + json.dumps(motion) + ',\n' + block[head:]
    return text[:s] + block + text[e:]


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    path = sys.argv[1]
    if sys.argv[2] == '--list':
        list_file(path)
        return
    mapping = json.load(open(sys.argv[2], encoding='utf-8'))
    text = open(path, encoding='utf-8', newline='').read()
    before = json.loads(text)
    n = 0
    for step_id, motion in mapping.get('steps', {}).items():
        text = set_step(text, step_id, motion)
        n += 1
    for sid, drills in mapping.get('drills', {}).items():
        for which, motion in drills.items():
            text = set_drill(text, sid, which, motion, before)
            n += 1
    for sid, motion in mapping.get('skills', {}).items():
        text = set_skill(text, sid, motion)
        n += 1
    after = json.loads(text)
    if strip(json.loads(json.dumps(after))) != strip(json.loads(json.dumps(before))):
        raise SystemExit('refusing to write: something other than "pose" fields would change')
    open(path, 'w', encoding='utf-8', newline='').write(text)
    print(f'{path}: {n} motion fields set')


main()
