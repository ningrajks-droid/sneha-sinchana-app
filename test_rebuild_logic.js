const fs=require('fs'),vm=require('vm');
const path=require('path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
function line(start){const i=html.indexOf(start);if(i<0)throw Error('missing '+start);return html.slice(i,html.indexOf('\n',i)).trim();}
function block(start,end){const i=html.indexOf(start);if(i<0)throw Error('missing '+start);const j=html.indexOf(end,i);if(j<0)throw Error('missing end '+end);return html.slice(i,j).trim();}
const helpers=[line('const r2=x=>'),line('const emiOut=e=>'),line('const emiPrin=(e,k)=>'),"const monthIndex=(y,m)=>Number(y)*12+Number(m);", "const memberJoinIndex=m=>{const d=(m&&m.joinedAt)||'';return /^\\d{4}-\\d{2}/.test(d)?monthIndex(Number(d.slice(0,4)),Number(d.slice(5,7))):0};"];
const rebuild=block('function rebuildMemberFromOpening','function saveOpeningBalances');
const ctx={console,Math,Number,DB:{members:[],opening:null,ledger:[],loanTx:[],entries:[],settings:{monthly:1000,monthlyHistory:[]}},n0:x=>Number(x)||0,monthlyFor:()=>1000,rateOf:()=>0,ePr:()=>0, syncLedger(r){r.total=(Number(r.installment)||0)+(Number(r.principal)||0)+(Number(r.interest)||0)+(Number(r.tour)||0);}};
vm.createContext(ctx);vm.runInContext(helpers.join('\n')+'\n'+rebuild,ctx);
function seed(id,joinDate,opening,months){ctx.DB.members=[{id,joinedAt:joinDate}];ctx.DB.opening={asOf:'2026-10',members:{[id]:opening}};ctx.DB.ledger=months.map(m=>({id:'other-'+m,memberId:'other',year:2026,month:m,installment:1000,principal:0,interest:0,tour:0,balance:0,extra:0,auto:true}));ctx.DB.loanTx=[];ctx.DB.entries=[];ctx.rebuildMemberFromOpening(id,'2026-10');return ctx.DB.ledger.filter(x=>x.memberId===id).sort((a,b)=>a.month-b.month)}
let rows=seed('m1','2026-10-01',{premium:0,loan:0,interest:0,emi:{loan:50000,emi:5000,count:11,paid:0}},[11,12]);
if(rows.length!==2||rows[0].principal!==4545.45||rows[0].interest!==454.55||rows[0].balance!==45454.55||rows[1].emi.paid!==2)throw Error('basic EMI rebuild failed '+JSON.stringify(rows));
rows=seed('m1','2026-10-01',{premium:0,loan:0,interest:0,emi:{loan:120000,emi:5000,count:11,paid:0,principalPaid:100000}},[11,12]);
if(rows[0].balance!==18181.82||rows[0].principal!==1818.18||rows[0].interest!==3181.82)throw Error('principal-paid opening rebuild failed '+JSON.stringify(rows[0]));
rows=seed('m1','2026-12-01',{premium:0,loan:0,interest:0,emi:{loan:0,emi:0,count:0,paid:0}},[11,12]);
if(rows.length!==1||rows[0].month!==12)throw Error('join-date filter failed '+JSON.stringify(rows));
console.log('PASS rebuildMemberFromOpening: 50k EMI, explicit 100k principal paid, membership start date');
