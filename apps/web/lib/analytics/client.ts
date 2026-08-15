'use client';
import type{AnalyticsEventInput}from'@bopaihui/contracts';
const apiUrl='/api';
export function track(input:AnalyticsEventInput){return fetch(`${apiUrl}/analytics/events`,{method:'POST',credentials:'include',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify(input)}).catch(()=>undefined)}
