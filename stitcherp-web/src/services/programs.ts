import api, { withDemoFallback } from './api';
import * as demo from './demo';
import type { Paginated, Program, ProgramCreateInput } from '../types';
export interface ProgramListParams{page?:number;limit?:number;q?:string}
function normalizeList<T>(payload:unknown):Paginated<T>{if(Array.isArray(payload))return{data:payload,total:payload.length,page:1,limit:payload.length,totalPages:1};const p=payload as any;const data=p.data??p.items??[];const total=p.total??p.count??data.length;const limit=p.limit??10;return{data,total,page:p.page??1,limit,totalPages:p.total_pages??p.totalPages??Math.max(1,Math.ceil(total/limit))}}
export async function listPrograms(params:ProgramListParams={}):Promise<Paginated<Program>>{const page=params.page??1,limit=params.limit??10;return withDemoFallback(async()=>normalizeList<Program>((await api.get('/programs',{params:{page,limit,q:params.q||undefined}})).data),()=>demo.demoPrograms(page,limit,params.q??''))}
export async function getProgram(id:string|number):Promise<Program>{return withDemoFallback(async()=>(await api.get<Program>(`/programs/${id}`)).data,()=>demo.demoProgram(id))}
export async function createProgram(input:ProgramCreateInput):Promise<Program>{return withDemoFallback(async()=>(await api.post<Program>('/programs',input)).data,()=>demo.demoCreateProgram(input))}
export async function generateCombos(programId:string|number):Promise<unknown>{return withDemoFallback(async()=>(await api.post(`/programs/${programId}/generate-combos`)).data,()=>({ok:true,demo:true}))}
