"""Explicit CLI/API file ingestion via the existing permission-checked executor."""

import asyncio
from pathlib import Path
from pydantic import BaseModel, ConfigDict, Field
from app.tools.base import RiskLevel, Tool, ToolContext
from app.tools.builtin.files import READ_PERMISSION
from app.tools.schemas import ObjectOutput


class IngestPath(BaseModel):
    model_config=ConfigDict(extra='forbid')
    path: str = Field(min_length=1,max_length=2000)
    collection_id: str = Field(min_length=1,max_length=100)
    ocr: bool = False


class IngestDocumentTool(Tool):
    tool_id='knowledge_ingest_document'
    description='Explicit owner-controlled ingestion of one authorized document; unavailable to model actions.'
    input_model=IngestPath
    output_model=ObjectOutput
    risk=RiskLevel.MEDIUM
    required_permissions=READ_PERMISSION
    timeout_seconds=250
    expose_to_model=False

    async def execute(self, arguments: IngestPath, context: ToolContext) -> ObjectOutput:
        knowledge=context.services['knowledge']
        data=await asyncio.to_thread(context.services['file_access'].read_bytes,arguments.path,knowledge.limits.max_bytes)
        document=await knowledge.ingest(arguments.collection_id,Path(arguments.path).name,data,ocr=arguments.ocr)
        return ObjectOutput(result=document)
