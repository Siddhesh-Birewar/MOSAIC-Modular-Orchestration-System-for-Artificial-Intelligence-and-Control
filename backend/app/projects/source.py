"""Syntax-only Python intelligence. Other languages are explicitly text fallbacks."""
import ast
from app.knowledge.types import estimated_tokens

def analyze(text: str, language: str) -> dict:
    lines=text.splitlines();symbols=[];edges=[];spans=[];method='source_text'
    if language=='python':
        try:tree=ast.parse(text)
        except (SyntaxError,ValueError,RecursionError):return {'symbols':[],'edges':[],'chunks':spans_for(lines,None,'malformed_python_text'),'method':'malformed_python_text'}
        method='python_ast'
        def visit(node,parents: list[str]) -> None:
            for child in ast.iter_child_nodes(node):
                if isinstance(child,(ast.ClassDef,ast.FunctionDef,ast.AsyncFunctionDef)):
                    name='.'.join([*parents,child.name]);kind='class' if isinstance(child,ast.ClassDef) else 'method' if isinstance(node,ast.ClassDef) else 'function'
                    signature=child.name+('('+ast.unparse(child.args)+')' if hasattr(child,'args') else '')
                    start=min([child.lineno,*[d.lineno for d in child.decorator_list]])
                    symbols.append({'name':name,'kind':kind,'start_line':start,'end_line':child.end_lineno,
                                    'signature':signature[:1000],'docstring':(ast.get_docstring(child) or '')[:2000]})
                    edges.append({'source':'.'.join(parents) or '<module>','target':name,'relation':'contains'})
                    spans.append((start,child.end_lineno,name,kind));visit(child,[*parents,child.name])
                else:
                    if isinstance(child,(ast.Import,ast.ImportFrom)):
                        imports=[alias.name for alias in child.names] if isinstance(child,ast.Import) else ['.'*child.level+(child.module or '')]
                        for target in imports:edges.append({'source':'.'.join(parents) or '<module>','target':target,'relation':'imports'})
                    visit(child,parents)
        visit(tree,[])
    chunks=[]
    # Module chunks retain imports/config/top-level code, even when symbols overlap them.
    chunks.extend(spans_for(lines,None,method))
    for start,end,name,kind in spans:
        chunks.extend(spans_for(lines[start-1:end],name,method,offset=start-1,kind=kind))
    return {'symbols':symbols,'edges':edges,'chunks':chunks,'method':method}

def spans_for(lines: list[str],symbol: str | None,method: str,offset: int = 0,kind: str = 'module') -> list[dict]:
    result=[];current=[];start=1;last=1
    for i,line in enumerate(lines,1):
        # A single huge line is split by characters while retaining its actual source line.
        parts=[line[n:n+1200] for n in range(0,len(line),1200)] or ['']
        for part in parts:
            if current and estimated_tokens('\n'.join([*current,part]))>500:
                result.append({'text':'\n'.join(current),'start_line':offset+start,'end_line':offset+last,
                               'symbol':symbol,'kind':kind,'method':method});current=[];start=i
            if not current:start=i
            current.append(part);last=i
    if current and '\n'.join(current).strip():result.append({'text':'\n'.join(current),'start_line':offset+start,'end_line':offset+len(lines),
        'symbol':symbol,'kind':kind,'method':method})
    return result
