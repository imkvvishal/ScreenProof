import test from 'node:test';
import assert from 'node:assert/strict';
import {structureText} from '../src/utils/ocr.js';

test('structures common notice details from OCR text',()=>{
 const data=structureText('NORTHSTAR UNIVERSITY\nOrientation Schedule\nMonday, 18 August 2025\n9:30 AM\nVenue: Main Auditorium\nApply by: 20/08/2025\nContact: help@northstar.edu +1 415 555 0199\nhttps://northstar.edu/orientation\nReference No: ORI-20481');
 assert.match(data.title,/NORTHSTAR UNIVERSITY/);assert.match(data.date,/18 August 2025/);assert.equal(data.time,'9:30 AM');assert.match(data.venue,/Main Auditorium/);assert.match(data.deadline,/Apply by/);assert.match(data.links,/northstar.edu\/orientation/);assert.match(data.contacts,/help@northstar.edu/);assert.match(data.reference,/ORI-20481/);
});
test('handles blank and unrecognized OCR output',()=>{const data=structureText('');assert.equal(data.title,'Untitled record');assert.equal(data.date,'');assert.equal(data.venue,'');assert.equal(data.contacts,'');});

test('extracts event details from a college circular and avoids year ranges as phone numbers',()=>{
 const text=`08/12/2026\nCIRCULAR\nOur College, in association with Oracle, is organizing the “She Builds -\nFull Stack Development and Interview Readiness” training programme.\nThe following periods:\nDecember 14-24, 2026\nJanuary 4-13, 2027\nTraining Schedule:\nCSE Network Security Lab\nApple Lab\nADS Intellinova Lab\nOld IT Lab\n9.10AM to\n4.20PM\nParticipants List: Enclosed\nKAMARAJ / AO / 2026-2027 / 223`;
 const data=structureText(text);
 assert.equal(data.title,'She Builds - Full Stack Development and Interview Readiness');
 assert.equal(data.date,'08/12/2026; December 14-24, 2026; January 4-13, 2027');
 assert.equal(data.time,'9:10 AM TO 4:20 PM');
 assert.match(data.venue,/CSE Network Security Lab/);assert.match(data.venue,/Apple Lab/);assert.doesNotMatch(data.contacts,/2026/);
});
