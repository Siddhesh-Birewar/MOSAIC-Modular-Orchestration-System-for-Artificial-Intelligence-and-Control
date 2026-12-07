'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
const Experience = createContext({developer:false,setDeveloper:(_value:boolean)=>{}});
export function ExperienceBoundary({children,developer=false}:{children:ReactNode;developer?:boolean}) {
  const [details,setDetails]=useState(developer);
  return <Experience.Provider value={{developer:details,setDeveloper:setDetails}}>{children}</Experience.Provider>;
}
export const useExperience=()=>useContext(Experience);
