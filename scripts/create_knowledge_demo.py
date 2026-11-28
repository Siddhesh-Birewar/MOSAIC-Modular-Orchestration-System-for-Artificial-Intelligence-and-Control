"""Create disposable synthetic acceptance files in a new, explicitly selected directory."""

import argparse
import io
from pathlib import Path
import sys
import zipfile

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
sys.path.insert(0,str(ROOT))
from pypdf import PdfReader, PdfWriter
from scripts.benchmark_knowledge import make_pdf


def main() -> None:
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,required=True)
    destination=parser.parse_args().output.expanduser()
    destination.mkdir(mode=0o700,parents=False,exist_ok=False)
    destination=destination.resolve(strict=True)
    def write(name: str,data: bytes) -> None:
        with (destination/name).open('xb') as handle:handle.write(data)
    write('plants.txt',b'Plants use chlorophyll to capture sunlight and produce sugars.\n')
    write('queues.md',b'# Cedar queue\n\nDuplicate speech packet identifiers are rejected. Missing sequence numbers cancel the turn.\n')
    with io.BytesIO() as output:
        with zipfile.ZipFile(output,'w') as archive:
            archive.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Lumen battery uses sodium-ion cells.</w:t></w:r></w:p></w:body></w:document>')
        write('battery.docx',output.getvalue())
    writer=PdfWriter()
    for text in ['Violet irrigation starts below 23 percent soil moisture.', 'Juniper uses a B-tree index with sorted keys in leaf pages.']:
        writer.append(PdfReader(io.BytesIO(make_pdf(text))))
    output=io.BytesIO();writer.write(output);write('research.pdf',output.getvalue())
    print('Synthetic files created. Canonical authorized root for this test session:')
    print(destination)
    print('No existing file, environment setting or model was modified.')


if __name__=='__main__':main()
