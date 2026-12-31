import { PUBLIC_HOME_PATHS, type PublicHomeResource } from '@/lib/publicHomeData';

export async function GET(_request:Request,{params}:{params:Promise<{resource:string}>}) {
 if(process.env.VERCEL_ENV === "production")return new Response(null,{status:404});
 const {resource}=await params;
 if(!Object.prototype.hasOwnProperty.call(PUBLIC_HOME_PATHS,resource))return new Response(null,{status:404});
 const configured=process.env.NEXT_PUBLIC_API_URL;
 if(!configured)return new Response(null,{status:503});
 let origin:URL;
 try{origin=new URL(configured);}catch{return new Response(null,{status:503});}
 // Only the configured existing HTTPS API; no caller-supplied destination,
 // credentials, request body, or cookies are forwarded.
 if(origin.protocol!=='https:'||origin.username||origin.password||origin.pathname!=='/')return new Response(null,{status:503});
 try{
  const upstream=await fetch(new URL(PUBLIC_HOME_PATHS[resource as PublicHomeResource],origin),{signal:AbortSignal.timeout(8000),redirect:'error',cache:'no-store',headers:{Accept:'application/json'}});
  if(!upstream.ok||!upstream.headers.get('content-type')?.includes('application/json'))return new Response(null,{status:502});
  return Response.json(await upstream.json(),{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response(null,{status:502});}
}
