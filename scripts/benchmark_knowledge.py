"""Opt-in existing-model knowledge benchmark; synthetic data, no retained originals/audio."""

import argparse
import asyncio
import io
import json
from pathlib import Path
import secrets
import re
import sys
import tempfile
import time

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
sys.path.insert(0,str(ROOT))

from backend.tests.client import TestClient
import psutil
from pypdf import PdfWriter
from pypdf.generic import NameObject, DictionaryObject, DecodedStreamObject
from starlette.requests import Request

from app.core.config import Settings
from app.knowledge.chunking import chunk_pages
from app.knowledge.extraction import render_page
from app.knowledge.types import Limits, Page
from app.main import create_app
from app.schemas import ChatRequest
from app.api.intelligence import stream_chat


def make_pdf(text: str) -> bytes:
    writer=PdfWriter();page=writer.add_blank_page(width=612,height=792)
    font=DictionaryObject({NameObject('/Type'):NameObject('/Font'),NameObject('/Subtype'):NameObject('/Type1'),NameObject('/BaseFont'):NameObject('/Helvetica')})
    page[NameObject('/Resources')]=DictionaryObject({NameObject('/Font'):DictionaryObject({NameObject('/F1'):writer._add_object(font)})})
    stream=DecodedStreamObject();stream.set_data(('BT /F1 18 Tf 50 700 Td ('+text+') Tj ET').encode())
    page[NameObject('/Contents')]=writer._add_object(stream)
    out=io.BytesIO();writer.write(out);return out.getvalue()


def main() -> None:
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--corpus',type=Path,default=ROOT/'backend/tests/fixtures/knowledge_corpus.json')
    parser.add_argument('--real',action='store_true',help='Required: explicitly exercise existing local models')
    parser.add_argument('--ocr',action='store_true',help='Also verify existing GLM-OCR using a rendered synthetic page')
    parser.add_argument('--answer',action='store_true',help='Also time a real read-only streaming answer (no audio playback)')
    args=parser.parse_args()
    if not args.real:parser.error('--real is required; this probe deliberately runs local models')
    corpus=json.loads(args.corpus.read_text())
    token=secrets.token_urlsafe(32);auth={'Authorization':'Bearer '+token}
    process=psutil.Process();sampled_rss=[process.memory_info().rss]
    result={'kind':'real_local_models_synthetic_data','clock':'wall time except explicitly labeled',
            'physical_voice_test':False,'corpus_documents':len(corpus['documents']),'questions':len(corpus['questions'])}
    repeated=('\n\n'.join(re.sub(r'(?m)^#.*$','',doc['text']) for doc in corpus['documents'])+'\n\n')*20
    chunks={}
    for size in [400,500,600]:
        start=time.perf_counter();items=chunk_pages([Page(1,repeated)],Limits(chunk_tokens=size,overlap_tokens=75))
        chunks[str(size)]={'chunks':len(items),'seconds':time.perf_counter()-start,
                           'estimated_tokens_with_overlap':sum(item.estimated_tokens for item in items)}
    result['chunk_trials']=chunks
    with tempfile.TemporaryDirectory(prefix='mosaic-rag-benchmark-') as folder:
        settings=Settings(api_token=token,database_path=str(Path(folder)/'benchmark.sqlite3'))
        with TestClient(create_app(settings)) as client:
            start_status=client.get('/knowledge/status',headers=auth).json()
            cid=client.post('/knowledge/collections',headers=auth,json={'name':'Synthetic benchmark'}).json()['id']
            indexed=[];start=time.perf_counter()
            for doc in corpus['documents']:
                response=client.post('/knowledge/documents',params={'collection_id':cid,'filename':doc['filename']},
                    headers={**auth,'Content-Type':'application/octet-stream'},content=doc['text'].encode())
                response.raise_for_status();indexed.append(response.json());sampled_rss.append(process.memory_info().rss)
            result['indexing_wall_seconds']=time.perf_counter()-start
            result['documents']=[{key:doc[key] for key in ['filename','size_bytes','chunk_count','metrics']} for doc in indexed]
            for mode in ['semantic','keyword','hybrid']:
                latencies=[];hits1=hits3=0;reciprocal=[]
                for question in corpus['questions']:
                    start=time.perf_counter()
                    response=client.post('/knowledge/search',headers=auth,json={'query':question['query'],
                        'collection_ids':[cid],'mode':mode,'top_k':3,'neighbors':False})
                    response.raise_for_status();latencies.append(time.perf_counter()-start)
                    names=[row['filename'] for row in response.json()['results']]
                    rank=names.index(question['expected'])+1 if question['expected'] in names else 0
                    hits1+=rank==1;hits3+=rank>0;reciprocal.append(1/rank if rank else 0)
                result[mode]={'top1_hits':hits1,'recall_at_3':hits3/len(reciprocal),
                    'mrr_at_3':sum(reciprocal)/len(reciprocal),'request_seconds':latencies}
            before=time.perf_counter()
            duplicate=client.post('/knowledge/documents',params={'collection_id':cid,'filename':corpus['documents'][0]['filename']},
                headers={**auth,'Content-Type':'application/octet-stream'},content=corpus['documents'][0]['text'].encode()).json()
            result['duplicate_reuse']={'duplicate':duplicate['duplicate'],'seconds':time.perf_counter()-before}
            if args.ocr:
                async def ocr():
                    start=time.perf_counter();image=await render_page(make_pdf('Synthetic Violet threshold is 23 percent.'),1,Limits())
                    render_seconds=time.perf_counter()-start
                    start=time.perf_counter();text=await client.app.state.knowledge.models.ocr(image)
                    return {'render_seconds':render_seconds,'ocr_seconds':time.perf_counter()-start,
                            'expected_fragments_found':all(t in text.lower() for t in ['violet','23']),
                            'characters':len(text),'personal_content':False}
                result['ocr']=client.portal.call(ocr)
            if args.answer:
                async def answer():
                    request=Request({'type':'http','app':client.app,'headers':[(b'authorization',('Bearer '+token).encode())]})
                    start=time.perf_counter();response=await stream_chat(ChatRequest(message=corpus['questions'][0]['query'],
                        rag=True,collection_ids=[cid],voice_mode=True,voice_tools=False,reasoning='low',voice_playback='fast'),request)
                    first=None;done=None;pieces=[]
                    async for item in response.body_iterator:
                        pieces.append(item)
                        if item.startswith('event: token') and first is None:first=time.perf_counter()-start
                        if item.startswith('event: done'):done=json.loads(item.split('data: ')[1])
                    return {'first_safe_answer_seconds':first,'complete_seconds':time.perf_counter()-start,
                        'validated_citations':len(done.get('citations',[])) if done else 0,'completed':done is not None,
                        'inline_citations_present':done.get('rag',{}).get('inline_citations_present') if done else False,
                        'citation_warning':done.get('rag',{}).get('citation_warning') if done else 'no_completion',
                        'llm_metrics':done.get('metrics',{}) if done else {},
                        'stream_error':any(item.startswith('event: error') for item in pieces),
                        'clock_origin':'direct ASGI endpoint invocation, includes retrieval; excludes HTTP transport and audio'}
                result['answer']=client.portal.call(answer)
            status=client.get('/knowledge/status',headers=auth).json()
            result['storage']={**{key:status[key] for key in ['chunks','embeddings','vector_bytes','database_allocated_bytes','models']},
                'database_growth_bytes':status['database_allocated_bytes']-start_status['database_allocated_bytes']}
            sampled_rss.append(process.memory_info().rss)
            result['sampled_backend_peak_rss_bytes']=max(sampled_rss)
            result['memory_scope']='sampled benchmark/backend process only, excludes Ollama and transient parser children; not a continuous peak'
    print(json.dumps(result,sort_keys=True),flush=True)


if __name__=='__main__':main()
