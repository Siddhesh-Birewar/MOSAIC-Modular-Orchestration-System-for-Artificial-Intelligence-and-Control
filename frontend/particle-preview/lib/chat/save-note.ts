import type { PrivateProductivityClient } from '../productivity/client.ts';

/** Chat text becomes a note only after an explicit, separately authorized save. */
export async function saveAssistantAnswer(
  client: Pick<PrivateProductivityClient,'status'|'createNote'>,
  title: string,
  content: string,
  requestId?: string,
): Promise<'persistent'|'disposable'|null> {
  const trimmedTitle=title.trim(), trimmedContent=content.trim();
  if(!trimmedTitle||trimmedTitle.length>200||!trimmedContent||trimmedContent.length>50000)
    throw Error('invalid_note');
  const status=await client.status();
  if(!status.unlocked)throw Error('productivity_locked');
  await client.createNote({title:trimmedTitle,content:trimmedContent,category:'Summary',subject_id:null,tags:['summary'],archived:false},requestId);
  return status.storage;
}
