import type { Settings } from './types';

/**
 * Canned replies for the preview. No model is called. The text exists so streaming,
 * stop, regenerate and edit flows can be exercised end to end.
 */
export function simulatedReply(prompt: string, detail: Settings['responseDetail']): string {
  const lower = prompt.toLowerCase();
  let answer: string;
  if (/graph|bfs|breadth|search/.test(lower)) {
    answer =
      'Breadth-first search explores nodes level by level with a queue and a visited set. It finds the shortest path in unweighted graphs.';
  } else if (/task|remind|tomorrow|schedule/.test(lower)) {
    answer =
      'I can draft a task proposal from this. It appears in Tasks for your approval, and nothing is saved until you approve it.';
  } else if (/memory|remember/.test(lower)) {
    answer = 'I can suggest a memory for review. Nothing is saved until you accept it in Memory.';
  } else {
    answer =
      'This is a simulated reply. No model was called. The text is canned so you can see streaming, stop and regenerate.';
  }
  if (detail === 'detailed') {
    return `${answer}\n\nDetailed view (simulated): the answer would list its assumptions and point to the notes or documents it used. Nothing here reflects a real model call.`;
  }
  return answer;
}
