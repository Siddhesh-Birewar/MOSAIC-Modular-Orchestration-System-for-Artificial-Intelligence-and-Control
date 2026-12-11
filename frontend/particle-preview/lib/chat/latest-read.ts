/** Shared guard for independent sidebar reads; never applies an older result. */
export class LatestRead {
  private sequence=0;
  invalidate(){this.sequence++;}
  async run<T>(read:()=>Promise<T>,apply:(value:T)=>void,current=()=>true):Promise<void>{
    const sequence=++this.sequence;
    try{
      const value=await read();
      if(sequence===this.sequence&&current())apply(value);
    }catch(error){if(sequence===this.sequence&&current())throw error;}
  }
}
