"""Synthetic tests for the isolated owner calibration preflight only."""
import io
import json

import pytest

from scripts.acceptance.i02_owner import (_parse_vm_stat,_preflight,_isolated_budgets,
    _verify_qwen_metadata,QWEN_LIGHT,QWEN_LIGHT_DIGEST,QWEN_LIGHT_ARTIFACT_BYTES,CALIBRATION_PROMPTS,
    _prompt_fits_context)
from app.knowledge.types import estimated_tokens


def _sample(**overrides):
    row={
        'available_bytes':8*1024**3,
        'memory_pressure':'normal',
        'cpu_percent':25.0,
        'compressed_bytes':5*1024**3,
        'pageouts':20,
        'swapouts':4,
        'residency_available':True,
        'active_model_requests':0,
        'reserved_bytes':0,
        'running_models':[],
    }
    return row|overrides


def test_approved_qwen_profile_preserves_memory_floors_and_cold_threshold():
    budgets=_isolated_budgets(QWEN_LIGHT,{
        'MOSAIC_RESOURCE_RESERVE_MB':'4096',
        'MOSAIC_RESOURCE_REQUEST_MB':'512',
        'MOSAIC_RESOURCE_BACKGROUND_CPU_PERCENT':'80',
    })
    assert budgets.enabled is True and budgets.exclusive_ollama is False
    assert budgets.reserve_mb==4096 and budgets.request_mb==512
    assert budgets.model_mb[QWEN_LIGHT]==3072
    assert budgets.model_mb['qwen3:8b']==7168
    assert budgets.model_mb['gpt-oss:20b']==16384
    samples=[_sample(),_sample(cpu_percent=18),_sample(cpu_percent=12)]
    blockers,summary=_preflight(samples,budgets,QWEN_LIGHT)
    assert blockers==[]
    assert summary['base_admission_threshold_bytes']==7680*1024**2


def test_fixed_calibration_prompts_are_bounded_and_ordered():
    sizes=[estimated_tokens(CALIBRATION_PROMPTS[name]) for name in ('short','medium','long')]
    assert sizes[0]<sizes[1]<sizes[2]<2500
    assert all('CALIBRATION' in value or 'synthetic sequence' in value for value in CALIBRATION_PROMPTS.values())
    assert all(_prompt_fits_context(name,4096) for name in CALIBRATION_PROMPTS)
    assert _prompt_fits_context('medium',2048)
    assert not _prompt_fits_context('long',2048)


def test_preflight_stops_for_pressure_cpu_reservation_or_resident_models():
    budgets=_isolated_budgets(QWEN_LIGHT,{})
    samples=[_sample(),_sample(memory_pressure='warning'),
             _sample(cpu_percent=90,active_model_requests=1,reserved_bytes=512*1024**2,
                     running_models=[{'name':'qwen3:8b','size_bytes':5*1024**3}])]
    blockers,_=_preflight(samples,budgets,QWEN_LIGHT)
    assert 'memory_pressure_not_normal' in blockers
    assert 'cpu_sample_missing_or_above_admission_limit' in blockers
    assert 'conflicting_owner_model_request' in blockers
    assert 'resident_ollama_model_present; do not unload it' in blockers


def test_warm_preflight_requires_only_candidate_resident_and_uses_4_5_gib_floor():
    budgets=_isolated_budgets(QWEN_LIGHT,{})
    resident=[{'name':QWEN_LIGHT,'size_bytes':int(1.76*1024**3)}]
    samples=[_sample(available_bytes=6*1024**3,running_models=resident) for _ in range(3)]
    blockers,summary=_preflight(samples,budgets,QWEN_LIGHT,warm=True)
    assert blockers==[] and summary['base_admission_threshold_bytes']==4608*1024**2
    missing,_=_preflight([_sample()]*3,budgets,QWEN_LIGHT,warm=True)
    assert 'candidate_is_not_exclusively_warm' in missing


def test_vm_stat_reader_extracts_compressed_memory_and_counter_values():
    parsed=_parse_vm_stat('Mach Virtual Memory Statistics: (page size of 16384 bytes)\n'
        'Pages occupied by compressor: 100.\nPageouts: 12.\nSwapouts: 3.\n')
    assert parsed=={'page_size_bytes':16384,'compressed_bytes':1638400,'pageouts':12,'swapouts':3}


def test_vm_stat_reader_fails_closed_when_page_size_is_unknown():
    assert _parse_vm_stat('not vm_stat output')=={
        'page_size_bytes':None,'compressed_bytes':None,'pageouts':None,'swapouts':None}


def test_installed_tag_verification_checks_full_identity_without_loading(monkeypatch):
    row={'name':QWEN_LIGHT,'digest':QWEN_LIGHT_DIGEST,'size':QWEN_LIGHT_ARTIFACT_BYTES,
         'details':{'family':'qwen3','quantization_level':'Q4_K_M','parameter_size':'2.0B'}}
    metadata={'model_info':{'general.architecture':'qwen3','qwen3.context_length':40960}}
    monkeypatch.setattr('scripts.acceptance.i02_owner.urllib.request.urlopen',
        lambda *args,**kwargs:io.BytesIO(json.dumps(metadata).encode()))
    result=_verify_qwen_metadata([row])
    assert result['digest']==QWEN_LIGHT_DIGEST and result['quantization']=='Q4_K_M'
    assert result['artifact_bytes']==QWEN_LIGHT_ARTIFACT_BYTES and result['model_context_capacity']==40960
    with pytest.raises(RuntimeError,match='identity'):
        _verify_qwen_metadata([{**row,'digest':'wrong'}])
