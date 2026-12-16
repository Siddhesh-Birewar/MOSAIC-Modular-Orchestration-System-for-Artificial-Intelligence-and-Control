export function shortcutMatches(event:KeyboardEvent,binding:string|null):boolean{
 const target=event.target;
 if(event.defaultPrevented||event.repeat||event.isComposing||!event.ctrlKey||!event.altKey||event.metaKey||event.shiftKey)return false;
 if(typeof HTMLElement!=='undefined'&&target instanceof HTMLElement&&(target.isContentEditable||target.closest('input,textarea,select,[contenteditable="true"]')))return false;
 return binding===`Control+Alt+${event.code}`;
}
