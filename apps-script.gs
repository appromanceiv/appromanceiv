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
  try {
    const result = buildDashboardData_();
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({error: String(err)}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function buildDashboardData_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const now = new Date();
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
      weekCount++; totals.consultants++;

      let city=cityI>=0?String(row[cityI]||"").trim():"";
      if(city) lastCity=city; else city=lastCity;
      const nationality=natI>=0?String(row[natI]||"").trim():"";
      const sales=salesI>=0?toNumber_(row[salesI]):0;
      const payable=payableI>=0?toNumber_(row[payableI]):0;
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
      statusValues.forEach(st=>{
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

      if(debtI>=0 && row[debtI]!=="" && row[debtI]!==null){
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
        return value>0?value:null;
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
