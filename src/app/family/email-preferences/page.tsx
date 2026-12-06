"use client";
import { useEffect,useState } from "react";
import { FAMILY_WELCOME_CONSENT_COPY } from "../../../../apps/grandmajazz-platform/shared/family-original/marketingChoice";

export default function FamilyEmailPreferences(){
  const [token,setToken]=useState("");
  const [ready,setReady]=useState(false);
  const [pending,setPending]=useState(false);
  const [result,setResult]=useState<"enrolled"|"recorded"|null>(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    const value=new URLSearchParams(window.location.hash.slice(1)).get("invite")||"";
    if(/^[A-Za-z0-9_-]{43}$/.test(value)) setToken(value);
    window.history.replaceState(null,"",window.location.pathname);
    setReady(true);
  },[]);
  async function confirm(){
    if(!token||pending||result)return;
    setPending(true);setError("");
    try{
      const r=await fetch("/api/members/email-permission",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,confirmed:true}),cache:"no-store"});
      const d=await r.json();
      if(!r.ok||!d.recorded)throw new Error(d.error||"Please try again.");
      setResult(d.enrolled?"enrolled":"recorded");setToken("");
    }catch(e){setError(e instanceof Error?e.message:"Please try again.");}
    finally{setPending(false);}
  }
  return <main className="mx-auto min-h-[70vh] max-w-xl px-6 py-24 text-center text-[#eee7db]">
    <h1 className="text-3xl font-light text-[#b49b73]">A little something for the Family.</h1>
    {result?<><p role="status" className="my-6">{result==="enrolled"?"Thank you, my dear. Grandma will keep in touch.":"Thank you, my dear. Your choice is recorded; we’ll keep in touch if email availability permits."}</p><a className="gj-cta gj-cta--quiet" href="/family/">Back to the Family</a></>:<>
      <p className="my-6">Your brick and Family membership are yours either way.</p>
      <p className="my-6">{FAMILY_WELCOME_CONSENT_COPY}</p>
      {ready&&!token?<p role="alert">Open your private invitation from your welcome email to confirm your choice.</p>:<button className="gj-cta" type="button" disabled={!ready||!token||pending} onClick={()=>void confirm()}>{pending?"Saving…":"Of course, Grandma 🤎"}</button>}
      {error&&<p role="alert" className="my-4">{error}</p>}
      <p className="mt-5"><a className="underline" href="/family/">Perhaps another time</a></p>
      <p className="mt-5 text-sm"><a className="underline" href="/privacy/">Privacy & preferences</a></p>
    </>}
  </main>;
}
