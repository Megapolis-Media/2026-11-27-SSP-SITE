'use client';
import {useEffect,useRef} from 'react';
export default function Dialog({title,close,children}){
 const ref=useRef(),closeRef=useRef(close);closeRef.current=close;
 useEffect(()=>{const node=ref.current,previous=document.activeElement,overflow=document.body.style.overflow;
  document.body.style.overflow='hidden';node.focus();
  const items=()=>Array.from(node.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href],textarea:not(:disabled),[tabindex="0"]')).filter(e=>e.getClientRects().length&&!e.closest('[hidden],[inert]'));
  const key=e=>{if(e.key==='Escape'){e.preventDefault();closeRef.current();return}if(e.key!=='Tab')return;const list=items(),first=list[0],last=list.at(-1);if(!list.length){e.preventDefault();node.focus();return}const outside=!list.includes(document.activeElement);if(e.shiftKey&&(outside||document.activeElement===first)){e.preventDefault();last.focus()}else if(!e.shiftKey&&(outside||document.activeElement===last)){e.preventDefault();first.focus()}};
  const focus=e=>{if(!node.contains(e.target))node.focus({preventScroll:true})};
  const observer=new MutationObserver(()=>{if(!node.contains(document.activeElement))node.focus({preventScroll:true})});observer.observe(node,{childList:true,subtree:true});
  document.addEventListener('keydown',key);document.addEventListener('focusin',focus);
  return()=>{observer.disconnect();document.removeEventListener('keydown',key);document.removeEventListener('focusin',focus);document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus({preventScroll:true})};
 },[]);
 return <div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)close()}}><section className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}><button className="close" aria-label="Закрыть" onClick={close}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>{children}</section></div>;
}
