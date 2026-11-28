"""Local Ollama embeddings/OCR, verified model identity and finite normalized vectors."""

from dataclasses import dataclass
import hashlib
from ipaddress import ip_address
import json
from urllib.parse import urlsplit

import httpx
import numpy as np

from app.knowledge.types import KnowledgeError


@dataclass(frozen=True)
class EmbeddingSpec:
    name: str
    digest: str
    dimension: int
    document_prefix: str = 'search_document: '
    query_prefix: str = 'search_query: '

    @property
    def key(self) -> str:
        return hashlib.sha256(json.dumps(self.__dict__,sort_keys=True).encode()).hexdigest()


def vector(values: object, dimension: int) -> np.ndarray:
    try:
        if not isinstance(values,list) or any(type(v) not in (int,float) for v in values): raise ValueError
        result=np.asarray(values,dtype='<f4')
        if result.shape!=(dimension,) or not np.isfinite(result).all(): raise ValueError
        norm=float(np.linalg.norm(result))
        if not np.isfinite(norm) or norm<1e-12: raise ValueError
        return result/norm
    except (ValueError,TypeError,OverflowError) as exc:
        raise KnowledgeError('invalid_embedding',502) from exc


class LocalKnowledgeModels:
    def __init__(self, url: str, model: str = 'nomic-embed-text:latest', timeout: float = 60) -> None:
        parsed=urlsplit(url)
        try: local=parsed.hostname=='localhost' or ip_address(parsed.hostname or '').is_loopback
        except ValueError: local=False
        if not local or parsed.scheme!='http' or parsed.username or parsed.query or parsed.fragment:
            raise ValueError('Knowledge model service must use local HTTP')
        self.url,self.model,self.timeout=url.rstrip('/'),model,timeout

    async def request(self, path: str, body: dict | None = None) -> dict:
        try:
            async with httpx.AsyncClient(timeout=self.timeout,trust_env=False) as client:
                async with client.stream('POST' if body is not None else 'GET',self.url+path,json=body) as response:
                    response.raise_for_status()
                    data=bytearray()
                    async for part in response.aiter_bytes():
                        data.extend(part)
                        if len(data)>8_000_000: raise KnowledgeError('model_response_limit',502)
            payload=json.loads(data)
            if not isinstance(payload,dict): raise ValueError
            return payload
        except httpx.TimeoutException as exc: raise KnowledgeError('knowledge_model_timeout',504) from exc
        except (httpx.HTTPError,ValueError) as exc: raise KnowledgeError('knowledge_model_unavailable',503) from exc

    async def describe(self) -> EmbeddingSpec:
        tags=(await self.request('/api/tags')).get('models',[])
        tag=next((t for t in tags if t.get('name')==self.model),None)
        if not tag or not tag.get('digest'): raise KnowledgeError('embedding_model_missing',503)
        show=await self.request('/api/show',{'model':self.model})
        if 'embedding' not in show.get('capabilities',[]) or show.get('remote_host'):
            raise KnowledgeError('embedding_model_unsupported',503)
        dimensions=[v for k,v in show.get('model_info',{}).items() if k.endswith('.embedding_length')]
        if len(dimensions)!=1 or type(dimensions[0]) is not int or not 1<=dimensions[0]<=4096:
            raise KnowledgeError('embedding_dimension_unknown',503)
        nomic=self.model.startswith('nomic-embed-text')
        return EmbeddingSpec(self.model,tag['digest'],dimensions[0],
                             'search_document: ' if nomic else '', 'search_query: ' if nomic else '')

    async def embed(self, texts: list[str], spec: EmbeddingSpec, *, query: bool = False) -> list[np.ndarray]:
        if (await self.describe()).key!=spec.key: raise KnowledgeError('embedding_model_changed',409)
        prefix=spec.query_prefix if query else spec.document_prefix
        result=await self.request('/api/embed',{'model':spec.name,'input':[prefix+t for t in texts],
                                               'truncate':False,'keep_alive':'1m'})
        values=result.get('embeddings')
        if not isinstance(values,list) or len(values)!=len(texts): raise KnowledgeError('invalid_embedding',502)
        vectors=[vector(value,spec.dimension) for value in values]
        if (await self.describe()).key!=spec.key: raise KnowledgeError('embedding_model_changed',409)
        return vectors

    async def ocr(self, image: str) -> str:
        tags=(await self.request('/api/tags')).get('models',[])
        if not any(t.get('name')=='glm-ocr:latest' for t in tags): raise KnowledgeError('ocr_model_missing',503)
        show=await self.request('/api/show',{'model':'glm-ocr:latest'})
        if 'vision' not in show.get('capabilities',[]) or show.get('remote_host'):
            raise KnowledgeError('ocr_unsupported',503)
        result=await self.request('/api/chat',{'model':'glm-ocr:latest','stream':False,'keep_alive':0,
            'messages':[{'role':'user','content':'Text Recognition:','images':[image]}],
            'options':{'temperature':0,'num_predict':2048}})
        message=result.get('message',{})
        text=message.get('content')
        if not isinstance(text,str) or not text.strip() or len(text)>30000 or message.get('tool_calls'):
            raise KnowledgeError('ocr_failed')
        return text.strip()
