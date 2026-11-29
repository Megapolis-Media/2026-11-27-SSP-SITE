const codes={KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'};
const keys={w:'up',a:'left',s:'down',d:'right',ц:'up',ф:'left',ы:'down',в:'right',ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'};
export function directionForKey(event) {
  if(event.ctrlKey||event.metaKey||event.altKey)return null;
  if(event.target?.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName))return null;
  return codes[event.code]||keys[event.key]||keys[event.key?.toLowerCase()]||null;
}
