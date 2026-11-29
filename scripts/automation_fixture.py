"""Print disposable Phase 10 CLI definitions with dates relative to the current time."""

import argparse
from datetime import datetime, timedelta, timezone
import json


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kind', choices=('once','daily','missed','gate','interval'))
    args = parser.parse_args()
    tomorrow_utc = datetime.now(timezone.utc)+timedelta(seconds=90)
    schedules = {'once': {'kind':'once','at':tomorrow_utc.isoformat()},
                 'missed': {'kind':'once','at':tomorrow_utc.isoformat()},
                 'daily': {'kind':'daily','at':tomorrow_utc.strftime('%H:%M:%S')},
                 'gate': {'kind':'manual'}, 'interval': {'kind':'interval','seconds':60}}
    step = {'kind':'notify','id':'inbox','title':'Fixture reminder','message':'Review synthetic notes.'}
    workflow, permissions = [step], ['notify']
    if args.kind == 'gate':
        workflow.insert(0, {'kind':'approval','id':'review','title':'Confirm the fixture notification'})
        permissions.append('approval')
    print('/automation create '+json.dumps({'name':'Fixture '+args.kind,'timezone':'UTC',
          'trigger':schedules[args.kind],'workflow':workflow,'permissions':permissions,
          'missed':'notify' if args.kind=='missed' else 'skip','grace_seconds':10,'timeout_seconds':120}))
