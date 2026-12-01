'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {netComparison,exportText}=require('../src/core.cjs');
const calc=()=>netComparison([
 {name:'Вариант A',price:'2500',fee:'15',fixed:'200'},
 {name:'Вариант B',price:'2300',fee:'5',fixed:'70'}
]);
test('higher asking price need not give higher net result',()=>{
 const r=calc();
 assert.equal(r.options[0].netKopecks,192500);
 assert.equal(r.options[1].netKopecks,211500);
 assert.equal(r.best,1);
 assert.equal(r.differenceKopecks,19000);
});
test('zero fee is explicit, two decimals and half-kopeck rounding are deterministic',()=>{
 const r=netComparison([{price:'0,50',fee:'1',fixed:'0'},{price:'0.49',fee:'0',fixed:'0'}]);
 assert.equal(r.options[0].feeKopecks,1);
 assert.equal(r.best,null);
});
test('empty costs are not modeled as zero and invalid percentages are rejected',()=>{
 for(const fee of ['', '100.01', '-1', '1e1']) assert.throws(()=>netComparison([{price:'100',fee,fixed:'0'},{price:'100',fee:'0',fixed:'10'}]));
});
test('loss stays visible and export requires the reviewed result',()=>{
 const r=netComparison([{price:'100',fee:'20',fixed:'90'},{price:'100',fee:'0',fixed:'100'}]);
 assert.equal(r.options[0].netKopecks,-1000);
 assert.throws(()=>exportText('net','расчёт','старый расчёт'));
 assert.equal(exportText('net','расчёт','расчёт'),'расчёт');
});
test('bundled mode calculates and clears reviewed result when inputs change', () => {
 const fs=require('node:fs'),vm=require('node:vm');
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const lookup=new Map();
 const el=name=>{if(!lookup.has(name))lookup.set(name,{value:'',disabled:false,textContent:''});return lookup.get(name);};
 const document={querySelector:selector=>el(selector.slice(1)),querySelectorAll:()=>[]};
 el('mode').value='net';
 vm.runInNewContext(script,{document});
 for (const [id,value] of Object.entries({'a-name':'A','a-price':'2500','a-fee':'15','a-fixed':'200','b-name':'B','b-price':'2300','b-fee':'5','b-fixed':'70'})) el('net-'+id).value=value;
 el('inputs').onsubmit({preventDefault(){}});
 assert.match(el('output').value,/B: на 190,00 ₽ больше на руки/);
 el('verify').onclick();
 assert.equal(el('download').disabled,false);
 el('inputs').oninput({target:el('net-a-price')});
 assert.equal(el('output').value,'');
 assert.equal(el('download').disabled,true);
});
