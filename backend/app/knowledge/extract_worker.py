"""No-network parser child; bounded CPU/address space/output, no files retained."""

import base64
import io
import json
import logging
from pathlib import PurePosixPath
import socket
import stat
import struct
import sys
import zipfile
import zlib
from xml.etree import ElementTree as ET


def _png(data: bytes, page_number: int) -> str:
    import numpy as np
    import pypdfium2 as pdfium
    with pdfium.PdfDocument(data) as doc:
        page=doc[page_number-1]
        width,height=page.get_size()
        if width<=0 or height<=0 or width*height>4_000_000: raise ValueError('render_limit')
        bitmap=page.render(scale=min(1.5,1600/max(width,height)))
        try:
            pixels=bitmap.to_numpy()
            # Default PDFium BGR/BGRA -> PNG RGB, no Pillow dependency.
            if pixels.ndim!=3 or pixels.shape[2]<3: raise ValueError('render_failed')
            rgb=np.ascontiguousarray(pixels[:,:,:3][:,:,::-1])
            h,w,_=rgb.shape
            raw=b''.join(b'\0'+row.tobytes() for row in rgb)
            def block(kind: bytes, value: bytes) -> bytes:
                return struct.pack('>I',len(value))+kind+value+struct.pack('>I',zlib.crc32(kind+value)&0xffffffff)
            png=b'\x89PNG\r\n\x1a\n'+block(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+block(b'IDAT',zlib.compress(raw))+block(b'IEND',b'')
            if len(png)>2_000_000: raise ValueError('render_limit')
            return base64.b64encode(png).decode()
        finally:
            bitmap.close();page.close()


def _docx(data: bytes) -> str:
    ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        members=archive.infolist()
        if len(members)>1000 or sum(m.file_size for m in members)>32_000_000: raise ValueError('archive_limit')
        names=set()
        for m in members:
            path=PurePosixPath(m.filename)
            if m.filename in names or path.is_absolute() or '..' in path.parts or ':' in m.filename or '\\' in m.filename or m.flag_bits&1 or stat.S_ISLNK(m.external_attr>>16):
                raise ValueError('unsafe_archive')
            names.add(m.filename)
            if m.file_size>max(100_000,m.compress_size*100): raise ValueError('archive_limit')
        xml=archive.read('word/document.xml').decode('utf-8-sig')
        if '\x00' in xml or '<!DOCTYPE' in xml.upper() or '<!ENTITY' in xml.upper(): raise ValueError('unsafe_xml')
        root=ET.fromstring(xml)
        paragraphs=[]
        for p in root.findall('.//w:p',ns):
            text=''.join(t.text or '' for t in p.findall('.//w:t',ns))
            style=p.find('./w:pPr/w:pStyle',ns)
            if style is not None and 'heading' in style.get('{'+ns['w']+'}val','').lower(): text='# '+text
            paragraphs.append(text)
        return '\n\n'.join(paragraphs)


def run(payload: dict) -> dict:
    data=base64.b64decode(payload['data'],validate=True)
    if len(data)>10_000_000: raise ValueError('file_limit')
    suffix=payload['suffix']
    if suffix=='.source':
        from app.projects.source import analyze
        return analyze(data.decode('utf-8'), 'python' if payload.get('render')==1 else 'text')
    if payload.get('render') is not None: return {'image':_png(data,payload['render'])}
    if suffix=='.pdf':
        from pypdf import PdfReader
        reader=PdfReader(io.BytesIO(data),strict=True)
        if reader.is_encrypted: raise ValueError('encrypted_pdf')
        if len(reader.pages)>payload['max_pages']: raise ValueError('page_limit')
        pages=[]
        for i,page in enumerate(reader.pages,1):
            content=page.get_contents()
            if content and len(content.get_data())>8_000_000: raise ValueError('page_stream_limit')
            pages.append({'number':i,'text':page.extract_text() or '', 'method':'pdf_text'})
    else:
        text=_docx(data) if suffix=='.docx' else data.decode('utf-8-sig')
        if '\x00' in text: raise ValueError('binary_text')
        pages=[{'number':None,'text':text,'method':'docx' if suffix=='.docx' else 'text'}]
    if sum(len(p['text']) for p in pages)>payload['max_chars']: raise ValueError('text_limit')
    return {'pages':pages}


if __name__=='__main__':
    logging.disable(logging.CRITICAL)
    # Defense against parser accidents, not an OS sandbox or adversarial-code guarantee.
    try:
        import resource
        resource.setrlimit(resource.RLIMIT_CPU,(15,15))
        if sys.platform!='darwin': resource.setrlimit(resource.RLIMIT_AS,(1_500_000_000,1_500_000_000))
    except (ImportError,ValueError,OSError): pass
    def denied(*args,**kwargs): raise OSError('Network disabled')
    socket.socket.connect=denied
    try:
        incoming=sys.stdin.buffer.read(14_000_001)
        if len(incoming)>14_000_000: raise ValueError('input_limit')
        response=run(json.loads(incoming))
    except Exception as exc:
        known={'encrypted_pdf','page_limit','text_limit','archive_limit','unsafe_archive','unsafe_xml','binary_text','render_limit','page_stream_limit'}
        code=str(exc) if isinstance(exc,ValueError) and str(exc) in known else 'extraction_failed'
        response={'error':code}
    sys.stdout.write(json.dumps(response,ensure_ascii=False))
