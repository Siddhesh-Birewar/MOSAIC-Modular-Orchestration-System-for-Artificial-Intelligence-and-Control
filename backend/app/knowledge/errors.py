"""Safe error categories for CLI and fixture reports; never echo arbitrary detail."""
import httpx

MESSAGES = {
 'resource_memory_pressure':'macOS memory pressure blocks new work; retry after other workloads settle.',
 'resource_memory_budget':'Insufficient reserved memory headroom; close optional workloads or use an explicitly selected installed smaller model.',
 'resource_telemetry_unavailable':'Resource measurements are unavailable; verify host telemetry before retrying.',
 'resource_background_pressure':'Background work is deferred under host pressure.',
 'resource_background_cpu':'Background work is deferred while the CPU is busy.',
 'resource_storage_budget':'Background work is deferred until sufficient local storage is available.',
 'resource_background_deferred':'Background work was deferred; retry explicitly when resources recover.',
 'resource_residency_unavailable':'Local model residency could not be verified; check the local runtime.',
 'resource_model_unmanaged':'This model has no approved resource-policy scope.',
 'resource_model_budget_unknown':'Configure a positive resource budget for this installed model before loading it.',
 'resource_residency_budget':'Model residency budget would be exceeded; do not unload shared models automatically.',
 'resource_cpu_busy':'New model loading is deferred while the CPU is busy.',

 'reasoning_mode_unsupported':'Use /reasoning default explicitly, or verify the installed model supports the selected level.',
 'project_collection_scope':'Project-managed evidence requires its authorized project context.',
 'collection_mismatch':'Document is outside the selected collection scope.',
 'document_missing':'Document unavailable. Check /documents and its ID.',
 'embedding_model_unsupported':'Configured local model does not support verified embeddings.',
 'knowledge_model_timeout':'Local model metadata or retrieval timed out.',
 'reindex_required':'Embedding model changed. Use /project refresh for this project, or /reindex ID for each affected ordinary document.',
 'rag_model_context_unverified':'Cannot verify sufficient model context metadata. Check local model availability and /api/show metadata.',
 'retrieval_timeout':'Retrieval timed out. Retry when local inference is idle.',
 'timeout':'Request timed out. Check local service availability before retrying.',
 'project_path_denied':'Project root is unavailable or outside the configured allowed roots.',
 'permission_denied':'Access denied by the configured permissions.',
 'collection_scope_denied':'Collection scope is not authorized.',
 'project_collection_mixing_denied':'Use project context separately from ordinary collections.',
 'document_not_found':'Document unavailable. Check /documents and its ID.',
 'document_not_ready':'Document not ready. Check /documents and document status.',
 'reindex_source_unavailable':'Document source unavailable for reindex. Check document status.',
 'embedding_model_missing':'Configured embedding model is unavailable; select an already installed local model.',
 'knowledge_model_unavailable':'Local knowledge model metadata is unavailable.',
 'embedding_model_changed':'Embedding model changed during the operation. Retry explicitly after checking status.',
 'embedding_dimension_unknown':'Embedding model metadata cannot be verified.',
 'project_not_found':'Project unavailable. Check /projects and its ID.',
 'invalid_search':'Invalid search options. Check query and retrieval mode.',
}


def error_category(response) -> str:
    try:
        detail=response.json().get('detail')
        if detail == 'Selected reasoning mode is not advertised by the installed model':
            return 'reasoning_mode_unsupported'
        if isinstance(detail,str) and detail in MESSAGES:return detail
    except (ValueError,AttributeError):pass
    return {401:'authentication_required',403:'scope_denied',404:'resource_unavailable',
            422:'invalid_request',429:'inference_busy',503:'model_unavailable',504:'retrieval_timeout'}.get(response.status_code,'request_failed')


def cli_error(response) -> str:
    category=error_category(response)
    return f'Request failed ({response.status_code}) [{category}]. '+MESSAGES.get(category,'Check authentication, selected scope and local service status.')


class CLIHTTPError(Exception):
    """Content-free diagnostics captured before a streaming response closes."""

    def __init__(self, response: httpx.Response) -> None:
        self.status_code = response.status_code
        self.category = error_category(response)
        super().__init__(cli_error(response))

    @classmethod
    def from_stream(cls, response: httpx.Response) -> 'CLIHTTPError':
        # Error responses are not SSE. Bound the body and release the transport;
        # never retain arbitrary upstream detail, request objects or credentials.
        body = bytearray()
        for chunk in response.iter_bytes(chunk_size=1024):
            if len(body) + len(chunk) > 8192:
                body.clear()
                break
            body.extend(chunk)
        return cls(httpx.Response(response.status_code, content=bytes(body)))
