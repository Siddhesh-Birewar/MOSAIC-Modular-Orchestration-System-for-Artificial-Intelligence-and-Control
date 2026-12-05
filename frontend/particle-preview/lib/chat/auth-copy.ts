/** Safe, content-free guidance for private-chat authorization failures. */
export function authorizationFailureMessage(code: string): string | null {
    if (code === 'unlock_rejected')
        return 'Unlock was rejected. Check the owner unlock passphrase, then unlock private chat again. Repeated failed attempts are temporarily limited.';
    if (code === 'chat_locked')
        return 'This private chat session expired or was revoked. Unlock private chat again to continue. Your command input was retained; nothing was retried.';
    if (code === 'unauthorized')
        return 'The local backend rejected this owner test session. Restart the matching frontend and backend, then unlock private chat again.';
    if (code === 'forbidden')
        return 'This page is not using the origin allowed for the owner test. Open the exact localhost address printed by the runner, then unlock private chat again.';
    if (code === 'chat_disabled')
        return 'Private chat is disabled for this owner test. Start the matching owner test with private chat configured.';
    return null;
}
