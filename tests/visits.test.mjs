import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {onRequest} from '../functions/api/visit-counts.js';

test('regional counters separate funding from studio and count repeated views', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/002_visit_counts.sql',import.meta.url),'utf8'));
  const env = {FEEDBACK:{prepare(sql){
    const stmt=db.prepare(sql);
    return {bind(...args){return {run:()=>stmt.run(...args),all:()=>({results:stmt.all(...args)})}}};
  }}};
  const origin='https://xamfix.pages.dev';
  function call(mode){
    const request=new Request(origin+'/api/visit-counts?mode='+mode,{method:mode?'POST':'GET',headers:{origin}});
    request.cf={country:'IN',regionCode:'TN'};
    return onRequest({request,env});
  }
  await call('funding');
  await call('funding');
  await call('studio');
  const {rows}=await (await call()).json();
  assert.equal(rows.length,2);
  assert.equal(rows.find(r=>r.mode==='funding').visits,2);
  assert.equal(rows.find(r=>r.mode==='studio').region,'TN');
  db.close();
});
