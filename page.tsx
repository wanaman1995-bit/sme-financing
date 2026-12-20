"use client";

import { Fragment, useMemo, useState } from "react";
import { Building2, Calculator, ClipboardPaste, Copy, Download, FileText, Gauge, Plus, ShieldCheck } from "lucide-react";

type Financials = { year: string; accountType:string; auditor:string; qualified:string; revenue: number; gp: number; pbt: number; otherIncome:number; ebitda: number; currentAssets: number; currentLiabilities: number; totalDebt: number; totalLiabilities:number; bankFacilities:number; interestExpense:number; annualDebtService:number; tnw: number; debtors: number; inventory: number; creditors: number };
type FacilityRow = { facilityType: string; purpose: string; limit: number; pricing: string };
type SecurityRow = { proposedFacility: string; security: string };
type SalesRow = { product: string; sales: number; marketShare: number; area: string };
type PartyRow = { name: string; term: string; share: number };
type ShareholderRow = { name:string; id:string; birthOrIncorp:string; shares:number; percentage:number; gcif:string; connected:string };
type DirectorRow = { name:string; id:string; birthDate:string; age:number; monthlyIncome:string; gcif:string; connected:string };
type AmdMonth = { month:string; cr:number; dr:number; closing:number };
type AmdAccount = { bank:string; accountNo:string; months:AmdMonth[] };
type CashflowSection = "operatingInflow"|"operatingOutflow"|"investing"|"shareholder"|"drawdown"|"repayment";
type CustomCashflowRow = { id:number; section:CashflowSection; label:string; values:number[] };
type CashflowOverrides = { sales:(number|null)[]; otherIncome:(number|null)[]; salesGrowthPct:number[]; otherIncomeGrowthPct:number[]; cogsPct:(number|null)[]; adminPct:(number|null)[]; existingDebt:(number|null)[]; proposedDebt:(number|null)[] };
type WcrCase = { heading:string; period:string; sales:number; debtor:number; creditor:number; stock:number; additional:number };
type WcrFacility = { id:number; name:string; type:"proposed"|"existing"; historical:number; buffered:number };
type SwotKey = "strengths"|"weaknesses"|"opportunities"|"threats";
type SwotData = Record<SwotKey,string[]>;
type FinancialRow = { section?:string; label:string; field?:keyof Financials; value:(r:Financials)=>number; format?:"money"|"percent"|"ratio"|"days" };
const initial: Financials[] = [
  { year: "FY2023", accountType:"Audited", auditor:"", qualified:"No", revenue: 8200000, gp: 1435000, pbt: 410000, otherIncome:0, ebitda: 620000, currentAssets: 2900000, currentLiabilities: 2050000, totalDebt: 1720000, totalLiabilities:2050000, bankFacilities:1250000, interestExpense:90000, annualDebtService:420000, tnw: 1640000, debtors: 1010000, inventory: 820000, creditors: 710000 },
  { year: "FY2024", accountType:"Audited", auditor:"", qualified:"No", revenue: 9650000, gp: 1785000, pbt: 565000, otherIncome:0, ebitda: 810000, currentAssets: 3420000, currentLiabilities: 2240000, totalDebt: 1890000, totalLiabilities:2240000, bankFacilities:1450000, interestExpense:105000, annualDebtService:450000, tnw: 2070000, debtors: 1160000, inventory: 990000, creditors: 790000 },
  { year: "FY2025", accountType:"Management", auditor:"N/A", qualified:"No", revenue: 11200000, gp: 2210000, pbt: 735000, otherIncome:0, ebitda: 1040000, currentAssets: 3980000, currentLiabilities: 2510000, totalDebt: 2110000, totalLiabilities:2510000, bankFacilities:1650000, interestExpense:120000, annualDebtService:520000, tnw: 2610000, debtors: 1390000, inventory: 1180000, creditors: 880000 },
];
const money = (n: number) => new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR", maximumFractionDigits: 0 }).format(n || 0);
const pct = (n: number) => `${(n || 0).toFixed(1)}%`;
const num = (v: string) => Number(v.replace(/,/g, "")) || 0;
const trendPct = (current:number, previous:number) => previous === 0 ? null : (current-previous)/Math.abs(previous)*100;
const trendText = (current:number, previous:number) => { const change=trendPct(current,previous); return change===null?"—":`${change.toFixed(2)}%`; };
const costOfSales = (r:Financials) => Math.max(r.revenue-r.gp,0);
const financialRows:FinancialRow[] = [
  {section:"Financial Highlights",label:"Turnover",field:"revenue",value:r=>r.revenue,format:"money"},
  {label:"Gross Profit",field:"gp",value:r=>r.gp,format:"money"},
  {label:"Gross Profit Margin",value:r=>r.revenue?r.gp/r.revenue*100:0,format:"percent"},
  {label:"Pretax Profit / Loss",field:"pbt",value:r=>r.pbt,format:"money"},
  {label:"Pretax Profit Margin",value:r=>r.revenue?r.pbt/r.revenue*100:0,format:"percent"},
  {label:"Other Income (if any)",field:"otherIncome",value:r=>r.otherIncome,format:"money"},
  {label:"Tangible Net Worth",field:"tnw",value:r=>r.tnw,format:"money"},
  {label:"Current Assets",field:"currentAssets",value:r=>r.currentAssets,format:"money"},
  {label:"Current Liabilities",field:"currentLiabilities",value:r=>r.currentLiabilities,format:"money"},
  {label:"Current Ratio",value:r=>r.currentLiabilities?r.currentAssets/r.currentLiabilities:0,format:"ratio"},
  {label:"Net Working Capital",value:r=>r.currentAssets-r.currentLiabilities,format:"money"},
  {label:"Earnings Before Interest, Tax, Depreciation & Amortisation (EBITDA)",field:"ebitda",value:r=>r.ebitda,format:"money"},
  {section:"Asset Management Ratios",label:"Trade Debtors",field:"debtors",value:r=>r.debtors,format:"money"},
  {label:"Debtors Collection Period",value:r=>r.revenue?r.debtors/r.revenue*365:0,format:"days"},
  {label:"Trade Creditors",field:"creditors",value:r=>r.creditors,format:"money"},
  {label:"Creditors Payment Period",value:r=>costOfSales(r)?r.creditors/costOfSales(r)*365:0,format:"days"},
  {label:"Inventory",field:"inventory",value:r=>r.inventory,format:"money"},
  {label:"Stock Turnover Period",value:r=>costOfSales(r)?r.inventory/costOfSales(r)*365:0,format:"days"},
  {label:"Net Working Capital Requirement (NWCR)",value:r=>r.revenue/365*Math.max((r.revenue?r.debtors/r.revenue*365:0)+(costOfSales(r)?r.inventory/costOfSales(r)*365:0)-(costOfSales(r)?r.creditors/costOfSales(r)*365:0),0),format:"money"},
  {section:"Debt Management Ratios",label:"Total Liabilities",field:"totalLiabilities",value:r=>r.totalLiabilities,format:"money"},
  {label:"Total Liabilities to TNW",value:r=>r.tnw?r.totalLiabilities/r.tnw:0,format:"ratio"},
  {label:"Total Debt",field:"totalDebt",value:r=>r.totalDebt,format:"money"},
  {label:"Adjusted Gearing",value:r=>r.tnw?r.totalDebt/r.tnw:0,format:"ratio"},
  {label:"Bank Facilities",field:"bankFacilities",value:r=>r.bankFacilities,format:"money"},
  {label:"Bank Facilities to TNW",value:r=>r.tnw?r.bankFacilities/r.tnw:0,format:"ratio"},
  {label:"Interest Expense",field:"interestExpense",value:r=>r.interestExpense,format:"money"},
  {label:"Interest Cover Ratio",value:r=>r.interestExpense?r.ebitda/r.interestExpense:0,format:"ratio"},
  {label:"Annual Debt Service",field:"annualDebtService",value:r=>r.annualDebtService,format:"money"},
  {label:"Debt Service Coverage",value:r=>r.annualDebtService?r.ebitda/r.annualDebtService:0,format:"ratio"},
  {label:"Debt Over EBITDA",value:r=>r.ebitda?r.totalDebt/r.ebitda:0,format:"ratio"},
];
const financialDisplay = (value:number,format:FinancialRow["format"]) => format==="money"?value.toLocaleString("en-MY",{minimumFractionDigits:2,maximumFractionDigits:2}):format==="percent"?`${value.toFixed(2)}%`:format==="days"?value.toFixed(2):`${value.toFixed(2)}x`;
const projectCashflow = (directCostGrowth:number, income:number, cogsRatio:number, directCost:number, operatingCostRatio:number, otherIncomeRate:number, taxation:number, capex:number, equity:number, shareholderLoan:number, drawdown:number, existingDebt:number, proposedDebt:number, openingCash:number, customRows:CustomCashflowRow[], overrides:CashflowOverrides) => {
  let cash = openingCash;
  let previousSales = income;
  let previousOtherIncome = income*otherIncomeRate/100;
  return Array.from({length:7},(_,i)=>{
    const extras=(section:CashflowSection)=>customRows.filter(r=>r.section===section).reduce((sum,r)=>sum+(r.values[i]||0),0);
    const salesGrowthPct=overrides.salesGrowthPct[i]??5;
    const otherIncomeGrowthPct=overrides.otherIncomeGrowthPct[i]??5;
    const sales=overrides.sales[i]??previousSales*(1+salesGrowthPct/100);
    const otherIncome=overrides.otherIncome[i]??previousOtherIncome*(1+otherIncomeGrowthPct/100);
    const cogsPct=overrides.cogsPct[i]??cogsRatio*100, adminPct=overrides.adminPct[i]??operatingCostRatio*100;
    const cogs=sales*cogsPct/100, operatingCost=sales*adminPct/100;
    const stressedDirectCost=directCost*Math.pow(1+directCostGrowth,i+1);
    const totalOperatingInflow=sales+otherIncome+extras("operatingInflow");
    const totalOperatingOutflow=cogs+operatingCost+stressedDirectCost+extras("operatingOutflow");
    const operatingBeforeTax=totalOperatingInflow-totalOperatingOutflow;
    const cashGenerated=operatingBeforeTax-taxation;
    const investingCashflow=capex+extras("investing");
    const operationBeforeFinancing=cashGenerated-investingCashflow;
    const shareholderContribution=equity+shareholderLoan+extras("shareholder");
    const cashBeforeBank=operationBeforeFinancing+shareholderContribution;
    const bankDrawdown=(i===0?drawdown:0)+extras("drawdown");
    const existingDebtRepayment=overrides.existingDebt[i]??existingDebt;
    const proposedDebtRepayment=overrides.proposedDebt[i]??proposedDebt;
    const totalRepayment=existingDebtRepayment+proposedDebtRepayment+extras("repayment");
    const financingCashflow=bankDrawdown-totalRepayment;
    const netAfterFinancing=cashBeforeBank+financingCashflow;
    const yearOpening=cash, closingCash=yearOpening+netAfterFinancing;
    const dscr=totalRepayment?(netAfterFinancing+totalRepayment)/totalRepayment:0;
    const accumulatedDscr=totalRepayment?(closingCash+totalRepayment)/totalRepayment:0;
    cash=closingCash;
    previousSales=sales;
    previousOtherIncome=otherIncome;
    return {year:`Y${i+1}`,salesGrowthPct,otherIncomeGrowthPct,sales,otherIncome,totalOperatingInflow,cogsPct,adminPct,cogs,operatingCost,directCost:stressedDirectCost,totalOperatingOutflow,operatingBeforeTax,taxation,cashGenerated,investingCashflow,operationBeforeFinancing,equity,shareholderLoan,shareholderContribution,cashBeforeBank,bankDrawdown,existingDebt:existingDebtRepayment,proposedDebt:proposedDebtRepayment,totalRepayment,financingCashflow,netAfterFinancing,openingCash:yearOpening,closingCash,dscr,accumulatedDscr};
  });
};

export default function Home() {
  const [notes,setNotes]=useState<Record<number,Record<string,string>>>({5:{},15:{}});
  const comments=(rate:number,readOnly=false)=><FlowComments key={rate} rate={rate} notes={notes[rate]} readOnly={readOnly}
    update={(label,value)=>setNotes(prev=>({...prev,[rate]:{...prev[rate],[label]:value}}))}/>;
  const [company, setCompany] = useState("Demo SME Sdn. Bhd.");
  const [brn, setBrn] = useState("");
  const [industry, setIndustry] = useState("Wholesale & Retail Trade");
  const [natureOfBusiness, setNatureOfBusiness] = useState("Wholesale and retail trading of consumer products, including procurement, warehousing and distribution to business and retail customers.");
  const [purpose, setPurpose] = useState("Working capital for inventory purchases and bridging of receivables");
  const [customerBg, setCustomerBg] = useState("Established SME customer managed by experienced key personnel with an acceptable business track record.");
  const [companyBg, setCompanyBg] = useState("Principal activities comprise wholesale and retail trading, supported by recurring customers and established suppliers.");
  const [shareholders,setShareholders] = useState<ShareholderRow[]>([
    {name:"Director A",id:"",birthOrIncorp:"",shares:700000,percentage:70,gcif:"",connected:"No"},
    {name:"Director B",id:"",birthOrIncorp:"",shares:300000,percentage:30,gcif:"",connected:"No"},
  ]);
  const [directors,setDirectors] = useState<DirectorRow[]>([
    {name:"Director A",id:"",birthDate:"",age:45,monthlyIncome:"Above RM8,000 to RM15,000",gcif:"",connected:"No"},
    {name:"Director B",id:"",birthDate:"",age:40,monthlyIncome:"Above RM5,000 to RM8,000",gcif:"",connected:"No"},
  ]);
  const [fiFacilities, setFiFacilities] = useState("Existing banking facilities: Cashline RM500,000 and term financing RM750,000; conduct satisfactory.");
  const [justification, setJustification] = useState("Additional working capital is required to fund higher purchases arising from sales growth and to bridge the collection period.");
  const [bankIncome, setBankIncome] = useState(185000);
  const [bankCost, setBankCost] = useState(72000);
  const [amdAccounts,setAmdAccounts] = useState<AmdAccount[]>([
    {bank:"Maybank",accountNo:"",months:[
      {month:"Feb-26",cr:900000,dr:900000,closing:500000},{month:"Mar-26",cr:900000,dr:900000,closing:500000},{month:"Apr-26",cr:900000,dr:900000,closing:500000},{month:"May-26",cr:900000,dr:900000,closing:500000},{month:"Jun-26",cr:900000,dr:900000,closing:500000},{month:"Jul-26",cr:900000,dr:900000,closing:500000}
    ]},
    {bank:"Maybank",accountNo:"",months:[
      {month:"Feb-26",cr:900000,dr:900000,closing:500000},{month:"Mar-26",cr:900000,dr:900000,closing:500000},{month:"Apr-26",cr:900000,dr:900000,closing:500000},{month:"May-26",cr:900000,dr:900000,closing:500000},{month:"Jun-26",cr:900000,dr:900000,closing:500000},{month:"Jul-26",cr:900000,dr:900000,closing:500000}
    ]},
  ]);
  const [otherAmd,setOtherAmd] = useState([{bank:"RHB",accountNo:"",amd:300000}]);
  const [facilities, setFacilities] = useState<FacilityRow[]>([
    { facilityType: "CMTF-i / GGSM 4/-i", purpose: "For working capital requirements", limit: 1000000, pricing: "BFR + 0.50% p.a." },
    { facilityType: "Cashline-i / GGSM 4/-i", purpose: "For working capital requirements", limit: 1500000, pricing: "BFR + 0.50% p.a." },
    { facilityType: "Invoice Financing-i / GGSM 4/-i", purpose: "To finance purchase of Shariah-compliant trade-related goods from local and overseas suppliers", limit: 3000000, pricing: "COF + 1.00% p.a." },
  ]);
  const [securities, setSecurities] = useState<SecurityRow[]>([
    {
      proposedFacility: "CMTF-i / GGSM-i 4\nCashline-i / GGSM-i 4\nInvoice Financing-i / GGSM-i 4",
      security: "1. 80% SJPP Guarantee cover under Government Guarantee Scheme MADANI-i (GGSM-i) of RM4,400,000.\n\n2. Joint and Several Guarantee of RM5,500,000 by the directors.",
    },
  ]);
  const [swot,setSwot] = useState<SwotData>({
    strengths:["Experienced management team with an established operating track record.","Recurring customer base and established supplier relationships."],
    weaknesses:["Working-capital reliance arising from the timing gap between purchases and collections.","Customer or supplier concentration may expose the business to counterparty dependency."],
    opportunities:["Potential to expand sales through wider market coverage and new customer segments.","Additional financing can support higher inventory purchases and business growth."],
    threats:["Competitive pricing and rising operating costs may compress profit margins.","Slower collections or weaker demand may pressure liquidity and debt-servicing capacity."],
  });
  const [salesMix, setSalesMix] = useState<SalesRow[]>([
    { product:"Computer & other related accessories",sales:80,marketShare:30,area:"Kelantan / Terengganu" },
    { product:"Repair services",sales:20,marketShare:15,area:"Kelantan / Terengganu" },
    { product:"Other products / services",sales:0,marketShare:0,area:"" },
  ]);
  const [buyers, setBuyers] = useState<PartyRow[]>([
    { name:"Individual / NGO",term:"60 days",share:60 },{ name:"Government agencies",term:"90 days",share:35 },{ name:"Others",term:"Cash",share:5 },
  ]);
  const [suppliers, setSuppliers] = useState<PartyRow[]>([
    { name:"Acer",term:"Cash",share:30 },{ name:"Samsung",term:"Cash",share:20 },{ name:"Other suppliers",term:"30–60 days",share:50 },
  ]);
  const [tenure, setTenure] = useState(7);
  const [rate, setRate] = useState(6.5);
  const [annualDebt, setAnnualDebt] = useState(520000);
  const [baseDirectCost, setBaseDirectCost] = useState(350000);
  const [baseOperatingCost, setBaseOperatingCost] = useState(820000);
  const [otherIncomeRate,setOtherIncomeRate] = useState(0.6);
  const [taxation,setTaxation] = useState(0);
  const [capitalExpenditure,setCapitalExpenditure] = useState(0);
  const [equityInjection,setEquityInjection] = useState(0);
  const [shareholderLoan,setShareholderLoan] = useState(0);
  const [bankDrawdown,setBankDrawdown] = useState(0);
  const [openingCash,setOpeningCash] = useState(500000);
  const [customRows5,setCustomRows5] = useState<CustomCashflowRow[]>([]);
  const [customRows15,setCustomRows15] = useState<CustomCashflowRow[]>([]);
  const [otherIncomeLabel5,setOtherIncomeLabel5] = useState("Other income");
  const [otherIncomeLabel15,setOtherIncomeLabel15] = useState("Other income");
  const [cashflowOverrides5,setCashflowOverrides5] = useState<CashflowOverrides>({sales:Array(7).fill(null),otherIncome:Array(7).fill(null),salesGrowthPct:Array(7).fill(5),otherIncomeGrowthPct:Array(7).fill(5),cogsPct:Array(7).fill(null),adminPct:Array(7).fill(null),existingDebt:Array(7).fill(null),proposedDebt:Array(7).fill(null)});
  const [cashflowOverrides15,setCashflowOverrides15] = useState<CashflowOverrides>({sales:Array(7).fill(null),otherIncome:Array(7).fill(null),salesGrowthPct:Array(7).fill(5),otherIncomeGrowthPct:Array(7).fill(5),cogsPct:Array(7).fill(null),adminPct:Array(7).fill(null),existingDebt:Array(7).fill(null),proposedDebt:Array(7).fill(null)});
  const [financials, setFinancials] = useState(initial);
  const [wcrHistorical,setWcrHistorical] = useState<WcrCase>({heading:"Historical",period:"FYE12/2023",sales:11200000,debtor:4,creditor:14,stock:60,additional:0});
  const [wcrBuffered,setWcrBuffered] = useState<WcrCase>({heading:"Actual with additional buffer 30 days",period:"FYE12/2023",sales:11200000,debtor:5,creditor:14,stock:60,additional:30});
  const [wcrFacilities,setWcrFacilities] = useState<WcrFacility[]>([
    {id:1,name:"Proposed Cashline-i",type:"proposed",historical:1500000,buffered:1500000},{id:2,name:"Proposed IF-i",type:"proposed",historical:2000000,buffered:2000000},{id:3,name:"OD",type:"existing",historical:2000000,buffered:2000000},{id:4,name:"Tradeline-i",type:"existing",historical:2500000,buffered:2500000},
  ]);
  const [tab, setTab] = useState<"analysis" | "proposal">("analysis");
  const facility = facilities.reduce((sum, row) => sum + row.limit, 0);
  const latest = financials.at(-1)!;
  const prior = financials.at(-2)!;
  const calc = useMemo(() => {
    const growth = prior.revenue ? ((latest.revenue / prior.revenue) - 1) * 100 : 0;
    const gpm = latest.revenue ? latest.gp / latest.revenue * 100 : 0;
    const pbtm = latest.revenue ? latest.pbt / latest.revenue * 100 : 0;
    const current = latest.currentLiabilities ? latest.currentAssets / latest.currentLiabilities : 0;
    const gearing = latest.tnw ? latest.totalDebt / latest.tnw : 0;
    const instalment = facility && tenure ? (facility * (1 + rate / 100 * tenure)) / (tenure * 12) : 0;
    const totalDebtService = annualDebt + instalment * 12;
    const dscr = totalDebtService ? latest.ebitda / totalDebtService : 0;
    const dcp = latest.revenue ? latest.debtors / latest.revenue * 365 : 0;
    const ihp = latest.gp < latest.revenue ? latest.inventory / (latest.revenue - latest.gp) * 365 : 0;
    const ccp = latest.gp < latest.revenue ? latest.creditors / (latest.revenue - latest.gp) * 365 : 0;
    const nwcr = latest.revenue / 365 * Math.max(dcp + ihp - ccp, 0);
    const netBankIncome = bankIncome - bankCost;
    const bankAmd = amdAccounts.reduce((s,a)=>s+(a.months.length?a.months.reduce((x,m)=>x+m.cr,0)/a.months.length:0),0);
    const totalAmd = bankAmd + otherAmd.reduce((s,r)=>s+r.amd,0);
    const annualisedAmd = totalAmd * 12;
    return { growth, gpm, pbtm, current, gearing, instalment, totalDebtService, dscr, dcp, ihp, ccp, nwcr, netBankIncome, totalAmd, annualisedAmd };
  }, [latest, prior, facility, tenure, rate, annualDebt, bankIncome, bankCost, amdAccounts, otherAmd]);
  const update = (i: number, key: keyof Financials, value: string) => setFinancials(rows => rows.map((r, x) => x === i ? { ...r, [key]: ["year","accountType","auditor","qualified"].includes(key) ? value : num(value) } : r));
  const updateFacility = (i:number, key:keyof FacilityRow, value:string) => setFacilities(rows => rows.map((r,x) => x===i ? {...r,[key]:key==="limit"?num(value):value}:r));
  const updateSecurity = (i:number, key:keyof SecurityRow, value:string) => setSecurities(rows => rows.map((r,x) => x===i ? {...r,[key]:value}:r));
  const updateSwot = (key:SwotKey,i:number,value:string) => setSwot(current=>({...current,[key]:current[key].map((item,x)=>x===i?value:item)}));
  const addSwot = (key:SwotKey) => setSwot(current=>({...current,[key]:[...current[key],""]}));
  const removeSwot = (key:SwotKey,i:number) => setSwot(current=>({...current,[key]:current[key].filter((_,x)=>x!==i)}));
  const updateSales = (i:number,key:keyof SalesRow,value:string) => setSalesMix(rows=>rows.map((r,x)=>x===i?{...r,[key]:key==="sales"||key==="marketShare"?num(value):value}:r));
  const updateParty = (setter:React.Dispatch<React.SetStateAction<PartyRow[]>>,i:number,key:keyof PartyRow,value:string) => setter(rows=>rows.map((r,x)=>x===i?{...r,[key]:key==="share"?num(value):value}:r));
  const updateShareholder = (i:number,key:keyof ShareholderRow,value:string) => setShareholders(rows=>rows.map((r,x)=>x===i?{...r,[key]:key==="shares"||key==="percentage"?num(value):value}:r));
  const updateDirector = (i:number,key:keyof DirectorRow,value:string) => setDirectors(rows=>rows.map((r,x)=>x===i?{...r,[key]:key==="age"?num(value):value}:r));
  const updateAmdMonth = (ai:number,mi:number,key:keyof AmdMonth,value:string) => setAmdAccounts(rows=>rows.map((a,x)=>x===ai?{...a,months:a.months.map((m,y)=>y===mi?{...m,[key]:key==="month"?value:num(value)}:m)}:a));
  const updateAmdAccount = (ai:number,key:"bank"|"accountNo",value:string) => setAmdAccounts(rows=>rows.map((a,x)=>x===ai?{...a,[key]:value}:a));
  const addAmdMonth = (ai:number) => setAmdAccounts(rows=>rows.map((a,x)=>x===ai?{...a,months:[...a.months,{month:"",cr:900000,dr:900000,closing:500000}]}:a));
  const removeAmdMonth = (ai:number,mi:number) => setAmdAccounts(rows=>rows.map((a,x)=>x===ai?{...a,months:a.months.filter((_,y)=>y!==mi)}:a));
  const risk = calc.dscr >= 1.25 && calc.current >= 1.1 && calc.gearing <= 2.5 ? "Supportable" : calc.dscr >= 1 ? "Needs mitigation" : "High repayment risk";
  const cogsRatio=latest.revenue?(latest.revenue-latest.gp)/latest.revenue:0;
  const operatingCostRatio=latest.revenue?baseOperatingCost/latest.revenue:0;
  const wcrCycle=(c:WcrCase)=>Math.max(c.debtor-c.creditor+c.stock+c.additional,0);
  const wcrValue=(c:WcrCase)=>c.sales/365*wcrCycle(c);
  const historicalWcr=wcrValue(wcrHistorical), bufferedWcr=wcrValue(wcrBuffered);
  const historicalProposal=wcrFacilities.filter(r=>r.type==="proposed").reduce((s,r)=>s+r.historical,0), bufferedProposal=wcrFacilities.filter(r=>r.type==="proposed").reduce((s,r)=>s+r.buffered,0);
  const historicalFacilities=wcrFacilities.reduce((s,r)=>s+r.historical,0), bufferedFacilities=wcrFacilities.reduce((s,r)=>s+r.buffered,0);
  const cf5 = projectCashflow(0.05,latest.revenue,cogsRatio,baseDirectCost,operatingCostRatio,otherIncomeRate,taxation,capitalExpenditure,equityInjection,shareholderLoan,bankDrawdown,annualDebt,calc.instalment*12,openingCash,customRows5,cashflowOverrides5);
  const cf15 = projectCashflow(0.15,latest.revenue,cogsRatio,baseDirectCost,operatingCostRatio,otherIncomeRate,taxation,capitalExpenditure,equityInjection,shareholderLoan,bankDrawdown,annualDebt,calc.instalment*12,openingCash,customRows15,cashflowOverrides15);

  return <main className="min-h-screen bg-[#f3f6f5] text-[#16251f]">
    <header className="border-b border-[#d6e0dc] bg-[#082c24] text-white"><div className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-4 lg:px-8">
      <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f4c448] text-[#082c24]"><Building2 size={21}/></span><div><h1 className="text-lg font-bold">SME Proposal Studio</h1><p className="text-xs text-[#b7d0c7]">Credit assessment workspace</p></div></div>
      <div className="header-actions flex items-center gap-2"><button className="pdf-button" onClick={()=>window.print()}><Download size={15}/> Download PDF</button><div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#d7e7e1]"><ShieldCheck size={15}/> Internal working tool</div></div>
    </div></header>
    <div className="mx-auto grid max-w-[1500px] gap-6 px-5 py-6 lg:grid-cols-[340px_1fr] lg:px-8">
      <aside className="space-y-4">
        <section className="panel"><div className="section-title"><FileText size={17}/> Proposal details</div>
          <label>Company name<input value={company} onChange={e=>setCompany(e.target.value)}/></label>
          <label>BRN No.<input value={brn} onChange={e=>setBrn(e.target.value)} placeholder="e.g. "/></label>
          <label>Industry<input value={industry} onChange={e=>setIndustry(e.target.value)}/></label>
          <label>Nature of business<textarea rows={4} value={natureOfBusiness} onChange={e=>setNatureOfBusiness(e.target.value)}/></label>
          <label>Financing purpose<textarea rows={3} value={purpose} onChange={e=>setPurpose(e.target.value)}/></label>
        </section>
        <section className="panel"><div className="section-title"><Building2 size={17}/> Background</div>
          <label>Customer background<textarea rows={4} value={customerBg} onChange={e=>setCustomerBg(e.target.value)}/></label>
          <label>Company background<textarea rows={4} value={companyBg} onChange={e=>setCompanyBg(e.target.value)}/></label>
          <label>Facilities enjoyed with other FIs<textarea rows={4} value={fiFacilities} onChange={e=>setFiFacilities(e.target.value)}/></label>
        </section>
        <section className="panel"><div className="section-title"><Calculator size={17}/> Facility request</div>
          <div className="rounded-xl bg-[#eef5f2] p-4"><p className="meta">Total proposed facilities</p><p className="mt-1 text-xl font-bold text-[#0b5948]">{money(facility)}</p></div>
          <div className="grid grid-cols-2 gap-3"><label>Tenure (years)<input type="number" value={tenure} onChange={e=>setTenure(num(e.target.value))}/></label><label>Rate (%)<input type="number" step="0.1" value={rate} onChange={e=>setRate(num(e.target.value))}/></label></div>
          <label>Existing annual debt service (RM)<input value={annualDebt} onChange={e=>setAnnualDebt(num(e.target.value))}/></label>
          <label>Base annual direct cost (RM)<input value={baseDirectCost} onChange={e=>setBaseDirectCost(num(e.target.value))}/></label>
          <label>Base annual operating cost (RM)<input value={baseOperatingCost} onChange={e=>setBaseOperatingCost(num(e.target.value))}/></label>
          <div className="mt-4 rounded-xl bg-[#eef5f2] p-4"><p className="meta">Indicative monthly instalment</p><p className="mt-1 text-xl font-bold text-[#0b5948]">{money(calc.instalment)}</p><div className="mt-3 border-t border-[#d5e4de] pt-3"><p className="meta">Total annual debt service</p><p className="mt-1 font-bold text-[#0b5948]">{money(calc.totalDebtService)}</p></div></div>
        </section>
        <section className="panel"><div className="section-title"><Gauge size={17}/> Bank relationship</div>
          <label>Facility requirement / justification<textarea rows={4} value={justification} onChange={e=>setJustification(e.target.value)}/></label>
          <label>Estimated annual Bank income (RM)<input value={bankIncome} onChange={e=>setBankIncome(num(e.target.value))}/></label>
          <label>Estimated annual funding / operating cost (RM)<input value={bankCost} onChange={e=>setBankCost(num(e.target.value))}/></label>
          <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl bg-[#eef5f2] p-3"><p className="meta">Net Bank income</p><p className="mt-1 font-bold text-[#0b5948]">{money(calc.netBankIncome)}</p></div><div className="rounded-xl bg-[#eef5f2] p-3"><p className="meta">Total AMD</p><p className="mt-1 font-bold text-[#0b5948]">{money(calc.totalAmd)}</p></div></div>
        </section>
        <section className="panel"><div className="section-title"><Calculator size={17}/> Cash-flow assumptions</div>
          <div className="grid grid-cols-2 gap-3"><label>Other income (% sales)<input type="number" step="0.1" value={otherIncomeRate} onChange={e=>setOtherIncomeRate(num(e.target.value))}/></label><label>Opening cash (RM)<input value={openingCash} onChange={e=>setOpeningCash(num(e.target.value))}/></label></div>
          <label>Annual taxation (RM)<input value={taxation} onChange={e=>setTaxation(num(e.target.value))}/></label>
          <label>Annual capital expenditure (RM)<input value={capitalExpenditure} onChange={e=>setCapitalExpenditure(num(e.target.value))}/></label>
          <div className="grid grid-cols-2 gap-3"><label>Equity injection (RM)<input value={equityInjection} onChange={e=>setEquityInjection(num(e.target.value))}/></label><label>Shareholder loan (RM)<input value={shareholderLoan} onChange={e=>setShareholderLoan(num(e.target.value))}/></label></div>
          <label>Bank borrowing drawdown in Y1 (RM)<input value={bankDrawdown} onChange={e=>setBankDrawdown(num(e.target.value))}/></label>
          <p className="meta mt-3">Sales rise 5% annually in both cases. Direct cost rises 5% in the base case and 15% in the sensitised case, following the uploaded template.</p>
        </section>
      </aside>
      <div className="min-w-0 space-y-5">
        <section className="overflow-hidden rounded-2xl bg-[#0f5a49] px-6 py-6 text-white shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#a8d4c8]">Credit snapshot</p><h2 className="mt-2 text-2xl font-bold">{company || "Untitled proposal"}</h2><p className="mt-1 text-sm text-[#cce4dd]">{industry} · Proposed {money(facility)}</p></div><span className={`status ${risk === "Supportable" ? "good" : risk === "Needs mitigation" ? "warn" : "bad"}`}>{risk}</span></div>
          <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-white/15 md:grid-cols-4"><Metric dark label="Revenue growth" value={pct(calc.growth)} note={`${money(prior.revenue)} → ${money(latest.revenue)}`}/><Metric dark label="Gross margin" value={pct(calc.gpm)} note={`PBT margin ${pct(calc.pbtm)}`}/><Metric dark label="Prospective DSR" value={`${calc.dscr.toFixed(2)}x`} note="EBITDA ÷ total debt service"/><Metric dark label="Gearing" value={`${calc.gearing.toFixed(2)}x`} note={`TNW ${money(latest.tnw)}`}/></div>
        </section>
        <section className="panel overflow-x-auto"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-base font-bold">Proposed Banking Facilities</h3><p className="meta mt-1">Facility structure, purpose, limit and pricing</p></div><button className="add-row" onClick={()=>setFacilities(rows=>[...rows,{facilityType:"New facility",purpose:"",limit:0,pricing:""}])}><Plus size={15}/> Add facility</button></div>
          <table className="facility-table"><thead><tr><th>Facility Type</th><th>Purpose</th><th>Limit (RM)</th><th>Pricing</th><th></th></tr></thead><tbody>
            {facilities.map((row,i)=><tr key={i}><td><textarea rows={2} value={row.facilityType} onChange={e=>updateFacility(i,"facilityType",e.target.value)}/></td><td><textarea rows={2} value={row.purpose} onChange={e=>updateFacility(i,"purpose",e.target.value)}/></td><td><input inputMode="decimal" value={row.limit} onChange={e=>updateFacility(i,"limit",e.target.value)}/></td><td><input value={row.pricing} onChange={e=>updateFacility(i,"pricing",e.target.value)}/></td><td><button className="remove-row" aria-label={`Remove ${row.facilityType}`} onClick={()=>setFacilities(rows=>rows.filter((_,x)=>x!==i))}>×</button></td></tr>)}
            <tr className="total-row"><td>TOTAL</td><td></td><td>{money(facility)}</td><td></td><td></td></tr>
          </tbody></table>
        </section>
        <section className="panel overflow-x-auto"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-base font-bold">Security Arrangements</h3><p className="meta mt-1">Proposed facilities and the corresponding security structure</p></div><button className="add-row" onClick={()=>setSecurities(rows=>[...rows,{proposedFacility:"",security:""}])}><Plus size={15}/> Add security</button></div>
          <table className="security-table"><thead><tr><th>Proposed Facility</th><th>Security</th><th></th></tr></thead><tbody>
            {securities.map((row,i)=><tr key={i}><td><textarea rows={6} value={row.proposedFacility} onChange={e=>updateSecurity(i,"proposedFacility",e.target.value)} placeholder="List proposed facility"/></td><td><textarea rows={6} value={row.security} onChange={e=>updateSecurity(i,"security",e.target.value)} placeholder="Describe guarantee, collateral or other security"/></td><td><button className="remove-row" aria-label="Remove security arrangement" onClick={()=>setSecurities(rows=>rows.filter((_,x)=>x!==i))}>×</button></td></tr>)}
          </tbody></table>
        </section>
        <section className="grid gap-5 xl:grid-cols-3">
          <BusinessTable title="Top 3 Composition of Sales / Services" total={salesMix.reduce((s,r)=>s+r.sales,0)} headers={["Product / Service","Sales (%)","Market Share (%) / Area"]}>
            {salesMix.map((r,i)=><tr key={i}><td>{i+1}</td><td><input value={r.product} onChange={e=>updateSales(i,"product",e.target.value)}/></td><td><input inputMode="decimal" value={r.sales} onChange={e=>updateSales(i,"sales",e.target.value)}/></td><td><div className="split-input"><input inputMode="decimal" value={r.marketShare} onChange={e=>updateSales(i,"marketShare",e.target.value)}/><input value={r.area} onChange={e=>updateSales(i,"area",e.target.value)}/></div></td></tr>)}
          </BusinessTable>
          <BusinessTable title="Major Buyers / Countries (Top 3)" total={buyers.reduce((s,r)=>s+r.share,0)} headers={["Buyer / Country","Term of Payment","Sales (%)"]}>
            {buyers.map((r,i)=><tr key={i}><td>{i+1}</td><td><input value={r.name} onChange={e=>updateParty(setBuyers,i,"name",e.target.value)}/></td><td><input value={r.term} onChange={e=>updateParty(setBuyers,i,"term",e.target.value)}/></td><td><input inputMode="decimal" value={r.share} onChange={e=>updateParty(setBuyers,i,"share",e.target.value)}/></td></tr>)}
          </BusinessTable>
          <BusinessTable title="Major Suppliers / Countries (Top 3)" total={suppliers.reduce((s,r)=>s+r.share,0)} headers={["Supplier / Country","Term of Payment","Purchases (%)"]}>
            {suppliers.map((r,i)=><tr key={i}><td>{i+1}</td><td><input value={r.name} onChange={e=>updateParty(setSuppliers,i,"name",e.target.value)}/></td><td><input value={r.term} onChange={e=>updateParty(setSuppliers,i,"term",e.target.value)}/></td><td><input inputMode="decimal" value={r.share} onChange={e=>updateParty(setSuppliers,i,"share",e.target.value)}/></td></tr>)}
          </BusinessTable>
        </section>
        <section className="panel overflow-x-auto"><div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="text-base font-bold">Major Shareholders</h3><p className="meta mt-1">Ownership and connected-party information</p></div><div className="flex items-center gap-2"><span className={"percent-total "+(shareholders.reduce((s,r)=>s+r.percentage,0)===100?"complete":"incomplete")}>{shareholders.reduce((s,r)=>s+r.percentage,0)}% total</span><button className="add-row" onClick={()=>setShareholders(r=>[...r,{name:"",id:"",birthOrIncorp:"",shares:0,percentage:0,gcif:"",connected:"No"}])}><Plus size={15}/> Add</button></div></div>
          <table className="people-table shareholder-table"><thead><tr><th>Name</th><th>IC / Passport / Business Reg. No.</th><th>Date of Birth / Incorporate</th><th>No. of Shares</th><th>% of Shareholding</th><th>GCIF No.</th><th>Connected Party</th><th></th></tr></thead><tbody>{shareholders.map((r,i)=><tr key={i}><td><input value={r.name} onChange={e=>updateShareholder(i,"name",e.target.value)}/></td><td><input value={r.id} onChange={e=>updateShareholder(i,"id",e.target.value)}/></td><td><input value={r.birthOrIncorp} onChange={e=>updateShareholder(i,"birthOrIncorp",e.target.value)}/></td><td><input inputMode="decimal" value={r.shares} onChange={e=>updateShareholder(i,"shares",e.target.value)}/></td><td><input inputMode="decimal" value={r.percentage} onChange={e=>updateShareholder(i,"percentage",e.target.value)}/></td><td><input value={r.gcif} onChange={e=>updateShareholder(i,"gcif",e.target.value)}/></td><td><input value={r.connected} onChange={e=>updateShareholder(i,"connected",e.target.value)}/></td><td><button className="remove-row" aria-label="Remove shareholder" onClick={()=>setShareholders(rows=>rows.filter((_,x)=>x!==i))}>×</button></td></tr>)}</tbody></table>
        </section>
        <section className="panel overflow-x-auto"><div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="text-base font-bold">Directors / Partners / Sole Proprietor / Committee Members</h3><p className="meta mt-1">Management, income and connected-party information</p></div><button className="add-row" onClick={()=>setDirectors(r=>[...r,{name:"",id:"",birthDate:"",age:0,monthlyIncome:"",gcif:"",connected:"No"}])}><Plus size={15}/> Add</button></div>
          <table className="people-table director-table"><thead><tr><th>Name</th><th>IC / Passport / Business Reg. No.</th><th>Date of Birth</th><th>Age</th><th>Monthly Income</th><th>GCIF No.</th><th>Connected Party</th><th></th></tr></thead><tbody>{directors.map((r,i)=><tr key={i}><td><input value={r.name} onChange={e=>updateDirector(i,"name",e.target.value)}/></td><td><input value={r.id} onChange={e=>updateDirector(i,"id",e.target.value)}/></td><td><input value={r.birthDate} onChange={e=>updateDirector(i,"birthDate",e.target.value)}/></td><td><input inputMode="decimal" value={r.age} onChange={e=>updateDirector(i,"age",e.target.value)}/></td><td><input value={r.monthlyIncome} onChange={e=>updateDirector(i,"monthlyIncome",e.target.value)}/></td><td><input value={r.gcif} onChange={e=>updateDirector(i,"gcif",e.target.value)}/></td><td><input value={r.connected} onChange={e=>updateDirector(i,"connected",e.target.value)}/></td><td><button className="remove-row" aria-label="Remove director" onClick={()=>setDirectors(rows=>rows.filter((_,x)=>x!==i))}>×</button></td></tr>)}</tbody></table>
        </section>
        <SwotAnalysis data={swot} update={updateSwot} add={addSwot} remove={removeSwot}/>
        <section className="panel"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-base font-bold">Average Monthly Deposit (AMD)</h3><p className="meta mt-1">Monthly credit, debit and closing balances by account</p></div><div className="flex flex-wrap gap-2"><span className="chip">Total AMD: {money(calc.totalAmd)}</span><span className="chip">AAMD: {money(calc.annualisedAmd)}</span><button className="add-row" onClick={()=>setAmdAccounts(rows=>[...rows,{bank:"New bank",accountNo:"",months:[{month:"",cr:900000,dr:900000,closing:500000}]}])}><Plus size={15}/> Add account</button></div></div>
          <div className="grid gap-5 xl:grid-cols-2">{amdAccounts.map((a,ai)=><AmdAccountTable key={ai} account={a} accountIndex={ai} update={updateAmdMonth} updateAccount={updateAmdAccount} addMonth={addAmdMonth} removeMonth={removeAmdMonth} removeAccount={()=>setAmdAccounts(rows=>rows.filter((_,x)=>x!==ai))}/>)}</div>
          <div className="mt-5 overflow-x-auto"><div className="mb-3 flex items-center justify-between gap-3"><h4 className="text-sm font-bold text-[#154b3c]">AMD Summary / Other Banks</h4><button className="add-row" onClick={()=>setOtherAmd(rows=>[...rows,{bank:"",accountNo:"",amd:0}])}><Plus size={15}/> Add AMD row</button></div><table className="amd-summary"><thead><tr><th>Bank / Account</th><th>AMD</th><th>AAMD</th><th></th></tr></thead><tbody>{otherAmd.map((r,i)=><tr key={i}><td><div className="grid grid-cols-2 gap-2"><input value={r.bank} onChange={e=>setOtherAmd(rows=>rows.map((x,n)=>n===i?{...x,bank:e.target.value}:x))}/><input value={r.accountNo} onChange={e=>setOtherAmd(rows=>rows.map((x,n)=>n===i?{...x,accountNo:e.target.value}:x))}/></div></td><td><input inputMode="decimal" value={r.amd} onChange={e=>setOtherAmd(rows=>rows.map((x,n)=>n===i?{...x,amd:num(e.target.value)}:x))}/></td><td></td><td><button className="remove-row" aria-label="Remove AMD row" onClick={()=>setOtherAmd(rows=>rows.filter((_,x)=>x!==i))}>×</button></td></tr>)}{amdAccounts.map((a,i)=><tr key={`${a.accountNo}-${i}`}><td>{a.bank} {a.accountNo}</td><td>{money(a.months.reduce((s,m)=>s+m.cr,0)/Math.max(a.months.length,1))}</td><td></td><td></td></tr>)}<tr className="total-row"><td>TOTAL AMD</td><td>{money(calc.totalAmd)}</td><td>{money(calc.annualisedAmd)}</td><td></td></tr></tbody></table></div>
        </section>
        <div className="flex gap-1 rounded-xl border border-[#d8e1dd] bg-white p-1.5 shadow-sm"><button className={tab==="analysis"?"tab active":"tab"} onClick={()=>setTab("analysis")}><Gauge size={16}/> Financial analysis</button><button className={tab==="proposal"?"tab active":"tab"} onClick={()=>setTab("proposal")}><FileText size={16}/> Credit narrative</button></div>
        {tab === "analysis" ? <>
          <section className="panel overflow-x-auto"><div className="mb-4 flex items-center justify-between"><div><h3 className="text-base font-bold">Three-Year Financial Performance</h3><p className="meta mt-1">Editable figures with automatic year-on-year trend percentages</p></div><span className="chip"><Plus size={13}/> Auto % change</span></div>
            <table className="financial-trend-table"><thead><tr><th>Financial Metric</th><th><input className="year" value={financials[0].year} onChange={e=>update(0,"year",e.target.value)}/></th><th>% Chg</th><th><input className="year" value={financials[1].year} onChange={e=>update(1,"year",e.target.value)}/></th><th>% Chg</th><th><input className="year" value={financials[2].year} onChange={e=>update(2,"year",e.target.value)}/></th></tr></thead><tbody>
              {([['Type of Account','accountType'],['Auditor','auditor'],['Qualified','qualified']] as [string,keyof Financials][]).map(([label,key])=><tr className="financial-meta-row" key={key}><td>{label}</td><td><input value={String(financials[0][key])} onChange={e=>update(0,key,e.target.value)}/></td><td className="trend-na">—</td><td><input value={String(financials[1][key])} onChange={e=>update(1,key,e.target.value)}/></td><td className="trend-na">—</td><td><input value={String(financials[2][key])} onChange={e=>update(2,key,e.target.value)}/></td></tr>)}
              {financialRows.map((row,rowIndex)=>{
                const values=financials.map(row.value);
                return <tr className={row.section?"financial-section-row":""} key={`${row.label}-${rowIndex}`}>
                  <td>{row.section?<><span>{row.section}</span><small>{row.label}</small></>:row.label}</td>
                  {financials.map((financial,i)=><Fragment key={i}>{i>0&&<td className={`trend-cell ${(trendPct(values[i],values[i-1])??0)>=0?"up":"down"}`}>{trendText(values[i],values[i-1])}</td>}<td>{row.field?<input aria-label={`${row.label} ${financial.year}`} inputMode="decimal" value={Number(financial[row.field])} onChange={e=>update(i,row.field!,e.target.value)}/>:<span className="calculated-value">{financialDisplay(values[i],row.format)}</span>}</td></Fragment>)}
                </tr>;
              })}
            </tbody></table>
            <p className="meta mt-3">% Change = (Current Year − Previous Year) ÷ |Previous Year| × 100. A dash is shown when the previous-year value is zero.</p>
          </section>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Current ratio" value={`${calc.current.toFixed(2)}x`} note={calc.current>=1.1?"Adequate liquidity":"Below comfort level"}/><Metric label="DSR" value={`${calc.dscr.toFixed(2)}x`} note={`${money(latest.ebitda)} ÷ ${money(calc.totalDebtService)}`}/><Metric label="Buffered WC cycle" value={`${wcrCycle(wcrBuffered).toFixed(0)} days`} note={`${wcrBuffered.debtor} debtor + ${wcrBuffered.stock} stock + ${wcrBuffered.additional} buffer − ${wcrBuffered.creditor} creditor`}/><Metric label="WCR" value={money(bufferedWcr)} note={`WC facilities cover ${bufferedWcr ? Math.min(bufferedFacilities/bufferedWcr*100,999).toFixed(0) : 0}%`}/></section>
          <WcrTable historical={wcrHistorical} setHistorical={setWcrHistorical} buffered={wcrBuffered} setBuffered={setWcrBuffered} facilities={wcrFacilities} setFacilities={setWcrFacilities} historicalWcr={historicalWcr} bufferedWcr={bufferedWcr} historicalProposal={historicalProposal} bufferedProposal={bufferedProposal} historicalFacilities={historicalFacilities} bufferedFacilities={bufferedFacilities}/>
          <CashflowScenario title="7-Year Cash Flow — 5% Increment" growth={5} rows={cf5} customRows={customRows5} setCustomRows={setCustomRows5} overrides={cashflowOverrides5} setOverrides={setCashflowOverrides5} otherIncomeLabel={otherIncomeLabel5} setOtherIncomeLabel={setOtherIncomeLabel5}/>
          {comments(5)}
          <CashflowScenario title="7-Year Cash Flow — 15% Increment" growth={15} rows={cf15} customRows={customRows15} setCustomRows={setCustomRows15} overrides={cashflowOverrides15} setOverrides={setCashflowOverrides15} otherIncomeLabel={otherIncomeLabel15} setOtherIncomeLabel={setOtherIncomeLabel15}/>
          {comments(15)}
        </> : <section className="panel proposal">
          <div className="flex items-start justify-between gap-4 border-b border-[#dce4e1] pb-5"><div><p className="meta uppercase tracking-widest">Indicative credit narrative</p><h3 className="mt-1 text-xl font-bold">Financing Proposal — {company}</h3></div><span className="chip">Draft</span></div>
          <div className="mt-6 overflow-x-auto"><h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-[#0b5948]">Proposed facilities</h4><table className="proposal-facilities"><thead><tr><th>Facility Type</th><th>Purpose</th><th>Limit (RM)</th><th>Pricing</th></tr></thead><tbody>{facilities.map((row,i)=><tr key={i}><td>{row.facilityType}</td><td>{row.purpose}</td><td>{money(row.limit)}</td><td>{row.pricing}</td></tr>)}<tr className="total-row"><td>TOTAL</td><td></td><td>{money(facility)}</td><td></td></tr></tbody></table></div>
          <div className="mt-6 overflow-x-auto"><h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-[#0b5948]">Security arrangements</h4><table className="security-table security-readonly"><thead><tr><th>Proposed Facility</th><th>Security</th></tr></thead><tbody>{securities.length ? securities.map((row,i)=><tr key={i}><td>{row.proposedFacility}</td><td>{row.security}</td></tr>) : <tr><td colSpan={2}>No security arrangement entered.</td></tr>}</tbody></table></div>
          <Narrative title="Request & purpose">The customer requests financing of <b>{money(facility)}</b> over <b>{tenure} years</b> for {purpose.toLowerCase()}. The facility is expected to support the operating cycle while preserving liquidity for day-to-day obligations.</Narrative>
          <Narrative title="Customer background">{customerBg}</Narrative>
          <Narrative title="Company background"><b>{company}</b> (BRN No.: <b>{brn}</b>) operates in the {industry.toLowerCase()} sector. Its nature of business comprises {natureOfBusiness.charAt(0).toLowerCase()+natureOfBusiness.slice(1)} {companyBg}</Narrative>
          <Narrative title="Business composition & concentration">The principal product/service is <b>{salesMix[0].product}</b>, contributing <b>{salesMix[0].sales}%</b> of sales. The largest buyer segment is <b>{buyers[0].name}</b> at <b>{buyers[0].share}%</b> of sales with payment terms of {buyers[0].term}. The largest identified supplier is <b>{suppliers[0].name}</b> at <b>{suppliers[0].share}%</b> of purchases with payment terms of {suppliers[0].term}. These concentrations should be assessed against customer diversification and alternative supply availability.</Narrative>
          <Narrative title="Directorship">{directors.length ? directors.map((r,i)=><span key={i} className="block">{r.name}{r.age?", age "+r.age:""}{r.monthlyIncome?", monthly income "+r.monthlyIncome:""}{r.gcif?", GCIF "+r.gcif:""}; connected party: {r.connected}.</span>) : "No director information entered."}</Narrative>
          <Narrative title="Shareholding">{shareholders.length ? shareholders.map((r,i)=><span key={i} className="block">{r.name} holds {r.shares.toLocaleString("en-MY")} shares, representing {r.percentage}% ownership{r.gcif?", GCIF "+r.gcif:""}; connected party: {r.connected}.</span>) : "No shareholder information entered."}</Narrative>
          <Narrative title="Facilities enjoyed with financial institutions">{fiFacilities}</Narrative>
          <div className="mt-6"><h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-[#0b5948]">SWOT analysis</h4><SwotReadOnly data={swot}/></div>
          <Narrative title="Facility requirement & justification">{justification} Based on the buffered WCR of <b>{money(bufferedWcr)}</b>, total recorded working-capital facilities cover approximately <b>{bufferedWcr ? (bufferedFacilities/bufferedWcr*100).toFixed(0) : 0}%</b> of the assessed requirement.</Narrative>
          <Narrative title="Financial performance">Revenue increased by <b>{pct(calc.growth)}</b> from {money(prior.revenue)} in {prior.year} to {money(latest.revenue)} in {latest.year}. Gross profit margin stood at <b>{pct(calc.gpm)}</b>, while PBT margin was <b>{pct(calc.pbtm)}</b>. EBITDA of {money(latest.ebitda)} indicates {latest.ebitda > 0 ? "positive operating cash-generation capacity" : "weak operating cash generation requiring close attention"}.</Narrative>
          <Narrative title="Repayment capacity / DSR">Prospective DSR is estimated at <b>{calc.dscr.toFixed(2)}x</b>, calculated using EBITDA of {money(latest.ebitda)} against total annual debt service of {money(calc.totalDebtService)}, inclusive of the proposed facility. The current ratio of <b>{calc.current.toFixed(2)}x</b> and gearing of <b>{calc.gearing.toFixed(2)}x</b> suggest {calc.current>=1.1 && calc.gearing<=2.5 ? "manageable liquidity and leverage" : "a need for tighter facility controls and balance-sheet mitigation"}.</Narrative>
          <Narrative title="Working capital assessment">The historical WCR is <b>{money(historicalWcr)}</b> based on a <b>{wcrCycle(wcrHistorical).toFixed(0)}-day</b> working-capital cycle. After applying the additional buffer, the assessed WCR increases to <b>{money(bufferedWcr)}</b> over <b>{wcrCycle(wcrBuffered).toFixed(0)} days</b>. Against total working-capital banking facilities of <b>{money(bufferedFacilities)}</b>, the resulting excess/(shortfall) is <b>{money(bufferedWcr-bufferedFacilities)}</b>.</Narrative>
          <Narrative title="Seven-year cash-flow projection">Under the base case, the Year 7 closing cash balance is <b>{money(cf5[6].closingCash)}</b> with annual DSCR of <b>{cf5[6].dscr.toFixed(2)}x</b>. Under the sensitised direct-cost case, Year 7 closing cash is <b>{money(cf15[6].closingCash)}</b> with annual DSCR of <b>{cf15[6].dscr.toFixed(2)}x</b>. The projection follows the uploaded cash-flow template and incorporates operating, investing and financing activities, including existing and proposed facility repayments.</Narrative>
          {comments(5,true)}{comments(15,true)}
          <Narrative title="Profitability to Bank">Estimated annual gross income of <b>{money(bankIncome)}</b>, less funding and operating cost of <b>{money(bankCost)}</b>, produces an indicative net annual contribution of <b>{money(calc.netBankIncome)}</b>. This represents an indicative net yield of <b>{facility ? pct(calc.netBankIncome/facility*100) : "0.0%"}</b> on the proposed facility amount.</Narrative>
          <Narrative title="AMD with Bank">The consolidated average monthly deposit across the recorded bank accounts is <b>{money(calc.totalAmd)}</b>, equivalent to AAMD of <b>{money(calc.annualisedAmd)}</b> based on Total AMD × 12. The deposit relationship provides additional wallet-share and supports the overall relationship proposition.</Narrative>
          <div className="mt-6 rounded-xl border-l-4 border-[#e6b83d] bg-[#fff9e8] p-4"><p className="font-bold">Recommended credit focus</p><p className="mt-1 text-sm leading-6 text-[#5f563c]">Validate sales through bank statements, reconcile debtor and inventory ageing, confirm existing commitments, and sensitise repayment capacity for a revenue or margin decline before final submission.</p></div>
        </section>}
      </div>
    </div>
  </main>;
}
function Metric({label,value,note,dark=false}:{label:string,value:string,note:string,dark?:boolean}) { return <article className={dark?"bg-[#0a4639] p-4":"panel"}><p className={dark?"text-xs text-[#a8d4c8]":"meta"}>{label}</p><p className="mt-1 text-xl font-bold">{value}</p><p className={dark?"mt-1 text-xs text-[#c5ddd6]":"meta mt-1"}>{note}</p></article> }
function Narrative({title,children}:{title:string,children:React.ReactNode}) { return <div className="mt-6"><h4 className="text-sm font-bold uppercase tracking-wide text-[#0b5948]">{title}</h4><p className="mt-2 text-[15px] leading-7 text-[#3d4b46]">{children}</p></div> }
const swotMeta:Record<SwotKey,{title:string;code:string}> = {strengths:{title:"Strengths",code:"S"},weaknesses:{title:"Weaknesses",code:"W"},opportunities:{title:"Opportunities",code:"O"},threats:{title:"Threats",code:"T"}};
function SwotAnalysis({data,update,add,remove}:{data:SwotData;update:(key:SwotKey,i:number,value:string)=>void;add:(key:SwotKey)=>void;remove:(key:SwotKey,i:number)=>void}) { return <section className="panel"><div className="mb-4"><h3 className="text-base font-bold">SWOT Analysis</h3><p className="meta mt-1">Editable internal and external factors supporting the credit assessment</p></div><div className="swot-grid">{(Object.keys(swotMeta) as SwotKey[]).map(key=><article className={`swot-card swot-${key}`} key={key}><div className="swot-heading"><span>{swotMeta[key].code}</span><h4>{swotMeta[key].title}</h4><button className="swot-add" onClick={()=>add(key)}><Plus size={13}/> Add</button></div><div className="swot-items">{data[key].map((item,i)=><div className="swot-input-row" key={i}><textarea rows={2} value={item} onChange={e=>update(key,i,e.target.value)} placeholder={`Enter ${swotMeta[key].title.toLowerCase().slice(0,-1)}`}/><button className="remove-row" aria-label={`Remove ${swotMeta[key].title} item`} onClick={()=>remove(key,i)}>×</button></div>)}{!data[key].length&&<p className="swot-empty">No item entered.</p>}</div></article>)}</div></section> }
function SwotReadOnly({data}:{data:SwotData}) { return <div className="swot-grid swot-readonly">{(Object.keys(swotMeta) as SwotKey[]).map(key=><article className={`swot-card swot-${key}`} key={key}><div className="swot-heading"><span>{swotMeta[key].code}</span><h4>{swotMeta[key].title}</h4></div>{data[key].filter(Boolean).length?<ol>{data[key].filter(Boolean).map((item,i)=><li key={i}>{item}</li>)}</ol>:<p className="swot-empty">No item entered.</p>}</article>)}</div> }
function Mini({label,value}:{label:string,value:string}) { return <div className="rounded-xl border border-[#dce5e1] bg-[#f7faf9] p-3"><p className="meta">{label}</p><p className="mt-1 font-bold text-[#17352b]">{value}</p></div> }
function WcrTable({historical,setHistorical,buffered,setBuffered,facilities,setFacilities,historicalWcr,bufferedWcr,historicalProposal,bufferedProposal,historicalFacilities,bufferedFacilities}:{historical:WcrCase,setHistorical:React.Dispatch<React.SetStateAction<WcrCase>>,buffered:WcrCase,setBuffered:React.Dispatch<React.SetStateAction<WcrCase>>,facilities:WcrFacility[],setFacilities:React.Dispatch<React.SetStateAction<WcrFacility[]>>,historicalWcr:number,bufferedWcr:number,historicalProposal:number,bufferedProposal:number,historicalFacilities:number,bufferedFacilities:number}) {
  const updateCase=(setter:React.Dispatch<React.SetStateAction<WcrCase>>,key:keyof WcrCase,value:string)=>setter(c=>({...c,[key]:key==="heading"||key==="period"?value:num(value)}));
  const inputRow=(label:string,key:"sales"|"debtor"|"creditor"|"stock"|"additional")=><tr><td>{label}</td><td><input inputMode="decimal" value={historical[key]} onChange={e=>updateCase(setHistorical,key,e.target.value)}/></td><td><input inputMode="decimal" value={buffered[key]} onChange={e=>updateCase(setBuffered,key,e.target.value)}/></td></tr>;
  const updateFacility=(id:number,key:keyof WcrFacility,value:string)=>setFacilities(rows=>rows.map(r=>r.id===id?{...r,[key]:key==="historical"||key==="buffered"?num(value):value}:r));
  const historicalCycle=Math.max(historical.debtor-historical.creditor+historical.stock+historical.additional,0)/365;
  const bufferedCycle=Math.max(buffered.debtor-buffered.creditor+buffered.stock+buffered.additional,0)/365;
  return <section className="panel overflow-x-auto"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-base font-bold">Detailed Working Capital Requirement (WCR)</h3><p className="meta mt-1">WCR = Sales × (Debtor days − Creditor days + Stockholding days + Additional buffer) ÷ 365</p></div><button className="add-row" onClick={()=>setFacilities(rows=>[...rows,{id:Date.now()+Math.random(),name:"New WC facility",type:"existing",historical:0,buffered:0}])}><Plus size={15}/> Add facility</button></div>
    <table className="wcr-table"><thead><tr><th>Item</th><th><input value={historical.heading} onChange={e=>updateCase(setHistorical,"heading",e.target.value)}/></th><th><input value={buffered.heading} onChange={e=>updateCase(setBuffered,"heading",e.target.value)}/></th></tr></thead><tbody>
      <tr><td>Period</td><td><input value={historical.period} onChange={e=>updateCase(setHistorical,"period",e.target.value)}/></td><td><input value={buffered.period} onChange={e=>updateCase(setBuffered,"period",e.target.value)}/></td></tr>
      <tr className="wcr-result"><td>WCR</td><td>{money(historicalWcr)}</td><td>{money(bufferedWcr)}</td></tr>
      {inputRow("Sales / Projection Sales","sales")}{inputRow("Debtor days","debtor")}{inputRow("Creditor days","creditor")}{inputRow("Stockholding days","stock")}{inputRow("Additional buffer days","additional")}
      <tr className="wcr-result"><td>Working capital cycle</td><td>{historicalCycle.toFixed(3)}</td><td>{bufferedCycle.toFixed(3)}</td></tr>
      <tr className="wcr-section"><td colSpan={3}>Working Capital Banking Facilities</td></tr>
      {facilities.map(r=><tr key={r.id}><td><div className="wcr-facility-label"><input value={r.name} onChange={e=>updateFacility(r.id,"name",e.target.value)}/><select value={r.type} onChange={e=>updateFacility(r.id,"type",e.target.value)}><option value="proposed">Proposed</option><option value="existing">Existing</option></select><button className="remove-row" aria-label={`Remove ${r.name}`} onClick={()=>setFacilities(rows=>rows.filter(x=>x.id!==r.id))}>×</button></div></td><td><input inputMode="decimal" value={r.historical} onChange={e=>updateFacility(r.id,"historical",e.target.value)}/></td><td><input inputMode="decimal" value={r.buffered} onChange={e=>updateFacility(r.id,"buffered",e.target.value)}/></td></tr>)}
      <tr className="subtotal-row"><td>Total proposal</td><td>{money(historicalProposal)}</td><td>{money(bufferedProposal)}</td></tr>
      <tr className="total-row"><td>Total WC Banking Facilities</td><td>{money(historicalFacilities)}</td><td>{money(bufferedFacilities)}</td></tr>
      <tr className="wcr-gap"><td>Excess / (Shortfall)</td><td>{money(historicalWcr-historicalFacilities)}</td><td>{money(bufferedWcr-bufferedFacilities)}</td></tr>
    </tbody></table>
  </section>;
}
function CashflowScenario({title,growth,rows,customRows,setCustomRows,overrides,setOverrides,otherIncomeLabel,setOtherIncomeLabel}:{title:string,growth:number,rows:ReturnType<typeof projectCashflow>,customRows:CustomCashflowRow[],setCustomRows:React.Dispatch<React.SetStateAction<CustomCashflowRow[]>>,overrides:CashflowOverrides,setOverrides:React.Dispatch<React.SetStateAction<CashflowOverrides>>,otherIncomeLabel:string,setOtherIncomeLabel:React.Dispatch<React.SetStateAction<string>>}) {
  const [clipboardStatus,setClipboardStatus]=useState("");
  const editableExportRows:[string,number[]][]=[
    ["Sales increase (%)",overrides.salesGrowthPct],
    ["Sales",rows.map(r=>r.sales)],
    ["Other income increase (%)",overrides.otherIncomeGrowthPct],
    [otherIncomeLabel||"Other income",rows.map(r=>r.otherIncome)],
    ["COGS (% of Sales)",rows.map(r=>r.cogsPct)],
    ["Administrative Expenses excl. Depreciation (% of Sales)",rows.map(r=>r.adminPct)],
    ["Existing facilities repayment",rows.map(r=>r.existingDebt)],
    ["Proposed facilities repayment",rows.map(r=>r.proposedDebt)],
    ...customRows.map(r=>[r.label,r.values] as [string,number[]]),
  ];
  const copyCashflow=async()=>{
    const text=[["Cash-flow input",...rows.map(r=>r.year)],...editableExportRows].map(row=>row.join("\t")).join("\n");
    try{await navigator.clipboard.writeText(text);setClipboardStatus("Copied for Excel");}catch{setClipboardStatus("Copy unavailable — select the table and copy manually");}
  };
  const applyPastedCashflow=(text:string)=>{
    if(!text.trim())return;
    const pasted=text.trim().split(/\r?\n/).map(line=>line.split("\t"));
    const valuesFor=(label:string)=>pasted.find(row=>row[0]?.trim().toLowerCase()===label.trim().toLowerCase())?.slice(1,8).map(v=>num(v));
    const salesGrowth=valuesFor("Sales increase (%)"),sales=valuesFor("Sales"),otherGrowth=valuesFor("Other income increase (%)"),otherIncome=valuesFor(otherIncomeLabel||"Other income"),cogs=valuesFor("COGS (% of Sales)"),admin=valuesFor("Administrative Expenses excl. Depreciation (% of Sales)"),existing=valuesFor("Existing facilities repayment"),proposed=valuesFor("Proposed facilities repayment");
    setOverrides(current=>({...current,
      salesGrowthPct:salesGrowth?.length?Array.from({length:7},(_,i)=>salesGrowth[i]??current.salesGrowthPct[i]):current.salesGrowthPct,
      sales:sales?.length?Array.from({length:7},(_,i)=>sales[i]??null):current.sales,
      otherIncomeGrowthPct:otherGrowth?.length?Array.from({length:7},(_,i)=>otherGrowth[i]??current.otherIncomeGrowthPct[i]):current.otherIncomeGrowthPct,
      otherIncome:otherIncome?.length?Array.from({length:7},(_,i)=>otherIncome[i]??null):current.otherIncome,
      cogsPct:cogs?.length?Array.from({length:7},(_,i)=>cogs[i]??null):current.cogsPct,
      adminPct:admin?.length?Array.from({length:7},(_,i)=>admin[i]??null):current.adminPct,
      existingDebt:existing?.length?Array.from({length:7},(_,i)=>existing[i]??null):current.existingDebt,
      proposedDebt:proposed?.length?Array.from({length:7},(_,i)=>proposed[i]??null):current.proposedDebt,
    }));
    setCustomRows(items=>items.map(item=>{const values=valuesFor(item.label);return values?.length?{...item,values:Array.from({length:7},(_,i)=>values[i]??item.values[i])}:item;}));
    setClipboardStatus("Pasted and recalculated");
  };
  const pasteCashflow=async()=>{try{const text=await navigator.clipboard.readText();applyPastedCashflow(text);}catch{const text=window.prompt("Paste the tab-separated cash-flow inputs copied from Excel:");if(text)applyPastedCashflow(text);}};
  const line=(label:string,key:keyof (typeof rows)[number],className="")=><tr key={String(key)} className={className}><td>{label}</td>{rows.map(r=><td key={r.year} className={Number(r[key])<0?"negative":""}>{key==="dscr"||key==="accumulatedDscr"?`${Number(r[key]).toFixed(2)}x`:money(Number(r[key]))}</td>)}</tr>;
  const editableLine=(label:string,key:"sales"|"otherIncome"|"existingDebt"|"proposedDebt")=><tr className="editable-projection-row"><td><div className="projection-label"><span>{label}</span><button disabled={!overrides[key].some(v=>v!==null)} onClick={()=>setOverrides(current=>({...current,[key]:Array(7).fill(null)}))}>Reset</button></div></td>{rows.map((r,i)=><td key={r.year}><input aria-label={`${label} ${r.year}`} inputMode="decimal" value={Number(r[key]).toFixed(0)} onChange={e=>setOverrides(current=>({...current,[key]:current[key].map((v,x)=>x===i?(e.target.value.trim()===""?null:num(e.target.value)):v)}))}/></td>)}</tr>;
  const editableOtherIncomeLine=<tr className="editable-projection-row"><td><div className="projection-label editable-item-label"><input aria-label="Other income item description" value={otherIncomeLabel} onChange={e=>setOtherIncomeLabel(e.target.value)}/><button disabled={!overrides.otherIncome.some(v=>v!==null)} onClick={()=>setOverrides(current=>({...current,otherIncome:Array(7).fill(null)}))}>Reset</button></div></td>{rows.map((r,i)=><td key={r.year}><input aria-label={`${otherIncomeLabel||"Other income"} ${r.year}`} inputMode="decimal" value={Number(r.otherIncome).toFixed(0)} onChange={e=>setOverrides(current=>({...current,otherIncome:current.otherIncome.map((v,x)=>x===i?(e.target.value.trim()===""?null:num(e.target.value)):v)}))}/></td>)}</tr>;
  const editablePctLine=(label:string,key:"cogsPct"|"adminPct")=><tr className="editable-percentage-row"><td><div className="projection-label"><span>{label}</span><button disabled={!overrides[key].some(v=>v!==null)} onClick={()=>setOverrides(current=>({...current,[key]:Array(7).fill(null)}))}>Reset</button></div></td>{rows.map((r,i)=><td key={r.year}><div className="percent-cell"><input aria-label={`${label} ${r.year}`} inputMode="decimal" value={Number(r[key]).toFixed(2)} onChange={e=>setOverrides(current=>({...current,[key]:current[key].map((v,x)=>x===i?(e.target.value.trim()===""?null:num(e.target.value)):v)}))}/><span>%</span></div></td>)}</tr>;
  const growthLine=(label:string,key:"salesGrowthPct"|"otherIncomeGrowthPct",amountKey:"sales"|"otherIncome")=><tr className="growth-percentage-row"><td><div className="projection-label"><span>{label}</span><button onClick={()=>setOverrides(current=>({...current,[key]:Array(7).fill(5),[amountKey]:Array(7).fill(null)}))}>Reset 5%</button></div></td>{rows.map((r,i)=><td key={r.year}><div className="percent-cell"><input aria-label={`${label} ${r.year}`} inputMode="decimal" value={overrides[key][i]} onChange={e=>setOverrides(current=>({...current,[key]:current[key].map((v,x)=>x===i?num(e.target.value):v),[amountKey]:current[amountKey].map((v,x)=>x===i?null:v)}))}/><span>%</span></div></td>)}</tr>;
  const addRow=(section:CashflowSection,label="New cash-flow item")=>setCustomRows(items=>[...items,{id:Date.now()+Math.random(),section,label,values:Array(7).fill(0)}]);
  const updateCustom=(id:number,key:"label"|number,value:string)=>setCustomRows(items=>items.map(item=>item.id===id?(key==="label"?{...item,label:value}:{...item,values:item.values.map((v,i)=>i===key?num(value):v)}):item));
  const customLines=(section:CashflowSection)=>customRows.filter(r=>r.section===section).map(item=><tr key={item.id} className="custom-cashflow-row"><td><div className="custom-label"><input value={item.label} onChange={e=>updateCustom(item.id,"label",e.target.value)}/><button className="remove-row" aria-label={`Remove ${item.label}`} onClick={()=>setCustomRows(items=>items.filter(r=>r.id!==item.id))}>×</button></div></td>{item.values.map((value,i)=><td key={i}><input inputMode="decimal" value={value} onChange={e=>updateCustom(item.id,i,e.target.value)}/></td>)}</tr>);
  const section=(label:string,key:CashflowSection)=><tr className="section-row"><td colSpan={8}><div className="cashflow-section-title"><span>{label}</span><button className="cashflow-add" onClick={()=>addRow(key)}><Plus size={13}/> Add row</button></div></td></tr>;
  return <section className="panel cashflow-panel"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-base font-bold">{title}</h3><p className="meta mt-1">Key in each annual increase percentage manually, or copy and paste editable inputs to and from Excel.</p></div><div className="cashflow-toolbar"><button className="cashflow-clipboard" onClick={copyCashflow}><Copy size={14}/> Copy inputs</button><button className="cashflow-clipboard" onClick={pasteCashflow}><ClipboardPaste size={14}/> Paste inputs</button><span className="chip">Y7 cash: {money(rows[6].closingCash)}</span><span className="chip">Y7 DSCR: {rows[6].dscr.toFixed(2)}x</span></div></div>
    {clipboardStatus&&<p className="clipboard-status" role="status">{clipboardStatus}</p>}
    <div className="cashflow-table-wrap"><table className="cashflow detailed-cashflow"><thead><tr><th>Cash-flow item (RM)</th>{rows.map(r=><th key={r.year}>{r.year}</th>)}</tr></thead><tbody>
      {section("Cash Inflow From Operation","operatingInflow")}
      {growthLine("Sales increase (%)","salesGrowthPct","sales")}{editableLine("Sales","sales")}{growthLine("Other income increase (%)","otherIncomeGrowthPct","otherIncome")}{editableOtherIncomeLine}{customLines("operatingInflow")}{line("Total Cash Inflow from Operation","totalOperatingInflow","subtotal-row")}
      {section("Cash Outflow From Operation","operatingOutflow")}
      {editablePctLine("COGS (% of Sales)","cogsPct")}{line("COGS","cogs")}{editablePctLine("Administrative Expenses excl. Depreciation (% of Sales)","adminPct")}{line("Operating & Administrative Expenses (excl. depreciation)","operatingCost")}{line(`Stress Test (${growth}% from Direct Cost)`,"directCost")}{customLines("operatingOutflow")}{line("Total Cash Outflow from Operation","totalOperatingOutflow","subtotal-row")}
      {line("Net Operation Cash Flow Before Taxation","operatingBeforeTax","summary-row")}{line("Taxation","taxation")}{line("NET CASH GENERATED FROM OPERATIONS","cashGenerated","summary-row")}
      {section("Cash Flow From Investing Activities","investing")}
      {line("Capital Expenditures","investingCashflow")}{customLines("investing")}{line("Net Operation Cash Flow Before Financing","operationBeforeFinancing","summary-row")}
      {section("Shareholders' Contribution","shareholder")}
      {line("Equity injection","equity")}{line("Shareholders' loan","shareholderLoan")}{customLines("shareholder")}{line("Total Shareholders' Contribution","shareholderContribution","subtotal-row")}{line("Net Cash Flow Before Bank Financing","cashBeforeBank","summary-row")}
      {section("Bank's Borrowings Drawdown","drawdown")}
      {line("Bank's borrowings drawdown","bankDrawdown")}{customLines("drawdown")}
      <tr className="section-row"><td colSpan={8}><div className="cashflow-section-title facility-row-actions"><span>Bank&apos;s Repayment</span><div><button className="cashflow-add" onClick={()=>addRow("repayment","Existing facility")}><Plus size={13}/> Existing facility</button><button className="cashflow-add" onClick={()=>addRow("repayment","Proposed facility")}><Plus size={13}/> Proposed facility</button><button className="cashflow-add" onClick={()=>addRow("repayment","Reduction programme")}><Plus size={13}/> Reduction programme</button><button className="cashflow-add" onClick={()=>addRow("repayment","Sinking fund")}><Plus size={13}/> Sinking fund</button></div></div></td></tr>
      {editableLine("Existing facilities repayment","existingDebt")}{editableLine("Proposed facilities repayment","proposedDebt")}{customLines("repayment")}{line("Total Bank's Repayment","totalRepayment","subtotal-row")}{line("Total Cash Inflow / (Outflow) from Financing Activities","financingCashflow","summary-row")}
      {line("Net Cashflow After Financing Activities","netAfterFinancing","summary-row")}{line("Opening cash balance","openingCash")}{line("Closing cash balance","closingCash","summary-row")}{line("DSCR","dscr","ratio-row")}{line("DSCR (accumulated)","accumulatedDscr","ratio-row")}
    </tbody></table></div>
    <p className="meta mt-3">If accumulated DSCR exceeds 3.00x, consider shortening the financing tenor in line with the template guidance.</p>
  </section>;
}
function BusinessTable({title,total,headers,children}:{title:string,total:number,headers:string[],children:React.ReactNode}) {
  return <div className="panel overflow-x-auto"><div className="mb-3 flex items-start justify-between gap-2"><h3 className="text-sm font-bold leading-5">{title}</h3><span className={`percent-total ${total===100?"complete":"incomplete"}`}>{total}% total</span></div><table className="business-table"><thead><tr><th>No.</th>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
}
function AmdAccountTable({account,accountIndex,update,updateAccount,addMonth,removeMonth,removeAccount}:{account:AmdAccount,accountIndex:number,update:(ai:number,mi:number,key:keyof AmdMonth,value:string)=>void,updateAccount:(ai:number,key:"bank"|"accountNo",value:string)=>void,addMonth:(ai:number)=>void,removeMonth:(ai:number,mi:number)=>void,removeAccount:()=>void}) {
  const total=(key:"cr"|"dr"|"closing")=>account.months.reduce((s,m)=>s+m[key],0);
  const avg=(key:"cr"|"dr"|"closing")=>total(key)/Math.max(account.months.length,1);
  return <div className="overflow-x-auto rounded-xl border border-[#dbe5e1] p-3"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="grid min-w-[280px] flex-1 grid-cols-2 gap-2"><input aria-label="Bank name" value={account.bank} onChange={e=>updateAccount(accountIndex,"bank",e.target.value)}/><input aria-label="Account number" value={account.accountNo} onChange={e=>updateAccount(accountIndex,"accountNo",e.target.value)}/></div><div className="flex gap-2"><button className="add-row" onClick={()=>addMonth(accountIndex)}><Plus size={14}/> Add month</button><button className="remove-account" onClick={removeAccount}>Remove account</button></div></div><table className="amd-table"><thead><tr><th>Month</th><th>CR</th><th>DR</th><th>Closing Balance</th><th></th></tr></thead><tbody>{account.months.map((m,mi)=><tr key={mi}><td><input value={m.month} onChange={e=>update(accountIndex,mi,"month",e.target.value)}/></td><td><input inputMode="decimal" value={m.cr} onChange={e=>update(accountIndex,mi,"cr",e.target.value)}/></td><td><input inputMode="decimal" value={m.dr} onChange={e=>update(accountIndex,mi,"dr",e.target.value)}/></td><td><input inputMode="decimal" value={m.closing} onChange={e=>update(accountIndex,mi,"closing",e.target.value)}/></td><td><button className="remove-row" aria-label={`Remove ${m.month||"month"}`} onClick={()=>removeMonth(accountIndex,mi)}>×</button></td></tr>)}<tr className="total-row"><td>Total</td><td>{money(total("cr"))}</td><td>{money(total("dr"))}</td><td>{money(total("closing"))}</td><td></td></tr><tr className="average-row"><td>Average AMD</td><td>{money(avg("cr"))}</td><td>{money(avg("dr"))}</td><td>{money(avg("closing"))}</td><td></td></tr></tbody></table></div>;
}

const commentTopics = [
  ["Sales","Explain sales growth, volumes and pricing."],
  ["Other Income","Identify recurring income and any one-off items."],
  ["Cost of Goods Sold","Explain input costs and gross margin assumptions."],
  ["Expenses","Describe changes in payroll, rent and other operating costs."],
  ["Stress Test","Comment on the impact on cash balances and repayment capacity."]
];
function FlowComments({rate,notes,readOnly,update}:{rate:number,notes:Record<string,string>,readOnly:boolean,update:(label:string,value:string)=>void}){
  const filled=commentTopics.filter(([label])=>notes[label]?.trim());
  if(readOnly && !filled.length)return null;
  return <section aria-label={`Cash flow comments ${rate}%`} className={`panel flow-comments ${readOnly?'summary-only':''} ${filled.length?'':'empty-notes'}`}>
    <h4>Cash Flow Comments <span>{rate}% Increment</span></h4>
    <div className="flow-fields">{(readOnly?filled:commentTopics).map(([label,hint])=>
      <div key={label} className={notes[label]?.trim()?'':'empty-notes'}>
        <label htmlFor={readOnly?undefined:`note-${rate}-${label.replaceAll(' ','-')}`}>{label}</label>
        {!readOnly && <textarea id={`note-${rate}-${label.replaceAll(' ','-')}`} rows={3} placeholder={hint} value={notes[label]??''} onChange={e=>update(label,e.target.value)}/>}
        <p>{notes[label]}</p>
      </div>)}</div>
  </section>
}
