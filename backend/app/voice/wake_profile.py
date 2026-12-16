"""Acoustic enrollment and private, atomic persistence. No recordings on disk."""
import json
import os
from pathlib import Path
import secrets
import stat
from typing import Literal

import numpy as np
from pydantic import BaseModel, ConfigDict, Field

RATE = 16000
MIN_ENROLLMENT_FRAMES = 14
MAX_ENROLLMENT_FRAMES = 115
WINDOW = np.hanning(400)
BINS = np.rint(np.array([180,260,370,500,650,820,1020,1250,1520,1850,2250,2700,3200,3800,4500,5300,6200,7200])*2048/RATE).astype(int)


class WakePreferences(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    enabled: bool = False
    startup: bool = True
    background: bool = True
    sound: bool = True
    continuous: bool = False
    sensitivity: Literal['low','normal','high'] = 'normal'
    language: Literal['en','hi','auto'] = 'en'


class WakeProfile(WakePreferences):
    version: Literal[1] = 1
    microphone_off: bool = False
    examples: list[list[list[float]]] = Field(default_factory=list, max_length=2)


def features(pcm: bytes) -> np.ndarray:
    samples = np.frombuffer(pcm, dtype='<i2')[:48000].astype(np.float32) / 32768
    if len(samples) < 400:
        return np.empty((0,len(BINS)),dtype=np.float32)
    frames = np.lib.stride_tricks.sliding_window_view(samples, 400)[::320][:135]
    tapered = frames * WINDOW
    voiced = np.flatnonzero(np.mean(tapered*tapered,axis=1) > .007**2)
    if voiced.size == 0:
        return np.empty((0,len(BINS)),dtype=np.float32)
    bands = np.log(1e-6 + np.abs(np.fft.rfft(tapered[voiced[0]:voiced[-1]+1], n=2048, axis=1)[:,BINS])**2)
    bands -= bands.mean(axis=1,keepdims=True)
    return (bands / np.maximum(np.linalg.norm(bands,axis=1,keepdims=True),1e-6)).astype(np.float32)


def distance(reference: np.ndarray, sample: np.ndarray) -> float:
    n, m = len(reference), min(len(sample), int(np.ceil(len(reference)*1.45)))
    if m < n*.65 or not n:
        return float('inf')
    cost = ((reference[:,None,:]-sample[None,:m,:])**2).sum(axis=2)
    previous = [0.0]+[float('inf')]*m
    for i in range(1,n+1):
        current = [float('inf')]*(m+1)
        for j in range(max(1,int(i*.65)),min(m,int(np.ceil(i*1.45)))+1):
            current[j] = float(cost[i-1,j-1])+min(previous[j-1],previous[j]+.08,current[j-1]+.08)
        previous=current
    return min(previous[j]/max(n,j) for j in range(int(np.ceil(n*.65)),m+1))


def accepts(profile: WakeProfile, sample: np.ndarray) -> bool:
    if len(profile.examples) != 2:
        return False
    a,b = (np.asarray(example,dtype=np.float32) for example in profile.examples)
    threshold = max(.22,min(.63,distance(a,b)*1.32+.07))
    sensitivity = {'low':.82,'normal':1.,'high':1.18}[profile.sensitivity]
    return min(distance(a,sample),distance(b,sample)) <= threshold*sensitivity


def read_profile(path: Path) -> WakeProfile:
    try:
        fd = os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
    except FileNotFoundError:
        return WakeProfile()
    with os.fdopen(fd,'rb') as stream:
        info=os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid!=os.getuid() or info.st_mode&0o077 or info.st_nlink!=1 or info.st_size>131072:
            raise ValueError('wake_profile_unsafe')
        result=WakeProfile.model_validate_json(stream.read(131073))
    for example in result.examples:
        if not MIN_ENROLLMENT_FRAMES<=len(example)<=MAX_ENROLLMENT_FRAMES or any(len(frame)!=len(BINS) or any(not -1.001<=x<=1.001 for x in frame) for frame in example):
            raise ValueError('wake_profile_invalid')
    return result


def write_profile(path: Path, profile: WakeProfile) -> None:
    temporary=path.with_name('.wake-'+secrets.token_hex(10))
    try:
        with open(temporary,'x',opener=lambda p, flags:os.open(p,flags,0o600)) as stream:
            json.dump(profile.model_dump(),stream,allow_nan=False,separators=(',',':'))
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary,path)
        fd=os.open(path.parent,os.O_RDONLY)
        try:os.fsync(fd)
        finally:os.close(fd)
    finally:
        temporary.unlink(missing_ok=True)
