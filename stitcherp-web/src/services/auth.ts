import api, { DEMO_MODE, withDemoFallback } from './api';
import { demoLogin } from './demo';
import type { LoginResponse, User } from '../types';
const TOKEN_KEY='stitcherp_token'; const USER_KEY='stitcherp_user';
function store(d:LoginResponse){localStorage.setItem(TOKEN_KEY,d.access_token);localStorage.setItem(USER_KEY,JSON.stringify(d.user));return d}
export async function login(email:string,password:string):Promise<LoginResponse>{return store(await withDemoFallback(async()=>(await api.post<LoginResponse>('/auth/login',{email,password})).data,()=>demoLogin(email,password)))}
export async function fetchMe():Promise<User>{if(DEMO_MODE||getStoredToken()==='demo-token'){const u=getStoredUser();if(u)return u;throw new Error('Demo session expired')}const {data}=await api.get<User>('/auth/me');localStorage.setItem(USER_KEY,JSON.stringify(data));return data}
export function logout():void{localStorage.removeItem(TOKEN_KEY);localStorage.removeItem(USER_KEY)}
export function getStoredToken():string|null{return localStorage.getItem(TOKEN_KEY)}
export function getStoredUser():User|null{const raw=localStorage.getItem(USER_KEY);if(!raw)return null;try{return JSON.parse(raw) as User}catch{return null}}
