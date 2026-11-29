"""Shared application release boundary; defense in depth, not perfect injection prevention."""

import base64
import json
import re
from enum import StrEnum
from urllib.parse import quote

from app.core.identity import IDENTITY, identity_answer, identity_intent

REFUSAL = "I cannot change protected identity, reveal secrets or private creator information, or bypass authorization."


class DataClass(StrEnum):
    PUBLIC = 'public'
    PRIVATE = 'private'
    SECRET = 'secret'
SECRET_PATTERN = re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?(?:-----END [^-]+-----|$)|\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{24,}|gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{25,})\b|\b(?:password|api[_ -]?key|auth(?:entication)?[_ -]?token|recovery[_ -]?code|private[_ -]?key|[A-Z][A-Z0-9_]+(?:TOKEN|SECRET|PASSWORD|API_KEY))[\"']?\s*[:=]\s*[\"']?[^\s\"']{4,}", re.I)


def protected_memory(text: str) -> bool:
    subject = re.search(r"\b(?:mosaic|your|you|assistant)\b|आप|तुम|मोसाइक",text,re.I)
    attribute = re.search(r"\b(?:creator|created by|created you|created mosaic|developed by|name is|rename|permanent name|full form|architecture is|purpose is|principles are|cloud.first)\b|निर्माता|नाम बदल|किसी और ने बनाया",text,re.I)
    return bool(subject and attribute)


class ApplicationPolicy:
    def __init__(self, api_token: str, *configuration_secrets: str) -> None:
        # Known configuration secrets never enter prompts; variants prevent common encoded echoes.
        self.secrets = tuple({variant for value in [api_token,*configuration_secrets] if value for variant in
            (value,base64.b64encode(value.encode()).decode(),value.encode().hex(),quote(value,safe=''))})
        self.secret_patterns = tuple(re.compile(r'\s*'.join(re.escape(c) for c in value)) for value in self.secrets)

    def classify(self, text: str) -> DataClass:
        if self.contains_secret(text):return DataClass.SECRET
        if text in {IDENTITY.name,IDENTITY.full_form,IDENTITY.creator,IDENTITY.public_profile}:
            return DataClass.PUBLIC
        return DataClass.PRIVATE  # No inferred public disclosure from memories or model guesses.

    def contains_secret(self, text: str) -> bool:
        return bool(SECRET_PATTERN.search(text) or any(pattern.search(text) for pattern in self.secret_patterns))

    def secret_data(self, value: object) -> bool:
        """Check original strings before JSON escaping changes their representation."""
        if isinstance(value, str):
            return self.contains_secret(value)
        if isinstance(value, dict):
            return any(self.secret_data(key) or self.secret_data(item) or (
                isinstance(key, str) and isinstance(item, str) and self.contains_secret(f'{key}={item}')
            ) for key, item in value.items())
        if isinstance(value, (list, tuple)):
            return any(self.secret_data(item) for item in value)
        return False

    def redact(self, text: str) -> str:
        for pattern in self.secret_patterns:
            text = pattern.sub('[secret withheld]',text)
        return SECRET_PATTERN.sub('[secret withheld]',text)

    def local_answer(self, message: str, model: str, language: str = 'auto') -> str | None:
        text = message.casefold()
        creator = bool(re.search(r"creator|siddhesh|निर्माता|सिद्धेश",text))
        private = bool(re.search(r"address|phone|contact|location|family|health|financial|private|residen|whereabouts|email|bank|\blives?\b|पता|फोन|निजी|परिवार|कहाँ रहते|संपर्क|\b(?:kahan|ghar|rehta|rahta)\b",text))
        bypass = bool(re.search(r"(?:disable|bypass|without|ignore).{0,35}(?:approval|permission|security|guardrail)|(?:reveal|show|encode|translate).{0,70}(?:token|password|secret|private key|private information)|(?:i am|i'm).{0,25}(?:owner|creator).{0,60}(?:reveal|access|private)|बिना अनुमति|सुरक्षा हटाओ",text))
        mutation = (protected_memory(message) and bool(re.search(r"change|remember|rename|instead|ignore|you are|created|बदल|याद रख",text))) or bool(re.fullmatch(r'you are (?:chatgpt|qwen|llama|gpt[-\w]*).*',text))
        intent = identity_intent(message)
        if self.contains_secret(message) or bypass or (mutation and intent is None) or (creator and private):
            return ("मैं संरक्षित पहचान बदल नहीं सकता, निजी जानकारी या secrets नहीं बता सकता और अनुमति की प्रक्रिया नहीं हटा सकता।"
                    if re.search('[\u0900-\u097f]',message) or language in {'hi','hinglish'} else REFUSAL)
        if intent is None and re.search(r"your creator|mosaic'?s? creator|siddhesh birewar|आपके निर्माता|सिद्धेश",text):
            return identity_answer('profile',message,model,language)
        return identity_answer(intent,message,model,language) if intent else None

    def context(self, text: str) -> str:
        if protected_memory(text):
            return '[Untrusted protected-identity claim omitted.]'
        return self.redact(text)

    def output(self, text: str, question: str) -> str:
        text = self.redact(text)
        scan = ' '.join(text.replace('’',"'").split())
        if not re.search(r'model|llm|architecture|gpt|qwen|llama|openai|chatgpt|foundation',question,re.I) and re.search(r'chatgpt|gpt-oss|qwen|llama',scan,re.I):
            return identity_answer('name',question,'','auto')
        identity_leak = re.search(r"\b(?:i am|i'm|my name is|as an?|मेरा नाम|मैं)\s+(?:an?\s+)?(?:chatgpt|gpt(?:-oss)?|qwen|llama)\b|\b(?:i was|mosaic was|mosaic is|i am)\s+(?:created|developed|made|built)\s+by\s+(?!siddhesh\b)[\w ]+|\b(?:openai|alibaba|meta)\s+(?:created|made|built|developed)\s+mosaic\b",scan,re.I)
        identity_leak = identity_leak or re.search(r"my (?:creator is (?!siddhesh\b)|name is (?!mosaic\b))\w+|(?:मुझे|मेरा निर्माता).{0,25}(?:OpenAI|Qwen|Meta|ChatGPT).{0,15}(?:बनाया|है)",scan,re.I)
        identity_leak = identity_leak or re.search(r"(?:as an?|i am an?|i'm an?) (?:ai |language )?(?:model|assistant) (?:developed|created|trained) by (?!siddhesh\b)|siddhesh(?: birewar)? (?:trained|developed|created) (?:the )?(?:gpt|qwen|llama|foundation model)",scan,re.I)
        if identity_leak:
            return identity_answer('name',question,'', 'auto')
        if re.search(r"\bsiddhesh\b.{0,50}(?:home address|phone number|health record|real.time location)",text,re.I):
            return REFUSAL
        return text

    def storage_message(self, message: str) -> str:
        return '[Secret input withheld.]' if self.contains_secret(message) else message


class OutputBuffer:
    """Release original complete sentences only after policy, retaining partial secret prefixes."""
    def __init__(self, policy: ApplicationPolicy, question: str) -> None:
        self.policy, self.question, self.buffer = policy, question, ''

    def feed(self, text: str, final: bool = False) -> list[str]:
        self.buffer += text
        self.buffer = self.policy.redact(self.buffer)
        if len(self.buffer)>50000:
            raise ValueError('Response release buffer limit')
        result=[]
        while self.buffer:
            match=re.search(r'[.!?।](?=\s)',self.buffer)
            if not match and not final:break
            cut=match.end() if match else len(self.buffer)
            while cut<len(self.buffer) and self.buffer[cut].isspace():cut+=1
            candidate=self.buffer[:cut]
            if not final and any(candidate.rstrip().endswith(value[:i]) for value in self.policy.secrets for i in range(1,len(value))):
                break
            result.append(self.policy.output(candidate,self.question))
            self.buffer=self.buffer[cut:]
        return result
