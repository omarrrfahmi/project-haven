'use strict';

// Extracted from the original Haven v0.1 web prototype.
// Guidance routing only; not a clinical risk assessment or safety determination.
function assess(safety, events){
 const e=new Set(events);let tier='protect';
 if(safety!=='yes'||e.has('physical'))tier='urgent';
 else if(e.has('child')||e.has('intimate')||e.has('payment')||e.has('account')||e.has('threat'))tier='prompt';
 return {tier,child:e.has('child'),intimate:e.has('intimate'),account:e.has('account'),payment:e.has('payment')};
}

module.exports = { assess };
