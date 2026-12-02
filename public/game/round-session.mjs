// Invalidates pending starts when the visitor closes the game.
export class RoundSession {
  generation=0;
  begin(){return ++this.generation}
  current(id){return id===this.generation}
  close(){this.generation++}
}
