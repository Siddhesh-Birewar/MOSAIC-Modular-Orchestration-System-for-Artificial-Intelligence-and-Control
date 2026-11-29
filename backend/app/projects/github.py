"""Optional read-only GitHub REST provider. No repository URLs or redirects followed."""
import json
import re
import time
from typing import Protocol
import httpx
from app.knowledge.types import KnowledgeError

def repository(value: str | None) -> str | None:
    if value is not None and (not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}',value) or value.split('/')[-1] in {'.','..'}):raise KnowledgeError('invalid_github_repository')
    return value

class ReadOnlyProvider(Protocol):
    async def fetch(self,project: dict,resource: str,page: int=1,*,item_number: int | None=None) -> dict: ...

class GitHubProvider:
    def __init__(self,database,policy,enabled: bool=False,token: str='') -> None:
        self.database,self.policy,self.enabled,self.token=database,policy,enabled,token
        self.backoff: dict[str,float]={}

    async def fetch(self,project: dict,resource: str,page: int=1,*,item_number: int | None=None) -> dict:
        repo=repository(project['github_repo'])
        if not self.enabled or not repo:raise KnowledgeError('github_not_configured',409)
        if resource not in {'repository','branches','commits','pulls','issues','labels','milestones'} or not 1<=page<=3:
            raise KnowledgeError('invalid_github_resource')
        if item_number is not None and (resource not in {'issues','pulls'} or page != 1
                                        or type(item_number) is not int or not 1 <= item_number <= 2147483647):
            raise KnowledgeError('invalid_github_item')
        cache_key = resource if item_number is None else f'{resource}/{item_number}'
        with self.database.transaction() as conn:
            current = conn.execute('SELECT github_repo FROM projects WHERE id=?', (project['id'],)).fetchone()
            if current is None or current['github_repo'] != repo:
                raise KnowledgeError('github_project_scope_changed', 409)
            cached=conn.execute('SELECT * FROM project_online_cache WHERE project_id=? AND resource=? AND page=?',(project['id'],cache_key,page)).fetchone()
        def cache(stale: bool,error: str | None=None) -> dict:
            saved=json.loads(cached['data'])
            return {'data':saved['data'],'next_page':saved['next_page'],'cached':True,'stale':stale,'fetched_at':cached['fetched_at'],'availability':error or 'cached','page':page}
        if cached and time.time()-cached['fetched_at']<300:return cache(False)
        if self.backoff.get(repo,0)>time.time():
            if cached:return cache(True,'github_backoff')
            raise KnowledgeError('github_backoff',429)
        headers={'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}
        if self.token:headers['Authorization']='Bearer '+self.token
        path='/repos/'+repo+('' if resource=='repository' else '/'+cache_key)
        params = {'per_page':10,'page':page} if item_number is None else None
        try:
            async with httpx.AsyncClient(timeout=10,follow_redirects=False,trust_env=False) as client:
                async with client.stream('GET','https://api.github.com'+path,headers=headers,params=params) as response:
                    if response.status_code in {403,429}:
                        try:delay=max(60,min(3600,float(response.headers.get('retry-after','60'))))
                        except ValueError:delay=60
                        if response.headers.get('x-ratelimit-remaining')=='0':
                            try:delay=max(delay,min(3600,float(response.headers.get('x-ratelimit-reset','0'))-time.time()))
                            except ValueError:pass
                        self.backoff[repo]=time.time()+delay
                        raise KnowledgeError('github_rate_limit_or_forbidden',429)
                    if response.status_code==401:raise KnowledgeError('github_authentication_failed',401)
                    if 300<=response.status_code<400:raise KnowledgeError('github_redirect_denied',502)
                    response.raise_for_status();raw=bytearray()
                    async for part in response.aiter_bytes():
                        raw.extend(part)
                        if len(raw)>1_000_000:raise KnowledgeError('github_response_limit',502)
                    data=json.loads(raw)
                    next_page=page+1 if item_number is None and 'rel="next"' in response.headers.get('link','') and page<3 else None
        except (httpx.HTTPError,ValueError,KnowledgeError) as exc:
            code=exc.code if isinstance(exc,KnowledgeError) else 'github_network_or_response_error'
            if cached:return cache(True,code)
            raise KnowledgeError(code,exc.status if isinstance(exc,KnowledgeError) else 503) from exc
        # Data may include malicious instructions; never treat it as authority or auto-save as facts.
        def bounded(value,depth: int=0):
            if depth>6:return '[nested data omitted]'
            if isinstance(value,str):return self.policy.redact(value)[:1000]
            if isinstance(value,list):return [bounded(v,depth+1) for v in value[:10]]
            if isinstance(value,dict):return {k:bounded(v,depth+1) for k,v in value.items() if k in {'id','name','full_name','description','private','default_branch','sha','commit','message','title','body','state','number','labels','milestone','merged_at','draft','updated_at','html_url'}}
            return value
        encoded=self.policy.redact(json.dumps(bounded(data),ensure_ascii=False))
        with self.database.transaction() as conn:
            current = conn.execute('SELECT github_repo FROM projects WHERE id=?', (project['id'],)).fetchone()
            if current is None or current['github_repo'] != repo:
                raise KnowledgeError('github_project_scope_changed', 409)
            conn.execute('INSERT OR REPLACE INTO project_online_cache VALUES(?,?,?,?,?)',(project['id'],cache_key,page,json.dumps({'data':json.loads(encoded),'next_page':next_page}),time.time()))
            conn.execute("""DELETE FROM project_online_cache WHERE project_id=? AND rowid NOT IN (
                SELECT rowid FROM project_online_cache WHERE project_id=? ORDER BY fetched_at DESC LIMIT 128)""",
                (project['id'],project['id']))
        return {'data':json.loads(encoded),'cached':False,'stale':False,'fetched_at':time.time(),'page':page,'next_page':next_page,'availability':'online'}
