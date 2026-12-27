"""toeic-daily.json 검사: python3 tools/check_toeic.py [YYYY-MM-DD]
날짜를 주면 마지막 묶음이 그 날짜인지도 확인한다."""
import datetime, json, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
base = re.findall(r'^  \["((?:[^"\\]|\\.)*___(?:[^"\\]|\\.)*)"', (root / 'toeic.html').read_text(encoding='utf-8'), re.M)
assert len(base) == 100, f'기본 문장이 {len(base)}개'
days = json.loads((root / 'toeic-daily.json').read_text(encoding='utf-8'))
seen, last = {s.lower() for s in base}, ''
for d in days:
    assert set(d) == {'date', 'items'}, d
    datetime.date.fromisoformat(d['date'])
    assert d['date'] > last, f"날짜 순서: {d['date']}"
    last = d['date']
    assert [x[0] for x in d['items']] == list(range(10)), f'{last}: 유형 0~9가 하나씩 순서대로 있어야 함'
    for k, s, o, ko, tip in d['items']:
        assert s.count('___') == 1, s
        assert len(o) == 4 and len({w.lower() for w in o}) == 4 and all(w.strip() for w in o), s
        assert s.lower() not in seen, f'중복: {s}'
        assert ko.strip() and tip.strip(), s
        seen.add(s.lower())
if len(sys.argv) > 1:
    assert last == sys.argv[1], f'마지막 날짜가 {last}'
print(f'OK: {len(days)}일치, 전체 {len(seen)}문장, 마지막 {last}')
