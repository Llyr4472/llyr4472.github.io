// Where a painting must lie so that it covers exactly what the live camera sees. Sizes are in tangents of the view angle: half the width, up, down.
// The page's first script carries this function as text (tools/pages.mjs), so it may use nothing from outside itself.
export function frame(W,H,i){
  const a=W/H,tall=a<1,T=x=>Math.tan(x*Math.PI/360),span=tall?[.325,.488,i?.58:.488]:[2.2*T(38),T(38),T(38)];
  // the same view angle as size() and the same lift as raise() in the valley
  const P=H/2/T(tall?58-18*a:38),up=tall&&i?Math.round(Math.min(.15,Math.max(0,120/H-.08))*H*4)/4:0,mid=H/2-up;
  // a screen wider or taller than the painting: grow it until it covers
  const k=Math.max(1,W/2/(span[0]*P),mid/(span[1]*P),(H-mid)/(span[2]*P))*P;
  return {tall,span,exact:k<P*1.0001,x:W/2-span[0]*k,y:mid-span[1]*k,w:2*span[0]*k,h:(span[1]+span[2])*k}}
