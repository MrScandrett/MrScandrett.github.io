/* Mosaic Foundry — original classroom falling-mosaic puzzle.
   Coordinates are [column, row]; row 0 is the top. Material 0 means empty. */
(function (root) {
  'use strict';
  const WIDTH = 9, HEIGHT = 14;
  const WORLDS = ['Emerald', 'Oceanic', 'Sakura', 'Honey', 'Cosmos', 'Cathedral'];
  const GOALS = [2, 3, 4, 4, 5, 6];
  // An independent mixed-size collection: four four-cell forms, a five-cell
  // rail and cross, and a three-cell corner. Materials are independent of shape.
  const MOLDS = [
    {name:'Beam', cells:[[0,0],[1,0],[2,0],[3,0]]},
    {name:'Rail', cells:[[0,0],[1,0],[2,0],[3,0],[4,0]]},
    {name:'Slab', cells:[[0,0],[1,0],[0,1],[1,1]]},
    {name:'Hook', cells:[[0,0],[0,1],[0,2],[1,2]]},
    {name:'Fork', cells:[[0,0],[1,0],[2,0],[1,1]]},
    {name:'Cross', cells:[[1,0],[0,1],[1,1],[2,1],[1,2]]},
    {name:'Corner', cells:[[0,0],[0,1],[1,1]]}
  ];
  const MATERIALS = ['None', 'Jade', 'Amber', 'Opal'];
  function emptyBoard() {
    return Array.from({length: HEIGHT}, () => Array(WIDTH).fill(0));
  }
  function fits(board, piece, x = piece.x, y = piece.y, cells = piece.cells) {
    return cells.every(([dx, dy]) => {
      const col = x + dx, row = y + dy;
      return col >= 0 && col < WIDTH && row >= 0 && row < HEIGHT && board[row][col] === 0;
    });
  }
  function rotated(cells) {
    const turned = cells.map(([x,y]) => [-y,x]);
    const left = Math.min(...turned.map(c => c[0])), top = Math.min(...turned.map(c => c[1]));
    return turned.map(([x,y]) => [x-left,y-top]);
  }
  // Only a completely occupied horizontal row counts, regardless of color.
  // Keep whole rows intact: surviving mosaics descend together, not cell by cell.
  function clearRows(board) {
    const rows = [], remaining = [];
    board.forEach((row, y) => {
      if (row.every(cell => cell !== 0)) rows.push(y);
      else remaining.push(row);
    });
    if (rows.length) board.splice(0, HEIGHT, ...Array.from({length:rows.length}, () => Array(WIDTH).fill(0)), ...remaining);
    return rows;
  }
  function scoreRows(count) {
    return 90 * count * (count + 1) / 2;
  }
  class Foundry {
    constructor(random=Math.random) { this.random=random; this.reset(); }
    reset() { this.level=0; this.score=0; this.totalLines=0; this.state='playing'; this.startLevel(); }
    startLevel() {
      this.board=emptyBoard(); this.lines=0; this.placed=0; this.turns=18+this.level*4;
      this.target=GOALS[this.level]; this.event='Fill a complete row to score.'; this.lastClear=null; this.bag=[];
      this.nextMold=this.makeMold(0); this.spawn();
    }
    makeMold(index) {
      // A four-cell beam and five-cell rail teach the nine-column opening.
      // The first world repeats that demonstration before the shuffled collection.
      const intro=index<(this.level===0?4:2);
      let mold;
      if(intro) mold=MOLDS[index%2];
      else {
        if(!this.bag.length){
          this.bag=MOLDS.slice();
          for(let i=this.bag.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]];}
        }
        mold=this.bag.pop();
      }
      return {name:mold.name,cells:mold.cells.map(c=>c.slice()),material:intro?1+index%3:1+Math.floor(this.random()*3)};
    }
    spawn() {
      const width=Math.max(...this.nextMold.cells.map(c=>c[0]))+1;
      this.piece={x:Math.floor((WIDTH-width)/2),y:0,...this.nextMold};
      this.nextMold=this.makeMold(this.placed+1);
      if (!fits(this.board,this.piece)) { this.state='lost'; this.event='The entrance is blocked.'; this.piece=null; }
    }
    canDescend() { return this.state==='playing' && this.piece && fits(this.board,this.piece,this.piece.x,this.piece.y+1); }
    dropDistance() {
      if(this.state!=='playing'||!this.piece)return 0;
      let distance=0;
      while(fits(this.board,this.piece,this.piece.x,this.piece.y+distance+1))distance++;
      return distance;
    }
    move(dx) {
      if (this.state!=='playing' || !fits(this.board,this.piece,this.piece.x+dx)) return false;
      this.piece.x+=dx; return true;
    }
    rotate() {
      if (this.state!=='playing') return false;
      const next=rotated(this.piece.cells);
      // Original, simple wall / floor adjustment, not a commercial rotation system.
      const width=Math.max(...next.map(c=>c[0]))+1,height=Math.max(...next.map(c=>c[1]))+1;
      const baseX=Math.min(this.piece.x,WIDTH-width),baseY=Math.min(this.piece.y,HEIGHT-height);
      for (const dy of [0,-1,-2]) for (const dx of [0,-1,1,-2,2]) {
        if(!fits(this.board,this.piece,baseX+dx,baseY+dy,next)) continue;
        this.piece.x=baseX+dx; this.piece.y=baseY+dy; this.piece.cells=next; return true;
      }
      return false;
    }
    step() {
      if (this.state!=='playing') return false;
      if (fits(this.board,this.piece,this.piece.x,this.piece.y+1)) { this.piece.y++; return true; }
      this.lock(); return false;
    }
    fire() {
      if (this.state!=='playing') return;
      this.piece.y+=this.dropDistance(); this.lock();
    }
    lock() {
      if(this.state!=='playing'||!this.piece)return;
      const {x,y,cells,material}=this.piece;
      cells.forEach(([dx,dy])=>this.board[y+dy][x+dx]=material);
      const rows=clearRows(this.board), count=rows.length, points=scoreRows(count);
      this.placed++; this.turns--; this.lines+=count; this.totalLines+=count; this.score+=points;
      this.lastClear=count?{rows,points}:null;
      this.event=count ? `${count} row${count===1?'':'s'} cleared · +${points} points` : 'Mold settled. Complete a full row.';
      if (this.lines>=this.target) {
        if(this.level===WORLDS.length-1) {
          this.state='won'; this.event='All six workshops completed!'; this.piece=null;
        } else {
          this.level++; this.startLevel(); this.event=`+${points} pts · welcome to ${WORLDS[this.level]}!`;
        }
      } else if(this.turns<=0) {
        this.state='lost'; this.event='No molds left. Try planning complete rows.'; this.piece=null;
      } else this.spawn();
    }
  }
  const api={WIDTH,HEIGHT,WORLDS,GOALS,MATERIALS,MOLDS,emptyBoard,fits,rotated,clearRows,scoreRows,Foundry};
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.MosaicFoundry=api;
})(typeof globalThis!=='undefined'?globalThis:this);
