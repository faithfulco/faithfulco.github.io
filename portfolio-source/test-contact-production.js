// All tests use an in-memory mock transport; no Formspree request is made.
'use strict';
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/contact-production.js','utf8');
const endpoint='https://formspree.io/f/mocktest';
const examples={
  general:{type:'general',name:'Example',email:'example@example.com',subject:'Research',message:'<script>example</script>',_gotcha:''},
  cv:{type:'cv',name:'Example',email:'example@example.com',organisation:'Example University',cvtype:'Academic CV',reason:'Research role <script>example</script>',_gotcha:''},
  speaking:{type:'speaking',name:'Example',email:'example@example.com',subject:'Podcast',message:'<script>example</script>',_gotcha:''}
};
const accepted={status:200,ok:true,body:{ok:true}};
async function test({fields=examples.general, response=accepted, enabled=true, expected='', requestsExpected=enabled?1:0}) {
  const requests=[], inputs=[];
  let markup='', resultText='', resetCount=0, focused=false;
  const send={isConnected:true,remove(){this.isConnected=false;}};
  const submissionState={textContent:''};
  const copy={}, status={textContent:'',focus(){}};
  const fieldset={querySelectorAll:()=>[]};
  const form={fields,events:{},querySelectorAll:()=>inputs,addEventListener(n,f){this.events[n]=f;},reset(){resetCount++;}};
  const out={get innerHTML(){return markup;},set innerHTML(s){markup=s;},get textContent(){return resultText;},set textContent(s){resultText=s;},focus(){focused=true;},
    querySelector(s){return s==='.copy-email'?copy:s==='.send-enquiry'?(enabled?send:null):s==='.submission-state'?submissionState:status;}};
  const type={value:'general',addEventListener(){}};
  const lookup=s=>({'#contactForm':form,'#contactResult':out,'#enquiryType':type,'#prepareContact':{},'#generalFields':fieldset,'#cvFields':fieldset}[s]);
  const context=vm.createContext({$:lookup,profile:{email:'owner@example.com'},formEndpoint:enabled?endpoint:'',esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),FormData:function(f){return Object.entries(f.fields);},navigator:{},AbortController,setTimeout,clearTimeout,fetch:async(url,options)=>{
    requests.push({url,options});
    if(response==='network') throw Error('network');
    if(response==='timeout') {throw new DOMException('Aborted','AbortError');}
    return {status:response.status,ok:response.ok,redirected:response.redirected||false,json:async()=>{if(response.malformed)throw Error('Not JSON');return response.body;}};
  },DOMException});
  vm.runInContext(source+'\nbindForms('+String(fields.type==='cv')+');',context);
  form.events.submit({preventDefault(){}});
  assert(markup.includes('&lt;script&gt;')&&!markup.includes('<script>'));
  assert(markup.includes('Nothing has been sent'));
  assert.equal(requests.length,0,'Review step must never submit');
  if(enabled){
    await send.onclick();
    assert.equal(requests.length,requestsExpected);
    if(requestsExpected){
      const req=requests[0];
      assert.equal(req.url,endpoint);
      assert.equal(req.options.method,'POST');
      assert.equal(req.options.credentials,'omit');
      assert.equal(req.options.referrerPolicy,'strict-origin-when-cross-origin');
      assert.equal(req.options.redirect,'error');
      assert.equal(req.options.headers.Accept,'application/json');
      const payload=JSON.parse(req.options.body);
      assert.equal(payload.email,fields.email);
      assert.equal(payload.type,fields.type);
      assert(!('file' in payload));
      if(fields.type==='cv') {assert.equal(payload.subject,'CV request — Academic CV');assert(payload.message.includes(fields.reason));assert.equal(payload.organisation,fields.organisation);assert.equal(payload.cvtype,fields.cvtype);}
      else if(fields.type==='speaking') assert.equal(payload.subject,'Speaking engagement — Podcast');
      else assert.equal(payload.subject,fields.subject);
    }
    assert((status.textContent+' '+resultText).includes(expected));
    const success=expected==='Your enquiry has been submitted';
    assert.equal(resetCount,success?1:0);
    assert.equal(focused,success);
    // All accepted responses, including potentially queued notifications,
    // present an accessible direct email link and do not echo visitor data.
    if(success) {
      assert(markup.includes('Thank you for getting in touch.'));
      assert(markup.includes('Your enquiry has been submitted successfully.'));
      assert(markup.includes('href="mailto:owner@example.com"'));
      assert(markup.includes('contact me directly by email'));
      assert(markup.includes('within a few days'));
      assert(!markup.includes('example@example.com'));
      assert(!markup.includes('send-enquiry'));
    }else{
      assert(!markup.includes('Thank you for getting in touch.'));
    }
    if(!success) {assert(send.isConnected,'Failed enquiry must remain available');
      if(requestsExpected) assert.equal(submissionState.textContent,'Submission not confirmed.');
    }
  }else{
    assert(!markup.includes('Send enquiry'));assert(markup.includes('Open email draft'));
  }
}
(async()=>{
  await test({enabled:false});
  for(const fields of Object.values(examples)) await test({fields,expected:'Your enquiry has been submitted'});
  await test({response:{status:201,ok:true,body:{next:'thank-you'}},expected:'Your enquiry has been submitted'});
  await test({response:{status:204,ok:true},expected:'Your enquiry has been submitted'});
  await test({response:{status:429,ok:false},expected:'submission limit'});
  await test({response:{status:422,ok:false},expected:'rejected this enquiry'});
  await test({response:{status:403,ok:false},expected:'currently unavailable'});
  await test({response:{status:200,ok:true,body:{errors:{email:'invalid'}}},expected:'Delivery could not be confirmed'});
  await test({response:{status:500,ok:false},expected:'Delivery could not be confirmed'});
  await test({response:{status:200,ok:true,body:{ok:false}},expected:'Delivery could not be confirmed'});
  await test({response:{status:200,ok:true,body:{errors:[{message:'<script>error</script>'}]}},expected:'Delivery could not be confirmed'});
  await test({response:{status:200,ok:true,malformed:true},expected:'Delivery could not be confirmed'});
  await test({response:{status:200,ok:true,redirected:true,body:{ok:true}},expected:'Delivery could not be confirmed'});
  await test({response:'network',expected:'Delivery could not be confirmed'});
  await test({response:'timeout',expected:'Delivery could not be confirmed'});
  await test({fields:{...examples.general,_gotcha:'bot'},requestsExpected:0,expected:'Please contact me directly'});
  console.log('PASS: 18 mock scenarios; all enquiry types, private review, safe fields, 2xx and receipt email fallback, validation, rate limit, provider errors, redirects, malformed response, network/timeout and honeypot.');
})().catch(e=>{console.error(e);process.exitCode=1;});
