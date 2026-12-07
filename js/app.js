const $ = (id) => document.getElementById(id);
const brl = (n) => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL",maximumFractionDigits:2}).format(Number(n)||0);
const int = (n) => new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Number(n)||0);
const palette = ["#3985ff","#25c69a","#a78bfa","#f4b860","#f07178","#54c6eb","#d68cff","#a6b5c8"];
const charts = {};
const chartDefaults = {
  responsive:true, maintainAspectRatio:false,
  plugins:{legend:{labels:{color:"#aab3c2",usePointStyle:true,boxWidth:7,font:{family:"DM Sans",size:10}}},tooltip:{callbacks:{label:(ctx)=>`${ctx.dataset.label||ctx.label}: ${typeof ctx.raw==="number" && ctx.dataset.money ? brl(ctx.raw) : ctx.raw}`}}},
  scales:{x:{ticks:{color:"#929baa",font:{size:10}},grid:{color:"#ffffff08"}},y:{ticks:{color:"#929baa",font:{size:10}},grid:{color:"#ffffff10"}}}
};
function makeChart(id,type,data,options={}) {
  const canvas=$(id); if(!canvas) return;
  if(charts[id]) charts[id].destroy();
  charts[id]=new Chart(canvas,{type,data,options:{...chartDefaults,...options}});
}
function moneyDataset(label,data,color) { return {label,data,backgroundColor:color,borderColor:color,borderRadius:6,borderWidth:1,money:true}; }
function render(data) {
  $("setupNotice").style.display="none";
  const s=data.summary||{};
  $("kpiConsultants").textContent=int(s.consultants);
  $("kpiSales").textContent=brl(s.sales);
  $("kpiPayable").textContent=brl(s.payable);
  $("kpiProfit").textContent=brl(s.profitForecast);
  $("profitPayable").textContent=brl(s.payable);
  $("profitCommission").textContent=brl(s.commission);
  $("profitForecast").textContent=brl(s.profitForecast);
  $("pendingCount").textContent=int(s.pendingCount);
  $("debtTotal").textContent=brl(s.debtTotal);
  $("spcCount").textContent=int(s.spcCount);
  $("visitCount").textContent=int(s.visits);
  $("bagCount").textContent=int(s.bagRecords);
  $("bagDelivered").textContent=int(s.bagDelivered);
  const weeks=data.weeks||[];
  const weekLabels=weeks.map(x=>x.label);
  makeChart("overviewWeekly","bar",{labels:weekLabels,datasets:[moneyDataset("Ventas",weeks.map(x=>x.sales),palette[0])]}, {plugins:{legend:{display:false}}});
  makeChart("weeklyCompare","bar",{labels:weekLabels,datasets:[moneyDataset("Ventas",weeks.map(x=>x.sales),palette[0]),moneyDataset("A pagar",weeks.map(x=>x.payable),palette[1])]}, {scales:{x:{ticks:{color:"#929baa"},grid:{display:false}},y:{ticks:{color:"#929baa",callback:v=>"R$ "+v.toLocaleString("pt-BR")},grid:{color:"#ffffff10"}}}});
  makeChart("commissionChart","bar",{labels:weekLabels,datasets:[moneyDataset("Comisión registrada",weeks.map(x=>x.commission),palette[3]),moneyDataset("Lucro previsto",weeks.map(x=>x.profitForecast||0),palette[0])]}, {plugins:{legend:{display:false}},scales:{y:{ticks:{color:"#929baa",callback:v=>"R$ "+v.toLocaleString("pt-BR")}}}});
  const national=data.nationalities||[];
  const natLabels=national.map(x=>x.label);
  const natValues=national.map(x=>x.count);
  const natCfg={labels:natLabels,datasets:[{data:natValues,backgroundColor:palette,borderColor:"#1b1f27",borderWidth:3,hoverOffset:5}]};
  const doughnutOpts={cutout:"70%",plugins:{legend:{display:false}}};
  makeChart("overviewNationality","doughnut",natCfg,doughnutOpts);
  makeChart("nationalityChart","doughnut",natCfg,doughnutOpts);
  $("nationalityLegend").innerHTML=national.map((x,i)=>`<span class="legend-item"><i class="legend-dot" style="background:${palette[i%palette.length]}"></i>${escapeHtml(x.label)} · ${int(x.count)}</span>`).join("");
  $("nationalityTable").innerHTML=national.map((x,i)=>`<tr><td>${escapeHtml(x.label)}</td><td>${int(x.count)}</td><td>${s.consultants?((x.count/s.consultants)*100).toFixed(1).replace(".",",")+"%":"—"}</td></tr>`).join("");
  const cities=data.cities||[];
  makeChart("cityChart","bar",{labels:cities.slice(0,12).map(x=>x.label),datasets:[moneyDataset("Ventas",cities.slice(0,12).map(x=>x.sales),palette[0])]}, {indexAxis:"y",plugins:{legend:{display:false}},scales:{x:{ticks:{color:"#929baa",callback:v=>"R$ "+v.toLocaleString("pt-BR")}},y:{ticks:{color:"#c5ccd7"},grid:{display:false}}}});
  $("cityTable").innerHTML=cities.map(x=>`<tr><td>${escapeHtml(x.label)}</td><td>${int(x.count)}</td><td>${brl(x.sales)}</td><td>${brl(x.payable)}</td></tr>`).join("");
  const pay=data.paymentStatuses||[];
  makeChart("paymentsChart","bar",{labels:pay.map(x=>x.label),datasets:[{label:"Registros",data:pay.map(x=>x.count),backgroundColor:palette,borderRadius:6}]},{indexAxis:"y",plugins:{legend:{display:false}},scales:{x:{ticks:{color:"#929baa",precision:0}},y:{ticks:{color:"#c5ccd7"},grid:{display:false}}}});
  const bags=data.bagStatuses||[];
  const visitData=[...(data.visitStatuses||[]),...bags];
  makeChart("visitsChart","bar",{labels:visitData.map(x=>x.label),datasets:[{label:"Registros",data:visitData.map(x=>x.count),backgroundColor:palette,borderRadius:6}]},{indexAxis:"y",plugins:{legend:{display:false}},scales:{x:{ticks:{color:"#929baa",precision:0}},y:{ticks:{color:"#c5ccd7"},grid:{display:false}}}});
  const months=data.months||[];
  makeChart("monthlyChart","line",{labels:months.map(x=>x.label),datasets:[{label:"Ventas",data:months.map(x=>x.sales),borderColor:palette[0],backgroundColor:"#3985ff22",fill:true,tension:.35,pointRadius:3,money:true},{label:"A pagar",data:months.map(x=>x.payable),borderColor:palette[1],backgroundColor:"transparent",tension:.35,pointRadius:3,money:true}]},{scales:{y:{ticks:{color:"#929baa",callback:v=>"R$ "+v.toLocaleString("pt-BR")}}}});
  const when=new Date(data.generatedAt||Date.now()).toLocaleString("pt-BR");
  $("updatedAt").textContent="Actualizado: "+when;
  $("footerUpdated").textContent=when;
}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function loadData(){
  const url=window.DASHBOARD_CONFIG?.API_URL;
  if(!url||url.includes("PEGAR_AQUI")){
    $("setupNotice").style.display="block";
    $("updatedAt").textContent="Sin configurar";
    return;
  }
  const btn=$("refreshBtn"); btn.disabled=true; btn.classList.add("loading");
  try{
    const response=await fetch(url,{cache:"no-store"});
    if(!response.ok) throw new Error("HTTP "+response.status);
    const data=await response.json();
    if(data.error) throw new Error(data.error);
    render(data);
  }catch(err){
    $("setupNotice").style.display="block";
    $("setupNotice").innerHTML="<strong>No fue posible cargar los datos.</strong> Verifique la URL del Apps Script y que la implementación permita acceso público. Detalle: "+escapeHtml(err.message);
    $("updatedAt").textContent="Error de conexión";
  }finally{btn.disabled=false;btn.classList.remove("loading");}
}
$("refreshBtn").addEventListener("click",loadData);
$("menuBtn").addEventListener("click",()=>{$("sidebar").classList.add("open");$("scrim").classList.add("show");});
$("scrim").addEventListener("click",()=>{$("sidebar").classList.remove("open");$("scrim").classList.remove("show");});
document.querySelectorAll(".nav-link").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".nav-link").forEach(n=>n.classList.remove("active"));a.classList.add("active");$("sidebar").classList.remove("open");$("scrim").classList.remove("show");}));
loadData();
setInterval(loadData,5*60*1000);
