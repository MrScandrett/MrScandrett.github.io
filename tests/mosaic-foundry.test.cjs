const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Foundry,emptyBoard,fits,rotated,clearRows,scoreRows,WIDTH,HEIGHT,WORLDS,GOALS,MOLDS}=require('../assets/examples/mosaic-foundry/engine.js');
test('coordinate bounds, collision, and normalized rotation',()=>{
 const board=emptyBoard(), p={x:0,y:0,cells:[[0,0],[1,0],[2,0],[3,0]]};
 assert.equal(fits(board,p,-1,0),false);
 assert.equal(fits(board,p,WIDTH-1,0),false);
 board[0][1]=2;assert.equal(fits(board,p),false);
 assert.deepEqual(rotated(p.cells),[[0,0],[0,1],[0,2],[0,3]]);
});
test('only complete rows clear, regardless of material; structures descend as entire rows',()=>{
 const b=emptyBoard();b[HEIGHT-3][2]=1;b[HEIGHT-3][3]=1;b[HEIGHT-4][2]=1;b[HEIGHT-4][3]=1;
 assert.deepEqual(clearRows(b),[]);
 for(let x=0;x<WIDTH;x++){b[HEIGHT-1][x]=1+x%3;b[HEIGHT-2][x]=3-x%3;}
 assert.deepEqual(clearRows(b),[HEIGHT-2,HEIGHT-1]);
 assert.equal(b[HEIGHT-1][2],1);assert.equal(b[HEIGHT-2][3],1);
 assert.equal(b[HEIGHT-1][0],0);assert.equal(b[0].length,WIDTH);
 assert.notEqual(b[0],b[1]);
});
function dropAt(g,x){while(g.piece.x>x)assert.equal(g.move(-1),true);while(g.piece.x<x)assert.equal(g.move(1),true);g.fire();}
test('teaching opening creates two lines, score only on completed rows and advances world',()=>{
 const g=new Foundry(()=>0);dropAt(g,0);
 assert.equal(g.score,0);assert.equal(g.lines,0);assert.equal(g.board[HEIGHT-1].filter(Boolean).length,4);
 dropAt(g,4);assert.equal(g.lines,1);assert.equal(g.score,90);assert.equal(g.totalLines,1);
 dropAt(g,0);dropAt(g,4);assert.equal(g.level,1);assert.equal(g.lines,0);assert.equal(g.totalLines,2);assert.equal(g.score,180);assert.equal(g.turns,22);
});
test('multi-row score increases and all six levels can reach a win',()=>{
 const g=new Foundry(()=>0);
 assert.equal(scoreRows(0),0);assert.equal(scoreRows(2),270);
 for(let level=0;level<WORLDS.length;level++){
  assert.equal(g.target,GOALS[level]);g.lines=g.target-2;
  for(let y=HEIGHT-2;y<HEIGHT;y++)for(let x=0;x<WIDTH-2;x++)g.board[y][x]=1+x%3;
  g.piece={x:WIDTH-2,y:0,name:'Slab',cells:[[0,0],[1,0],[0,1],[1,1]],material:2};
  const previous=g.score;g.fire();assert.equal(g.score-previous,270);
 }
 assert.equal(g.state,'won');assert.equal(g.piece,null);assert.equal(g.level,5);
});
test('mold budget ends the game, reset restores first world',()=>{
 const g=new Foundry(()=>0);g.turns=1;g.fire();assert.equal(g.state,'lost');assert.equal(g.piece,null);
 g.reset();assert.equal(g.state,'playing');assert.equal(g.level,0);assert.equal(g.totalLines,0);
});
test('nine by fourteen board, independent mixed-size collection, wall and floor rotation',()=>{
 const g=new Foundry(()=>0.5);assert.equal(HEIGHT,14);assert.equal(WIDTH,9);
 assert.deepEqual([...new Set(MOLDS.map(m=>m.cells.length))].sort(),[3,4,5]);
 assert.equal(g.nextMold.name,'Rail');assert.equal(g.nextMold.cells.length,5);assert.equal(g.dropDistance(),HEIGHT-1);
 g.piece={x:WIDTH-1,y:0,cells:[[0,0],[0,1],[0,2],[0,3],[0,4]],material:2,name:'Rail'};
 assert.equal(g.rotate(),true);assert.equal(g.piece.x,WIDTH-5);assert.equal(g.canDescend(),true);
 g.piece.y=HEIGHT-1;assert.equal(g.rotate(),true);assert.equal(g.piece.y,HEIGHT-5);
 g.fire();assert.equal(g.board[HEIGHT-1][WIDTH-5],2);
});
