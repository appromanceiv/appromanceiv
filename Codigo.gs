/**
 * API agregada para el Dashboard Agenda.
 * No devuelve nombres, CPF, teléfonos, observaciones ni datos personales.
 * La hoja original puede permanecer restringida al propietario.
 */
const SPREADSHEET_ID = "1ubFt_9srDtlM1-Hi0Tm5qFRjg-EIkVKZjmbfoz0Xs78";
const WEEK_SHEETS = [
  "SEM01-XANXERE",
  "SEM02-CHAPECO",
  "SEM03-JOACABA",
  "SEM04-CAMPOS NOVOS",
  "SEM05-CHAPECO1",
  "SEM06-CONCORDIA"
];

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate().setTitle('Romance Agenda v1.3.0').addMetaTag('viewport','width=device-width, initial-scale=1');
}
function include_(name) { return HtmlService.createHtmlOutputFromFile(name).getContent(); }
function getDashboardData() {
  const owner=Session.getEffectiveUser().getEmail();
  if (!owner || Session.getActiveUser().getEmail() !== owner) throw new Error('Acceso restringido al propietario.');
  const data=buildDashboardData_();
  data.activeWeek=activeWeek_(Date.now());
  data.weekSheets=WEEK_SHEETS;
  return data;
}
function buildDashboardData_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const now = new Date();
  const detail = collectConsultants_(ss);
  const totals = {consultants:0,sales:0,payable:0,commission:0,profitForecast:0,pendingCount:0,debtTotal:0,spcCount:0,visits:0,bagRecords:0,bagDelivered:0};
  const weeks=[], cityMap={}, nationalityMap={}, paymentMap={}, visitMap={}, bagMap={}, monthMap={};
  const dashboardSheet=ss.getSheetByName("DASHBOARD");
  const forecastByWeek={};
  if(dashboardSheet){
    const dv=dashboardSheet.getDataRange().getValues();
    const dh=(dv[0]||[]).map(normalize_);
    const weekCol=dh.indexOf("semana"), forecastCol=dh.indexOf("lucro previsto");
    if(weekCol>=0 && forecastCol>=0){
      for(let i=1;i<dv.length;i++){
        const key=normalize_(dv[i][weekCol]).replace(/\s+/g,"");
        if(key) forecastByWeek[key]=toNumber_(dv[i][forecastCol]);
      }
    }
  }
  let commissionBase=0;

  WEEK_SHEETS.forEach((sheetName, weekIndex) => {
    const sh=ss.getSheetByName(sheetName);
    if(!sh) return;
    const values=sh.getDataRange().getValues();
    if(values.length<2) return;
    const headers=values[0].map(normalize_);
    const find=(name)=>headers.indexOf(normalize_(name));
    const cityI=headers.indexOf(normalize_("Ciudad"))>=0?find("Ciudad"):find("Cidade"), nameI=find("Nombre"), natI=find("Nacionalidad");
    const dateI=find("Data Acerto"), salesI=find("Vendas");
    const payableI=headers.indexOf(normalize_("A Pagar"))>=0?find("A Pagar"):find("Valor A Pagar");
    const contactI=find("Contato feito"), statusI=find("Status");
    const debtI=find("Debe"), bagI=find("Sacola");
    const rateI=find("Porcentagem");
    const rate=rateI>=0?toNumber_(values[0][rateI+1]):0;
    let weekSales=0, weekPayable=0, weekCount=0, lastCity="";

    for(let r=1;r<values.length;r++){
      const row=values[r];
      const name=nameI>=0?String(row[nameI]||"").trim():"";
      if(!name) continue;
      

      let city=cityI>=0?String(row[cityI]||"").trim():"";
      if(city) lastCity=city; else city=lastCity;
      const decision=detail.decisions[sheetName+':'+r];
      if(!decision || !decision.keep) continue;
      weekCount++; totals.consultants++;
      const nationality=natI>=0?String(row[natI]||"").trim():"";
      const sales=decision.conflict?0:(salesI>=0?toNumber_(row[salesI]):0);
      const payable=decision.conflict?0:(payableI>=0?toNumber_(row[payableI]):0);
      weekSales+=sales; weekPayable+=payable;
      totals.sales+=sales; totals.payable+=payable;

      if(city){
        if(!cityMap[city]) cityMap[city]={label:city,count:0,sales:0,payable:0};
        cityMap[city].count++; cityMap[city].sales+=sales; cityMap[city].payable+=payable;
      }
      const nat=nationality||"No informado";
      nationalityMap[nat]=(nationalityMap[nat]||0)+1;

      const statusValues=[];
      if(contactI>=0 && row[contactI]) statusValues.push(String(row[contactI]).trim());
      if(statusI>=0 && row[statusI]) statusValues.push(String(row[statusI]).trim());
      [...new Set(statusValues)].forEach(st=>{
        const key=st.trim();
        if(!key) return;
        if(/pendente|parcial|aguardando acerto|spc/i.test(key)){
          paymentMap[key]=(paymentMap[key]||0)+1;
          totals.pendingCount++;
        }
        if(/spc/i.test(key)) totals.spcCount++;
        if(/aguardando visita|visita/i.test(key)){
          visitMap[key]=(visitMap[key]||0)+1;
          totals.visits++;
        }
      });

      if(!decision.conflict && debtI>=0 && row[debtI]!=="" && row[debtI]!==null){
        const debt=toNumber_(row[debtI]);
        if(debt>0) totals.debtTotal+=debt;
      }
      if(bagI>=0 && row[bagI]){
        const bag=String(row[bagI]).trim();
        bagMap[bag]=(bagMap[bag]||0)+1;
        totals.bagRecords++;
        if(/sacola entregue/i.test(bag)) totals.bagDelivered++;
      }

      const monthKey=monthKey_(dateI>=0?row[dateI]:null,now);
      if(monthKey){
        if(!monthMap[monthKey]) monthMap[monthKey]={key:monthKey,label:monthLabel_(monthKey),sales:0,payable:0};
        monthMap[monthKey].sales+=sales; monthMap[monthKey].payable+=payable;
      }
    }

    const weekCommission=findLabeledValue_(values,"Comisão");
    const actualCommission=weekCommission!==null?weekCommission:weekPayable*rate;
    const shortName=sheetName.replace(/^SEM\d+-/,"").replace(/_/g," ");
    const forecastKey=normalize_(shortName).replace(/\s+/g,"");
    const profitForecast=forecastByWeek[forecastKey]!==undefined?forecastByWeek[forecastKey]:null;
    totals.commission+=actualCommission;
    if(profitForecast!==null) totals.profitForecast+=profitForecast;
    commissionBase+=weekPayable;
    weeks.push({
      label:shortName,
      sales:round2_(weekSales),payable:round2_(weekPayable),
      commission:round2_(actualCommission),profitForecast:profitForecast===null?null:round2_(profitForecast),
      consultants:weekCount,rate:rate
    });
  });

  totals.averageCommissionRate=commissionBase?totals.commission/commissionBase:0;
  totals.profitForecast=round2_(totals.profitForecast||0);
  return {
    generatedAt:new Date().toISOString(),
    consultants:detail.records, situations:detail.situations, alerts:detail.alerts,
    summary:Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,typeof v==="number"?round2_(v):v])),
    weeks,
    cities:Object.values(cityMap).sort((a,b)=>b.sales-a.sales).map(x=>({...x,sales:round2_(x.sales),payable:round2_(x.payable)})),
    nationalities:Object.entries(nationalityMap).map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count),
    paymentStatuses:Object.entries(paymentMap).map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count),
    visitStatuses:Object.entries(visitMap).map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count),
    bagStatuses:Object.entries(bagMap).map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count),
    months:Object.values(monthMap).sort((a,b)=>a.key.localeCompare(b.key)).map(x=>({...x,sales:round2_(x.sales),payable:round2_(x.payable)}))
  };
}
function findLabeledValue_(values,label){
  const target=normalize_(label);
  for(let r=0;r<values.length;r++){
    for(let c=0;c<values[r].length-1;c++){
      if(normalize_(values[r][c])===target){
        const value=toNumber_(values[r][c+1]);
        return value>=0 && values[r][c+1]!=="" ?value:null;
      }
    }
  }
  return null;
}
function normalize_(v){return String(v||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
function toNumber_(v){
  if(typeof v==="number") return isFinite(v)?v:0;
  if(v instanceof Date) return 0;
  if(v===null||v==="") return 0;
  const s=String(v).trim().replace(/\./g,"").replace(",",".");
  const n=Number(s); return isFinite(n)?n:0;
}
function monthKey_(value,now){
  if(value instanceof Date && !isNaN(value)) return value.getFullYear()+"-"+String(value.getMonth()+1).padStart(2,"0");
  if(typeof value==="string"){
    const m=value.trim().match(/^(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?$/);
    if(m){let year=m[3]?Number(m[3]):now.getFullYear();if(year<100)year+=2000;return year+"-"+String(Number(m[2])).padStart(2,"0");}
  }
  return "";
}
function monthLabel_(key){
  const [y,m]=key.split("-").map(Number);
  return new Date(y,m-1,1).toLocaleDateString("es-ES",{month:"short",year:"numeric"});
}
function round2_(n){return Math.round((Number(n)||0)*100)/100;}

function collectConsultants_(ss) {
  const norm=v=>normalize_(v).replace(/\s+/g,' ');
  const categories=['Acertados','Aguardando Visita','Sem Resposta','Pausa Temporaria','Pagamento Pendente','Enviar pro SPC','Pago OK','retirar sacola','Acertado sin Baja','Abertura','Pagamento Parcial','Sem Status'];
  const status=v=>{const k=norm(v);return k==='acertado'?'Acertados':categories.find(x=>norm(x)===k)||String(v||'Sem Status').trim()||'Sem Status';};
  const cpfByName=new Map(), groups=new Map(), decisions={}, alerts=[], records=[];
  const contact=ss.getSheetByName('CONTATO');
  if(contact){const rows=contact.getDataRange().getValues(), h=rows[0].map(norm), ni=h.indexOf('nome'), ci=h.indexOf('cpf');
    if(ni>=0&&ci>=0) rows.slice(1).forEach(row=>{const n=norm(row[ni]), cpf=String(row[ci]||'').replace(/\D/g,'');if(n&&cpf.length===11){if(!cpfByName.has(n))cpfByName.set(n,new Set());cpfByName.get(n).add(cpf);}});}
  WEEK_SHEETS.forEach(week=>{const sh=ss.getSheetByName(week);if(!sh){alerts.push({name:'Pestana ausente',weeks:[week],reason:'No se pudo leer'});return;}
    const rows=sh.getDataRange().getValues(), h=rows[0].map(norm), ix=(...names)=>names.map(n=>h.indexOf(norm(n))).find(i=>i>=0)??-1;
    const ni=ix('Nombre','Nome'), ci=ix('Ciudad','Cidade'), si=ix('Vendas'), pi=ix('A Pagar','Valor A Pagar'), ti=ix('Contato feito','Status'), ai=ix('Nacionalidad'), di=ix('Debe');
    if([ni,si,pi,ti].some(i=>i<0)) throw new Error('Encabezados requeridos ausentes: '+week);
    let city=''; rows.slice(1).forEach((row,i)=>{const name=String(row[ni]||'').trim();if(!name)return;city=String(row[ci]||'').trim()||city;
      const n=norm(name), cpfs=cpfByName.get(n), key=cpfs&&cpfs.size===1?'cpf:'+Array.from(cpfs)[0]:'name:'+n;
      const rec={...opsRead_(row,h),name,city:city||'No informado',nationality:String(row[ai]||'No informado'),sales:toNumber_(row[si]),payable:toNumber_(row[pi]),status:status(row[ti]),week,row:i+2,debt:toNumber_(row[di])};
      if(!groups.has(key))groups.set(key,[]);groups.get(key).push(rec);
    });});
  groups.forEach(g=>{const first=g[0], conflict=g.some(x=>x.sales!==first.sales||x.payable!==first.payable||x.debt!==first.debt), duplicate=g.length>1;
    g.forEach((x,i)=>decisions[x.week+':'+(x.row-1)]={keep:i===0,conflict});
    if(duplicate)alerts.push({name:first.name,weeks:g.map(x=>x.week+' / fila '+x.row),reason:conflict?'Valores contradictorios: excluidos de ventas, pagos y deuda':'Registro repetido: contado una sola vez'});
    const {debt,...safe}=first; records.push({...safe,sales:conflict?null:first.sales,payable:conflict?null:first.payable,duplicate,conflict,status:duplicate&&g.some(x=>x.status!==first.status)?'En revision':first.status});
  });
  const map=new Map(categories.map(label=>[label,{label,count:0,sales:0,payable:0,excluded:0}]));
  records.forEach(x=>{if(!map.has(x.status))map.set(x.status,{label:x.status,count:0,sales:0,payable:0,excluded:0});const m=map.get(x.status);m.count++;m.sales+=x.sales||0;m.payable+=x.payable||0;if(x.conflict)m.excluded++;});
  return {records,alerts,decisions,situations:Array.from(map.values())};
}

// Rotation anchored to Tuesday 08 December 2026, 14:00 Brasilia.
function activeWeek_(ms){
 const anchor=Date.parse('2026-12-08T14:00:00-03:00');
 const offset=Math.floor((ms-anchor)/604800000);
 return WEEK_SHEETS[((offset%6)+6)%6];
}
function requireOwner_(){const owner=Session.getEffectiveUser().getEmail();if(!owner||Session.getActiveUser().getEmail()!==owner)throw new Error('Acceso restringido.');}
const APPOINTMENT_HEADERS=['ID','Consultora','Ciudad','Direccion','Fecha','Horario','Motivo','Observaciones','Estado'];
function appointmentSheet_(){const ss=SpreadsheetApp.openById(SPREADSHEET_ID);let sh=ss.getSheetByName('AGENDAMENTOS');if(!sh){sh=ss.insertSheet('AGENDAMENTOS');sh.appendRow(APPOINTMENT_HEADERS);}return sh;}
function listAppointments(){requireOwner_();const sh=SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('AGENDAMENTOS');if(!sh)return [];return sh.getDataRange().getDisplayValues().slice(1).filter(r=>r[0]);}
function saveAppointment(a){requireOwner_();const lock=LockService.getScriptLock();lock.waitLock(10000);try{const sh=appointmentSheet_();const clean=v=>{const s=String(v||'').trim().slice(0,500);return /^[=+\-@]/.test(s)?"'"+s:s;};if(!a.name||!/^\d{4}-\d{2}-\d{2}$/.test(a.date)||!a.time)throw new Error('Complete nombre, fecha y horario.');sh.appendRow([Utilities.getUuid(),clean(a.name),clean(a.city),clean(a.address),"'"+a.date,clean(a.time),clean(a.reason),clean(a.notes),'Pendiente']);return listAppointments();}finally{lock.releaseLock();}}
function completeAppointment(id){requireOwner_();const lock=LockService.getScriptLock();lock.waitLock(10000);try{const sh=appointmentSheet_();const rows=sh.getDataRange().getDisplayValues();const i=rows.findIndex(r=>r[0]===id);if(i<1)throw new Error('Visita no encontrada');sh.getRange(i+1,9).setValue('Completada');return listAppointments();}finally{lock.releaseLock();}}
