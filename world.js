(function(W){let n=7;const r=(a,b)=>a+(n=n*16807%2147483647)/2147483647*(b-a);
W.GEN=[[-30,-30],[30,-28],[-32,25],[28,30],[0,-8]];W.TREES=[];
for(let i=0;i<230;i++){const x=r(-44,44),z=r(-44,44);if(Math.hypot(x,z-30)<8||W.GEN.some(g=>Math.hypot(x-g[0],z-g[1])<4)||(Math.abs(x)<5&&z<-35))continue;W.TREES.push([x,z])}
const solid=[...W.TREES.map(t=>[...t,.75]),...W.GEN.map(g=>[...g,1])];
W.walk=(p,dx,dz)=>{p.x=Math.max(-43,Math.min(43,p.x+dx));p.z=Math.max(-43,Math.min(43,p.z+dz));for(const[x,z,s]of solid){const ax=p.x-x,az=p.z-z,d=Math.hypot(ax,az),m=s+.4;if(d<m&&d>0){p.x=x+ax/d*m;p.z=z+az/d*m}}}})(typeof module>'u'?window:module.exports);
(function(W){W.nav=(from,to,solids)=>{const N=87,id=(x,z)=>(Math.max(0,Math.min(86,Math.round(z)+43)))*N+Math.max(0,Math.min(86,Math.round(x)+43));
const bad=new Uint8Array(N*N);for(const s of solids){const R=s.r+.42;for(let x=Math.ceil(s.x-R);x<=s.x+R;x++)for(let z=Math.ceil(s.z-R);z<=s.z+R;z++)if(Math.hypot(x-s.x,z-s.z)<R)bad[id(x,z)]=1}
const a=id(from.x,from.z),b=id(to.x,to.z),prev=new Int32Array(N*N).fill(-1),q=[b];prev[b]=b;
for(let h=0;h<q.length&&prev[a]<0;h++){const c=q[h],x=c%N,z=c/N|0;for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const u=x+i,v=z+j,n=v*N+u;if(u<0||v<0||u>86||v>86||prev[n]>=0||(bad[n]&&n!==a)||(i&&j&&(bad[z*N+u]||bad[v*N+x])))continue;prev[n]=c;q.push(n)}}
if(prev[a]<0)return null;const n=prev[a];return{x:n%N-43,z:(n/N|0)-43}}})(typeof module>'u'?window:module.exports);
