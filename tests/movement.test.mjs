import test from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../dist/engine.mjs';
test('equal simulation after half a second',()=>{
 const states=[30,60,90,120].map(fps=>{
 const r=new Run();r.action('jump');r.action('right');
 for(let i=0;i<fps/2;i++)r.advance(1/fps);
 return [r.jump,r.vy,r.x,r.distance];
 });
 for(const s of states)assert.deepEqual(s,states[0]);
});
test('down in midair slides on landing',()=>{
 const r=new Run();r.action('jump');r.advance(.1);r.action('slide');r.advance(.1);
 assert.ok(r.slide>.7);
});
test('jump queued just before contact',()=>{
 const r=new Run();r.action('jump');for(let i=0;i<8;i++)r.advance(.1);
 r.action('jump');r.advance(.1);assert.ok(r.vy>0);
});
