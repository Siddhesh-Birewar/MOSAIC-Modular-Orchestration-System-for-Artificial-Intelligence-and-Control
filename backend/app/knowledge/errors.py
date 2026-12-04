"""Safe error categories for CLI and fixture reports; never echo arbitrary detail."""
MESSAGES = {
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
        if isinstance(detail,str) and detail in MESSAGES:return detail
    except (ValueError,AttributeError):pass
    return {401:'authentication_required',403:'scope_denied',404:'resource_unavailable',
            422:'invalid_request',429:'inference_busy',503:'model_unavailable',504:'retrieval_timeout'}.get(response.status_code,'request_failed')


def cli_error(response) -> str:
    category=error_category(response)
    return f'Request failed ({response.status_code}) [{category}]. '+MESSAGES.get(category,'Check authentication, selected scope and local service status.')
