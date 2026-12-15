"""All synthetic device tests use a disposable ownership root, never owner state."""
import pytest
@pytest.fixture(autouse=True)
def isolated_microphone_root(tmp_path,monkeypatch):
    monkeypatch.setenv('MOSAIC_MICROPHONE_ROOT',str(tmp_path/'device-control'))
