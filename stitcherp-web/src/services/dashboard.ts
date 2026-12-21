import api, { withDemoFallback } from './api';
import * as demo from './demo';
import type { Accessory, ApprovalItem, Bom, Customer, DashboardSummary, Material, Paginated, Program, PurchaseOrder, Vendor } from '../types';
export async function getDashboardSummary():Promise<DashboardSummary>{return withDemoFallback(async()=>{const {data}=await api.get<any>('/dashboard/summary');return{activePrograms:data.active_programs??0,pendingBomApprovals:data.pending_bom_approvals??0,pendingPoApprovals:data.pending_po_approvals??0,totalPoValue:data.total_po_value??0,recentPrograms:data.recent_programs??[],accessoryBreakdown:(data.accessory_breakdown??[]).map((i:any)=>({type:i.acc_type??i.type??'—',count:i.count}))}},demo.demoSummary)}
function normalizeList<T>(payload:unknown):Paginated<T>{if(Array.isArray(payload))return{data:payload,total:payload.length,page:1,limit:payload.length,totalPages:1};const p=payload as any;const data=p.data??p.items??[];const total=p.total??p.count??data.length;const limit=p.limit??10;return{data,total,page:p.page??1,limit,totalPages:p.total_pages??p.totalPages??Math.max(1,Math.ceil(total/limit))}}
const list=<T,>(url:string,page:number,limit:number,fallback:()=>Paginated<T>)=>withDemoFallback(async()=>normalizeList<T>((await api.get(url,{params:{page,limit}})).data),fallback);
export const listCustomers=(p=1,l=50)=>list<Customer>('/customers',p,l,()=>demo.demoCustomers(p,l));
export const listVendors=(p=1,l=50)=>list<Vendor>('/vendors',p,l,()=>demo.demoVendors(p,l));
export const listMaterials=(p=1,l=50)=>list<Material>('/materials',p,l,()=>demo.demoMaterials(p,l));
export const listAccessories=(p=1,l=10)=>list<Accessory>('/accessories',p,l,()=>demo.demoAccessories(p,l));
export const listBoms=(p=1,l=10)=>list<Bom>('/boms',p,l,()=>demo.demoBoms(p,l));
export const listPurchaseOrders=(p=1,l=10)=>list<PurchaseOrder>('/purchase-orders',p,l,()=>demo.demoPurchaseOrders(p,l));
export async function listPendingApprovals():Promise<ApprovalItem[]>{return withDemoFallback(async()=>{const {data}=await api.get('/approvals/pending');const rows=Array.isArray(data)?data:(data.data??data.items??[]);return rows.map((r:any)=>({...r,id:r.entity_id??r.id}))},demo.demoApprovals)}
export type { Program };
