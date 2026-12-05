'use client';

import { useEffect, useState } from 'react';
import { OrderAPI } from '@/lib/api';
import { garmentPilot } from '@/lib/garmentsPilot';
import { garmentCartPiece, garmentCartSlugs } from '../../../shared/site/GarmentsPickup';

type Stock = Awaited<ReturnType<typeof OrderAPI.garmentStockAdmin>>;
const slugs = garmentCartSlugs.filter(slug => slug !== garmentPilot);
const stateNames:Record<Stock['state'],string> = {
  unconfirmed:'Not confirmed at the café', available:'Available', withdrawn:'Off sale', held:'Held in checkout', sold:'Sold',
};

export default function GarmentsCatalogStock() {
  const [slug,setSlug]=useState('');
  const [stock,setStock]=useState<Stock>();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  useEffect(()=>{
    let current=true;
    setStock(undefined);setMessage('');
    if(slug)void OrderAPI.garmentStockAdmin(slug).then(value=>{if(current)setStock(value);}).catch(()=>{
      if(current)setMessage('Stock information is unavailable.');
    });
    return()=>{current=false;};
  },[slug]);
  const piece=garmentCartPiece(slug);
  async function change(action: Stock['state']|'open'|'pause') {
    if(!piece||!stock||busy)return;
    if(action==='sold'&&!window.confirm(`Mark Edition ${piece.issue} sold at the café? This cannot be undone here.`))return;
    if(action==='open'&&!window.confirm(`Open Edition ${piece.issue} for café pickup only?`))return;
    setBusy(true);setMessage('');
    try {
      if(action==='open'||action==='pause')await OrderAPI.setGarmentStockCheckout(slug,action==='open');
      else if(action==='available'||action==='withdrawn'||action==='sold')await OrderAPI.setGarmentStock(slug,action);
      setStock(await OrderAPI.garmentStockAdmin(slug));
      setMessage(`Edition ${piece.issue} updated.`);
    } catch(err) {setMessage(err instanceof Error ? err.message : 'Stock could not be updated.');}
    finally {setBusy(false);}
  }
  return <details className="mb-6 rounded-box border border-[#7c4d33]/30 p-4">
    <summary className="cursor-pointer text-[#F5F1E6]">Other GARMENTS editions</summary>
    <p className="my-3 text-sm text-[#e3dcd4]">Confirm each piece is at the café before opening checkout. These editions are pickup only. Record café sales here before handing over a garment.</p>
    <label className="block text-[#F5F1E6]">Edition
      <select className="ml-2 rounded-control border border-[#B49B73]/40 bg-[#181818] p-2" value={slug} disabled={busy} onChange={e=>setSlug(e.currentTarget.value)}>
        <option value="">Choose an edition</option>
        {slugs.map(key=><option value={key} key={key}>{garmentCartPiece(key)?.name}</option>)}
      </select>
    </label>
    {stock && <>
      <p className="my-3 text-sm text-[#e3dcd4]">{stateNames[stock.state]} · {stock.enabled&&stock.catalogReady ? 'Checkout enabled' : 'Checkout paused'}</p>
      {!stock.catalogReady&&<p className="my-3 text-sm text-[#e3dcd4]">New edition checkout is not enabled on the server.</p>}
      {stock.state!=='held'&&stock.state!=='sold'&&<div className="flex flex-wrap gap-2">
        <button type="button" className="gj-cta gj-cta--compact" disabled={busy||stock.state==='available'} onClick={()=>void change('available')}>Confirm available</button>
        <button type="button" className="gj-cta gj-cta--quiet gj-cta--compact" disabled={busy||stock.state==='withdrawn'} onClick={()=>void change('withdrawn')}>Take off sale</button>
        <button type="button" className="gj-cta gj-cta--quiet gj-cta--compact" disabled={busy} onClick={()=>void change('sold')}>Mark sold at café</button>
      </div>}
      <button type="button" className="gj-cta gj-cta--compact mt-3" disabled={busy||(!stock.enabled&&(!stock.catalogReady||stock.state!=='available'))} onClick={()=>void change(stock.enabled?'pause':'open')}>{stock.enabled?'Pause online checkout':'Open pickup checkout'}</button>
    </>}
    <p role="status" className="mt-3 text-sm text-[#e3dcd4]">{message}</p>
  </details>;
}
