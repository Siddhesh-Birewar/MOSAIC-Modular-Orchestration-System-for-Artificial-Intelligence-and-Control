"""Conservative action-intent notices; never infer execution from model prose."""
import re


def action_requested(message: str) -> bool:
    return bool(re.match(r'\s*(?:please\s+)?(?:(?:open|launch|start)\s+(?:the\s+)?'
        r'(?:calculator|finder|safari|notes|visual studio code|google chrome|app(?:lication)?|music)\b|'
        r'(?:resume|pause|play|stop)\s+(?:the\s+)?(?:music|playback|song|track)\b)', message, re.I))


def calculator_limit(message: str, language: str) -> str:
    if re.search(r'\bcalculator\b', message, re.I) and re.search(r'\b(?:and|type|enter|perform|calculate)\b', message, re.I):
        return (' I cannot enter calculations into Calculator or operate its controls.' if language == 'en'
                else ' मैं Calculator में गणना टाइप या उसके नियंत्रण संचालित नहीं कर सकता।')
    return ''


def unperformed_notice(message: str, language: str) -> str:
    return (('No application or playback action was executed. Use an available tool with fresh approval, or make a separate supported request.'
             if language == 'en' else 'कोई ऐप या प्लेबैक कार्य निष्पादित नहीं हुआ। उपलब्ध टूल के लिए नई अनुमति दें या अलग समर्थित अनुरोध करें।')
            + calculator_limit(message, language))


SAFE_FAILURES = frozenset({'invalid_arguments','unknown_tool','plugin_disabled','plugin_busy',
    'plugin_rate_limited','plugin_cancelled','plugin_capability_changed','permission_denied',
    'approval_invalid','timeout','total_timeout','music_unavailable','music_automation_denied',
    'music_operation_failed','music_invalid_state','execution_error','result_too_large',
    'mcp_timeout','mcp_disconnected','mcp_invalid_or_oversized_frame'})
