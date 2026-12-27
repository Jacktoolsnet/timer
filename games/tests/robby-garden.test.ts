import test from 'node:test';
import {solveGarden} from './robby-garden-fixture.ts';
for(let i=70;i<80;i++)test(`garden ${i+1}: real-input solution`,()=>{solveGarden(i);});
