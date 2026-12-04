"""Interactive terminal client for the MOSAIC FastAPI backend."""

import argparse
import json
import os
import shlex
import sys
import unicodedata
from uuid import UUID
from collections.abc import Iterable
from contextlib import ExitStack
from typing import Any, Callable

import httpx

if __package__ in {None, ""}:
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.knowledge.errors import CLIHTTPError
from scripts.terminal_input import terminal_input


def parse_sse(lines: Iterable[str]):
    event = "message"
    data: list[str] = []
    for line in lines:
        if not line:
            if data:
                yield event, "\n".join(data)
            event, data = "message", []
        elif line.startswith("event:"):
            event = line[6:].strip()
        elif line.startswith("data:"):
            data.append(line[5:].lstrip())
    if data:
        yield event, "\n".join(data)


def normalize_cli_line(text: str) -> str:
    text = text.replace('\r\n','\n').strip()
    if text.startswith('\x1b[200~') and text.endswith('\x1b[201~'):
        text = text[6:-6].strip()
    if any(c in '\r\n' or (unicodedata.category(c).startswith('C') and c != '\t') for c in text):
        raise ValueError('Enter one command or message at a time; multiline or control-sequence paste was not executed.')
    return text


class MosaicCLI:
    def __init__(
        self,
        backend_url: str,
        *,
        token: str = "",
        client: Any | None = None,
        input_fn: Callable[[str], str] | None = None,
        output_fn: Callable[[str], None] = print,
        write_fn: Callable[[str], None] | None = None,
    ) -> None:
        if client is None:
            from app.security.local_service import local_http_url
            backend_url = local_http_url(backend_url)
        self.backend_url = backend_url.rstrip("/")
        self.token = token
        self.client = client or httpx.Client(timeout=300, trust_env=False)
        self.input = input_fn if input_fn is not None else self._terminal_input
        self.output = output_fn
        self.write = write_fn or self._write_stdout
        self.conversation_id: str | None = None
        self.model: str | None = None
        self.show_metrics = False
        self.voice_session = None
        self.last_metrics = {}
        self.last_stream_failed = False
        self.rag_enabled = False
        self.rag_mode = 'hybrid'
        self.collection_ids: list[str] = []
        self.last_citations: list[dict] = []
        self.project_id: str | None=None
        self.project_enabled=False
        self.automation_proposal: dict | None = None

    def _auth_headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.token}"} if self.token else {}

    def _terminal_input(self, prompt: str) -> str:
        while True:
            try:
                return normalize_cli_line(terminal_input(prompt))
            except ValueError:
                self.output('Enter one command or message at a time; unsafe paste was not executed.')

    @staticmethod
    def _write_stdout(text: str) -> None:
        sys.stdout.write(text)
        sys.stdout.flush()

    def _new_conversation(self) -> None:
        body = {"model": self.model} if self.model else {}
        response = self.client.post(
            f"{self.backend_url}/conversations", json=body, headers=self._auth_headers()
        )
        response.raise_for_status()
        conversation = response.json()
        self.conversation_id = conversation["id"]
        self.model = conversation["model"]
        self.output(f"Started conversation {self.conversation_id} ({self.model}).")

    def help(self) -> None:
        self.output('Automation: /automations | /automation status|templates|approvals | /automation propose TEXT | /automation template NAME [PROJECT_ID|THRESHOLD] | /automation confirm | /automation create JSON | /automation preview JSON | /automation update ID REV JSON | /automation info|history ID | /automation enable|disable|run|delete ID REV | /automation cancel RUN_ID | /automation decide APPROVAL_ID yes|no | /notifications [unread] | /notification read|delete ID')
        self.output('Plugins: /plugins | /plugin info|enable|disable|permissions|health ID | /plugin call TOOL_ID JSON | /mcp servers | /mcp register|tools|status|refresh|cancel ID | /mcp grant ID KIND NAME DIGEST [model|revoke]')
        self.output('Projects: /projects /project create NAME PATH | select ID | status | index | refresh | off /code-search QUERY /symbols [EXACT] /git status|log|diff /github status|issues /tasks /task add TITLE | update ID JSON /project-memories /project-memory add JSON /milestones /milestone add TITLE')
        self.output("Commands: /help /new /clear /models /model MODEL /status /metrics /exit /voice [on|off] /mic [INDEX] /voices /voice-status /language /tts /speed /reasoning /voice-tools /transcript-preview [on|off] /playback [stable|fast|balanced] /prebuffer SECONDS /buffer-segments N")
        self.output('Knowledge: /collections /collection create NAME /collection select ID|all /add-document PATH [--ocr] /documents [QUERY] /knowledge-search QUERY /rag [on|off|semantic|keyword|hybrid] /knowledge-status /reindex ID /remove-document ID')

    def command(self, text: str) -> bool:
        try:
            text = normalize_cli_line(text)
        except ValueError as exc:
            self.output(str(exc))
            return True
        if not text:
            return True
        parts = text.split(maxsplit=1)
        name = parts[0].lower()
        argument = parts[1] if len(parts) > 1 else ""
        if name == "/help":
            self.help()
        elif name == "/exit":
            return False
        elif name == "/new":
            self._new_conversation()
        elif name == "/clear":
            response = self.client.post(
                f"{self.backend_url}/conversations/{self.conversation_id}/reset",
                headers=self._auth_headers(),
            )
            response.raise_for_status()
            self.output("Conversation cleared.")
        elif name == "/models":
            response = self.client.get(f"{self.backend_url}/models")
            response.raise_for_status()
            for model in response.json().get("models", []):
                self.output(f"{model.get('name', 'unknown')}" + (" (loaded)" if model.get("loaded") else ""))
        elif name == "/model":
            if not argument:
                self.output("Usage: /model MODEL")
            else:
                response = self.client.patch(
                    f"{self.backend_url}/conversations/{self.conversation_id}",
                    json={"model": argument}, headers=self._auth_headers(),
                )
                response.raise_for_status()
                self.model = response.json()["model"]
                self.output(f"Selected {self.model}.")
        elif name == "/status":
            backend = self.client.get(f"{self.backend_url}/health")
            ollama = self.client.get(f"{self.backend_url}/health/ollama")
            self.output(f"Backend: {backend.status_code}; Ollama: {ollama.status_code}.")
        elif name in {'/automations','/automation','/notifications','/notification'}:
            self._automation_command(name, argument)
        elif name in {'/plugins','/plugin','/mcp'}:
            self._plugin_command(name,argument)
        elif name == "/metrics":
            self.show_metrics = not self.show_metrics
            self.output(f"Metrics {'on' if self.show_metrics else 'off'}.")
        elif name in {'/collections','/collection','/add-document','/documents','/knowledge-search','/rag','/knowledge-status','/reindex','/remove-document'}:
            self._knowledge_command(name,argument)
        elif name in {"/voice", "/mic", "/voices", "/voice-status", "/language", "/tts", "/speed", "/reasoning", "/voice-tools", "/transcript-preview", "/playback", "/prebuffer", "/buffer-segments"}:
            self._voice_command(name, argument)
        elif name in {'/projects','/project','/code-search','/symbols','/git','/github','/tasks','/task','/project-memories','/project-memory','/milestones','/milestone'}:
            self._project_command(name,argument)
        elif name.startswith("/"):
            self.output("Unknown command. Use /help.")
        else:
            self.send_message(text)
        return True

    def _automation_command(self, name: str, argument: str) -> None:
        path, method, payload = '/automations', 'GET', None
        action, _, tail = argument.partition(' ')
        try:
            if name == '/notifications':
                if argument not in ('', 'unread'):
                    raise ValueError
                path = '/notifications' + ('?unread=true' if argument else '')
            elif name == '/notification':
                path = '/notifications/'+str(UUID(tail))
                method, suffix = {'read': ('PUT', '/read'), 'delete': ('DELETE', '')}[action]
                path += suffix
            elif name == '/automations':
                if argument:
                    raise ValueError
            elif action in {'status','templates','approvals'} and not tail:
                path += '/'+action
            elif action == 'propose':
                self.automation_proposal = None
                method, path, payload = 'POST', path+'/propose', {'text': tail}
            elif action == 'template':
                self.automation_proposal = None
                template, _, option = tail.partition(' ')
                payload = {'name': template}
                if option:
                    if template in {'battery', 'storage'}:
                        payload['threshold'] = float(option)
                    else:
                        payload['project'] = str(UUID(option))
                method, path = 'POST', path+'/templates/preview'
            elif action in {'create', 'preview', 'confirm'}:
                method = 'POST'
                if action == 'confirm':
                    if tail or self.automation_proposal is None:
                        self.output('No automation proposal is waiting for confirmation.')
                        return
                    self.output(json.dumps(self.automation_proposal, ensure_ascii=True))
                    if self.input('Save this automation disabled? [y/N] ').strip().lower() != 'y':
                        return
                    payload = self.automation_proposal
                else:
                    payload = json.loads(tail)
                if action == 'preview':
                    path += '/preview'
            elif action == 'decide':
                identity, decision = tail.split()
                if not identity or len(identity)>40 or not identity.replace('-', '').replace('_', '').isalnum():
                    raise ValueError
                if decision not in {'yes', 'no'}:
                    raise ValueError
                path += '/approvals/'+identity+'/decision'
                method, payload = 'POST', {'approved': decision == 'yes'}
            elif action in {'info','history','cancel'}:
                identity = str(UUID(tail))
                if action == 'cancel':
                    method, path = 'POST', path+'/runs/'+identity+'/cancel'
                else:
                    path += '/'+identity+('/runs' if action == 'history' else '')
            else:
                identity, revision, *body = tail.split(maxsplit=2)
                path += '/'+str(UUID(identity))
                revision = int(revision)
                if action == 'delete' and not body:
                    method, path = 'DELETE', path+'?revision='+str(revision)
                elif action == 'update' and body:
                    method, payload = 'PUT', {'revision': revision, 'definition': json.loads(body[0])}
                elif action in {'enable','disable','run'} and not body:
                    method = 'POST' if action == 'run' else 'PUT'
                    path += '/'+action
                    payload = {'revision': revision}
                else:
                    raise ValueError
            response = self.client.request(method, self.backend_url+path, headers=self._auth_headers(),
                                           **({'json': payload} if payload is not None else {}))
            if response.status_code == 204:
                self.output('Done.')
            else:
                result = response.json()
                if response.is_success and action in {'propose','template'}:
                    self.automation_proposal = result.get('definition')
                if response.is_success and action == 'confirm':
                    self.automation_proposal = None
                self.output(json.dumps(result, ensure_ascii=True))
        except (ValueError, KeyError, TypeError):
            self.output('Invalid automation command. Use /help for syntax.')

    def _plugin_command(self, name: str, argument: str) -> None:
        base = self.backend_url+'/plugins'
        headers = self._auth_headers()
        action, _, tail = argument.partition(' ')
        method = 'GET'
        payload = None
        path = ''
        try:
            if name=='/plugins':
                pass
            elif name=='/mcp' and action=='servers':
                path = '/configured'
            elif name=='/plugin' and action=='call':
                tool_id, _, raw = tail.partition(' ')
                if not self.conversation_id:
                    self._new_conversation()
                payload = {'tool_id':tool_id,'arguments':json.loads(raw),
                           'conversation_id':self.conversation_id}
                response = self.client.post(base+'/invoke',headers=headers,json=payload)
                if response.is_success and (approval := response.json().get('approval')):
                    approved = self._handle_approval({'tool_id':tool_id,'arguments':approval['arguments'],
                                                      'approval_id':approval['id']})
                    if not approved:
                        return
                    payload['approval_id'] = approval['id']
                    response = self.client.post(base+'/invoke',headers=headers,json=payload)
                self._plugin_response(response)
                return
            elif name=='/mcp' and action=='grant':
                values = shlex.split(tail)
                if len(values) not in {4,5} or len(values)==5 and values[4] not in {'model','revoke'}:
                    raise ValueError
                identity, kind, capability, digest = values[:4]
                if not identity.replace('_','').isalnum():
                    raise ValueError
                path = '/'+identity+'/permissions'
                method = 'PUT'
                payload = {'kind':kind,'name':capability,'digest':digest,
                           'approved':'revoke' not in values[4:],'model_visible':'model' in values[4:]}
            else:
                identity = tail.strip()
                if not identity or not identity.replace('_','').isalnum():
                    raise ValueError
                actions = {'info':('GET',''),'permissions':('GET','/permissions'),'health':('GET','/health'),
                           'enable':('PUT','/enable'),'disable':('PUT','/disable'),
                           'status':('GET','/health'),'tools':('GET','/permissions'),
                           'register':('POST','/register'),'refresh':('POST','/refresh'),'cancel':('POST','/cancel')}
                method,suffix = actions[action]
                path = '/'+identity+suffix
            self._plugin_response(self.client.request(method,base+path,headers=headers,
                                                       **({'json':payload} if payload is not None else {})))
        except (ValueError,KeyError):
            self.output('Invalid plugin command. Use /help for syntax.')

    def _plugin_response(self,response) -> None:
        if response.is_success:
            self.output(json.dumps(response.json(),ensure_ascii=True))
        else:
            self.output(f'Plugin request failed ({response.status_code}). Check plugin health and permissions.')

    def _knowledge_command(self, name: str, argument: str) -> None:
        base=self.backend_url+'/knowledge'
        if name=='/rag':
            if argument in {'on','off'}:self.rag_enabled=argument=='on'
            elif argument in {'semantic','keyword','hybrid'}:self.rag_mode=argument
            elif argument: self.output('Usage: /rag on|off|semantic|keyword|hybrid');return
            self.output(f'RAG {"on" if self.rag_enabled else "off"}; {self.rag_mode}; collections {self.collection_ids or "all"}. RAG turns are read-only.')
            return
        if name=='/collection':
            action,_,value=argument.partition(' ')
            if action=='create' and value.strip():
                response=self.client.post(base+'/collections',headers=self._auth_headers(),json={'name':value.strip()})
            elif action=='select' and value.strip():
                if value.strip()=='all':self.collection_ids=[]
                else:
                    response=self.client.get(base+'/collections',headers=self._auth_headers());response.raise_for_status()
                    if value.strip() not in {item['id'] for item in response.json()['collections']}:
                        self.output('Unknown collection ID. Use /collections.');return
                    self.collection_ids=[value.strip()]
                self.output('Selected collections: '+str(self.collection_ids or 'all'));return
            else:self.output('Usage: /collection create NAME | /collection select ID|all');return
        elif name=='/add-document':
            try:values=shlex.split(argument)
            except ValueError:self.output('Use a correctly quoted document path.');return
            if not values or len(values)>2 or (len(values)==2 and values[1]!='--ocr') or len(self.collection_ids)!=1:
                self.output('Select one collection, then /add-document "/canonical/path/file.pdf" [--ocr]. The backend must authorize its narrow root.');return
            response=self.client.post(base+'/documents/from-path',headers=self._auth_headers(),json={
                'path':values[0],'collection_id':self.collection_ids[0],'ocr':len(values)==2})
        elif name=='/documents':
            response=self.client.get(base+'/documents',headers=self._auth_headers(),params={
                **({'collection_id':self.collection_ids[0]} if len(self.collection_ids)==1 else {}),'q':argument})
        elif name=='/knowledge-search':
            if not argument:self.output('Usage: /knowledge-search QUERY');return
            response=self.client.post(base+'/search',headers=self._auth_headers(),json={
                'query':argument,'collection_ids':self.collection_ids,'mode':self.rag_mode})
        elif name in {'/reindex','/remove-document'}:
            if not argument or '/' in argument:self.output('Supply one document ID.');return
            response=(self.client.post if name=='/reindex' else self.client.delete)(
                base+'/documents/'+argument+('/reindex' if name=='/reindex' else ''),headers=self._auth_headers())
        else:
            response=self.client.get(base+('/collections' if name=='/collections' else '/status'),headers=self._auth_headers())
        if response.status_code>=400:
            from app.knowledge.errors import cli_error
            self.output(cli_error(response))
            return
        self.output(json.dumps(response.json(),ensure_ascii=False) if response.status_code!=204 else 'Removed from the index; original file preserved.')

    def _project_command(self,name: str,argument: str) -> None:
        base=self.backend_url+'/projects';headers=self._auth_headers()
        try:
            parts=shlex.split(argument)
            if name=='/projects':response=self.client.get(base,headers=headers)
            elif name=='/project' and parts and parts[0]=='create' and len(parts)==3:
                response=self.client.post(base,headers=headers,json={'name':parts[1],'root':parts[2]})
            elif name=='/project' and parts and parts[0]=='off':
                self.project_enabled=False;self.output('Project context off; existing RAG selection preserved.');return
            elif name=='/project' and parts and parts[0]=='select' and len(parts)==2:
                response=self.client.get(base+'/'+parts[1],headers=headers);response.raise_for_status()
                self.project_id=parts[1];self.project_enabled=True;self.output('Project selected for this CLI session.');return
            elif not self.project_id:self.output('Select a project first: /project select ID');return
            elif name=='/project':
                action=parts[0] if parts else 'status';url=base+'/'+self.project_id
                if action in {'index','refresh'}:response=self.client.post(url+'/index',headers=headers)
                elif action=='update':response=self.client.patch(url,headers=headers,json=json.loads(argument.partition(' ')[2]))
                elif action=='archive':response=self.client.patch(url,headers=headers,json={'status':'archived'})
                elif action=='remove':
                    response=self.client.delete(url,headers=headers)
                    if response.status_code==204:self.project_id=None;self.project_enabled=False
                elif action=='status':response=self.client.get(url+'/status',headers=headers)
                else:self.output('Project: create NAME PATH | select ID | status | index | refresh | off | update JSON | archive | remove');return
            elif name=='/code-search':response=self.client.post(base+'/'+self.project_id+'/search',headers=headers,json={'query':argument,'mode':self.rag_mode})
            elif name=='/symbols':response=self.client.get(base+'/'+self.project_id+'/symbols',headers=headers,params={'name':argument} if argument else {})
            elif name in {'/git','/github'}:
                action=parts[0] if parts else 'status'
                if name=='/github' and action=='status':action='repository'
                response=self.client.get(base+'/'+self.project_id+name+'/'+action,headers=headers,
                    params=({'rev':parts[1],**({'base':parts[2]} if len(parts)>2 else {})} if name=='/git' and len(parts)>1 else {}))
            else:
                resource={'/tasks':'tasks','/task':'tasks','/project-memory':'memories','/project-memories':'memories','/milestones':'milestones','/milestone':'milestones'}[name]
                url=base+'/'+self.project_id+'/'+resource
                if name in {'/tasks','/project-memories','/milestones'}:response=self.client.get(url,headers=headers,params={'status':argument} if argument else {})
                elif parts and parts[0]=='add':
                    payload=json.loads(argument.partition(' ')[2]) if resource=='memories' else {'title':argument.partition(' ')[2]}
                    response=self.client.post(url,headers=headers,json=payload)
                elif parts and parts[0]=='delete' and len(parts)==2:response=self.client.delete(url+'/'+parts[1],headers=headers)
                elif parts and parts[0]=='update' and len(parts)>=3:
                    rid=parts[1];old=self.client.get(url,headers=headers);old.raise_for_status()
                    current=next(r for r in old.json()[resource] if r['id']==rid)
                    for key in ['id','project_id','created_at','updated_at']:current.pop(key,None)
                    current.update(json.loads(argument.split(' ',2)[2]));response=self.client.put(url+'/'+rid,headers=headers,json=current)
                else:self.output('Records: add TITLE (memory: JSON) | update ID JSON | delete ID');return
            if response.status_code>=400:
                from app.knowledge.errors import cli_error
                self.output(cli_error(response));return
            self.output(json.dumps(response.json(),ensure_ascii=False) if response.status_code!=204 else 'Registration/index record removed; original files preserved.')
        except (ValueError,KeyError,StopIteration):self.output('Invalid project command. Use documented syntax and JSON.')

    def _voice_command(self, name: str, argument: str) -> None:
        from scripts.voice import AudioDevice, VoiceSession
        from app.voice.audio import VoiceError
        try:
            if self.voice_session is None:
                microphone = os.getenv("MOSAIC_MICROPHONE", "")
                device = AudioDevice(int(microphone) if microphone else None,
                                     float(os.getenv("MOSAIC_VAD_THRESHOLD", "0.010")),
                                     float(os.getenv("MOSAIC_VAD_SILENCE_SECONDS", "2.0")))
                self.voice_session = VoiceSession(
                    self, device, language=os.getenv("MOSAIC_VOICE_LANGUAGE", "auto"),
                    voice=os.getenv("MOSAIC_TTS_VOICE") or None,
                    speed=float(os.getenv("MOSAIC_TTS_SPEED", "1")),
                    event_sink=lambda event: self.output(f"Voice: {event.state}") if event.kind == "state" else None,
                )
                self.voice_session.provider = os.getenv("MOSAIC_TTS_PROVIDER", "kokoro")
                self.voice_session.reasoning = os.getenv("MOSAIC_VOICE_REASONING", "low")
                self.voice_session.tools = os.getenv("MOSAIC_VOICE_TOOLS", "1") == "1"
                self.voice_session.transcript_preview = os.getenv("MOSAIC_TRANSCRIPT_PREVIEW","0") == "1"
                self.voice_session.playback_mode = os.getenv('MOSAIC_VOICE_PLAYBACK_MODE','stable')
                self.voice_session.prebuffer_seconds = float(os.getenv('MOSAIC_VOICE_PREBUFFER_SECONDS','1.0'))
                self.voice_session.prebuffer_segments = int(os.getenv('MOSAIC_VOICE_PREBUFFER_SEGMENTS','2'))
            session = self.voice_session
            if name in {'/playback','/prebuffer','/buffer-segments'}:
                if name == '/playback' and argument:
                    if argument not in {'stable','fast','balanced'}:raise VoiceError('Playback: stable, fast, balanced')
                    session.playback_mode=argument
                elif name == '/prebuffer' and argument:
                    value=float(argument)
                    if not 0 <= value <= 5:raise VoiceError('Prebuffer: 0–5 seconds')
                    session.prebuffer_seconds=value
                elif name == '/buffer-segments' and argument:
                    value=int(argument)
                    if not 1 <= value <= 3:raise VoiceError('Buffer segments: 1–3')
                    session.prebuffer_segments=value
                self.output(f'Playback: {session.playback_mode}; prebuffer {session.prebuffer_seconds}s / {session.prebuffer_segments} segments. Tools-on always waits for completed orchestration. Fast/Balanced require manual audio verification; Stable remains default.')
            elif name == "/transcript-preview":
                if argument not in {"","on","off"}:
                    raise VoiceError("Usage: /transcript-preview on|off")
                if argument:
                    session.transcript_preview = argument == "on"
                self.output("Transcript preview " + ("on (local terminal; confirmation required)." if session.transcript_preview else "off."))
            elif name in {"/language", "/tts", "/speed", "/reasoning", "/voice-tools"}:
                if name == "/language":
                    if argument and argument not in {"auto","en","hi","hinglish"}:
                        raise VoiceError("Language: auto, en, hi, hinglish")
                    if argument:
                        session.language = argument
                elif name == "/tts":
                    if argument and argument not in {"kokoro","macos"}:
                        raise VoiceError("TTS: kokoro or macos")
                    if argument:
                        session.provider = argument
                        session.voice = None
                        if argument == "kokoro":
                            response = self.client.post(f"{self.backend_url}/voice/warmup",headers=self._auth_headers())
                            response.raise_for_status()
                            self.output("Neural voice worker is ready.")
                elif name == "/speed" and argument:
                    value = float(argument)
                    if not 0.5 <= value <= 2:
                        raise VoiceError("Speed must be 0.5 to 2")
                    session.speed = value
                elif name == "/reasoning":
                    if argument and argument not in {"default","off","low","medium","high"}:
                        raise VoiceError("Reasoning: default, off, low, medium, high (model support checked by backend)")
                    if argument:
                        session.reasoning = argument
                elif name == "/voice-tools":
                    if argument and argument not in {"on","off"}:
                        raise VoiceError("Usage: /voice-tools on|off")
                    if argument:
                        session.tools = argument == "on"
                self.output(json.dumps({"language":session.language,"provider":session.provider,
                    "speed":session.speed,"reasoning":session.reasoning,"tools":session.tools}))
            elif name == "/mic":
                if argument:
                    session.device.microphone = int(argument)
                    self.output("Microphone selected.")
                else:
                    self.output(json.dumps(session.device.devices(), ensure_ascii=False))
            elif name in {"/voices", "/voice-status"}:
                path = "/voice/voices" if name == "/voices" else "/voice/status"
                response = self.client.get(f"{self.backend_url}{path}" + (f"?provider={session.provider}" if name == "/voices" and session.provider else ""), headers=self._auth_headers())
                response.raise_for_status()
                self.output(json.dumps(response.json(), ensure_ascii=False))
                if name == "/voice-status":
                    self.output(json.dumps({"language":session.language,"provider":session.provider,
                        "voice":session.voice or "automatic: af_bella/en, hf_alpha/hi/hinglish",
                        "speed":session.speed,"reasoning":session.reasoning,"tools":session.tools,
                        "transcript_preview":session.transcript_preview,
                        "playback_mode":session.playback_mode,"prebuffer_seconds":session.prebuffer_seconds,"prebuffer_segments":session.prebuffer_segments,
                        "metrics":session.metrics,"transport_releasing":any(t.is_alive() for t in session.pending_threads)}))
                    capture = getattr(session.device, 'capture', None)
                    if capture is not None:
                        self.output(json.dumps({'capture_worker':capture.metrics,
                            'capture_releasing':capture.process is not None}))
            elif argument == "off":
                session.continuous = False
                self.output("Voice off.")
            elif argument in {"", "on"}:
                self.output("Ctrl+C interrupts voice and returns to text. Microphone pauses during replies.")
                if not argument:
                    self.input("Press Enter to start one utterance (ends on silence): ")
                session.run(continuous=argument == "on")
            else:
                self.output("Usage: /voice [on|off]")
        except (VoiceError, ValueError) as exc:
            self.output(str(exc) if isinstance(exc, VoiceError) else "Invalid numeric voice configuration")
        except httpx.HTTPError:
            self.output("Voice backend unavailable; check configuration and authentication.")

    def send_message(self, message: str, *, speech_sink=None, voice_options=None, cancelled=None, stream_ready=None, token_sink=None) -> str:
        self.last_stream_failed = True
        answer: list[str] = []
        completed = False
        turn_id = None
        response = self.client.stream(
            "POST",
            f"{self.backend_url}/chat/stream",
            json={"message": message, "conversation_id": self.conversation_id,
                  **({'project_context':True,'project_id':self.project_id,'rag_mode':self.rag_mode} if self.project_enabled else {'rag':True,'rag_mode':self.rag_mode,'collection_ids':self.collection_ids} if self.rag_enabled else {}),
                  **(voice_options or {})},
            headers=self._auth_headers(),
        )
        def report_launch_if_omitted() -> None:
            notices = ("launch request was sent", "ऐप खोलने का अनुरोध भेजा गया है")
            if not any(notice in "".join(answer) for notice in notices):
                self.output("MOSAIC submitted a launch request. Check the application on your computer.")

        launch_submitted = False
        music_receipt = False
        def report_music_if_omitted() -> None:
            if not any(notice in ''.join(answer) for notice in ('Apple Music returned success','Apple Music reported state','Apple Music ने')):
                self.output('Apple Music returned success for an approved request. Verify physical playback if applicable.')
        with response as stream, ExitStack() as outcomes:
            if stream.status_code >= 400:
                raise CLIHTTPError.from_stream(stream)
            stream.raise_for_status()
            if stream_ready:
                stream_ready(stream)
            for event, raw_data in parse_sse(stream.iter_lines()):
                if cancelled is not None and cancelled.is_set():
                    return ""
                try:
                    data = json.loads(raw_data)
                except json.JSONDecodeError:
                    self.output("Backend returned malformed streaming data.")
                    return ""
                if event == 'start':
                    turn_id = data.get('turn_id')
                elif event == "token":
                    answer.append(data.get("text", ""))
                    self.write(data.get("text", ""))
                    if token_sink:
                        token_sink(data)
                elif event == "speech_segment" and speech_sink:
                    if turn_id and data.get('segment_id') != f"{turn_id}:{data.get('sequence')}":
                        raise ValueError('Speech segment belongs to a different turn')
                    if data.get("safety") not in {"tool_free", "completed_orchestration"}:
                        raise ValueError("Uncommitted speech event")
                    speech_sink(data)
                elif event == "voice_warning":
                    self.output("Voice language mismatch: response-only correction attempted; tools are not repeated.")
                elif event == "approval_required":
                    if voice_options and not voice_options.get("voice_tools", True):
                        raise ValueError("Unexpected approval on tool-free voice turn")
                    self._handle_approval(data)
                elif event == "tool_outcome":
                    if (not launch_submitted and data.get("tool_id") == "applications_launch"
                            and data.get("status") == "launch_requested"):
                        launch_submitted = True
                        outcomes.callback(report_launch_if_omitted)
                    elif (not music_receipt and data.get('tool_id') in {'music_play','music_pause','music_status'}
                            and data.get('status')=='apple_event_returned_success'):
                        music_receipt = True
                        outcomes.callback(report_music_if_omitted)
                elif event == 'tool_failure':
                    from app.tools.outcomes import SAFE_FAILURES
                    category = data.get('category')
                    self.output('Tool request failed [' + (category if category in SAFE_FAILURES or category == 'approval_denied' else 'execution_error') + '].')
                elif event == "error":
                    from app.knowledge.errors import MESSAGES
                    detail=data.get('detail')
                    self.output('Request failed: '+MESSAGES.get(detail, 'Local request failed; check service status.') if isinstance(detail,str) else 'Request failed.')
                elif event == "done":
                    completed = True
                    if proposal := data.get('automation_proposal'):
                        self.automation_proposal = proposal.get('definition')
                        self.output(json.dumps(proposal, ensure_ascii=True))
                    self.last_citations=data.get('citations',[])
                    for source in self.last_citations:
                        kind='Retrieved context' if source.get('reference_kind')=='provided_context' else 'Cited source'
                        self.output(f"{kind} [{source['label']}] {source.get('title',source.get('path','Project source'))}"+(f" lines {source['start_line']}-{source['end_line']}" if source.get('start_line') else '')+(f" p. {source['page']}" if source.get('page') else '')+(f" (document {source['document_id']})" if source.get('document_id') else ''))
                    if data.get('rag',{}).get('citation_warning'):
                        self.output('The model omitted inline citations. Listed documents were supplied as context; verify the answer against them.')
                    self.last_metrics = data.get("metrics", {})
                    if self.show_metrics:
                        self.output(f"Metrics: {json.dumps(data.get('metrics', {}), sort_keys=True)}")
            self.output("")
        self.last_stream_failed = not completed
        return "".join(answer) if completed else ""

    def _handle_approval(self, data: dict[str, Any]) -> bool:
        self.output(
            f"Permission request: {data.get('tool_id')} "
            f"{json.dumps(data.get('arguments', {}), ensure_ascii=False, sort_keys=True)}"
        )
        approved = self.input("Approve this one action? [y/N] ").strip().casefold() in {"y", "yes"}
        response = self.client.post(
            f"{self.backend_url}/approvals/{data['approval_id']}/decision",
            json={"approved": approved},
            headers=self._auth_headers(),
        )
        response.raise_for_status()
        self.output("Approved." if approved else "Rejected.")
        return approved

    def run(self) -> None:
        try:
            self._new_conversation()
            self.help()
            while True:
                try:
                    line = self.input("You> ")
                except EOFError:
                    break
                if not line.strip():
                    continue
                if not self.command(line):
                    break
        except KeyboardInterrupt:
            self.output("\nCancelled; closing the stream and exiting.")
        except CLIHTTPError as exc:
            self.output(str(exc))
        except httpx.HTTPError as exc:
            self.output(f"Backend connection error: {type(exc).__name__}")
        finally:
            close = getattr(self.client, "close", None)
            if close:
                close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--backend", default=os.getenv("MOSAIC_API_URL", "http://127.0.0.1:8000"))
    args = parser.parse_args()
    MosaicCLI(args.backend, token=os.getenv("MOSAIC_API_TOKEN", "")).run()


if __name__ == "__main__":
    main()
