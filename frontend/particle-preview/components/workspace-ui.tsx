import type {ReactNode} from 'react';

export function WorkspaceHeader({title,description,children}:{title:string;description?:string;children?:ReactNode}){
 return <header className="work-heading workspace-header">
   <div><h1>{title}<span aria-hidden="true">.</span></h1>{description&&<p>{description}</p>}</div>
   {children&&<div className="feature-actions">{children}</div>}
 </header>;
}

export function WorkspaceFeedback({children,error=false}:{children:ReactNode;error?:boolean}){
 return <p className="workspace-feedback" data-error={error||undefined} role={error?'alert':'status'}>{children}</p>;
}
