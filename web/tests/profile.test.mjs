import test from 'node:test';
import assert from 'node:assert/strict';
import {validateProfile,rosterIssue} from '../src/core/profile-rules.mjs';
const y=new Date().getFullYear();
const student={displayName:'Test Student',email:' Test@EXAMPLE.org ',educationStatus:'student',institution:'Example College',institutionDomain:'WWW.example.org',country:'India',degree:'B.Tech',branch:'CSE',startYear:String(y-2),graduationYear:String(y+2)};
test('normalizes email and domain',()=>{const p=validateProfile(student);assert.equal(p.email,'test@example.org');assert.equal(p.institutionDomain,'example.org')});
test('invalid and missing education or email rejected',()=>{for(const change of [{email:''},{institution:''},{institutionDomain:'https://example.org'},{graduationYear:'1900'},{educationStatus:'admin'}])assert.throws(()=>validateProfile({...student,...change}));});
test('nonstudents may learn but cannot enter ICPC rosters',()=>{const p=validateProfile({...student,educationStatus:'other'});assert.equal(p.institution,'');assert.ok(rosterIssue([p]));});
test('matching institutions accepted, mismatches and fourth members rejected',()=>{const p=validateProfile(student);assert.equal(rosterIssue([p,p,p]),'');assert.ok(rosterIssue([p,p,p,p]));assert.ok(rosterIssue([p,null]));assert.ok(rosterIssue([p,{...p,institution:'Different college'}]));assert.ok(rosterIssue([p,{...p,institutionDomain:'other.org'}]));});
