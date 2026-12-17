'use client';

import {useChat} from './state';
import {useConnection} from '@/components/integration/connection';

const conversational = ['qwen3:1.7b','qwen3:8b','gpt-oss:20b'];

export function ModelChoice({compact=false,disabled=false}:{compact?:boolean;disabled?:boolean}){
  const chat=useChat(),connection=useConnection();
  const models=connection.snapshot?.models.ok?connection.snapshot.models.data:[];
  const options=chat.demo?['demo-local']:chat.desktop?conversational:models.map(model=>model.name);
  return <label className={compact?'compact-model-choice':'feature-field'}>
    {compact?<span className="sr-only">Local model</span>:'Local model'}
    <select aria-label="Chat model" value={chat.model} disabled={disabled||chat.busy||!!chat.pendingAction}
      onChange={event=>void chat.chooseModel(event.target.value)}>
      <option value="">Select a model</option>
      {chat.model&&!options.includes(chat.model)&&<option value={chat.model}>{chat.model} (unavailable)</option>}
      {options.map(name=><option key={name} value={name}>{name}{!chat.demo&&(models.some(model=>model.name===name&&model.loaded)?' · loaded':connection.snapshot?.models.ok&&!models.some(model=>model.name===name)?' · not installed':!connection.snapshot?.models.ok?' · discovery unavailable':'')}</option>)}
    </select>
  </label>;
}
