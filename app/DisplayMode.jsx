'use client';
import {createContext,useContext} from 'react';
export const DisplayMode=createContext(false);
export const useStaticMode=()=>useContext(DisplayMode);
