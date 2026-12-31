// Start only the body rotation while the roof is already approaching the
// viewport. Camera, cap geometry and narrative continue to use native progress.
const clamp01=(v:number)=>Math.max(0,Math.min(1,v));
const LEAD_TURN=.10;
const REJOIN=.23;

export function bambooEntryProgress(scrollY:number,start:number,viewportHeight:number){
 const visibleStart=Math.max(0,start-viewportHeight);
 if(start<=visibleStart)return 1;
 return clamp01((scrollY-visibleStart)/(start-visibleStart));
}

export function bambooRotationProgress(nativeProgress:number,entryProgress:number){
 const p=clamp01(nativeProgress);
 if(p===0)return LEAD_TURN*clamp01(entryProgress);
 if(p>=REJOIN)return p;
 // Rejoin existing calibrated curve with matching slope at the reveal.
 // The monotonic derivative remains positive, so a reverse touch reverses
 // the exact same path rather than kicking the bamboo backwards.
 return p+LEAD_TURN*(1-p/REJOIN)**2;
}
