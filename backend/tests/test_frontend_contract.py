"""Contract snapshots are read-only, source-derived and independent of owner services."""
from pathlib import Path

from scripts.export_frontend_contract import ROOT,build,render


def test_generation_never_opens_database_starts_workers_or_contacts_runtime(monkeypatch):
    def forbidden(*args,**kwargs):raise AssertionError('Contract export must not start infrastructure')
    monkeypatch.setattr('app.main.Database',forbidden)
    monkeypatch.setattr('app.main.OllamaClient',forbidden)
    monkeypatch.setattr('app.main.KokoroWorker',forbidden)
    monkeypatch.setattr('app.main.Scheduler',forbidden)
    schema,interface=build()
    assert schema['paths'] and interface['operations']


def test_contract_covers_runtime_routes_and_distinguishes_guest_owner_public_access():
    schema,interface=build()
    ops={(r['method'],r['path']):r for r in interface['operations']}
    paths={(m.upper(),p) for p,v in schema['paths'].items() for m in v if m in {'get','post','put','patch','delete','options','head'}}
    assert set(ops)==paths
    assert ops['POST','/guest/chat']['access']=='guest_bearer'
    for key in [('POST','/library/capture-imports'),('POST','/productivity/tasks/{identity}/approve'),('POST','/voice/cancel/{session_id}'),('GET','/notifications')]:
        assert ops[key]['access']=='owner_bearer'
    assert ops['GET','/health']['access']=='public_local'
    assert '/capture/start' not in schema['paths'] and '/automations/inbox' not in schema['paths']
    # Do not misrepresent untyped response bodies as verified strict schemas.
    assert not ops['POST','/library/capture-imports']['response_model']
    assert schema['paths']['/chat/stream']['post']['responses']['200']['content'].get('application/json') is not None
    assert interface['chat_sse']['content_type']=='text/event-stream'
    assert set(interface['chat_sse']['events'])=={'start','token','speech_segment','approval_required','tool_failure','tool_outcome','voice_warning','error','done','queue'}


def test_snapshot_is_reproducible_and_source_hashes_are_fresh():
    schema,interface=build()
    for name,value in [('openapi.v1.json',schema),('interface.v1.json',interface)]:
        assert (ROOT/'docs/contracts'/name).read_text()==render(value)
    assert interface['local_voice_event']['properties']['state']['enum']==['idle','listening','transcribing','thinking','speaking','cancelling','error']
    assert interface['local_capture_event']['properties']['sequence']['type']=='integer'
    # Snapshots have no runtime host paths or credential/configuration values.
    serialized=render(schema)+render(interface)
    assert str(Path.home()) not in serialized and '/private/tmp/' not in serialized
    assert 'MOSAIC_API_TOKEN=' not in serialized
