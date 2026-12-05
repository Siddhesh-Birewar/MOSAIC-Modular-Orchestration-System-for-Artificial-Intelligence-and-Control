/**
 * Error categories from the backend contract. Status codes are distinct on purpose:
 * a 503 is not automatically out-of-memory, and a resource deferral keeps saved data.
 */

export type ApiErrorKind =
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'stale_revision'
  | 'conflict'
  | 'payload_too_large'
  | 'unsupported_media'
  | 'invalid_request'
  | 'busy'
  | 'deferred'
  | 'unavailable'
  | 'client_closed'
  | 'timeout'
  | 'stream_error'
  | 'stream_incomplete'
  | 'transport';

export class MosaicApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;

  constructor(kind: ApiErrorKind, status: number | null = null, message?: string) {
    super(message ?? describeApiError(kind));
    this.name = 'MosaicApiError';
    this.kind = kind;
    this.status = status;
  }
}

const RESOURCE_CODE_PREFIX = 'resource_';

/** Maps a status and its safe detail code to a category. Resource codes mean defer and retry later. */
export function classifyHttpError(status: number, detail?: string): ApiErrorKind {
  const isResourceDeferral = detail?.startsWith(RESOURCE_CODE_PREFIX) ?? false;
  switch (status) {
    case 401:
      return 'unauthenticated';
    case 403:
      return 'forbidden';
    case 404:
      return 'not_found';
    case 409:
      return detail?.includes('revision') ? 'stale_revision' : 'conflict';
    case 413:
      return 'payload_too_large';
    case 415:
      return 'unsupported_media';
    case 422:
      return 'invalid_request';
    case 429:
      return isResourceDeferral ? 'deferred' : 'busy';
    case 499:
      return 'client_closed';
    case 503:
      return isResourceDeferral ? 'deferred' : 'unavailable';
    case 504:
      return 'timeout';
    default:
      return 'transport';
  }
}

/** Plain-language text for the UI. Never includes raw response bodies, which may contain personal data. */
export function describeApiError(kind: ApiErrorKind): string {
  switch (kind) {
    case 'unauthenticated':
      return 'The owner credential was rejected. Reconnect the desktop app.';
    case 'forbidden':
      return 'The backend refused this request. The origin or permission is not allowed.';
    case 'not_found':
      return 'That item no longer exists.';
    case 'stale_revision':
      return 'This item changed elsewhere. Refresh it and resolve the difference before saving.';
    case 'conflict':
      return 'The backend is in a state that blocks this action. Try again after it settles.';
    case 'payload_too_large':
      return 'The input is larger than the backend accepts.';
    case 'unsupported_media':
      return 'The backend does not accept this media type.';
    case 'invalid_request':
      return 'The backend rejected one of the fields. Check the input and try again.';
    case 'busy':
      return 'The backend is busy. Try again shortly.';
    case 'deferred':
      return 'Deferred until resources are available. Saved data is kept.';
    case 'unavailable':
      return 'This feature is unavailable or at capacity right now.';
    case 'client_closed':
      return 'The request was closed before it finished.';
    case 'timeout':
      return 'The backend took too long to respond.';
    case 'stream_error':
      return 'The response stopped with an error. Nothing after this point was confirmed.';
    case 'stream_incomplete':
      return 'The response ended before it was confirmed complete. Refresh the conversation to see what was saved.';
    case 'transport':
      return 'Could not reach the backend.';
  }
}
