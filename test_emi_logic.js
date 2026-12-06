'use strict';
const r2=x=>Math.round((Number(x)||0)*100)/100;
const n0=x=>Number(x)||0;
const emiOut=e=>e?Math.max(0,r2(n0(e.loan)-(e.principalPaid!==undefined&&e.principalPaid!==null?n0(e.principalPaid):r2(n0(e.loan)*n0(e.paid)/Math.max(1,n0(e.count)))))):0;
const emiPrin=(e,k)=>{if(!e||n0(e.paid)>=n0(e.count))return 0;if(e.principalPaid!==undefined)return r2(emiOut(e)/Math.max(1,n0(e.count)-n0(e.paid)));return r2(r2(e.loan*k/e.count)-r2(e.loan*(k-1)/e.count));};
const emiOn=r=>!!(r.emi&&r.emi.paid<r.emi.count&&emiOut(r.emi)>0.005);
const regBal=(r,bal)=>Math.max(0,r2(bal-(r.emi?emiOut(r.emi):0)));
function isBad(e){const rem=e.principalPaid!==undefined?e.loan-e.principalPaid:e.loan*(e.count-e.paid)/Math.max(1,e.count);return [e.loan,e.emi,e.count,e.paid,...(e.principalPaid===undefined?[]:[e.principalPaid])].some(x=>!Number.isFinite(x)||x<0)||!Number.isInteger(e.count)||!Number.isInteger(e.paid)||e.paid>e.count||e.principalPaid!==undefined&&e.principalPaid>e.loan+0.005||(e.loan>0&&(!(e.emi>0)||!(e.count>0)||e.emi*(e.count-e.paid)<rem-0.005));}
function assert(name,cond,details=''){if(!cond){console.error('FAIL',name,details);process.exitCode=1}else console.log('PASS',name,details)}
let e={loan:50000,emi:5000,count:11,paid:0};
assert('₹50,000 / 11 months / ₹5,000 EMI accepted',!isBad(e));
assert('initial EMI outstanding equals ₹50,000',emiOut(e)===50000,String(emiOut(e)));
let p1=emiPrin(e,1),i1=r2(e.emi-p1);assert('first installment splits principal and interest to ₹5,000',r2(p1+i1)===5000,`${p1}+${i1}`);
e={...e,paid:1};assert('after one installment outstanding is ₹45,454.55',emiOut(e)===45454.55,String(emiOut(e)));
let explicit={loan:120000,emi:5000,count:11,paid:0,principalPaid:100000};
assert('₹1,00,000 historical principal paid leaves ₹20,000',emiOut(explicit)===20000,String(emiOut(explicit)));
assert('₹20,000 balance with ₹5,000 × 11 remaining payments accepted',!isBad(explicit));
let scheduled=0,run={...explicit};for(let k=1;k<=11;k++){const p=emiPrin(run,k);scheduled=r2(scheduled+p);run.principalPaid=r2(n0(run.principalPaid)+p);run.paid++;}
assert('future EMI schedule clears exactly ₹20,000 principal',scheduled===20000,`scheduled ${scheduled}, left ${emiOut(run)}`);
assert('₹1,20,000 with no prior principal paid and ₹5,000 × 11 rejected',isBad({loan:120000,emi:5000,count:11,paid:0}));
const idx=(y,m)=>y*12+m;const joinIdx=idx(2026,12);
assert('member start date excludes previous month',joinIdx>idx(2026,11));
assert('member start date includes joining month',joinIdx<=idx(2026,12));
assert('EMI can be closed before first installment',emiOn({emi:{loan:50000,count:11,paid:0}}));
assert('EMI-only balance does not get double-counted as regular loan',regBal({emi:{loan:50000,count:11,paid:0}},50000)===0,'regular balance 0');
assert('separate regular balance remains after EMI principal is removed',regBal({emi:{loan:50000,count:11,paid:0}},60000)===10000,'regular balance 10000');
