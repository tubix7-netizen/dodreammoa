// When does a lucky card turn up? Seldom, so that it stays a treat: one stage
// in five holds a card, once, and the endless modes one now and then. All other
// finds go straight to Dream without stopping the game.
const PlayLuck=(()=>{
 'use strict';
 const holds=level=>level>0&&level%5===3;
 // Endless modes: the n-th resting place, counted from one.
 const rest=n=>n%4===2;
 return Object.freeze({holds,rest});
})();
globalThis.PlayLuck=PlayLuck;
