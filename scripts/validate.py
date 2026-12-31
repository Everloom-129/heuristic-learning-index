#!/usr/bin/env python3
"""Check data/*.json before it is published. Standard library only."""
import datetime
import json
import pathlib
import re
import sys
from collections import Counter

DATA = pathlib.Path(__file__).resolve().parent.parent / 'data'
DOMAINS = {'vision', 'games', 'control', 'robotics', 'nlp', 'audio', 'science', 'forecasting', 'generation', 'tabular', 'reasoning'}
KINDS = {'neural', 'classical', 'engine', 'program', 'llm', 'human'}
REQUIRED = {'id': str, 'task': str, 'domain': str, 'metric': str, 'direction': str, 'score': (int, float),
            'by': str, 'origin': str, 'date': str, 'source': str, 'evidence': str}
OPTIONAL = {'track': str, 'time': str, 'hardware': bool, 'tie': str, 'suite': str, 'unit': str, 'baselines': list, 'model': str, 'language': str, 'input': str, 'trials': int,
            'bytes': int, 'lines': int, 'size': str, 'cost': str, 'post': str, 'code': str, 'recheck': dict,
            'note': str, 'caveat': str, 'aggregate': bool}
CHOICES = {'domain': DOMAINS, 'direction': {'higher', 'lower'}, 'origin': {'official', 'third-party'},
           'evidence': {'code', 'paper', 'post'}, 'track': {'hands', 'jepa', 'locomotion'}, 'tie': {'named', 'cited', 'endorsed'}}


def is_num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check(entry, suites):
    known = {**REQUIRED, **OPTIONAL}
    for key in REQUIRED.keys() - entry.keys():
        yield f'missing "{key}"'
    for key, value in entry.items():
        if key not in known:
            yield f'unknown field "{key}"'
        elif not isinstance(value, known[key]) or (isinstance(value, bool) and known[key] is not bool):
            yield f'"{key}" has the wrong type'
        elif value == '':
            yield f'"{key}" is empty. Remove it instead'
        elif key in CHOICES and value not in CHOICES[key]:
            yield f'"{key}" must be one of {", ".join(sorted(CHOICES[key]))}'
        elif key in ('source', 'post', 'code') and not re.match(r'https?://\S+$', value):
            yield f'"{key}" must be a full link'
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', str(entry.get('id', ''))):
        yield '"id" may use lowercase letters, digits and hyphens'
    try:
        datetime.date.fromisoformat(str(entry.get('date')))
    except ValueError:
        yield '"date" must look like 2026-12-31'
    if 'suite' in entry and entry['suite'] not in suites:
        yield f'suite "{entry["suite"]}" is not in suites.json'
    for base in entry.get('baselines') or []:
        if not isinstance(base, dict) or not isinstance(base.get('name'), str) or not is_num(base.get('score')):
            yield 'each baseline needs a "name" and a numeric "score"'
        elif base.get('kind') not in KINDS:
            yield f'baseline "{base["name"]}" needs a "kind": {", ".join(sorted(KINDS))}'
        elif base.keys() - {'name', 'score', 'kind', 'url'}:
            yield f'baseline "{base["name"]}" has an unknown field'
    if entry.get('origin') == 'third-party' and 'tie' not in entry:
        yield '"tie" is missing: does the source name heuristic learning ("named") or build on Weng\'s work ("cited")?'
    if 'recheck' in entry and set(entry['recheck']) != {'by', 'result', 'url'}:
        yield '"recheck" needs exactly "by", "result" and "url"'


def main():
    results, suites, audits = (json.loads((DATA / f'{n}.json').read_text('utf-8')) for n in ('results', 'suites', 'audits'))
    errors = [f'{e.get("id", f"entry {i}")}: {msg}' for i, e in enumerate(results) for msg in check(e, suites)]
    errors += [f'{k}: this id is used {n} times' for k, n in Counter(e.get('id') for e in results).items() if n > 1]
    errors += [f'audits: "{a.get("title")}" needs title, by, date, text and url' for a in audits if set(a) != {'title', 'by', 'date', 'text', 'url'}]
    for line in errors:
        print('ERROR', line)
    if errors:
        return 1
    origin = Counter(e['origin'] for e in results)
    print(f'{len(results)} results are valid: {origin["official"]} official, {origin["third-party"]} third-party.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
