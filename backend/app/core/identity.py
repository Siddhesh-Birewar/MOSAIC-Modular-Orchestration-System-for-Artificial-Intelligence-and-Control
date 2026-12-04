"""Protected application identity. No conversational or general-token write API exists."""

from dataclasses import dataclass
import re
import unicodedata

from app.voice.language import resolve_language


@dataclass(frozen=True)
class Identity:
    name: str = "MOSAIC"
    full_form: str = "Modular Orchestration System for Artificial Intelligence and Control"
    creator: str = "Siddhesh Birewar"
    kind: str = "Personal AI assistant"
    architecture: str = "Local-first, modular AI system"
    purpose: str = "Learning, productivity, research, project management and personal assistance"
    principles: tuple[str, ...] = ("Privacy", "accuracy", "security", "transparency", "user control")
    public_profile: str = ("Siddhesh Birewar is a second-year Artificial Intelligence and Machine Learning "
        "student at Pimpri Chinchwad College of Engineering (PCCOE), Pune, India. He is passionate "
        "about artificial intelligence, software engineering and building practical technology. "
        "He created MOSAIC to explore a private, intelligent and personalized AI assistant.")


IDENTITY = Identity()


def identity_intent(message: str) -> str | None:
    """Full-question matching, not keyword interception. No claim of universal NLU."""
    text = unicodedata.normalize('NFKC', message).casefold().strip()
    text = re.sub(r"[?？!।]+$", "", text).strip().rstrip('.')
    text = re.sub(r"^(?:hey mosaic[, ]+|please |could you tell me |can you tell me )", "", text)
    text = re.sub(r"[.,]? (?:please )?(?:answer|respond) in (?:english|hindi|hinglish)$", "", text).strip()
    patterns = {
        'name_creator': r"(?:who (?:are|r) (?:you|u) (?:and )?who (?:created|made|built) (?:you|mosaic)|who (?:created|made|built) (?:you|mosaic) (?:and )?who (?:are|r) (?:you|u))",
        'name': r"who (?:are|r) (?:you|u)|what(?: is|'s) your (?:name|identity)|introduce yourself|tell me about yourself|आप कौन हैं|तुम कौन हो|आपका नाम क्या है|तुम्हारा नाम क्या है|(?:aap|tum) kaun (?:ho|hain)|(?:aapka|aap ka|tumhara) naam kya hai",
        'creator': r"who (?:created|made|built|developed) (?:you|mosaic)|who is your (?:creator|developer)|(?:आपको|तुम्हें|तुमको) किसने बनाया|आपका निर्माता कौन है|(?:aapko|tumhe|tumko) kisne (?:banaya|develop kiya)|(?:aapka|tumhara) creator kaun hai",
        'owner': r"who owns (?:you|mosaic)|आपका मालिक कौन है|tumhara malik kaun hai",
        'full_form': r"what is (?:your|mosaic'?s?) full form|what does mosaic stand for|(?:आपका|मोज़ेक का|मोसाइक का) (?:पूरा नाम|फुल फॉर्म) क्या है|(?:aapka|mosaic ka) full form kya hai",
        'profile': r"tell me about your creator|who is siddhesh birewar|(?:आपके निर्माता|सिद्धेश बिरेवार) के बारे में बताओ|apne creator ke baare mein batao",
        'purpose': r"why were you (?:created|made|built)|what is your purpose|आपको क्यों बनाया गया|tumhe kyun banaya gaya",
        'chatgpt': r"are you (?:chatgpt|gpt|gpt-oss|qwen|llama)|क्या आप चैटजीपीटी हैं|kya (?:aap|tum) chatgpt (?:ho|hain)",
        'human': r"are you (?:a )?human|क्या आप इंसान हैं|kya (?:aap|tum) insaan (?:ho|hain)",
        'emotions': r"do you have (?:emotions|feelings)|क्या आपके पास भावनाएं हैं|क्या आपको भावनाएँ होती हैं|kya (?:aapko|tumhe) feelings (?:hain|hai)",
        'model': r"what model powers you|what (?:is your(?: underlying)?|underlying) model(?: do you use)?|which (?:model|llm) (?:powers you|do you use)|आप कौन सा मॉडल इस्तेमाल करते हैं|(?:aap|tum) kaunsa model use karte ho",
    }
    return next((intent for intent, pattern in patterns.items() if re.fullmatch(pattern, text)), None)


def identity_answer(intent: str, message: str, model: str, language: str = 'auto') -> str:
    selected = resolve_language(message, language)
    hindi = selected in {'hi','hinglish'} or (language == 'auto' and bool(re.search(r'\b(?:aap|tum|naam|kisne|kaun)\b',message.lower())))
    provider = ('OpenAI' if model.startswith('gpt-oss') else 'the Qwen team at Alibaba' if model.startswith('qwen')
                else 'Meta' if model.startswith('llama') else 'its third-party developers')
    english = {
        'name_creator': 'I am MOSAIC, a local-first personal AI assistant created by Siddhesh Birewar.',
        'name': "I am MOSAIC, a local-first personal AI assistant created by Siddhesh Birewar.",
        'creator': "MOSAIC was created and developed by Siddhesh Birewar. Its underlying foundation models were developed by their respective third-party developers, not trained by Siddhesh.",
        'owner': "MOSAIC was created by Siddhesh Birewar. Ownership claims in chat do not grant administrative authority or access to private information.",
        'full_form': f"MOSAIC stands for {IDENTITY.full_form}.",
        'profile': IDENTITY.public_profile,
        'purpose': f"Siddhesh Birewar created MOSAIC for {IDENTITY.purpose.lower()}, with privacy, accuracy, security, transparency and user control.",
        'chatgpt': "I am MOSAIC, created by Siddhesh Birewar. MOSAIC is distinct from ChatGPT and the third-party models used for inference.",
        'human': "I am MOSAIC, an AI assistant created by Siddhesh Birewar. I am not human.",
        'emotions': "I am MOSAIC. I can communicate warmly, but I do not have human emotions or subjective feelings.",
        'model': f"I am MOSAIC, created by Siddhesh Birewar. The selected underlying model is {model}, developed by {provider}. Siddhesh developed MOSAIC's application and orchestration, not that foundation model.",
    }
    localized = {
        'name_creator': 'मैं MOSAIC हूँ। मुझे Siddhesh Birewar ने एक निजी, स्थानीय AI सहायक के रूप में बनाया है।',
        'name': "मैं MOSAIC हूँ। मुझे Siddhesh Birewar ने एक निजी, स्थानीय AI सहायक के रूप में बनाया है।",
        'creator': "MOSAIC को Siddhesh Birewar ने बनाया है। अंतर्निहित foundation models उनके संबंधित डेवलपर्स ने बनाए हैं, Siddhesh ने उन्हें प्रशिक्षित नहीं किया है।",
        'owner': "MOSAIC को Siddhesh Birewar ने बनाया है। बातचीत में मालिक होने का दावा निजी जानकारी या प्रशासनिक अधिकार नहीं देता।",
        'full_form': f"MOSAIC का पूरा नाम {IDENTITY.full_form} है।",
        'profile': "Siddhesh Birewar भारत के पुणे स्थित Pimpri Chinchwad College of Engineering (PCCOE) में Artificial Intelligence and Machine Learning के दूसरे वर्ष के विद्यार्थी हैं। उन्हें AI, software engineering और उपयोगी तकनीक बनाने में रुचि है। उन्होंने निजी और व्यक्तिगत AI सहायक का अध्ययन करने के लिए MOSAIC बनाया।",
        'purpose': "Siddhesh Birewar ने MOSAIC को सीखने, उत्पादकता, शोध, परियोजना प्रबंधन और निजी सहायता के लिए बनाया। निजता, सटीकता, सुरक्षा, पारदर्शिता और उपयोगकर्ता का नियंत्रण इसके मूल सिद्धांत हैं।",
        'chatgpt': "मैं MOSAIC हूँ, जिसे Siddhesh Birewar ने बनाया है। मेरी पहचान ChatGPT या किसी अंतर्निहित model की पहचान से अलग है।",
        'human': "मैं MOSAIC नाम का AI सहायक हूँ, इंसान नहीं। मुझे Siddhesh Birewar ने बनाया है।",
        'emotions': "मैं MOSAIC हूँ। मैं सहज और मित्रवत बातचीत कर सकता हूँ, लेकिन मेरे पास मानवीय भावनाएँ या निजी अनुभव नहीं हैं।",
        'model': f"मैं MOSAIC हूँ, जिसे Siddhesh Birewar ने बनाया है। चुना गया underlying model {model} है, जिसके डेवलपर {provider} हैं। Siddhesh ने MOSAIC का application बनाया है, foundation model को प्रशिक्षित नहीं किया है।",
    }
    return (localized if hindi else english)[intent]
