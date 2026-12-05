/* Unitopia incoming expense calculation engine. Amounts stored as integer cents. */
(()=>{
 const cents=v=>Math.round((Number(String(v??0).replace(',','.'))||0)*100);
 const money=c=>Math.round(c)/100;
 const roundDiv=(n,d)=>Math.round(n/d);
 function calculate(lines=[],profile={smallBusiness:true},payments=[]){
  const groups=new Map();let net=0,vat=0,gross=0;
  const normalized=lines.map((l,i)=>{
   const qty=Number(l.quantity??1),price=cents(l.unitPrice),discount=Number(l.discountPercent??0);
   if(!Number.isFinite(qty)||qty<0||discount<0||discount>100)throw Error('Ungültige Menge oder Rabatt in Position '+(i+1));
   let base=Math.round(qty*price*(100-discount)/100);const rate=Number(l.supplierVatRate??0);
   if(![0,5,7,16,19].includes(rate))throw Error('Unbekannter Steuersatz in Position '+(i+1));
   let n=base,v=0,g=base;
   if(l.priceType==='gross'){g=base;n=roundDiv(g*100,100+rate);v=g-n}else{v=roundDiv(n*rate,100);g=n+v}
   net+=n;vat+=v;gross+=g;groups.set(rate,(groups.get(rate)||{net:0,vat:0,gross:0}));const x=groups.get(rate);x.net+=n;x.vat+=v;x.gross+=g;
   return {...l,position:i+1,net:money(n),supplierVat:money(v),gross:money(g),deductibleInputVat:0};
  });
  const paidC=payments.reduce((s,p)=>s+cents(p.amount),0);
  const special=lines.some(l=>['reverse_charge_13b','intra_eu_acquisition','import_vat'].includes(l.taxTreatment));
  return {lines:normalized,net:money(net),supplierVat:money(vat),gross:money(gross),deductibleInputVat:0,
   expenseAmount:money(gross),vatBreakdown:[...groups].map(([rate,x])=>({rate,...Object.fromEntries(Object.entries(x).map(([k,v])=>[k,money(v)]))})),
   paid:money(paidC),open:money(Math.max(0,gross-paidC)),paymentStatus:paidC<=0?'open':paidC>=gross?'paid':'partial',
   taxReviewRequired:special, taxProfile:profile.smallBusiness?'§19 UStG – kein regulärer Vorsteuerabzug':'Regelbesteuerung'};
 }
 const api={calculate};
 if(typeof window!=="undefined") window.UnitopiaExpenseEngine=api;
 if(typeof module!=="undefined"&&module.exports) module.exports=api;
})();
