(()=>{var Xp=0,Dh=1,qp=2;var qr=1,jp=2,Ha=3,Va=0,cn=1,bi=2,Si=0,jr=1,Zs=2,Nh=3,Uh=4,Yp=5;var Wa=100,$p=101,Zp=102,Jp=103,Kp=104,Qp=200,ef=201,tf=202,nf=203,rf=204,af=205,sf=206,of=207,lf=208,cf=209,hf=210,uf=211,df=212,pf=213,ff=214,Oh=0,Fh=1,Bh=2,Bl=3,kh=4,zh=5,Gh=6,Hh=7,mf=0,gf=1,vf=2,si=0,Vh=1,Wh=2,Xh=3,Xa=4,qh=5,jh=6,Yh=7;var $h=300,qa=301,Yr=302,kl=303,zl=304,Js=306,zr=1e3,dr=1001,il=1002,Hn=1003,yf=1004;var Ks=1005;var It=1006,Gl=1007;var oi=1008;var Nn=1009,Zh=1010,Jh=1011,ja=1012,Hl=1013,$i=1014,Wn=1015,wi=1016,Vl=1017,Wl=1018,Ya=1020,Kh=35902,Qh=35899,xf=1021,_f=1022,li=1023,_r=1026,$r=1027,$a=1028,Xl=1029,Zr=1030,eu=1031;var tu=1033,ql=33776,jl=33777,Yl=33778,$l=33779,nu=35840,iu=35841,ru=35842,au=35843,su=36196,ou=37492,lu=37496,cu=37488,hu=37489,Zl=37490,uu=37491,du=37808,pu=37809,fu=37810,mu=37811,gu=37812,vu=37813,yu=37814,xu=37815,_u=37816,Mu=37817,bu=37818,Su=37819,wu=37820,Eu=37821,Tu=36492,Au=36494,Cu=36495,Ru=36283,Pu=36284,Jl=36285,Iu=36286;var Ts=2300,rl=2301,nl=2302,yh=2303,xh=2400,_h=2401,Mh=2402;var Lu=0,Mf=1,Jr="",ln="srgb",As="srgb-linear",Cs="linear",dt="srgb";var Br=7680;var bf=512,Sf=513,wf=514,Kl=515,Ef=516,Tf=517,Ql=518,Af=519,bh=35044,Za=35048;var Du="300 es",Hi=2e3,Pa=2001;function Qg(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function Rs(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function Cf(){let n=Rs("canvas");return n.style.display="block",n}var cp={},Ia=null;function Nu(...n){let e="THREE."+n.shift();Ia?Ia("log",e,...n):console.log(e,...n)}function Rf(n){let e=n[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=n[1];t&&t.isStackTrace?n[0]+=" "+t.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function Ne(...n){let e="THREE."+(n=Rf(n)).shift();if(Ia)Ia("warn",e,...n);else{let t=n[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...n)}}function Oe(...n){let e="THREE."+(n=Rf(n)).shift();if(Ia)Ia("error",e,...n);else{let t=n[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...n)}}function kr(...n){let e=n.join(" ");e in cp||(cp[e]=!0,Ne(...n))}function Pf(n,e,t){return new Promise(function(i,r){setTimeout(function a(){switch(n.clientWaitSync(e,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:r();break;case n.TIMEOUT_EXPIRED:setTimeout(a,t);break;default:i()}},t)})}var If={[Oh]:1,[Bh]:6,[kh]:7,[Bl]:5,[Fh]:0,[Gh]:2,[Hh]:4,[zh]:3},_i=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){let i=this._listeners;return i!==void 0&&i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){let i=this._listeners;if(i===void 0)return;let r=i[e];if(r!==void 0){let a=r.indexOf(t);a!==-1&&r.splice(a,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let i=t[e.type];if(i!==void 0){e.target=this;let r=i.slice(0);for(let a=0,s=r.length;a<s;a++)r[a].call(this,e);e.target=null}}},sn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],hp=1234567,Ca=Math.PI/180,La=180/Math.PI;function Kr(){let n=4294967295*Math.random()|0,e=4294967295*Math.random()|0,t=4294967295*Math.random()|0,i=4294967295*Math.random()|0;return(sn[255&n]+sn[n>>8&255]+sn[n>>16&255]+sn[n>>24&255]+"-"+sn[255&e]+sn[e>>8&255]+"-"+sn[e>>16&15|64]+sn[e>>24&255]+"-"+sn[63&t|128]+sn[t>>8&255]+"-"+sn[t>>16&255]+sn[t>>24&255]+sn[255&i]+sn[i>>8&255]+sn[i>>16&255]+sn[i>>24&255]).toLowerCase()}function Qe(n,e,t){return Math.max(e,Math.min(t,n))}function Sh(n,e){return(n%e+e)%e}function Ss(n,e,t){return(1-t)*n+t*e}function Aa(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("THREE.MathUtils: Invalid component type.")}}function mn(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return Math.round(4294967295*n);case Uint16Array:return Math.round(65535*n);case Uint8Array:return Math.round(255*n);case Int32Array:return Math.round(2147483647*n);case Int16Array:return Math.round(32767*n);case Int8Array:return Math.round(127*n);default:throw new Error("THREE.MathUtils: Invalid component type.")}}var Qr={DEG2RAD:Ca,RAD2DEG:La,generateUUID:Kr,clamp:Qe,euclideanModulo:Sh,mapLinear:function(n,e,t,i,r){return i+(n-e)*(r-i)/(t-e)},inverseLerp:function(n,e,t){return n!==e?(t-n)/(e-n):0},lerp:Ss,damp:function(n,e,t,i){return Ss(n,e,1-Math.exp(-t*i))},pingpong:function(n,e=1){return e-Math.abs(Sh(n,2*e)-e)},smoothstep:function(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e))*n*(3-2*n)},smootherstep:function(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e))*n*n*(n*(6*n-15)+10)},randInt:function(n,e){return n+Math.floor(Math.random()*(e-n+1))},randFloat:function(n,e){return n+Math.random()*(e-n)},randFloatSpread:function(n){return n*(.5-Math.random())},seededRandom:function(n){n!==void 0&&(hp=n);let e=hp+=1831565813;return e=Math.imul(e^e>>>15,1|e),e^=e+Math.imul(e^e>>>7,61|e),((e^e>>>14)>>>0)/4294967296},degToRad:function(n){return n*Ca},radToDeg:function(n){return n*La},isPowerOfTwo:function(n){return!(n&n-1)&&n!==0},ceilPowerOfTwo:function(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))},floorPowerOfTwo:function(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))},setQuaternionFromProperEuler:function(n,e,t,i,r){let a=Math.cos,s=Math.sin,o=a(t/2),c=s(t/2),l=a((e+i)/2),h=s((e+i)/2),u=a((e-i)/2),p=s((e-i)/2),d=a((i-e)/2),v=s((i-e)/2);switch(r){case"XYX":n.set(o*h,c*u,c*p,o*l);break;case"YZY":n.set(c*p,o*h,c*u,o*l);break;case"ZXZ":n.set(c*u,c*p,o*h,o*l);break;case"XZX":n.set(o*h,c*v,c*d,o*l);break;case"YXY":n.set(c*d,o*h,c*v,o*l);break;case"ZYZ":n.set(c*v,c*d,o*h,o*l);break;default:Ne("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+r)}},normalize:mn,denormalize:Aa},ku=class ku{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6],this.y=r[1]*t+r[4]*i+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Qe(this.x,e.x,t.x),this.y=Qe(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Qe(this.x,e,t),this.y=Qe(this.y,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Qe(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(Qe(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),r=Math.sin(t),a=this.x-e.x,s=this.y-e.y;return this.x=a*i-s*r+e.x,this.y=a*r+s*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};ku.prototype.isVector2=!0;var de=ku,Yt=class{constructor(e=0,t=0,i=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=r}static slerpFlat(e,t,i,r,a,s,o){let c=i[r+0],l=i[r+1],h=i[r+2],u=i[r+3],p=a[s+0],d=a[s+1],v=a[s+2],f=a[s+3];if(u!==f||c!==p||l!==d||h!==v){let b=c*p+l*d+h*v+u*f;b<0&&(p=-p,d=-d,v=-v,f=-f,b=-b);let m=1-o;if(b<.9995){let g=Math.acos(b),_=Math.sin(g);m=Math.sin(m*g)/_,c=c*m+p*(o=Math.sin(o*g)/_),l=l*m+d*o,h=h*m+v*o,u=u*m+f*o}else{c=c*m+p*o,l=l*m+d*o,h=h*m+v*o,u=u*m+f*o;let g=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=g,l*=g,h*=g,u*=g}}e[t]=c,e[t+1]=l,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,i,r,a,s){let o=i[r],c=i[r+1],l=i[r+2],h=i[r+3],u=a[s],p=a[s+1],d=a[s+2],v=a[s+3];return e[t]=o*v+h*u+c*d-l*p,e[t+1]=c*v+h*p+l*u-o*d,e[t+2]=l*v+h*d+o*p-c*u,e[t+3]=h*v-o*u-c*p-l*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,r){return this._x=e,this._y=t,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,r=e._y,a=e._z,s=e._order,o=Math.cos,c=Math.sin,l=o(i/2),h=o(r/2),u=o(a/2),p=c(i/2),d=c(r/2),v=c(a/2);switch(s){case"XYZ":this._x=p*h*u+l*d*v,this._y=l*d*u-p*h*v,this._z=l*h*v+p*d*u,this._w=l*h*u-p*d*v;break;case"YXZ":this._x=p*h*u+l*d*v,this._y=l*d*u-p*h*v,this._z=l*h*v-p*d*u,this._w=l*h*u+p*d*v;break;case"ZXY":this._x=p*h*u-l*d*v,this._y=l*d*u+p*h*v,this._z=l*h*v+p*d*u,this._w=l*h*u-p*d*v;break;case"ZYX":this._x=p*h*u-l*d*v,this._y=l*d*u+p*h*v,this._z=l*h*v-p*d*u,this._w=l*h*u+p*d*v;break;case"YZX":this._x=p*h*u+l*d*v,this._y=l*d*u+p*h*v,this._z=l*h*v-p*d*u,this._w=l*h*u-p*d*v;break;case"XZY":this._x=p*h*u-l*d*v,this._y=l*d*u-p*h*v,this._z=l*h*v+p*d*u,this._w=l*h*u+p*d*v;break;default:Ne("Quaternion: .setFromEuler() encountered an unknown order: "+s)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,r=Math.sin(i);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],r=t[4],a=t[8],s=t[1],o=t[5],c=t[9],l=t[2],h=t[6],u=t[10],p=i+o+u;if(p>0){let d=.5/Math.sqrt(p+1);this._w=.25/d,this._x=(h-c)*d,this._y=(a-l)*d,this._z=(s-r)*d}else if(i>o&&i>u){let d=2*Math.sqrt(1+i-o-u);this._w=(h-c)/d,this._x=.25*d,this._y=(r+s)/d,this._z=(a+l)/d}else if(o>u){let d=2*Math.sqrt(1+o-i-u);this._w=(a-l)/d,this._x=(r+s)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-i-o);this._w=(s-r)/d,this._x=(a+l)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<1e-8?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Qe(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let r=Math.min(1,t/i);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,r=e._y,a=e._z,s=e._w,o=t._x,c=t._y,l=t._z,h=t._w;return this._x=i*h+s*o+r*l-a*c,this._y=r*h+s*c+a*o-i*l,this._z=a*h+s*l+i*c-r*o,this._w=s*h-i*o-r*c-a*l,this._onChangeCallback(),this}slerp(e,t){let i=e._x,r=e._y,a=e._z,s=e._w,o=this.dot(e);o<0&&(i=-i,r=-r,a=-a,s=-s,o=-o);let c=1-t;if(o<.9995){let l=Math.acos(o),h=Math.sin(l);c=Math.sin(c*l)/h,t=Math.sin(t*l)/h,this._x=this._x*c+i*t,this._y=this._y*c+r*t,this._z=this._z*c+a*t,this._w=this._w*c+s*t,this._onChangeCallback()}else this._x=this._x*c+i*t,this._y=this._y*c+r*t,this._z=this._z*c+a*t,this._w=this._w*c+s*t,this.normalize();return this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),a=Math.sqrt(i);return this.set(r*Math.sin(e),r*Math.cos(e),a*Math.sin(t),a*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},zu=class zu{constructor(e=0,t=0,i=0){this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(up.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(up.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,r=this.z,a=e.elements;return this.x=a[0]*t+a[3]*i+a[6]*r,this.y=a[1]*t+a[4]*i+a[7]*r,this.z=a[2]*t+a[5]*i+a[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,a=e.elements,s=1/(a[3]*t+a[7]*i+a[11]*r+a[15]);return this.x=(a[0]*t+a[4]*i+a[8]*r+a[12])*s,this.y=(a[1]*t+a[5]*i+a[9]*r+a[13])*s,this.z=(a[2]*t+a[6]*i+a[10]*r+a[14])*s,this}applyQuaternion(e){let t=this.x,i=this.y,r=this.z,a=e.x,s=e.y,o=e.z,c=e.w,l=2*(s*r-o*i),h=2*(o*t-a*r),u=2*(a*i-s*t);return this.x=t+c*l+s*u-o*h,this.y=i+c*h+o*l-a*u,this.z=r+c*u+a*h-s*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,r=this.z,a=e.elements;return this.x=a[0]*t+a[4]*i+a[8]*r,this.y=a[1]*t+a[5]*i+a[9]*r,this.z=a[2]*t+a[6]*i+a[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Qe(this.x,e.x,t.x),this.y=Qe(this.y,e.y,t.y),this.z=Qe(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Qe(this.x,e,t),this.y=Qe(this.y,e,t),this.z=Qe(this.z,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Qe(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,r=e.y,a=e.z,s=t.x,o=t.y,c=t.z;return this.x=r*c-a*o,this.y=a*s-i*c,this.z=i*o-r*s,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return Xc.copy(this).projectOnVector(e),this.sub(Xc)}reflect(e){return this.sub(Xc.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(Qe(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,r=this.z-e.z;return t*t+i*i+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let r=Math.sin(t)*e;return this.x=r*Math.sin(i),this.y=Math.cos(t)*e,this.z=r*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,4*t)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,3*t)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=2*Math.random()-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};zu.prototype.isVector3=!0;var F=zu,Xc=new F,up=new Yt,Gu=class Gu{constructor(e,t,i,r,a,s,o,c,l){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,r,a,s,o,c,l)}set(e,t,i,r,a,s,o,c,l){let h=this.elements;return h[0]=e,h[1]=r,h[2]=o,h[3]=t,h[4]=a,h[5]=c,h[6]=i,h[7]=s,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,a=this.elements,s=i[0],o=i[3],c=i[6],l=i[1],h=i[4],u=i[7],p=i[2],d=i[5],v=i[8],f=r[0],b=r[3],m=r[6],g=r[1],_=r[4],M=r[7],S=r[2],y=r[5],w=r[8];return a[0]=s*f+o*g+c*S,a[3]=s*b+o*_+c*y,a[6]=s*m+o*M+c*w,a[1]=l*f+h*g+u*S,a[4]=l*b+h*_+u*y,a[7]=l*m+h*M+u*w,a[2]=p*f+d*g+v*S,a[5]=p*b+d*_+v*y,a[8]=p*m+d*M+v*w,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],c=e[6],l=e[7],h=e[8];return t*s*h-t*o*l-i*a*h+i*o*c+r*a*l-r*s*c}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=h*s-o*l,p=o*c-h*a,d=l*a-s*c,v=t*u+i*p+r*d;if(v===0)return this.set(0,0,0,0,0,0,0,0,0);let f=1/v;return e[0]=u*f,e[1]=(r*l-h*i)*f,e[2]=(o*i-r*s)*f,e[3]=p*f,e[4]=(h*t-r*c)*f,e[5]=(r*a-o*t)*f,e[6]=d*f,e[7]=(i*c-l*t)*f,e[8]=(s*t-i*a)*f,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,r,a,s,o){let c=Math.cos(a),l=Math.sin(a);return this.set(i*c,i*l,-i*(c*s+l*o)+s+e,-r*l,r*c,-r*(-l*s+c*o)+o+t,0,0,1),this}scale(e,t){return kr("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(qc.makeScale(e,t)),this}rotate(e){return kr("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(qc.makeRotation(-e)),this}translate(e,t){return kr("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(qc.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<9;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}};Gu.prototype.isMatrix3=!0;var Ve=Gu,qc=new Ve,dp=new Ve().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),pp=new Ve().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function e0(){let n={enabled:!0,workingColorSpace:As,spaces:{},convert:function(r,a,s){return this.enabled!==!1&&a!==s&&a&&s&&(this.spaces[a].transfer===dt&&(r.r=Gi(r.r),r.g=Gi(r.g),r.b=Gi(r.b)),this.spaces[a].primaries!==this.spaces[s].primaries&&(r.applyMatrix3(this.spaces[a].toXYZ),r.applyMatrix3(this.spaces[s].fromXYZ)),this.spaces[s].transfer===dt&&(r.r=Ra(r.r),r.g=Ra(r.g),r.b=Ra(r.b))),r},workingToColorSpace:function(r,a){return this.convert(r,this.workingColorSpace,a)},colorSpaceToWorking:function(r,a){return this.convert(r,a,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===""?Cs:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,a=this.workingColorSpace){return r.fromArray(this.spaces[a].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,a,s){return r.copy(this.spaces[a].toXYZ).multiply(this.spaces[s].fromXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(r,a){return kr("ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),n.workingToColorSpace(r,a)},toWorkingColorSpace:function(r,a){return kr("ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),n.colorSpaceToWorking(r,a)}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[As]:{primaries:e,whitePoint:i,transfer:Cs,toXYZ:dp,fromXYZ:pp,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:ln},outputColorSpaceConfig:{drawingBufferColorSpace:ln}},[ln]:{primaries:e,whitePoint:i,transfer:dt,toXYZ:dp,fromXYZ:pp,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:ln}}}),n}var nt=e0();function Gi(n){return n<.04045?.0773993808*n:Math.pow(.9478672986*n+.0521327014,2.4)}function Ra(n){return n<.0031308?12.92*n:1.055*Math.pow(n,.41666)-.055}var ma,al=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let i;if(e instanceof HTMLCanvasElement)i=e;else{ma===void 0&&(ma=Rs("canvas")),ma.width=e.width,ma.height=e.height;let r=ma.getContext("2d");e instanceof ImageData?r.putImageData(e,0,0):r.drawImage(e,0,0,e.width,e.height),i=ma}return i.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Rs("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let r=i.getImageData(0,0,e.width,e.height),a=r.data;for(let s=0;s<a.length;s++)a[s]=255*Gi(a[s]/255);return i.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(255*Gi(t[i]/255)):t[i]=Gi(t[i]);return{data:t,width:e.width,height:e.height}}return Ne("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},t0=0,Da=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:t0++}),this.uuid=Kr(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width,t.height,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let a;if(Array.isArray(r)){a=[];for(let s=0,o=r.length;s<o;s++)r[s].isDataTexture?a.push(jc(r[s].image)):a.push(jc(r[s]))}else a=jc(r);i.url=a}return t||(e.images[this.uuid]=i),i}};function jc(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?al.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(Ne("Texture: Unable to serialize Texture."),{})}var n0=0,Yc=new F,xn=class n extends _i{constructor(e=n.DEFAULT_IMAGE,t=n.DEFAULT_MAPPING,i=1001,r=1001,a=1006,s=1008,o=1023,c=1009,l=n.DEFAULT_ANISOTROPY,h=""){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:n0++}),this.uuid=Kr(),this.name="",this.source=new Da(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=a,this.minFilter=s,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new de(0,0),this.repeat=new de(1,1),this.center=new de(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ve,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.normalized=!1}get width(){return this.source.getSize(Yc).x}get height(){return this.source.getSize(Yc).y}get depth(){return this.source.getSize(Yc).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let i=e[t];if(i===void 0){Ne(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r!==void 0?r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[t]=i:Ne(`Texture.setValues(): property '${t}' does not exist.`)}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==$h)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case zr:e.x=e.x-Math.floor(e.x);break;case dr:e.x=e.x<0?0:1;break;case il:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case zr:e.y=e.y-Math.floor(e.y);break;case dr:e.y=e.y<0?0:1;break;case il:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};xn.DEFAULT_IMAGE=null,xn.DEFAULT_MAPPING=$h,xn.DEFAULT_ANISOTROPY=1;var Hu=class Hu{constructor(e=0,t=0,i=0,r=1){this.x=e,this.y=t,this.z=i,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,r){return this.x=e,this.y=t,this.z=i,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,a=this.w,s=e.elements;return this.x=s[0]*t+s[4]*i+s[8]*r+s[12]*a,this.y=s[1]*t+s[5]*i+s[9]*r+s[13]*a,this.z=s[2]*t+s[6]*i+s[10]*r+s[14]*a,this.w=s[3]*t+s[7]*i+s[11]*r+s[15]*a,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,i,r,a,c=e.elements,l=c[0],h=c[4],u=c[8],p=c[1],d=c[5],v=c[9],f=c[2],b=c[6],m=c[10];if(Math.abs(h-p)<.01&&Math.abs(u-f)<.01&&Math.abs(v-b)<.01){if(Math.abs(h+p)<.1&&Math.abs(u+f)<.1&&Math.abs(v+b)<.1&&Math.abs(l+d+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let _=(l+1)/2,M=(d+1)/2,S=(m+1)/2,y=(h+p)/4,w=(u+f)/4,P=(v+b)/4;return _>M&&_>S?_<.01?(i=0,r=.707106781,a=.707106781):(i=Math.sqrt(_),r=y/i,a=w/i):M>S?M<.01?(i=.707106781,r=0,a=.707106781):(r=Math.sqrt(M),i=y/r,a=P/r):S<.01?(i=.707106781,r=.707106781,a=0):(a=Math.sqrt(S),i=w/a,r=P/a),this.set(i,r,a,t),this}let g=Math.sqrt((b-v)*(b-v)+(u-f)*(u-f)+(p-h)*(p-h));return Math.abs(g)<.001&&(g=1),this.x=(b-v)/g,this.y=(u-f)/g,this.z=(p-h)/g,this.w=Math.acos((l+d+m-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Qe(this.x,e.x,t.x),this.y=Qe(this.y,e.y,t.y),this.z=Qe(this.z,e.z,t.z),this.w=Qe(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Qe(this.x,e,t),this.y=Qe(this.y,e,t),this.z=Qe(this.z,e,t),this.w=Qe(this.w,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Qe(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};Hu.prototype.isVector4=!0;var ft=Hu,sl=class extends _i{constructor(e=1,t=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:It,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},i),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=i.depth,this.scissor=new ft(0,0,e,t),this.scissorTest=!1,this.viewport=new ft(0,0,e,t),this.textures=[];let r={width:e,height:t,depth:i.depth},a=new xn(r),s=i.count;for(let o=0;o<s;o++)this.textures[o]=a.clone(),this.textures[o].isRenderTargetTexture=!0,this.textures[o].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview,this.useArrayDepthTexture=i.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:It,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,i=1){if(this.width!==e||this.height!==t||this.depth!==i){this.width=e,this.height=t,this.depth=i;for(let r=0,a=this.textures.length;r<a;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=i,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,i=e.textures.length;t<i;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let r=Object.assign({},e.textures[t].image);this.textures[t].source=new Da(r)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},Rn=class extends sl{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}},Ps=class extends xn{constructor(e=null,t=1,i=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Hn,this.minFilter=Hn,this.wrapR=dr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var ol=class extends xn{constructor(e=null,t=1,i=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Hn,this.minFilter=Hn,this.wrapR=dr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Fl=class Fl{constructor(e,t,i,r,a,s,o,c,l,h,u,p,d,v,f,b){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,r,a,s,o,c,l,h,u,p,d,v,f,b)}set(e,t,i,r,a,s,o,c,l,h,u,p,d,v,f,b){let m=this.elements;return m[0]=e,m[4]=t,m[8]=i,m[12]=r,m[1]=a,m[5]=s,m[9]=o,m[13]=c,m[2]=l,m[6]=h,m[10]=u,m[14]=p,m[3]=d,m[7]=v,m[11]=f,m[15]=b,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Fl().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),i.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,i=e.elements,r=1/ga.setFromMatrixColumn(e,0).length(),a=1/ga.setFromMatrixColumn(e,1).length(),s=1/ga.setFromMatrixColumn(e,2).length();return t[0]=i[0]*r,t[1]=i[1]*r,t[2]=i[2]*r,t[3]=0,t[4]=i[4]*a,t[5]=i[5]*a,t[6]=i[6]*a,t[7]=0,t[8]=i[8]*s,t[9]=i[9]*s,t[10]=i[10]*s,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,r=e.y,a=e.z,s=Math.cos(i),o=Math.sin(i),c=Math.cos(r),l=Math.sin(r),h=Math.cos(a),u=Math.sin(a);if(e.order==="XYZ"){let p=s*h,d=s*u,v=o*h,f=o*u;t[0]=c*h,t[4]=-c*u,t[8]=l,t[1]=d+v*l,t[5]=p-f*l,t[9]=-o*c,t[2]=f-p*l,t[6]=v+d*l,t[10]=s*c}else if(e.order==="YXZ"){let p=c*h,d=c*u,v=l*h,f=l*u;t[0]=p+f*o,t[4]=v*o-d,t[8]=s*l,t[1]=s*u,t[5]=s*h,t[9]=-o,t[2]=d*o-v,t[6]=f+p*o,t[10]=s*c}else if(e.order==="ZXY"){let p=c*h,d=c*u,v=l*h,f=l*u;t[0]=p-f*o,t[4]=-s*u,t[8]=v+d*o,t[1]=d+v*o,t[5]=s*h,t[9]=f-p*o,t[2]=-s*l,t[6]=o,t[10]=s*c}else if(e.order==="ZYX"){let p=s*h,d=s*u,v=o*h,f=o*u;t[0]=c*h,t[4]=v*l-d,t[8]=p*l+f,t[1]=c*u,t[5]=f*l+p,t[9]=d*l-v,t[2]=-l,t[6]=o*c,t[10]=s*c}else if(e.order==="YZX"){let p=s*c,d=s*l,v=o*c,f=o*l;t[0]=c*h,t[4]=f-p*u,t[8]=v*u+d,t[1]=u,t[5]=s*h,t[9]=-o*h,t[2]=-l*h,t[6]=d*u+v,t[10]=p-f*u}else if(e.order==="XZY"){let p=s*c,d=s*l,v=o*c,f=o*l;t[0]=c*h,t[4]=-u,t[8]=l*h,t[1]=p*u+f,t[5]=s*h,t[9]=d*u-v,t[2]=v*u-d,t[6]=o*h,t[10]=f*u+p}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(i0,e,r0)}lookAt(e,t,i){let r=this.elements;return Tn.subVectors(e,t),Tn.lengthSq()===0&&(Tn.z=1),Tn.normalize(),rr.crossVectors(i,Tn),rr.lengthSq()===0&&(Math.abs(i.z)===1?Tn.x+=1e-4:Tn.z+=1e-4,Tn.normalize(),rr.crossVectors(i,Tn)),rr.normalize(),Co.crossVectors(Tn,rr),r[0]=rr.x,r[4]=Co.x,r[8]=Tn.x,r[1]=rr.y,r[5]=Co.y,r[9]=Tn.y,r[2]=rr.z,r[6]=Co.z,r[10]=Tn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,a=this.elements,s=i[0],o=i[4],c=i[8],l=i[12],h=i[1],u=i[5],p=i[9],d=i[13],v=i[2],f=i[6],b=i[10],m=i[14],g=i[3],_=i[7],M=i[11],S=i[15],y=r[0],w=r[4],P=r[8],R=r[12],T=r[1],O=r[5],x=r[9],D=r[13],N=r[2],C=r[6],L=r[10],U=r[14],X=r[3],Z=r[7],V=r[11],$=r[15];return a[0]=s*y+o*T+c*N+l*X,a[4]=s*w+o*O+c*C+l*Z,a[8]=s*P+o*x+c*L+l*V,a[12]=s*R+o*D+c*U+l*$,a[1]=h*y+u*T+p*N+d*X,a[5]=h*w+u*O+p*C+d*Z,a[9]=h*P+u*x+p*L+d*V,a[13]=h*R+u*D+p*U+d*$,a[2]=v*y+f*T+b*N+m*X,a[6]=v*w+f*O+b*C+m*Z,a[10]=v*P+f*x+b*L+m*V,a[14]=v*R+f*D+b*U+m*$,a[3]=g*y+_*T+M*N+S*X,a[7]=g*w+_*O+M*C+S*Z,a[11]=g*P+_*x+M*L+S*V,a[15]=g*R+_*D+M*U+S*$,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],r=e[8],a=e[12],s=e[1],o=e[5],c=e[9],l=e[13],h=e[2],u=e[6],p=e[10],d=e[14],v=e[3],f=e[7],b=e[11],m=e[15],g=c*d-l*p,_=o*d-l*u,M=o*p-c*u,S=s*d-l*h,y=s*p-c*h,w=s*u-o*h;return t*(f*g-b*_+m*M)-i*(v*g-b*S+m*y)+r*(v*_-f*S+m*w)-a*(v*M-f*y+b*w)}determinantAffine(){let e=this.elements,t=e[0],i=e[4],r=e[8],a=e[1],s=e[5],o=e[9],c=e[2],l=e[6],h=e[10];return t*(s*h-o*l)-i*(a*h-o*c)+r*(a*l-s*c)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=e[9],p=e[10],d=e[11],v=e[12],f=e[13],b=e[14],m=e[15],g=t*o-i*s,_=t*c-r*s,M=t*l-a*s,S=i*c-r*o,y=i*l-a*o,w=r*l-a*c,P=h*f-u*v,R=h*b-p*v,T=h*m-d*v,O=u*b-p*f,x=u*m-d*f,D=p*m-d*b,N=g*D-_*x+M*O+S*T-y*R+w*P;if(N===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let C=1/N;return e[0]=(o*D-c*x+l*O)*C,e[1]=(r*x-i*D-a*O)*C,e[2]=(f*w-b*y+m*S)*C,e[3]=(p*y-u*w-d*S)*C,e[4]=(c*T-s*D-l*R)*C,e[5]=(t*D-r*T+a*R)*C,e[6]=(b*M-v*w-m*_)*C,e[7]=(h*w-p*M+d*_)*C,e[8]=(s*x-o*T+l*P)*C,e[9]=(i*T-t*x-a*P)*C,e[10]=(v*y-f*M+m*g)*C,e[11]=(u*M-h*y-d*g)*C,e[12]=(o*R-s*O-c*P)*C,e[13]=(t*O-i*R+r*P)*C,e[14]=(f*_-v*S-b*g)*C,e[15]=(h*S-u*_+p*g)*C,this}scale(e){let t=this.elements,i=e.x,r=e.y,a=e.z;return t[0]*=i,t[4]*=r,t[8]*=a,t[1]*=i,t[5]*=r,t[9]*=a,t[2]*=i,t[6]*=r,t[10]*=a,t[3]*=i,t[7]*=r,t[11]*=a,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,r))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),r=Math.sin(t),a=1-i,s=e.x,o=e.y,c=e.z,l=a*s,h=a*o;return this.set(l*s+i,l*o-r*c,l*c+r*o,0,l*o+r*c,h*o+i,h*c-r*s,0,l*c-r*o,h*c+r*s,a*c*c+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,r,a,s){return this.set(1,i,a,0,e,1,s,0,t,r,1,0,0,0,0,1),this}compose(e,t,i){let r=this.elements,a=t._x,s=t._y,o=t._z,c=t._w,l=a+a,h=s+s,u=o+o,p=a*l,d=a*h,v=a*u,f=s*h,b=s*u,m=o*u,g=c*l,_=c*h,M=c*u,S=i.x,y=i.y,w=i.z;return r[0]=(1-(f+m))*S,r[1]=(d+M)*S,r[2]=(v-_)*S,r[3]=0,r[4]=(d-M)*y,r[5]=(1-(p+m))*y,r[6]=(b+g)*y,r[7]=0,r[8]=(v+_)*w,r[9]=(b-g)*w,r[10]=(1-(p+f))*w,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,i){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let a=this.determinantAffine();if(a===0)return i.set(1,1,1),t.identity(),this;let s=ga.set(r[0],r[1],r[2]).length(),o=ga.set(r[4],r[5],r[6]).length(),c=ga.set(r[8],r[9],r[10]).length();a<0&&(s=-s),Qn.copy(this);let l=1/s,h=1/o,u=1/c;return Qn.elements[0]*=l,Qn.elements[1]*=l,Qn.elements[2]*=l,Qn.elements[4]*=h,Qn.elements[5]*=h,Qn.elements[6]*=h,Qn.elements[8]*=u,Qn.elements[9]*=u,Qn.elements[10]*=u,t.setFromRotationMatrix(Qn),i.x=s,i.y=o,i.z=c,this}makePerspective(e,t,i,r,a,s,o=2e3,c=!1){let l=this.elements,h=2*a/(t-e),u=2*a/(i-r),p=(t+e)/(t-e),d=(i+r)/(i-r),v,f;if(c)v=a/(s-a),f=s*a/(s-a);else if(o===Hi)v=-(s+a)/(s-a),f=-2*s*a/(s-a);else{if(o!==Pa)throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);v=-s/(s-a),f=-s*a/(s-a)}return l[0]=h,l[4]=0,l[8]=p,l[12]=0,l[1]=0,l[5]=u,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=v,l[14]=f,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,i,r,a,s,o=2e3,c=!1){let l=this.elements,h=2/(t-e),u=2/(i-r),p=-(t+e)/(t-e),d=-(i+r)/(i-r),v,f;if(c)v=1/(s-a),f=s/(s-a);else if(o===Hi)v=-2/(s-a),f=-(s+a)/(s-a);else{if(o!==Pa)throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);v=-1/(s-a),f=-a/(s-a)}return l[0]=h,l[4]=0,l[8]=0,l[12]=p,l[1]=0,l[5]=u,l[9]=0,l[13]=d,l[2]=0,l[6]=0,l[10]=v,l[14]=f,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<16;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}};Fl.prototype.isMatrix4=!0;var Be=Fl,ga=new F,Qn=new Be,i0=new F(0,0,0),r0=new F(1,1,1),rr=new F,Co=new F,Tn=new F,fp=new Be,mp=new Yt,ni=class n{constructor(e=0,t=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=r}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,r=this._order){return this._x=e,this._y=t,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let r=e.elements,a=r[0],s=r[4],o=r[8],c=r[1],l=r[5],h=r[9],u=r[2],p=r[6],d=r[10];switch(t){case"XYZ":this._y=Math.asin(Qe(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-s,a)):(this._x=Math.atan2(p,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Qe(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,a),this._z=0);break;case"ZXY":this._x=Math.asin(Qe(p,-1,1)),Math.abs(p)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-s,l)):(this._y=0,this._z=Math.atan2(c,a));break;case"ZYX":this._y=Math.asin(-Qe(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(p,d),this._z=Math.atan2(c,a)):(this._x=0,this._z=Math.atan2(-s,l));break;case"YZX":this._z=Math.asin(Qe(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,a)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-Qe(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(p,l),this._y=Math.atan2(o,a)):(this._x=Math.atan2(-h,d),this._y=0);break;default:Ne("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return fp.makeRotationFromQuaternion(e),this.setFromRotationMatrix(fp,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return mp.setFromEuler(this),this.setFromQuaternion(mp,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ni.DEFAULT_ORDER="XYZ";var Na=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},a0=0,gp=new F,va=new Yt,Ui=new Be,Ro=new F,gs=new F,s0=new F,o0=new Yt,vp=new F(1,0,0),yp=new F(0,1,0),xp=new F(0,0,1),_p={type:"added"},l0={type:"removed"},ya={type:"childadded",child:null},$c={type:"childremoved",child:null},en=class n extends _i{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:a0++}),this.uuid=Kr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let e=new F,t=new ni,i=new Yt,r=new F(1,1,1);t._onChange(function(){i.setFromEuler(t,!1)}),i._onChange(function(){t.setFromQuaternion(i,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new Be},normalMatrix:{value:new Ve}}),this.matrix=new Be,this.matrixWorld=new Be,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Na,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return va.setFromAxisAngle(e,t),this.quaternion.multiply(va),this}rotateOnWorldAxis(e,t){return va.setFromAxisAngle(e,t),this.quaternion.premultiply(va),this}rotateX(e){return this.rotateOnAxis(vp,e)}rotateY(e){return this.rotateOnAxis(yp,e)}rotateZ(e){return this.rotateOnAxis(xp,e)}translateOnAxis(e,t){return gp.copy(e).applyQuaternion(this.quaternion),this.position.add(gp.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(vp,e)}translateY(e){return this.translateOnAxis(yp,e)}translateZ(e){return this.translateOnAxis(xp,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Ui.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?Ro.copy(e):Ro.set(e,t,i);let r=this.parent;this.updateWorldMatrix(!0,!1),gs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Ui.lookAt(gs,Ro,this.up):Ui.lookAt(Ro,gs,this.up),this.quaternion.setFromRotationMatrix(Ui),r&&(Ui.extractRotation(r.matrixWorld),va.setFromRotationMatrix(Ui),this.quaternion.premultiply(va.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Oe("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(_p),ya.child=e,this.dispatchEvent(ya),ya.child=null):Oe("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(l0),$c.child=e,this.dispatchEvent($c),$c.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Ui.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Ui.multiply(e.parent.matrixWorld)),e.applyMatrix4(Ui),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(_p),ya.child=e,this.dispatchEvent(ya),ya.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,r=this.children.length;i<r;i++){let a=this.children[i].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let r=this.children;for(let a=0,s=r.length;a<s;a++)r[a].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(gs,e,s0),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(gs,o0,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,i=e.y,r=e.z,a=this.matrix.elements;a[12]+=t-a[0]*t-a[4]*i-a[8]*r,a[13]+=i-a[1]*t-a[5]*i-a[9]*r,a[14]+=r-a[2]*t-a[6]*i-a[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t,i=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),t===!0){let a=this.children;for(let s=0,o=a.length;s<o;s++)a[s].updateWorldMatrix(!1,!0,i)}}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};function a(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(e)),c.uuid}if(r.uuid=this.uuid,r.type=this.type,this.name!==""&&(r.name=this.name),this.castShadow===!0&&(r.castShadow=!0),this.receiveShadow===!0&&(r.receiveShadow=!0),this.visible===!1&&(r.visible=!1),this.frustumCulled===!1&&(r.frustumCulled=!1),this.renderOrder!==0&&(r.renderOrder=this.renderOrder),this.static!==!1&&(r.static=this.static),Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.matrixAutoUpdate===!1&&(r.matrixAutoUpdate=!1),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(o=>({...o})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON())),this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=a(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];a(e.shapes,u)}else a(e.shapes,c)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(a(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(a(e.materials,this.material[c]));r.material=o}else r.material=a(e.materials,this.material);if(this.children.length>0){r.children=[];for(let o=0;o<this.children.length;o++)r.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];r.animations.push(a(e.animations,c))}}if(t){let o=s(e.geometries),c=s(e.materials),l=s(e.textures),h=s(e.images),u=s(e.shapes),p=s(e.skeletons),d=s(e.animations),v=s(e.nodes);o.length>0&&(i.geometries=o),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),h.length>0&&(i.images=h),u.length>0&&(i.shapes=u),p.length>0&&(i.skeletons=p),d.length>0&&(i.animations=d),v.length>0&&(i.nodes=v)}return i.object=r,i;function s(o){let c=[];for(let l in o){let h=o[l];delete h.metadata,c.push(h)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let r=e.children[i];this.add(r.clone())}return this}};en.DEFAULT_UP=new F(0,1,0),en.DEFAULT_MATRIX_AUTO_UPDATE=!0,en.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Ct=class extends en{constructor(){super(),this.isGroup=!0,this.type="Group"}},c0={type:"move"},Ua=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ct,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ct,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new F,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new F),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ct,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new F,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new F,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let r=null,a=null,s=null,o=this._targetRay,c=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){s=!0;for(let f of e.hand.values()){let b=t.getJointPose(f,i),m=this._getHandJoint(l,f);b!==null&&(m.matrix.fromArray(b.transform.matrix),m.matrix.decompose(m.position,m.rotation,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=b.radius),m.visible=b!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],p=h.position.distanceTo(u.position),d=.02,v=.005;l.inputState.pinching&&p>d+v?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&p<=d-v&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(a=t.getPose(e.gripSpace,i),a!==null&&(c.matrix.fromArray(a.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,a.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(a.linearVelocity)):c.hasLinearVelocity=!1,a.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(a.angularVelocity)):c.hasAngularVelocity=!1,c.eventsEnabled&&c.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,i),r===null&&a!==null&&(r=a),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(c0)))}return o!==null&&(o.visible=r!==null),c!==null&&(c.visible=a!==null),l!==null&&(l.visible=s!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let i=new Ct;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}},Lf={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ar={h:0,s:0,l:0},Po={h:0,s:0,l:0};function Zc(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+6*(e-n)*t:t<.5?e:t<2/3?n+6*(e-n)*(2/3-t):n}var be=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let r=e;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=ln){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(255&e)/255,nt.colorSpaceToWorking(this,t),this}setRGB(e,t,i,r=nt.workingColorSpace){return this.r=e,this.g=t,this.b=i,nt.colorSpaceToWorking(this,r),this}setHSL(e,t,i,r=nt.workingColorSpace){if(e=Sh(e,1),t=Qe(t,0,1),i=Qe(i,0,1),t===0)this.r=this.g=this.b=i;else{let a=i<=.5?i*(1+t):i+t-i*t,s=2*i-a;this.r=Zc(s,a,e+1/3),this.g=Zc(s,a,e),this.b=Zc(s,a,e-1/3)}return nt.colorSpaceToWorking(this,r),this}setStyle(e,t=ln){function i(a){a!==void 0&&parseFloat(a)<1&&Ne("Color: Alpha component of "+e+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let a,s=r[1],o=r[2];switch(s){case"rgb":case"rgba":if(a=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(a[4]),this.setRGB(Math.min(255,parseInt(a[1],10))/255,Math.min(255,parseInt(a[2],10))/255,Math.min(255,parseInt(a[3],10))/255,t);if(a=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(a[4]),this.setRGB(Math.min(100,parseInt(a[1],10))/100,Math.min(100,parseInt(a[2],10))/100,Math.min(100,parseInt(a[3],10))/100,t);break;case"hsl":case"hsla":if(a=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(a[4]),this.setHSL(parseFloat(a[1])/360,parseFloat(a[2])/100,parseFloat(a[3])/100,t);break;default:Ne("Color: Unknown color model "+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let a=r[1],s=a.length;if(s===3)return this.setRGB(parseInt(a.charAt(0),16)/15,parseInt(a.charAt(1),16)/15,parseInt(a.charAt(2),16)/15,t);if(s===6)return this.setHex(parseInt(a,16),t);Ne("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=ln){let i=Lf[e.toLowerCase()];return i!==void 0?this.setHex(i,t):Ne("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Gi(e.r),this.g=Gi(e.g),this.b=Gi(e.b),this}copyLinearToSRGB(e){return this.r=Ra(e.r),this.g=Ra(e.g),this.b=Ra(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=ln){return nt.workingToColorSpace(on.copy(this),e),65536*Math.round(Qe(255*on.r,0,255))+256*Math.round(Qe(255*on.g,0,255))+Math.round(Qe(255*on.b,0,255))}getHexString(e=ln){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=nt.workingColorSpace){nt.workingToColorSpace(on.copy(this),t);let i=on.r,r=on.g,a=on.b,s=Math.max(i,r,a),o=Math.min(i,r,a),c,l,h=(o+s)/2;if(o===s)c=0,l=0;else{let u=s-o;switch(l=h<=.5?u/(s+o):u/(2-s-o),s){case i:c=(r-a)/u+(r<a?6:0);break;case r:c=(a-i)/u+2;break;case a:c=(i-r)/u+4}c/=6}return e.h=c,e.s=l,e.l=h,e}getRGB(e,t=nt.workingColorSpace){return nt.workingToColorSpace(on.copy(this),t),e.r=on.r,e.g=on.g,e.b=on.b,e}getStyle(e=ln){nt.workingToColorSpace(on.copy(this),e);let t=on.r,i=on.g,r=on.b;return e!==ln?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(255*t)},${Math.round(255*i)},${Math.round(255*r)})`}offsetHSL(e,t,i){return this.getHSL(ar),this.setHSL(ar.h+e,ar.s+t,ar.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(ar),e.getHSL(Po);let i=Ss(ar.h,Po.h,t),r=Ss(ar.s,Po.s,t),a=Ss(ar.l,Po.l,t);return this.setHSL(i,r,a),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,r=this.b,a=e.elements;return this.r=a[0]*t+a[3]*i+a[6]*r,this.g=a[1]*t+a[4]*i+a[7]*r,this.b=a[2]*t+a[5]*i+a[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},on=new be;be.NAMES=Lf;var Is=class n{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new be(e),this.density=t}clone(){return new n(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var pr=class extends en{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new ni,this.environmentIntensity=1,this.environmentRotation=new ni,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}},ei=new F,Oi=new F,Jc=new F,Fi=new F,xa=new F,_a=new F,Mp=new F,Kc=new F,Qc=new F,eh=new F,th=new ft,nh=new ft,ih=new ft,zi=class n{constructor(e=new F,t=new F,i=new F){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,r){r.subVectors(i,t),ei.subVectors(e,t),r.cross(ei);let a=r.lengthSq();return a>0?r.multiplyScalar(1/Math.sqrt(a)):r.set(0,0,0)}static getBarycoord(e,t,i,r,a){ei.subVectors(r,t),Oi.subVectors(i,t),Jc.subVectors(e,t);let s=ei.dot(ei),o=ei.dot(Oi),c=ei.dot(Jc),l=Oi.dot(Oi),h=Oi.dot(Jc),u=s*l-o*o;if(u===0)return a.set(0,0,0),null;let p=1/u,d=(l*c-o*h)*p,v=(s*h-o*c)*p;return a.set(1-d-v,v,d)}static containsPoint(e,t,i,r){return this.getBarycoord(e,t,i,r,Fi)!==null&&Fi.x>=0&&Fi.y>=0&&Fi.x+Fi.y<=1}static getInterpolation(e,t,i,r,a,s,o,c){return this.getBarycoord(e,t,i,r,Fi)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(a,Fi.x),c.addScaledVector(s,Fi.y),c.addScaledVector(o,Fi.z),c)}static getInterpolatedAttribute(e,t,i,r,a,s){return th.setScalar(0),nh.setScalar(0),ih.setScalar(0),th.fromBufferAttribute(e,t),nh.fromBufferAttribute(e,i),ih.fromBufferAttribute(e,r),s.setScalar(0),s.addScaledVector(th,a.x),s.addScaledVector(nh,a.y),s.addScaledVector(ih,a.z),s}static isFrontFacing(e,t,i,r){return ei.subVectors(i,t),Oi.subVectors(e,t),ei.cross(Oi).dot(r)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,r){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,i,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return ei.subVectors(this.c,this.b),Oi.subVectors(this.a,this.b),.5*ei.cross(Oi).length()}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return n.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return n.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,r,a){return n.getInterpolation(e,this.a,this.b,this.c,t,i,r,a)}containsPoint(e){return n.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return n.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let i=this.a,r=this.b,a=this.c,s,o;xa.subVectors(r,i),_a.subVectors(a,i),Kc.subVectors(e,i);let c=xa.dot(Kc),l=_a.dot(Kc);if(c<=0&&l<=0)return t.copy(i);Qc.subVectors(e,r);let h=xa.dot(Qc),u=_a.dot(Qc);if(h>=0&&u<=h)return t.copy(r);let p=c*u-h*l;if(p<=0&&c>=0&&h<=0)return s=c/(c-h),t.copy(i).addScaledVector(xa,s);eh.subVectors(e,a);let d=xa.dot(eh),v=_a.dot(eh);if(v>=0&&d<=v)return t.copy(a);let f=d*l-c*v;if(f<=0&&l>=0&&v<=0)return o=l/(l-v),t.copy(i).addScaledVector(_a,o);let b=h*v-d*u;if(b<=0&&u-h>=0&&d-v>=0)return Mp.subVectors(a,r),o=(u-h)/(u-h+(d-v)),t.copy(r).addScaledVector(Mp,o);let m=1/(b+f+p);return s=f*m,o=p*m,t.copy(i).addScaledVector(xa,s).addScaledVector(_a,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Mn=class{constructor(e=new F(1/0,1/0,1/0),t=new F(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(ti.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(ti.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=ti.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let a=i.getAttribute("position");if(t===!0&&a!==void 0&&e.isInstancedMesh!==!0)for(let s=0,o=a.count;s<o;s++)e.isMesh===!0?e.getVertexPosition(s,ti):ti.fromBufferAttribute(a,s),ti.applyMatrix4(e.matrixWorld),this.expandByPoint(ti);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Io.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Io.copy(i.boundingBox)),Io.applyMatrix4(e.matrixWorld),this.union(Io)}let r=e.children;for(let a=0,s=r.length;a<s;a++)this.expandByObject(r[a],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,ti),ti.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(vs),Lo.subVectors(this.max,vs),Ma.subVectors(e.a,vs),ba.subVectors(e.b,vs),Sa.subVectors(e.c,vs),sr.subVectors(ba,Ma),or.subVectors(Sa,ba),Nr.subVectors(Ma,Sa);let t=[0,-sr.z,sr.y,0,-or.z,or.y,0,-Nr.z,Nr.y,sr.z,0,-sr.x,or.z,0,-or.x,Nr.z,0,-Nr.x,-sr.y,sr.x,0,-or.y,or.x,0,-Nr.y,Nr.x,0];return!!rh(t,Ma,ba,Sa,Lo)&&(t=[1,0,0,0,1,0,0,0,1],!!rh(t,Ma,ba,Sa,Lo)&&(Do.crossVectors(sr,or),t=[Do.x,Do.y,Do.z],rh(t,Ma,ba,Sa,Lo)))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ti).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=.5*this.getSize(ti).length()),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(Bi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Bi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Bi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Bi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Bi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Bi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Bi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Bi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Bi)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Bi=[new F,new F,new F,new F,new F,new F,new F,new F],ti=new F,Io=new Mn,Ma=new F,ba=new F,Sa=new F,sr=new F,or=new F,Nr=new F,vs=new F,Lo=new F,Do=new F,Ur=new F;function rh(n,e,t,i,r){for(let a=0,s=n.length-3;a<=s;a+=3){Ur.fromArray(n,a);let o=r.x*Math.abs(Ur.x)+r.y*Math.abs(Ur.y)+r.z*Math.abs(Ur.z),c=e.dot(Ur),l=t.dot(Ur),h=i.dot(Ur);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}var bx=h0();function h0(){let n=new ArrayBuffer(4),e=new Float32Array(n),t=new Uint32Array(n),i=new Uint32Array(512),r=new Uint32Array(512);for(let c=0;c<256;++c){let l=c-127;l<-27?(i[c]=0,i[256|c]=32768,r[c]=24,r[256|c]=24):l<-14?(i[c]=1024>>-l-14,i[256|c]=1024>>-l-14|32768,r[c]=-l-1,r[256|c]=-l-1):l<=15?(i[c]=l+15<<10,i[256|c]=l+15<<10|32768,r[c]=13,r[256|c]=13):l<128?(i[c]=31744,i[256|c]=64512,r[c]=24,r[256|c]=24):(i[c]=31744,i[256|c]=64512,r[c]=13,r[256|c]=13)}let a=new Uint32Array(2048),s=new Uint32Array(64),o=new Uint32Array(64);for(let c=1;c<1024;++c){let l=c<<13,h=0;for(;!(8388608&l);)l<<=1,h-=8388608;l&=-8388609,h+=947912704,a[c]=l|h}for(let c=1024;c<2048;++c)a[c]=939524096+(c-1024<<13);for(let c=1;c<31;++c)s[c]=c<<23;s[31]=1199570944,s[32]=2147483648;for(let c=33;c<63;++c)s[c]=2147483648+(c-32<<23);s[63]=3347054592;for(let c=1;c<64;++c)c!==32&&(o[c]=1024);return{floatView:e,uint32View:t,baseTable:i,shiftTable:r,mantissaTable:a,exponentTable:s,offsetTable:o}}var Ht=new F,No=new de,u0=0,_n=class extends _i{constructor(e,t,i=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:u0++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=bh,this.updateRanges=[],this.gpuType=Wn,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let r=0,a=this.itemSize;r<a;r++)this.array[e+r]=t.array[i+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)No.fromBufferAttribute(this,t),No.applyMatrix3(e),this.setXY(t,No.x,No.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)Ht.fromBufferAttribute(this,t),Ht.applyMatrix3(e),this.setXYZ(t,Ht.x,Ht.y,Ht.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)Ht.fromBufferAttribute(this,t),Ht.applyMatrix4(e),this.setXYZ(t,Ht.x,Ht.y,Ht.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Ht.fromBufferAttribute(this,t),Ht.applyNormalMatrix(e),this.setXYZ(t,Ht.x,Ht.y,Ht.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Ht.fromBufferAttribute(this,t),Ht.transformDirection(e),this.setXYZ(t,Ht.x,Ht.y,Ht.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=Aa(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=mn(i,this.array)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=Aa(t,this.array)),t}setX(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=Aa(t,this.array)),t}setY(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=Aa(t,this.array)),t}setZ(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=Aa(t,this.array)),t}setW(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=mn(t,this.array),i=mn(i,this.array)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,r){return e*=this.itemSize,this.normalized&&(t=mn(t,this.array),i=mn(i,this.array),r=mn(r,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this}setXYZW(e,t,i,r,a){return e*=this.itemSize,this.normalized&&(t=mn(t,this.array),i=mn(i,this.array),r=mn(r,this.array),a=mn(a,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this.array[e+3]=a,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==bh&&(e.usage=this.usage),e}dispose(){this.dispatchEvent({type:"dispose"})}};var Ls=class extends _n{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var Ds=class extends _n{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var Re=class extends _n{constructor(e,t,i){super(new Float32Array(e),t,i)}},d0=new Mn,ys=new F,ah=new F,Vn=class{constructor(e=new F,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):d0.setFromPoints(e).getCenter(i);let r=0;for(let a=0,s=e.length;a<s;a++)r=Math.max(r,i.distanceToSquared(e[a]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;ys.subVectors(e,this.center);let t=ys.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),r=.5*(i-this.radius);this.center.addScaledVector(ys,r/i),this.radius+=r}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(ah.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(ys.copy(e.center).add(ah)),this.expandByPoint(ys.copy(e.center).sub(ah))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},p0=0,Gn=new Be,sh=new en,wa=new F,An=new Mn,xs=new Mn,jt=new F,ct=class n extends _i{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:p0++}),this.uuid=Kr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new((function(t){for(let i=t.length-1;i>=0;--i)if(t[i]>=65535)return!0;return!1})(e)?Ds:Ls)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let a=new Ve().getNormalMatrix(e);i.applyNormalMatrix(a),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Gn.makeRotationFromQuaternion(e),this.applyMatrix4(Gn),this}rotateX(e){return Gn.makeRotationX(e),this.applyMatrix4(Gn),this}rotateY(e){return Gn.makeRotationY(e),this.applyMatrix4(Gn),this}rotateZ(e){return Gn.makeRotationZ(e),this.applyMatrix4(Gn),this}translate(e,t,i){return Gn.makeTranslation(e,t,i),this.applyMatrix4(Gn),this}scale(e,t,i){return Gn.makeScale(e,t,i),this.applyMatrix4(Gn),this}lookAt(e){return sh.lookAt(e),sh.updateMatrix(),this.applyMatrix4(sh.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(wa).negate(),this.translate(wa.x,wa.y,wa.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let r=0,a=e.length;r<a;r++){let s=e[r];i.push(s.x,s.y,s.z||0)}this.setAttribute("position",new Re(i,3))}else{let i=Math.min(e.length,t.count);for(let r=0;r<i;r++){let a=e[r];t.setXYZ(r,a.x,a.y,a.z||0)}e.length>t.count&&Ne("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Mn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)return Oe("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),void this.boundingBox.set(new F(-1/0,-1/0,-1/0),new F(1/0,1/0,1/0));if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,r=t.length;i<r;i++){let a=t[i];An.setFromBufferAttribute(a),this.morphTargetsRelative?(jt.addVectors(this.boundingBox.min,An.min),this.boundingBox.expandByPoint(jt),jt.addVectors(this.boundingBox.max,An.max),this.boundingBox.expandByPoint(jt)):(this.boundingBox.expandByPoint(An.min),this.boundingBox.expandByPoint(An.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Oe('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Vn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)return Oe("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),void this.boundingSphere.set(new F,1/0);if(e){let i=this.boundingSphere.center;if(An.setFromBufferAttribute(e),t)for(let a=0,s=t.length;a<s;a++){let o=t[a];xs.setFromBufferAttribute(o),this.morphTargetsRelative?(jt.addVectors(An.min,xs.min),An.expandByPoint(jt),jt.addVectors(An.max,xs.max),An.expandByPoint(jt)):(An.expandByPoint(xs.min),An.expandByPoint(xs.max))}An.getCenter(i);let r=0;for(let a=0,s=e.count;a<s;a++)jt.fromBufferAttribute(e,a),r=Math.max(r,i.distanceToSquared(jt));if(t)for(let a=0,s=t.length;a<s;a++){let o=t[a],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)jt.fromBufferAttribute(o,l),c&&(wa.fromBufferAttribute(e,l),jt.add(wa)),r=Math.max(r,i.distanceToSquared(jt))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Oe('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0)return void Oe("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");let i=t.position,r=t.normal,a=t.uv,s=this.getAttribute("tangent");s!==void 0&&s.count===i.count||(s=new _n(new Float32Array(4*i.count),4),this.setAttribute("tangent",s));let o=[],c=[];for(let P=0;P<i.count;P++)o[P]=new F,c[P]=new F;let l=new F,h=new F,u=new F,p=new de,d=new de,v=new de,f=new F,b=new F;function m(P,R,T){l.fromBufferAttribute(i,P),h.fromBufferAttribute(i,R),u.fromBufferAttribute(i,T),p.fromBufferAttribute(a,P),d.fromBufferAttribute(a,R),v.fromBufferAttribute(a,T),h.sub(l),u.sub(l),d.sub(p),v.sub(p);let O=1/(d.x*v.y-v.x*d.y);isFinite(O)&&(f.copy(h).multiplyScalar(v.y).addScaledVector(u,-d.y).multiplyScalar(O),b.copy(u).multiplyScalar(d.x).addScaledVector(h,-v.x).multiplyScalar(O),o[P].add(f),o[R].add(f),o[T].add(f),c[P].add(b),c[R].add(b),c[T].add(b))}let g=this.groups;g.length===0&&(g=[{start:0,count:e.count}]);for(let P=0,R=g.length;P<R;++P){let T=g[P],O=T.start;for(let x=O,D=O+T.count;x<D;x+=3)m(e.getX(x+0),e.getX(x+1),e.getX(x+2))}let _=new F,M=new F,S=new F,y=new F;function w(P){S.fromBufferAttribute(r,P),y.copy(S);let R=o[P];_.copy(R),_.sub(S.multiplyScalar(S.dot(R))).normalize(),M.crossVectors(y,R);let T=M.dot(c[P])<0?-1:1;s.setXYZW(P,_.x,_.y,_.z,T)}for(let P=0,R=g.length;P<R;++P){let T=g[P],O=T.start;for(let x=O,D=O+T.count;x<D;x+=3)w(e.getX(x+0)),w(e.getX(x+1)),w(e.getX(x+2))}this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==t.count)i=new _n(new Float32Array(3*t.count),3),this.setAttribute("normal",i);else for(let p=0,d=i.count;p<d;p++)i.setXYZ(p,0,0,0);let r=new F,a=new F,s=new F,o=new F,c=new F,l=new F,h=new F,u=new F;if(e)for(let p=0,d=e.count;p<d;p+=3){let v=e.getX(p+0),f=e.getX(p+1),b=e.getX(p+2);r.fromBufferAttribute(t,v),a.fromBufferAttribute(t,f),s.fromBufferAttribute(t,b),h.subVectors(s,a),u.subVectors(r,a),h.cross(u),o.fromBufferAttribute(i,v),c.fromBufferAttribute(i,f),l.fromBufferAttribute(i,b),o.add(h),c.add(h),l.add(h),i.setXYZ(v,o.x,o.y,o.z),i.setXYZ(f,c.x,c.y,c.z),i.setXYZ(b,l.x,l.y,l.z)}else for(let p=0,d=t.count;p<d;p+=3)r.fromBufferAttribute(t,p+0),a.fromBufferAttribute(t,p+1),s.fromBufferAttribute(t,p+2),h.subVectors(s,a),u.subVectors(r,a),h.cross(u),i.setXYZ(p+0,h.x,h.y,h.z),i.setXYZ(p+1,h.x,h.y,h.z),i.setXYZ(p+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)jt.fromBufferAttribute(e,t),jt.normalize(),e.setXYZ(t,jt.x,jt.y,jt.z)}toNonIndexed(){function e(o,c){let l=o.array,h=o.itemSize,u=o.normalized,p=new l.constructor(c.length*h),d=0,v=0;for(let f=0,b=c.length;f<b;f++){d=o.isInterleavedBufferAttribute?c[f]*o.data.stride+o.offset:c[f]*h;for(let m=0;m<h;m++)p[v++]=l[d++]}return new _n(p,h,u)}if(this.index===null)return Ne("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new n,i=this.index.array,r=this.attributes;for(let o in r){let c=e(r[o],i);t.setAttribute(o,c)}let a=this.morphAttributes;for(let o in a){let c=[],l=a[o];for(let h=0,u=l.length;h<u;h++){let p=e(l[h],i);c.push(p)}t.morphAttributes[o]=c}t.morphTargetsRelative=this.morphTargetsRelative;let s=this.groups;for(let o=0,c=s.length;o<c;o++){let l=s[o];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(e[l]=c[l]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let c in i){let l=i[c];e.data.attributes[c]=l.toJSON(e.data)}let r={},a=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,p=l.length;u<p;u++){let d=l[u];h.push(d.toJSON(e.data))}h.length>0&&(r[c]=h,a=!0)}a&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let s=this.groups;s.length>0&&(e.data.groups=JSON.parse(JSON.stringify(s)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone());let r=e.attributes;for(let l in r){let h=r[l];this.setAttribute(l,h.clone(t))}let a=e.morphAttributes;for(let l in a){let h=[],u=a[l];for(let p=0,d=u.length;p<d;p++)h.push(u[p].clone(t));this.morphAttributes[l]=h}this.morphTargetsRelative=e.morphTargetsRelative;let s=e.groups;for(let l=0,h=s.length;l<h;l++){let u=s[l];this.addGroup(u.start,u.count,u.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Sx=new F;var f0=0,Vi=class extends _i{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:f0++}),this.uuid=Kr(),this.name="",this.type="Material",this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new be(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Br,this.stencilZFail=Br,this.stencilZPass=Br,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let i=e[t];if(i===void 0){Ne(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r!==void 0?r&&r.isColor?r.set(i):r&&r.isVector2&&i&&i.isVector2||r&&r.isEuler&&i&&i.isEuler||r&&r.isVector3&&i&&i.isVector3?r.copy(i):this[t]=i:Ne(`Material: '${t}' is not a property of THREE.${this.type}.`)}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};function r(a){let s=[];for(let o in a){let c=a[o];delete c.metadata,s.push(c)}return s}if(i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==1&&(i.blending=this.blending),this.side!==0&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==204&&(i.blendSrc=this.blendSrc),this.blendDst!==205&&(i.blendDst=this.blendDst),this.blendEquation!==100&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==3&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==519&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Br&&(i.stencilFail=this.stencilFail),this.stencilZFail!==Br&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==Br&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.allowOverride===!1&&(i.allowOverride=!1),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData),t){let a=r(e.textures),s=r(e.images);a.length>0&&(i.textures=a),s.length>0&&(i.images=s)}return i}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new be().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessRange=e.iridescenceThicknessRange),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let i=e.normalScale;Array.isArray(i)===!1&&(i=[i,i]),this.normalScale=new de().fromArray(i)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new de().fromArray(e.clearcoatNormalScale)),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,i=null;if(t!==null){let r=t.length;i=new Array(r);for(let a=0;a!==r;++a)i[a]=t[a].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}};var wx=new F,Ex=new F,Tx=new F,Ax=new de,Cx=new de,Rx=new Be,Px=new F,Ix=new F,Lx=new F,Dx=new de,Nx=new de,Ux=new de;var Ox=new F,Fx=new F;var ki=new F,oh=new F,Uo=new F,lr=new F,lh=new F,Oo=new F,ch=new F,fr=class{constructor(e=new F,t=new F(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ki)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ki.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ki.copy(this.origin).addScaledVector(this.direction,t),ki.distanceToSquared(e))}distanceSqToSegment(e,t,i,r){oh.copy(e).add(t).multiplyScalar(.5),Uo.copy(t).sub(e).normalize(),lr.copy(this.origin).sub(oh);let a=.5*e.distanceTo(t),s=-this.direction.dot(Uo),o=lr.dot(this.direction),c=-lr.dot(Uo),l=lr.lengthSq(),h=Math.abs(1-s*s),u,p,d,v;if(h>0)if(u=s*c-o,p=s*o-c,v=a*h,u>=0)if(p>=-v)if(p<=v){let f=1/h;u*=f,p*=f,d=u*(u+s*p+2*o)+p*(s*u+p+2*c)+l}else p=a,u=Math.max(0,-(s*p+o)),d=-u*u+p*(p+2*c)+l;else p=-a,u=Math.max(0,-(s*p+o)),d=-u*u+p*(p+2*c)+l;else p<=-v?(u=Math.max(0,-(-s*a+o)),p=u>0?-a:Math.min(Math.max(-a,-c),a),d=-u*u+p*(p+2*c)+l):p<=v?(u=0,p=Math.min(Math.max(-a,-c),a),d=p*(p+2*c)+l):(u=Math.max(0,-(s*a+o)),p=u>0?a:Math.min(Math.max(-a,-c),a),d=-u*u+p*(p+2*c)+l);else p=s>0?-a:a,u=Math.max(0,-(s*p+o)),d=-u*u+p*(p+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(oh).addScaledVector(Uo,p),d}intersectSphere(e,t){ki.subVectors(e.center,this.origin);let i=ki.dot(this.direction),r=ki.dot(ki)-i*i,a=e.radius*e.radius;if(r>a)return null;let s=Math.sqrt(a-r),o=i-s,c=i+s;return c<0?null:o<0?this.at(c,t):this.at(o,t)}intersectsSphere(e){return!(e.radius<0)&&this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){let i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0?!0:e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,r,a,s,o,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,p=this.origin;return l>=0?(i=(e.min.x-p.x)*l,r=(e.max.x-p.x)*l):(i=(e.max.x-p.x)*l,r=(e.min.x-p.x)*l),h>=0?(a=(e.min.y-p.y)*h,s=(e.max.y-p.y)*h):(a=(e.max.y-p.y)*h,s=(e.min.y-p.y)*h),i>s||a>r?null:((a>i||isNaN(i))&&(i=a),(s<r||isNaN(r))&&(r=s),u>=0?(o=(e.min.z-p.z)*u,c=(e.max.z-p.z)*u):(o=(e.max.z-p.z)*u,c=(e.min.z-p.z)*u),i>c||o>r?null:((o>i||i!=i)&&(i=o),(c<r||r!=r)&&(r=c),r<0?null:this.at(i>=0?i:r,t)))}intersectsBox(e){return this.intersectBox(e,ki)!==null}intersectTriangle(e,t,i,r,a){lh.subVectors(t,e),Oo.subVectors(i,e),ch.crossVectors(lh,Oo);let s,o=this.direction.dot(ch);if(o>0){if(r)return null;s=1}else{if(!(o<0))return null;s=-1,o=-o}lr.subVectors(this.origin,e);let c=s*this.direction.dot(Oo.crossVectors(lr,Oo));if(c<0)return null;let l=s*this.direction.dot(lh.cross(lr));if(l<0||c+l>o)return null;let h=-s*lr.dot(ch);return h<0?null:this.at(h/o,a)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},tn=class extends Vi{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new be(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ni,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},bp=new Be,Or=new fr,Fo=new Vn,Sp=new F,Bo=new F,ko=new F,zo=new F,hh=new F,Go=new F,wp=new F,Ho=new F,Rt=class extends en{constructor(e=new ct,t=new tn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let i=e[t[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){let s=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[s]=r}}}}getVertexPosition(e,t){let i=this.geometry,r=i.attributes.position,a=i.morphAttributes.position,s=i.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(a&&o){Go.set(0,0,0);for(let c=0,l=a.length;c<l;c++){let h=o[c],u=a[c];h!==0&&(hh.fromBufferAttribute(u,e),s?Go.addScaledVector(hh,h):Go.addScaledVector(hh.sub(t),h))}t.add(Go)}return t}raycast(e,t){let i=this.geometry,r=this.material,a=this.matrixWorld;if(r!==void 0){if(i.boundingSphere===null&&i.computeBoundingSphere(),Fo.copy(i.boundingSphere),Fo.applyMatrix4(a),Or.copy(e.ray).recast(e.near),Fo.containsPoint(Or.origin)===!1&&(Or.intersectSphere(Fo,Sp)===null||Or.origin.distanceToSquared(Sp)>(e.far-e.near)**2))return;bp.copy(a).invert(),Or.copy(e.ray).applyMatrix4(bp),i.boundingBox!==null&&Or.intersectsBox(i.boundingBox)===!1||this._computeIntersections(e,t,Or)}}_computeIntersections(e,t,i){let r,a=this.geometry,s=this.material,o=a.index,c=a.attributes.position,l=a.attributes.uv,h=a.attributes.uv1,u=a.attributes.normal,p=a.groups,d=a.drawRange;if(o!==null)if(Array.isArray(s))for(let v=0,f=p.length;v<f;v++){let b=p[v],m=s[b.materialIndex];for(let g=Math.max(b.start,d.start),_=Math.min(o.count,Math.min(b.start+b.count,d.start+d.count));g<_;g+=3)r=Vo(this,m,e,i,l,h,u,o.getX(g),o.getX(g+1),o.getX(g+2)),r&&(r.faceIndex=Math.floor(g/3),r.face.materialIndex=b.materialIndex,t.push(r))}else for(let v=Math.max(0,d.start),f=Math.min(o.count,d.start+d.count);v<f;v+=3)r=Vo(this,s,e,i,l,h,u,o.getX(v),o.getX(v+1),o.getX(v+2)),r&&(r.faceIndex=Math.floor(v/3),t.push(r));else if(c!==void 0)if(Array.isArray(s))for(let v=0,f=p.length;v<f;v++){let b=p[v],m=s[b.materialIndex];for(let g=Math.max(b.start,d.start),_=Math.min(c.count,Math.min(b.start+b.count,d.start+d.count));g<_;g+=3)r=Vo(this,m,e,i,l,h,u,g,g+1,g+2),r&&(r.faceIndex=Math.floor(g/3),r.face.materialIndex=b.materialIndex,t.push(r))}else for(let v=Math.max(0,d.start),f=Math.min(c.count,d.start+d.count);v<f;v+=3)r=Vo(this,s,e,i,l,h,u,v,v+1,v+2),r&&(r.faceIndex=Math.floor(v/3),t.push(r))}};function Vo(n,e,t,i,r,a,s,o,c,l){n.getVertexPosition(o,Bo),n.getVertexPosition(c,ko),n.getVertexPosition(l,zo);let h=(function(u,p,d,v,f,b,m,g){let _;if(_=p.side===1?v.intersectTriangle(m,b,f,!0,g):v.intersectTriangle(f,b,m,p.side===0,g),_===null)return null;Ho.copy(g),Ho.applyMatrix4(u.matrixWorld);let M=d.ray.origin.distanceTo(Ho);return M<d.near||M>d.far?null:{distance:M,point:Ho.clone(),object:u}})(n,e,t,i,Bo,ko,zo,wp);if(h){let u=new F;zi.getBarycoord(wp,Bo,ko,zo,u),r&&(h.uv=zi.getInterpolatedAttribute(r,o,c,l,u,new de)),a&&(h.uv1=zi.getInterpolatedAttribute(a,o,c,l,u,new de)),s&&(h.normal=zi.getInterpolatedAttribute(s,o,c,l,u,new F),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let p={a:o,b:c,c:l,normal:new F,materialIndex:0};zi.getNormal(Bo,ko,zo,p.normal),h.face=p,h.barycoord=u}return h}var Bx=new ft,kx=new ft,zx=new ft,Gx=new ft,Hx=new Be,Vx=new F,Wx=new Vn,Xx=new Be,qx=new fr;var ii=class extends xn{constructor(e=null,t=1,i=1,r,a,s,o,c,l=1003,h=1003,u,p){super(null,s,o,c,l,h,r,a,u,p),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},jx=new Be,Yx=new Be;var Ns=class extends _n{constructor(e,t,i,r=1){super(e,t,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Ea=new Be,Ep=new Be,Wo=[],Tp=new Mn,m0=new Be,_s=new Rt,Ms=new Vn,Mi=class extends Rt{constructor(e,t,i){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Ns(new Float32Array(16*i),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let r=0;r<i;r++)this.setMatrixAt(r,m0)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Mn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,Ea),Tp.copy(e.boundingBox).applyMatrix4(Ea),this.boundingBox.union(Tp)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new Vn),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,Ea),Ms.copy(e.boundingSphere).applyMatrix4(Ea),this.boundingSphere.union(Ms)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,3*e)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,16*e)}getMorphAt(e,t){let i=t.morphTargetInfluences,r=this.morphTexture.source.data.data,a=e*(i.length+1)+1;for(let s=0;s<i.length;s++)i[s]=r[a+s]}raycast(e,t){let i=this.matrixWorld,r=this.count;if(_s.geometry=this.geometry,_s.material=this.material,_s.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ms.copy(this.boundingSphere),Ms.applyMatrix4(i),e.ray.intersectsSphere(Ms)!==!1))for(let a=0;a<r;a++){this.getMatrixAt(a,Ea),Ep.multiplyMatrices(i,Ea),_s.matrixWorld=Ep,_s.raycast(e,Wo);for(let s=0,o=Wo.length;s<o;s++){let c=Wo[s];c.instanceId=a,c.object=this,t.push(c)}Wo.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new Ns(new Float32Array(3*this.instanceMatrix.count).fill(1),3)),t.toArray(this.instanceColor.array,3*e),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,16*e),this}setMorphAt(e,t){let i=t.morphTargetInfluences,r=i.length+1;this.morphTexture===null&&(this.morphTexture=new ii(new Float32Array(r*this.count),r,this.count,$a,Wn));let a=this.morphTexture.source.data.data,s=0;for(let l=0;l<i.length;l++)s+=i[l];let o=this.geometry.morphTargetsRelative?1:1-s,c=r*e;return a[c]=o,a.set(i,c+1),this}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},uh=new F,g0=new F,v0=new Ve,yi=class{constructor(e=new F(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,r){return this.normal.set(e,t,i),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){let r=uh.subVectors(i,t).cross(g0.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,i=!0){let r=e.delta(uh),a=this.normal.dot(r);if(a===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let s=-(e.start.dot(this.normal)+this.constant)/a;return i===!0&&(s<0||s>1)?null:t.copy(e.start).addScaledVector(r,s)}intersectsLine(e){let t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let i=t||v0.getNormalMatrix(e),r=this.coplanarPoint(uh).applyMatrix4(e),a=this.normal.applyMatrix3(i).normalize();return this.constant=-r.dot(a),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}},Fr=new Vn,y0=new de(.5,.5),Xo=new F,Wi=class{constructor(e=new yi,t=new yi,i=new yi,r=new yi,a=new yi,s=new yi){this.planes=[e,t,i,r,a,s]}set(e,t,i,r,a,s){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(i),o[3].copy(r),o[4].copy(a),o[5].copy(s),this}copy(e){let t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=2e3,i=!1){let r=this.planes,a=e.elements,s=a[0],o=a[1],c=a[2],l=a[3],h=a[4],u=a[5],p=a[6],d=a[7],v=a[8],f=a[9],b=a[10],m=a[11],g=a[12],_=a[13],M=a[14],S=a[15];if(r[0].setComponents(l-s,d-h,m-v,S-g).normalize(),r[1].setComponents(l+s,d+h,m+v,S+g).normalize(),r[2].setComponents(l+o,d+u,m+f,S+_).normalize(),r[3].setComponents(l-o,d-u,m-f,S-_).normalize(),i)r[4].setComponents(c,p,b,M).normalize(),r[5].setComponents(l-c,d-p,m-b,S-M).normalize();else if(r[4].setComponents(l-c,d-p,m-b,S-M).normalize(),t===Hi)r[5].setComponents(l+c,d+p,m+b,S+M).normalize();else{if(t!==Pa)throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);r[5].setComponents(c,p,b,M).normalize()}return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Fr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Fr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Fr)}intersectsSprite(e){Fr.center.set(0,0,0);let t=y0.distanceTo(e.center);return Fr.radius=.7071067811865476+t,Fr.applyMatrix4(e.matrixWorld),this.intersectsSphere(Fr)}intersectsSphere(e){let t=this.planes,i=e.center,r=-e.radius;for(let a=0;a<6;a++)if(t[a].distanceToPoint(i)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let i=0;i<6;i++){let r=t[i];if(Xo.x=r.normal.x>0?e.max.x:e.min.x,Xo.y=r.normal.y>0?e.max.y:e.min.y,Xo.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(Xo)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Ap=new Be,ll=class n{constructor(){this.coordinateSystem=Hi,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,i=this._frustums;for(let r=0;r<t.length;r++){let a=t[r];Ap.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse),i[r]===void 0&&(i[r]=new Wi),i[r].setFromProjectionMatrix(Ap,a.coordinateSystem,a.reversedDepth)}return this._count=t.length,this}intersectsObject(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,i=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new Wi),t[r].copy(i[r]);return this._count=e._count,this}clone(){return new n().copy(this)}};var wh=class{constructor(){this.index=0,this.pool=[],this.list=[]}push(e,t,i,r){let a=this.pool,s=this.list;this.index>=a.length&&a.push({start:-1,count:-1,z:-1,index:-1});let o=a[this.index];s.push(o),this.index++,o.start=e,o.count=t,o.z=i,o.index=r}reset(){this.list.length=0,this.index=0}},$x=new Be,Zx=new be(1,1,1),Jx=new Wi,Kx=new ll,Qx=new Mn,e_=new Vn,t_=new F,n_=new F,i_=new F,r_=new wh,a_=new Rt;var s_=new F,o_=new F,l_=new Be,c_=new fr,h_=new Vn,u_=new F,d_=new F;var p_=new F,f_=new F;var Oa=class extends Vi{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new be(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Cp=new Be,Eh=new fr,qo=new Vn,jo=new F,Us=class extends en{constructor(e=new ct,t=new Oa){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}raycast(e,t){let i=this.geometry,r=this.matrixWorld,a=e.params.Points.threshold,s=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),qo.copy(i.boundingSphere),qo.applyMatrix4(r),qo.radius+=a,e.ray.intersectsSphere(qo)===!1)return;Cp.copy(r).invert(),Eh.copy(e.ray).applyMatrix4(Cp);let o=a/((this.scale.x+this.scale.y+this.scale.z)/3),c=o*o,l=i.index,h=i.attributes.position;if(l!==null)for(let u=Math.max(0,s.start),p=Math.min(l.count,s.start+s.count);u<p;u++){let d=l.getX(u);jo.fromBufferAttribute(h,d),Rp(jo,d,c,r,e,t,this)}else for(let u=Math.max(0,s.start),p=Math.min(h.count,s.start+s.count);u<p;u++)jo.fromBufferAttribute(h,u),Rp(jo,u,c,r,e,t,this)}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let i=e[t[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){let s=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[s]=r}}}}};function Rp(n,e,t,i,r,a,s){let o=Eh.distanceSqToPoint(n);if(o<t){let c=new F;Eh.closestPointToPoint(n,c),c.applyMatrix4(i);let l=r.ray.origin.distanceTo(c);if(l<r.near||l>r.far)return;a.push({distance:l,distanceToRay:Math.sqrt(o),point:c,index:e,face:null,faceIndex:null,barycoord:null,object:s})}}var Os=class extends xn{constructor(e=[],t=301,i,r,a,s,o,c,l,h){super(e,t,i,r,a,s,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}};var Xi=class extends xn{constructor(e,t,i=1014,r,a,s,o=1003,c=1003,l,h=1026,u=1){if(h!==_r&&h!==1027)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");super({width:e,height:t,depth:u},r,a,s,o,c,h,i,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Da(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}},cl=class extends Xi{constructor(e,t=1014,i=301,r,a,s=1003,o=1003,c,l=1026){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,i,r,a,s,o,c,l),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Fs=class extends xn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Gr=class n extends ct{constructor(e=1,t=1,i=1,r=1,a=1,s=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:r,heightSegments:a,depthSegments:s};let o=this;r=Math.floor(r),a=Math.floor(a),s=Math.floor(s);let c=[],l=[],h=[],u=[],p=0,d=0;function v(f,b,m,g,_,M,S,y,w,P,R){let T=M/w,O=S/P,x=M/2,D=S/2,N=y/2,C=w+1,L=P+1,U=0,X=0,Z=new F;for(let V=0;V<L;V++){let $=V*O-D;for(let H=0;H<C;H++){let W=H*T-x;Z[f]=W*g,Z[b]=$*_,Z[m]=N,l.push(Z.x,Z.y,Z.z),Z[f]=0,Z[b]=0,Z[m]=y>0?1:-1,h.push(Z.x,Z.y,Z.z),u.push(H/w),u.push(1-V/P),U+=1}}for(let V=0;V<P;V++)for(let $=0;$<w;$++){let H=p+$+C*V,W=p+$+C*(V+1),J=p+($+1)+C*(V+1),ee=p+($+1)+C*V;c.push(H,W,ee),c.push(W,J,ee),X+=6}o.addGroup(d,X,R),d+=X,p+=U}v("z","y","x",-1,-1,i,t,e,s,a,0),v("z","y","x",1,-1,i,t,-e,s,a,1),v("x","z","y",1,1,e,i,t,r,s,2),v("x","z","y",1,-1,e,i,-t,r,s,3),v("x","y","z",1,-1,e,t,i,r,a,4),v("x","y","z",-1,-1,e,t,-i,r,a,5),this.setIndex(c),this.setAttribute("position",new Re(l,3)),this.setAttribute("normal",new Re(h,3)),this.setAttribute("uv",new Re(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},qi=class n extends ct{constructor(e=1,t=1,i=4,r=8,a=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:i,radialSegments:r,heightSegments:a},t=Math.max(0,t),i=Math.max(1,Math.floor(i)),r=Math.max(3,Math.floor(r)),a=Math.max(1,Math.floor(a));let s=[],o=[],c=[],l=[],h=t/2,u=Math.PI/2*e,p=t,d=2*u+p,v=2*i+a,f=r+1,b=new F,m=new F;for(let g=0;g<=v;g++){let _=0,M=0,S=0,y=0;if(g<=i){let R=g/i,T=R*Math.PI/2;M=-h-e*Math.cos(T),S=e*Math.sin(T),y=-e*Math.cos(T),_=R*u}else if(g<=i+a){let R=(g-i)/a;M=R*t-h,S=e,y=0,_=u+R*p}else{let R=(g-i-a)/i,T=R*Math.PI/2;M=h+e*Math.sin(T),S=e*Math.cos(T),y=e*Math.sin(T),_=u+p+R*u}let w=Math.max(0,Math.min(1,_/d)),P=0;g===0?P=.5/r:g===v&&(P=-.5/r);for(let R=0;R<=r;R++){let T=R/r,O=T*Math.PI*2,x=Math.sin(O),D=Math.cos(O);m.x=-S*D,m.y=M,m.z=S*x,o.push(m.x,m.y,m.z),b.set(-S*D,y,S*x),b.normalize(),c.push(b.x,b.y,b.z),l.push(T+P,w)}if(g>0){let R=(g-1)*f;for(let T=0;T<r;T++){let O=R+T,x=R+T+1,D=g*f+T,N=g*f+T+1;s.push(O,x,D),s.push(x,N,D)}}}this.setIndex(s),this.setAttribute("position",new Re(o,3)),this.setAttribute("normal",new Re(c,3)),this.setAttribute("uv",new Re(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},Fa=class n extends ct{constructor(e=1,t=32,i=0,r=2*Math.PI){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:i,thetaLength:r},t=Math.max(3,t);let a=[],s=[],o=[],c=[],l=new F,h=new de;s.push(0,0,0),o.push(0,0,1),c.push(.5,.5);for(let u=0,p=3;u<=t;u++,p+=3){let d=i+u/t*r;l.x=e*Math.cos(d),l.y=e*Math.sin(d),s.push(l.x,l.y,l.z),o.push(0,0,1),h.x=(s[p]/e+1)/2,h.y=(s[p+1]/e+1)/2,c.push(h.x,h.y)}for(let u=1;u<=t;u++)a.push(u,u+1,0);this.setIndex(a),this.setAttribute("position",new Re(s,3)),this.setAttribute("normal",new Re(o,3)),this.setAttribute("uv",new Re(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Lt=class n extends ct{constructor(e=1,t=1,i=1,r=32,a=1,s=!1,o=0,c=2*Math.PI){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:r,heightSegments:a,openEnded:s,thetaStart:o,thetaLength:c};let l=this;r=Math.floor(r),a=Math.floor(a);let h=[],u=[],p=[],d=[],v=0,f=[],b=i/2,m=0;function g(_){let M=v,S=new de,y=new F,w=0,P=_===!0?e:t,R=_===!0?1:-1;for(let O=1;O<=r;O++)u.push(0,b*R,0),p.push(0,R,0),d.push(.5,.5),v++;let T=v;for(let O=0;O<=r;O++){let x=O/r*c+o,D=Math.cos(x),N=Math.sin(x);y.x=P*N,y.y=b*R,y.z=P*D,u.push(y.x,y.y,y.z),p.push(0,R,0),S.x=.5*D+.5,S.y=.5*N*R+.5,d.push(S.x,S.y),v++}for(let O=0;O<r;O++){let x=M+O,D=T+O;_===!0?h.push(D,D+1,x):h.push(D+1,D,x),w+=3}l.addGroup(m,w,_===!0?1:2),m+=w}(function(){let _=new F,M=new F,S=0,y=(t-e)/i;for(let w=0;w<=a;w++){let P=[],R=w/a,T=R*(t-e)+e;for(let O=0;O<=r;O++){let x=O/r,D=x*c+o,N=Math.sin(D),C=Math.cos(D);M.x=T*N,M.y=-R*i+b,M.z=T*C,u.push(M.x,M.y,M.z),_.set(N,y,C).normalize(),p.push(_.x,_.y,_.z),d.push(x,1-R),P.push(v++)}f.push(P)}for(let w=0;w<r;w++)for(let P=0;P<a;P++){let R=f[P][w],T=f[P+1][w],O=f[P+1][w+1],x=f[P][w+1];(e>0||P!==0)&&(h.push(R,T,x),S+=3),(t>0||P!==a-1)&&(h.push(T,O,x),S+=3)}l.addGroup(m,S,0),m+=S})(),s===!1&&(e>0&&g(!0),t>0&&g(!1)),this.setIndex(h),this.setAttribute("position",new Re(u,3)),this.setAttribute("normal",new Re(p,3)),this.setAttribute("uv",new Re(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Pn=class n extends Lt{constructor(e=1,t=1,i=32,r=1,a=!1,s=0,o=2*Math.PI){super(0,e,t,i,r,a,s,o),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:i,heightSegments:r,openEnded:a,thetaStart:s,thetaLength:o}}static fromJSON(e){return new n(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},mr=class n extends ct{constructor(e=[],t=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:i,detail:r};let a=[],s=[];function o(d,v,f,b){let m=b+1,g=[];for(let _=0;_<=m;_++){g[_]=[];let M=d.clone().lerp(f,_/m),S=v.clone().lerp(f,_/m),y=m-_;for(let w=0;w<=y;w++)g[_][w]=w===0&&_===m?M:M.clone().lerp(S,w/y)}for(let _=0;_<m;_++)for(let M=0;M<2*(m-_)-1;M++){let S=Math.floor(M/2);M%2==0?(c(g[_][S+1]),c(g[_+1][S]),c(g[_][S])):(c(g[_][S+1]),c(g[_+1][S+1]),c(g[_+1][S]))}}function c(d){a.push(d.x,d.y,d.z)}function l(d,v){let f=3*d;v.x=e[f+0],v.y=e[f+1],v.z=e[f+2]}function h(d,v,f,b){b<0&&d.x===1&&(s[v]=d.x-1),f.x===0&&f.z===0&&(s[v]=b/2/Math.PI+.5)}function u(d){return Math.atan2(d.z,-d.x)}function p(d){return Math.atan2(-d.y,Math.sqrt(d.x*d.x+d.z*d.z))}(function(d){let v=new F,f=new F,b=new F;for(let m=0;m<t.length;m+=3)l(t[m+0],v),l(t[m+1],f),l(t[m+2],b),o(v,f,b,d)})(r),(function(d){let v=new F;for(let f=0;f<a.length;f+=3)v.x=a[f+0],v.y=a[f+1],v.z=a[f+2],v.normalize().multiplyScalar(d),a[f+0]=v.x,a[f+1]=v.y,a[f+2]=v.z})(i),(function(){let d=new F;for(let v=0;v<a.length;v+=3){d.x=a[v+0],d.y=a[v+1],d.z=a[v+2];let f=u(d)/2/Math.PI+.5,b=p(d)/Math.PI+.5;s.push(f,1-b)}(function(){let v=new F,f=new F,b=new F,m=new F,g=new de,_=new de,M=new de;for(let S=0,y=0;S<a.length;S+=9,y+=6){v.set(a[S+0],a[S+1],a[S+2]),f.set(a[S+3],a[S+4],a[S+5]),b.set(a[S+6],a[S+7],a[S+8]),g.set(s[y+0],s[y+1]),_.set(s[y+2],s[y+3]),M.set(s[y+4],s[y+5]),m.copy(v).add(f).add(b).divideScalar(3);let w=u(m);h(g,y+0,v,w),h(_,y+2,f,w),h(M,y+4,b,w)}})(),(function(){for(let v=0;v<s.length;v+=6){let f=s[v+0],b=s[v+2],m=s[v+4],g=Math.max(f,b,m),_=Math.min(f,b,m);g>.9&&_<.1&&(f<.2&&(s[v+0]+=1),b<.2&&(s[v+2]+=1),m<.2&&(s[v+4]+=1))}})()})(),this.setAttribute("position",new Re(a,3)),this.setAttribute("normal",new Re(a.slice(),3)),this.setAttribute("uv",new Re(s,2)),r===0?this.computeVertexNormals():this.normalizeNormals()}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.vertices,e.indices,e.radius,e.detail)}},gr=class n extends mr{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2,r=1/i;super([-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-r,-i,0,-r,i,0,r,-i,0,r,i,-r,-i,0,-r,i,0,r,-i,0,r,i,0,-i,0,-r,i,0,-r,-i,0,r,i,0,r],[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9],e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},Yo=new F,$o=new F,dh=new F,Zo=new zi,hl=class extends ct{constructor(e=null,t=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:e,thresholdAngle:t},e!==null){let r=Math.pow(10,4),a=Math.cos(Ca*t),s=e.getIndex(),o=e.getAttribute("position"),c=s?s.count:o.count,l=[0,0,0],h=["a","b","c"],u=new Array(3),p={},d=[];for(let v=0;v<c;v+=3){s?(l[0]=s.getX(v),l[1]=s.getX(v+1),l[2]=s.getX(v+2)):(l[0]=v,l[1]=v+1,l[2]=v+2);let{a:f,b,c:m}=Zo;if(f.fromBufferAttribute(o,l[0]),b.fromBufferAttribute(o,l[1]),m.fromBufferAttribute(o,l[2]),Zo.getNormal(dh),u[0]=`${Math.round(f.x*r)},${Math.round(f.y*r)},${Math.round(f.z*r)}`,u[1]=`${Math.round(b.x*r)},${Math.round(b.y*r)},${Math.round(b.z*r)}`,u[2]=`${Math.round(m.x*r)},${Math.round(m.y*r)},${Math.round(m.z*r)}`,u[0]!==u[1]&&u[1]!==u[2]&&u[2]!==u[0])for(let g=0;g<3;g++){let _=(g+1)%3,M=u[g],S=u[_],y=Zo[h[g]],w=Zo[h[_]],P=`${M}_${S}`,R=`${S}_${M}`;R in p&&p[R]?(dh.dot(p[R].normal)<=a&&(d.push(y.x,y.y,y.z),d.push(w.x,w.y,w.z)),p[R]=null):P in p||(p[P]={index0:l[g],index1:l[_],normal:dh.clone()})}}for(let v in p)if(p[v]){let{index0:f,index1:b}=p[v];Yo.fromBufferAttribute(o,f),$o.fromBufferAttribute(o,b),d.push(Yo.x,Yo.y,Yo.z),d.push($o.x,$o.y,$o.z)}this.setAttribute("position",new Re(d,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}},In=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Ne("Curve: .getPoint() not implemented.")}getPointAt(e,t){let i=this.getUtoTmapping(e);return this.getPoint(i,t)}getPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return t}getSpacedPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPointAt(i/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],i,r=this.getPoint(0),a=0;t.push(0);for(let s=1;s<=e;s++)i=this.getPoint(s/e),a+=i.distanceTo(r),t.push(a),r=i;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let i=this.getLengths(),r=0,a=i.length,s;s=t||e*i[a-1];let o,c=0,l=a-1;for(;c<=l;)if(r=Math.floor(c+(l-c)/2),o=i[r]-s,o<0)c=r+1;else{if(!(o>0)){l=r;break}l=r-1}if(r=l,i[r]===s)return r/(a-1);let h=i[r];return(r+(s-h)/(i[r+1]-h))/(a-1)}getTangent(e,t){let r=e-1e-4,a=e+1e-4;r<0&&(r=0),a>1&&(a=1);let s=this.getPoint(r),o=this.getPoint(a),c=t||(s.isVector2?new de:new F);return c.copy(o).sub(s).normalize(),c}getTangentAt(e,t){let i=this.getUtoTmapping(e);return this.getTangent(i,t)}computeFrenetFrames(e,t=!1){let i=new F,r=[],a=[],s=[],o=new F,c=new Be;for(let d=0;d<=e;d++){let v=d/e;r[d]=this.getTangentAt(v,new F)}a[0]=new F,s[0]=new F;let l=Number.MAX_VALUE,h=Math.abs(r[0].x),u=Math.abs(r[0].y),p=Math.abs(r[0].z);h<=l&&(l=h,i.set(1,0,0)),u<=l&&(l=u,i.set(0,1,0)),p<=l&&i.set(0,0,1),o.crossVectors(r[0],i).normalize(),a[0].crossVectors(r[0],o),s[0].crossVectors(r[0],a[0]);for(let d=1;d<=e;d++){if(a[d]=a[d-1].clone(),s[d]=s[d-1].clone(),o.crossVectors(r[d-1],r[d]),o.length()>Number.EPSILON){o.normalize();let v=Math.acos(Qe(r[d-1].dot(r[d]),-1,1));a[d].applyMatrix4(c.makeRotationAxis(o,v))}s[d].crossVectors(r[d],a[d])}if(t===!0){let d=Math.acos(Qe(a[0].dot(a[e]),-1,1));d/=e,r[0].dot(o.crossVectors(a[0],a[e]))>0&&(d=-d);for(let v=1;v<=e;v++)a[v].applyMatrix4(c.makeRotationAxis(r[v],d*v)),s[v].crossVectors(r[v],a[v])}return{tangents:r,normals:a,binormals:s}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}},Ba=class extends In{constructor(e=0,t=0,i=1,r=1,a=0,s=2*Math.PI,o=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=i,this.yRadius=r,this.aStartAngle=a,this.aEndAngle=s,this.aClockwise=o,this.aRotation=c}getPoint(e,t=new de){let i=t,r=2*Math.PI,a=this.aEndAngle-this.aStartAngle,s=Math.abs(a)<Number.EPSILON;for(;a<0;)a+=r;for(;a>r;)a-=r;a<Number.EPSILON&&(a=s?0:r),this.aClockwise!==!0||s||(a===r?a=-r:a-=r);let o=this.aStartAngle+e*a,c=this.aX+this.xRadius*Math.cos(o),l=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),p=c-this.aX,d=l-this.aY;c=p*h-d*u+this.aX,l=p*u+d*h+this.aY}return i.set(c,l)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},ul=class extends Ba{constructor(e,t,i,r,a,s){super(e,t,i,i,r,a,s),this.isArcCurve=!0,this.type="ArcCurve"}};function Uu(){let n=0,e=0,t=0,i=0;function r(a,s,o,c){n=a,e=o,t=-3*a+3*s-2*o-c,i=2*a-2*s+o+c}return{initCatmullRom:function(a,s,o,c,l){r(s,o,l*(o-a),l*(c-s))},initNonuniformCatmullRom:function(a,s,o,c,l,h,u){let p=(s-a)/l-(o-a)/(l+h)+(o-s)/h,d=(o-s)/h-(c-s)/(h+u)+(c-o)/u;p*=h,d*=h,r(s,o,p,d)},calc:function(a){let s=a*a;return n+e*a+t*s+i*(s*a)}}}var Pp=new F,Ip=new F,ph=new Uu,fh=new Uu,mh=new Uu,Hr=class extends In{constructor(e=[],t=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=i,this.tension=r}getPoint(e,t=new F){let i=t,r=this.points,a=r.length,s=(a-(this.closed?0:1))*e,o,c,l=Math.floor(s),h=s-l;this.closed?l+=l>0?0:(Math.floor(Math.abs(l)/a)+1)*a:h===0&&l===a-1&&(l=a-2,h=1),this.closed||l>0?o=r[(l-1)%a]:(Ip.subVectors(r[0],r[1]).add(r[0]),o=Ip);let u=r[l%a],p=r[(l+1)%a];if(this.closed||l+2<a?c=r[(l+2)%a]:(Pp.subVectors(r[a-1],r[a-2]).add(r[a-1]),c=Pp),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,v=Math.pow(o.distanceToSquared(u),d),f=Math.pow(u.distanceToSquared(p),d),b=Math.pow(p.distanceToSquared(c),d);f<1e-4&&(f=1),v<1e-4&&(v=f),b<1e-4&&(b=f),ph.initNonuniformCatmullRom(o.x,u.x,p.x,c.x,v,f,b),fh.initNonuniformCatmullRom(o.y,u.y,p.y,c.y,v,f,b),mh.initNonuniformCatmullRom(o.z,u.z,p.z,c.z,v,f,b)}else this.curveType==="catmullrom"&&(ph.initCatmullRom(o.x,u.x,p.x,c.x,this.tension),fh.initCatmullRom(o.y,u.y,p.y,c.y,this.tension),mh.initCatmullRom(o.z,u.z,p.z,c.z,this.tension));return i.set(ph.calc(h),fh.calc(h),mh.calc(h)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new F().fromArray(r))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Lp(n,e,t,i,r){let a=.5*(i-e),s=.5*(r-t),o=n*n;return(2*t-2*i+a+s)*(n*o)+(-3*t+3*i-2*a-s)*o+a*n+t}function ws(n,e,t,i){return(function(r,a){let s=1-r;return s*s*a})(n,e)+(function(r,a){return 2*(1-r)*r*a})(n,t)+(function(r,a){return r*r*a})(n,i)}function Es(n,e,t,i,r){return(function(a,s){let o=1-a;return o*o*o*s})(n,e)+(function(a,s){let o=1-a;return 3*o*o*a*s})(n,t)+(function(a,s){return 3*(1-a)*a*a*s})(n,i)+(function(a,s){return a*a*a*s})(n,r)}var Bs=class extends In{constructor(e=new de,t=new de,i=new de,r=new de){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=i,this.v3=r}getPoint(e,t=new de){let i=t,r=this.v0,a=this.v1,s=this.v2,o=this.v3;return i.set(Es(e,r.x,a.x,s.x,o.x),Es(e,r.y,a.y,s.y,o.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},dl=class extends In{constructor(e=new F,t=new F,i=new F,r=new F){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=i,this.v3=r}getPoint(e,t=new F){let i=t,r=this.v0,a=this.v1,s=this.v2,o=this.v3;return i.set(Es(e,r.x,a.x,s.x,o.x),Es(e,r.y,a.y,s.y,o.y),Es(e,r.z,a.z,s.z,o.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},ks=class extends In{constructor(e=new de,t=new de){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new de){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new de){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},pl=class extends In{constructor(e=new F,t=new F){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new F){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new F){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},zs=class extends In{constructor(e=new de,t=new de,i=new de){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new de){let i=t,r=this.v0,a=this.v1,s=this.v2;return i.set(ws(e,r.x,a.x,s.x),ws(e,r.y,a.y,s.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Gs=class extends In{constructor(e=new F,t=new F,i=new F){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new F){let i=t,r=this.v0,a=this.v1,s=this.v2;return i.set(ws(e,r.x,a.x,s.x),ws(e,r.y,a.y,s.y),ws(e,r.z,a.z,s.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Hs=class extends In{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new de){let i=t,r=this.points,a=(r.length-1)*e,s=Math.floor(a),o=a-s,c=r[s===0?s:s-1],l=r[s],h=r[s>r.length-2?r.length-1:s+1],u=r[s>r.length-3?r.length-1:s+2];return i.set(Lp(o,c.x,l.x,h.x,u.x),Lp(o,c.y,l.y,h.y,u.y)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new de().fromArray(r))}return this}},fl=Object.freeze({__proto__:null,ArcCurve:ul,CatmullRomCurve3:Hr,CubicBezierCurve:Bs,CubicBezierCurve3:dl,EllipseCurve:Ba,LineCurve:ks,LineCurve3:pl,QuadraticBezierCurve:zs,QuadraticBezierCurve3:Gs,SplineCurve:Hs}),ml=class extends In{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let i=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new fl[i](t,e))}return this}getPoint(e,t){let i=e*this.getLength(),r=this.getCurveLengths(),a=0;for(;a<r.length;){if(r[a]>=i){let s=r[a]-i,o=this.curves[a],c=o.getLength(),l=c===0?0:1-s/c;return o.getPointAt(l,t)}a++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let i=0,r=this.curves.length;i<r;i++)t+=this.curves[i].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],i;for(let r=0,a=this.curves;r<a.length;r++){let s=a[r],o=s.isEllipseCurve?2*e:s.isLineCurve||s.isLineCurve3?1:s.isSplineCurve?e*s.points.length:e,c=s.getPoints(o);for(let l=0;l<c.length;l++){let h=c[l];i&&i.equals(h)||(t.push(h),i=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let r=e.curves[t];this.curves.push(r.clone())}return this.autoClose=e.autoClose,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,i=this.curves.length;t<i;t++){let r=this.curves[t];e.curves.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let r=e.curves[t];this.curves.push(new fl[r.type]().fromJSON(r))}return this}},Vs=class extends ml{constructor(e){super(),this.type="Path",this.currentPoint=new de,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,i=e.length;t<i;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let i=new ks(this.currentPoint.clone(),new de(e,t));return this.curves.push(i),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,i,r){let a=new zs(this.currentPoint.clone(),new de(e,t),new de(i,r));return this.curves.push(a),this.currentPoint.set(i,r),this}bezierCurveTo(e,t,i,r,a,s){let o=new Bs(this.currentPoint.clone(),new de(e,t),new de(i,r),new de(a,s));return this.curves.push(o),this.currentPoint.set(a,s),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),i=new Hs(t);return this.curves.push(i),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,i,r,a,s){let o=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(e+o,t+c,i,r,a,s),this}absarc(e,t,i,r,a,s){return this.absellipse(e,t,i,i,r,a,s),this}ellipse(e,t,i,r,a,s,o,c){let l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+l,t+h,i,r,a,s,o,c),this}absellipse(e,t,i,r,a,s,o,c){let l=new Ba(e,t,i,r,a,s,o,c);if(this.curves.length>0){let u=l.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(l);let h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Ws=class extends Vs{constructor(e){super(e),this.uuid=Kr(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let i=0,r=this.holes.length;i<r;i++)t[i]=this.holes[i].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,i=e.holes.length;t<i;t++){let r=e.holes[t];this.holes.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,i=this.holes.length;t<i;t++){let r=this.holes[t];e.holes.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,i=e.holes.length;t<i;t++){let r=e.holes[t];this.holes.push(new Vs().fromJSON(r))}return this}};function x0(n,e,t=2){let i=e&&e.length,r=i?e[0]*t:n.length,a=Dp(n,0,r,t,!0),s=[];if(!a||a.next===a.prev)return s;let o,c,l;if(i&&(a=(function(h,u,p,d){let v=[];for(let f=0,b=u.length;f<b;f++){let m=Dp(h,u[f]*d,f<b-1?u[f+1]*d:h.length,d,!1);m===m.next&&(m.steiner=!0),v.push(A0(m))}v.sort(w0);for(let f=0;f<v.length;f++)p=E0(v[f],p);return p})(n,e,a,t)),n.length>80*t){o=n[0],c=n[1];let h=o,u=c;for(let p=t;p<r;p+=t){let d=n[p],v=n[p+1];d<o&&(o=d),v<c&&(c=v),d>h&&(h=d),v>u&&(u=v)}l=Math.max(h-o,u-c),l=l!==0?32767/l:0}return Xs(a,s,t,o,c,l,0),s}function Dp(n,e,t,i,r){let a;if(r===(function(s,o,c,l){let h=0;for(let u=o,p=c-l;u<c;u+=l)h+=(s[p]-s[u])*(s[u+1]+s[p+1]),p=u;return h})(n,e,t,i)>0)for(let s=e;s<t;s+=i)a=Np(s/i|0,n[s],n[s+1],a);else for(let s=t-i;s>=e;s-=i)a=Np(s/i|0,n[s],n[s+1],a);return a&&ka(a,a.next)&&(js(a),a=a.next),a}function Vr(n,e){if(!n)return n;e||(e=n);let t,i=n;do if(t=!1,i.steiner||!ka(i,i.next)&&At(i.prev,i,i.next)!==0)i=i.next;else{if(js(i),i=e=i.prev,i===i.next)break;t=!0}while(t||i!==e);return e}function Xs(n,e,t,i,r,a,s){if(!n)return;!s&&a&&(function(c,l,h,u){let p=c;do p.z===0&&(p.z=Th(p.x,p.y,l,h,u)),p.prevZ=p.prev,p.nextZ=p.next,p=p.next;while(p!==c);p.prevZ.nextZ=null,p.prevZ=null,(function(d){let v,f=1;do{let b,m=d;d=null;let g=null;for(v=0;m;){v++;let _=m,M=0;for(let y=0;y<f&&(M++,_=_.nextZ,_);y++);let S=f;for(;M>0||S>0&&_;)M!==0&&(S===0||!_||m.z<=_.z)?(b=m,m=m.nextZ,M--):(b=_,_=_.nextZ,S--),g?g.nextZ=b:d=b,b.prevZ=g,g=b;m=_}g.nextZ=null,f*=2}while(v>1)})(p)})(n,i,r,a);let o=n;for(;n.prev!==n.next;){let c=n.prev,l=n.next;if(a?M0(n,i,r,a):_0(n))e.push(c.i,n.i,l.i),js(n),n=l.next,o=l.next;else if((n=l)===o){s?s===1?Xs(n=b0(Vr(n),e),e,t,i,r,a,2):s===2&&S0(n,e,t,i,r,a):Xs(Vr(n),e,t,i,r,a,1);break}}}function _0(n){let e=n.prev,t=n,i=n.next;if(At(e,t,i)>=0)return!1;let r=e.x,a=t.x,s=i.x,o=e.y,c=t.y,l=i.y,h=Math.min(r,a,s),u=Math.min(o,c,l),p=Math.max(r,a,s),d=Math.max(o,c,l),v=i.next;for(;v!==e;){if(v.x>=h&&v.x<=p&&v.y>=u&&v.y<=d&&bs(r,o,a,c,s,l,v.x,v.y)&&At(v.prev,v,v.next)>=0)return!1;v=v.next}return!0}function M0(n,e,t,i){let r=n.prev,a=n,s=n.next;if(At(r,a,s)>=0)return!1;let o=r.x,c=a.x,l=s.x,h=r.y,u=a.y,p=s.y,d=Math.min(o,c,l),v=Math.min(h,u,p),f=Math.max(o,c,l),b=Math.max(h,u,p),m=Th(d,v,e,t,i),g=Th(f,b,e,t,i),_=n.prevZ,M=n.nextZ;for(;_&&_.z>=m&&M&&M.z<=g;){if(_.x>=d&&_.x<=f&&_.y>=v&&_.y<=b&&_!==r&&_!==s&&bs(o,h,c,u,l,p,_.x,_.y)&&At(_.prev,_,_.next)>=0||(_=_.prevZ,M.x>=d&&M.x<=f&&M.y>=v&&M.y<=b&&M!==r&&M!==s&&bs(o,h,c,u,l,p,M.x,M.y)&&At(M.prev,M,M.next)>=0))return!1;M=M.nextZ}for(;_&&_.z>=m;){if(_.x>=d&&_.x<=f&&_.y>=v&&_.y<=b&&_!==r&&_!==s&&bs(o,h,c,u,l,p,_.x,_.y)&&At(_.prev,_,_.next)>=0)return!1;_=_.prevZ}for(;M&&M.z<=g;){if(M.x>=d&&M.x<=f&&M.y>=v&&M.y<=b&&M!==r&&M!==s&&bs(o,h,c,u,l,p,M.x,M.y)&&At(M.prev,M,M.next)>=0)return!1;M=M.nextZ}return!0}function b0(n,e){let t=n;do{let i=t.prev,r=t.next.next;!ka(i,r)&&Nf(i,t,t.next,r)&&qs(i,r)&&qs(r,i)&&(e.push(i.i,t.i,r.i),js(t),js(t.next),t=n=r),t=t.next}while(t!==n);return Vr(t)}function S0(n,e,t,i,r,a){let s=n;do{let o=s.next.next;for(;o!==s.prev;){if(s.i!==o.i&&C0(s,o)){let c=Uf(s,o);return s=Vr(s,s.next),c=Vr(c,c.next),Xs(s,e,t,i,r,a,0),void Xs(c,e,t,i,r,a,0)}o=o.next}s=s.next}while(s!==n)}function w0(n,e){let t=n.x-e.x;return t===0&&(t=n.y-e.y,t===0)&&(t=(n.next.y-n.y)/(n.next.x-n.x)-(e.next.y-e.y)/(e.next.x-e.x)),t}function E0(n,e){let t=(function(r,a){let s=a,o=r.x,c=r.y,l,h=-1/0;if(ka(r,s))return s;do{if(ka(r,s.next))return s.next;if(c<=s.y&&c>=s.next.y&&s.next.y!==s.y){let f=s.x+(c-s.y)*(s.next.x-s.x)/(s.next.y-s.y);if(f<=o&&f>h&&(h=f,l=s.x<s.next.x?s:s.next,f===o))return l}s=s.next}while(s!==a);if(!l)return null;let u=l,p=l.x,d=l.y,v=1/0;s=l;do{if(o>=s.x&&s.x>=p&&o!==s.x&&Df(c<d?o:h,c,p,d,c<d?h:o,c,s.x,s.y)){let f=Math.abs(c-s.y)/(o-s.x);qs(s,r)&&(f<v||f===v&&(s.x>l.x||s.x===l.x&&T0(l,s)))&&(l=s,v=f)}s=s.next}while(s!==u);return l})(n,e);if(!t)return e;let i=Uf(t,n);return Vr(i,i.next),Vr(t,t.next)}function T0(n,e){return At(n.prev,n,e.prev)<0&&At(e.next,n,n.next)<0}function Th(n,e,t,i,r){return(n=1431655765&((n=858993459&((n=252645135&((n=16711935&((n=(n-t)*r|0)|n<<8))|n<<4))|n<<2))|n<<1))|(e=1431655765&((e=858993459&((e=252645135&((e=16711935&((e=(e-i)*r|0)|e<<8))|e<<4))|e<<2))|e<<1))<<1}function A0(n){let e=n,t=n;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==n);return t}function Df(n,e,t,i,r,a,s,o){return(r-s)*(e-o)>=(n-s)*(a-o)&&(n-s)*(i-o)>=(t-s)*(e-o)&&(t-s)*(a-o)>=(r-s)*(i-o)}function bs(n,e,t,i,r,a,s,o){return!(n===s&&e===o)&&Df(n,e,t,i,r,a,s,o)}function C0(n,e){return n.next.i!==e.i&&n.prev.i!==e.i&&!(function(t,i){let r=t;do{if(r.i!==t.i&&r.next.i!==t.i&&r.i!==i.i&&r.next.i!==i.i&&Nf(r,r.next,t,i))return!0;r=r.next}while(r!==t);return!1})(n,e)&&(qs(n,e)&&qs(e,n)&&(function(t,i){let r=t,a=!1,s=(t.x+i.x)/2,o=(t.y+i.y)/2;do r.y>o!=r.next.y>o&&r.next.y!==r.y&&s<(r.next.x-r.x)*(o-r.y)/(r.next.y-r.y)+r.x&&(a=!a),r=r.next;while(r!==t);return a})(n,e)&&(At(n.prev,n,e.prev)||At(n,e.prev,e))||ka(n,e)&&At(n.prev,n,n.next)>0&&At(e.prev,e,e.next)>0)}function At(n,e,t){return(e.y-n.y)*(t.x-e.x)-(e.x-n.x)*(t.y-e.y)}function ka(n,e){return n.x===e.x&&n.y===e.y}function Nf(n,e,t,i){let r=Ko(At(n,e,t)),a=Ko(At(n,e,i)),s=Ko(At(t,i,n)),o=Ko(At(t,i,e));return r!==a&&s!==o||!(r!==0||!Jo(n,t,e))||!(a!==0||!Jo(n,i,e))||!(s!==0||!Jo(t,n,i))||!(o!==0||!Jo(t,e,i))}function Jo(n,e,t){return e.x<=Math.max(n.x,t.x)&&e.x>=Math.min(n.x,t.x)&&e.y<=Math.max(n.y,t.y)&&e.y>=Math.min(n.y,t.y)}function Ko(n){return n>0?1:n<0?-1:0}function qs(n,e){return At(n.prev,n,n.next)<0?At(n,e,n.next)>=0&&At(n,n.prev,e)>=0:At(n,e,n.prev)<0||At(n,n.next,e)<0}function Uf(n,e){let t=Ah(n.i,n.x,n.y),i=Ah(e.i,e.x,e.y),r=n.next,a=e.prev;return n.next=e,e.prev=n,t.next=r,r.prev=t,i.next=t,t.prev=i,a.next=i,i.prev=a,i}function Np(n,e,t,i){let r=Ah(n,e,t);return i?(r.next=i.next,r.prev=i,i.next.prev=r,i.next=r):(r.prev=r,r.next=r),r}function js(n){n.next.prev=n.prev,n.prev.next=n.next,n.prevZ&&(n.prevZ.nextZ=n.nextZ),n.nextZ&&(n.nextZ.prevZ=n.prevZ)}function Ah(n,e,t){return{i:n,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}var Ch=class{static triangulate(e,t,i=2){return x0(e,t,i)}},xi=class n{static area(e){let t=e.length,i=0;for(let r=t-1,a=0;a<t;r=a++)i+=e[r].x*e[a].y-e[a].x*e[r].y;return .5*i}static isClockWise(e){return n.area(e)<0}static triangulateShape(e,t){let i=[],r=[],a=[];Up(e),Op(i,e);let s=e.length;t.forEach(Up);for(let c=0;c<t.length;c++)r.push(s),s+=t[c].length,Op(i,t[c]);let o=Ch.triangulate(i,r);for(let c=0;c<o.length;c+=3)a.push(o.slice(c,c+3));return a}};function Up(n){let e=n.length;e>2&&n[e-1].equals(n[0])&&n.pop()}function Op(n,e){for(let t=0;t<e.length;t++)n.push(e[t].x),n.push(e[t].y)}var gl=class n extends ct{constructor(e=new Ws([new de(.5,.5),new de(-.5,.5),new de(-.5,-.5),new de(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let i=this,r=[],a=[];for(let o=0,c=e.length;o<c;o++)s(e[o]);function s(o){let c=[],l=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,u=t.depth!==void 0?t.depth:1,p=t.bevelEnabled===void 0||t.bevelEnabled,d=t.bevelThickness!==void 0?t.bevelThickness:.2,v=t.bevelSize!==void 0?t.bevelSize:d-.1,f=t.bevelOffset!==void 0?t.bevelOffset:0,b=t.bevelSegments!==void 0?t.bevelSegments:3,m=t.extrudePath,g=t.UVGenerator!==void 0?t.UVGenerator:R0,_,M,S,y,w,P=!1;if(m){_=m.getSpacedPoints(h),P=!0,p=!1;let z=!!m.isCatmullRomCurve3&&m.closed;M=m.computeFrenetFrames(h,z),S=new F,y=new F,w=new F}p||(b=0,d=0,v=0,f=0);let R=o.extractPoints(l),T=R.shape,O=R.holes;if(!xi.isClockWise(T)){T=T.reverse();for(let z=0,Y=O.length;z<Y;z++){let A=O[z];xi.isClockWise(A)&&(O[z]=A.reverse())}}function x(z){let Y=10000000000000001e-36,A=z[0];for(let j=1;j<=z.length;j++){let q=j%z.length,B=z[q],te=B.x-A.x,ae=B.y-A.y,se=te*te+ae*ae,pe=Math.max(Math.abs(B.x),Math.abs(B.y),Math.abs(A.x),Math.abs(A.y));se<=Y*pe*pe?(z.splice(q,1),j--):A=B}}x(T),O.forEach(x);let D=O.length,N=T;for(let z=0;z<D;z++){let Y=O[z];T=T.concat(Y)}function C(z,Y,A){return Y||Oe("ExtrudeGeometry: vec does not exist"),z.clone().addScaledVector(Y,A)}let L=T.length;function U(z,Y,A){let j,q,B,te=z.x-Y.x,ae=z.y-Y.y,se=A.x-z.x,pe=A.y-z.y,Ee=te*te+ae*ae,Te=te*pe-ae*se;if(Math.abs(Te)>Number.EPSILON){let xe=Math.sqrt(Ee),Ue=Math.sqrt(se*se+pe*pe),ue=Y.x-ae/xe,ge=Y.y+te/xe,me=((A.x-pe/Ue-ue)*pe-(A.y+se/Ue-ge)*se)/(te*pe-ae*se);j=ue+te*me-z.x,q=ge+ae*me-z.y;let Se=j*j+q*q;if(Se<=2)return new de(j,q);B=Math.sqrt(Se/2)}else{let xe=!1;te>Number.EPSILON?se>Number.EPSILON&&(xe=!0):te<-Number.EPSILON?se<-Number.EPSILON&&(xe=!0):Math.sign(ae)===Math.sign(pe)&&(xe=!0),xe?(j=-ae,q=te,B=Math.sqrt(Ee)):(j=te,q=ae,B=Math.sqrt(Ee/2))}return new de(j/B,q/B)}let X=[];for(let z=0,Y=N.length,A=Y-1,j=z+1;z<Y;z++,A++,j++)A===Y&&(A=0),j===Y&&(j=0),X[z]=U(N[z],N[A],N[j]);let Z=[],V,$,H=X.concat();for(let z=0,Y=D;z<Y;z++){let A=O[z];V=[];for(let j=0,q=A.length,B=q-1,te=j+1;j<q;j++,B++,te++)B===q&&(B=0),te===q&&(te=0),V[j]=U(A[j],A[B],A[te]);Z.push(V),H=H.concat(V)}if(b===0)$=xi.triangulateShape(N,O);else{let z=[],Y=[];for(let A=0;A<b;A++){let j=A/b,q=d*Math.cos(j*Math.PI/2),B=v*Math.sin(j*Math.PI/2)+f;for(let te=0,ae=N.length;te<ae;te++){let se=C(N[te],X[te],B);oe(se.x,se.y,-q),j===0&&z.push(se)}for(let te=0,ae=D;te<ae;te++){let se=O[te];V=Z[te];let pe=[];for(let Ee=0,Te=se.length;Ee<Te;Ee++){let xe=C(se[Ee],V[Ee],B);oe(xe.x,xe.y,-q),j===0&&pe.push(xe)}j===0&&Y.push(pe)}}$=xi.triangulateShape(z,Y)}let W=$.length,J=v+f;for(let z=0;z<L;z++){let Y=p?C(T[z],H[z],J):T[z];P?(y.copy(M.normals[0]).multiplyScalar(Y.x),S.copy(M.binormals[0]).multiplyScalar(Y.y),w.copy(_[0]).add(y).add(S),oe(w.x,w.y,w.z)):oe(Y.x,Y.y,0)}for(let z=1;z<=h;z++)for(let Y=0;Y<L;Y++){let A=p?C(T[Y],H[Y],J):T[Y];P?(y.copy(M.normals[z]).multiplyScalar(A.x),S.copy(M.binormals[z]).multiplyScalar(A.y),w.copy(_[z]).add(y).add(S),oe(w.x,w.y,w.z)):oe(A.x,A.y,u/h*z)}for(let z=b-1;z>=0;z--){let Y=z/b,A=d*Math.cos(Y*Math.PI/2),j=v*Math.sin(Y*Math.PI/2)+f;for(let q=0,B=N.length;q<B;q++){let te=C(N[q],X[q],j);oe(te.x,te.y,u+A)}for(let q=0,B=O.length;q<B;q++){let te=O[q];V=Z[q];for(let ae=0,se=te.length;ae<se;ae++){let pe=C(te[ae],V[ae],j);P?oe(pe.x,pe.y+_[h-1].y,_[h-1].x+A):oe(pe.x,pe.y,u+A)}}}function ee(z,Y){let A=z.length;for(;--A>=0;){let j=A,q=A-1;q<0&&(q=z.length-1);for(let B=0,te=h+2*b;B<te;B++){let ae=L*B,se=L*(B+1);re(Y+j+ae,Y+q+ae,Y+q+se,Y+j+se)}}}function oe(z,Y,A){c.push(z),c.push(Y),c.push(A)}function fe(z,Y,A){G(z),G(Y),G(A);let j=r.length/3,q=g.generateTopUV(i,r,j-3,j-2,j-1);I(q[0]),I(q[1]),I(q[2])}function re(z,Y,A,j){G(z),G(Y),G(j),G(Y),G(A),G(j);let q=r.length/3,B=g.generateSideWallUV(i,r,q-6,q-3,q-2,q-1);I(B[0]),I(B[1]),I(B[3]),I(B[1]),I(B[2]),I(B[3])}function G(z){r.push(c[3*z+0]),r.push(c[3*z+1]),r.push(c[3*z+2])}function I(z){a.push(z.x),a.push(z.y)}(function(){let z=r.length/3;if(p){let Y=0,A=L*Y;for(let j=0;j<W;j++){let q=$[j];fe(q[2]+A,q[1]+A,q[0]+A)}Y=h+2*b,A=L*Y;for(let j=0;j<W;j++){let q=$[j];fe(q[0]+A,q[1]+A,q[2]+A)}}else{for(let Y=0;Y<W;Y++){let A=$[Y];fe(A[2],A[1],A[0])}for(let Y=0;Y<W;Y++){let A=$[Y];fe(A[0]+L*h,A[1]+L*h,A[2]+L*h)}}i.addGroup(z,r.length/3-z,0)})(),(function(){let z=r.length/3,Y=0;ee(N,Y),Y+=N.length;for(let A=0,j=O.length;A<j;A++){let q=O[A];ee(q,Y),Y+=q.length}i.addGroup(z,r.length/3-z,1)})()}this.setAttribute("position",new Re(r,3)),this.setAttribute("uv",new Re(a,2)),this.computeVertexNormals()}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return(function(t,i,r){if(r.shapes=[],Array.isArray(t))for(let a=0,s=t.length;a<s;a++){let o=t[a];r.shapes.push(o.uuid)}else r.shapes.push(t.uuid);return r.options=Object.assign({},i),i.extrudePath!==void 0&&(r.options.extrudePath=i.extrudePath.toJSON()),r})(this.parameters.shapes,this.parameters.options,e)}static fromJSON(e,t){let i=[];for(let a=0,s=e.shapes.length;a<s;a++){let o=t[e.shapes[a]];i.push(o)}let r=e.options.extrudePath;return r!==void 0&&(e.options.extrudePath=new fl[r.type]().fromJSON(r)),new n(i,e.options)}},R0={generateTopUV:function(n,e,t,i,r){let a=e[3*t],s=e[3*t+1],o=e[3*i],c=e[3*i+1],l=e[3*r],h=e[3*r+1];return[new de(a,s),new de(o,c),new de(l,h)]},generateSideWallUV:function(n,e,t,i,r,a){let s=e[3*t],o=e[3*t+1],c=e[3*t+2],l=e[3*i],h=e[3*i+1],u=e[3*i+2],p=e[3*r],d=e[3*r+1],v=e[3*r+2],f=e[3*a],b=e[3*a+1],m=e[3*a+2];return Math.abs(o-h)<Math.abs(s-l)?[new de(s,1-c),new de(l,1-u),new de(p,1-v),new de(f,1-m)]:[new de(o,1-c),new de(h,1-u),new de(d,1-v),new de(b,1-m)]}},Ln=class n extends mr{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2;super([-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},vl=class n extends ct{constructor(e=[new de(0,-.5),new de(.5,0),new de(0,.5)],t=12,i=0,r=2*Math.PI){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:i,phiLength:r},t=Math.floor(t),r=Qe(r,0,2*Math.PI);let a=[],s=[],o=[],c=[],l=[],h=1/t,u=new F,p=new de,d=new F,v=new F,f=new F,b=0,m=0;for(let g=0;g<=e.length-1;g++)switch(g){case 0:b=e[g+1].x-e[g].x,m=e[g+1].y-e[g].y,d.x=1*m,d.y=-b,d.z=0*m,f.copy(d),d.normalize(),c.push(d.x,d.y,d.z);break;case e.length-1:c.push(f.x,f.y,f.z);break;default:b=e[g+1].x-e[g].x,m=e[g+1].y-e[g].y,d.x=1*m,d.y=-b,d.z=0*m,v.copy(d),d.x+=f.x,d.y+=f.y,d.z+=f.z,d.normalize(),c.push(d.x,d.y,d.z),f.copy(v)}for(let g=0;g<=t;g++){let _=i+g*h*r,M=Math.sin(_),S=Math.cos(_);for(let y=0;y<=e.length-1;y++){u.x=e[y].x*M,u.y=e[y].y,u.z=e[y].x*S,s.push(u.x,u.y,u.z),p.x=g/t,p.y=y/(e.length-1),o.push(p.x,p.y);let w=c[3*y+0]*M,P=c[3*y+1],R=c[3*y+0]*S;l.push(w,P,R)}}for(let g=0;g<t;g++)for(let _=0;_<e.length-1;_++){let M=_+g*e.length,S=M,y=M+e.length,w=M+e.length+1,P=M+1;a.push(S,y,P),a.push(w,P,y)}this.setIndex(a),this.setAttribute("position",new Re(s,3)),this.setAttribute("uv",new Re(o,2)),this.setAttribute("normal",new Re(l,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.points,e.segments,e.phiStart,e.phiLength)}},Dn=class n extends mr{constructor(e=1,t=0){super([1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2],e,t),this.type="OctahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},ri=class n extends ct{constructor(e=1,t=1,i=1,r=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:r};let a=e/2,s=t/2,o=Math.floor(i),c=Math.floor(r),l=o+1,h=c+1,u=e/o,p=t/c,d=[],v=[],f=[],b=[];for(let m=0;m<h;m++){let g=m*p-s;for(let _=0;_<l;_++){let M=_*u-a;v.push(M,-g,0),f.push(0,0,1),b.push(_/o),b.push(1-m/c)}}for(let m=0;m<c;m++)for(let g=0;g<o;g++){let _=g+l*m,M=g+l*(m+1),S=g+1+l*(m+1),y=g+1+l*m;d.push(_,M,y),d.push(M,S,y)}this.setIndex(d),this.setAttribute("position",new Re(v,3)),this.setAttribute("normal",new Re(f,3)),this.setAttribute("uv",new Re(b,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.widthSegments,e.heightSegments)}},Wr=class n extends ct{constructor(e=.5,t=1,i=32,r=1,a=0,s=2*Math.PI){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:i,phiSegments:r,thetaStart:a,thetaLength:s},i=Math.max(3,i);let o=[],c=[],l=[],h=[],u=e,p=(t-e)/(r=Math.max(1,r)),d=new F,v=new de;for(let f=0;f<=r;f++){for(let b=0;b<=i;b++){let m=a+b/i*s;d.x=u*Math.cos(m),d.y=u*Math.sin(m),c.push(d.x,d.y,d.z),l.push(0,0,1),v.x=(d.x/t+1)/2,v.y=(d.y/t+1)/2,h.push(v.x,v.y)}u+=p}for(let f=0;f<r;f++){let b=f*(i+1);for(let m=0;m<i;m++){let g=m+b,_=g,M=g+i+1,S=g+i+2,y=g+1;o.push(_,M,y),o.push(M,S,y)}}this.setIndex(o),this.setAttribute("position",new Re(c,3)),this.setAttribute("normal",new Re(l,3)),this.setAttribute("uv",new Re(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}},yl=class n extends ct{constructor(e=new Ws([new de(0,.5),new de(-.5,-.5),new de(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};let i=[],r=[],a=[],s=[],o=0,c=0;if(Array.isArray(e)===!1)l(e);else for(let h=0;h<e.length;h++)l(e[h]),this.addGroup(o,c,h),o+=c,c=0;function l(h){let u=r.length/3,p=h.extractPoints(t),d=p.shape,v=p.holes;xi.isClockWise(d)===!1&&(d=d.reverse());for(let b=0,m=v.length;b<m;b++){let g=v[b];xi.isClockWise(g)===!0&&(v[b]=g.reverse())}let f=xi.triangulateShape(d,v);for(let b=0,m=v.length;b<m;b++){let g=v[b];d=d.concat(g)}for(let b=0,m=d.length;b<m;b++){let g=d[b];r.push(g.x,g.y,0),a.push(0,0,1),s.push(g.x,g.y)}for(let b=0,m=f.length;b<m;b++){let g=f[b],_=g[0]+u,M=g[1]+u,S=g[2]+u;i.push(_,M,S),c+=3}}this.setIndex(i),this.setAttribute("position",new Re(r,3)),this.setAttribute("normal",new Re(a,3)),this.setAttribute("uv",new Re(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return(function(t,i){if(i.shapes=[],Array.isArray(t))for(let r=0,a=t.length;r<a;r++){let s=t[r];i.shapes.push(s.uuid)}else i.shapes.push(t.uuid);return i})(this.parameters.shapes,e)}static fromJSON(e,t){let i=[];for(let r=0,a=e.shapes.length;r<a;r++){let s=t[e.shapes[r]];i.push(s)}return new n(i,e.curveSegments)}},Mt=class n extends ct{constructor(e=1,t=32,i=16,r=0,a=2*Math.PI,s=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:r,phiLength:a,thetaStart:s,thetaLength:o},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));let c=Math.min(s+o,Math.PI),l=0,h=[],u=new F,p=new F,d=[],v=[],f=[],b=[];for(let m=0;m<=i;m++){let g=[],_=m/i,M=s+_*o,S=e*Math.cos(M),y=Math.sqrt(e*e-S*S),w=0;m===0&&s===0?w=.5/t:m===i&&c===Math.PI&&(w=-.5/t);for(let P=0;P<=t;P++){let R=P/t,T=r+R*a;u.x=-y*Math.cos(T),u.y=S,u.z=y*Math.sin(T),v.push(u.x,u.y,u.z),p.copy(u).normalize(),f.push(p.x,p.y,p.z),b.push(R+w,1-_),g.push(l++)}h.push(g)}for(let m=0;m<i;m++)for(let g=0;g<t;g++){let _=h[m][g+1],M=h[m][g],S=h[m+1][g],y=h[m+1][g+1];(m!==0||s>0)&&d.push(_,M,y),(m!==i-1||c<Math.PI)&&d.push(M,S,y)}this.setIndex(d),this.setAttribute("position",new Re(v,3)),this.setAttribute("normal",new Re(f,3)),this.setAttribute("uv",new Re(b,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}},xl=class n extends mr{constructor(e=1,t=0){super([1,1,1,-1,-1,1,-1,1,-1,1,-1,-1],[2,1,0,0,3,2,1,3,0,2,3,1],e,t),this.type="TetrahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},ji=class n extends ct{constructor(e=1,t=.4,i=12,r=48,a=2*Math.PI,s=0,o=2*Math.PI){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:i,tubularSegments:r,arc:a,thetaStart:s,thetaLength:o},i=Math.floor(i),r=Math.floor(r);let c=[],l=[],h=[],u=[],p=new F,d=new F,v=new F;for(let f=0;f<=i;f++){let b=s+f/i*o;for(let m=0;m<=r;m++){let g=m/r*a;d.x=(e+t*Math.cos(b))*Math.cos(g),d.y=(e+t*Math.cos(b))*Math.sin(g),d.z=t*Math.sin(b),l.push(d.x,d.y,d.z),p.x=e*Math.cos(g),p.y=e*Math.sin(g),v.subVectors(d,p).normalize(),h.push(v.x,v.y,v.z),u.push(m/r),u.push(f/i)}}for(let f=1;f<=i;f++)for(let b=1;b<=r;b++){let m=(r+1)*f+b-1,g=(r+1)*(f-1)+b-1,_=(r+1)*(f-1)+b,M=(r+1)*f+b;c.push(m,g,M),c.push(g,_,M)}this.setIndex(c),this.setAttribute("position",new Re(l,3)),this.setAttribute("normal",new Re(h,3)),this.setAttribute("uv",new Re(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc)}},_l=class n extends ct{constructor(e=1,t=.4,i=64,r=8,a=2,s=3){super(),this.type="TorusKnotGeometry",this.parameters={radius:e,tube:t,tubularSegments:i,radialSegments:r,p:a,q:s},i=Math.floor(i),r=Math.floor(r);let o=[],c=[],l=[],h=[],u=new F,p=new F,d=new F,v=new F,f=new F,b=new F,m=new F;for(let _=0;_<=i;++_){let M=_/i*a*Math.PI*2;g(M,a,s,e,d),g(M+.01,a,s,e,v),b.subVectors(v,d),m.addVectors(v,d),f.crossVectors(b,m),m.crossVectors(f,b),f.normalize(),m.normalize();for(let S=0;S<=r;++S){let y=S/r*Math.PI*2,w=-t*Math.cos(y),P=t*Math.sin(y);u.x=d.x+(w*m.x+P*f.x),u.y=d.y+(w*m.y+P*f.y),u.z=d.z+(w*m.z+P*f.z),c.push(u.x,u.y,u.z),p.subVectors(u,d).normalize(),l.push(p.x,p.y,p.z),h.push(_/i),h.push(S/r)}}for(let _=1;_<=i;_++)for(let M=1;M<=r;M++){let S=(r+1)*(_-1)+(M-1),y=(r+1)*_+(M-1),w=(r+1)*_+M,P=(r+1)*(_-1)+M;o.push(S,y,P),o.push(y,w,P)}function g(_,M,S,y,w){let P=Math.cos(_),R=Math.sin(_),T=S/M*_,O=Math.cos(T);w.x=y*(2+O)*.5*P,w.y=y*(2+O)*R*.5,w.z=y*Math.sin(T)*.5}this.setIndex(o),this.setAttribute("position",new Re(c,3)),this.setAttribute("normal",new Re(l,3)),this.setAttribute("uv",new Re(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.tubularSegments,e.radialSegments,e.p,e.q)}},Xr=class n extends ct{constructor(e=new Gs(new F(-1,-1,0),new F(-1,1,0),new F(1,1,0)),t=64,i=1,r=8,a=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:i,radialSegments:r,closed:a};let s=e.computeFrenetFrames(t,a);this.tangents=s.tangents,this.normals=s.normals,this.binormals=s.binormals;let o=new F,c=new F,l=new de,h=new F,u=[],p=[],d=[],v=[];function f(b){h=e.getPointAt(b/t,h);let m=s.normals[b],g=s.binormals[b];for(let _=0;_<=r;_++){let M=_/r*Math.PI*2,S=Math.sin(M),y=-Math.cos(M);c.x=y*m.x+S*g.x,c.y=y*m.y+S*g.y,c.z=y*m.z+S*g.z,c.normalize(),p.push(c.x,c.y,c.z),o.x=h.x+i*c.x,o.y=h.y+i*c.y,o.z=h.z+i*c.z,u.push(o.x,o.y,o.z)}}(function(){for(let b=0;b<t;b++)f(b);f(a===!1?t:0),(function(){for(let b=0;b<=t;b++)for(let m=0;m<=r;m++)l.x=b/t,l.y=m/r,d.push(l.x,l.y)})(),(function(){for(let b=1;b<=t;b++)for(let m=1;m<=r;m++){let g=(r+1)*(b-1)+(m-1),_=(r+1)*b+(m-1),M=(r+1)*b+m,S=(r+1)*(b-1)+m;v.push(g,_,S),v.push(_,M,S)}})()})(),this.setIndex(v),this.setAttribute("position",new Re(u,3)),this.setAttribute("normal",new Re(p,3)),this.setAttribute("uv",new Re(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new n(new fl[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}},Ml=class extends ct{constructor(e=null){if(super(),this.type="WireframeGeometry",this.parameters={geometry:e},e!==null){let t=[],i=new Set,r=new F,a=new F;if(e.index!==null){let s=e.attributes.position,o=e.index,c=e.groups;c.length===0&&(c=[{start:0,count:o.count,materialIndex:0}]);for(let l=0,h=c.length;l<h;++l){let u=c[l],p=u.start;for(let d=p,v=p+u.count;d<v;d+=3)for(let f=0;f<3;f++){let b=o.getX(d+f),m=o.getX(d+(f+1)%3);r.fromBufferAttribute(s,b),a.fromBufferAttribute(s,m),Fp(r,a,i)===!0&&(t.push(r.x,r.y,r.z),t.push(a.x,a.y,a.z))}}}else{let s=e.attributes.position;for(let o=0,c=s.count/3;o<c;o++)for(let l=0;l<3;l++){let h=3*o+l,u=3*o+(l+1)%3;r.fromBufferAttribute(s,h),a.fromBufferAttribute(s,u),Fp(r,a,i)===!0&&(t.push(r.x,r.y,r.z),t.push(a.x,a.y,a.z))}}this.setAttribute("position",new Re(t,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}};function Fp(n,e,t){let i=`${n.x},${n.y},${n.z}-${e.x},${e.y},${e.z}`,r=`${e.x},${e.y},${e.z}-${n.x},${n.y},${n.z}`;return t.has(i)!==!0&&t.has(r)!==!0&&(t.add(i),t.add(r),!0)}var m_=Object.freeze({__proto__:null,BoxGeometry:Gr,CapsuleGeometry:qi,CircleGeometry:Fa,ConeGeometry:Pn,CylinderGeometry:Lt,DodecahedronGeometry:gr,EdgesGeometry:hl,ExtrudeGeometry:gl,IcosahedronGeometry:Ln,LatheGeometry:vl,OctahedronGeometry:Dn,PlaneGeometry:ri,PolyhedronGeometry:mr,RingGeometry:Wr,ShapeGeometry:yl,SphereGeometry:Mt,TetrahedronGeometry:xl,TorusGeometry:ji,TorusKnotGeometry:_l,TubeGeometry:Xr,WireframeGeometry:Ml});function ea(n){let e={};for(let t in n){e[t]={};for(let i in n[t]){let r=n[t][i];if(Bp(r))r.isRenderTargetTexture?(Ne("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=r.clone();else if(Array.isArray(r))if(Bp(r[0])){let a=[];for(let s=0,o=r.length;s<o;s++)a[s]=r[s].clone();e[t][i]=a}else e[t][i]=r.slice();else e[t][i]=r}}return e}function hn(n){let e={};for(let t=0;t<n.length;t++){let i=ea(n[t]);for(let r in i)e[r]=i[r]}return e}function Bp(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function Ou(n){let e=n.getRenderTarget();return e===null?n.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:nt.workingColorSpace}var Of={clone:ea,merge:hn},gn=class extends Vi{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,this.fragmentShader=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=ea(e.uniforms),this.uniformsGroups=(function(t){let i=[];for(let r=0;r<t.length;r++)i.push(t[r].clone());return i})(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let r in this.uniforms){let a=this.uniforms[r].value;a&&a.isTexture?t.uniforms[r]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[r]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[r]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[r]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[r]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[r]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[r]={type:"m4",value:a.toArray()}:t.uniforms[r]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let i={};for(let r in this.extensions)this.extensions[r]===!0&&(i[r]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let i in e.uniforms){let r=e.uniforms[i];switch(this.uniforms[i]={},r.type){case"t":this.uniforms[i].value=t[r.value]||null;break;case"c":this.uniforms[i].value=new be().setHex(r.value);break;case"v2":this.uniforms[i].value=new de().fromArray(r.value);break;case"v3":this.uniforms[i].value=new F().fromArray(r.value);break;case"v4":this.uniforms[i].value=new ft().fromArray(r.value);break;case"m3":this.uniforms[i].value=new Ve().fromArray(r.value);break;case"m4":this.uniforms[i].value=new Be().fromArray(r.value);break;default:this.uniforms[i].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let i in e.extensions)this.extensions[i]=e.extensions[i];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},bl=class extends gn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},vr=class extends Vi{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new be(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new be(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new de(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ni,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var Sl=class extends Vi{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=3200,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},wl=class extends Vi{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function Qo(n,e){return n&&n.constructor!==e?typeof e.BYTES_PER_ELEMENT=="number"?new e(n):Array.prototype.slice.call(n):n}var yr=class{constructor(e,t,i,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,r=t[i],a=t[i-1];n:{e:{let s;t:{i:if(!(e<r)){for(let o=i+2;;){if(r===void 0){if(e<a)break i;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===o)break;if(a=r,r=t[++i],e<r)break e}s=t.length;break t}if(!(e>=a)){let o=t[1];e<o&&(i=2,a=o);for(let c=i-2;;){if(a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===c)break;if(r=a,a=t[--i-1],e>=a)break e}s=i,i=0;break t}break n}for(;i<s;){let o=i+s>>>1;e<t[o]?s=o:i=o+1}if(r=t[i],a=t[i-1],a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,a,r)}return this.interpolate_(i,a,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,r=this.valueSize,a=e*r;for(let s=0;s!==r;++s)t[s]=i[a+s];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},El=class extends yr{constructor(e,t,i,r){super(e,t,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:xh,endingEnd:xh}}intervalChanged_(e,t,i){let r=this.parameterPositions,a=e-2,s=e+1,o=r[a],c=r[s];if(o===void 0)switch(this.getSettings_().endingStart){case _h:a=e,o=2*t-i;break;case Mh:a=r.length-2,o=t+r[a]-r[a+1];break;default:a=e,o=i}if(c===void 0)switch(this.getSettings_().endingEnd){case _h:s=e,c=2*i-t;break;case Mh:s=1,c=i+r[1]-r[0];break;default:s=e-1,c=t}let l=.5*(i-t),h=this.valueSize;this._weightPrev=l/(t-o),this._weightNext=l/(c-i),this._offsetPrev=a*h,this._offsetNext=s*h}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this._offsetPrev,u=this._offsetNext,p=this._weightPrev,d=this._weightNext,v=(i-t)/(r-t),f=v*v,b=f*v,m=-p*b+2*p*f-p*v,g=(1+p)*b+(-1.5-2*p)*f+(-.5+p)*v+1,_=(-1-d)*b+(1.5+d)*f+.5*v,M=d*b-d*f;for(let S=0;S!==o;++S)a[S]=m*s[h+S]+g*s[l+S]+_*s[c+S]+M*s[u+S];return a}},Tl=class extends yr{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=(i-t)/(r-t),u=1-h;for(let p=0;p!==o;++p)a[p]=s[l+p]*u+s[c+p]*h;return a}},Al=class extends yr{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e){return this.copySampleValue_(e-1)}},Cl=class extends yr{interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this.inTangents,u=this.outTangents;if(!h||!u){let v=(i-t)/(r-t),f=1-v;for(let b=0;b!==o;++b)a[b]=s[l+b]*f+s[c+b]*v;return a}let p=2*o,d=e-1;for(let v=0;v!==o;++v){let f=s[l+v],b=s[c+v],m=d*p+2*v,g=u[m],_=u[m+1],M=e*p+2*v,S=h[M],y=h[M+1],w,P,R,T,O,x=(i-t)/(r-t);for(let D=0;D<8;D++){w=x*x,P=w*x,R=1-x,T=R*R,O=T*R;let N=O*t+3*T*x*g+3*R*w*S+P*r-i;if(Math.abs(N)<1e-10)break;let C=3*T*(g-t)+6*R*x*(S-g)+3*w*(r-S);if(Math.abs(C)<1e-10)break;x-=N/C,x=Math.max(0,Math.min(1,x))}a[v]=O*f+3*T*x*_+3*R*w*y+P*b}return a}},Cn=class{constructor(e,t,i,r){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=Qo(t,this.TimeBufferType),this.values=Qo(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:Qo(e.times,Array),values:Qo(e.values,Array)};let r=e.getInterpolation();r!==e.DefaultInterpolation&&(i.interpolation=r)}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new Al(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Tl(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new El(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Cl(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Ts:t=this.InterpolantFactoryMethodDiscrete;break;case rl:t=this.InterpolantFactoryMethodLinear;break;case nl:t=this.InterpolantFactoryMethodSmooth;break;case yh:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0){if(e===this.DefaultInterpolation)throw new Error(i);this.setInterpolation(this.DefaultInterpolation)}return Ne("KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ts;case this.InterpolantFactoryMethodLinear:return rl;case this.InterpolantFactoryMethodSmooth:return nl;case this.InterpolantFactoryMethodBezier:return yh}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]*=e}return this}trim(e,t){let i=this.times,r=i.length,a=0,s=r-1;for(;a!==r&&i[a]<e;)++a;for(;s!==-1&&i[s]>t;)--s;if(++s,a!==0||s!==r){a>=s&&(s=Math.max(s,1),a=s-1);let o=this.getValueSize();this.times=i.slice(a,s),this.values=this.values.slice(a*o,s*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Oe("KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,r=this.values,a=i.length;a===0&&(Oe("KeyframeTrack: Track is empty.",this),e=!1);let s=null;for(let o=0;o!==a;o++){let c=i[o];if(typeof c=="number"&&isNaN(c)){Oe("KeyframeTrack: Time is not a valid number.",this,o,c),e=!1;break}if(s!==null&&s>c){Oe("KeyframeTrack: Out of order keys.",this,o,c,s),e=!1;break}s=c}if(r!==void 0&&Qg(r))for(let o=0,c=r.length;o!==c;++o){let l=r[o];if(isNaN(l)){Oe("KeyframeTrack: Value is not a valid number.",this,o,l),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===nl,a=e.length-1,s=1;for(let o=1;o<a;++o){let c=!1,l=e[o];if(l!==e[o+1]&&(o!==1||l!==e[0]))if(r)c=!0;else{let h=o*i,u=h-i,p=h+i;for(let d=0;d!==i;++d){let v=t[h+d];if(v!==t[u+d]||v!==t[p+d]){c=!0;break}}}if(c){if(o!==s){e[s]=e[o];let h=o*i,u=s*i;for(let p=0;p!==i;++p)t[u+p]=t[h+p]}++s}}if(a>0){e[s]=e[a];for(let o=a*i,c=s*i,l=0;l!==i;++l)t[c+l]=t[o+l];++s}return s!==e.length?(this.times=e.slice(0,s),this.values=t.slice(0,s*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=new this.constructor(this.name,e,t);return i.createInterpolant=this.createInterpolant,i}};Cn.prototype.ValueTypeName="",Cn.prototype.TimeBufferType=Float32Array,Cn.prototype.ValueBufferType=Float32Array,Cn.prototype.DefaultInterpolation=rl;var hr=class extends Cn{constructor(e,t,i){super(e,t,i)}};hr.prototype.ValueTypeName="bool",hr.prototype.ValueBufferType=Array,hr.prototype.DefaultInterpolation=Ts,hr.prototype.InterpolantFactoryMethodLinear=void 0,hr.prototype.InterpolantFactoryMethodSmooth=void 0;var Rl=class extends Cn{constructor(e,t,i,r){super(e,t,i,r)}};Rl.prototype.ValueTypeName="color";var Pl=class extends Cn{constructor(e,t,i,r){super(e,t,i,r)}};Pl.prototype.ValueTypeName="number";var Il=class extends yr{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=(i-t)/(r-t),l=e*o;for(let h=l+o;l!==h;l+=4)Yt.slerpFlat(a,0,s,l-o,s,l,c);return a}},Ys=class extends Cn{constructor(e,t,i,r){super(e,t,i,r)}InterpolantFactoryMethodLinear(e){return new Il(this.times,this.values,this.getValueSize(),e)}};Ys.prototype.ValueTypeName="quaternion",Ys.prototype.InterpolantFactoryMethodSmooth=void 0;var ur=class extends Cn{constructor(e,t,i){super(e,t,i)}};ur.prototype.ValueTypeName="string",ur.prototype.ValueBufferType=Array,ur.prototype.DefaultInterpolation=Ts,ur.prototype.InterpolantFactoryMethodLinear=void 0,ur.prototype.InterpolantFactoryMethodSmooth=void 0;var Ll=class extends Cn{constructor(e,t,i,r){super(e,t,i,r)}};Ll.prototype.ValueTypeName="vector";var Dl=class{constructor(e,t,i){let r=this,a,s=!1,o=0,c=0,l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this._abortController=null,this.itemStart=function(h){c++,s===!1&&r.onStart!==void 0&&r.onStart(h,o,c),s=!0},this.itemEnd=function(h){o++,r.onProgress!==void 0&&r.onProgress(h,o,c),o===c&&(s=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(h){r.onError!==void 0&&r.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),a?a(h):h},this.setURLModifier=function(h){return a=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,p=l.length;u<p;u+=2){let d=l[u],v=l[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return v}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Ff=new Dl,Nl=class{constructor(e){this.manager=e!==void 0?e:Ff,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let i=this;return new Promise(function(r,a){i.load(e,r,t,a)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}abort(){return this}};Nl.DEFAULT_MATERIAL_NAME="__DEFAULT";var $s=class extends en{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new be(e),this.intensity=t}dispose(){this.dispatchEvent({type:"dispose"})}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},xr=class extends $s{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(en.DEFAULT_UP),this.updateMatrix(),this.groundColor=new be(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},gh=new Be,kp=new F,zp=new F,Rh=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new de(512,512),this.mapType=Nn,this.map=null,this.mapPass=null,this.matrix=new Be,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Wi,this._frameExtents=new de(1,1),this._viewportCount=1,this._viewports=[new ft(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera,i=this.matrix;kp.setFromMatrixPosition(e.matrixWorld),t.position.copy(kp),zp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(zp),t.updateMatrixWorld(),gh.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(gh,t.coordinateSystem,t.reversedDepth),t.coordinateSystem===Pa||t.reversedDepth?i.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(gh)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),this.mapSize.x===512&&this.mapSize.y===512||(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},el=new F,tl=new Yt,vi=new F,za=class extends en{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Be,this.projectionMatrix=new Be,this.projectionMatrixInverse=new Be,this.coordinateSystem=Hi,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(el,tl,vi),vi.x===1&&vi.y===1&&vi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(el,tl,vi.set(1,1,1)).invert()}updateWorldMatrix(e,t,i=!1){super.updateWorldMatrix(e,t,i),this.matrixWorld.decompose(el,tl,vi),vi.x===1&&vi.y===1&&vi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(el,tl,vi.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},cr=new F,Gp=new de,Hp=new de,Qt=class extends za{constructor(e=50,t=1,i=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=2*La*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(.5*Ca*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return 2*La*Math.atan(Math.tan(.5*Ca*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){cr.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(cr.x,cr.y).multiplyScalar(-e/cr.z),cr.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(cr.x,cr.y).multiplyScalar(-e/cr.z)}getViewSize(e,t){return this.getViewBounds(e,Gp,Hp),t.subVectors(Hp,Gp)}setViewOffset(e,t,i,r,a,s){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=a,this.view.height=s,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(.5*Ca*this.fov)/this.zoom,i=2*t,r=this.aspect*i,a=-.5*r,s=this.view;if(this.view!==null&&this.view.enabled){let c=s.fullWidth,l=s.fullHeight;a+=s.offsetX*r/c,t-=s.offsetY*i/l,r*=s.width/c,i*=s.height/l}let o=this.filmOffset;o!==0&&(a+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(a,a+r,t,t-i,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var Yi=class extends za{constructor(e=-1,t=1,i=1,r=-1,a=.1,s=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=r,this.near=a,this.far=s,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,r,a,s){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=a,this.view.height=s,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,r=(this.top+this.bottom)/2,a=i-e,s=i+e,o=r+t,c=r-t;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;a+=l*this.view.offsetX,s=a+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(a,s,o,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Ph=class extends Rh{constructor(){super(new Yi(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},ai=class extends $s{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(en.DEFAULT_UP),this.updateMatrix(),this.target=new en,this.shadow=new Ph}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}};var g_=new Be,v_=new Be,y_=new Be;var Ta=-90,Ul=class extends en{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new Qt(Ta,1,e,t);r.layers=this.layers,this.add(r);let a=new Qt(Ta,1,e,t);a.layers=this.layers,this.add(a);let s=new Qt(Ta,1,e,t);s.layers=this.layers,this.add(s);let o=new Qt(Ta,1,e,t);o.layers=this.layers,this.add(o);let c=new Qt(Ta,1,e,t);c.layers=this.layers,this.add(c);let l=new Qt(Ta,1,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[i,r,a,s,o,c]=t;for(let l of t)this.remove(l);if(e===Hi)i.up.set(0,1,0),i.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),a.up.set(0,0,-1),a.lookAt(0,1,0),s.up.set(0,0,1),s.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else{if(e!==Pa)throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);i.up.set(0,-1,0),i.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),a.up.set(0,0,1),a.lookAt(0,1,0),s.up.set(0,0,-1),s.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1)}for(let l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[a,s,o,c,l,h]=this.children,u=e.getRenderTarget(),p=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),v=e.xr.enabled;e.xr.enabled=!1;let f=i.texture.generateMipmaps;i.texture.generateMipmaps=!1;let b=!1;b=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(i,0,r),b&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(i,1,r),b&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(i,2,r),b&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(i,3,r),b&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),e.setRenderTarget(i,4,r),b&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),i.texture.generateMipmaps=f,e.setRenderTarget(i,5,r),b&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,p,d),e.xr.enabled=v,i.texture.needsPMREMUpdate=!0}},Ol=class extends Qt{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}};var x_=new F,__=new Yt,M_=new F,b_=new F,S_=new F;var w_=new F,E_=new Yt,T_=new F,A_=new F;var Fu="\\[\\]\\.:\\/",P0=new RegExp("["+Fu+"]","g"),vh="[^"+Fu+"]",I0="[^"+Fu.replace("\\.","")+"]",L0=new RegExp("^"+/((?:WC+[\/:])*)/.source.replace("WC",vh)+/(WCOD+)?/.source.replace("WCOD",I0)+/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",vh)+/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",vh)+"$"),D0=["material","materials","bones","map"],xt=class n{constructor(e,t,i){this.path=t,this.parsedPath=i||n.parseTrackName(t),this.node=n.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new n.Composite(e,t,i):new n(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(P0,"")}static parseTrackName(e){let t=L0.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let a=i.nodeName.substring(r+1);D0.indexOf(a)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=a)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(a){for(let s=0;s<a.length;s++){let o=a[s];if(o.name===t||o.uuid===t)return o;let c=i(o.children);if(c)return c}return null},r=i(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)e[t++]=i[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,r=t.propertyName,a=t.propertyIndex;if(e||(e=n.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e)return void Ne("PropertyBinding: No target node found for track: "+this.path+".");if(i){let l=t.objectIndex;switch(i){case"materials":if(!e.material)return void Oe("PropertyBinding: Can not bind to material as node does not have a material.",this);if(!e.material.materials)return void Oe("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);e=e.material.materials;break;case"bones":if(!e.skeleton)return void Oe("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===l){l=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material)return void Oe("PropertyBinding: Can not bind to material as node does not have a material.",this);if(!e.material.map)return void Oe("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);e=e.material.map;break;default:if(e[i]===void 0)return void Oe("PropertyBinding: Can not bind to objectName of node undefined.",this);e=e[i]}if(l!==void 0){if(e[l]===void 0)return void Oe("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);e=e[l]}}let s=e[r];if(s===void 0)return void Oe("PropertyBinding: Trying to update property for track: "+t.nodeName+"."+r+" but it wasn't found.",e);let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(r==="morphTargetInfluences"){if(!e.geometry)return void Oe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);if(!e.geometry.morphAttributes)return void Oe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);e.morphTargetDictionary[a]!==void 0&&(a=e.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=s,this.propertyIndex=a}else s.fromArray!==void 0&&s.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=s):Array.isArray(s)?(c=this.BindingType.EntireArray,this.resolvedProperty=s):this.propertyName=r;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};xt.Composite=class{constructor(n,e,t){let i=t||xt.parseTrackName(e);this._targetGroup=n,this._bindings=n.subscribe_(e,i)}getValue(n,e){this.bind();let t=this._targetGroup.nCachedObjects_,i=this._bindings[t];i!==void 0&&i.getValue(n,e)}setValue(n,e){let t=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=t.length;i!==r;++i)t[i].setValue(n,e)}bind(){let n=this._bindings;for(let e=this._targetGroup.nCachedObjects_,t=n.length;e!==t;++e)n[e].bind()}unbind(){let n=this._bindings;for(let e=this._targetGroup.nCachedObjects_,t=n.length;e!==t;++e)n[e].unbind()}},xt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},xt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},xt.prototype.GetterByBindingType=[xt.prototype._getValue_direct,xt.prototype._getValue_array,xt.prototype._getValue_arrayElement,xt.prototype._getValue_toArray],xt.prototype.SetterByBindingTypeAndVersioning=[[xt.prototype._setValue_direct,xt.prototype._setValue_direct_setNeedsUpdate,xt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[xt.prototype._setValue_array,xt.prototype._setValue_array_setNeedsUpdate,xt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[xt.prototype._setValue_arrayElement,xt.prototype._setValue_arrayElement_setNeedsUpdate,xt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[xt.prototype._setValue_fromArray,xt.prototype._setValue_fromArray_setNeedsUpdate,xt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var C_=new Float32Array(1);var Vp=new Be,Ga=class{constructor(e,t,i=0,r=1/0){this.ray=new fr(e,t),this.near=i,this.far=r,this.camera=null,this.layers=new Na,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Oe("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Vp.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Vp),this}intersectObject(e,t=!0,i=[]){return Ih(e,this,i,t),i.sort(Wp),i}intersectObjects(e,t=!0,i=[]){for(let r=0,a=e.length;r<a;r++)Ih(e[r],this,i,t);return i.sort(Wp),i}};function Wp(n,e){return n.distance-e.distance}function Ih(n,e,t,i){let r=!0;if(n.layers.test(e.layers)&&n.raycast(e,t)===!1&&(r=!1),r===!0&&i===!0){let a=n.children;for(let s=0,o=a.length;s<o;s++)Ih(a[s],e,t,!0)}}var Vu=class Vu{constructor(e,t,i,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let i=0;i<4;i++)this.elements[i]=e[i+t];return this}set(e,t,i,r){let a=this.elements;return a[0]=e,a[2]=t,a[1]=i,a[3]=r,this}};Vu.prototype.isMatrix2=!0;var Lh=Vu,R_=new de;var P_=new F,I_=new F,L_=new F,D_=new F,N_=new F,U_=new F,O_=new F;var F_=new F;var B_=new F,k_=new Be,z_=new Be;var G_=new F,H_=new be,V_=new be;var W_=new F,X_=new F,q_=new F;var j_=new F,Y_=new za;var $_=new Mn;var Z_=new F;function Bu(n,e,t,i){let r=(function(a){switch(a){case Nn:case Zh:return{byteLength:1,components:1};case ja:case Jh:case wi:return{byteLength:2,components:1};case Vl:case Wl:return{byteLength:2,components:4};case $i:case Hl:case Wn:return{byteLength:4,components:1};case Kh:case Qh:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${a}.`)})(i);switch(t){case 1021:return n*e;case $a:case Xl:return n*e/r.components*r.byteLength;case 1030:case 1031:return n*e*2/r.components*r.byteLength;case 1022:return n*e*3/r.components*r.byteLength;case li:case 1033:return n*e*4/r.components*r.byteLength;case 33776:case 33777:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case 33778:case 33779:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case 35841:case 35843:return Math.max(n,16)*Math.max(e,8)/4;case 35840:case 35842:return Math.max(n,8)*Math.max(e,8)/2;case 36196:case 37492:case 37488:case 37489:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case 37496:case 37490:case 37491:case 37808:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case 37809:return Math.floor((n+4)/5)*Math.floor((e+3)/4)*16;case 37810:return Math.floor((n+4)/5)*Math.floor((e+4)/5)*16;case 37811:return Math.floor((n+5)/6)*Math.floor((e+4)/5)*16;case 37812:return Math.floor((n+5)/6)*Math.floor((e+5)/6)*16;case 37813:return Math.floor((n+7)/8)*Math.floor((e+4)/5)*16;case 37814:return Math.floor((n+7)/8)*Math.floor((e+5)/6)*16;case 37815:return Math.floor((n+7)/8)*Math.floor((e+7)/8)*16;case 37816:return Math.floor((n+9)/10)*Math.floor((e+4)/5)*16;case 37817:return Math.floor((n+9)/10)*Math.floor((e+5)/6)*16;case 37818:return Math.floor((n+9)/10)*Math.floor((e+7)/8)*16;case 37819:return Math.floor((n+9)/10)*Math.floor((e+9)/10)*16;case 37820:return Math.floor((n+11)/12)*Math.floor((e+9)/10)*16;case 37821:return Math.floor((n+11)/12)*Math.floor((e+11)/12)*16;case 36492:case 36494:case 36495:return Math.ceil(n/4)*Math.ceil(e/4)*16;case 36283:case 36284:return Math.ceil(n/4)*Math.ceil(e/4)*8;case 36285:case 36286:return Math.ceil(n/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"185"}})),typeof window<"u"&&(window.__THREE__?Ne("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="185");function sm(){let n=null,e=!1,t=null,i=null;function r(a,s){t(a,s),i=n.requestAnimationFrame(r)}return{start:function(){e!==!0&&t!==null&&n!==null&&(i=n.requestAnimationFrame(r),e=!0)},stop:function(){n!==null&&n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(a){t=a},setContext:function(a){n=a}}}function U0(n){let e=new WeakMap;return{get:function(t){return t.isInterleavedBufferAttribute&&(t=t.data),e.get(t)},remove:function(t){t.isInterleavedBufferAttribute&&(t=t.data);let i=e.get(t);i&&(n.deleteBuffer(i.buffer),e.delete(t))},update:function(t,i){if(t.isInterleavedBufferAttribute&&(t=t.data),t.isGLBufferAttribute){let a=e.get(t);return void((!a||a.version<t.version)&&e.set(t,{buffer:t.buffer,type:t.type,bytesPerElement:t.elementSize,version:t.version}))}let r=e.get(t);if(r===void 0)e.set(t,(function(a,s){let o=a.array,c=a.usage,l=o.byteLength,h=n.createBuffer(),u;if(n.bindBuffer(s,h),n.bufferData(s,o,c),a.onUploadCallback(),o instanceof Float32Array)u=n.FLOAT;else if(typeof Float16Array<"u"&&o instanceof Float16Array)u=n.HALF_FLOAT;else if(o instanceof Uint16Array)u=a.isFloat16BufferAttribute?n.HALF_FLOAT:n.UNSIGNED_SHORT;else if(o instanceof Int16Array)u=n.SHORT;else if(o instanceof Uint32Array)u=n.UNSIGNED_INT;else if(o instanceof Int32Array)u=n.INT;else if(o instanceof Int8Array)u=n.BYTE;else if(o instanceof Uint8Array)u=n.UNSIGNED_BYTE;else{if(!(o instanceof Uint8ClampedArray))throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+o);u=n.UNSIGNED_BYTE}return{buffer:h,type:u,bytesPerElement:o.BYTES_PER_ELEMENT,version:a.version,size:l}})(t,i));else if(r.version<t.version){if(r.size!==t.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");(function(a,s,o){let c=s.array,l=s.updateRanges;if(n.bindBuffer(o,a),l.length===0)n.bufferSubData(o,0,c);else{l.sort((u,p)=>u.start-p.start);let h=0;for(let u=1;u<l.length;u++){let p=l[h],d=l[u];d.start<=p.start+p.count+1?p.count=Math.max(p.count,d.start+d.count-p.start):(++h,l[h]=d)}l.length=h+1;for(let u=0,p=l.length;u<p;u++){let d=l[u];n.bufferSubData(o,d.start*c.BYTES_PER_ELEMENT,c,d.start,d.count)}s.clearUpdateRanges()}s.onUploadCallback()})(r.buffer,t,i),r.version=t.version}}}}var Je={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,cube_uv_reflection_fragment:`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:"gl_FragColor = linearToOutputTexel( gl_FragColor );",colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
		vec3 iridescenceFresnelDielectric;
		vec3 iridescenceFresnelMetallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
vec3 BRDF_GGX_Multiscatter( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 singleScatter = BRDF_GGX( lightDir, viewDir, normal, material );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 dfgV = texture2D( dfgLUT, vec2( material.roughness, dotNV ) ).rg;
	vec2 dfgL = texture2D( dfgLUT, vec2( material.roughness, dotNL ) ).rg;
	vec3 FssEss_V = material.specularColorBlended * dfgV.x + material.specularF90 * dfgV.y;
	vec3 FssEss_L = material.specularColorBlended * dfgL.x + material.specularF90 * dfgL.y;
	float Ess_V = dfgV.x + dfgV.y;
	float Ess_L = dfgL.x + dfgL.y;
	float Ems_V = 1.0 - Ess_V;
	float Ems_L = 1.0 - Ess_L;
	vec3 Favg = material.specularColorBlended + ( 1.0 - material.specularColorBlended ) * 0.047619;
	vec3 Fms = FssEss_V * FssEss_L * Favg / ( 1.0 - Ems_V * Ems_L * Favg + EPSILON );
	float compensationFactor = Ems_V * Ems_L;
	vec3 multiScatter = Fms * compensationFactor;
	return singleScatter + multiScatter;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnelDielectric, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceFresnelMetallic, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( material.iridescenceFresnelDielectric, material.iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#ifdef USE_LIGHT_PROBES_GRID
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		irradiance += getLightProbeGridIrradiance( probeWorldPos, probeWorldNormal );
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#ifdef USE_LIGHT_PROBES_GRID
uniform highp sampler3D probesSH;
uniform vec3 probesMin;
uniform vec3 probesMax;
uniform vec3 probesResolution;
vec3 getLightProbeGridIrradiance( vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 resMinusOne = res - 1.0;
	vec3 probeSpacing = gridRange / resMinusOne;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.0, 1.0 );
	uvw = uvw * resMinusOne / res + 0.5 / res;
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				float radius = shadowRadius * texelSize.x;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float dp = ( shadowCameraNear * ( shadowCameraFar - viewSpaceZ ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp -= shadowBias;
			#else
				float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp += shadowBias;
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			vec2 sample0 = vogelDiskSample( 0, 5, phi );
			vec2 sample1 = vogelDiskSample( 1, 5, phi );
			vec2 sample2 = vogelDiskSample( 2, 5, phi );
			vec2 sample3 = vogelDiskSample( 3, 5, phi );
			vec2 sample4 = vogelDiskSample( 4, 5, phi );
			shadow = (
				texture( shadowMap, vec4( bd3D + ( tangent * sample0.x + bitangent * sample0.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample1.x + bitangent * sample1.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample2.x + bitangent * sample2.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample3.x + bitangent * sample3.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample4.x + bitangent * sample4.y ) * texelSize, dp ) )
			) * 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},ye={common:{diffuse:{value:new be(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ve},alphaMap:{value:null},alphaMapTransform:{value:new Ve},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ve}},envmap:{envMap:{value:null},envMapRotation:{value:new Ve},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ve}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ve}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ve},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ve},normalScale:{value:new de(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ve},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ve}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ve}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ve}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new be(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new F},probesMax:{value:new F},probesResolution:{value:new F}},points:{diffuse:{value:new be(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ve},alphaTest:{value:0},uvTransform:{value:new Ve}},sprite:{diffuse:{value:new be(16777215)},opacity:{value:1},center:{value:new de(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ve},alphaMap:{value:null},alphaMapTransform:{value:new Ve},alphaTest:{value:0}}},Ti={basic:{uniforms:hn([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.fog]),vertexShader:Je.meshbasic_vert,fragmentShader:Je.meshbasic_frag},lambert:{uniforms:hn([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,ye.lights,{emissive:{value:new be(0)},envMapIntensity:{value:1}}]),vertexShader:Je.meshlambert_vert,fragmentShader:Je.meshlambert_frag},phong:{uniforms:hn([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,ye.lights,{emissive:{value:new be(0)},specular:{value:new be(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Je.meshphong_vert,fragmentShader:Je.meshphong_frag},standard:{uniforms:hn([ye.common,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.roughnessmap,ye.metalnessmap,ye.fog,ye.lights,{emissive:{value:new be(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Je.meshphysical_vert,fragmentShader:Je.meshphysical_frag},toon:{uniforms:hn([ye.common,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.gradientmap,ye.fog,ye.lights,{emissive:{value:new be(0)}}]),vertexShader:Je.meshtoon_vert,fragmentShader:Je.meshtoon_frag},matcap:{uniforms:hn([ye.common,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,{matcap:{value:null}}]),vertexShader:Je.meshmatcap_vert,fragmentShader:Je.meshmatcap_frag},points:{uniforms:hn([ye.points,ye.fog]),vertexShader:Je.points_vert,fragmentShader:Je.points_frag},dashed:{uniforms:hn([ye.common,ye.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Je.linedashed_vert,fragmentShader:Je.linedashed_frag},depth:{uniforms:hn([ye.common,ye.displacementmap]),vertexShader:Je.depth_vert,fragmentShader:Je.depth_frag},normal:{uniforms:hn([ye.common,ye.bumpmap,ye.normalmap,ye.displacementmap,{opacity:{value:1}}]),vertexShader:Je.meshnormal_vert,fragmentShader:Je.meshnormal_frag},sprite:{uniforms:hn([ye.sprite,ye.fog]),vertexShader:Je.sprite_vert,fragmentShader:Je.sprite_frag},background:{uniforms:{uvTransform:{value:new Ve},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Je.background_vert,fragmentShader:Je.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ve}},vertexShader:Je.backgroundCube_vert,fragmentShader:Je.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Je.cube_vert,fragmentShader:Je.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Je.equirect_vert,fragmentShader:Je.equirect_frag},distance:{uniforms:hn([ye.common,ye.displacementmap,{referencePosition:{value:new F},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Je.distance_vert,fragmentShader:Je.distance_frag},shadow:{uniforms:hn([ye.lights,ye.fog,{color:{value:new be(0)},opacity:{value:1}}]),vertexShader:Je.shadow_vert,fragmentShader:Je.shadow_frag}};Ti.physical={uniforms:hn([Ti.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ve},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ve},clearcoatNormalScale:{value:new de(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ve},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ve},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ve},sheen:{value:0},sheenColor:{value:new be(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ve},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ve},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ve},transmissionSamplerSize:{value:new de},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ve},attenuationDistance:{value:0},attenuationColor:{value:new be(0)},specularColor:{value:new be(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ve},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ve},anisotropyVector:{value:new de},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ve}}]),vertexShader:Je.meshphysical_vert,fragmentShader:Je.meshphysical_frag};var ec={r:0,b:0,g:0},O0=new Be,om=new Ve;function F0(n,e,t,i,r,a){let s=new be(0),o,c,l=r===!0?0:1,h=null,u=0,p=null;function d(f){let b=f.isScene===!0?f.background:null;if(b&&b.isTexture){let m=f.backgroundBlurriness>0;b=e.get(b,m)}return b}function v(f,b){f.getRGB(ec,Ou(n)),t.buffers.color.setClear(ec.r,ec.g,ec.b,b,a)}return{getClearColor:function(){return s},setClearColor:function(f,b=1){s.set(f),l=b,v(s,l)},getClearAlpha:function(){return l},setClearAlpha:function(f){l=f,v(s,l)},render:function(f){let b=!1,m=d(f);m===null?v(s,l):m&&m.isColor&&(v(m,1),b=!0);let g=n.xr.getEnvironmentBlendMode();g==="additive"?t.buffers.color.setClear(0,0,0,1,a):g==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,a),(n.autoClear||b)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))},addToRenderList:function(f,b){let m=d(b);m&&(m.isCubeTexture||m.mapping===Js)?(c===void 0&&(c=new Rt(new Gr(1,1,1),new gn({name:"BackgroundCubeMaterial",uniforms:ea(Ti.backgroundCube.uniforms),vertexShader:Ti.backgroundCube.vertexShader,fragmentShader:Ti.backgroundCube.fragmentShader,side:cn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(g,_,M){this.matrixWorld.copyPosition(M.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(c)),c.material.uniforms.envMap.value=m,c.material.uniforms.backgroundBlurriness.value=b.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(O0.makeRotationFromEuler(b.backgroundRotation)).transpose(),m.isCubeTexture&&m.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(om),c.material.toneMapped=nt.getTransfer(m.colorSpace)!==dt,h===m&&u===m.version&&p===n.toneMapping||(c.material.needsUpdate=!0,h=m,u=m.version,p=n.toneMapping),c.layers.enableAll(),f.unshift(c,c.geometry,c.material,0,0,null)):m&&m.isTexture&&(o===void 0&&(o=new Rt(new ri(2,2),new gn({name:"BackgroundMaterial",uniforms:ea(Ti.background.uniforms),vertexShader:Ti.background.vertexShader,fragmentShader:Ti.background.fragmentShader,side:Va,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),o.geometry.deleteAttribute("normal"),Object.defineProperty(o.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(o)),o.material.uniforms.t2D.value=m,o.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,o.material.toneMapped=nt.getTransfer(m.colorSpace)!==dt,m.matrixAutoUpdate===!0&&m.updateMatrix(),o.material.uniforms.uvTransform.value.copy(m.matrix),h===m&&u===m.version&&p===n.toneMapping||(o.material.needsUpdate=!0,h=m,u=m.version,p=n.toneMapping),o.layers.enableAll(),f.unshift(o,o.geometry,o.material,0,0,null))},dispose:function(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),o!==void 0&&(o.geometry.dispose(),o.material.dispose(),o=void 0)}}}function B0(n,e){let t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},r=l(null),a=r,s=!1;function o(m){return n.bindVertexArray(m)}function c(m){return n.deleteVertexArray(m)}function l(m){let g=[],_=[],M=[];for(let S=0;S<t;S++)g[S]=0,_[S]=0,M[S]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:g,enabledAttributes:_,attributeDivisors:M,object:m,attributes:{},index:null}}function h(){let m=a.newAttributes;for(let g=0,_=m.length;g<_;g++)m[g]=0}function u(m){p(m,0)}function p(m,g){let _=a.newAttributes,M=a.enabledAttributes,S=a.attributeDivisors;_[m]=1,M[m]===0&&(n.enableVertexAttribArray(m),M[m]=1),S[m]!==g&&(n.vertexAttribDivisor(m,g),S[m]=g)}function d(){let m=a.newAttributes,g=a.enabledAttributes;for(let _=0,M=g.length;_<M;_++)g[_]!==m[_]&&(n.disableVertexAttribArray(_),g[_]=0)}function v(m,g,_,M,S,y,w){w===!0?n.vertexAttribIPointer(m,g,_,S,y):n.vertexAttribPointer(m,g,_,M,S,y)}function f(){b(),s=!0,a!==r&&(a=r,o(a.object))}function b(){r.geometry=null,r.program=null,r.wireframe=!1}return{setup:function(m,g,_,M,S){let y=!1,w=(function(P,R,T,O){let x=O.wireframe===!0,D=i[R.id];D===void 0&&(D={},i[R.id]=D);let N=P.isInstancedMesh===!0?P.id:0,C=D[N];C===void 0&&(C={},D[N]=C);let L=C[T.id];L===void 0&&(L={},C[T.id]=L);let U=L[x];return U===void 0&&(U=l(n.createVertexArray()),L[x]=U),U})(m,M,_,g);a!==w&&(a=w,o(a.object)),y=(function(P,R,T,O){let x=a.attributes,D=R.attributes,N=0,C=T.getAttributes();for(let L in C)if(C[L].location>=0){let U=x[L],X=D[L];if(X===void 0&&(L==="instanceMatrix"&&P.instanceMatrix&&(X=P.instanceMatrix),L==="instanceColor"&&P.instanceColor&&(X=P.instanceColor)),U===void 0||U.attribute!==X||X&&U.data!==X.data)return!0;N++}return a.attributesNum!==N||a.index!==O})(m,M,_,S),y&&(function(P,R,T,O){let x={},D=R.attributes,N=0,C=T.getAttributes();for(let L in C)if(C[L].location>=0){let U=D[L];U===void 0&&(L==="instanceMatrix"&&P.instanceMatrix&&(U=P.instanceMatrix),L==="instanceColor"&&P.instanceColor&&(U=P.instanceColor));let X={};X.attribute=U,U&&U.data&&(X.data=U.data),x[L]=X,N++}a.attributes=x,a.attributesNum=N,a.index=O})(m,M,_,S),S!==null&&e.update(S,n.ELEMENT_ARRAY_BUFFER),(y||s)&&(s=!1,(function(P,R,T,O){h();let x=O.attributes,D=T.getAttributes(),N=R.defaultAttributeValues;for(let C in D){let L=D[C];if(L.location>=0){let U=x[C];if(U===void 0&&(C==="instanceMatrix"&&P.instanceMatrix&&(U=P.instanceMatrix),C==="instanceColor"&&P.instanceColor&&(U=P.instanceColor)),U!==void 0){let X=U.normalized,Z=U.itemSize,V=e.get(U);if(V===void 0)continue;let $=V.buffer,H=V.type,W=V.bytesPerElement,J=H===n.INT||H===n.UNSIGNED_INT||U.gpuType===Hl;if(U.isInterleavedBufferAttribute){let ee=U.data,oe=ee.stride,fe=U.offset;if(ee.isInstancedInterleavedBuffer){for(let re=0;re<L.locationSize;re++)p(L.location+re,ee.meshPerAttribute);P.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=ee.meshPerAttribute*ee.count)}else for(let re=0;re<L.locationSize;re++)u(L.location+re);n.bindBuffer(n.ARRAY_BUFFER,$);for(let re=0;re<L.locationSize;re++)v(L.location+re,Z/L.locationSize,H,X,oe*W,(fe+Z/L.locationSize*re)*W,J)}else{if(U.isInstancedBufferAttribute){for(let ee=0;ee<L.locationSize;ee++)p(L.location+ee,U.meshPerAttribute);P.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=U.meshPerAttribute*U.count)}else for(let ee=0;ee<L.locationSize;ee++)u(L.location+ee);n.bindBuffer(n.ARRAY_BUFFER,$);for(let ee=0;ee<L.locationSize;ee++)v(L.location+ee,Z/L.locationSize,H,X,Z*W,Z/L.locationSize*ee*W,J)}}else if(N!==void 0){let X=N[C];if(X!==void 0)switch(X.length){case 2:n.vertexAttrib2fv(L.location,X);break;case 3:n.vertexAttrib3fv(L.location,X);break;case 4:n.vertexAttrib4fv(L.location,X);break;default:n.vertexAttrib1fv(L.location,X)}}}}d()})(m,g,_,M),S!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(S).buffer))},reset:f,resetDefaultState:b,dispose:function(){f();for(let m in i){let g=i[m];for(let _ in g){let M=g[_];for(let S in M){let y=M[S];for(let w in y)c(y[w].object),delete y[w];delete M[S]}}delete i[m]}},releaseStatesOfGeometry:function(m){if(i[m.id]===void 0)return;let g=i[m.id];for(let _ in g){let M=g[_];for(let S in M){let y=M[S];for(let w in y)c(y[w].object),delete y[w];delete M[S]}}delete i[m.id]},releaseStatesOfObject:function(m){for(let g in i){let _=i[g],M=m.isInstancedMesh===!0?m.id:0,S=_[M];if(S!==void 0){for(let y in S){let w=S[y];for(let P in w)c(w[P].object),delete w[P];delete S[y]}delete _[M],Object.keys(_).length===0&&delete i[g]}}},releaseStatesOfProgram:function(m){for(let g in i){let _=i[g];for(let M in _){let S=_[M];if(S[m.id]===void 0)continue;let y=S[m.id];for(let w in y)c(y[w].object),delete y[w];delete S[m.id]}}},initAttributes:h,enableAttribute:u,disableUnusedAttributes:d}}function k0(n,e,t){let i;this.setMode=function(r){i=r},this.render=function(r,a){n.drawArrays(i,r,a),t.update(a,i,1)},this.renderInstances=function(r,a,s){s!==0&&(n.drawArraysInstanced(i,r,a,s),t.update(a,i,s))},this.renderMultiDraw=function(r,a,s){if(s===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,r,0,a,0,s);let o=0;for(let c=0;c<s;c++)o+=a[c];t.update(o,i,1)}}function z0(n,e,t,i){let r;function a(h){if(h==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";h="mediump"}return h==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let s=t.precision!==void 0?t.precision:"highp",o=a(s);o!==s&&(Ne("WebGLRenderer:",s,"not supported, using",o,"instead."),s=o);let c=t.logarithmicDepthBuffer===!0,l=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control");return t.reversedDepthBuffer===!0&&l===!1&&Ne("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),{isWebGL2:!0,getMaxAnisotropy:function(){if(r!==void 0)return r;if(e.has("EXT_texture_filter_anisotropic")===!0){let h=e.get("EXT_texture_filter_anisotropic");r=n.getParameter(h.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else r=0;return r},getMaxPrecision:a,textureFormatReadable:function(h){return h===li||i.convert(h)===n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(h){let u=h===wi&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(h!==Nn&&i.convert(h)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&h!==Wn&&!u)},precision:s,logarithmicDepthBuffer:c,reversedDepthBuffer:l,maxTextures:n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),maxVertexTextures:n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),maxTextureSize:n.getParameter(n.MAX_TEXTURE_SIZE),maxCubemapSize:n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),maxAttributes:n.getParameter(n.MAX_VERTEX_ATTRIBS),maxVertexUniforms:n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),maxVaryings:n.getParameter(n.MAX_VARYING_VECTORS),maxFragmentUniforms:n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),maxSamples:n.getParameter(n.MAX_SAMPLES),samples:n.getParameter(n.SAMPLES)}}function G0(n){let e=this,t=null,i=0,r=!1,a=!1,s=new yi,o=new Ve,c={value:null,needsUpdate:!1};function l(h,u,p,d){let v=h!==null?h.length:0,f=null;if(v!==0){if(f=c.value,d!==!0||f===null){let b=p+4*v,m=u.matrixWorldInverse;o.getNormalMatrix(m),(f===null||f.length<b)&&(f=new Float32Array(b));for(let g=0,_=p;g!==v;++g,_+=4)s.copy(h[g]).applyMatrix4(m,o),s.normal.toArray(f,_),f[_+3]=s.constant}c.value=f,c.needsUpdate=!0}return e.numPlanes=v,e.numIntersection=0,f}this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(h,u){let p=h.length!==0||u||i!==0||r;return r=u,i=h.length,p},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(h,u){t=l(h,u,0)},this.setState=function(h,u,p){let d=h.clippingPlanes,v=h.clipIntersection,f=h.clipShadows,b=n.get(h);if(!r||d===null||d.length===0||a&&!f)a?l(null):(function(){c.value!==t&&(c.value=t,c.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0})();else{let m=a?0:i,g=4*m,_=b.clippingState||null;c.value=_,_=l(d,u,g,p);for(let M=0;M!==g;++M)_[M]=t[M];b.clippingState=_,this.numIntersection=v?this.numPlanes:0,this.numPlanes+=m}}}om.set(-1,0,0,0,1,0,0,0,1);var Bf=[.125,.215,.35,.446,.526,.582],Qs=20,eo=new Yi,kf=new be,Wu=null,Xu=0,qu=0,ju=!1,H0=new F,nc=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._sigmas=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,i=.1,r=100,a={}){let{size:s=256,position:o=H0}=a;Wu=this._renderer.getRenderTarget(),Xu=this._renderer.getActiveCubeFace(),qu=this._renderer.getActiveMipmapLevel(),ju=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(s);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(e,i,r,c,o),t>0&&this._blur(c,0,0,t),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Hf(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Gf(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(Wu,Xu,qu),this._renderer.xr.enabled=ju,e.scissorTest=!1,Ja(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===qa||e.mapping===Yr?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Wu=this._renderer.getRenderTarget(),Xu=this._renderer.getActiveCubeFace(),qu=this._renderer.getActiveMipmapLevel(),ju=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=t||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:It,minFilter:It,generateMipmaps:!1,type:wi,format:li,colorSpace:As,depthBuffer:!1},r=zf(e,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=zf(e,t,i);let{_lodMax:a}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods,sigmas:this._sigmas}=(function(s){let o=[],c=[],l=[],h=s,u=s-4+1+Bf.length;for(let p=0;p<u;p++){let d=Math.pow(2,h);o.push(d);let v=1/d;p>s-4?v=Bf[p-s+4-1]:p===0&&(v=0),c.push(v);let f=1/(d-2),b=-f,m=1+f,g=[b,b,m,b,m,m,b,b,m,m,b,m],_=6,M=6,S=3,y=2,w=1,P=new Float32Array(S*M*_),R=new Float32Array(y*M*_),T=new Float32Array(w*M*_);for(let x=0;x<_;x++){let D=x%3*2/3-1,N=x>2?0:-1,C=[D,N,0,D+2/3,N,0,D+2/3,N+1,0,D,N,0,D+2/3,N+1,0,D,N+1,0];P.set(C,S*M*x),R.set(g,y*M*x);let L=[x,x,x,x,x,x];T.set(L,w*M*x)}let O=new ct;O.setAttribute("position",new _n(P,S)),O.setAttribute("uv",new _n(R,y)),O.setAttribute("faceIndex",new _n(T,w)),l.push(new Rt(O,null)),h>4&&h--}return{lodMeshes:l,sizeLods:o,sigmas:c}})(a)),this._blurMaterial=(function(s,o,c){let l=new Float32Array(Qs),h=new F(0,1,0);return new gn({name:"SphericalGaussianBlur",defines:{n:Qs,CUBEUV_TEXEL_WIDTH:1/o,CUBEUV_TEXEL_HEIGHT:1/c,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:l},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:h}},vertexShader:ic(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Si,depthTest:!1,depthWrite:!1})})(a,e,t),this._ggxMaterial=(function(s,o,c){return new gn({name:"PMREMGGXConvolution",defines:{GGX_SAMPLES:256,CUBEUV_TEXEL_WIDTH:1/o,CUBEUV_TEXEL_HEIGHT:1/c,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:ic(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float roughness;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359

			// Van der Corput radical inverse
			float radicalInverse_VdC(uint bits) {
				bits = (bits << 16u) | (bits >> 16u);
				bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
				bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
				bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
				bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
				return float(bits) * 2.3283064365386963e-10; // / 0x100000000
			}

			// Hammersley sequence
			vec2 hammersley(uint i, uint N) {
				return vec2(float(i) / float(N), radicalInverse_VdC(i));
			}

			// GGX VNDF importance sampling (Eric Heitz 2018)
			// "Sampling the GGX Distribution of Visible Normals"
			// https://jcgt.org/published/0007/04/01/
			vec3 importanceSampleGGX_VNDF(vec2 Xi, vec3 V, float roughness) {
				float alpha = roughness * roughness;

				// Section 4.1: Orthonormal basis
				vec3 T1 = vec3(1.0, 0.0, 0.0);
				vec3 T2 = cross(V, T1);

				// Section 4.2: Parameterization of projected area
				float r = sqrt(Xi.x);
				float phi = 2.0 * PI * Xi.y;
				float t1 = r * cos(phi);
				float t2 = r * sin(phi);
				float s = 0.5 * (1.0 + V.z);
				t2 = (1.0 - s) * sqrt(1.0 - t1 * t1) + s * t2;

				// Section 4.3: Reprojection onto hemisphere
				vec3 Nh = t1 * T1 + t2 * T2 + sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2)) * V;

				// Section 3.4: Transform back to ellipsoid configuration
				return normalize(vec3(alpha * Nh.x, alpha * Nh.y, max(0.0, Nh.z)));
			}

			void main() {
				vec3 N = normalize(vOutputDirection);
				vec3 V = N; // Assume view direction equals normal for pre-filtering

				vec3 prefilteredColor = vec3(0.0);
				float totalWeight = 0.0;

				// For very low roughness, just sample the environment directly
				if (roughness < 0.001) {
					gl_FragColor = vec4(bilinearCubeUV(envMap, N, mipInt), 1.0);
					return;
				}

				// Tangent space basis for VNDF sampling
				vec3 up = abs(N.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
				vec3 tangent = normalize(cross(up, N));
				vec3 bitangent = cross(N, tangent);

				for(uint i = 0u; i < uint(GGX_SAMPLES); i++) {
					vec2 Xi = hammersley(i, uint(GGX_SAMPLES));

					// For PMREM, V = N, so in tangent space V is always (0, 0, 1)
					vec3 H_tangent = importanceSampleGGX_VNDF(Xi, vec3(0.0, 0.0, 1.0), roughness);

					// Transform H back to world space
					vec3 H = normalize(tangent * H_tangent.x + bitangent * H_tangent.y + N * H_tangent.z);
					vec3 L = normalize(2.0 * dot(V, H) * H - V);

					float NdotL = max(dot(N, L), 0.0);

					if(NdotL > 0.0) {
						// Sample environment at fixed mip level
						// VNDF importance sampling handles the distribution filtering
						vec3 sampleColor = bilinearCubeUV(envMap, L, mipInt);

						// Weight by NdotL for the split-sum approximation
						// VNDF PDF naturally accounts for the visible microfacet distribution
						prefilteredColor += sampleColor * NdotL;
						totalWeight += NdotL;
					}
				}

				if (totalWeight > 0.0) {
					prefilteredColor = prefilteredColor / totalWeight;
				}

				gl_FragColor = vec4(prefilteredColor, 1.0);
			}
		`,blending:Si,depthTest:!1,depthWrite:!1})})(a,e,t)}return r}_compileMaterial(e){let t=new Rt(new ct,e);this._renderer.compile(t,eo)}_sceneToCubeUV(e,t,i,r,a){let s=new Qt(90,1,t,i),o=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],l=this._renderer,h=l.autoClear,u=l.toneMapping;l.getClearColor(kf),l.toneMapping=si,l.autoClear=!1,l.state.buffers.depth.getReversed()&&(l.setRenderTarget(r),l.clearDepth(),l.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new Rt(new Gr,new tn({name:"PMREM.Background",side:cn,depthWrite:!1,depthTest:!1})));let p=this._backgroundBox,d=p.material,v=!1,f=e.background;f?f.isColor&&(d.color.copy(f),e.background=null,v=!0):(d.color.copy(kf),v=!0);for(let b=0;b<6;b++){let m=b%3;m===0?(s.up.set(0,o[b],0),s.position.set(a.x,a.y,a.z),s.lookAt(a.x+c[b],a.y,a.z)):m===1?(s.up.set(0,0,o[b]),s.position.set(a.x,a.y,a.z),s.lookAt(a.x,a.y+c[b],a.z)):(s.up.set(0,o[b],0),s.position.set(a.x,a.y,a.z),s.lookAt(a.x,a.y,a.z+c[b]));let g=this._cubeSize;Ja(r,m*g,b>2?g:0,g,g),l.setRenderTarget(r),v&&l.render(p,s),l.render(e,s)}l.toneMapping=u,l.autoClear=h,e.background=f}_textureToCubeUV(e,t){let i=this._renderer,r=e.mapping===qa||e.mapping===Yr;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=Hf()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Gf());let a=r?this._cubemapMaterial:this._equirectMaterial,s=this._lodMeshes[0];s.material=a,a.uniforms.envMap.value=e;let o=this._cubeSize;Ja(t,0,0,3*o,2*o),i.setRenderTarget(t),i.render(s,eo)}_applyPMREM(e){let t=this._renderer,i=t.autoClear;t.autoClear=!1;let r=this._lodMeshes.length;for(let a=1;a<r;a++)this._applyGGXFilter(e,a-1,a);t.autoClear=i}_applyGGXFilter(e,t,i){let r=this._renderer,a=this._pingPongRenderTarget,s=this._ggxMaterial,o=this._lodMeshes[i];o.material=s;let c=s.uniforms,l=i/(this._lodMeshes.length-1),h=t/(this._lodMeshes.length-1),u=Math.sqrt(l*l-h*h)*(0+1.25*l),{_lodMax:p}=this,d=this._sizeLods[i],v=3*d*(i>p-4?i-p+4:0),f=4*(this._cubeSize-d);c.envMap.value=e.texture,c.roughness.value=u,c.mipInt.value=p-t,Ja(a,v,f,3*d,2*d),r.setRenderTarget(a),r.render(o,eo),c.envMap.value=a.texture,c.roughness.value=0,c.mipInt.value=p-i,Ja(e,v,f,3*d,2*d),r.setRenderTarget(e),r.render(o,eo)}_blur(e,t,i,r,a){let s=this._pingPongRenderTarget;this._halfBlur(e,s,t,i,r,"latitudinal",a),this._halfBlur(s,e,i,i,r,"longitudinal",a)}_halfBlur(e,t,i,r,a,s,o){let c=this._renderer,l=this._blurMaterial;s!=="latitudinal"&&s!=="longitudinal"&&Oe("blur direction must be either latitudinal or longitudinal!");let h=this._lodMeshes[r];h.material=l;let u=l.uniforms,p=this._sizeLods[i]-1,d=isFinite(a)?Math.PI/(2*p):2*Math.PI/39,v=a/d,f=isFinite(a)?1+Math.floor(3*v):Qs;f>Qs&&Ne(`sigmaRadians, ${a}, is too large and will clip, as it requested ${f} samples when the maximum is set to 20`);let b=[],m=0;for(let M=0;M<Qs;++M){let S=M/v,y=Math.exp(-S*S/2);b.push(y),M===0?m+=y:M<f&&(m+=2*y)}for(let M=0;M<b.length;M++)b[M]=b[M]/m;u.envMap.value=e.texture,u.samples.value=f,u.weights.value=b,u.latitudinal.value=s==="latitudinal",o&&(u.poleAxis.value=o);let{_lodMax:g}=this;u.dTheta.value=d,u.mipInt.value=g-i;let _=this._sizeLods[r];Ja(t,3*_*(r>g-4?r-g+4:0),4*(this._cubeSize-_),3*_,2*_),c.setRenderTarget(t),c.render(h,eo)}};function zf(n,e,t){let i=new Rn(n,e,t);return i.texture.mapping=Js,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Ja(n,e,t,i,r){n.viewport.set(e,t,i,r),n.scissor.set(e,t,i,r)}function Gf(){return new gn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:ic(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Si,depthTest:!1,depthWrite:!1})}function Hf(){return new gn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:ic(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Si,depthTest:!1,depthWrite:!1})}function ic(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}var rc=class extends Rn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},r=[i,i,i,i,i,i];this.texture=new Os(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Gr(5,5,5),a=new gn({name:"CubemapFromEquirect",uniforms:ea(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:cn,blending:Si});a.uniforms.tEquirect.value=t;let s=new Rt(r,a),o=t.minFilter;return t.minFilter===oi&&(t.minFilter=It),new Ul(1,10,this).update(e,s),t.minFilter=o,s.geometry.dispose(),s.material.dispose(),this}clear(e,t=!0,i=!0,r=!0){let a=e.getRenderTarget();for(let s=0;s<6;s++)e.setRenderTarget(this,s),e.clear(t,i,r);e.setRenderTarget(a)}};function V0(n){let e=new WeakMap,t=new WeakMap,i=null;function r(o,c){return c===kl?o.mapping=qa:c===zl&&(o.mapping=Yr),o}function a(o){let c=o.target;c.removeEventListener("dispose",a);let l=e.get(c);l!==void 0&&(e.delete(c),l.dispose())}function s(o){let c=o.target;c.removeEventListener("dispose",s);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}return{get:function(o,c=!1){return o==null?null:c?(function(l){if(l&&l.isTexture){let h=l.mapping,u=h===kl||h===zl,p=h===qa||h===Yr;if(u||p){let d=t.get(l),v=d!==void 0?d.texture.pmremVersion:0;if(l.isRenderTargetTexture&&l.pmremVersion!==v)return i===null&&(i=new nc(n)),d=u?i.fromEquirectangular(l,d):i.fromCubemap(l,d),d.texture.pmremVersion=l.pmremVersion,t.set(l,d),d.texture;if(d!==void 0)return d.texture;{let f=l.image;return u&&f&&f.height>0||p&&f&&(function(b){let m=0,g=6;for(let _=0;_<g;_++)b[_]!==void 0&&m++;return m===g})(f)?(i===null&&(i=new nc(n)),d=u?i.fromEquirectangular(l):i.fromCubemap(l),d.texture.pmremVersion=l.pmremVersion,t.set(l,d),l.addEventListener("dispose",s),d.texture):null}}}return l})(o):(function(l){if(l&&l.isTexture){let h=l.mapping;if(h===kl||h===zl){if(e.has(l))return r(e.get(l).texture,l.mapping);{let u=l.image;if(u&&u.height>0){let p=new rc(u.height);return p.fromEquirectangularTexture(n,l),e.set(l,p),l.addEventListener("dispose",a),r(p.texture,l.mapping)}return null}}}return l})(o)},dispose:function(){e=new WeakMap,t=new WeakMap,i!==null&&(i.dispose(),i=null)}}}function W0(n){let e={};function t(i){if(e[i]!==void 0)return e[i];let r=n.getExtension(i);return e[i]=r,r}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){let r=t(i);return r===null&&kr("WebGLRenderer: "+i+" extension not supported."),r}}}function X0(n,e,t,i){let r={},a=new WeakMap;function s(c){let l=c.target;l.index!==null&&e.remove(l.index);for(let u in l.attributes)e.remove(l.attributes[u]);l.removeEventListener("dispose",s),delete r[l.id];let h=a.get(l);h&&(e.remove(h),a.delete(l)),i.releaseStatesOfGeometry(l),l.isInstancedBufferGeometry===!0&&delete l._maxInstanceCount,t.memory.geometries--}function o(c){let l=[],h=c.index,u=c.attributes.position,p=0;if(u===void 0)return;if(h!==null){let f=h.array;p=h.version;for(let b=0,m=f.length;b<m;b+=3){let g=f[b+0],_=f[b+1],M=f[b+2];l.push(g,_,_,M,M,g)}}else{let f=u.array;p=u.version;for(let b=0,m=f.length/3-1;b<m;b+=3){let g=b+0,_=b+1,M=b+2;l.push(g,_,_,M,M,g)}}let d=new(u.count>=65535?Ds:Ls)(l,1);d.version=p;let v=a.get(c);v&&e.remove(v),a.set(c,d)}return{get:function(c,l){return r[l.id]===!0||(l.addEventListener("dispose",s),r[l.id]=!0,t.memory.geometries++),l},update:function(c){let l=c.attributes;for(let h in l)e.update(l[h],n.ARRAY_BUFFER)},getWireframeAttribute:function(c){let l=a.get(c);if(l){let h=c.index;h!==null&&l.version<h.version&&o(c)}else o(c);return a.get(c)}}}function q0(n,e,t){let i,r,a;this.setMode=function(s){i=s},this.setIndex=function(s){r=s.type,a=s.bytesPerElement},this.render=function(s,o){n.drawElements(i,o,r,s*a),t.update(o,i,1)},this.renderInstances=function(s,o,c){c!==0&&(n.drawElementsInstanced(i,o,r,s*a,c),t.update(o,i,c))},this.renderMultiDraw=function(s,o,c){if(c===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,o,0,r,s,0,c);let l=0;for(let h=0;h<c;h++)l+=o[h];t.update(l,i,1)}}function j0(n){let e={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:{geometries:0,textures:0},render:e,programs:null,autoReset:!0,reset:function(){e.calls=0,e.triangles=0,e.points=0,e.lines=0},update:function(t,i,r){switch(e.calls++,i){case n.TRIANGLES:e.triangles+=r*(t/3);break;case n.LINES:e.lines+=r*(t/2);break;case n.LINE_STRIP:e.lines+=r*(t-1);break;case n.LINE_LOOP:e.lines+=r*t;break;case n.POINTS:e.points+=r*t;break;default:Oe("WebGLInfo: Unknown draw mode:",i)}}}}function Y0(n,e,t){let i=new WeakMap,r=new ft;return{update:function(a,s,o){let c=a.morphTargetInfluences,l=s.morphAttributes.position||s.morphAttributes.normal||s.morphAttributes.color,h=l!==void 0?l.length:0,u=i.get(s);if(u===void 0||u.count!==h){let P=function(){y.dispose(),i.delete(s),s.removeEventListener("dispose",P)};u!==void 0&&u.texture.dispose();let p=s.morphAttributes.position!==void 0,d=s.morphAttributes.normal!==void 0,v=s.morphAttributes.color!==void 0,f=s.morphAttributes.position||[],b=s.morphAttributes.normal||[],m=s.morphAttributes.color||[],g=0;p===!0&&(g=1),d===!0&&(g=2),v===!0&&(g=3);let _=s.attributes.position.count*g,M=1;_>e.maxTextureSize&&(M=Math.ceil(_/e.maxTextureSize),_=e.maxTextureSize);let S=new Float32Array(_*M*4*h),y=new Ps(S,_,M,h);y.type=Wn,y.needsUpdate=!0;let w=4*g;for(let R=0;R<h;R++){let T=f[R],O=b[R],x=m[R],D=_*M*4*R;for(let N=0;N<T.count;N++){let C=N*w;p===!0&&(r.fromBufferAttribute(T,N),S[D+C+0]=r.x,S[D+C+1]=r.y,S[D+C+2]=r.z,S[D+C+3]=0),d===!0&&(r.fromBufferAttribute(O,N),S[D+C+4]=r.x,S[D+C+5]=r.y,S[D+C+6]=r.z,S[D+C+7]=0),v===!0&&(r.fromBufferAttribute(x,N),S[D+C+8]=r.x,S[D+C+9]=r.y,S[D+C+10]=r.z,S[D+C+11]=x.itemSize===4?r.w:1)}}u={count:h,texture:y,size:new de(_,M)},i.set(s,u),s.addEventListener("dispose",P)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)o.getUniforms().setValue(n,"morphTexture",a.morphTexture,t);else{let p=0;for(let v=0;v<c.length;v++)p+=c[v];let d=s.morphTargetsRelative?1:1-p;o.getUniforms().setValue(n,"morphTargetBaseInfluence",d),o.getUniforms().setValue(n,"morphTargetInfluences",c)}o.getUniforms().setValue(n,"morphTargetsTexture",u.texture,t),o.getUniforms().setValue(n,"morphTargetsTextureSize",u.size)}}}function $0(n,e,t,i,r){let a=new WeakMap;function s(o){let c=o.target;c.removeEventListener("dispose",s),i.releaseStatesOfObject(c),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:function(o){let c=r.render.frame,l=o.geometry,h=e.get(o,l);if(a.get(h)!==c&&(e.update(h),a.set(h,c)),o.isInstancedMesh&&(o.hasEventListener("dispose",s)===!1&&o.addEventListener("dispose",s),a.get(o)!==c&&(t.update(o.instanceMatrix,n.ARRAY_BUFFER),o.instanceColor!==null&&t.update(o.instanceColor,n.ARRAY_BUFFER),a.set(o,c))),o.isSkinnedMesh){let u=o.skeleton;a.get(u)!==c&&(u.update(),a.set(u,c))}return h},dispose:function(){a=new WeakMap}}}var Z0={[Vh]:"LINEAR_TONE_MAPPING",[Wh]:"REINHARD_TONE_MAPPING",[Xh]:"CINEON_TONE_MAPPING",[Xa]:"ACES_FILMIC_TONE_MAPPING",[jh]:"AGX_TONE_MAPPING",[Yh]:"NEUTRAL_TONE_MAPPING",[qh]:"CUSTOM_TONE_MAPPING"};function J0(n,e,t,i,r,a){let s=new Rn(e,t,{type:n,depthBuffer:r,stencilBuffer:a,samples:i?4:0,depthTexture:r?new Xi(e,t):void 0}),o=new Rn(e,t,{type:wi,depthBuffer:!1,stencilBuffer:!1}),c=new ct;c.setAttribute("position",new Re([-1,3,0,-1,-1,0,3,-1,0],3)),c.setAttribute("uv",new Re([0,2,0,0,2,0],2));let l=new bl({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),h=new Rt(c,l),u=new Yi(-1,1,1,-1,0,1),p,d=null,v=null,f=!1,b=null,m=[],g=!1;this.setSize=function(_,M){s.setSize(_,M),o.setSize(_,M);for(let S=0;S<m.length;S++){let y=m[S];y.setSize&&y.setSize(_,M)}},this.setEffects=function(_){m=_,g=m.length>0&&m[0].isRenderPass===!0;let M=s.width,S=s.height;for(let y=0;y<m.length;y++){let w=m[y];w.setSize&&w.setSize(M,S)}},this.begin=function(_,M){if(f||_.toneMapping===si&&m.length===0)return!1;if(b=M,M!==null){let S=M.width,y=M.height;s.width===S&&s.height===y||this.setSize(S,y)}return g===!1&&_.setRenderTarget(s),p=_.toneMapping,_.toneMapping=si,!0},this.hasRenderPass=function(){return g},this.end=function(_,M){_.toneMapping=p,f=!0;let S=s,y=o;for(let w=0;w<m.length;w++){let P=m[w];if(P.enabled!==!1&&(P.render(_,y,S,M),P.needsSwap!==!1)){let R=S;S=y,y=R}}if(d!==_.outputColorSpace||v!==_.toneMapping){d=_.outputColorSpace,v=_.toneMapping,l.defines={},nt.getTransfer(d)===dt&&(l.defines.SRGB_TRANSFER="");let w=Z0[v];w&&(l.defines[w]=""),l.needsUpdate=!0}l.uniforms.tDiffuse.value=S.texture,_.setRenderTarget(b),_.render(h,u),b=null,f=!1},this.isCompositing=function(){return f},this.dispose=function(){s.depthTexture&&s.depthTexture.dispose(),s.dispose(),o.dispose(),c.dispose(),l.dispose()}}var lm=new xn,Zu=new Xi(1,1),cm=new Ps,hm=new ol,um=new Os,Vf=[],Wf=[],Xf=new Float32Array(16),qf=new Float32Array(9),jf=new Float32Array(4);function Qa(n,e,t){let i=n[0];if(i<=0||i>0)return n;let r=e*t,a=Vf[r];if(a===void 0&&(a=new Float32Array(r),Vf[r]=a),e!==0){i.toArray(a,0);for(let s=1,o=0;s!==e;++s)o+=t,n[s].toArray(a,o)}return a}function Xt(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function qt(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function ac(n,e){let t=Wf[e];t===void 0&&(t=new Int32Array(e),Wf[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function K0(n,e){let t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function Q0(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Xt(t,e))return;n.uniform2fv(this.addr,e),qt(t,e)}}function ev(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)t[0]===e.r&&t[1]===e.g&&t[2]===e.b||(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Xt(t,e))return;n.uniform3fv(this.addr,e),qt(t,e)}}function tv(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Xt(t,e))return;n.uniform4fv(this.addr,e),qt(t,e)}}function nv(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Xt(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),qt(t,e)}else{if(Xt(t,i))return;jf.set(i),n.uniformMatrix2fv(this.addr,!1,jf),qt(t,i)}}function iv(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Xt(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),qt(t,e)}else{if(Xt(t,i))return;qf.set(i),n.uniformMatrix3fv(this.addr,!1,qf),qt(t,i)}}function rv(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Xt(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),qt(t,e)}else{if(Xt(t,i))return;Xf.set(i),n.uniformMatrix4fv(this.addr,!1,Xf),qt(t,i)}}function av(n,e){let t=this.cache;t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function sv(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Xt(t,e))return;n.uniform2iv(this.addr,e),qt(t,e)}}function ov(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Xt(t,e))return;n.uniform3iv(this.addr,e),qt(t,e)}}function lv(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Xt(t,e))return;n.uniform4iv(this.addr,e),qt(t,e)}}function cv(n,e){let t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function hv(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Xt(t,e))return;n.uniform2uiv(this.addr,e),qt(t,e)}}function uv(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Xt(t,e))return;n.uniform3uiv(this.addr,e),qt(t,e)}}function dv(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Xt(t,e))return;n.uniform4uiv(this.addr,e),qt(t,e)}}function pv(n,e,t){let i=this.cache,r=t.allocateTextureUnit(),a;i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),this.type===n.SAMPLER_2D_SHADOW?(Zu.compareFunction=t.isReversedDepthBuffer()?Ql:Kl,a=Zu):a=lm,t.setTexture2D(e||a,r)}function fv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture3D(e||hm,r)}function mv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTextureCube(e||um,r)}function gv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture2DArray(e||cm,r)}function vv(n,e){n.uniform1fv(this.addr,e)}function yv(n,e){let t=Qa(e,this.size,2);n.uniform2fv(this.addr,t)}function xv(n,e){let t=Qa(e,this.size,3);n.uniform3fv(this.addr,t)}function _v(n,e){let t=Qa(e,this.size,4);n.uniform4fv(this.addr,t)}function Mv(n,e){let t=Qa(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function bv(n,e){let t=Qa(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function Sv(n,e){let t=Qa(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function wv(n,e){n.uniform1iv(this.addr,e)}function Ev(n,e){n.uniform2iv(this.addr,e)}function Tv(n,e){n.uniform3iv(this.addr,e)}function Av(n,e){n.uniform4iv(this.addr,e)}function Cv(n,e){n.uniform1uiv(this.addr,e)}function Rv(n,e){n.uniform2uiv(this.addr,e)}function Pv(n,e){n.uniform3uiv(this.addr,e)}function Iv(n,e){n.uniform4uiv(this.addr,e)}function Lv(n,e,t){let i=this.cache,r=e.length,a=ac(t,r),s;Xt(i,a)||(n.uniform1iv(this.addr,a),qt(i,a)),s=this.type===n.SAMPLER_2D_SHADOW?Zu:lm;for(let o=0;o!==r;++o)t.setTexture2D(e[o]||s,a[o])}function Dv(n,e,t){let i=this.cache,r=e.length,a=ac(t,r);Xt(i,a)||(n.uniform1iv(this.addr,a),qt(i,a));for(let s=0;s!==r;++s)t.setTexture3D(e[s]||hm,a[s])}function Nv(n,e,t){let i=this.cache,r=e.length,a=ac(t,r);Xt(i,a)||(n.uniform1iv(this.addr,a),qt(i,a));for(let s=0;s!==r;++s)t.setTextureCube(e[s]||um,a[s])}function Uv(n,e,t){let i=this.cache,r=e.length,a=ac(t,r);Xt(i,a)||(n.uniform1iv(this.addr,a),qt(i,a));for(let s=0;s!==r;++s)t.setTexture2DArray(e[s]||cm,a[s])}var Ju=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=(function(r){switch(r){case 5126:return K0;case 35664:return Q0;case 35665:return ev;case 35666:return tv;case 35674:return nv;case 35675:return iv;case 35676:return rv;case 5124:case 35670:return av;case 35667:case 35671:return sv;case 35668:case 35672:return ov;case 35669:case 35673:return lv;case 5125:return cv;case 36294:return hv;case 36295:return uv;case 36296:return dv;case 35678:case 36198:case 36298:case 36306:case 35682:return pv;case 35679:case 36299:case 36307:return fv;case 35680:case 36300:case 36308:case 36293:return mv;case 36289:case 36303:case 36311:case 36292:return gv}})(t.type)}},Ku=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=(function(r){switch(r){case 5126:return vv;case 35664:return yv;case 35665:return xv;case 35666:return _v;case 35674:return Mv;case 35675:return bv;case 35676:return Sv;case 5124:case 35670:return wv;case 35667:case 35671:return Ev;case 35668:case 35672:return Tv;case 35669:case 35673:return Av;case 5125:return Cv;case 36294:return Rv;case 36295:return Pv;case 36296:return Iv;case 35678:case 36198:case 36298:case 36306:case 35682:return Lv;case 35679:case 36299:case 36307:return Dv;case 35680:case 36300:case 36308:case 36293:return Nv;case 36289:case 36303:case 36311:case 36292:return Uv}})(t.type)}},Qu=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){let r=this.seq;for(let a=0,s=r.length;a!==s;++a){let o=r[a];o.setValue(e,t[o.id],i)}}},Yu=/(\w+)(\])?(\[|\.)?/g;function Yf(n,e){n.seq.push(e),n.map[e.id]=e}function Ov(n,e,t){let i=n.name,r=i.length;for(Yu.lastIndex=0;;){let a=Yu.exec(i),s=Yu.lastIndex,o=a[1],c=a[2]==="]",l=a[3];if(c&&(o|=0),l===void 0||l==="["&&s+2===r){Yf(t,l===void 0?new Ju(o,n,e):new Ku(o,n,e));break}{let h=t.map[o];h===void 0&&(h=new Qu(o),Yf(t,h)),t=h}}}var Ka=class{constructor(e,t){this.seq=[],this.map={};let i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let o=e.getActiveUniform(t,s);Ov(o,e.getUniformLocation(t,o.name),this)}let r=[],a=[];for(let s of this.seq)s.type===e.SAMPLER_2D_SHADOW||s.type===e.SAMPLER_CUBE_SHADOW||s.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(s):a.push(s);r.length>0&&(this.seq=r.concat(a))}setValue(e,t,i,r){let a=this.map[t];a!==void 0&&a.setValue(e,i,r)}setOptional(e,t,i){let r=t[i];r!==void 0&&this.setValue(e,i,r)}static upload(e,t,i,r){for(let a=0,s=t.length;a!==s;++a){let o=t[a],c=i[o.id];c.needsUpdate!==!1&&o.setValue(e,c.value,r)}}static seqWithValue(e,t){let i=[];for(let r=0,a=e.length;r!==a;++r){let s=e[r];s.id in t&&i.push(s)}return i}};function $f(n,e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}var Fv=0,Zf=new Ve;function Jf(n,e,t){let i=n.getShaderParameter(e,n.COMPILE_STATUS),r=(n.getShaderInfoLog(e)||"").trim();if(i&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let s=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+(function(o,c){let l=o.split(`
`),h=[],u=Math.max(c-6,0),p=Math.min(c+6,l.length);for(let d=u;d<p;d++){let v=d+1;h.push(`${v===c?">":" "} ${v}: ${l[d]}`)}return h.join(`
`)})(n.getShaderSource(e),s)}return r}function Bv(n,e){let t=(function(i){nt._getMatrix(Zf,nt.workingColorSpace,i);let r=`mat3( ${Zf.elements.map(a=>a.toFixed(4))} )`;switch(nt.getTransfer(i)){case Cs:return[r,"LinearTransferOETF"];case dt:return[r,"sRGBTransferOETF"];default:return Ne("WebGLProgram: Unsupported color space: ",i),[r,"LinearTransferOETF"]}})(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}var kv={[Vh]:"Linear",[Wh]:"Reinhard",[Xh]:"Cineon",[Xa]:"ACESFilmic",[jh]:"AgX",[Yh]:"Neutral",[qh]:"Custom"};function zv(n,e){let t=kv[e];return t===void 0?(Ne("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+n+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var tc=new F;function Gv(){return nt.getLuminanceCoefficients(tc),["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${tc.x.toFixed(4)}, ${tc.y.toFixed(4)}, ${tc.z.toFixed(4)} );`,"	return dot( weights, rgb );","}"].join(`
`)}function to(n){return n!==""}function Kf(n,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function Qf(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var Hv=/^[ \t]*#include +<([\w\d./]+)>/gm;function ed(n){return n.replace(Hv,Wv)}var Vv=new Map;function Wv(n,e){let t=Je[e];if(t===void 0){let i=Vv.get(e);if(i===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");t=Je[i],Ne('WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i)}return ed(t)}var Xv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function em(n){return n.replace(Xv,qv)}function qv(n,e,t,i){let r="";for(let a=parseInt(e);a<parseInt(t);a++)r+=i.replace(/\[\s*i\s*\]/g,"[ "+a+" ]").replace(/UNROLLED_LOOP_INDEX/g,a);return r}function tm(n){let e=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?e+=`
#define HIGH_PRECISION`:n.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}var jv={[qr]:"SHADOWMAP_TYPE_PCF",[Ha]:"SHADOWMAP_TYPE_VSM"},Yv={[qa]:"ENVMAP_TYPE_CUBE",[Yr]:"ENVMAP_TYPE_CUBE",[Js]:"ENVMAP_TYPE_CUBE_UV"},$v={[Yr]:"ENVMAP_MODE_REFRACTION"},Zv={[mf]:"ENVMAP_BLENDING_MULTIPLY",[gf]:"ENVMAP_BLENDING_MIX",[vf]:"ENVMAP_BLENDING_ADD"};function Jv(n,e,t,i){let r=n.getContext(),a=t.defines,s=t.vertexShader,o=t.fragmentShader,c=(function(O){return jv[O.shadowMapType]||"SHADOWMAP_TYPE_BASIC"})(t),l=(function(O){return O.envMap===!1?"ENVMAP_TYPE_CUBE":Yv[O.envMapMode]||"ENVMAP_TYPE_CUBE"})(t),h=(function(O){return O.envMap===!1?"ENVMAP_MODE_REFLECTION":$v[O.envMapMode]||"ENVMAP_MODE_REFLECTION"})(t),u=(function(O){return O.envMap===!1?"ENVMAP_BLENDING_NONE":Zv[O.combine]||"ENVMAP_BLENDING_NONE"})(t),p=(function(O){let x=O.envMapCubeUVHeight;if(x===null)return null;let D=Math.log2(x)-2,N=1/x;return{texelWidth:1/(3*Math.max(Math.pow(2,D),112)),texelHeight:N,maxMip:D}})(t),d=(function(O){return[O.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",O.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(to).join(`
`)})(t),v=(function(O){let x=[];for(let D in O){let N=O[D];N!==!1&&x.push("#define "+D+" "+N)}return x.join(`
`)})(a),f=r.createProgram(),b,m,g=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(b=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,v].filter(to).join(`
`),b.length>0&&(b+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,v].filter(to).join(`
`),m.length>0&&(m+=`
`)):(b=[tm(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,v,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(to).join(`
`),m=[tm(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,v,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",p?"#define CUBEUV_TEXEL_WIDTH "+p.texelWidth:"",p?"#define CUBEUV_TEXEL_HEIGHT "+p.texelHeight:"",p?"#define CUBEUV_MAX_MIP "+p.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.numLightProbeGrids>0?"#define USE_LIGHT_PROBES_GRID":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==si?"#define TONE_MAPPING":"",t.toneMapping!==si?Je.tonemapping_pars_fragment:"",t.toneMapping!==si?zv("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Je.colorspace_pars_fragment,Bv("linearToOutputTexel",t.outputColorSpace),Gv(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(to).join(`
`)),s=ed(s),s=Kf(s,t),s=Qf(s,t),o=ed(o),o=Kf(o,t),o=Qf(o,t),s=em(s),o=em(o),t.isRawShaderMaterial!==!0&&(g=`#version 300 es
`,b=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+b,m=["#define varying in",t.glslVersion===Du?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Du?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let _=g+b+s,M=g+m+o,S=$f(r,r.VERTEX_SHADER,_),y=$f(r,r.FRAGMENT_SHADER,M);function w(O){if(n.debug.checkShaderErrors){let x=r.getProgramInfoLog(f)||"",D=r.getShaderInfoLog(S)||"",N=r.getShaderInfoLog(y)||"",C=x.trim(),L=D.trim(),U=N.trim(),X=!0,Z=!0;if(r.getProgramParameter(f,r.LINK_STATUS)===!1)if(X=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(r,f,S,y);else{let V=Jf(r,S,"vertex"),$=Jf(r,y,"fragment");Oe("WebGLProgram: Shader Error "+r.getError()+" - VALIDATE_STATUS "+r.getProgramParameter(f,r.VALIDATE_STATUS)+`

Material Name: `+O.name+`
Material Type: `+O.type+`

Program Info Log: `+C+`
`+V+`
`+$)}else C!==""?Ne("WebGLProgram: Program Info Log:",C):L!==""&&U!==""||(Z=!1);Z&&(O.diagnostics={runnable:X,programLog:C,vertexShader:{log:L,prefix:b},fragmentShader:{log:U,prefix:m}})}r.deleteShader(S),r.deleteShader(y),P=new Ka(r,f),R=(function(x,D){let N={},C=x.getProgramParameter(D,x.ACTIVE_ATTRIBUTES);for(let L=0;L<C;L++){let U=x.getActiveAttrib(D,L),X=U.name,Z=1;U.type===x.FLOAT_MAT2&&(Z=2),U.type===x.FLOAT_MAT3&&(Z=3),U.type===x.FLOAT_MAT4&&(Z=4),N[X]={type:U.type,location:x.getAttribLocation(D,X),locationSize:Z}}return N})(r,f)}let P,R;r.attachShader(f,S),r.attachShader(f,y),t.index0AttributeName!==void 0?r.bindAttribLocation(f,0,t.index0AttributeName):t.hasPositionAttribute===!0&&r.bindAttribLocation(f,0,"position"),r.linkProgram(f),this.getUniforms=function(){return P===void 0&&w(this),P},this.getAttributes=function(){return R===void 0&&w(this),R};let T=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=r.getProgramParameter(f,37297)),T},this.destroy=function(){i.releaseStatesOfProgram(this),r.deleteProgram(f),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=Fv++,this.cacheKey=e,this.usedTimes=1,this.program=f,this.vertexShader=S,this.fragmentShader=y,this}var Kv=0,td=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,i){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(i)===!1&&(r.add(i),i.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){let t=this.shaderCache,i=t.get(e);return i===void 0&&(i=new nd(e),t.set(e,i)),i}},nd=class{constructor(e){this.id=Kv++,this.code=e,this.usedTimes=0}};function Qv(n,e,t,i,r,a){let s=new Na,o=new td,c=new Set,l=[],h=new Map,u=i.logarithmicDepthBuffer,p=i.precision,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function v(f){return c.add(f),f===0?"uv":`uv${f}`}return{getParameters:function(f,b,m,g,_,M){let S=g.fog,y=_.geometry,w=f.isMeshStandardMaterial||f.isMeshLambertMaterial||f.isMeshPhongMaterial?g.environment:null,P=f.isMeshStandardMaterial||f.isMeshLambertMaterial&&!f.envMap||f.isMeshPhongMaterial&&!f.envMap,R=e.get(f.envMap||w,P),T=R&&R.mapping===Js?R.image.height:null,O=d[f.type];f.precision!==null&&(p=i.getMaxPrecision(f.precision),p!==f.precision&&Ne("WebGLProgram.getParameters:",f.precision,"not supported, using",p,"instead."));let x=y.morphAttributes.position||y.morphAttributes.normal||y.morphAttributes.color,D=x!==void 0?x.length:0,N,C,L,U,X=0;if(y.morphAttributes.position!==void 0&&(X=1),y.morphAttributes.normal!==void 0&&(X=2),y.morphAttributes.color!==void 0&&(X=3),O){let $n=Ti[O];N=$n.vertexShader,C=$n.fragmentShader}else{N=f.vertexShader,C=f.fragmentShader;let $n=o.getVertexShaderStage(f),Ir=o.getFragmentShaderStage(f);o.update(f,$n,Ir),L=$n.id,U=Ir.id}let Z=n.getRenderTarget(),V=n.state.buffers.depth.getReversed(),$=_.isInstancedMesh===!0,H=_.isBatchedMesh===!0,W=!!f.map,J=!!f.matcap,ee=!!R,oe=!!f.aoMap,fe=!!f.lightMap,re=!!f.bumpMap&&f.wireframe===!1,G=!!f.normalMap,I=!!f.displacementMap,z=!!f.emissiveMap,Y=!!f.metalnessMap,A=!!f.roughnessMap,j=f.anisotropy>0,q=f.clearcoat>0,B=f.dispersion>0,te=f.iridescence>0,ae=f.sheen>0,se=f.transmission>0,pe=j&&!!f.anisotropyMap,Ee=q&&!!f.clearcoatMap,Te=q&&!!f.clearcoatNormalMap,xe=q&&!!f.clearcoatRoughnessMap,Ue=te&&!!f.iridescenceMap,ue=te&&!!f.iridescenceThicknessMap,ge=ae&&!!f.sheenColorMap,me=ae&&!!f.sheenRoughnessMap,Se=!!f.specularMap,vt=!!f.specularColorMap,ut=!!f.specularIntensityMap,Ut=se&&!!f.transmissionMap,fn=se&&!!f.thicknessMap,De=!!f.gradientMap,pt=!!f.alphaMap,Ke=f.alphaTest>0,Jt=!!f.alphaHash,yt=!!f.extensions,Vt=si;f.toneMapped&&(Z!==null&&Z.isXRRenderTarget!==!0||(Vt=n.toneMapping));let Pt={shaderID:O,shaderType:f.type,shaderName:f.name,vertexShader:N,fragmentShader:C,defines:f.defines,customVertexShaderID:L,customFragmentShaderID:U,isRawShaderMaterial:f.isRawShaderMaterial===!0,glslVersion:f.glslVersion,precision:p,batching:H,batchingColor:H&&_._colorsTexture!==null,instancing:$,instancingColor:$&&_.instanceColor!==null,instancingMorph:$&&_.morphTexture!==null,outputColorSpace:Z===null?n.outputColorSpace:Z.isXRRenderTarget===!0?Z.texture.colorSpace:nt.workingColorSpace,alphaToCoverage:!!f.alphaToCoverage,map:W,matcap:J,envMap:ee,envMapMode:ee&&R.mapping,envMapCubeUVHeight:T,aoMap:oe,lightMap:fe,bumpMap:re,normalMap:G,displacementMap:I,emissiveMap:z,normalMapObjectSpace:G&&f.normalMapType===Mf,normalMapTangentSpace:G&&f.normalMapType===Lu,packedNormalMap:G&&f.normalMapType===Lu&&(kn=f.normalMap.format,kn===Zr||kn===Zl||kn===Jl),metalnessMap:Y,roughnessMap:A,anisotropy:j,anisotropyMap:pe,clearcoat:q,clearcoatMap:Ee,clearcoatNormalMap:Te,clearcoatRoughnessMap:xe,dispersion:B,iridescence:te,iridescenceMap:Ue,iridescenceThicknessMap:ue,sheen:ae,sheenColorMap:ge,sheenRoughnessMap:me,specularMap:Se,specularColorMap:vt,specularIntensityMap:ut,transmission:se,transmissionMap:Ut,thicknessMap:fn,gradientMap:De,opaque:f.transparent===!1&&f.blending===jr&&f.alphaToCoverage===!1,alphaMap:pt,alphaTest:Ke,alphaHash:Jt,combine:f.combine,mapUv:W&&v(f.map.channel),aoMapUv:oe&&v(f.aoMap.channel),lightMapUv:fe&&v(f.lightMap.channel),bumpMapUv:re&&v(f.bumpMap.channel),normalMapUv:G&&v(f.normalMap.channel),displacementMapUv:I&&v(f.displacementMap.channel),emissiveMapUv:z&&v(f.emissiveMap.channel),metalnessMapUv:Y&&v(f.metalnessMap.channel),roughnessMapUv:A&&v(f.roughnessMap.channel),anisotropyMapUv:pe&&v(f.anisotropyMap.channel),clearcoatMapUv:Ee&&v(f.clearcoatMap.channel),clearcoatNormalMapUv:Te&&v(f.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:xe&&v(f.clearcoatRoughnessMap.channel),iridescenceMapUv:Ue&&v(f.iridescenceMap.channel),iridescenceThicknessMapUv:ue&&v(f.iridescenceThicknessMap.channel),sheenColorMapUv:ge&&v(f.sheenColorMap.channel),sheenRoughnessMapUv:me&&v(f.sheenRoughnessMap.channel),specularMapUv:Se&&v(f.specularMap.channel),specularColorMapUv:vt&&v(f.specularColorMap.channel),specularIntensityMapUv:ut&&v(f.specularIntensityMap.channel),transmissionMapUv:Ut&&v(f.transmissionMap.channel),thicknessMapUv:fn&&v(f.thicknessMap.channel),alphaMapUv:pt&&v(f.alphaMap.channel),vertexTangents:!!y.attributes.tangent&&(G||j),vertexNormals:!!y.attributes.normal,vertexColors:f.vertexColors,vertexAlphas:f.vertexColors===!0&&!!y.attributes.color&&y.attributes.color.itemSize===4,pointsUvs:_.isPoints===!0&&!!y.attributes.uv&&(W||pt),fog:!!S,useFog:f.fog===!0,fogExp2:!!S&&S.isFogExp2,flatShading:f.wireframe===!1&&(f.flatShading===!0||y.attributes.normal===void 0&&G===!1&&(f.isMeshLambertMaterial||f.isMeshPhongMaterial||f.isMeshStandardMaterial||f.isMeshPhysicalMaterial)),sizeAttenuation:f.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:V,skinning:_.isSkinnedMesh===!0,hasPositionAttribute:y.attributes.position!==void 0,morphTargets:y.morphAttributes.position!==void 0,morphNormals:y.morphAttributes.normal!==void 0,morphColors:y.morphAttributes.color!==void 0,morphTargetsCount:D,morphTextureStride:X,numDirLights:b.directional.length,numPointLights:b.point.length,numSpotLights:b.spot.length,numSpotLightMaps:b.spotLightMap.length,numRectAreaLights:b.rectArea.length,numHemiLights:b.hemi.length,numDirLightShadows:b.directionalShadowMap.length,numPointLightShadows:b.pointShadowMap.length,numSpotLightShadows:b.spotShadowMap.length,numSpotLightShadowsWithMaps:b.numSpotLightShadowsWithMaps,numLightProbes:b.numLightProbes,numLightProbeGrids:M.length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:f.dithering,shadowMapEnabled:n.shadowMap.enabled&&m.length>0,shadowMapType:n.shadowMap.type,toneMapping:Vt,decodeVideoTexture:W&&f.map.isVideoTexture===!0&&nt.getTransfer(f.map.colorSpace)===dt,decodeVideoTextureEmissive:z&&f.emissiveMap.isVideoTexture===!0&&nt.getTransfer(f.emissiveMap.colorSpace)===dt,premultipliedAlpha:f.premultipliedAlpha,doubleSided:f.side===bi,flipSided:f.side===cn,useDepthPacking:f.depthPacking>=0,depthPacking:f.depthPacking||0,index0AttributeName:f.index0AttributeName,extensionClipCullDistance:yt&&f.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(yt&&f.extensions.multiDraw===!0||H)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:f.customProgramCacheKey()};var kn;return Pt.vertexUv1s=c.has(1),Pt.vertexUv2s=c.has(2),Pt.vertexUv3s=c.has(3),c.clear(),Pt},getProgramCacheKey:function(f){let b=[];if(f.shaderID?b.push(f.shaderID):(b.push(f.customVertexShaderID),b.push(f.customFragmentShaderID)),f.defines!==void 0)for(let m in f.defines)b.push(m),b.push(f.defines[m]);return f.isRawShaderMaterial===!1&&((function(m,g){m.push(g.precision),m.push(g.outputColorSpace),m.push(g.envMapMode),m.push(g.envMapCubeUVHeight),m.push(g.mapUv),m.push(g.alphaMapUv),m.push(g.lightMapUv),m.push(g.aoMapUv),m.push(g.bumpMapUv),m.push(g.normalMapUv),m.push(g.displacementMapUv),m.push(g.emissiveMapUv),m.push(g.metalnessMapUv),m.push(g.roughnessMapUv),m.push(g.anisotropyMapUv),m.push(g.clearcoatMapUv),m.push(g.clearcoatNormalMapUv),m.push(g.clearcoatRoughnessMapUv),m.push(g.iridescenceMapUv),m.push(g.iridescenceThicknessMapUv),m.push(g.sheenColorMapUv),m.push(g.sheenRoughnessMapUv),m.push(g.specularMapUv),m.push(g.specularColorMapUv),m.push(g.specularIntensityMapUv),m.push(g.transmissionMapUv),m.push(g.thicknessMapUv),m.push(g.combine),m.push(g.fogExp2),m.push(g.sizeAttenuation),m.push(g.morphTargetsCount),m.push(g.morphAttributeCount),m.push(g.numDirLights),m.push(g.numPointLights),m.push(g.numSpotLights),m.push(g.numSpotLightMaps),m.push(g.numHemiLights),m.push(g.numRectAreaLights),m.push(g.numDirLightShadows),m.push(g.numPointLightShadows),m.push(g.numSpotLightShadows),m.push(g.numSpotLightShadowsWithMaps),m.push(g.numLightProbes),m.push(g.shadowMapType),m.push(g.toneMapping),m.push(g.numClippingPlanes),m.push(g.numClipIntersection),m.push(g.depthPacking)})(b,f),(function(m,g){s.disableAll(),g.instancing&&s.enable(0),g.instancingColor&&s.enable(1),g.instancingMorph&&s.enable(2),g.matcap&&s.enable(3),g.envMap&&s.enable(4),g.normalMapObjectSpace&&s.enable(5),g.normalMapTangentSpace&&s.enable(6),g.clearcoat&&s.enable(7),g.iridescence&&s.enable(8),g.alphaTest&&s.enable(9),g.vertexColors&&s.enable(10),g.vertexAlphas&&s.enable(11),g.vertexUv1s&&s.enable(12),g.vertexUv2s&&s.enable(13),g.vertexUv3s&&s.enable(14),g.vertexTangents&&s.enable(15),g.anisotropy&&s.enable(16),g.alphaHash&&s.enable(17),g.batching&&s.enable(18),g.dispersion&&s.enable(19),g.batchingColor&&s.enable(20),g.gradientMap&&s.enable(21),g.packedNormalMap&&s.enable(22),g.vertexNormals&&s.enable(23),m.push(s.mask),s.disableAll(),g.fog&&s.enable(0),g.useFog&&s.enable(1),g.flatShading&&s.enable(2),g.logarithmicDepthBuffer&&s.enable(3),g.reversedDepthBuffer&&s.enable(4),g.skinning&&s.enable(5),g.morphTargets&&s.enable(6),g.morphNormals&&s.enable(7),g.morphColors&&s.enable(8),g.premultipliedAlpha&&s.enable(9),g.shadowMapEnabled&&s.enable(10),g.doubleSided&&s.enable(11),g.flipSided&&s.enable(12),g.useDepthPacking&&s.enable(13),g.dithering&&s.enable(14),g.transmission&&s.enable(15),g.sheen&&s.enable(16),g.opaque&&s.enable(17),g.pointsUvs&&s.enable(18),g.decodeVideoTexture&&s.enable(19),g.decodeVideoTextureEmissive&&s.enable(20),g.alphaToCoverage&&s.enable(21),g.numLightProbeGrids>0&&s.enable(22),g.hasPositionAttribute&&s.enable(23),m.push(s.mask)})(b,f),b.push(n.outputColorSpace)),b.push(f.customProgramCacheKey),b.join()},getUniforms:function(f){let b=d[f.type],m;if(b){let g=Ti[b];m=Of.clone(g.uniforms)}else m=f.uniforms;return m},acquireProgram:function(f,b){let m=h.get(b);return m!==void 0?++m.usedTimes:(m=new Jv(n,b,f,r),l.push(m),h.set(b,m)),m},releaseProgram:function(f){if(--f.usedTimes===0){let b=l.indexOf(f);l[b]=l[l.length-1],l.pop(),h.delete(f.cacheKey),f.destroy()}},releaseShaderCache:function(f){o.remove(f)},programs:l,dispose:function(){o.dispose()}}}function e1(){let n=new WeakMap;return{has:function(e){return n.has(e)},get:function(e){let t=n.get(e);return t===void 0&&(t={},n.set(e,t)),t},remove:function(e){n.delete(e)},update:function(e,t,i){n.get(e)[t]=i},dispose:function(){n=new WeakMap}}}function t1(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.materialVariant!==e.materialVariant?n.materialVariant-e.materialVariant:n.z!==e.z?n.z-e.z:n.id-e.id}function nm(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function im(){let n=[],e=0,t=[],i=[],r=[];function a(o){let c=0;return o.isInstancedMesh&&(c+=2),o.isSkinnedMesh&&(c+=1),c}function s(o,c,l,h,u,p){let d=n[e];return d===void 0?(d={id:o.id,object:o,geometry:c,material:l,materialVariant:a(o),groupOrder:h,renderOrder:o.renderOrder,z:u,group:p},n[e]=d):(d.id=o.id,d.object=o,d.geometry=c,d.material=l,d.materialVariant=a(o),d.groupOrder=h,d.renderOrder=o.renderOrder,d.z=u,d.group=p),e++,d}return{opaque:t,transmissive:i,transparent:r,init:function(){e=0,t.length=0,i.length=0,r.length=0},push:function(o,c,l,h,u,p){let d=s(o,c,l,h,u,p);l.transmission>0?i.push(d):l.transparent===!0?r.push(d):t.push(d)},unshift:function(o,c,l,h,u,p){let d=s(o,c,l,h,u,p);l.transmission>0?i.unshift(d):l.transparent===!0?r.unshift(d):t.unshift(d)},finish:function(){for(let o=e,c=n.length;o<c;o++){let l=n[o];if(l.id===null)break;l.id=null,l.object=null,l.geometry=null,l.material=null,l.group=null}},sort:function(o,c,l){t.length>1&&t.sort(o||t1),i.length>1&&i.sort(c||nm),r.length>1&&r.sort(c||nm),l&&(t.reverse(),i.reverse(),r.reverse())}}}function n1(){let n=new WeakMap;return{get:function(e,t){let i=n.get(e),r;return i===void 0?(r=new im,n.set(e,[r])):t>=i.length?(r=new im,i.push(r)):r=i[t],r},dispose:function(){n=new WeakMap}}}function i1(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new F,color:new be};break;case"SpotLight":t={position:new F,direction:new F,color:new be,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new F,color:new be,distance:0,decay:0};break;case"HemisphereLight":t={direction:new F,skyColor:new be,groundColor:new be};break;case"RectAreaLight":t={color:new be,position:new F,halfWidth:new F,halfHeight:new F}}return n[e.id]=t,t}}}var r1=0;function a1(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function s1(n){let e=new i1,t=(function(){let o={};return{get:function(c){if(o[c.id]!==void 0)return o[c.id];let l;switch(c.type){case"DirectionalLight":case"SpotLight":l={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new de};break;case"PointLight":l={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new de,shadowCameraNear:1,shadowCameraFar:1e3}}return o[c.id]=l,l}}})(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let o=0;o<9;o++)i.probe.push(new F);let r=new F,a=new Be,s=new Be;return{setup:function(o){let c=0,l=0,h=0;for(let w=0;w<9;w++)i.probe[w].set(0,0,0);let u=0,p=0,d=0,v=0,f=0,b=0,m=0,g=0,_=0,M=0,S=0;o.sort(a1);for(let w=0,P=o.length;w<P;w++){let R=o[w],T=R.color,O=R.intensity,x=R.distance,D=null;if(R.shadow&&R.shadow.map&&(D=R.shadow.map.texture.format===Zr?R.shadow.map.texture:R.shadow.map.depthTexture||R.shadow.map.texture),R.isAmbientLight)c+=T.r*O,l+=T.g*O,h+=T.b*O;else if(R.isLightProbe){for(let N=0;N<9;N++)i.probe[N].addScaledVector(R.sh.coefficients[N],O);S++}else if(R.isDirectionalLight){let N=e.get(R);if(N.color.copy(R.color).multiplyScalar(R.intensity),R.castShadow){let C=R.shadow,L=t.get(R);L.shadowIntensity=C.intensity,L.shadowBias=C.bias,L.shadowNormalBias=C.normalBias,L.shadowRadius=C.radius,L.shadowMapSize=C.mapSize,i.directionalShadow[u]=L,i.directionalShadowMap[u]=D,i.directionalShadowMatrix[u]=R.shadow.matrix,b++}i.directional[u]=N,u++}else if(R.isSpotLight){let N=e.get(R);N.position.setFromMatrixPosition(R.matrixWorld),N.color.copy(T).multiplyScalar(O),N.distance=x,N.coneCos=Math.cos(R.angle),N.penumbraCos=Math.cos(R.angle*(1-R.penumbra)),N.decay=R.decay,i.spot[d]=N;let C=R.shadow;if(R.map&&(i.spotLightMap[_]=R.map,_++,C.updateMatrices(R),R.castShadow&&M++),i.spotLightMatrix[d]=C.matrix,R.castShadow){let L=t.get(R);L.shadowIntensity=C.intensity,L.shadowBias=C.bias,L.shadowNormalBias=C.normalBias,L.shadowRadius=C.radius,L.shadowMapSize=C.mapSize,i.spotShadow[d]=L,i.spotShadowMap[d]=D,g++}d++}else if(R.isRectAreaLight){let N=e.get(R);N.color.copy(T).multiplyScalar(O),N.halfWidth.set(.5*R.width,0,0),N.halfHeight.set(0,.5*R.height,0),i.rectArea[v]=N,v++}else if(R.isPointLight){let N=e.get(R);if(N.color.copy(R.color).multiplyScalar(R.intensity),N.distance=R.distance,N.decay=R.decay,R.castShadow){let C=R.shadow,L=t.get(R);L.shadowIntensity=C.intensity,L.shadowBias=C.bias,L.shadowNormalBias=C.normalBias,L.shadowRadius=C.radius,L.shadowMapSize=C.mapSize,L.shadowCameraNear=C.camera.near,L.shadowCameraFar=C.camera.far,i.pointShadow[p]=L,i.pointShadowMap[p]=D,i.pointShadowMatrix[p]=R.shadow.matrix,m++}i.point[p]=N,p++}else if(R.isHemisphereLight){let N=e.get(R);N.skyColor.copy(R.color).multiplyScalar(O),N.groundColor.copy(R.groundColor).multiplyScalar(O),i.hemi[f]=N,f++}}v>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=ye.LTC_FLOAT_1,i.rectAreaLTC2=ye.LTC_FLOAT_2):(i.rectAreaLTC1=ye.LTC_HALF_1,i.rectAreaLTC2=ye.LTC_HALF_2)),i.ambient[0]=c,i.ambient[1]=l,i.ambient[2]=h;let y=i.hash;y.directionalLength===u&&y.pointLength===p&&y.spotLength===d&&y.rectAreaLength===v&&y.hemiLength===f&&y.numDirectionalShadows===b&&y.numPointShadows===m&&y.numSpotShadows===g&&y.numSpotMaps===_&&y.numLightProbes===S||(i.directional.length=u,i.spot.length=d,i.rectArea.length=v,i.point.length=p,i.hemi.length=f,i.directionalShadow.length=b,i.directionalShadowMap.length=b,i.pointShadow.length=m,i.pointShadowMap.length=m,i.spotShadow.length=g,i.spotShadowMap.length=g,i.directionalShadowMatrix.length=b,i.pointShadowMatrix.length=m,i.spotLightMatrix.length=g+_-M,i.spotLightMap.length=_,i.numSpotLightShadowsWithMaps=M,i.numLightProbes=S,y.directionalLength=u,y.pointLength=p,y.spotLength=d,y.rectAreaLength=v,y.hemiLength=f,y.numDirectionalShadows=b,y.numPointShadows=m,y.numSpotShadows=g,y.numSpotMaps=_,y.numLightProbes=S,i.version=r1++)},setupView:function(o,c){let l=0,h=0,u=0,p=0,d=0,v=c.matrixWorldInverse;for(let f=0,b=o.length;f<b;f++){let m=o[f];if(m.isDirectionalLight){let g=i.directional[l];g.direction.setFromMatrixPosition(m.matrixWorld),r.setFromMatrixPosition(m.target.matrixWorld),g.direction.sub(r),g.direction.transformDirection(v),l++}else if(m.isSpotLight){let g=i.spot[u];g.position.setFromMatrixPosition(m.matrixWorld),g.position.applyMatrix4(v),g.direction.setFromMatrixPosition(m.matrixWorld),r.setFromMatrixPosition(m.target.matrixWorld),g.direction.sub(r),g.direction.transformDirection(v),u++}else if(m.isRectAreaLight){let g=i.rectArea[p];g.position.setFromMatrixPosition(m.matrixWorld),g.position.applyMatrix4(v),s.identity(),a.copy(m.matrixWorld),a.premultiply(v),s.extractRotation(a),g.halfWidth.set(.5*m.width,0,0),g.halfHeight.set(0,.5*m.height,0),g.halfWidth.applyMatrix4(s),g.halfHeight.applyMatrix4(s),p++}else if(m.isPointLight){let g=i.point[h];g.position.setFromMatrixPosition(m.matrixWorld),g.position.applyMatrix4(v),h++}else if(m.isHemisphereLight){let g=i.hemi[d];g.direction.setFromMatrixPosition(m.matrixWorld),g.direction.transformDirection(v),d++}}},state:i}}function rm(n){let e=new s1(n),t=[],i=[],r=[],a={lightsArray:t,shadowsArray:i,lightProbeGridArray:r,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:function(s){a.camera=s,t.length=0,i.length=0,r.length=0},state:a,setupLights:function(){e.setup(t)},setupLightsView:function(s){e.setupView(t,s)},pushLight:function(s){t.push(s)},pushShadow:function(s){i.push(s)},pushLightProbeGrid:function(s){r.push(s)}}}function o1(n){let e=new WeakMap;return{get:function(t,i=0){let r=e.get(t),a;return r===void 0?(a=new rm(n),e.set(t,[a])):i>=r.length?(a=new rm(n),r.push(a)):a=r[i],a},dispose:function(){e=new WeakMap}}}var l1=[new F(1,0,0),new F(-1,0,0),new F(0,1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1)],c1=[new F(0,-1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1),new F(0,-1,0),new F(0,-1,0)],am=new Be,no=new F,$u=new F;function h1(n,e,t){let i=new Wi,r=new de,a=new de,s=new ft,o=new Sl,c=new wl,l={},h=t.maxTextureSize,u={[Va]:cn,[cn]:Va,[bi]:bi},p=new gn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new de},radius:{value:4}},vertexShader:`void main() {
	gl_Position = vec4( position, 1.0 );
}`,fragmentShader:`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`}),d=p.clone();d.defines.HORIZONTAL_PASS=1;let v=new ct;v.setAttribute("position",new _n(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let f=new Rt(v,p),b=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=qr;let m=this.type;function g(y,w){let P=e.update(f);p.defines.VSM_SAMPLES!==y.blurSamples&&(p.defines.VSM_SAMPLES=y.blurSamples,d.defines.VSM_SAMPLES=y.blurSamples,p.needsUpdate=!0,d.needsUpdate=!0),y.mapPass===null&&(y.mapPass=new Rn(r.x,r.y,{format:Zr,type:wi})),p.uniforms.shadow_pass.value=y.map.depthTexture,p.uniforms.resolution.value=y.mapSize,p.uniforms.radius.value=y.radius,n.setRenderTarget(y.mapPass),n.clear(),n.renderBufferDirect(w,null,P,p,f,null),d.uniforms.shadow_pass.value=y.mapPass.texture,d.uniforms.resolution.value=y.mapSize,d.uniforms.radius.value=y.radius,n.setRenderTarget(y.map),n.clear(),n.renderBufferDirect(w,null,P,d,f,null)}function _(y,w,P,R){let T=null,O=P.isPointLight===!0?y.customDistanceMaterial:y.customDepthMaterial;if(O!==void 0)T=O;else if(T=P.isPointLight===!0?c:o,n.localClippingEnabled&&w.clipShadows===!0&&Array.isArray(w.clippingPlanes)&&w.clippingPlanes.length!==0||w.displacementMap&&w.displacementScale!==0||w.alphaMap&&w.alphaTest>0||w.map&&w.alphaTest>0||w.alphaToCoverage===!0){let x=T.uuid,D=w.uuid,N=l[x];N===void 0&&(N={},l[x]=N);let C=N[D];C===void 0&&(C=T.clone(),N[D]=C,w.addEventListener("dispose",S)),T=C}return T.visible=w.visible,T.wireframe=w.wireframe,T.side=R===Ha?w.shadowSide!==null?w.shadowSide:w.side:w.shadowSide!==null?w.shadowSide:u[w.side],T.alphaMap=w.alphaMap,T.alphaTest=w.alphaToCoverage===!0?.5:w.alphaTest,T.map=w.map,T.clipShadows=w.clipShadows,T.clippingPlanes=w.clippingPlanes,T.clipIntersection=w.clipIntersection,T.displacementMap=w.displacementMap,T.displacementScale=w.displacementScale,T.displacementBias=w.displacementBias,T.wireframeLinewidth=w.wireframeLinewidth,T.linewidth=w.linewidth,P.isPointLight===!0&&T.isMeshDistanceMaterial===!0&&(n.properties.get(T).light=P),T}function M(y,w,P,R,T){if(y.visible===!1)return;if(y.layers.test(w.layers)&&(y.isMesh||y.isLine||y.isPoints)&&(y.castShadow||y.receiveShadow&&T===Ha)&&(!y.frustumCulled||i.intersectsObject(y))){y.modelViewMatrix.multiplyMatrices(P.matrixWorldInverse,y.matrixWorld);let x=e.update(y),D=y.material;if(Array.isArray(D)){let N=x.groups;for(let C=0,L=N.length;C<L;C++){let U=N[C],X=D[U.materialIndex];if(X&&X.visible){let Z=_(y,X,R,T);y.onBeforeShadow(n,y,w,P,x,Z,U),n.renderBufferDirect(P,null,x,Z,y,U),y.onAfterShadow(n,y,w,P,x,Z,U)}}}else if(D.visible){let N=_(y,D,R,T);y.onBeforeShadow(n,y,w,P,x,N,null),n.renderBufferDirect(P,null,x,N,y,null),y.onAfterShadow(n,y,w,P,x,N,null)}}let O=y.children;for(let x=0,D=O.length;x<D;x++)M(O[x],w,P,R,T)}function S(y){y.target.removeEventListener("dispose",S);for(let w in l){let P=l[w],R=y.target.uuid;R in P&&(P[R].dispose(),delete P[R])}}this.render=function(y,w,P){if(b.enabled===!1||b.autoUpdate===!1&&b.needsUpdate===!1||y.length===0)return;this.type===jp&&(Ne("WebGLShadowMap: PCFSoftShadowMap has been deprecated. Using PCFShadowMap instead."),this.type=qr);let R=n.getRenderTarget(),T=n.getActiveCubeFace(),O=n.getActiveMipmapLevel(),x=n.state;x.setBlending(Si),x.buffers.depth.getReversed()===!0?x.buffers.color.setClear(0,0,0,0):x.buffers.color.setClear(1,1,1,1),x.buffers.depth.setTest(!0),x.setScissorTest(!1);let D=m!==this.type;D&&w.traverse(function(N){N.material&&(Array.isArray(N.material)?N.material.forEach(C=>C.needsUpdate=!0):N.material.needsUpdate=!0)});for(let N=0,C=y.length;N<C;N++){let L=y[N],U=L.shadow;if(U===void 0){Ne("WebGLShadowMap:",L,"has no shadow.");continue}if(U.autoUpdate===!1&&U.needsUpdate===!1)continue;r.copy(U.mapSize);let X=U.getFrameExtents();r.multiply(X),a.copy(U.mapSize),(r.x>h||r.y>h)&&(r.x>h&&(a.x=Math.floor(h/X.x),r.x=a.x*X.x,U.mapSize.x=a.x),r.y>h&&(a.y=Math.floor(h/X.y),r.y=a.y*X.y,U.mapSize.y=a.y));let Z=n.state.buffers.depth.getReversed();if(U.camera._reversedDepth=Z,U.map===null||D===!0){if(U.map!==null&&(U.map.depthTexture!==null&&(U.map.depthTexture.dispose(),U.map.depthTexture=null),U.map.dispose()),this.type===Ha){if(L.isPointLight){Ne("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}U.map=new Rn(r.x,r.y,{format:Zr,type:wi,minFilter:It,magFilter:It,generateMipmaps:!1}),U.map.texture.name=L.name+".shadowMap",U.map.depthTexture=new Xi(r.x,r.y,Wn),U.map.depthTexture.name=L.name+".shadowMapDepth",U.map.depthTexture.format=_r,U.map.depthTexture.compareFunction=null,U.map.depthTexture.minFilter=Hn,U.map.depthTexture.magFilter=Hn}else L.isPointLight?(U.map=new rc(r.x),U.map.depthTexture=new cl(r.x,$i)):(U.map=new Rn(r.x,r.y),U.map.depthTexture=new Xi(r.x,r.y,$i)),U.map.depthTexture.name=L.name+".shadowMap",U.map.depthTexture.format=_r,this.type===qr?(U.map.depthTexture.compareFunction=Z?Ql:Kl,U.map.depthTexture.minFilter=It,U.map.depthTexture.magFilter=It):(U.map.depthTexture.compareFunction=null,U.map.depthTexture.minFilter=Hn,U.map.depthTexture.magFilter=Hn);U.camera.updateProjectionMatrix()}let V=U.map.isWebGLCubeRenderTarget?6:1;for(let $=0;$<V;$++){if(U.map.isWebGLCubeRenderTarget)n.setRenderTarget(U.map,$),n.clear();else{$===0&&(n.setRenderTarget(U.map),n.clear());let H=U.getViewport($);s.set(a.x*H.x,a.y*H.y,a.x*H.z,a.y*H.w),x.viewport(s)}if(L.isPointLight){let H=U.camera,W=U.matrix,J=L.distance||H.far;J!==H.far&&(H.far=J,H.updateProjectionMatrix()),no.setFromMatrixPosition(L.matrixWorld),H.position.copy(no),$u.copy(H.position),$u.add(l1[$]),H.up.copy(c1[$]),H.lookAt($u),H.updateMatrixWorld(),W.makeTranslation(-no.x,-no.y,-no.z),am.multiplyMatrices(H.projectionMatrix,H.matrixWorldInverse),U._frustum.setFromProjectionMatrix(am,H.coordinateSystem,H.reversedDepth)}else U.updateMatrices(L);i=U.getFrustum(),M(w,P,U.camera,L,this.type)}U.isPointLightShadow!==!0&&this.type===Ha&&g(U,P),U.needsUpdate=!1}m=this.type,b.needsUpdate=!1,n.setRenderTarget(R,T,O)}}function u1(n,e){let t=new function(){let A=!1,j=new ft,q=null,B=new ft(0,0,0,0);return{setMask:function(te){q===te||A||(n.colorMask(te,te,te,te),q=te)},setLocked:function(te){A=te},setClear:function(te,ae,se,pe,Ee){Ee===!0&&(te*=pe,ae*=pe,se*=pe),j.set(te,ae,se,pe),B.equals(j)===!1&&(n.clearColor(te,ae,se,pe),B.copy(j))},reset:function(){A=!1,q=null,B.set(-1,0,0,0)}}},i=new function(){let A=!1,j=!1,q=null,B=null,te=null;return{setReversed:function(ae){if(j!==ae){let se=e.get("EXT_clip_control");ae?se.clipControlEXT(se.LOWER_LEFT_EXT,se.ZERO_TO_ONE_EXT):se.clipControlEXT(se.LOWER_LEFT_EXT,se.NEGATIVE_ONE_TO_ONE_EXT),j=ae;let pe=te;te=null,this.setClear(pe)}},getReversed:function(){return j},setTest:function(ae){ae?ee(n.DEPTH_TEST):oe(n.DEPTH_TEST)},setMask:function(ae){q===ae||A||(n.depthMask(ae),q=ae)},setFunc:function(ae){if(j&&(ae=If[ae]),B!==ae){switch(ae){case Oh:n.depthFunc(n.NEVER);break;case Fh:n.depthFunc(n.ALWAYS);break;case Bh:n.depthFunc(n.LESS);break;case Bl:n.depthFunc(n.LEQUAL);break;case kh:n.depthFunc(n.EQUAL);break;case zh:n.depthFunc(n.GEQUAL);break;case Gh:n.depthFunc(n.GREATER);break;case Hh:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}B=ae}},setLocked:function(ae){A=ae},setClear:function(ae){te!==ae&&(te=ae,j&&(ae=1-ae),n.clearDepth(ae))},reset:function(){A=!1,q=null,B=null,te=null,j=!1}}},r=new function(){let A=!1,j=null,q=null,B=null,te=null,ae=null,se=null,pe=null,Ee=null;return{setTest:function(Te){A||(Te?ee(n.STENCIL_TEST):oe(n.STENCIL_TEST))},setMask:function(Te){j===Te||A||(n.stencilMask(Te),j=Te)},setFunc:function(Te,xe,Ue){q===Te&&B===xe&&te===Ue||(n.stencilFunc(Te,xe,Ue),q=Te,B=xe,te=Ue)},setOp:function(Te,xe,Ue){ae===Te&&se===xe&&pe===Ue||(n.stencilOp(Te,xe,Ue),ae=Te,se=xe,pe=Ue)},setLocked:function(Te){A=Te},setClear:function(Te){Ee!==Te&&(n.clearStencil(Te),Ee=Te)},reset:function(){A=!1,j=null,q=null,B=null,te=null,ae=null,se=null,pe=null,Ee=null}}},a=new WeakMap,s=new WeakMap,o={},c={},l={},h=new WeakMap,u=[],p=null,d=!1,v=null,f=null,b=null,m=null,g=null,_=null,M=null,S=new be(0,0,0),y=0,w=!1,P=null,R=null,T=null,O=null,x=null,D=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),N=!1,C=0,L=n.getParameter(n.VERSION);L.indexOf("WebGL")!==-1?(C=parseFloat(/^WebGL (\d)/.exec(L)[1]),N=C>=1):L.indexOf("OpenGL ES")!==-1&&(C=parseFloat(/^OpenGL ES (\d)/.exec(L)[1]),N=C>=2);let U=null,X={},Z=n.getParameter(n.SCISSOR_BOX),V=n.getParameter(n.VIEWPORT),$=new ft().fromArray(Z),H=new ft().fromArray(V);function W(A,j,q,B){let te=new Uint8Array(4),ae=n.createTexture();n.bindTexture(A,ae),n.texParameteri(A,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(A,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let se=0;se<q;se++)A===n.TEXTURE_3D||A===n.TEXTURE_2D_ARRAY?n.texImage3D(j,0,n.RGBA,1,1,B,0,n.RGBA,n.UNSIGNED_BYTE,te):n.texImage2D(j+se,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,te);return ae}let J={};function ee(A){o[A]!==!0&&(n.enable(A),o[A]=!0)}function oe(A){o[A]!==!1&&(n.disable(A),o[A]=!1)}J[n.TEXTURE_2D]=W(n.TEXTURE_2D,n.TEXTURE_2D,1),J[n.TEXTURE_CUBE_MAP]=W(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),J[n.TEXTURE_2D_ARRAY]=W(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),J[n.TEXTURE_3D]=W(n.TEXTURE_3D,n.TEXTURE_3D,1,1),t.setClear(0,0,0,1),i.setClear(1),r.setClear(0),ee(n.DEPTH_TEST),i.setFunc(Bl),I(!1),z(Dh),ee(n.CULL_FACE),G(Si);let fe={[Wa]:n.FUNC_ADD,[$p]:n.FUNC_SUBTRACT,[Zp]:n.FUNC_REVERSE_SUBTRACT};fe[Jp]=n.MIN,fe[Kp]=n.MAX;let re={[Qp]:n.ZERO,[ef]:n.ONE,[tf]:n.SRC_COLOR,[rf]:n.SRC_ALPHA,[hf]:n.SRC_ALPHA_SATURATE,[lf]:n.DST_COLOR,[sf]:n.DST_ALPHA,[nf]:n.ONE_MINUS_SRC_COLOR,[af]:n.ONE_MINUS_SRC_ALPHA,[cf]:n.ONE_MINUS_DST_COLOR,[of]:n.ONE_MINUS_DST_ALPHA,[uf]:n.CONSTANT_COLOR,[df]:n.ONE_MINUS_CONSTANT_COLOR,[pf]:n.CONSTANT_ALPHA,[ff]:n.ONE_MINUS_CONSTANT_ALPHA};function G(A,j,q,B,te,ae,se,pe,Ee,Te){if(A!==Si){if(d===!1&&(ee(n.BLEND),d=!0),A===Yp)te=te||j,ae=ae||q,se=se||B,j===f&&te===g||(n.blendEquationSeparate(fe[j],fe[te]),f=j,g=te),q===b&&B===m&&ae===_&&se===M||(n.blendFuncSeparate(re[q],re[B],re[ae],re[se]),b=q,m=B,_=ae,M=se),pe.equals(S)!==!1&&Ee===y||(n.blendColor(pe.r,pe.g,pe.b,Ee),S.copy(pe),y=Ee),v=A,w=!1;else if(A!==v||Te!==w){if(f===Wa&&g===Wa||(n.blendEquation(n.FUNC_ADD),f=Wa,g=Wa),Te)switch(A){case jr:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Zs:n.blendFunc(n.ONE,n.ONE);break;case Nh:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Uh:n.blendFuncSeparate(n.DST_COLOR,n.ONE_MINUS_SRC_ALPHA,n.ZERO,n.ONE);break;default:Oe("WebGLState: Invalid blending: ",A)}else switch(A){case jr:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Zs:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ONE,n.ONE);break;case Nh:Oe("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Uh:Oe("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Oe("WebGLState: Invalid blending: ",A)}b=null,m=null,_=null,M=null,S.set(0,0,0),y=0,v=A,w=Te}}else d===!0&&(oe(n.BLEND),d=!1)}function I(A){P!==A&&(A?n.frontFace(n.CW):n.frontFace(n.CCW),P=A)}function z(A){A!==Xp?(ee(n.CULL_FACE),A!==R&&(A===Dh?n.cullFace(n.BACK):A===qp?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):oe(n.CULL_FACE),R=A}function Y(A,j,q){A?(ee(n.POLYGON_OFFSET_FILL),O===j&&x===q||(O=j,x=q,i.getReversed()&&(j=-j),n.polygonOffset(j,q))):oe(n.POLYGON_OFFSET_FILL)}return{buffers:{color:t,depth:i,stencil:r},enable:ee,disable:oe,bindFramebuffer:function(A,j){return l[A]!==j&&(n.bindFramebuffer(A,j),l[A]=j,A===n.DRAW_FRAMEBUFFER&&(l[n.FRAMEBUFFER]=j),A===n.FRAMEBUFFER&&(l[n.DRAW_FRAMEBUFFER]=j),!0)},drawBuffers:function(A,j){let q=u,B=!1;if(A){q=h.get(j),q===void 0&&(q=[],h.set(j,q));let te=A.textures;if(q.length!==te.length||q[0]!==n.COLOR_ATTACHMENT0){for(let ae=0,se=te.length;ae<se;ae++)q[ae]=n.COLOR_ATTACHMENT0+ae;q.length=te.length,B=!0}}else q[0]!==n.BACK&&(q[0]=n.BACK,B=!0);B&&n.drawBuffers(q)},useProgram:function(A){return p!==A&&(n.useProgram(A),p=A,!0)},setBlending:G,setMaterial:function(A,j){A.side===bi?oe(n.CULL_FACE):ee(n.CULL_FACE);let q=A.side===cn;j&&(q=!q),I(q),A.blending===jr&&A.transparent===!1?G(Si):G(A.blending,A.blendEquation,A.blendSrc,A.blendDst,A.blendEquationAlpha,A.blendSrcAlpha,A.blendDstAlpha,A.blendColor,A.blendAlpha,A.premultipliedAlpha),i.setFunc(A.depthFunc),i.setTest(A.depthTest),i.setMask(A.depthWrite),t.setMask(A.colorWrite);let B=A.stencilWrite;r.setTest(B),B&&(r.setMask(A.stencilWriteMask),r.setFunc(A.stencilFunc,A.stencilRef,A.stencilFuncMask),r.setOp(A.stencilFail,A.stencilZFail,A.stencilZPass)),Y(A.polygonOffset,A.polygonOffsetFactor,A.polygonOffsetUnits),A.alphaToCoverage===!0?ee(n.SAMPLE_ALPHA_TO_COVERAGE):oe(n.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:I,setCullFace:z,setLineWidth:function(A){A!==T&&(N&&n.lineWidth(A),T=A)},setPolygonOffset:Y,setScissorTest:function(A){A?ee(n.SCISSOR_TEST):oe(n.SCISSOR_TEST)},activeTexture:function(A){A===void 0&&(A=n.TEXTURE0+D-1),U!==A&&(n.activeTexture(A),U=A)},bindTexture:function(A,j,q){q===void 0&&(q=U===null?n.TEXTURE0+D-1:U);let B=X[q];B===void 0&&(B={type:void 0,texture:void 0},X[q]=B),B.type===A&&B.texture===j||(U!==q&&(n.activeTexture(q),U=q),n.bindTexture(A,j||J[A]),B.type=A,B.texture=j)},unbindTexture:function(){let A=X[U];A!==void 0&&A.type!==void 0&&(n.bindTexture(A.type,null),A.type=void 0,A.texture=void 0)},compressedTexImage2D:function(){try{n.compressedTexImage2D(...arguments)}catch(A){Oe("WebGLState:",A)}},compressedTexImage3D:function(){try{n.compressedTexImage3D(...arguments)}catch(A){Oe("WebGLState:",A)}},texImage2D:function(){try{n.texImage2D(...arguments)}catch(A){Oe("WebGLState:",A)}},texImage3D:function(){try{n.texImage3D(...arguments)}catch(A){Oe("WebGLState:",A)}},pixelStorei:function(A,j){c[A]!==j&&(n.pixelStorei(A,j),c[A]=j)},getParameter:function(A){return c[A]!==void 0?c[A]:n.getParameter(A)},updateUBOMapping:function(A,j){let q=s.get(j);q===void 0&&(q=new WeakMap,s.set(j,q));let B=q.get(A);B===void 0&&(B=n.getUniformBlockIndex(j,A.name),q.set(A,B))},uniformBlockBinding:function(A,j){let q=s.get(j).get(A);a.get(j)!==q&&(n.uniformBlockBinding(j,q,A.__bindingPointIndex),a.set(j,q))},texStorage2D:function(){try{n.texStorage2D(...arguments)}catch(A){Oe("WebGLState:",A)}},texStorage3D:function(){try{n.texStorage3D(...arguments)}catch(A){Oe("WebGLState:",A)}},texSubImage2D:function(){try{n.texSubImage2D(...arguments)}catch(A){Oe("WebGLState:",A)}},texSubImage3D:function(){try{n.texSubImage3D(...arguments)}catch(A){Oe("WebGLState:",A)}},compressedTexSubImage2D:function(){try{n.compressedTexSubImage2D(...arguments)}catch(A){Oe("WebGLState:",A)}},compressedTexSubImage3D:function(){try{n.compressedTexSubImage3D(...arguments)}catch(A){Oe("WebGLState:",A)}},scissor:function(A){$.equals(A)===!1&&(n.scissor(A.x,A.y,A.z,A.w),$.copy(A))},viewport:function(A){H.equals(A)===!1&&(n.viewport(A.x,A.y,A.z,A.w),H.copy(A))},reset:function(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),i.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),n.pixelStorei(n.PACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,n.BROWSER_DEFAULT_WEBGL),n.pixelStorei(n.PACK_ROW_LENGTH,0),n.pixelStorei(n.PACK_SKIP_PIXELS,0),n.pixelStorei(n.PACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_ROW_LENGTH,0),n.pixelStorei(n.UNPACK_IMAGE_HEIGHT,0),n.pixelStorei(n.UNPACK_SKIP_PIXELS,0),n.pixelStorei(n.UNPACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_SKIP_IMAGES,0),o={},c={},U=null,X={},l={},h=new WeakMap,u=[],p=null,d=!1,v=null,f=null,b=null,m=null,g=null,_=null,M=null,S=new be(0,0,0),y=0,w=!1,P=null,R=null,T=null,O=null,x=null,$.set(0,0,n.canvas.width,n.canvas.height),H.set(0,0,n.canvas.width,n.canvas.height),t.reset(),i.reset(),r.reset()}}}function d1(n,e,t,i,r,a,s){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator<"u"&&/OculusBrowser/g.test(navigator.userAgent),l=new de,h=new WeakMap,u=new Set,p,d=new WeakMap,v=!1;try{v=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function f(G,I){return v?new OffscreenCanvas(G,I):Rs("canvas")}function b(G,I,z){let Y=1,A=re(G);if((A.width>z||A.height>z)&&(Y=z/Math.max(A.width,A.height)),Y<1){if(typeof HTMLImageElement<"u"&&G instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&G instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&G instanceof ImageBitmap||typeof VideoFrame<"u"&&G instanceof VideoFrame){let j=Math.floor(Y*A.width),q=Math.floor(Y*A.height);p===void 0&&(p=f(j,q));let B=I?f(j,q):p;return B.width=j,B.height=q,B.getContext("2d").drawImage(G,0,0,j,q),Ne("WebGLRenderer: Texture has been resized from ("+A.width+"x"+A.height+") to ("+j+"x"+q+")."),B}return"data"in G&&Ne("WebGLRenderer: Image in DataTexture is too big ("+A.width+"x"+A.height+")."),G}return G}function m(G){return G.generateMipmaps}function g(G){n.generateMipmap(G)}function _(G){return G.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:G.isWebGL3DRenderTarget?n.TEXTURE_3D:G.isWebGLArrayRenderTarget||G.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function M(G,I,z,Y,A,j=!1){if(G!==null){if(n[G]!==void 0)return n[G];Ne("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+G+"'")}let q;Y&&(q=e.get("EXT_texture_norm16"),q||Ne("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let B=I;if(I===n.RED&&(z===n.FLOAT&&(B=n.R32F),z===n.HALF_FLOAT&&(B=n.R16F),z===n.UNSIGNED_BYTE&&(B=n.R8),z===n.UNSIGNED_SHORT&&q&&(B=q.R16_EXT),z===n.SHORT&&q&&(B=q.R16_SNORM_EXT)),I===n.RED_INTEGER&&(z===n.UNSIGNED_BYTE&&(B=n.R8UI),z===n.UNSIGNED_SHORT&&(B=n.R16UI),z===n.UNSIGNED_INT&&(B=n.R32UI),z===n.BYTE&&(B=n.R8I),z===n.SHORT&&(B=n.R16I),z===n.INT&&(B=n.R32I)),I===n.RG&&(z===n.FLOAT&&(B=n.RG32F),z===n.HALF_FLOAT&&(B=n.RG16F),z===n.UNSIGNED_BYTE&&(B=n.RG8),z===n.UNSIGNED_SHORT&&q&&(B=q.RG16_EXT),z===n.SHORT&&q&&(B=q.RG16_SNORM_EXT)),I===n.RG_INTEGER&&(z===n.UNSIGNED_BYTE&&(B=n.RG8UI),z===n.UNSIGNED_SHORT&&(B=n.RG16UI),z===n.UNSIGNED_INT&&(B=n.RG32UI),z===n.BYTE&&(B=n.RG8I),z===n.SHORT&&(B=n.RG16I),z===n.INT&&(B=n.RG32I)),I===n.RGB_INTEGER&&(z===n.UNSIGNED_BYTE&&(B=n.RGB8UI),z===n.UNSIGNED_SHORT&&(B=n.RGB16UI),z===n.UNSIGNED_INT&&(B=n.RGB32UI),z===n.BYTE&&(B=n.RGB8I),z===n.SHORT&&(B=n.RGB16I),z===n.INT&&(B=n.RGB32I)),I===n.RGBA_INTEGER&&(z===n.UNSIGNED_BYTE&&(B=n.RGBA8UI),z===n.UNSIGNED_SHORT&&(B=n.RGBA16UI),z===n.UNSIGNED_INT&&(B=n.RGBA32UI),z===n.BYTE&&(B=n.RGBA8I),z===n.SHORT&&(B=n.RGBA16I),z===n.INT&&(B=n.RGBA32I)),I===n.RGB&&(z===n.UNSIGNED_SHORT&&q&&(B=q.RGB16_EXT),z===n.SHORT&&q&&(B=q.RGB16_SNORM_EXT),z===n.UNSIGNED_INT_5_9_9_9_REV&&(B=n.RGB9_E5),z===n.UNSIGNED_INT_10F_11F_11F_REV&&(B=n.R11F_G11F_B10F)),I===n.RGBA){let te=j?Cs:nt.getTransfer(A);z===n.FLOAT&&(B=n.RGBA32F),z===n.HALF_FLOAT&&(B=n.RGBA16F),z===n.UNSIGNED_BYTE&&(B=te===dt?n.SRGB8_ALPHA8:n.RGBA8),z===n.UNSIGNED_SHORT&&q&&(B=q.RGBA16_EXT),z===n.SHORT&&q&&(B=q.RGBA16_SNORM_EXT),z===n.UNSIGNED_SHORT_4_4_4_4&&(B=n.RGBA4),z===n.UNSIGNED_SHORT_5_5_5_1&&(B=n.RGB5_A1)}return B!==n.R16F&&B!==n.R32F&&B!==n.RG16F&&B!==n.RG32F&&B!==n.RGBA16F&&B!==n.RGBA32F||e.get("EXT_color_buffer_float"),B}function S(G,I){let z;return G?I===null||I===$i||I===Ya?z=n.DEPTH24_STENCIL8:I===Wn?z=n.DEPTH32F_STENCIL8:I===ja&&(z=n.DEPTH24_STENCIL8,Ne("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):I===null||I===$i||I===Ya?z=n.DEPTH_COMPONENT24:I===Wn?z=n.DEPTH_COMPONENT32F:I===ja&&(z=n.DEPTH_COMPONENT16),z}function y(G,I){return m(G)===!0||G.isFramebufferTexture&&G.minFilter!==Hn&&G.minFilter!==It?Math.log2(Math.max(I.width,I.height))+1:G.mipmaps!==void 0&&G.mipmaps.length>0?G.mipmaps.length:G.isCompressedTexture&&Array.isArray(G.image)?I.mipmaps.length:1}function w(G){let I=G.target;I.removeEventListener("dispose",w),(function(z){let Y=i.get(z);if(Y.__webglInit===void 0)return;let A=z.source,j=d.get(A);if(j){let q=j[Y.__cacheKey];q.usedTimes--,q.usedTimes===0&&R(z),Object.keys(j).length===0&&d.delete(A)}i.remove(z)})(I),I.isVideoTexture&&h.delete(I),I.isHTMLTexture&&u.delete(I)}function P(G){let I=G.target;I.removeEventListener("dispose",P),(function(z){let Y=i.get(z);if(z.depthTexture&&(z.depthTexture.dispose(),i.remove(z.depthTexture)),z.isWebGLCubeRenderTarget)for(let j=0;j<6;j++){if(Array.isArray(Y.__webglFramebuffer[j]))for(let q=0;q<Y.__webglFramebuffer[j].length;q++)n.deleteFramebuffer(Y.__webglFramebuffer[j][q]);else n.deleteFramebuffer(Y.__webglFramebuffer[j]);Y.__webglDepthbuffer&&n.deleteRenderbuffer(Y.__webglDepthbuffer[j])}else{if(Array.isArray(Y.__webglFramebuffer))for(let j=0;j<Y.__webglFramebuffer.length;j++)n.deleteFramebuffer(Y.__webglFramebuffer[j]);else n.deleteFramebuffer(Y.__webglFramebuffer);if(Y.__webglDepthbuffer&&n.deleteRenderbuffer(Y.__webglDepthbuffer),Y.__webglMultisampledFramebuffer&&n.deleteFramebuffer(Y.__webglMultisampledFramebuffer),Y.__webglColorRenderbuffer)for(let j=0;j<Y.__webglColorRenderbuffer.length;j++)Y.__webglColorRenderbuffer[j]&&n.deleteRenderbuffer(Y.__webglColorRenderbuffer[j]);Y.__webglDepthRenderbuffer&&n.deleteRenderbuffer(Y.__webglDepthRenderbuffer)}let A=z.textures;for(let j=0,q=A.length;j<q;j++){let B=i.get(A[j]);B.__webglTexture&&(n.deleteTexture(B.__webglTexture),s.memory.textures--),i.remove(A[j])}i.remove(z)})(I)}function R(G){let I=i.get(G);n.deleteTexture(I.__webglTexture);let z=G.source;delete d.get(z)[I.__cacheKey],s.memory.textures--}let T=0;function O(G,I){let z=i.get(G);if(G.isVideoTexture&&(function(Y){let A=s.render.frame;h.get(Y)!==A&&(h.set(Y,A),Y.update())})(G),G.isRenderTargetTexture===!1&&G.isExternalTexture!==!0&&G.version>0&&z.__version!==G.version){let Y=G.image;if(Y===null)Ne("WebGLRenderer: Texture marked for update but no image data found.");else{if(Y.complete!==!1)return void X(z,G,I);Ne("WebGLRenderer: Texture marked for update but image is incomplete")}}else G.isExternalTexture&&(z.__webglTexture=G.sourceTexture?G.sourceTexture:null);t.bindTexture(n.TEXTURE_2D,z.__webglTexture,n.TEXTURE0+I)}let x={[zr]:n.REPEAT,[dr]:n.CLAMP_TO_EDGE,[il]:n.MIRRORED_REPEAT},D={[Hn]:n.NEAREST,[yf]:n.NEAREST_MIPMAP_NEAREST,[Ks]:n.NEAREST_MIPMAP_LINEAR,[It]:n.LINEAR,[Gl]:n.LINEAR_MIPMAP_NEAREST,[oi]:n.LINEAR_MIPMAP_LINEAR},N={[bf]:n.NEVER,[Af]:n.ALWAYS,[Sf]:n.LESS,[Kl]:n.LEQUAL,[wf]:n.EQUAL,[Ql]:n.GEQUAL,[Ef]:n.GREATER,[Tf]:n.NOTEQUAL};function C(G,I){if(I.type!==Wn||e.has("OES_texture_float_linear")!==!1||I.magFilter!==It&&I.magFilter!==Gl&&I.magFilter!==Ks&&I.magFilter!==oi&&I.minFilter!==It&&I.minFilter!==Gl&&I.minFilter!==Ks&&I.minFilter!==oi||Ne("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(G,n.TEXTURE_WRAP_S,x[I.wrapS]),n.texParameteri(G,n.TEXTURE_WRAP_T,x[I.wrapT]),G!==n.TEXTURE_3D&&G!==n.TEXTURE_2D_ARRAY||n.texParameteri(G,n.TEXTURE_WRAP_R,x[I.wrapR]),n.texParameteri(G,n.TEXTURE_MAG_FILTER,D[I.magFilter]),n.texParameteri(G,n.TEXTURE_MIN_FILTER,D[I.minFilter]),I.compareFunction&&(n.texParameteri(G,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(G,n.TEXTURE_COMPARE_FUNC,N[I.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(I.magFilter===Hn||I.minFilter!==Ks&&I.minFilter!==oi||I.type===Wn&&e.has("OES_texture_float_linear")===!1)return;if(I.anisotropy>1||i.get(I).__currentAnisotropy){let z=e.get("EXT_texture_filter_anisotropic");n.texParameterf(G,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(I.anisotropy,r.getMaxAnisotropy())),i.get(I).__currentAnisotropy=I.anisotropy}}}function L(G,I){let z=!1;G.__webglInit===void 0&&(G.__webglInit=!0,I.addEventListener("dispose",w));let Y=I.source,A=d.get(Y);A===void 0&&(A={},d.set(Y,A));let j=(function(q){let B=[];return B.push(q.wrapS),B.push(q.wrapT),B.push(q.wrapR||0),B.push(q.magFilter),B.push(q.minFilter),B.push(q.anisotropy),B.push(q.internalFormat),B.push(q.format),B.push(q.type),B.push(q.generateMipmaps),B.push(q.premultiplyAlpha),B.push(q.flipY),B.push(q.unpackAlignment),B.push(q.colorSpace),B.join()})(I);if(j!==G.__cacheKey){A[j]===void 0&&(A[j]={texture:n.createTexture(),usedTimes:0},s.memory.textures++,z=!0),A[j].usedTimes++;let q=A[G.__cacheKey];q!==void 0&&(A[G.__cacheKey].usedTimes--,q.usedTimes===0&&R(I)),G.__cacheKey=j,G.__webglTexture=A[j].texture}return z}function U(G,I,z){return Math.floor(Math.floor(G/z)/I)}function X(G,I,z){let Y=n.TEXTURE_2D;(I.isDataArrayTexture||I.isCompressedArrayTexture)&&(Y=n.TEXTURE_2D_ARRAY),I.isData3DTexture&&(Y=n.TEXTURE_3D);let A=L(G,I),j=I.source;t.bindTexture(Y,G.__webglTexture,n.TEXTURE0+z);let q=i.get(j);if(j.version!==q.__version||A===!0){if(t.activeTexture(n.TEXTURE0+z),!(typeof ImageBitmap<"u"&&I.image instanceof ImageBitmap)){let ge=nt.getPrimaries(nt.workingColorSpace),me=I.colorSpace===Jr?null:nt.getPrimaries(I.colorSpace),Se=I.colorSpace===Jr||ge===me?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,I.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,I.premultiplyAlpha),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Se)}t.pixelStorei(n.UNPACK_ALIGNMENT,I.unpackAlignment);let B=b(I.image,!1,r.maxTextureSize);B=fe(I,B);let te=a.convert(I.format,I.colorSpace),ae=a.convert(I.type),se,pe=M(I.internalFormat,te,ae,I.normalized,I.colorSpace,I.isVideoTexture);C(Y,I);let Ee=I.mipmaps,Te=I.isVideoTexture!==!0,xe=q.__version===void 0||A===!0,Ue=j.dataReady,ue=y(I,B);if(I.isDepthTexture)pe=S(I.format===$r,I.type),xe&&(Te?t.texStorage2D(n.TEXTURE_2D,1,pe,B.width,B.height):t.texImage2D(n.TEXTURE_2D,0,pe,B.width,B.height,0,te,ae,null));else if(I.isDataTexture)if(Ee.length>0){Te&&xe&&t.texStorage2D(n.TEXTURE_2D,ue,pe,Ee[0].width,Ee[0].height);for(let ge=0,me=Ee.length;ge<me;ge++)se=Ee[ge],Te?Ue&&t.texSubImage2D(n.TEXTURE_2D,ge,0,0,se.width,se.height,te,ae,se.data):t.texImage2D(n.TEXTURE_2D,ge,pe,se.width,se.height,0,te,ae,se.data);I.generateMipmaps=!1}else Te?(xe&&t.texStorage2D(n.TEXTURE_2D,ue,pe,B.width,B.height),Ue&&(function(ge,me,Se,vt){let ut=ge.updateRanges;if(ut.length===0)t.texSubImage2D(n.TEXTURE_2D,0,0,0,me.width,me.height,Se,vt,me.data);else{ut.sort((Ke,Jt)=>Ke.start-Jt.start);let Ut=0;for(let Ke=1;Ke<ut.length;Ke++){let Jt=ut[Ut],yt=ut[Ke],Vt=Jt.start+Jt.count,Pt=U(yt.start,me.width,4),kn=U(Jt.start,me.width,4);yt.start<=Vt+1&&Pt===kn&&U(yt.start+yt.count-1,me.width,4)===Pt?Jt.count=Math.max(Jt.count,yt.start+yt.count-Jt.start):(++Ut,ut[Ut]=yt)}ut.length=Ut+1;let fn=t.getParameter(n.UNPACK_ROW_LENGTH),De=t.getParameter(n.UNPACK_SKIP_PIXELS),pt=t.getParameter(n.UNPACK_SKIP_ROWS);t.pixelStorei(n.UNPACK_ROW_LENGTH,me.width);for(let Ke=0,Jt=ut.length;Ke<Jt;Ke++){let yt=ut[Ke],Vt=Math.floor(yt.start/4),Pt=Math.ceil(yt.count/4),kn=Vt%me.width,$n=Math.floor(Vt/me.width),Ir=Pt;t.pixelStorei(n.UNPACK_SKIP_PIXELS,kn),t.pixelStorei(n.UNPACK_SKIP_ROWS,$n),t.texSubImage2D(n.TEXTURE_2D,0,kn,$n,Ir,1,Se,vt,me.data)}ge.clearUpdateRanges(),t.pixelStorei(n.UNPACK_ROW_LENGTH,fn),t.pixelStorei(n.UNPACK_SKIP_PIXELS,De),t.pixelStorei(n.UNPACK_SKIP_ROWS,pt)}})(I,B,te,ae)):t.texImage2D(n.TEXTURE_2D,0,pe,B.width,B.height,0,te,ae,B.data);else if(I.isCompressedTexture)if(I.isCompressedArrayTexture){Te&&xe&&t.texStorage3D(n.TEXTURE_2D_ARRAY,ue,pe,Ee[0].width,Ee[0].height,B.depth);for(let ge=0,me=Ee.length;ge<me;ge++)if(se=Ee[ge],I.format!==li)if(te!==null)if(Te){if(Ue)if(I.layerUpdates.size>0){let Se=Bu(se.width,se.height,I.format,I.type);for(let vt of I.layerUpdates){let ut=se.data.subarray(vt*Se/se.data.BYTES_PER_ELEMENT,(vt+1)*Se/se.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,ge,0,0,vt,se.width,se.height,1,te,ut)}I.clearLayerUpdates()}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,ge,0,0,0,se.width,se.height,B.depth,te,se.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,ge,pe,se.width,se.height,B.depth,0,se.data,0,0);else Ne("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Te?Ue&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,ge,0,0,0,se.width,se.height,B.depth,te,ae,se.data):t.texImage3D(n.TEXTURE_2D_ARRAY,ge,pe,se.width,se.height,B.depth,0,te,ae,se.data)}else{Te&&xe&&t.texStorage2D(n.TEXTURE_2D,ue,pe,Ee[0].width,Ee[0].height);for(let ge=0,me=Ee.length;ge<me;ge++)se=Ee[ge],I.format!==li?te!==null?Te?Ue&&t.compressedTexSubImage2D(n.TEXTURE_2D,ge,0,0,se.width,se.height,te,se.data):t.compressedTexImage2D(n.TEXTURE_2D,ge,pe,se.width,se.height,0,se.data):Ne("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Te?Ue&&t.texSubImage2D(n.TEXTURE_2D,ge,0,0,se.width,se.height,te,ae,se.data):t.texImage2D(n.TEXTURE_2D,ge,pe,se.width,se.height,0,te,ae,se.data)}else if(I.isDataArrayTexture)if(Te){if(xe&&t.texStorage3D(n.TEXTURE_2D_ARRAY,ue,pe,B.width,B.height,B.depth),Ue)if(I.layerUpdates.size>0){let ge=Bu(B.width,B.height,I.format,I.type);for(let me of I.layerUpdates){let Se=B.data.subarray(me*ge/B.data.BYTES_PER_ELEMENT,(me+1)*ge/B.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,me,B.width,B.height,1,te,ae,Se)}I.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,B.width,B.height,B.depth,te,ae,B.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,pe,B.width,B.height,B.depth,0,te,ae,B.data);else if(I.isData3DTexture)Te?(xe&&t.texStorage3D(n.TEXTURE_3D,ue,pe,B.width,B.height,B.depth),Ue&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,B.width,B.height,B.depth,te,ae,B.data)):t.texImage3D(n.TEXTURE_3D,0,pe,B.width,B.height,B.depth,0,te,ae,B.data);else if(I.isFramebufferTexture){if(xe)if(Te)t.texStorage2D(n.TEXTURE_2D,ue,pe,B.width,B.height);else{let ge=B.width,me=B.height;for(let Se=0;Se<ue;Se++)t.texImage2D(n.TEXTURE_2D,Se,pe,ge,me,0,te,ae,null),ge>>=1,me>>=1}}else if(I.isHTMLTexture){if("texElementImage2D"in n){let ge=n.canvas;if(ge.hasAttribute("layoutsubtree")||ge.setAttribute("layoutsubtree","true"),B.parentNode!==ge)return ge.appendChild(B),u.add(I),ge.onpaint=me=>{let Se=me.changedElements;for(let vt of u)Se.includes(vt.image)&&(vt.needsUpdate=!0)},void ge.requestPaint();if(n.texElementImage2D.length===3)n.texElementImage2D(n.TEXTURE_2D,n.RGBA8,B);else{let Se=n.RGBA,vt=n.RGBA,ut=n.UNSIGNED_BYTE;n.texElementImage2D(n.TEXTURE_2D,0,Se,vt,ut,B)}n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE)}}else if(Ee.length>0){if(Te&&xe){let ge=re(Ee[0]);t.texStorage2D(n.TEXTURE_2D,ue,pe,ge.width,ge.height)}for(let ge=0,me=Ee.length;ge<me;ge++)se=Ee[ge],Te?Ue&&t.texSubImage2D(n.TEXTURE_2D,ge,0,0,te,ae,se):t.texImage2D(n.TEXTURE_2D,ge,pe,te,ae,se);I.generateMipmaps=!1}else if(Te){if(xe){let ge=re(B);t.texStorage2D(n.TEXTURE_2D,ue,pe,ge.width,ge.height)}Ue&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,te,ae,B)}else t.texImage2D(n.TEXTURE_2D,0,pe,te,ae,B);m(I)&&g(Y),q.__version=j.version,I.onUpdate&&I.onUpdate(I)}G.__version=I.version}function Z(G,I,z,Y,A,j){let q=a.convert(z.format,z.colorSpace),B=a.convert(z.type),te=M(z.internalFormat,q,B,z.normalized,z.colorSpace),ae=i.get(I),se=i.get(z);if(se.__renderTarget=I,!ae.__hasExternalTextures){let pe=Math.max(1,I.width>>j),Ee=Math.max(1,I.height>>j);A===n.TEXTURE_3D||A===n.TEXTURE_2D_ARRAY?t.texImage3D(A,j,te,pe,Ee,I.depth,0,q,B,null):t.texImage2D(A,j,te,pe,Ee,0,q,B,null)}t.bindFramebuffer(n.FRAMEBUFFER,G),oe(I)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,Y,A,se.__webglTexture,0,ee(I)):(A===n.TEXTURE_2D||A>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&A<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,Y,A,se.__webglTexture,j),t.bindFramebuffer(n.FRAMEBUFFER,null)}function V(G,I,z){if(n.bindRenderbuffer(n.RENDERBUFFER,G),I.depthBuffer){let Y=I.depthTexture,A=Y&&Y.isDepthTexture?Y.type:null,j=S(I.stencilBuffer,A),q=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;oe(I)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,ee(I),j,I.width,I.height):z?n.renderbufferStorageMultisample(n.RENDERBUFFER,ee(I),j,I.width,I.height):n.renderbufferStorage(n.RENDERBUFFER,j,I.width,I.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,q,n.RENDERBUFFER,G)}else{let Y=I.textures;for(let A=0;A<Y.length;A++){let j=Y[A],q=a.convert(j.format,j.colorSpace),B=a.convert(j.type),te=M(j.internalFormat,q,B,j.normalized,j.colorSpace);oe(I)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,ee(I),te,I.width,I.height):z?n.renderbufferStorageMultisample(n.RENDERBUFFER,ee(I),te,I.width,I.height):n.renderbufferStorage(n.RENDERBUFFER,te,I.width,I.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function $(G,I,z){let Y=I.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(n.FRAMEBUFFER,G),!I.depthTexture||!I.depthTexture.isDepthTexture)throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let A=i.get(I.depthTexture);if(A.__renderTarget=I,A.__webglTexture&&I.depthTexture.image.width===I.width&&I.depthTexture.image.height===I.height||(I.depthTexture.image.width=I.width,I.depthTexture.image.height=I.height,I.depthTexture.needsUpdate=!0),Y){if(A.__webglInit===void 0&&(A.__webglInit=!0,I.depthTexture.addEventListener("dispose",w)),A.__webglTexture===void 0){A.__webglTexture=n.createTexture(),t.bindTexture(n.TEXTURE_CUBE_MAP,A.__webglTexture),C(n.TEXTURE_CUBE_MAP,I.depthTexture);let ae=a.convert(I.depthTexture.format),se=a.convert(I.depthTexture.type),pe;I.depthTexture.format===_r?pe=n.DEPTH_COMPONENT24:I.depthTexture.format===$r&&(pe=n.DEPTH24_STENCIL8);for(let Ee=0;Ee<6;Ee++)n.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ee,0,pe,I.width,I.height,0,ae,se,null)}}else O(I.depthTexture,0);let j=A.__webglTexture,q=ee(I),B=Y?n.TEXTURE_CUBE_MAP_POSITIVE_X+z:n.TEXTURE_2D,te=I.depthTexture.format===$r?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;if(I.depthTexture.format===_r)oe(I)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,te,B,j,0,q):n.framebufferTexture2D(n.FRAMEBUFFER,te,B,j,0);else{if(I.depthTexture.format!==$r)throw new Error("THREE.WebGLTextures: Unknown depthTexture format.");oe(I)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,te,B,j,0,q):n.framebufferTexture2D(n.FRAMEBUFFER,te,B,j,0)}}function H(G){let I=i.get(G),z=G.isWebGLCubeRenderTarget===!0;if(I.__boundDepthTexture!==G.depthTexture){let Y=G.depthTexture;if(I.__depthDisposeCallback&&I.__depthDisposeCallback(),Y){let A=()=>{delete I.__boundDepthTexture,delete I.__depthDisposeCallback,Y.removeEventListener("dispose",A)};Y.addEventListener("dispose",A),I.__depthDisposeCallback=A}I.__boundDepthTexture=Y}if(G.depthTexture&&!I.__autoAllocateDepthBuffer)if(z)for(let Y=0;Y<6;Y++)$(I.__webglFramebuffer[Y],G,Y);else{let Y=G.texture.mipmaps;Y&&Y.length>0?$(I.__webglFramebuffer[0],G,0):$(I.__webglFramebuffer,G,0)}else if(z){I.__webglDepthbuffer=[];for(let Y=0;Y<6;Y++)if(t.bindFramebuffer(n.FRAMEBUFFER,I.__webglFramebuffer[Y]),I.__webglDepthbuffer[Y]===void 0)I.__webglDepthbuffer[Y]=n.createRenderbuffer(),V(I.__webglDepthbuffer[Y],G,!1);else{let A=G.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,j=I.__webglDepthbuffer[Y];n.bindRenderbuffer(n.RENDERBUFFER,j),n.framebufferRenderbuffer(n.FRAMEBUFFER,A,n.RENDERBUFFER,j)}}else{let Y=G.texture.mipmaps;if(Y&&Y.length>0?t.bindFramebuffer(n.FRAMEBUFFER,I.__webglFramebuffer[0]):t.bindFramebuffer(n.FRAMEBUFFER,I.__webglFramebuffer),I.__webglDepthbuffer===void 0)I.__webglDepthbuffer=n.createRenderbuffer(),V(I.__webglDepthbuffer,G,!1);else{let A=G.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,j=I.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,j),n.framebufferRenderbuffer(n.FRAMEBUFFER,A,n.RENDERBUFFER,j)}}t.bindFramebuffer(n.FRAMEBUFFER,null)}let W=[],J=[];function ee(G){return Math.min(r.maxSamples,G.samples)}function oe(G){let I=i.get(G);return G.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&I.__useRenderToTexture!==!1}function fe(G,I){let z=G.colorSpace,Y=G.format,A=G.type;return G.isCompressedTexture===!0||G.isVideoTexture===!0||z!==As&&z!==Jr&&(nt.getTransfer(z)===dt?Y===li&&A===Nn||Ne("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Oe("WebGLTextures: Unsupported texture color space:",z)),I}function re(G){return typeof HTMLImageElement<"u"&&G instanceof HTMLImageElement?(l.width=G.naturalWidth||G.width,l.height=G.naturalHeight||G.height):typeof VideoFrame<"u"&&G instanceof VideoFrame?(l.width=G.displayWidth,l.height=G.displayHeight):(l.width=G.width,l.height=G.height),l}this.allocateTextureUnit=function(){let G=T;return G>=r.maxTextures&&Ne("WebGLTextures: Trying to use "+G+" texture units while this GPU supports only "+r.maxTextures),T+=1,G},this.resetTextureUnits=function(){T=0},this.getTextureUnits=function(){return T},this.setTextureUnits=function(G){T=G},this.setTexture2D=O,this.setTexture2DArray=function(G,I){let z=i.get(G);G.isRenderTargetTexture===!1&&G.version>0&&z.__version!==G.version?X(z,G,I):(G.isExternalTexture&&(z.__webglTexture=G.sourceTexture?G.sourceTexture:null),t.bindTexture(n.TEXTURE_2D_ARRAY,z.__webglTexture,n.TEXTURE0+I))},this.setTexture3D=function(G,I){let z=i.get(G);G.isRenderTargetTexture===!1&&G.version>0&&z.__version!==G.version?X(z,G,I):t.bindTexture(n.TEXTURE_3D,z.__webglTexture,n.TEXTURE0+I)},this.setTextureCube=function(G,I){let z=i.get(G);G.isCubeDepthTexture!==!0&&G.version>0&&z.__version!==G.version?(function(Y,A,j){if(A.image.length!==6)return;let q=L(Y,A),B=A.source;t.bindTexture(n.TEXTURE_CUBE_MAP,Y.__webglTexture,n.TEXTURE0+j);let te=i.get(B);if(B.version!==te.__version||q===!0){t.activeTexture(n.TEXTURE0+j);let ae=nt.getPrimaries(nt.workingColorSpace),se=A.colorSpace===Jr?null:nt.getPrimaries(A.colorSpace),pe=A.colorSpace===Jr||ae===se?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,A.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,A.premultiplyAlpha),t.pixelStorei(n.UNPACK_ALIGNMENT,A.unpackAlignment),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,pe);let Ee=A.isCompressedTexture||A.image[0].isCompressedTexture,Te=A.image[0]&&A.image[0].isDataTexture,xe=[];for(let De=0;De<6;De++)xe[De]=Ee||Te?Te?A.image[De].image:A.image[De]:b(A.image[De],!0,r.maxCubemapSize),xe[De]=fe(A,xe[De]);let Ue=xe[0],ue=a.convert(A.format,A.colorSpace),ge=a.convert(A.type),me=M(A.internalFormat,ue,ge,A.normalized,A.colorSpace),Se=A.isVideoTexture!==!0,vt=te.__version===void 0||q===!0,ut=B.dataReady,Ut,fn=y(A,Ue);if(C(n.TEXTURE_CUBE_MAP,A),Ee){Se&&vt&&t.texStorage2D(n.TEXTURE_CUBE_MAP,fn,me,Ue.width,Ue.height);for(let De=0;De<6;De++){Ut=xe[De].mipmaps;for(let pt=0;pt<Ut.length;pt++){let Ke=Ut[pt];A.format!==li?ue!==null?Se?ut&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,pt,0,0,Ke.width,Ke.height,ue,Ke.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,pt,me,Ke.width,Ke.height,0,Ke.data):Ne("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Se?ut&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,pt,0,0,Ke.width,Ke.height,ue,ge,Ke.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,pt,me,Ke.width,Ke.height,0,ue,ge,Ke.data)}}}else{if(Ut=A.mipmaps,Se&&vt){Ut.length>0&&fn++;let De=re(xe[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,fn,me,De.width,De.height)}for(let De=0;De<6;De++)if(Te){Se?ut&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,0,0,0,xe[De].width,xe[De].height,ue,ge,xe[De].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,0,me,xe[De].width,xe[De].height,0,ue,ge,xe[De].data);for(let pt=0;pt<Ut.length;pt++){let Ke=Ut[pt].image[De].image;Se?ut&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,pt+1,0,0,Ke.width,Ke.height,ue,ge,Ke.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,pt+1,me,Ke.width,Ke.height,0,ue,ge,Ke.data)}}else{Se?ut&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,0,0,0,ue,ge,xe[De]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,0,me,ue,ge,xe[De]);for(let pt=0;pt<Ut.length;pt++){let Ke=Ut[pt];Se?ut&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,pt+1,0,0,ue,ge,Ke.image[De]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+De,pt+1,me,ue,ge,Ke.image[De])}}}m(A)&&g(n.TEXTURE_CUBE_MAP),te.__version=B.version,A.onUpdate&&A.onUpdate(A)}Y.__version=A.version})(z,G,I):t.bindTexture(n.TEXTURE_CUBE_MAP,z.__webglTexture,n.TEXTURE0+I)},this.rebindTextures=function(G,I,z){let Y=i.get(G);I!==void 0&&Z(Y.__webglFramebuffer,G,G.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),z!==void 0&&H(G)},this.setupRenderTarget=function(G){let I=G.texture,z=i.get(G),Y=i.get(I);G.addEventListener("dispose",P);let A=G.textures,j=G.isWebGLCubeRenderTarget===!0,q=A.length>1;if(q||(Y.__webglTexture===void 0&&(Y.__webglTexture=n.createTexture()),Y.__version=I.version,s.memory.textures++),j){z.__webglFramebuffer=[];for(let B=0;B<6;B++)if(I.mipmaps&&I.mipmaps.length>0){z.__webglFramebuffer[B]=[];for(let te=0;te<I.mipmaps.length;te++)z.__webglFramebuffer[B][te]=n.createFramebuffer()}else z.__webglFramebuffer[B]=n.createFramebuffer()}else{if(I.mipmaps&&I.mipmaps.length>0){z.__webglFramebuffer=[];for(let B=0;B<I.mipmaps.length;B++)z.__webglFramebuffer[B]=n.createFramebuffer()}else z.__webglFramebuffer=n.createFramebuffer();if(q)for(let B=0,te=A.length;B<te;B++){let ae=i.get(A[B]);ae.__webglTexture===void 0&&(ae.__webglTexture=n.createTexture(),s.memory.textures++)}if(G.samples>0&&oe(G)===!1){z.__webglMultisampledFramebuffer=n.createFramebuffer(),z.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let B=0;B<A.length;B++){let te=A[B];z.__webglColorRenderbuffer[B]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,z.__webglColorRenderbuffer[B]);let ae=a.convert(te.format,te.colorSpace),se=a.convert(te.type),pe=M(te.internalFormat,ae,se,te.normalized,te.colorSpace,G.isXRRenderTarget===!0),Ee=ee(G);n.renderbufferStorageMultisample(n.RENDERBUFFER,Ee,pe,G.width,G.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+B,n.RENDERBUFFER,z.__webglColorRenderbuffer[B])}n.bindRenderbuffer(n.RENDERBUFFER,null),G.depthBuffer&&(z.__webglDepthRenderbuffer=n.createRenderbuffer(),V(z.__webglDepthRenderbuffer,G,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(j){t.bindTexture(n.TEXTURE_CUBE_MAP,Y.__webglTexture),C(n.TEXTURE_CUBE_MAP,I);for(let B=0;B<6;B++)if(I.mipmaps&&I.mipmaps.length>0)for(let te=0;te<I.mipmaps.length;te++)Z(z.__webglFramebuffer[B][te],G,I,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+B,te);else Z(z.__webglFramebuffer[B],G,I,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+B,0);m(I)&&g(n.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(q){for(let B=0,te=A.length;B<te;B++){let ae=A[B],se=i.get(ae),pe=n.TEXTURE_2D;(G.isWebGL3DRenderTarget||G.isWebGLArrayRenderTarget)&&(pe=G.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(pe,se.__webglTexture),C(pe,ae),Z(z.__webglFramebuffer,G,ae,n.COLOR_ATTACHMENT0+B,pe,0),m(ae)&&g(pe)}t.unbindTexture()}else{let B=n.TEXTURE_2D;if((G.isWebGL3DRenderTarget||G.isWebGLArrayRenderTarget)&&(B=G.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(B,Y.__webglTexture),C(B,I),I.mipmaps&&I.mipmaps.length>0)for(let te=0;te<I.mipmaps.length;te++)Z(z.__webglFramebuffer[te],G,I,n.COLOR_ATTACHMENT0,B,te);else Z(z.__webglFramebuffer,G,I,n.COLOR_ATTACHMENT0,B,0);m(I)&&g(B),t.unbindTexture()}G.depthBuffer&&H(G)},this.updateRenderTargetMipmap=function(G){let I=G.textures;for(let z=0,Y=I.length;z<Y;z++){let A=I[z];if(m(A)){let j=_(G),q=i.get(A).__webglTexture;t.bindTexture(j,q),g(j),t.unbindTexture()}}},this.updateMultisampleRenderTarget=function(G){if(G.samples>0){if(oe(G)===!1){let I=G.textures,z=G.width,Y=G.height,A=n.COLOR_BUFFER_BIT,j=G.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,q=i.get(G),B=I.length>1;if(B)for(let ae=0;ae<I.length;ae++)t.bindFramebuffer(n.FRAMEBUFFER,q.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ae,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,q.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+ae,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,q.__webglMultisampledFramebuffer);let te=G.texture.mipmaps;te&&te.length>0?t.bindFramebuffer(n.DRAW_FRAMEBUFFER,q.__webglFramebuffer[0]):t.bindFramebuffer(n.DRAW_FRAMEBUFFER,q.__webglFramebuffer);for(let ae=0;ae<I.length;ae++){if(G.resolveDepthBuffer&&(G.depthBuffer&&(A|=n.DEPTH_BUFFER_BIT),G.stencilBuffer&&G.resolveStencilBuffer&&(A|=n.STENCIL_BUFFER_BIT)),B){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,q.__webglColorRenderbuffer[ae]);let se=i.get(I[ae]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,se,0)}n.blitFramebuffer(0,0,z,Y,0,0,z,Y,A,n.NEAREST),c===!0&&(W.length=0,J.length=0,W.push(n.COLOR_ATTACHMENT0+ae),G.depthBuffer&&G.resolveDepthBuffer===!1&&(W.push(j),J.push(j),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,J)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,W))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),B)for(let ae=0;ae<I.length;ae++){t.bindFramebuffer(n.FRAMEBUFFER,q.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ae,n.RENDERBUFFER,q.__webglColorRenderbuffer[ae]);let se=i.get(I[ae]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,q.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+ae,n.TEXTURE_2D,se,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,q.__webglMultisampledFramebuffer)}else if(G.depthBuffer&&G.resolveDepthBuffer===!1&&c){let I=G.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[I])}}},this.setupDepthRenderbuffer=H,this.setupFrameBufferTexture=Z,this.useMultisampledRTT=oe,this.isReversedDepthBuffer=function(){return t.buffers.depth.getReversed()}}function p1(n,e){return{convert:function(t,i=Jr){let r,a=nt.getTransfer(i);if(t===Nn)return n.UNSIGNED_BYTE;if(t===Vl)return n.UNSIGNED_SHORT_4_4_4_4;if(t===Wl)return n.UNSIGNED_SHORT_5_5_5_1;if(t===Kh)return n.UNSIGNED_INT_5_9_9_9_REV;if(t===Qh)return n.UNSIGNED_INT_10F_11F_11F_REV;if(t===Zh)return n.BYTE;if(t===Jh)return n.SHORT;if(t===ja)return n.UNSIGNED_SHORT;if(t===Hl)return n.INT;if(t===$i)return n.UNSIGNED_INT;if(t===Wn)return n.FLOAT;if(t===wi)return n.HALF_FLOAT;if(t===xf)return n.ALPHA;if(t===_f)return n.RGB;if(t===li)return n.RGBA;if(t===_r)return n.DEPTH_COMPONENT;if(t===$r)return n.DEPTH_STENCIL;if(t===$a)return n.RED;if(t===Xl)return n.RED_INTEGER;if(t===Zr)return n.RG;if(t===eu)return n.RG_INTEGER;if(t===tu)return n.RGBA_INTEGER;if(t===ql||t===jl||t===Yl||t===$l)if(a===dt){if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r===null)return null;if(t===ql)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(t===jl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(t===Yl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(t===$l)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else{if(r=e.get("WEBGL_compressed_texture_s3tc"),r===null)return null;if(t===ql)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(t===jl)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(t===Yl)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(t===$l)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}if(t===nu||t===iu||t===ru||t===au){if(r=e.get("WEBGL_compressed_texture_pvrtc"),r===null)return null;if(t===nu)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(t===iu)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(t===ru)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(t===au)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}if(t===su||t===ou||t===lu||t===cu||t===hu||t===Zl||t===uu){if(r=e.get("WEBGL_compressed_texture_etc"),r===null)return null;if(t===su||t===ou)return a===dt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(t===lu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(t===cu)return r.COMPRESSED_R11_EAC;if(t===hu)return r.COMPRESSED_SIGNED_R11_EAC;if(t===Zl)return r.COMPRESSED_RG11_EAC;if(t===uu)return r.COMPRESSED_SIGNED_RG11_EAC}if(t===du||t===pu||t===fu||t===mu||t===gu||t===vu||t===yu||t===xu||t===_u||t===Mu||t===bu||t===Su||t===wu||t===Eu){if(r=e.get("WEBGL_compressed_texture_astc"),r===null)return null;if(t===du)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(t===pu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(t===fu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(t===mu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(t===gu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(t===vu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(t===yu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(t===xu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(t===_u)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(t===Mu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(t===bu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(t===Su)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(t===wu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(t===Eu)return a===dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}if(t===Tu||t===Au||t===Cu){if(r=e.get("EXT_texture_compression_bptc"),r===null)return null;if(t===Tu)return a===dt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(t===Au)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(t===Cu)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}if(t===Ru||t===Pu||t===Jl||t===Iu){if(r=e.get("EXT_texture_compression_rgtc"),r===null)return null;if(t===Ru)return r.COMPRESSED_RED_RGTC1_EXT;if(t===Pu)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(t===Jl)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(t===Iu)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}return t===Ya?n.UNSIGNED_INT_24_8:n[t]!==void 0?n[t]:null}}}var id=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let i=new Fs(e.texture);e.depthNear===t.depthNear&&e.depthFar===t.depthFar||(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=i}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,i=new gn({vertexShader:`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,fragmentShader:`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Rt(new ri(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},rd=class extends _i{constructor(e,t){super();let i=this,r=null,a=1,s=null,o="local-floor",c=1,l=null,h=null,u=null,p=null,d=null,v=null,f=typeof XRWebGLBinding<"u",b=new id,m={},g=t.getContextAttributes(),_=null,M=null,S=[],y=[],w=new de,P=null,R=new Qt;R.viewport=new ft;let T=new Qt;T.viewport=new ft;let O=[R,T],x=new Ol,D=null,N=null;function C(W){let J=y.indexOf(W.inputSource);if(J===-1)return;let ee=S[J];ee!==void 0&&(ee.update(W.inputSource,W.frame,l||s),ee.dispatchEvent({type:W.type,data:W.inputSource}))}function L(){r.removeEventListener("select",C),r.removeEventListener("selectstart",C),r.removeEventListener("selectend",C),r.removeEventListener("squeeze",C),r.removeEventListener("squeezestart",C),r.removeEventListener("squeezeend",C),r.removeEventListener("end",L),r.removeEventListener("inputsourceschange",U);for(let W=0;W<S.length;W++){let J=y[W];J!==null&&(y[W]=null,S[W].disconnect(J))}D=null,N=null,b.reset();for(let W in m)delete m[W];e.setRenderTarget(_),d=null,p=null,u=null,r=null,M=null,H.stop(),i.isPresenting=!1,e.setPixelRatio(P),e.setSize(w.width,w.height,!1),i.dispatchEvent({type:"sessionend"})}function U(W){for(let J=0;J<W.removed.length;J++){let ee=W.removed[J],oe=y.indexOf(ee);oe>=0&&(y[oe]=null,S[oe].disconnect(ee))}for(let J=0;J<W.added.length;J++){let ee=W.added[J],oe=y.indexOf(ee);if(oe===-1){for(let re=0;re<S.length;re++){if(re>=y.length){y.push(ee),oe=re;break}if(y[re]===null){y[re]=ee,oe=re;break}}if(oe===-1)break}let fe=S[oe];fe&&fe.connect(ee)}}this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(W){let J=S[W];return J===void 0&&(J=new Ua,S[W]=J),J.getTargetRaySpace()},this.getControllerGrip=function(W){let J=S[W];return J===void 0&&(J=new Ua,S[W]=J),J.getGripSpace()},this.getHand=function(W){let J=S[W];return J===void 0&&(J=new Ua,S[W]=J),J.getHandSpace()},this.setFramebufferScaleFactor=function(W){a=W,i.isPresenting===!0&&Ne("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(W){o=W,i.isPresenting===!0&&Ne("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||s},this.setReferenceSpace=function(W){l=W},this.getBaseLayer=function(){return p!==null?p:d},this.getBinding=function(){return u===null&&f&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return v},this.getSession=function(){return r},this.setSession=async function(W){if(r=W,r!==null){if(_=e.getRenderTarget(),r.addEventListener("select",C),r.addEventListener("selectstart",C),r.addEventListener("selectend",C),r.addEventListener("squeeze",C),r.addEventListener("squeezestart",C),r.addEventListener("squeezeend",C),r.addEventListener("end",L),r.addEventListener("inputsourceschange",U),g.xrCompatible!==!0&&await t.makeXRCompatible(),P=e.getPixelRatio(),e.getSize(w),f&&"createProjectionLayer"in XRWebGLBinding.prototype){let J=null,ee=null,oe=null;g.depth&&(oe=g.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,J=g.stencil?$r:_r,ee=g.stencil?Ya:$i);let fe={colorFormat:t.RGBA8,depthFormat:oe,scaleFactor:a};u=this.getBinding(),p=u.createProjectionLayer(fe),r.updateRenderState({layers:[p]}),e.setPixelRatio(1),e.setSize(p.textureWidth,p.textureHeight,!1),M=new Rn(p.textureWidth,p.textureHeight,{format:li,type:Nn,depthTexture:new Xi(p.textureWidth,p.textureHeight,ee,void 0,void 0,void 0,void 0,void 0,void 0,J),stencilBuffer:g.stencil,colorSpace:e.outputColorSpace,samples:g.antialias?4:0,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1})}else{let J={antialias:g.antialias,alpha:!0,depth:g.depth,stencil:g.stencil,framebufferScaleFactor:a};d=new XRWebGLLayer(r,t,J),r.updateRenderState({baseLayer:d}),e.setPixelRatio(1),e.setSize(d.framebufferWidth,d.framebufferHeight,!1),M=new Rn(d.framebufferWidth,d.framebufferHeight,{format:li,type:Nn,colorSpace:e.outputColorSpace,stencilBuffer:g.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(c),l=null,s=await r.requestReferenceSpace(o),H.setContext(r),H.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return b.getDepthTexture()};let X=new F,Z=new F;function V(W,J){J===null?W.matrixWorld.copy(W.matrix):W.matrixWorld.multiplyMatrices(J.matrixWorld,W.matrix),W.matrixWorldInverse.copy(W.matrixWorld).invert()}this.updateCamera=function(W){if(r===null)return;let J=W.near,ee=W.far;b.texture!==null&&(b.depthNear>0&&(J=b.depthNear),b.depthFar>0&&(ee=b.depthFar)),x.near=T.near=R.near=J,x.far=T.far=R.far=ee,D===x.near&&N===x.far||(r.updateRenderState({depthNear:x.near,depthFar:x.far}),D=x.near,N=x.far),x.layers.mask=6|W.layers.mask,R.layers.mask=-5&x.layers.mask,T.layers.mask=-3&x.layers.mask;let oe=W.parent,fe=x.cameras;V(x,oe);for(let re=0;re<fe.length;re++)V(fe[re],oe);fe.length===2?(function(re,G,I){X.setFromMatrixPosition(G.matrixWorld),Z.setFromMatrixPosition(I.matrixWorld);let z=X.distanceTo(Z),Y=G.projectionMatrix.elements,A=I.projectionMatrix.elements,j=Y[14]/(Y[10]-1),q=Y[14]/(Y[10]+1),B=(Y[9]+1)/Y[5],te=(Y[9]-1)/Y[5],ae=(Y[8]-1)/Y[0],se=(A[8]+1)/A[0],pe=j*ae,Ee=j*se,Te=z/(-ae+se),xe=Te*-ae;if(G.matrixWorld.decompose(re.position,re.quaternion,re.scale),re.translateX(xe),re.translateZ(Te),re.matrixWorld.compose(re.position,re.quaternion,re.scale),re.matrixWorldInverse.copy(re.matrixWorld).invert(),Y[10]===-1)re.projectionMatrix.copy(G.projectionMatrix),re.projectionMatrixInverse.copy(G.projectionMatrixInverse);else{let Ue=j+Te,ue=q+Te,ge=pe-xe,me=Ee+(z-xe),Se=B*q/ue*Ue,vt=te*q/ue*Ue;re.projectionMatrix.makePerspective(ge,me,Se,vt,Ue,ue),re.projectionMatrixInverse.copy(re.projectionMatrix).invert()}})(x,R,T):x.projectionMatrix.copy(R.projectionMatrix),(function(re,G,I){I===null?re.matrix.copy(G.matrixWorld):(re.matrix.copy(I.matrixWorld),re.matrix.invert(),re.matrix.multiply(G.matrixWorld)),re.matrix.decompose(re.position,re.quaternion,re.scale),re.updateMatrixWorld(!0),re.projectionMatrix.copy(G.projectionMatrix),re.projectionMatrixInverse.copy(G.projectionMatrixInverse),re.isPerspectiveCamera&&(re.fov=2*La*Math.atan(1/re.projectionMatrix.elements[5]),re.zoom=1)})(W,x,oe)},this.getCamera=function(){return x},this.getFoveation=function(){if(p!==null||d!==null)return c},this.setFoveation=function(W){c=W,p!==null&&(p.fixedFoveation=W),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=W)},this.hasDepthSensing=function(){return b.texture!==null},this.getDepthSensingMesh=function(){return b.getMesh(x)},this.getCameraTexture=function(W){return m[W]};let $=null,H=new sm;H.setAnimationLoop(function(W,J){if(h=J.getViewerPose(l||s),v=J,h!==null){let ee=h.views;d!==null&&(e.setRenderTargetFramebuffer(M,d.framebuffer),e.setRenderTarget(M));let oe=!1;ee.length!==x.cameras.length&&(x.cameras.length=0,oe=!0);for(let re=0;re<ee.length;re++){let G=ee[re],I=null;if(d!==null)I=d.getViewport(G);else{let Y=u.getViewSubImage(p,G);I=Y.viewport,re===0&&(e.setRenderTargetTextures(M,Y.colorTexture,Y.depthStencilTexture),e.setRenderTarget(M))}let z=O[re];z===void 0&&(z=new Qt,z.layers.enable(re),z.viewport=new ft,O[re]=z),z.matrix.fromArray(G.transform.matrix),z.matrix.decompose(z.position,z.quaternion,z.scale),z.projectionMatrix.fromArray(G.projectionMatrix),z.projectionMatrixInverse.copy(z.projectionMatrix).invert(),z.viewport.set(I.x,I.y,I.width,I.height),re===0&&(x.matrix.copy(z.matrix),x.matrix.decompose(x.position,x.quaternion,x.scale)),oe===!0&&x.cameras.push(z)}let fe=r.enabledFeatures;if(fe&&fe.includes("depth-sensing")&&r.depthUsage=="gpu-optimized"&&f){u=i.getBinding();let re=u.getDepthInformation(ee[0]);re&&re.isValid&&re.texture&&b.init(re,r.renderState)}if(fe&&fe.includes("camera-access")&&f){e.state.unbindTexture(),u=i.getBinding();for(let re=0;re<ee.length;re++){let G=ee[re].camera;if(G){let I=m[G];I||(I=new Fs,m[G]=I);let z=u.getCameraImage(G);I.sourceTexture=z}}}}for(let ee=0;ee<S.length;ee++){let oe=y[ee],fe=S[ee];oe!==null&&fe!==void 0&&fe.update(oe,J,l||s)}$&&$(W,J),J.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:J}),v=null}),this.setAnimationLoop=function(W){$=W},this.dispose=function(){}}},f1=new Be,dm=new Ve;function m1(n,e){function t(r,a){r.matrixAutoUpdate===!0&&r.updateMatrix(),a.value.copy(r.matrix)}function i(r,a){r.opacity.value=a.opacity,a.color&&r.diffuse.value.copy(a.color),a.emissive&&r.emissive.value.copy(a.emissive).multiplyScalar(a.emissiveIntensity),a.map&&(r.map.value=a.map,t(a.map,r.mapTransform)),a.alphaMap&&(r.alphaMap.value=a.alphaMap,t(a.alphaMap,r.alphaMapTransform)),a.bumpMap&&(r.bumpMap.value=a.bumpMap,t(a.bumpMap,r.bumpMapTransform),r.bumpScale.value=a.bumpScale,a.side===cn&&(r.bumpScale.value*=-1)),a.normalMap&&(r.normalMap.value=a.normalMap,t(a.normalMap,r.normalMapTransform),r.normalScale.value.copy(a.normalScale),a.side===cn&&r.normalScale.value.negate()),a.displacementMap&&(r.displacementMap.value=a.displacementMap,t(a.displacementMap,r.displacementMapTransform),r.displacementScale.value=a.displacementScale,r.displacementBias.value=a.displacementBias),a.emissiveMap&&(r.emissiveMap.value=a.emissiveMap,t(a.emissiveMap,r.emissiveMapTransform)),a.specularMap&&(r.specularMap.value=a.specularMap,t(a.specularMap,r.specularMapTransform)),a.alphaTest>0&&(r.alphaTest.value=a.alphaTest);let s=e.get(a),o=s.envMap,c=s.envMapRotation;o&&(r.envMap.value=o,r.envMapRotation.value.setFromMatrix4(f1.makeRotationFromEuler(c)).transpose(),o.isCubeTexture&&o.isRenderTargetTexture===!1&&r.envMapRotation.value.premultiply(dm),r.reflectivity.value=a.reflectivity,r.ior.value=a.ior,r.refractionRatio.value=a.refractionRatio),a.lightMap&&(r.lightMap.value=a.lightMap,r.lightMapIntensity.value=a.lightMapIntensity,t(a.lightMap,r.lightMapTransform)),a.aoMap&&(r.aoMap.value=a.aoMap,r.aoMapIntensity.value=a.aoMapIntensity,t(a.aoMap,r.aoMapTransform))}return{refreshFogUniforms:function(r,a){a.color.getRGB(r.fogColor.value,Ou(n)),a.isFog?(r.fogNear.value=a.near,r.fogFar.value=a.far):a.isFogExp2&&(r.fogDensity.value=a.density)},refreshMaterialUniforms:function(r,a,s,o,c){a.isNodeMaterial?a.uniformsNeedUpdate=!1:a.isMeshBasicMaterial?i(r,a):a.isMeshLambertMaterial?(i(r,a),a.envMap&&(r.envMapIntensity.value=a.envMapIntensity)):a.isMeshToonMaterial?(i(r,a),(function(l,h){h.gradientMap&&(l.gradientMap.value=h.gradientMap)})(r,a)):a.isMeshPhongMaterial?(i(r,a),(function(l,h){l.specular.value.copy(h.specular),l.shininess.value=Math.max(h.shininess,1e-4)})(r,a),a.envMap&&(r.envMapIntensity.value=a.envMapIntensity)):a.isMeshStandardMaterial?(i(r,a),(function(l,h){l.metalness.value=h.metalness,h.metalnessMap&&(l.metalnessMap.value=h.metalnessMap,t(h.metalnessMap,l.metalnessMapTransform)),l.roughness.value=h.roughness,h.roughnessMap&&(l.roughnessMap.value=h.roughnessMap,t(h.roughnessMap,l.roughnessMapTransform)),h.envMap&&(l.envMapIntensity.value=h.envMapIntensity)})(r,a),a.isMeshPhysicalMaterial&&(function(l,h,u){l.ior.value=h.ior,h.sheen>0&&(l.sheenColor.value.copy(h.sheenColor).multiplyScalar(h.sheen),l.sheenRoughness.value=h.sheenRoughness,h.sheenColorMap&&(l.sheenColorMap.value=h.sheenColorMap,t(h.sheenColorMap,l.sheenColorMapTransform)),h.sheenRoughnessMap&&(l.sheenRoughnessMap.value=h.sheenRoughnessMap,t(h.sheenRoughnessMap,l.sheenRoughnessMapTransform))),h.clearcoat>0&&(l.clearcoat.value=h.clearcoat,l.clearcoatRoughness.value=h.clearcoatRoughness,h.clearcoatMap&&(l.clearcoatMap.value=h.clearcoatMap,t(h.clearcoatMap,l.clearcoatMapTransform)),h.clearcoatRoughnessMap&&(l.clearcoatRoughnessMap.value=h.clearcoatRoughnessMap,t(h.clearcoatRoughnessMap,l.clearcoatRoughnessMapTransform)),h.clearcoatNormalMap&&(l.clearcoatNormalMap.value=h.clearcoatNormalMap,t(h.clearcoatNormalMap,l.clearcoatNormalMapTransform),l.clearcoatNormalScale.value.copy(h.clearcoatNormalScale),h.side===cn&&l.clearcoatNormalScale.value.negate())),h.dispersion>0&&(l.dispersion.value=h.dispersion),h.iridescence>0&&(l.iridescence.value=h.iridescence,l.iridescenceIOR.value=h.iridescenceIOR,l.iridescenceThicknessMinimum.value=h.iridescenceThicknessRange[0],l.iridescenceThicknessMaximum.value=h.iridescenceThicknessRange[1],h.iridescenceMap&&(l.iridescenceMap.value=h.iridescenceMap,t(h.iridescenceMap,l.iridescenceMapTransform)),h.iridescenceThicknessMap&&(l.iridescenceThicknessMap.value=h.iridescenceThicknessMap,t(h.iridescenceThicknessMap,l.iridescenceThicknessMapTransform))),h.transmission>0&&(l.transmission.value=h.transmission,l.transmissionSamplerMap.value=u.texture,l.transmissionSamplerSize.value.set(u.width,u.height),h.transmissionMap&&(l.transmissionMap.value=h.transmissionMap,t(h.transmissionMap,l.transmissionMapTransform)),l.thickness.value=h.thickness,h.thicknessMap&&(l.thicknessMap.value=h.thicknessMap,t(h.thicknessMap,l.thicknessMapTransform)),l.attenuationDistance.value=h.attenuationDistance,l.attenuationColor.value.copy(h.attenuationColor)),h.anisotropy>0&&(l.anisotropyVector.value.set(h.anisotropy*Math.cos(h.anisotropyRotation),h.anisotropy*Math.sin(h.anisotropyRotation)),h.anisotropyMap&&(l.anisotropyMap.value=h.anisotropyMap,t(h.anisotropyMap,l.anisotropyMapTransform))),l.specularIntensity.value=h.specularIntensity,l.specularColor.value.copy(h.specularColor),h.specularColorMap&&(l.specularColorMap.value=h.specularColorMap,t(h.specularColorMap,l.specularColorMapTransform)),h.specularIntensityMap&&(l.specularIntensityMap.value=h.specularIntensityMap,t(h.specularIntensityMap,l.specularIntensityMapTransform))})(r,a,c)):a.isMeshMatcapMaterial?(i(r,a),(function(l,h){h.matcap&&(l.matcap.value=h.matcap)})(r,a)):a.isMeshDepthMaterial?i(r,a):a.isMeshDistanceMaterial?(i(r,a),(function(l,h){let u=e.get(h).light;l.referencePosition.value.setFromMatrixPosition(u.matrixWorld),l.nearDistance.value=u.shadow.camera.near,l.farDistance.value=u.shadow.camera.far})(r,a)):a.isMeshNormalMaterial?i(r,a):a.isLineBasicMaterial?((function(l,h){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,h.map&&(l.map.value=h.map,t(h.map,l.mapTransform))})(r,a),a.isLineDashedMaterial&&(function(l,h){l.dashSize.value=h.dashSize,l.totalSize.value=h.dashSize+h.gapSize,l.scale.value=h.scale})(r,a)):a.isPointsMaterial?(function(l,h,u,p){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,l.size.value=h.size*u,l.scale.value=.5*p,h.map&&(l.map.value=h.map,t(h.map,l.uvTransform)),h.alphaMap&&(l.alphaMap.value=h.alphaMap,t(h.alphaMap,l.alphaMapTransform)),h.alphaTest>0&&(l.alphaTest.value=h.alphaTest)})(r,a,s,o):a.isSpriteMaterial?(function(l,h){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,l.rotation.value=h.rotation,h.map&&(l.map.value=h.map,t(h.map,l.mapTransform)),h.alphaMap&&(l.alphaMap.value=h.alphaMap,t(h.alphaMap,l.alphaMapTransform)),h.alphaTest>0&&(l.alphaTest.value=h.alphaTest)})(r,a):a.isShadowMaterial?(r.color.value.copy(a.color),r.opacity.value=a.opacity):a.isShaderMaterial&&(a.uniformsNeedUpdate=!1)}}}function g1(n,e,t,i){let r={},a={},s=[],o=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function c(p,d,v,f){if((function(b,m,g,_){let M=b.value,S=m+"_"+g;if(_[S]===void 0)return typeof M=="number"||typeof M=="boolean"?_[S]=M:ArrayBuffer.isView(M)?_[S]=M.slice():_[S]=M.clone(),!0;{let y=_[S];if(typeof M=="number"||typeof M=="boolean"){if(y!==M)return _[S]=M,!0}else{if(ArrayBuffer.isView(M))return!0;if(y.equals(M)===!1)return y.copy(M),!0}}return!1})(p,d,v,f)===!0){let b=p.__offset,m=p.value;if(Array.isArray(m)){let g=0;for(let _=0;_<m.length;_++){let M=m[_],S=h(M);l(M,p.__data,g),typeof M=="number"||typeof M=="boolean"||M.isMatrix3||ArrayBuffer.isView(M)||(g+=S.storage/Float32Array.BYTES_PER_ELEMENT)}}else l(m,p.__data,0);n.bufferSubData(n.UNIFORM_BUFFER,b,p.__data)}}function l(p,d,v){typeof p=="number"||typeof p=="boolean"?d[0]=p:p.isMatrix3?(d[0]=p.elements[0],d[1]=p.elements[1],d[2]=p.elements[2],d[3]=0,d[4]=p.elements[3],d[5]=p.elements[4],d[6]=p.elements[5],d[7]=0,d[8]=p.elements[6],d[9]=p.elements[7],d[10]=p.elements[8],d[11]=0):ArrayBuffer.isView(p)?d.set(new p.constructor(p.buffer,p.byteOffset,d.length)):p.toArray(d,v)}function h(p){let d={boundary:0,storage:0};return typeof p=="number"||typeof p=="boolean"?(d.boundary=4,d.storage=4):p.isVector2?(d.boundary=8,d.storage=8):p.isVector3||p.isColor?(d.boundary=16,d.storage=12):p.isVector4?(d.boundary=16,d.storage=16):p.isMatrix3?(d.boundary=48,d.storage=48):p.isMatrix4?(d.boundary=64,d.storage=64):p.isTexture?Ne("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(p)?(d.boundary=16,d.storage=p.byteLength):Ne("WebGLRenderer: Unsupported uniform value type.",p),d}function u(p){let d=p.target;d.removeEventListener("dispose",u);let v=s.indexOf(d.__bindingPointIndex);s.splice(v,1),n.deleteBuffer(r[d.id]),delete r[d.id],delete a[d.id]}return{bind:function(p,d){let v=d.program;i.uniformBlockBinding(p,v)},update:function(p,d){let v=r[p.id];v===void 0&&((function(m){let g=m.uniforms,_=0,M=16;for(let y=0,w=g.length;y<w;y++){let P=Array.isArray(g[y])?g[y]:[g[y]];for(let R=0,T=P.length;R<T;R++){let O=P[R],x=Array.isArray(O.value)?O.value:[O.value];for(let D=0,N=x.length;D<N;D++){let C=h(x[D]),L=_%M,U=L%C.boundary,X=L+U;_+=U,X!==0&&M-X<C.storage&&(_+=M-X),O.__data=new Float32Array(C.storage/Float32Array.BYTES_PER_ELEMENT),O.__offset=_,_+=C.storage}}}let S=_%M;S>0&&(_+=M-S),m.__size=_,m.__cache={}})(p),v=(function(m){let g=(function(){for(let y=0;y<o;y++)if(s.indexOf(y)===-1)return s.push(y),y;return Oe("WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0})();m.__bindingPointIndex=g;let _=n.createBuffer(),M=m.__size,S=m.usage;return n.bindBuffer(n.UNIFORM_BUFFER,_),n.bufferData(n.UNIFORM_BUFFER,M,S),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,g,_),_})(p),r[p.id]=v,p.addEventListener("dispose",u));let f=d.program;i.updateUBOMapping(p,f);let b=e.render.frame;a[p.id]!==b&&((function(m){let g=r[m.id],_=m.uniforms,M=m.__cache;n.bindBuffer(n.UNIFORM_BUFFER,g);for(let S=0,y=_.length;S<y;S++){let w=_[S];if(Array.isArray(w))for(let P=0,R=w.length;P<R;P++)c(w[P],S,P,M);else c(w,S,0,M)}n.bindBuffer(n.UNIFORM_BUFFER,null)})(p),a[p.id]=b)},dispose:function(){for(let p in r)n.deleteBuffer(r[p]);s=[],r={},a={}}}}dm.set(-1,0,0,0,1,0,0,0,1);var v1=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Ei=null,io=class{constructor(e={}){let{canvas:t=Cf(),context:i=null,depth:r=!0,stencil:a=!1,alpha:s=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:p=!1,outputBufferType:d=Nn}=e,v;if(this.isWebGLRenderer=!0,i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");v=i.getContextAttributes().alpha}else v=s;let f=d,b=new Set([tu,eu,Xl]),m=new Set([Nn,$i,ja,Ya,Vl,Wl]),g=new Uint32Array(4),_=new Int32Array(4),M=new F,S=null,y=null,w=[],P=[],R=null;this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=si,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,O=!1,x=null,D=null,N=null,C=null;this._outputColorSpace=ln;let L=0,U=0,X=null,Z=-1,V=null,$=new ft,H=new ft,W=null,J=new be(0),ee=0,oe=t.width,fe=t.height,re=1,G=null,I=null,z=new ft(0,0,oe,fe),Y=new ft(0,0,oe,fe),A=!1,j=new Wi,q=!1,B=!1,te=new Be,ae=new F,se=new ft,pe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Ee=!1;function Te(){return X===null?re:1}let xe,Ue,ue,ge,me,Se,vt,ut,Ut,fn,De,pt,Ke,Jt,yt,Vt,Pt,kn,$n,Ir,pi,nr,wo,Q=i;function qd(k,ne){return t.getContext(k,ne)}try{let k={alpha:!0,depth:r,stencil:a,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"185"}`),t.addEventListener("webglcontextlost",Yd,!1),t.addEventListener("webglcontextrestored",$d,!1),t.addEventListener("webglcontextcreationerror",Zd,!1),Q===null){let ne="webgl2";if(Q=qd(ne,k),Q===null)throw qd(ne)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}}catch(k){throw Oe("WebGLRenderer: "+k.message),k}function jd(){xe=new W0(Q),xe.init(),pi=new p1(Q,xe),Ue=new z0(Q,xe,e,pi),ue=new u1(Q,xe),Ue.reversedDepthBuffer&&p&&ue.buffers.depth.setReversed(!0),D=Q.createFramebuffer(),N=Q.createFramebuffer(),C=Q.createFramebuffer(),ge=new j0(Q),me=new e1,Se=new d1(Q,xe,ue,me,Ue,pi,ge),vt=new V0(T),ut=new U0(Q),nr=new B0(Q,ut),Ut=new X0(Q,ut,ge,nr),fn=new $0(Q,Ut,ut,nr,ge),kn=new Y0(Q,Ue,Se),yt=new G0(me),De=new Qv(T,vt,xe,Ue,nr,yt),pt=new m1(T,me),Ke=new n1,Jt=new o1(xe),Pt=new F0(T,vt,ue,fn,v,c),Vt=new h1(T,fn,Ue),wo=new g1(Q,ge,Ue,ue),$n=new k0(Q,xe,ge),Ir=new q0(Q,xe,ge),ge.programs=De.programs,T.capabilities=Ue,T.extensions=xe,T.properties=me,T.renderLists=Ke,T.shadowMap=Vt,T.state=ue,T.info=ge}jd(),f!==Nn&&(R=new J0(f,t.width,t.height,o,r,a));let kt=new rd(T,Q);function Yd(k){k.preventDefault(),Nu("WebGLRenderer: Context Lost."),O=!0}function $d(){Nu("WebGLRenderer: Context Restored."),O=!1;let k=ge.autoReset,ne=Vt.enabled,le=Vt.autoUpdate,he=Vt.needsUpdate,ce=Vt.type;jd(),ge.autoReset=k,Vt.enabled=ne,Vt.autoUpdate=le,Vt.needsUpdate=he,Vt.type=ce}function Zd(k){Oe("WebGLRenderer: A WebGL context could not be created. Reason: ",k.statusMessage)}function Jd(k){let ne=k.target;ne.removeEventListener("dispose",Jd),(function(le){(function(he){let ce=me.get(he).programs;ce!==void 0&&(ce.forEach(function(ve){De.releaseProgram(ve)}),he.isShaderMaterial&&De.releaseShaderCache(he))})(le),me.remove(le)})(ne)}function Kd(k,ne,le){k.transparent===!0&&k.side===bi&&k.forceSinglePass===!1?(k.side=cn,k.needsUpdate=!0,To(k,ne,le),k.side=Va,k.needsUpdate=!0,To(k,ne,le),k.side=bi):To(k,ne,le)}this.xr=kt,this.getContext=function(){return Q},this.getContextAttributes=function(){return Q.getContextAttributes()},this.forceContextLoss=function(){let k=xe.get("WEBGL_lose_context");k&&k.loseContext()},this.forceContextRestore=function(){let k=xe.get("WEBGL_lose_context");k&&k.restoreContext()},this.getPixelRatio=function(){return re},this.setPixelRatio=function(k){k!==void 0&&(re=k,this.setSize(oe,fe,!1))},this.getSize=function(k){return k.set(oe,fe)},this.setSize=function(k,ne,le=!0){kt.isPresenting?Ne("WebGLRenderer: Can't change size while VR device is presenting."):(oe=k,fe=ne,t.width=Math.floor(k*re),t.height=Math.floor(ne*re),le===!0&&(t.style.width=k+"px",t.style.height=ne+"px"),R!==null&&R.setSize(t.width,t.height),this.setViewport(0,0,k,ne))},this.getDrawingBufferSize=function(k){return k.set(oe*re,fe*re).floor()},this.setDrawingBufferSize=function(k,ne,le){oe=k,fe=ne,re=le,t.width=Math.floor(k*le),t.height=Math.floor(ne*le),this.setViewport(0,0,k,ne)},this.setEffects=function(k){if(f!==Nn){if(k){for(let ne=0;ne<k.length;ne++)if(k[ne].isOutputPass===!0){Ne("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}R.setEffects(k||[])}else Oe("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.")},this.getCurrentViewport=function(k){return k.copy($)},this.getViewport=function(k){return k.copy(z)},this.setViewport=function(k,ne,le,he){k.isVector4?z.set(k.x,k.y,k.z,k.w):z.set(k,ne,le,he),ue.viewport($.copy(z).multiplyScalar(re).round())},this.getScissor=function(k){return k.copy(Y)},this.setScissor=function(k,ne,le,he){k.isVector4?Y.set(k.x,k.y,k.z,k.w):Y.set(k,ne,le,he),ue.scissor(H.copy(Y).multiplyScalar(re).round())},this.getScissorTest=function(){return A},this.setScissorTest=function(k){ue.setScissorTest(A=k)},this.setOpaqueSort=function(k){G=k},this.setTransparentSort=function(k){I=k},this.getClearColor=function(k){return k.copy(Pt.getClearColor())},this.setClearColor=function(){Pt.setClearColor(...arguments)},this.getClearAlpha=function(){return Pt.getClearAlpha()},this.setClearAlpha=function(){Pt.setClearAlpha(...arguments)},this.clear=function(k=!0,ne=!0,le=!0){let he=0;if(k){let ce=!1;if(X!==null){let ve=X.texture.format;ce=b.has(ve)}if(ce){let ve=X.texture.type,_e=m.has(ve),Ae=Pt.getClearColor(),Ce=Pt.getClearAlpha(),ze=Ae.r,it=Ae.g,at=Ae.b;_e?(g[0]=ze,g[1]=it,g[2]=at,g[3]=Ce,Q.clearBufferuiv(Q.COLOR,0,g)):(_[0]=ze,_[1]=it,_[2]=at,_[3]=Ce,Q.clearBufferiv(Q.COLOR,0,_))}else he|=Q.COLOR_BUFFER_BIT}ne&&(he|=Q.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),le&&(he|=Q.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),he!==0&&Q.clear(he)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(k){k.setRenderer(this),x=k},this.dispose=function(){t.removeEventListener("webglcontextlost",Yd,!1),t.removeEventListener("webglcontextrestored",$d,!1),t.removeEventListener("webglcontextcreationerror",Zd,!1),Pt.dispose(),Ke.dispose(),Jt.dispose(),me.dispose(),vt.dispose(),fn.dispose(),nr.dispose(),wo.dispose(),De.dispose(),kt.dispose(),kt.removeEventListener("sessionstart",Qd),kt.removeEventListener("sessionend",ep),Lr.stop()},this.renderBufferDirect=function(k,ne,le,he,ce,ve){ne===null&&(ne=pe);let _e=ce.isMesh&&ce.matrixWorld.determinantAffine()<0,Ae=(function(tt,Et,Kt,Ge,Xe){Et.isScene!==!0&&(Et=pe),Se.resetTextureUnits();let Zn=Et.fog,kc=Ge.isMeshStandardMaterial||Ge.isMeshLambertMaterial||Ge.isMeshPhongMaterial?Et.environment:null,Ao=X===null?T.outputColorSpace:X.isXRRenderTarget===!0?X.texture.colorSpace:nt.workingColorSpace,ms=Ge.isMeshStandardMaterial||Ge.isMeshLambertMaterial&&!Ge.envMap||Ge.isMeshPhongMaterial&&!Ge.envMap,fi=vt.get(Ge.envMap||kc,ms),ua=Ge.vertexColors===!0&&!!Kt.attributes.color&&Kt.attributes.color.itemSize===4,Ni=!!Kt.attributes.tangent&&(!!Ge.normalMap||Ge.anisotropy>0),zc=!!Kt.morphAttributes.position,da=!!Kt.morphAttributes.normal,Zg=!!Kt.morphAttributes.color,sp=si;Ge.toneMapped&&(X!==null&&X.isXRRenderTarget!==!0||(sp=T.toneMapping));let op=Kt.morphAttributes.position||Kt.morphAttributes.normal||Kt.morphAttributes.color,Jg=op!==void 0?op.length:0,He=me.get(Ge),Dr=y.state.lights;if(q===!0&&(B===!0||tt!==V)){let Gt=tt===V&&Ge.id===Z;yt.setState(Ge,tt,Gt)}let Jn=!1;Ge.version===He.__version?He.needsLights&&He.lightsStateVersion!==Dr.state.version||He.outputColorSpace!==Ao||Xe.isBatchedMesh&&He.batching===!1?Jn=!0:Xe.isBatchedMesh||He.batching!==!0?Xe.isBatchedMesh&&He.batchingColor===!0&&Xe.colorTexture===null||Xe.isBatchedMesh&&He.batchingColor===!1&&Xe.colorTexture!==null||Xe.isInstancedMesh&&He.instancing===!1?Jn=!0:Xe.isInstancedMesh||He.instancing!==!0?Xe.isSkinnedMesh&&He.skinning===!1?Jn=!0:Xe.isSkinnedMesh||He.skinning!==!0?Xe.isInstancedMesh&&He.instancingColor===!0&&Xe.instanceColor===null||Xe.isInstancedMesh&&He.instancingColor===!1&&Xe.instanceColor!==null||Xe.isInstancedMesh&&He.instancingMorph===!0&&Xe.morphTexture===null||Xe.isInstancedMesh&&He.instancingMorph===!1&&Xe.morphTexture!==null||He.envMap!==fi||Ge.fog===!0&&He.fog!==Zn?Jn=!0:He.numClippingPlanes===void 0||He.numClippingPlanes===yt.numPlanes&&He.numIntersection===yt.numIntersection?(He.vertexAlphas!==ua||He.vertexTangents!==Ni||He.morphTargets!==zc||He.morphNormals!==da||He.morphColors!==Zg||He.toneMapping!==sp||He.morphTargetsCount!==Jg||!!He.lightProbeGrid!=y.state.lightProbeGridArray.length>0)&&(Jn=!0):Jn=!0:Jn=!0:Jn=!0:Jn=!0:(Jn=!0,He.__version=Ge.version);let ir=He.currentProgram;Jn===!0&&(ir=To(Ge,Et,Xe),x&&Ge.isNodeMaterial&&x.onUpdateProgram(Ge,ir,He));let lp=!1,pa=!1,Gc=!1,Tt=ir.getUniforms(),zn=He.uniforms;if(ue.useProgram(ir.program)&&(lp=!0,pa=!0,Gc=!0),Ge.id!==Z&&(Z=Ge.id,pa=!0),He.needsLights){let Gt=(function(gi,Vc){if(gi.length===0)return null;if(gi.length===1)return gi[0].texture!==null?gi[0]:null;M.setFromMatrixPosition(Vc.matrixWorld);for(let fa=0,Kg=gi.length;fa<Kg;fa++){let Wc=gi[fa];if(Wc.texture!==null&&Wc.boundingBox.containsPoint(M))return Wc}return null})(y.state.lightProbeGridArray,Xe);He.lightProbeGrid!==Gt&&(He.lightProbeGrid=Gt,pa=!0)}if(lp||V!==tt){ue.buffers.depth.getReversed()&&tt.reversedDepth!==!0&&(tt._reversedDepth=!0,tt.updateProjectionMatrix()),Tt.setValue(Q,"projectionMatrix",tt.projectionMatrix),Tt.setValue(Q,"viewMatrix",tt.matrixWorldInverse);let Gt=Tt.map.cameraPosition;Gt!==void 0&&Gt.setValue(Q,ae.setFromMatrixPosition(tt.matrixWorld)),Ue.logarithmicDepthBuffer&&Tt.setValue(Q,"logDepthBufFC",2/(Math.log(tt.far+1)/Math.LN2)),(Ge.isMeshPhongMaterial||Ge.isMeshToonMaterial||Ge.isMeshLambertMaterial||Ge.isMeshBasicMaterial||Ge.isMeshStandardMaterial||Ge.isShaderMaterial)&&Tt.setValue(Q,"isOrthographic",tt.isOrthographicCamera===!0),V!==tt&&(V=tt,pa=!0,Gc=!0)}if(He.needsLights&&(Dr.state.directionalShadowMap.length>0&&Tt.setValue(Q,"directionalShadowMap",Dr.state.directionalShadowMap,Se),Dr.state.spotShadowMap.length>0&&Tt.setValue(Q,"spotShadowMap",Dr.state.spotShadowMap,Se),Dr.state.pointShadowMap.length>0&&Tt.setValue(Q,"pointShadowMap",Dr.state.pointShadowMap,Se)),Xe.isSkinnedMesh){Tt.setOptional(Q,Xe,"bindMatrix"),Tt.setOptional(Q,Xe,"bindMatrixInverse");let Gt=Xe.skeleton;Gt&&(Gt.boneTexture===null&&Gt.computeBoneTexture(),Tt.setValue(Q,"boneTexture",Gt.boneTexture,Se))}Xe.isBatchedMesh&&(Tt.setOptional(Q,Xe,"batchingTexture"),Tt.setValue(Q,"batchingTexture",Xe._matricesTexture,Se),Tt.setOptional(Q,Xe,"batchingIdTexture"),Tt.setValue(Q,"batchingIdTexture",Xe._indirectTexture,Se),Tt.setOptional(Q,Xe,"batchingColorTexture"),Xe._colorsTexture!==null&&Tt.setValue(Q,"batchingColorTexture",Xe._colorsTexture,Se));let Hc=Kt.morphAttributes;if(Hc.position===void 0&&Hc.normal===void 0&&Hc.color===void 0||kn.update(Xe,Kt,ir),(pa||He.receiveShadow!==Xe.receiveShadow)&&(He.receiveShadow=Xe.receiveShadow,Tt.setValue(Q,"receiveShadow",Xe.receiveShadow)),(Ge.isMeshStandardMaterial||Ge.isMeshLambertMaterial||Ge.isMeshPhongMaterial)&&Ge.envMap===null&&Et.environment!==null&&(zn.envMapIntensity.value=Et.environmentIntensity),zn.dfgLUT!==void 0&&(zn.dfgLUT.value=(Ei===null&&(Ei=new ii(v1,16,16,Zr,wi),Ei.name="DFG_LUT",Ei.minFilter=It,Ei.magFilter=It,Ei.wrapS=dr,Ei.wrapT=dr,Ei.generateMipmaps=!1,Ei.needsUpdate=!0),Ei)),pa){if(Tt.setValue(Q,"toneMappingExposure",T.toneMappingExposure),He.needsLights&&(Kn=Gc,(mi=zn).ambientLightColor.needsUpdate=Kn,mi.lightProbe.needsUpdate=Kn,mi.directionalLights.needsUpdate=Kn,mi.directionalLightShadows.needsUpdate=Kn,mi.pointLights.needsUpdate=Kn,mi.pointLightShadows.needsUpdate=Kn,mi.spotLights.needsUpdate=Kn,mi.spotLightShadows.needsUpdate=Kn,mi.rectAreaLights.needsUpdate=Kn,mi.hemisphereLights.needsUpdate=Kn),Zn&&Ge.fog===!0&&pt.refreshFogUniforms(zn,Zn),pt.refreshMaterialUniforms(zn,Ge,re,fe,y.state.transmissionRenderTarget[tt.id]),He.needsLights&&He.lightProbeGrid){let Gt=He.lightProbeGrid;zn.probesSH.value=Gt.texture,zn.probesMin.value.copy(Gt.boundingBox.min),zn.probesMax.value.copy(Gt.boundingBox.max),zn.probesResolution.value.copy(Gt.resolution)}Ka.upload(Q,rp(He),zn,Se)}var mi,Kn;if(Ge.isShaderMaterial&&Ge.uniformsNeedUpdate===!0&&(Ka.upload(Q,rp(He),zn,Se),Ge.uniformsNeedUpdate=!1),Ge.isSpriteMaterial&&Tt.setValue(Q,"center",Xe.center),Tt.setValue(Q,"modelViewMatrix",Xe.modelViewMatrix),Tt.setValue(Q,"normalMatrix",Xe.normalMatrix),Tt.setValue(Q,"modelMatrix",Xe.matrixWorld),Ge.uniformsGroups!==void 0){let Gt=Ge.uniformsGroups;for(let gi=0,Vc=Gt.length;gi<Vc;gi++){let fa=Gt[gi];wo.update(fa,ir),wo.bind(fa,ir)}}return ir})(k,ne,le,he,ce);ue.setMaterial(he,_e);let Ce=le.index,ze=1;if(he.wireframe===!0){if(Ce=Ut.getWireframeAttribute(le),Ce===void 0)return;ze=2}let it=le.drawRange,at=le.attributes.position,Fe=it.start*ze,lt=(it.start+it.count)*ze;ve!==null&&(Fe=Math.max(Fe,ve.start*ze),lt=Math.min(lt,(ve.start+ve.count)*ze)),Ce!==null?(Fe=Math.max(Fe,0),lt=Math.min(lt,Ce.count)):at!=null&&(Fe=Math.max(Fe,0),lt=Math.min(lt,at.count));let Wt=lt-Fe;if(Wt<0||Wt===1/0)return;let zt;nr.setup(ce,he,Ae,le,Ce);let wt=$n;if(Ce!==null&&(zt=ut.get(Ce),wt=Ir,wt.setIndex(zt)),ce.isMesh)he.wireframe===!0?(ue.setLineWidth(he.wireframeLinewidth*Te()),wt.setMode(Q.LINES)):wt.setMode(Q.TRIANGLES);else if(ce.isLine){let tt=he.linewidth;tt===void 0&&(tt=1),ue.setLineWidth(tt*Te()),ce.isLineSegments?wt.setMode(Q.LINES):ce.isLineLoop?wt.setMode(Q.LINE_LOOP):wt.setMode(Q.LINE_STRIP)}else ce.isPoints?wt.setMode(Q.POINTS):ce.isSprite&&wt.setMode(Q.TRIANGLES);if(ce.isBatchedMesh)if(xe.get("WEBGL_multi_draw"))wt.renderMultiDraw(ce._multiDrawStarts,ce._multiDrawCounts,ce._multiDrawCount);else{let tt=ce._multiDrawStarts,Et=ce._multiDrawCounts,Kt=ce._multiDrawCount,Ge=Ce?ut.get(Ce).bytesPerElement:1,Xe=me.get(he).currentProgram.getUniforms();for(let Zn=0;Zn<Kt;Zn++)Xe.setValue(Q,"_gl_DrawID",Zn),wt.render(tt[Zn]/Ge,Et[Zn])}else if(ce.isInstancedMesh)wt.renderInstances(Fe,Wt,ce.count);else if(le.isInstancedBufferGeometry){let tt=le._maxInstanceCount!==void 0?le._maxInstanceCount:1/0,Et=Math.min(le.instanceCount,tt);wt.renderInstances(Fe,Wt,Et)}else wt.render(Fe,Wt)},this.compile=function(k,ne,le=null){le===null&&(le=k),y=Jt.get(le),y.init(ne),P.push(y),le.traverseVisible(function(ce){ce.isLight&&ce.layers.test(ne.layers)&&(y.pushLight(ce),ce.castShadow&&y.pushShadow(ce))}),k!==le&&k.traverseVisible(function(ce){ce.isLight&&ce.layers.test(ne.layers)&&(y.pushLight(ce),ce.castShadow&&y.pushShadow(ce))}),y.setupLights();let he=new Set;return k.traverse(function(ce){if(!(ce.isMesh||ce.isPoints||ce.isLine||ce.isSprite))return;let ve=ce.material;if(ve)if(Array.isArray(ve))for(let _e=0;_e<ve.length;_e++){let Ae=ve[_e];Kd(Ae,le,ce),he.add(Ae)}else Kd(ve,le,ce),he.add(ve)}),y=P.pop(),he},this.compileAsync=function(k,ne,le=null){let he=this.compile(k,ne,le);return new Promise(ce=>{function ve(){he.forEach(function(_e){me.get(_e).currentProgram.isReady()&&he.delete(_e)}),he.size!==0?setTimeout(ve,10):ce(k)}xe.get("KHR_parallel_shader_compile")!==null?ve():setTimeout(ve,10)})};let Fc=null;function Qd(){Lr.stop()}function ep(){Lr.start()}let Lr=new sm;function Bc(k,ne,le,he){if(k.visible===!1)return;if(k.layers.test(ne.layers)){if(k.isGroup)le=k.renderOrder;else if(k.isLOD)k.autoUpdate===!0&&k.update(ne);else if(k.isLightProbeGrid)y.pushLightProbeGrid(k);else if(k.isLight)y.pushLight(k),k.castShadow&&y.pushShadow(k);else if(k.isSprite){if(!k.frustumCulled||j.intersectsSprite(k)){he&&se.setFromMatrixPosition(k.matrixWorld).applyMatrix4(te);let ve=fn.update(k),_e=k.material;_e.visible&&S.push(k,ve,_e,le,se.z,null)}}else if((k.isMesh||k.isLine||k.isPoints)&&(!k.frustumCulled||j.intersectsObject(k))){let ve=fn.update(k),_e=k.material;if(he&&(k.boundingSphere!==void 0?(k.boundingSphere===null&&k.computeBoundingSphere(),se.copy(k.boundingSphere.center)):(ve.boundingSphere===null&&ve.computeBoundingSphere(),se.copy(ve.boundingSphere.center)),se.applyMatrix4(k.matrixWorld).applyMatrix4(te)),Array.isArray(_e)){let Ae=ve.groups;for(let Ce=0,ze=Ae.length;Ce<ze;Ce++){let it=Ae[Ce],at=_e[it.materialIndex];at&&at.visible&&S.push(k,ve,at,le,se.z,it)}}else _e.visible&&S.push(k,ve,_e,le,se.z,null)}}let ce=k.children;for(let ve=0,_e=ce.length;ve<_e;ve++)Bc(ce[ve],ne,le,he)}function tp(k,ne,le,he){let{opaque:ce,transmissive:ve,transparent:_e}=k;y.setupLightsView(le),q===!0&&yt.setGlobalState(T.clippingPlanes,le),he&&ue.viewport($.copy(he)),ce.length>0&&Eo(ce,ne,le),ve.length>0&&Eo(ve,ne,le),_e.length>0&&Eo(_e,ne,le),ue.buffers.depth.setTest(!0),ue.buffers.depth.setMask(!0),ue.buffers.color.setMask(!0),ue.setPolygonOffset(!1)}function np(k,ne,le,he){if((le.isScene===!0?le.overrideMaterial:null)!==null)return;if(y.state.transmissionRenderTarget[he.id]===void 0){let at=xe.has("EXT_color_buffer_half_float")||xe.has("EXT_color_buffer_float");y.state.transmissionRenderTarget[he.id]=new Rn(1,1,{generateMipmaps:!0,type:at?wi:Nn,minFilter:oi,samples:Math.max(4,Ue.samples),stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:nt.workingColorSpace})}let ce=y.state.transmissionRenderTarget[he.id],ve=he.viewport||$;ce.setSize(ve.z*T.transmissionResolutionScale,ve.w*T.transmissionResolutionScale);let _e=T.getRenderTarget(),Ae=T.getActiveCubeFace(),Ce=T.getActiveMipmapLevel();T.setRenderTarget(ce),T.getClearColor(J),ee=T.getClearAlpha(),ee<1&&T.setClearColor(16777215,.5),T.clear(),Ee&&Pt.render(le);let ze=T.toneMapping;T.toneMapping=si;let it=he.viewport;if(he.viewport!==void 0&&(he.viewport=void 0),y.setupLightsView(he),q===!0&&yt.setGlobalState(T.clippingPlanes,he),Eo(k,le,he),Se.updateMultisampleRenderTarget(ce),Se.updateRenderTargetMipmap(ce),xe.has("WEBGL_multisampled_render_to_texture")===!1){let at=!1;for(let Fe=0,lt=ne.length;Fe<lt;Fe++){let Wt=ne[Fe],{object:zt,geometry:wt,material:tt,group:Et}=Wt;if(tt.side===bi&&zt.layers.test(he.layers)){let Kt=tt.side;tt.side=cn,tt.needsUpdate=!0,ip(zt,le,he,wt,tt,Et),tt.side=Kt,tt.needsUpdate=!0,at=!0}}at===!0&&(Se.updateMultisampleRenderTarget(ce),Se.updateRenderTargetMipmap(ce))}T.setRenderTarget(_e,Ae,Ce),T.setClearColor(J,ee),it!==void 0&&(he.viewport=it),T.toneMapping=ze}function Eo(k,ne,le){let he=ne.isScene===!0?ne.overrideMaterial:null;for(let ce=0,ve=k.length;ce<ve;ce++){let _e=k[ce],{object:Ae,geometry:Ce,group:ze}=_e,it=_e.material;it.allowOverride===!0&&he!==null&&(it=he),Ae.layers.test(le.layers)&&ip(Ae,ne,le,Ce,it,ze)}}function ip(k,ne,le,he,ce,ve){k.onBeforeRender(T,ne,le,he,ce,ve),k.modelViewMatrix.multiplyMatrices(le.matrixWorldInverse,k.matrixWorld),k.normalMatrix.getNormalMatrix(k.modelViewMatrix),ce.onBeforeRender(T,ne,le,he,k,ve),ce.transparent===!0&&ce.side===bi&&ce.forceSinglePass===!1?(ce.side=cn,ce.needsUpdate=!0,T.renderBufferDirect(le,ne,he,ce,k,ve),ce.side=Va,ce.needsUpdate=!0,T.renderBufferDirect(le,ne,he,ce,k,ve),ce.side=bi):T.renderBufferDirect(le,ne,he,ce,k,ve),k.onAfterRender(T,ne,le,he,ce,ve)}function To(k,ne,le){ne.isScene!==!0&&(ne=pe);let he=me.get(k),ce=y.state.lights,ve=y.state.shadowsArray,_e=ce.state.version,Ae=De.getParameters(k,ce.state,ve,ne,le,y.state.lightProbeGridArray),Ce=De.getProgramCacheKey(Ae),ze=he.programs;he.environment=k.isMeshStandardMaterial||k.isMeshLambertMaterial||k.isMeshPhongMaterial?ne.environment:null,he.fog=ne.fog;let it=k.isMeshStandardMaterial||k.isMeshLambertMaterial&&!k.envMap||k.isMeshPhongMaterial&&!k.envMap;he.envMap=vt.get(k.envMap||he.environment,it),he.envMapRotation=he.environment!==null&&k.envMap===null?ne.environmentRotation:k.envMapRotation,ze===void 0&&(k.addEventListener("dispose",Jd),ze=new Map,he.programs=ze);let at=ze.get(Ce);if(at!==void 0){if(he.currentProgram===at&&he.lightsStateVersion===_e)return ap(k,Ae),at}else Ae.uniforms=De.getUniforms(k),x!==null&&k.isNodeMaterial&&x.build(k,le,Ae),k.onBeforeCompile(Ae,T),at=De.acquireProgram(Ae,Ce),ze.set(Ce,at),he.uniforms=Ae.uniforms;let Fe=he.uniforms;return(k.isShaderMaterial||k.isRawShaderMaterial)&&k.clipping!==!0||(Fe.clippingPlanes=yt.uniform),ap(k,Ae),he.needsLights=(function(lt){return lt.isMeshLambertMaterial||lt.isMeshToonMaterial||lt.isMeshPhongMaterial||lt.isMeshStandardMaterial||lt.isShadowMaterial||lt.isShaderMaterial&&lt.lights===!0})(k),he.lightsStateVersion=_e,he.needsLights&&(Fe.ambientLightColor.value=ce.state.ambient,Fe.lightProbe.value=ce.state.probe,Fe.directionalLights.value=ce.state.directional,Fe.directionalLightShadows.value=ce.state.directionalShadow,Fe.spotLights.value=ce.state.spot,Fe.spotLightShadows.value=ce.state.spotShadow,Fe.rectAreaLights.value=ce.state.rectArea,Fe.ltc_1.value=ce.state.rectAreaLTC1,Fe.ltc_2.value=ce.state.rectAreaLTC2,Fe.pointLights.value=ce.state.point,Fe.pointLightShadows.value=ce.state.pointShadow,Fe.hemisphereLights.value=ce.state.hemi,Fe.directionalShadowMatrix.value=ce.state.directionalShadowMatrix,Fe.spotLightMatrix.value=ce.state.spotLightMatrix,Fe.spotLightMap.value=ce.state.spotLightMap,Fe.pointShadowMatrix.value=ce.state.pointShadowMatrix),he.lightProbeGrid=y.state.lightProbeGridArray.length>0,he.currentProgram=at,he.uniformsList=null,at}function rp(k){if(k.uniformsList===null){let ne=k.currentProgram.getUniforms();k.uniformsList=Ka.seqWithValue(ne.seq,k.uniforms)}return k.uniformsList}function ap(k,ne){let le=me.get(k);le.outputColorSpace=ne.outputColorSpace,le.batching=ne.batching,le.batchingColor=ne.batchingColor,le.instancing=ne.instancing,le.instancingColor=ne.instancingColor,le.instancingMorph=ne.instancingMorph,le.skinning=ne.skinning,le.morphTargets=ne.morphTargets,le.morphNormals=ne.morphNormals,le.morphColors=ne.morphColors,le.morphTargetsCount=ne.morphTargetsCount,le.numClippingPlanes=ne.numClippingPlanes,le.numIntersection=ne.numClipIntersection,le.vertexAlphas=ne.vertexAlphas,le.vertexTangents=ne.vertexTangents,le.toneMapping=ne.toneMapping}Lr.setAnimationLoop(function(k){Fc&&Fc(k)}),typeof self<"u"&&Lr.setContext(self),this.setAnimationLoop=function(k){Fc=k,kt.setAnimationLoop(k),k===null?Lr.stop():Lr.start()},kt.addEventListener("sessionstart",Qd),kt.addEventListener("sessionend",ep),this.render=function(k,ne){if(ne!==void 0&&ne.isCamera!==!0)return void Oe("WebGLRenderer.render: camera is not an instance of THREE.Camera.");if(O===!0)return;x!==null&&x.renderStart(k,ne);let le=kt.enabled===!0&&kt.isPresenting===!0,he=R!==null&&(X===null||le)&&R.begin(T,X);if(k.matrixWorldAutoUpdate===!0&&k.updateMatrixWorld(),ne.parent===null&&ne.matrixWorldAutoUpdate===!0&&ne.updateMatrixWorld(),kt.enabled!==!0||kt.isPresenting!==!0||R!==null&&R.isCompositing()!==!1||(kt.cameraAutoUpdate===!0&&kt.updateCamera(ne),ne=kt.getCamera()),k.isScene===!0&&k.onBeforeRender(T,k,ne,X),y=Jt.get(k,P.length),y.init(ne),y.state.textureUnits=Se.getTextureUnits(),P.push(y),te.multiplyMatrices(ne.projectionMatrix,ne.matrixWorldInverse),j.setFromProjectionMatrix(te,Hi,ne.reversedDepth),B=this.localClippingEnabled,q=yt.init(this.clippingPlanes,B),S=Ke.get(k,w.length),S.init(),w.push(S),kt.enabled===!0&&kt.isPresenting===!0){let ve=T.xr.getDepthSensingMesh();ve!==null&&Bc(ve,ne,-1/0,T.sortObjects)}Bc(k,ne,0,T.sortObjects),S.finish(),T.sortObjects===!0&&S.sort(G,I,ne.reversedDepth),Ee=kt.enabled===!1||kt.isPresenting===!1||kt.hasDepthSensing()===!1,Ee&&Pt.addToRenderList(S,k),this.info.render.frame++,this.info.autoReset===!0&&this.info.reset(),q===!0&&yt.beginShadows();let ce=y.state.shadowsArray;if(Vt.render(ce,k,ne),q===!0&&yt.endShadows(),(he&&R.hasRenderPass())===!1){let ve=S.opaque,_e=S.transmissive;if(y.setupLights(),ne.isArrayCamera){let Ae=ne.cameras;if(_e.length>0)for(let Ce=0,ze=Ae.length;Ce<ze;Ce++)np(ve,_e,k,Ae[Ce]);Ee&&Pt.render(k);for(let Ce=0,ze=Ae.length;Ce<ze;Ce++){let it=Ae[Ce];tp(S,k,it,it.viewport)}}else _e.length>0&&np(ve,_e,k,ne),Ee&&Pt.render(k),tp(S,k,ne)}X!==null&&U===0&&(Se.updateMultisampleRenderTarget(X),Se.updateRenderTargetMipmap(X)),he&&R.end(T),k.isScene===!0&&k.onAfterRender(T,k,ne),nr.resetDefaultState(),Z=-1,V=null,P.pop(),P.length>0?(y=P[P.length-1],Se.setTextureUnits(y.state.textureUnits),q===!0&&yt.setGlobalState(T.clippingPlanes,y.state.camera)):y=null,w.pop(),S=w.length>0?w[w.length-1]:null,x!==null&&x.renderEnd()},this.getActiveCubeFace=function(){return L},this.getActiveMipmapLevel=function(){return U},this.getRenderTarget=function(){return X},this.setRenderTargetTextures=function(k,ne,le){let he=me.get(k);he.__autoAllocateDepthBuffer=k.resolveDepthBuffer===!1,he.__autoAllocateDepthBuffer===!1&&(he.__useRenderToTexture=!1),me.get(k.texture).__webglTexture=ne,me.get(k.depthTexture).__webglTexture=he.__autoAllocateDepthBuffer?void 0:le,he.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(k,ne){let le=me.get(k);le.__webglFramebuffer=ne,le.__useDefaultFramebuffer=ne===void 0},this.setRenderTarget=function(k,ne=0,le=0){X=k,L=ne,U=le;let he=null,ce=!1,ve=!1;if(k){let _e=me.get(k);if(_e.__useDefaultFramebuffer!==void 0)return ue.bindFramebuffer(Q.FRAMEBUFFER,_e.__webglFramebuffer),$.copy(k.viewport),H.copy(k.scissor),W=k.scissorTest,ue.viewport($),ue.scissor(H),ue.setScissorTest(W),void(Z=-1);if(_e.__webglFramebuffer===void 0)Se.setupRenderTarget(k);else if(_e.__hasExternalTextures)Se.rebindTextures(k,me.get(k.texture).__webglTexture,me.get(k.depthTexture).__webglTexture);else if(k.depthBuffer){let ze=k.depthTexture;if(_e.__boundDepthTexture!==ze){if(ze!==null&&me.has(ze)&&(k.width!==ze.image.width||k.height!==ze.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Se.setupDepthRenderbuffer(k)}}let Ae=k.texture;(Ae.isData3DTexture||Ae.isDataArrayTexture||Ae.isCompressedArrayTexture)&&(ve=!0);let Ce=me.get(k).__webglFramebuffer;k.isWebGLCubeRenderTarget?(he=Array.isArray(Ce[ne])?Ce[ne][le]:Ce[ne],ce=!0):he=k.samples>0&&Se.useMultisampledRTT(k)===!1?me.get(k).__webglMultisampledFramebuffer:Array.isArray(Ce)?Ce[le]:Ce,$.copy(k.viewport),H.copy(k.scissor),W=k.scissorTest}else $.copy(z).multiplyScalar(re).floor(),H.copy(Y).multiplyScalar(re).floor(),W=A;if(le!==0&&(he=D),ue.bindFramebuffer(Q.FRAMEBUFFER,he)&&ue.drawBuffers(k,he),ue.viewport($),ue.scissor(H),ue.setScissorTest(W),ce){let _e=me.get(k.texture);Q.framebufferTexture2D(Q.FRAMEBUFFER,Q.COLOR_ATTACHMENT0,Q.TEXTURE_CUBE_MAP_POSITIVE_X+ne,_e.__webglTexture,le)}else if(ve){let _e=ne;for(let Ae=0;Ae<k.textures.length;Ae++){let Ce=me.get(k.textures[Ae]);Q.framebufferTextureLayer(Q.FRAMEBUFFER,Q.COLOR_ATTACHMENT0+Ae,Ce.__webglTexture,le,_e)}}else if(k!==null&&le!==0){let _e=me.get(k.texture);Q.framebufferTexture2D(Q.FRAMEBUFFER,Q.COLOR_ATTACHMENT0,Q.TEXTURE_2D,_e.__webglTexture,le)}Z=-1},this.readRenderTargetPixels=function(k,ne,le,he,ce,ve,_e,Ae=0){if(!k||!k.isWebGLRenderTarget)return void Oe("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ce=me.get(k).__webglFramebuffer;if(k.isWebGLCubeRenderTarget&&_e!==void 0&&(Ce=Ce[_e]),Ce){ue.bindFramebuffer(Q.FRAMEBUFFER,Ce);try{let ze=k.textures[Ae],it=ze.format,at=ze.type;if(k.textures.length>1&&Q.readBuffer(Q.COLOR_ATTACHMENT0+Ae),!Ue.textureFormatReadable(it))return void Oe("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");if(!Ue.textureTypeReadable(at))return void Oe("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");ne>=0&&ne<=k.width-he&&le>=0&&le<=k.height-ce&&Q.readPixels(ne,le,he,ce,pi.convert(it),pi.convert(at),ve)}finally{let ze=X!==null?me.get(X).__webglFramebuffer:null;ue.bindFramebuffer(Q.FRAMEBUFFER,ze)}}},this.readRenderTargetPixelsAsync=async function(k,ne,le,he,ce,ve,_e,Ae=0){if(!k||!k.isWebGLRenderTarget)throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ce=me.get(k).__webglFramebuffer;if(k.isWebGLCubeRenderTarget&&_e!==void 0&&(Ce=Ce[_e]),Ce){if(ne>=0&&ne<=k.width-he&&le>=0&&le<=k.height-ce){ue.bindFramebuffer(Q.FRAMEBUFFER,Ce);let ze=k.textures[Ae],it=ze.format,at=ze.type;if(k.textures.length>1&&Q.readBuffer(Q.COLOR_ATTACHMENT0+Ae),!Ue.textureFormatReadable(it))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ue.textureTypeReadable(at))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Fe=Q.createBuffer();Q.bindBuffer(Q.PIXEL_PACK_BUFFER,Fe),Q.bufferData(Q.PIXEL_PACK_BUFFER,ve.byteLength,Q.STREAM_READ),Q.readPixels(ne,le,he,ce,pi.convert(it),pi.convert(at),0);let lt=X!==null?me.get(X).__webglFramebuffer:null;ue.bindFramebuffer(Q.FRAMEBUFFER,lt);let Wt=Q.fenceSync(Q.SYNC_GPU_COMMANDS_COMPLETE,0);return Q.flush(),await Pf(Q,Wt,4),Q.bindBuffer(Q.PIXEL_PACK_BUFFER,Fe),Q.getBufferSubData(Q.PIXEL_PACK_BUFFER,0,ve),Q.deleteBuffer(Fe),Q.deleteSync(Wt),ve}throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(k,ne=null,le=0){let he=Math.pow(2,-le),ce=Math.floor(k.image.width*he),ve=Math.floor(k.image.height*he),_e=ne!==null?ne.x:0,Ae=ne!==null?ne.y:0;Se.setTexture2D(k,0),Q.copyTexSubImage2D(Q.TEXTURE_2D,le,0,0,_e,Ae,ce,ve),ue.unbindTexture()},this.copyTextureToTexture=function(k,ne,le=null,he=null,ce=0,ve=0){let _e,Ae,Ce,ze,it,at,Fe,lt,Wt,zt=k.isCompressedTexture?k.mipmaps[ve]:k.image;if(le!==null)_e=le.max.x-le.min.x,Ae=le.max.y-le.min.y,Ce=le.isBox3?le.max.z-le.min.z:1,ze=le.min.x,it=le.min.y,at=le.isBox3?le.min.z:0;else{let fi=Math.pow(2,-ce);_e=Math.floor(zt.width*fi),Ae=Math.floor(zt.height*fi),Ce=k.isDataArrayTexture?zt.depth:k.isData3DTexture?Math.floor(zt.depth*fi):1,ze=0,it=0,at=0}he!==null?(Fe=he.x,lt=he.y,Wt=he.z):(Fe=0,lt=0,Wt=0);let wt=pi.convert(ne.format),tt=pi.convert(ne.type),Et;ne.isData3DTexture?(Se.setTexture3D(ne,0),Et=Q.TEXTURE_3D):ne.isDataArrayTexture||ne.isCompressedArrayTexture?(Se.setTexture2DArray(ne,0),Et=Q.TEXTURE_2D_ARRAY):(Se.setTexture2D(ne,0),Et=Q.TEXTURE_2D),ue.activeTexture(Q.TEXTURE0),ue.pixelStorei(Q.UNPACK_FLIP_Y_WEBGL,ne.flipY),ue.pixelStorei(Q.UNPACK_PREMULTIPLY_ALPHA_WEBGL,ne.premultiplyAlpha),ue.pixelStorei(Q.UNPACK_ALIGNMENT,ne.unpackAlignment);let Kt=ue.getParameter(Q.UNPACK_ROW_LENGTH),Ge=ue.getParameter(Q.UNPACK_IMAGE_HEIGHT),Xe=ue.getParameter(Q.UNPACK_SKIP_PIXELS),Zn=ue.getParameter(Q.UNPACK_SKIP_ROWS),kc=ue.getParameter(Q.UNPACK_SKIP_IMAGES);ue.pixelStorei(Q.UNPACK_ROW_LENGTH,zt.width),ue.pixelStorei(Q.UNPACK_IMAGE_HEIGHT,zt.height),ue.pixelStorei(Q.UNPACK_SKIP_PIXELS,ze),ue.pixelStorei(Q.UNPACK_SKIP_ROWS,it),ue.pixelStorei(Q.UNPACK_SKIP_IMAGES,at);let Ao=k.isDataArrayTexture||k.isData3DTexture,ms=ne.isDataArrayTexture||ne.isData3DTexture;if(k.isDepthTexture){let fi=me.get(k),ua=me.get(ne),Ni=me.get(fi.__renderTarget),zc=me.get(ua.__renderTarget);ue.bindFramebuffer(Q.READ_FRAMEBUFFER,Ni.__webglFramebuffer),ue.bindFramebuffer(Q.DRAW_FRAMEBUFFER,zc.__webglFramebuffer);for(let da=0;da<Ce;da++)Ao&&(Q.framebufferTextureLayer(Q.READ_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,me.get(k).__webglTexture,ce,at+da),Q.framebufferTextureLayer(Q.DRAW_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,me.get(ne).__webglTexture,ve,Wt+da)),Q.blitFramebuffer(ze,it,_e,Ae,Fe,lt,_e,Ae,Q.DEPTH_BUFFER_BIT,Q.NEAREST);ue.bindFramebuffer(Q.READ_FRAMEBUFFER,null),ue.bindFramebuffer(Q.DRAW_FRAMEBUFFER,null)}else if(ce!==0||k.isRenderTargetTexture||me.has(k)){let fi=me.get(k),ua=me.get(ne);ue.bindFramebuffer(Q.READ_FRAMEBUFFER,N),ue.bindFramebuffer(Q.DRAW_FRAMEBUFFER,C);for(let Ni=0;Ni<Ce;Ni++)Ao?Q.framebufferTextureLayer(Q.READ_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,fi.__webglTexture,ce,at+Ni):Q.framebufferTexture2D(Q.READ_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,Q.TEXTURE_2D,fi.__webglTexture,ce),ms?Q.framebufferTextureLayer(Q.DRAW_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,ua.__webglTexture,ve,Wt+Ni):Q.framebufferTexture2D(Q.DRAW_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,Q.TEXTURE_2D,ua.__webglTexture,ve),ce!==0?Q.blitFramebuffer(ze,it,_e,Ae,Fe,lt,_e,Ae,Q.COLOR_BUFFER_BIT,Q.NEAREST):ms?Q.copyTexSubImage3D(Et,ve,Fe,lt,Wt+Ni,ze,it,_e,Ae):Q.copyTexSubImage2D(Et,ve,Fe,lt,ze,it,_e,Ae);ue.bindFramebuffer(Q.READ_FRAMEBUFFER,null),ue.bindFramebuffer(Q.DRAW_FRAMEBUFFER,null)}else ms?k.isDataTexture||k.isData3DTexture?Q.texSubImage3D(Et,ve,Fe,lt,Wt,_e,Ae,Ce,wt,tt,zt.data):ne.isCompressedArrayTexture?Q.compressedTexSubImage3D(Et,ve,Fe,lt,Wt,_e,Ae,Ce,wt,zt.data):Q.texSubImage3D(Et,ve,Fe,lt,Wt,_e,Ae,Ce,wt,tt,zt):k.isDataTexture?Q.texSubImage2D(Q.TEXTURE_2D,ve,Fe,lt,_e,Ae,wt,tt,zt.data):k.isCompressedTexture?Q.compressedTexSubImage2D(Q.TEXTURE_2D,ve,Fe,lt,zt.width,zt.height,wt,zt.data):Q.texSubImage2D(Q.TEXTURE_2D,ve,Fe,lt,_e,Ae,wt,tt,zt);ue.pixelStorei(Q.UNPACK_ROW_LENGTH,Kt),ue.pixelStorei(Q.UNPACK_IMAGE_HEIGHT,Ge),ue.pixelStorei(Q.UNPACK_SKIP_PIXELS,Xe),ue.pixelStorei(Q.UNPACK_SKIP_ROWS,Zn),ue.pixelStorei(Q.UNPACK_SKIP_IMAGES,kc),ve===0&&ne.generateMipmaps&&Q.generateMipmap(Et),ue.unbindTexture()},this.initRenderTarget=function(k){me.get(k).__webglFramebuffer===void 0&&Se.setupRenderTarget(k)},this.initTexture=function(k){k.isCubeTexture?Se.setTextureCube(k,0):k.isData3DTexture?Se.setTexture3D(k,0):k.isDataArrayTexture||k.isCompressedArrayTexture?Se.setTexture2DArray(k,0):Se.setTexture2D(k,0),ue.unbindTexture()},this.resetState=function(){L=0,U=0,X=null,ue.reset(),nr.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Hi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=nt._getDrawingBufferColorSpace(e),t.unpackColorSpace=nt._getUnpackColorSpace()}};var y1=Math.PI/180,$S=35*y1;var ZS=[[-18,"#070d24","#18233f","#ff7a3a","#20283a",.5],[-7,"#18245a","#4d426f","#ff7a3a","#2c3040",.68],[-1,"#3b5796","#d98058","#ff7a3a","#4a4844",.95],[7,"#5488c6","#f3c48e","#ffb878","#66685a",1.3],[22,"#5296da","#c4def0","#fff0d8","#6d7a64",1.7],[90,"#4a8fd8","#cbe2f2","#fff5e6","#6d7a64",1.85]].map(([n,...e])=>[n,...e.map(t=>typeof t=="string"?[1,3,5].map(i=>parseInt(t.slice(i,i+2),16)/255):t)]);var ad={bell:"Bell",splash:"Splash",knock:"Wooden knock",wolf:"Wolf",goat:"Goat",rustle:"Rustling leaves",chime:"Success chime",river:"River and birds (keeps playing)",quiet:"Stop the river"};var es=1e6,un=n=>String(Math.round(n*100)/100),hd={atLeast:{label:"is at least",test:(n,e)=>n>=e},atMost:{label:"is at most",test:(n,e)=>n<=e},is:{label:"is exactly",test:(n,e)=>n===e},not:{label:"is not",test:(n,e)=>n!==e}},ts=["thing","Thing",""],oc=["body","Thing or person",""],_1=["person","Person",""],ud=["mind","Person and state",""],lc=["zone","Area",""],sd=["who","Who","@player"],od=["var","Variable",""],cc=["item","Item",""],ld=n=>["number",n,1,{min:1,max:99,step:1}],fm=n=>["number",n,1,{min:1,max:10,step:1}],cd=(n,e)=>n===1?e:`${un(n)} \xD7 ${e}`,sc=(n,e=.1,t=600)=>["number","Seconds",n,{min:e,max:t,step:.5}],gm={var:od,op:["op","Test","atLeast"],value:["number","Number",1,{min:-es,max:es,step:1}]},M1=(n,e)=>`${e.var(n.var)} ${hd[n.op].label} ${un(n.value)}`,iw={start:{label:"the level starts",fields:{},say:()=>"the level starts"},touch:{label:"the player touches",fields:{thing:oc,again:["number","Again every (s), 0: once",0,{min:0,max:60,step:.5}]},say:(n,e)=>`the player touches ${e.thing(n.thing)}${n.again>0?`, and every ${un(n.again)} s while touching`:""}`},use:{label:"the player uses (F key)",fields:{thing:ts,label:["text","Button says","Use",{max:24}]},say:(n,e)=>`the player uses ${e.thing(n.thing)}`},enter:{label:"something enters an area",fields:{who:sd,zone:lc},say:(n,e)=>`${e.who(n.who)} enters ${e.zone(n.zone)}`},leave:{label:"something leaves an area",fields:{who:sd,zone:lc},say:(n,e)=>`${e.who(n.who)} leaves ${e.zone(n.zone)}`},becomes:{label:"a variable reaches",fields:gm,say:(n,e)=>`${e.var(n.var)} becomes: ${hd[n.op].label.replace("is ","")} ${un(n.value)}`},mind:{label:"a person starts to\u2026",fields:{mind:ud},say:(n,e)=>`${e.mind(n.mind)} begins`},goal:{label:"a goal is finished",fields:{zone:["goal","Goal",""]},say:(n,e)=>`the goal ${e.zone(n.zone)} is finished`},item:{label:"the player uses an item",fields:{item:cc},say:(n,e)=>`the player uses ${e.item(n.item)} from the bag`},hurt:{label:"the player is hurt",fields:{},say:()=>"the player is hurt"},faint:{label:"the player runs out of hearts",fields:{},say:()=>"the player runs out of hearts"},every:{label:"time passes, every\u2026",fields:{seconds:sc(1,.2)},say:n=>`${un(n.seconds)} seconds pass, again and again`}},rw={var:{label:"a variable",fields:gm,say:M1},in:{label:"something is in an area",fields:{who:sd,zone:lc},say:(n,e)=>`${e.who(n.who)} is in ${e.zone(n.zone)}`},holding:{label:"the player is carrying",fields:{thing:ts},say:(n,e)=>`the player is carrying ${e.thing(n.thing)}`},has:{label:"the bag holds",fields:{item:cc,count:ld("At least")},say:(n,e)=>`the bag holds ${cd(n.count,e.item(n.item))}`},health:{label:"the number of hearts",fields:{op:["op","Test","atMost"],value:["number","Hearts",1,{min:0,max:10,step:1}]},say:n=>`the number of hearts ${hd[n.op].label} ${un(n.value)}`},hurt:{label:"the player has lost a heart",fields:{},say:()=>"the player has lost a heart"},shown:{label:"a thing is there or gone",fields:{thing:oc,on:["on","Is it there?",!0,{yes:"is there",no:"is gone"}]},say:(n,e)=>`${e.thing(n.thing)} is ${n.on?"there":"gone"}`},mind:{label:"a person is busy with",fields:{mind:ud},say:(n,e)=>`${e.mind(n.mind)} is going on`},goal:{label:"a goal is finished",fields:{zone:["goal","Goal",""],on:["on","Finished?",!0,{yes:"is finished",no:"is not finished"}]},say:(n,e)=>`the goal ${e.zone(n.zone)} is ${n.on?"":"not "}finished`}},aw={say:{label:"say",fields:{text:["text","Words","Hello!",{max:200,long:!0}]},say:n=>`say \u201C${n.text.replace(/\.$/,"")}\u201D`},add:{label:"add to a variable",fields:{var:od,by:["number","Add",1,{min:-es,max:es,step:1}]},say:(n,e)=>n.by<0?`take ${un(-n.by)} from ${e.var(n.var)}`:`add ${un(n.by)} to ${e.var(n.var)}`},set:{label:"set a variable",fields:{var:od,value:["number","To",0,{min:-es,max:es,step:1}]},say:(n,e)=>`set ${e.var(n.var)} to ${un(n.value)}`},hide:{label:"make it vanish",fields:{thing:oc},say:(n,e)=>`make ${e.thing(n.thing)} vanish`},show:{label:"bring it back",fields:{thing:oc},say:(n,e)=>`bring back ${e.thing(n.thing)}`},slide:{label:"slide it",fields:{thing:ts,by:["by","By (m)",[0,2.2,0]],seconds:sc(1.5)},say:(n,e)=>`slide ${e.thing(n.thing)} ${b1(n.by)} in ${un(n.seconds)} s`},back:{label:"slide it back",fields:{thing:ts,seconds:sc(1.5)},say:(n,e)=>`slide ${e.thing(n.thing)} back in ${un(n.seconds)} s`},run:{label:"start or stop a moving thing",fields:{thing:ts,on:["on","Do what?",!0,{yes:"start",no:"stop"}]},say:(n,e)=>`${n.on?"start":"stop"} ${e.thing(n.thing)}`},light:{label:"switch a lamp",fields:{thing:ts,on:["on","Switch it",!0,{yes:"on",no:"off"}]},say:(n,e)=>`switch ${e.thing(n.thing)} ${n.on?"on":"off"}`},send:{label:"send the player to",fields:{zone:["place","Place","@start"]},say:(n,e)=>`send the player to ${e.zone(n.zone)}`},mind:{label:"change what a person does",fields:{mind:ud},say:(n,e)=>`start ${e.mind(n.mind)}`},talk:{label:"start a conversation",fields:{person:_1},say:(n,e)=>`talk with ${e.thing(n.person)}`},hurt:{label:"hurt the player",fields:{by:fm("Hearts")},say:n=>`take ${un(n.by)} heart${n.by===1?"":"s"}`},heal:{label:"heal the player",fields:{by:fm("Hearts")},say:n=>`give back ${un(n.by)} heart${n.by===1?"":"s"}`},give:{label:"put in the bag",fields:{item:cc,count:ld("How many")},say:(n,e)=>`put ${cd(n.count,e.item(n.item))} in the bag`},take:{label:"take from the bag",fields:{item:cc,count:ld("How many")},say:(n,e)=>`take ${cd(n.count,e.item(n.item))} from the bag`},checkpoint:{label:"save the player\u2019s place",fields:{zone:lc},say:(n,e)=>`save the player\u2019s place at ${e.zone(n.zone)}`},boost:{label:"throw the player up",fields:{up:["number","Metres",3,{min:.2,max:20,step:.5}]},say:n=>`throw the player ${un(n.up)} m up`},goal:{label:"finish a goal",fields:{zone:["goal","Goal",""]},say:(n,e)=>`finish the goal ${e.zone(n.zone)}`},sound:{label:"play a sound",fields:{sound:["pick","Sound","chime",{options:ad}]},say:n=>`play \u201C${ad[n.sound]}\u201D`},wait:{label:"wait",fields:{seconds:sc(2)},say:n=>`wait ${un(n.seconds)} s`},restart:{label:"start the level again",fields:{},say:()=>"start the level again"}};function b1([n,e,t]){return[[e,"up","down"],[n,"along X","back along X"],[t,"along Z","back along Z"]].filter(([r])=>Math.abs(r)>.001).map(([r,a,s])=>`${un(Math.abs(r))} m ${r>0?a:s}`).join(" and ")||"nowhere"}var S1=n=>n.when?.type==="touch"||n.when?.type==="use";function w1(n,e){if(!e)return[];if(e[0]==="&"){let t=n.objects.filter(i=>i.group===e.slice(1)).map(i=>i.id);return t.length?[{key:e,ids:t}]:[]}if(e[0]==="#"){let t=new Map;for(let i of n.objects)if(i.tag===e.slice(1)){let r=i.group?`&${i.group}`:i.id;t.has(r)?t.get(r).ids.push(i.id):t.set(r,{key:r,ids:[i.id]})}for(let i of n.people||[])i.tag===e.slice(1)&&t.set(i.id,{key:i.id,ids:[i.id]});return[...t.values()]}return n.objects.some(t=>t.id===e)||n.people?.some(t=>t.id===e)?[{key:e,ids:[e]}]:[]}var E1=n=>[...(n.rules||[]).map(e=>({of:e,script:e})),...(n.people||[]).flatMap(e=>(e.talk||[]).flatMap(t=>[...t.if?[{of:e,line:t,script:{if:t.if,do:[]}}]:[],...t.choices.map(i=>({of:e,line:t,script:{...i.if&&{if:i.if},do:i.do||[]}}))]))];function vm(n){let e=new Set;for(let{script:t}of E1(n))for(let i of[...t.do,...t.else||[]])if(i.type==="slide"||i.type==="back")for(let r of w1(n,i.thing==="@it"?t.when?.thing:i.thing))for(let a of r.ids)e.add(a);return e}var mm={thing:(n,e,t,i)=>e.things.has(n)||n==="@it"&&i!=="when"&&S1(t),who:(n,e)=>n==="@player"||n==="@any"||e.loose.has(n)||e.people.has(n),person:(n,e)=>e.people.has(n),mind:(n,e)=>e.minds.has(n),zone:(n,e)=>e.zones.has(n),goal:(n,e)=>e.goals.has(n),place:(n,e)=>n==="@start"||n==="@checkpoint"||e.zones.has(n),item:(n,e)=>e.items.has(n),var:(n,e)=>e.vars.has(n)};mm.body=(n,e,t,i)=>e.folk.has(n)||mm.thing(n,e,t,i);var dd=n=>["m",n,.5,60,.5],ym=n=>["s",n,.1,600,.5],xm={sees:{label:"they see the player"},lost:{label:"they have not seen the player for",value:ym(4)},hears:{label:"they hear running within",value:dd(6)},near:{label:"the player is closer than",value:dd(3)},far:{label:"the player is farther than",value:dd(8)},touches:{label:"they touch the player"},arrives:{label:"they get there"},after:{label:"time is up after",value:ym(3)}};var A1={height:1.7,color:"#8fa9c4",walk:1.4,run:4,sight:9,view:120,tour:"round",rest:1},C1=(n,e="")=>({when:n,...xm[n].value&&{value:xm[n].value[1]},to:e});var $t=(n,e,t,i=[],r={})=>({id:n,name:e,do:t,...r,exits:i}),Ot=(n,e,t)=>({...C1(n,e),...t!==void 0&&{value:t}}),ns=n=>({...A1,pos:[0,0,0],yaw:0,stops:[],...n}),hc=(n,e,t=[],i={})=>({id:n,text:e,...i,choices:t}),R1={villager:{label:"Villager",icon:"\u{1F9D1}\u200D\u{1F33E}",make:()=>({people:[ns({name:"Villager",color:"#c98f5a",states:[$t("s1","Wandering","wander",[Ot("near","s2",2.5)]),$t("s2","Saying hello","watch",[Ot("far","s1",4)],{says:"Hello!"})],talk:[hc("l1","Hello there! What brings you here?",[{text:"Just looking around.",to:"l2"},{text:"Bye.",to:""}]),hc("l2","Take your time. It is a nice day for it.")]})]})},guard:{label:"Guard",icon:"\u{1F482}",make:()=>({people:[ns({name:"Guard",color:"#b5483a",stops:[[0,0,0],[4,0,0],[4,0,-4],[0,0,-4]],states:[$t("s1","Patrolling","patrol",[Ot("sees","s2"),Ot("hears","s3",5)]),$t("s2","Chasing","chase",[Ot("touches","s4"),Ot("lost","s3",2)],{fast:!0,says:"Stop right there!"}),$t("s3","Searching","search",[Ot("sees","s2"),Ot("after","s1",8)],{says:"Who is there?"}),$t("s4","Got you","stand",[Ot("after","s1",2)],{says:"Got you!"})]})],rules:[{name:"Caught by the guard",when:{type:"mind",mind:"guard/s4"},do:[{type:"say",text:"You were caught. Back to the start!"},{type:"send",zone:"@start"}]}]})},monster:{label:"Monster",icon:"\u{1F47E}",make:()=>({health:!0,people:[ns({name:"Monster",color:"#7a3fa0",height:1.3,tag:"monster",sight:8,view:150,run:3.4,states:[$t("s1","Prowling","wander",[Ot("sees","s2")]),$t("s2","Chasing","chase",[Ot("touches","s3"),Ot("lost","s1",2)],{fast:!0,says:"Grrr!"}),$t("s3","Catching its breath","stand",[Ot("after","s1",2.5)])]})],rules:[{name:"Monsters hurt",when:{type:"touch",thing:"#monster",again:1.5},do:[{type:"hurt",by:1}]}]})},friend:{label:"Friend",icon:"\u{1F9D1}\u200D\u{1F91D}\u200D\u{1F9D1}",make:()=>({people:[ns({name:"Friend",color:"#4f9d78",view:360,sight:14,states:[$t("s1","Waiting","stand"),$t("s2","Following","follow",[],{fast:!0})],talk:[hc("l1","Shall I come with you?",[{text:"Yes, follow me.",to:"",do:[{type:"mind",mind:"friend/s2"}]},{text:"Wait here, please.",to:"",do:[{type:"mind",mind:"friend/s1"}]}])]})]})},shy:{label:"Shy one",icon:"\u{1F648}",make:()=>({people:[ns({name:"Shy one",color:"#a58cc9",height:1.2,view:200,run:5,states:[$t("s1","Wandering","wander",[Ot("sees","s2"),Ot("hears","s2",7)]),$t("s2","Running away","flee",[Ot("far","s3",10)],{fast:!0,says:"Eek!"}),$t("s3","Calming down","stand",[Ot("near","s2",5),Ot("after","s1",4)])]})]})},guide:{label:"Guide",icon:"\u{1F9ED}",make:()=>({people:[ns({name:"Guide",color:"#d0a23a",stops:[[0,0,-4],[4,0,-8]],tour:"once",rest:0,states:[$t("s1","Waiting","watch"),$t("s2","Leading the way","patrol",[Ot("arrives","s4"),Ot("far","s3",7)],{says:"This way!"}),$t("s3","Waiting for you","watch",[Ot("near","s2",3)],{says:"Over here!"}),$t("s4","There","watch",[],{says:"Here we are."})],talk:[hc("l1","I can show you the way.",[{text:"Lead on!",to:"",do:[{type:"mind",mind:"guide/s2"}]},{text:"Not now.",to:""}])]})]})}},lw=Object.fromEntries(Object.entries(R1).map(([n,e])=>[n,e.label]));var Mr=(n,e,t)=>Math.min(t,Math.max(e,n));var P1=[{id:"grass",label:"Grass",color:"#6f9a58"},{id:"meadow",label:"Dry grass",color:"#a9a35c"},{id:"dirt",label:"Dirt path",color:"#8d6b4a"},{id:"sand",label:"Sand",color:"#d9c48f"},{id:"rock",label:"Rock",color:"#83817d"},{id:"snow",label:"Snow",color:"#eef2f5"}],hw=Object.fromEntries(P1.map((n,e)=>[n.id,e])),I1={pine:{label:"Pine",icon:"\u{1F332}",trunk:[.18,3],gap:2.4},oak:{label:"Oak",icon:"\u{1F333}",trunk:[.24,3],gap:3.2},bush:{label:"Bush",icon:"\u{1F33F}",gap:1.3},boulder:{label:"Boulder",icon:"\u{1FAA8}",trunk:[.5,.75],gap:1.8},grass:{label:"Tall grass",icon:"\u{1F33E}",gap:.45},flower:{label:"Flowers",icon:"\u{1F33C}",gap:.55}};var _m=n=>{let e="";for(let t=0;t<n.length;t+=8192)e+=String.fromCharCode(...n.subarray(t,t+8192));return btoa(e)},Mm=n=>Uint8Array.from(atob(n),e=>e.charCodeAt(0)),pd=new WeakMap;function Sm({cells:n,heights:e,paint:t}){let i=Int16Array.from(e,a=>Math.round(Mr(a,-8,30)*100)),r={cells:n,cell:.75,heights:_m(new Uint8Array(i.buffer)),paint:_m(t)};return pd.set(r,wm(n,.75,i,t)),r}function wm(n,e,t,i){let r=Float32Array.from(t,o=>o/100),a=1/0,s=-1/0;for(let o of r)o<a&&(a=o),o>s&&(s=o);return{cells:n,cell:e,row:n+1,half:n*e/2,heights:r,paint:i,low:a,high:s}}function Em(n){let e=pd.get(n);return e||pd.set(n,e=wm(n.cells,n.cell,new Int16Array(Mm(n.heights).buffer),Mm(n.paint))),e}function Ai(n,e,t){let{cells:i,cell:r,row:a,half:s,heights:o}=n,c=Mr((e+s)/r,0,i),l=Mr((t+s)/r,0,i),h=Math.min(i-1,Math.floor(c)),u=Math.min(i-1,Math.floor(l)),p=c-h,d=l-u,v=u*a+h,f=o[v],b=o[v+1],m=o[v+a],g=o[v+a+1];return p+d<=1?f+p*(b-f)+d*(m-f):g+(1-p)*(m-g)+(1-d)*(b-g)}function uc(n,e,t){let{cells:i,cell:r,row:a,half:s,heights:o}=n,c=Mr((e+s)/r,0,i),l=Mr((t+s)/r,0,i),h=Math.min(i-1,Math.floor(c)),u=Math.min(i-1,Math.floor(l)),p=u*a+h,d=c-h+l-u<=1,v=(d?o[p+1]-o[p]:o[p+a+1]-o[p+a])/r,f=(d?o[p+a]-o[p]:o[p+a+1]-o[p+1])/r,b=Math.hypot(v,1,f);return[-v/b,1/b,-f/b]}var Tm=(n,e,t)=>Math.abs(e)<=n.half&&Math.abs(t)<=n.half;function Am(n,e,t,i){let[r,a,s]=e,[o,c,l]=t;if(Math.abs(o)<1e-9&&Math.abs(l)<1e-9){if(c>=0||!Tm(n,r,s))return null;let y=(a-Ai(n,r,s))/-c;return y>=0&&y<=i?{t:y,normal:uc(n,r,s)}:null}let h=0,u=i;for(let[y,w,P,R]of[[r,o,-n.half,n.half],[s,l,-n.half,n.half],[a,c,n.low-.001,n.high+.001]]){if(Math.abs(w)<1e-12){if(y<P||y>R)return null;continue}let T=(P-y)/w,O=(R-y)/w;h=Math.max(h,Math.min(T,O)),u=Math.min(u,Math.max(T,O))}if(h>u)return null;let{cell:p,cells:d,half:v,row:f,heights:b}=n,m=y=>Mr(Math.floor((y+v)/p),0,d-1),g=m(r+o*(h+1e-7)),_=m(s+l*(h+1e-7)),M=o>0?1:-1,S=l>0?1:-1;for(let y=0;y<d*2+4;y++){let w=_*f+g,P=g*p-v,R=_*p-v,T=null;for(let D of[!0,!1]){let N=(D?b[w+1]-b[w]:b[w+f+1]-b[w+f])/p,C=(D?b[w+f]-b[w]:b[w+f+1]-b[w+1])/p,L=D?b[w]:b[w+f+1]-(N+C)*p,U=c-N*o-C*l;if(U>=-1e-12)continue;let X=(L+N*(r-P)+C*(s-R)-a)/U;if(X<-1e-6||X>i||T&&X>=T.t)continue;let Z=(r+o*X-P)/p,V=(s+l*X-R)/p,$=1e-5;if(Z<-$||V<-$||Z>1+$||V>1+$||(D?Z+V>1+$:Z+V<1-$))continue;let H=Math.hypot(N,1,C);T={t:Math.max(0,X),normal:[-N/H,1/H,-C/H]}}if(T)return T;let O=Math.abs(o)<1e-12?1/0:(P+(M>0?p:0)-r)/o,x=Math.abs(l)<1e-12?1/0:(R+(S>0?p:0)-s)/l;if(Math.min(O,x)>u||(O<x?g+=M:_+=S,g<0||_<0||g>=d||_>=d))return null}return null}function bm(n,e,t,i){let r=(y,w)=>[y[0]-w[0],y[1]-w[1],y[2]-w[2]],a=(y,w)=>y[0]*w[0]+y[1]*w[1]+y[2]*w[2],s=(y,w,P)=>[y[0]+w[0]*P,y[1]+w[1]*P,y[2]+w[2]*P],o=r(t,e),c=r(i,e),l=r(n,e),h=a(o,l),u=a(c,l);if(h<=0&&u<=0)return e;let p=r(n,t),d=a(o,p),v=a(c,p);if(d>=0&&v<=d)return t;let f=h*v-d*u;if(f<=0&&h>=0&&d<=0)return s(e,o,h/(h-d));let b=r(n,i),m=a(o,b),g=a(c,b);if(g>=0&&m<=g)return i;let _=m*u-h*g;if(_<=0&&u>=0&&g<=0)return s(e,c,u/(u-g));let M=d*g-m*v;if(M<=0&&v-d>=0&&m-g>=0)return s(t,r(i,t),(v-d)/(v-d+m-g));let S=1/(M+_+f);return s(s(e,o,_*S),c,f*S)}function dc(n,e,t,i,r,a){if(!Tm(n,e,t)||i-a>n.high)return null;let s=Ai(n,e,t);if(i<=s){let v=uc(n,e,t);return{normal:v,depth:(s-i)*v[1]+a}}let{cell:o,cells:c,half:l,row:h,heights:u}=n,p=v=>Mr(Math.floor((v+l)/o),0,c-1),d=null;for(let v=p(t-a);v<=p(t+a);v++)for(let f=p(e-a);f<=p(e+a);f++){let b=v*h+f;if(Math.max(u[b],u[b+1],u[b+h],u[b+h+1])<i-a)continue;let m=(M,S)=>[(f+M)*o-l,u[b+S*h+M],(v+S)*o-l],g=m(1,0),_=m(0,1);for(let M of[m(0,0),m(1,1)]){let S=[e,i,t],y=bm(S,M,g,_);for(let R=0;R<3;R++)S=[e,Mr(y[1],i,r),t],y=bm(S,M,g,_);let w=[S[0]-y[0],S[1]-y[1],S[2]-y[2]],P=Math.hypot(...w);P<a&&P>1e-6&&(!d||a-P>d.depth)&&(d={normal:w.map(R=>R/P),depth:a-P})}}return d}function Cm(n,e){return n.flatMap(({kind:t,at:i})=>{let r=I1[t].trunk,a=[];if(r)for(let s=0;s<i.length;s+=3){let o=r[0]*i[s+2],c=r[1]*i[s+2];a.push({id:`${t}-${s/3}`,pos:[i[s],e(i[s],i[s+1])+c/2-.15,i[s+1]],size:[o*2,c+.3,o*2],rot:[0,0,0]})}return a})}function Rm([n,e,t]){let i=Math.PI/180,r=Math.cos(n*i),a=Math.sin(n*i),s=Math.cos(e*i),o=Math.sin(e*i),c=Math.cos(t*i),l=Math.sin(t*i);return[[s*c,r*l+a*c*o,a*l-r*c*o],[-s*l,r*c-a*l*o,a*c+r*l*o],[o,-a*s,r*s]]}function Pm(n,e){let t=e/n.period%1,i=t<.5?t*2:2-t*2,r=Math.min(1,Math.max(0,(i-.15)/.7));return r*r*(3-2*r)}var fd=6,ro=.02,L1=.8,Im=1e3,na=(n,e,t)=>Math.min(t,Math.max(e,n)),qe=(n,e)=>n[0]*e[0]+n[1]*e[1]+n[2]*e[2],dn=(n,e)=>[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]],$e=(n,e)=>[n[0]-e[0],n[1]-e[1],n[2]-e[2]],nn=(n,e,t)=>[n[0]+e[0]*t,n[1]+e[1]*t,n[2]+e[2]*t],md=n=>{let e=Math.hypot(n[0],n[1],n[2])||1;return[n[0]/e,n[1]/e,n[2]/e]},D1=({type:n,size:e})=>n==="ball"?Math.PI/6*e[0]**3:e[0]*e[1]*e[2],ta=(n,e)=>[n[3]*e[0]+n[0]*e[3]+n[1]*e[2]-n[2]*e[1],n[3]*e[1]-n[0]*e[2]+n[1]*e[3]+n[2]*e[0],n[3]*e[2]+n[0]*e[1]-n[1]*e[0]+n[2]*e[3],n[3]*e[3]-n[0]*e[0]-n[1]*e[1]-n[2]*e[2]],ao=n=>[-n[0],-n[1],-n[2],n[3]];function Lm([n,e,t]){let i=n[0]+e[1]+t[2],r;if(i>0){let a=Math.sqrt(i+1)*2;r=[(e[2]-t[1])/a,(t[0]-n[2])/a,(n[1]-e[0])/a,a/4]}else if(n[0]>e[1]&&n[0]>t[2]){let a=Math.sqrt(1+n[0]-e[1]-t[2])*2;r=[a/4,(e[0]+n[1])/a,(t[0]+n[2])/a,(e[2]-t[1])/a]}else if(e[1]>t[2]){let a=Math.sqrt(1+e[1]-n[0]-t[2])*2;r=[(e[0]+n[1])/a,a/4,(t[1]+e[2])/a,(t[0]-n[2])/a]}else{let a=Math.sqrt(1+t[2]-n[0]-e[1])*2;r=[(t[0]+n[2])/a,(t[1]+e[2])/a,a/4,(n[1]-e[0])/a]}return r}function pc(n){let[e,t,i,r]=n.q,[a,s,o]=n.axes,c=n.I,[l,h,u]=n.il;a[0]=1-2*(t*t+i*i),a[1]=2*(e*t+r*i),a[2]=2*(e*i-r*t),s[0]=2*(e*t-r*i),s[1]=1-2*(e*e+i*i),s[2]=2*(t*i+r*e),o[0]=2*(e*i+r*t),o[1]=2*(t*i-r*e),o[2]=1-2*(e*e+t*t),c[0]=l*a[0]*a[0]+h*s[0]*s[0]+u*o[0]*o[0],c[1]=l*a[0]*a[1]+h*s[0]*s[1]+u*o[0]*o[1],c[2]=l*a[0]*a[2]+h*s[0]*s[2]+u*o[0]*o[2],c[3]=l*a[1]*a[1]+h*s[1]*s[1]+u*o[1]*o[1],c[4]=l*a[1]*a[2]+h*s[1]*s[2]+u*o[1]*o[2],c[5]=l*a[2]*a[2]+h*s[2]*s[2]+u*o[2]*o[2]}var Xn=(n,e)=>[0,1,2].map(t=>n.axes[0][t]*e[0]+n.axes[1][t]*e[1]+n.axes[2][t]*e[2]),ia=(n,e)=>n.axes.map(t=>qe(t,e)),Ji=(n,e)=>{let t=n.I;return[t[0]*e[0]+t[1]*e[1]+t[2]*e[2],t[1]*e[0]+t[3]*e[1]+t[4]*e[2],t[2]*e[0]+t[4]*e[1]+t[5]*e[2]]};function Zt(n,e,t,i){if(!n.im)return;let r=Ji(n,dn(t,e));for(let a=0;a<3;a++)n.v[a]+=e[a]*n.im*i,n.w[a]+=r[a]*i}function Ci(n,e,t){if(!n.im)return;let i=Ji(n,e);for(let r=0;r<3;r++)n.w[r]+=i[r]*t}var ci=(n,e)=>{let t=dn(n.w,e);return[n.v[0]+t[0],n.v[1]+t[1],n.v[2]+t[2]]},Zi=(n,e,t)=>{if(!n.im)return 0;let i=dn(e,t);return n.im+qe(i,Ji(n,i))},gd=(n,e)=>n.half[0]*Math.abs(qe(n.axes[0],e))+n.half[1]*Math.abs(qe(n.axes[1],e))+n.half[2]*Math.abs(qe(n.axes[2],e));function Um(n){if(n.length<=4)return n;let e=l=>n.reduce((h,u)=>l(u)>l(h)?u:h),t=(l,h)=>Math.hypot(...$e(l.p,h.p)),i=e(l=>-l.s),r=e(l=>t(l,i)),a=$e(r.p,i.p),s=e(l=>Math.hypot(...dn(a,$e(l.p,i.p)))),o=dn(a,$e(s.p,i.p)),c=e(l=>l===i||l===r||l===s?-1/0:Math.max(-qe(dn(a,$e(l.p,i.p)),o),-qe(dn($e(s.p,r.p),$e(l.p,r.p)),o),-qe(dn($e(i.p,s.p),$e(l.p,s.p)),o)));return[...new Set([i,r,s,c])]}function N1(n,e,t){let i=$e(e.p,n.p),r=-1/0,a=null;for(let[M,S,y]of[[n,e,1],[e,n,-1]])for(let w=0;w<3;w++){let P=M.axes[w],R=qe(i,P)*y,T=Math.abs(R)-M.half[w]-gd(S,P);if(T>t)return null;T>r+(a&&a.ref!==M?.002:1e-5)&&(r=T,a={ref:M,other:S,i:w,side:R<0?-1:1})}let s=null,o=r+.004;for(let M=0;M<3;M++)for(let S=0;S<3;S++){let y=dn(n.axes[M],e.axes[S]),w=Math.hypot(...y);if(w<.001)continue;let P=qe(i,y)/w;y=y.map(T=>T/w*(P<0?-1:1));let R=Math.abs(P)-gd(n,y)-gd(e,y);if(R>t)return null;R>o&&(o=R,s={i:M,j:S,n:y})}if(s){let{i:M,j:S,n:y}=s,w=[...n.p],P=[...e.p];for(let X=0;X<3;X++){if(X!==M){let Z=n.half[X]*(qe(n.axes[X],y)>0?1:-1);for(let V=0;V<3;V++)w[V]+=n.axes[X][V]*Z}if(X!==S){let Z=e.half[X]*(qe(e.axes[X],y)>0?-1:1);for(let V=0;V<3;V++)P[V]+=e.axes[X][V]*Z}}let R=n.axes[M],T=e.axes[S],O=$e(w,P),x=qe(R,T),D=1-x*x,N=qe(R,O),C=qe(T,O),L=nn(w,R,(x*C-N)/D),U=nn(P,T,(C-x*N)/D);return{n:y,points:[{p:L.map((X,Z)=>(X+U[Z])/2),s:o}]}}let{ref:c,other:l,i:h,side:u}=a,p=c.axes[h].map(M=>M*u),d=0,v=0;for(let M=0;M<3;M++){let S=qe(l.axes[M],p);Math.abs(S)>Math.abs(v)&&(v=S,d=M)}let f=nn(l.p,l.axes[d],l.half[d]*(v>0?-1:1)),b=(d+1)%3,m=(d+2)%3,g=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([M,S])=>nn(nn(f,l.axes[b],M*l.half[b]),l.axes[m],S*l.half[m]));for(let M of[(h+1)%3,(h+2)%3])for(let S of[1,-1]){let y=[],w=g.map(P=>qe($e(P,c.p),c.axes[M])*S-c.half[M]);g.forEach((P,R)=>{let T=(R+1)%g.length;w[R]<=0&&y.push(P),w[R]*w[T]<0&&y.push(nn(P,$e(g[T],P),w[R]/(w[R]-w[T])))}),g=y}let _=g.map(M=>{let S=qe($e(M,c.p),p)-c.half[h];return{p:nn(M,p,-S/2),s:S}}).filter(M=>M.s<=t);return _.length?{n:c===n?p:p.map(M=>-M),points:Um(_)}:null}function Dm(n,e,t){let i=ia(n,$e(e.p,n.p)),r=i.map((h,u)=>na(h,-n.half[u],n.half[u])),a=$e(i,r),s=Math.hypot(...a);if(s-e.r>t)return null;let o,c;if(s>1e-6)o=a.map(h=>h/s),c=s-e.r;else{let h=0;for(let u=1;u<3;u++)n.half[u]-Math.abs(i[u])<n.half[h]-Math.abs(i[h])&&(h=u);o=[0,0,0],o[h]=i[h]<0?-1:1,c=Math.abs(i[h])-n.half[h]-e.r}let l=Xn(n,o);return{n:l,points:[{p:nn(e.p,l,-e.r-c/2),s:c}]}}function U1(n,e,t){if(n.r&&e.r){let i=$e(e.p,n.p),r=Math.hypot(...i),a=r-n.r-e.r;if(a>t)return null;let s=r>1e-6?i.map(o=>o/r):[0,1,0];return{n:s,points:[{p:nn(n.p,s,n.r+a/2),s:a}]}}if(e.r)return Dm(n,e,t);if(n.r){let i=Dm(e,n,t);return i&&{n:i.n.map(r=>-r),points:i.points}}return N1(n,e,t)}var Om=[];for(let n of[-1,0,1])for(let e of[-1,0,1])for(let t of[-1,0,1])(n||e||t)&&Om.push([n,e,t]);function O1(n,e,t){if(e.min[1]-t>n.high)return[];if(e.r){let r=dc(n,e.p[0],e.p[2],e.p[1],e.p[1],e.r+t);if(!r)return[];let a=t-r.depth;return[{n:r.normal,p:nn(e.p,r.normal,-e.r-a/2),s:a}]}let i=[];for(let r of Om){let a=nn(e.p,Xn(e,r.map((c,l)=>c*e.half[l])),1);if(Math.abs(a[0])>n.half||Math.abs(a[2])>n.half)continue;let s=uc(n,a[0],a[2]),o=(a[1]-Ai(n,a[0],a[2]))*s[1];o<=t&&o>-2&&i.push({n:s,p:nn(a,s,-o/2),s:o})}return Um(i)}var Nm=(n,e,t)=>{let i=2*Math.PI*n,r=2*e+t*i,a=t*i*r,s=1/(1+a);return{rate:i/r,mass:a*s,keep:s}},fc={rate:0,mass:1,keep:0},F1=n=>{let[e,t,i,r,a,s]=n,o=r*s-a*a,c=i*a-t*s,l=t*a-i*r,h=1/(e*o+t*c+i*l||1e-12);return[o*h,c*h,l*h,(e*s-i*i)*h,(t*i-e*a)*h,(e*r-t*t)*h]},B1=(n,e)=>[n[0]*e[0]+n[1]*e[1]+n[2]*e[2],n[1]*e[0]+n[3]*e[1]+n[4]*e[2],n[2]*e[0]+n[4]*e[1]+n[5]*e[2]];function Fm(n,e,{land:t=null}={}){let i=new Map,r=[],a=[];for(let x of e){let D=x.loose,{half:N}=x,C=x.ball||0,L={id:x.id,box:x,half:N,r:C,p:[...x.pos],v:[0,0,0],w:[0,0,0],axes:x.axes,I:[0,0,0,0,0,0],im:0,min:x.min,max:x.max,grip:D?D.grip:.6,bounce:D?D.bounce:0,awake:!!D,rest:0};if(D){let U=D.weight,[X,Z,V]=N.map($=>4*$*$);Object.assign(L,{m:U,im:1/U,il:C?[2.5/U/C/C,2.5/U/C/C,2.5/U/C/C]:[12/U/(Z+V),12/U/(X+V),12/U/(X+Z)],volume:D1({type:C?"ball":"box",size:N.map($=>$*2)}),q:Lm(x.axes),home:[...x.pos]}),L.homeQ=L.q,L.prevP=[...L.p],L.prevQ=L.q,L.axes=x.axes=x.axes.map($=>[...$]),x.spin=[0,0,0],x.body=L,pc(L),a.push(L)}else r.push(L);i.set(L.id,L)}r.sort((x,D)=>x.min[0]-D.min[0]);let s=r.reduce((x,D)=>Math.max(x,D.box.mobile?0:D.max[0]-D.min[0]),0),o=r.filter(x=>!x.box.mobile),c=r.filter(x=>x.box.mobile),l={id:null,p:[0,0,0],v:[0,0,0],w:[0,0,0],axes:[[1,0,0],[0,1,0],[0,0,1]],q:[0,0,0,1],I:[0,0,0,0,0,0],im:0,half:[0,0,0],r:0,grip:.8,bounce:0},h=(n.joints||[]).map(x=>{let D=i.get(x.a),N=x.b?i.get(x.b):l;if(!D?.im||!N)return null;let C=x.from||x.at,L=x.to||x.at,U=md(x.axis||[0,1,0]),X={...x,a:D,b:N,la:ia(D,$e(C,D.p)),lb:ia(N,$e(L,N.p)),J:[0,0,0],T:[0,0,0],M:0,L:0};return N.q||(N.q=Lm(N.axes)),X.xa=ia(D,U),X.xb=ia(N,U),X.rel=ta(ao(D.q),N.q),X}).filter(Boolean),u=(x,D)=>x.id<D.id?`${x.id}|${D.id}`:`${D.id}|${x.id}`,p=new Set(h.filter(x=>x.b!==l).map(x=>u(x.a,x.b))),d=new Map,v=null,f=x=>{if(x.im&&(x.rest=0,!x.awake)){x.awake=!0;for(let D of d.values())D.a===x?f(D.b):D.b===x&&f(D.a);for(let D of h)D.a===x?f(D.b):D.b===x&&f(D.a)}};function b(x){let D=new Map;for(let[C,L]of d)!L.b.awake&&!L.a.im&&!L.a.box?.mobile&&!L.a.box?.off&&!L.b.box.off&&D.set(C,L);let N=(C,L)=>{if(C.box.off||L.box.off)return;if(!C.awake&&!L.awake&&!C.moving){let V=d.get(u(C,L));V&&D.set(u(C,L),V);return}let U=ro;for(let V=0;V<3;V++)if(C.min[V]-U>L.max[V]||L.min[V]-U>C.max[V])return;let X=u(C,L);if(p.has(X))return;C.im&&C.id>L.id&&([C,L]=[L,C]);let Z=U1(C,L,U+Math.min(.2,Math.hypot(...$e(L.v,C.v))*x));Z&&m(D,X,C,L,Z.points.map(V=>({...V,n:Z.n})))};a.sort((C,L)=>C.min[0]-L.min[0]);for(let C=0;C<a.length;C++){let L=a[C];for(let V=C+1;V<a.length&&a[V].min[0]-ro<=L.max[0];V++)N(L,a[V]);for(let V of c)N(V,L);if(!L.awake||L.box.off)continue;let U=0,X=o.length,Z=L.min[0]-s-ro;for(;U<X;){let V=U+X>>1;o[V].min[0]<Z?U=V+1:X=V}for(;U<o.length&&o[U].min[0]-ro<=L.max[0];U++)N(o[U],L);if(t){let V=O1(t,L,ro+Math.min(.2,Math.hypot(...L.v)*x));V.length&&m(D,`|land|${L.id}`,l,L,V)}}d=D}function m(x,D,N,C,L){let U=d.get(D)?.points||[],X=Math.sqrt(N.grip*C.grip),Z=Math.max(N.bounce,C.bounce);x.set(D,{a:N,b:C,grip:X,bounce:Z,points:L.map(({p:V,s:$,n:H})=>{let W=$e(V,N.p),J=$e(V,C.p),ee=ia(N,W),oe=ia(C,J),fe=U.find(I=>Math.hypot(...$e(I.lb,oe))<.05),re=md(Math.abs(H[1])<.9?dn(H,[0,1,0]):dn(H,[1,0,0])),G=dn(H,re);return{s:$,n:H,t1:re,t2:G,ra:W,rb:J,la:ee,lb:oe,gap:$-qe($e(J,W),H)-qe($e(C.p,N.p),H),J:fe?.J||0,J1:fe?.J1||0,J2:fe?.J2||0,most:0,m:1/(Zi(N,W,H)+Zi(C,J,H)),m1:1/(Zi(N,W,re)+Zi(C,J,re)),m2:1/(Zi(N,W,G)+Zi(C,J,G)),hit:qe($e(ci(C,J),ci(N,W)),H)}})})}function g(x){let D=new Map(a.map(U=>[U,U])),N=U=>{for(;D.get(U)!==U;)D.set(U,D.get(D.get(U))),U=D.get(U);return U},C=(U,X)=>{if(U.im&&X.im)D.set(N(U),N(X));else{let[Z,V]=U.im?[X,U]:[U,X];Z.moving&&(V.rest=0)}};for(let U of d.values())C(U.a,U.b);for(let U of h)C(U.a,U.b),U.motor&&(U.a.rest=0);let L=new Map;for(let U of a){U.awake&&(U.rest=Math.hypot(...U.v)<.06&&Math.hypot(...U.w)<.1&&v?.body!==U?U.rest+x:0);let X=N(U);L.set(X,Math.min(L.get(X)??1/0,U.rest))}for(let U of a){let X=L.get(N(U))>.6;X&&U.awake&&(U.v.fill(0),U.w.fill(0)),!X&&!U.awake&&(U.rest=0),U.awake=!X}}function _(x,D,N,C,L){let U=x.motor;if(!U||D[1]>-x.half[1]*.7||C*qe(x.axes[1],N)<.55)return;let X=U.speed-U.turn*D[0],Z=U.turn*D[2];for(let V=0;V<3;V++)L[V]-=C*(X*x.axes[2][V]+Z*x.axes[0][V])}function M(x,D,N,C){let{a:L,b:U}=x;for(let X of x.points){let{n:Z,t1:V,t2:$,ra:H,rb:W}=X,J=X.gap+qe($e(U.p,L.p),Z)+qe($e(Xn(U,X.lb),Xn(L,X.la)),Z),ee=C&&J<0?N:fc,oe=J>0?J/D:C?Math.max(N.rate*J,-3):0,fe=$e(ci(U,W),ci(L,H)),re=Math.max(0,X.J-X.m*ee.mass*(qe(fe,Z)+oe)-ee.keep*X.J),G=re-X.J;if(X.J=re,re>X.most&&(X.most=re),G){let B=[Z[0]*G,Z[1]*G,Z[2]*G];Zt(L,B,H,-1),Zt(U,B,W,1),fe=$e(ci(U,W),ci(L,H))}L.motor&&_(L,X.la,Z,-1,fe),U.motor&&_(U,X.lb,Z,1,fe);let I=X.J1-X.m1*qe(fe,V),z=X.J2-X.m2*qe(fe,$),Y=x.grip*X.J,A=Math.hypot(I,z);A>Y&&(I*=Y/A,z*=Y/A);let j=I-X.J1,q=z-X.J2;if(X.J1=I,X.J2=z,j||q){let B=[V[0]*j+$[0]*q,V[1]*j+$[1]*q,V[2]*j+$[2]*q];Zt(L,B,H,-1),Zt(U,B,W,1)}}}function S(x,D,N,C,L,U,X=-1/0,Z=1/0){let V=1/(qe(N,Ji(x,N))*(x.im?1:0)+qe(N,Ji(D,N))*(D.im?1:0)),$=na(L-V*U.mass*(qe($e(D.w,x.w),N)+U.rate*C)-U.keep*L,X,Z),H=$-L;return Ci(x,N,-H),Ci(D,N,H),$}let y=x=>{let D=ta(ao(x.rel),ta(ao(x.a.q),x.b.q)),N=2*Math.atan2(qe(D,x.xb),D[3]);return Math.atan2(Math.sin(N),Math.cos(N))};function w(x,D,N,C){let{a:L,b:U}=x;if(C){if(x.ra=Xn(L,x.la),x.rb=Xn(U,x.lb),x.c=$e(nn(U.p,x.rb,1),nn(L.p,x.ra,1)),x.type==="rope"||x.type==="spring")x.len=Math.hypot(...x.c),x.n=x.len>1e-4?x.c.map($=>$/x.len):[0,1,0],x.k=Zi(L,x.ra,x.n)+Zi(U,x.rb,x.n);else{let $=[L,U].reduce((H,W,J)=>{if(!W.im)return H;let[ee,oe,fe]=J?x.rb:x.ra,re=W.I,G=[[0,-fe,oe],[fe,0,-ee],[-oe,ee,0]],I=[[re[0],re[1],re[2]],[re[1],re[3],re[4]],[re[2],re[4],re[5]]],z=(Y,A)=>{let j=0;for(let q=0;q<3;q++)for(let B=0;B<3;B++)j+=G[Y][q]*I[q][B]*G[A][B];return j};return[H[0]+W.im+z(0,0),H[1]+z(0,1),H[2]+z(0,2),H[3]+W.im+z(1,1),H[4]+z(1,2),H[5]+W.im+z(2,2)]},[0,0,0,0,0,0]);if(x.K=F1($),x.type==="hinge")x.n=Xn(L,x.xa),x.u=md(Math.abs(x.n[1])<.9?dn(x.n,[0,1,0]):dn(x.n,[1,0,0])),x.t=dn(x.n,x.u),x.e=dn(x.n,Xn(U,x.xb)),x.limit!==void 0&&(x.angle=y(x));else{let H=ta(U.q,ao(ta(L.q,x.rel))),W=H[3]<0?-2:2;x.e=[H[0]*W,H[1]*W,H[2]*W]}}if(x.type==="rope"||x.type==="spring"){let $=x.n.map(H=>H*x.M);Zt(L,$,x.ra,-1),Zt(U,$,x.rb,1)}else Zt(L,x.J,x.ra,-1),Zt(U,x.J,x.rb,1),(x.type==="hinge"?[x.u,x.t]:[[1,0,0],[0,1,0],[0,0,1]]).forEach((H,W)=>{Ci(L,H,-x.T[W]),Ci(U,H,x.T[W])}),x.type==="hinge"&&(Ci(L,x.n,-x.M-x.L),Ci(U,x.n,x.M+x.L))}let X=()=>$e(ci(U,x.rb),ci(L,x.ra));if(x.type==="rope"||x.type==="spring"){let $=qe(X(),x.n),H=x.len-x.length,W;if(x.type==="spring"){let ee=x.strength,oe=2*.06*Math.sqrt(ee/x.k),fe=1/(D*(oe+D*ee));W=x.M-($+H*D*ee*fe+fe*x.M)/(x.k+fe)}else{let ee=H<0?H/D:N.rate*H,oe=H<0?fc:N;W=Math.min(0,x.M-oe.mass/x.k*($+ee)-oe.keep*x.M)}let J=x.n.map(ee=>ee*(W-x.M));x.M=W,Zt(L,J,x.ra,-1),Zt(U,J,x.rb,1);return}if(x.type==="hinge"){if(x.motor){let $=1/(qe(x.n,Ji(L,x.n))+qe(x.n,Ji(U,x.n))),H=-x.motor*Math.PI/180,W=na(x.M+$*(H-qe($e(U.w,L.w),x.n)),-4e3*D,4e3*D);Ci(L,x.n,-(W-x.M)),Ci(U,x.n,W-x.M),x.M=W}if(x.limit!==void 0){let $=x.limit*Math.PI/180,H=Math.abs(x.angle)-$,W=Math.sign(x.angle)||1,J=H<0?fc:N,ee=1/(qe(x.n,Ji(L,x.n))+qe(x.n,Ji(U,x.n))),oe=qe($e(U.w,L.w),x.n)*W,fe=Math.min(0,x.L*W-ee*J.mass*(oe+(H<0?H/D:N.rate*H))-J.keep*x.L*W)*W;Ci(L,x.n,-(fe-x.L)),Ci(U,x.n,fe-x.L),x.L=fe}x.T[0]=S(L,U,x.u,qe(x.e,x.u),x.T[0],N),x.T[1]=S(L,U,x.t,qe(x.e,x.t),x.T[1],N)}else[[1,0,0],[0,1,0],[0,0,1]].forEach(($,H)=>{x.T[H]=S(L,U,$,x.e[H],x.T[H],N)});let Z=X(),V=B1(x.K,Z.map(($,H)=>$+N.rate*x.c[H])).map(($,H)=>-N.mass*$-N.keep*x.J[H]);x.J=nn(x.J,V,1),Zt(L,V,x.ra,-1),Zt(U,V,x.rb,1)}function P(x,D,N){let C=n.water.level;if(x.min[1]>C)return;let L=x.max[1]-x.min[1],U=x.volume/8,X=0;for(let V of[-.5,.5])for(let $ of[-.5,.5])for(let H of[-.5,.5]){let W=x.r?[V*x.r,$*x.r,H*x.r]:Xn(x,[V*x.half[0],$*x.half[1],H*x.half[2]]),J=na((C-(x.p[1]+W[1]))/(L/2)+.5,0,1);J&&(X+=J/8,Zt(x,[0,Im*U*J*N*D,0],W,1))}let Z=Math.exp(-D*X*Math.max(1.2,.8*Im*x.volume*x.im));for(let V=0;V<3;V++)x.v[V]*=Z,x.w[V]*=Z}function R(x,D=9.81){for(let V of c){V.moving=Math.hypot(...V.box.vel)>1e-6;for(let $=0;$<3;$++)V.p[$]=V.box.prev[$],V.v[$]=V.box.vel[$]}for(let V of a)V.prevP=[...V.p],V.prevQ=V.q;for(let V of a)if(V.box.loose.drive){let $=V.box.loose.drive,H=V.controls;if(V.controls=null,!H||V.box.off){V.motor=null;continue}let W=H.brake?0:H.throttle,J=$.speed*W*(W<0?.5:1),ee=qe(V.v,V.axes[2]),oe=x*(H.brake?18:W?$.acceleration:2);V.motor={speed:ee+na(J-ee,-oe,oe),turn:H.brake?0:-H.steer*$.steering*Math.PI/180},(W||H.steer||H.brake)&&f(V)}v&&f(v.body),b(x),g(x);let N=x/fd,C=Nm(Math.min(30,.25/N),10,N),L=Nm(Math.min(60,.25/N),2,N),U=[...d.values()].filter(V=>V.a.awake||V.b.awake),X=h.filter(V=>(V.a.awake||V.b.im&&V.b.awake)&&!V.a.box.off&&!V.b.box?.off),Z=a.filter(V=>V.awake&&!V.box.off);for(let V=0;V<fd;V++){for(let $ of Z){v?.body===$?O($,N):$.v[1]-=D*N,n.water&&P($,N,D);let H=Math.hypot(...$.w),W=H>40?40/H:1,J=(1-.12*N)*W;for(let ee=0;ee<3;ee++)$.v[ee]*=1-.01*N,$.w[ee]*=J}for(let $ of U)for(let H of $.points)if(H.J||H.J1||H.J2){let W=[0,1,2].map(J=>H.n[J]*H.J+H.t1[J]*H.J1+H.t2[J]*H.J2);Zt($.a,W,H.ra,-1),Zt($.b,W,H.rb,1)}for(let $ of X)w($,N,L,!0);for(let $ of U)M($,N,C,!0);for(let $ of c)for(let H=0;H<3;H++)$.p[H]+=$.v[H]*N;for(let $ of Z){for(let ee=0;ee<3;ee++)$.p[ee]+=$.v[ee]*N;let H=ta([$.w[0]*N/2,$.w[1]*N/2,$.w[2]*N/2,0],$.q),W=$.q.map((ee,oe)=>ee+H[oe]),J=Math.hypot(...W);$.q=W.map(ee=>ee/J),pc($)}for(let $ of X)w($,N,fc,!1);for(let $ of U)M($,N,C,!1)}for(let V of U){let $=0;for(let H of V.points){if($+=H.J,!V.bounce||H.hit>-L1||!H.most)continue;let W=qe($e(ci(V.b,H.rb),ci(V.a,H.ra)),H.n),J=Math.max(0,H.J-H.m*(W+V.bounce*H.hit)),ee=H.n.map(oe=>oe*(J-H.J));H.J=J,Zt(V.a,ee,H.ra,-1),Zt(V.b,ee,H.rb,1)}for(let H of[V.a,V.b])if(H.r&&H.im&&$){let W=Math.hypot(...H.w),J=.012*H.r*$*fd*H.il[0],ee=W?Math.max(0,1-J/W):0;for(let oe=0;oe<3;oe++)H.w[oe]*=ee}}for(let V of Z)(!V.p.every(Number.isFinite)||V.p[1]<-20)&&(V.p=[...V.home],V.q=V.homeQ,V.v.fill(0),V.w.fill(0),V.prevP=[...V.p],V.prevQ=V.q,pc(V),v?.body===V&&(v=null)),V.box.loose.drive&&(V.travel=(V.travel||0)+qe($e(V.p,V.prevP),V.axes[2]),V.heading=(V.heading||0)+V.w[1]*x),T(V,x);for(let V of a)V.awake||(V.box.vel.fill(0),V.box.spin.fill(0))}function T(x,D){let{box:N}=x;for(let C=0;C<3;C++){let L=x.r||x.half[0]*Math.abs(x.axes[0][C])+x.half[1]*Math.abs(x.axes[1][C])+x.half[2]*Math.abs(x.axes[2][C]);N.pos[C]=x.p[C],N.min[C]=x.p[C]-L,N.max[C]=x.p[C]+L,N.vel[C]=(x.p[C]-x.prevP[C])/D,N.spin[C]=x.w[C]}}function O(x,D){let N=$e(v.at,x.p).map((X,Z)=>na(X*14,-9,9)+(v.vel?.[Z]||0)),C=1-Math.exp(-30*D);for(let X=0;X<3;X++)x.v[X]+=(N[X]-x.v[X])*C;let L=ta(v.q,ao(x.q)),U=L[3]<0?-2:2;for(let X=0;X<3;X++)x.w[X]+=(na(L[X]*U*10,-8,8)-x.w[X])*C}return{bodies:a,joints:h,step:R,wake:f,get asleep(){return a.every(x=>!x.awake)},push(x,D,N){f(x),Zt(x,D,$e(N,x.p),1)},ease:(x,D,N)=>Zi(x,$e(D,x.p),N),velocity:(x,D)=>ci(x,$e(D,x.p)),ends:x=>[nn(x.a.p,Xn(x.a,x.la),1),nn(x.b.p,Xn(x.b,x.lb),1)],axis:x=>Xn(x.a,x.xa),tangled(){return b(0),[...d.values()].filter(x=>x.points.some(D=>D.s<-.04)).map(x=>[x.a.id,x.b.id])},toggled(x){let D=i.get(x.id);if(D){for(let N of d.values())N.a===D?f(N.b):N.b===D&&f(N.a);for(let N of h)N.a===D?f(N.b):N.b===D&&f(N.a);if(x.off){v?.body===D&&(v=null);return}D.im&&(D.q=D.homeQ,this.put(D,D.home));for(let N of a)N!==D&&[0,1,2].every(C=>N.min[C]<x.max[C]+.1&&N.max[C]>x.min[C]-.1)&&f(N)}},put(x,D){x.p=[...D],x.v.fill(0),x.w.fill(0),x.prevP=[...x.p],x.prevQ=x.q,pc(x),T(x,1),f(x)},hold(x){v=x?{body:x,at:[...x.p],q:x.q,vel:null}:null,x&&f(x)},carry(x,D,N){v&&(v.at=x,v.q=[0,Math.sin(D/2),0,Math.cos(D/2)],v.vel=N)},get held(){return v?.body||null}}}var qn=(n,e,t)=>Math.min(t,Math.max(e,n)),hi=(n,e)=>n[0]*e[0]+n[1]*e[1]+n[2]*e[2],Gm=Object.freeze({height:1.7,walkSpeed:1.8,runSpeed:4.5,jumpHeight:1.2,gravity:9.81,maxSlope:45,step:.35,airControl:.35}),k1=30,so=.1,z1=.12,G1=.6,H1=.5,V1=.7,W1=.76,Bm=.12,km=[[0,0],...Array.from({length:8},(n,e)=>[Math.cos(e*Math.PI/4),Math.sin(e*Math.PI/4)])],mc=(n,e)=>Math.sqrt(2*n*e);var X1=450,q1=40,j1=1.3,zm={id:"land"};function Hm(n){let e=[],t=[],i=new Map,r=null,a=null,s=[],o={version:0};function c(g){n=g,s=[],o.version++,r=n.terrain?Em(n.terrain):null;let _=n.plants?Cm(n.plants,(S,y)=>r?Ai(r,S,y):0):[],M=vm(n);i.clear();for(let S of n.objects){let y=l(S);y.mobile=!y.loose&&(!!y.motion||M.has(S.id)),i.set(S.id,y)}e.splice(0,e.length,...n.objects.filter(S=>S.solid).map(S=>i.get(S.id)),..._.map(l)),t.splice(0,t.length,...[...i.values()].filter(S=>S.mobile)),a=e.some(S=>S.loose)?Fm(n,e,{land:r}):null}let l=g=>{let _=Rm(g.rot),M=g.size.map(y=>y/2),S=[0,1,2].map(y=>_.reduce((w,P,R)=>w+Math.abs(P[y])*M[R],0));return{id:g.id,base:g.pos,pos:[...g.pos],prev:[...g.pos],vel:[0,0,0],motion:g.motion,clock:0,offset:[0,0,0],off:!1,stopped:!1,dark:!1,loose:g.physics,isSolid:g.solid!==!1,ball:g.type==="ball"?M[0]:0,axes:_,half:M,reach:S,min:g.pos.map((y,w)=>y-S[w]),max:g.pos.map((y,w)=>y+S[w])}};function h(g){let _=!1,M=y=>{let w=Math.min(1,(y.t+g)/y.seconds),P=w*w*(3-2*w);return y.from.map(R=>R.map((T,O)=>T+(y.by[O]-T)*P))},S=new Map;for(let y of s)M(y).forEach((w,P)=>S.set(y.parts[P],w.map((R,T)=>R-y.parts[P].offset[T])));for(let y of[...s]){let w=Math.min(1,(y.t+g)/y.seconds),P=M(y);o.guard&&y.parts.some((R,T)=>!R.off&&R.isSolid&&o.guard(R,P[T].map((O,x)=>O-R.offset[x]),S))||(y.t+=g,y.parts.forEach((R,T)=>{R.offset=P[T]}),w===1&&(s.splice(s.indexOf(y),1),_=!0))}for(let y of t){y.stopped||(y.clock+=g);let w=y.motion?Pm(y.motion,y.clock):0;for(let P=0;P<3;P++)y.prev[P]=y.pos[P],y.pos[P]=y.base[P]+y.offset[P]+(y.motion?y.motion.by[P]*w:0),y.vel[P]=(y.pos[P]-y.prev[P])/g,y.min[P]=y.pos[P]-y.reach[P],y.max[P]=y.pos[P]+y.reach[P]}_&&o.version++,a?.step(g,o.gravity)}function u(g,_,M,S=!1){let y=null,w=[0,1,2].map(T=>g[T]+Math.min(0,_[T]*M)),P=[0,1,2].map(T=>g[T]+Math.max(0,_[T]*M));for(let T of e){if(P[0]<T.min[0]||w[0]>T.max[0]||P[2]<T.min[2]||w[2]>T.max[2]||P[1]<T.min[1]||w[1]>T.max[1]||T.off||T.body&&(S||a.held===T.body))continue;let O=[g[0]-T.pos[0],g[1]-T.pos[1],g[2]-T.pos[2]];if(T.ball){let U=hi(O,_),X=hi(O,O)-T.ball**2,Z=U*U-X,V=-U-Math.sqrt(Math.max(0,Z));Z>=0&&V>=0&&V<=M&&(!y||V<y.t)&&(y={t:V,normal:O.map(($,H)=>($+_[H]*V)/T.ball),id:T.id,box:T});continue}let x=-1/0,D=1/0,N=0,C=1,L=!1;for(let U=0;U<3;U++){let X=hi(O,T.axes[U]),Z=hi(_,T.axes[U]),V=T.half[U];if(Math.abs(Z)<1e-9){if(Math.abs(X)>V){L=!0;break}continue}let $=(-Math.sign(Z)*V-X)/Z,H=(Math.sign(Z)*V-X)/Z;$>x&&(x=$,N=U,C=-Math.sign(Z)),D=Math.min(D,H)}L||x>D||x<0||x>M||y&&x>=y.t||(y={t:x,normal:T.axes[N].map(U=>U*C),id:T.id,box:T})}let R=r&&Am(r,g,_,y?y.t:M);return R?{...R,id:zm.id,box:zm}:y}function p(g,_,M,S,y){let w=[];for(let R of e){if(g+y<R.min[0]||g-y>R.max[0]||_+y<R.min[2]||_-y>R.max[2]||S+y<R.min[1]||M-y>R.max[1]||R.off||R.body&&a.held===R.body)continue;if(R.ball){let Z=qn(R.pos[1],M,S),V=[g-R.pos[0],Z-R.pos[1],_-R.pos[2]],$=Math.hypot(...V);$<y+R.ball&&w.push({normal:$>1e-6?V.map(H=>H/$):[0,1,0],depth:y+R.ball-$,box:R});continue}let T=Z=>R.axes.map(V=>hi([g-R.pos[0],Z-R.pos[1],_-R.pos[2]],V)),O=Z=>Math.hypot(...T(Z).map((V,$)=>V-qn(V,-R.half[$],R.half[$]))),x=M,D=S;for(let Z=0;Z<24;Z++){let V=x+(D-x)/3,$=D-(D-x)/3;O(V)<=O($)?D=$:x=V}let N=T((x+D)/2),C=N.map((Z,V)=>Z-qn(Z,-R.half[V],R.half[V])),L=Math.hypot(...C);if(L>=y)continue;let U,X;if(L>1e-6)U=C.map(Z=>Z/L),X=y-L;else{let Z=N.map(($,H)=>R.half[H]-Math.abs($)),V=Z.indexOf(Math.min(...Z));U=[0,0,0],U[V]=Math.sign(N[V])||1,X=Z[V]+y}w.push({normal:[0,1,2].map(Z=>U[0]*R.axes[0][Z]+U[1]*R.axes[1][Z]+U[2]*R.axes[2][Z]),depth:X,box:R})}let P=r&&dc(r,g,_,M,S,y);return P&&w.push(P),w}function d(g,_,M,S,y,w=1/0){if(_<g.min[0]-w||_>g.max[0]+w||M<g.min[2]-w||M>g.max[2]+w||y<g.min[1]-w||S>g.max[1]+w)return 1/0;if(g.ball)return Math.max(0,Math.hypot(_-g.pos[0],qn(g.pos[1],S,y)-g.pos[1],M-g.pos[2])-g.ball);let P=O=>Math.hypot(...g.axes.map((x,D)=>{let N=hi([_-g.pos[0],O-g.pos[1],M-g.pos[2]],x);return N-qn(N,-g.half[D],g.half[D])})),R=S,T=y;for(let O=0;O<20;O++){let x=R+(T-R)/3,D=T-(T-R)/3;P(x)<=P(D)?T=D:R=x}return P((R+T)/2)}function v(g,_,M,S,y,w,P){let R=d(g,M,S,y,w,P),T=d(g,M-_[0],S-_[2],y-_[1],w-_[1],P);return T<P&&T<R-1e-4&&!(_[1]>0&&g.max[1]<=y)}function f(g,_){let M=i.get(g);!M||M.off===_||(M.off=_,a?.toggled(M),M.isSolid&&!M.loose&&o.version++)}function b(g,_,M){let S=g.map(y=>i.get(y)).filter(y=>y?.mobile);S.length&&(s=s.map(y=>{let w=y.parts.map((P,R)=>R).filter(P=>!S.includes(y.parts[P]));return{...y,parts:w.map(P=>y.parts[P]),from:w.map(P=>y.from[P])}}).filter(y=>y.parts.length),s.push({parts:S,from:S.map(y=>[...y.offset]),by:_,t:0,seconds:M}),o.version++)}let m=(g,_)=>{let{vel:M,spin:S}=g;if(!S)return M;let[y,w,P]=_.map((R,T)=>R-g.pos[T]);return[M[0]+S[1]*P-S[2]*w,M[1]+S[2]*y-S[0]*P,M[2]+S[0]*w-S[1]*y]};return Object.assign(o,{gravity:Gm.gravity,speedOf:m,reset:()=>c(n),load:c,boxes:e,movers:t,step:h,raycast:u,overlaps:p,gap:d,touching:v,setOff:f,slide:b,part:g=>i.get(g),parts:i,guard:null,near:null}),Object.defineProperties(o,Object.getOwnPropertyDescriptors({get physics(){return a},get scene(){return n},get land(){return r},get water(){return n.water?n.water.level:-1/0}})),c(n),o}function Vm(n,e={},{home:t=()=>n.scene.spawn,hands:i=!0}={}){let r={...Gm,...e},a=t(),s={pos:[...a.pos],vel:[0,0,0],yaw:a.yaw*Math.PI/180,grounded:!1,sliding:!1,blocked:!1,crouched:!1,swimming:!1,state:"fall",landings:0,respawns:0,config:r,place:null},o=0,c=0,l=0,h=null,u=null,p=[0,0],d=()=>qn(r.height*.17,.1,.45),v=()=>r.height*(s.crouched?G1:1),f=()=>Math.min(r.step,r.height*(s.crouched?.2:.3)),b=()=>r.height*.2,m=C=>C[1]>=Math.cos(r.maxSlope*Math.PI/180)-1e-6;function g(C,L){let U=null;for(let X=0;X<km.length;X++){let[Z,V]=km[X],$=d()*.6,H=n.raycast([s.pos[0]+Z*$,C,s.pos[2]+V*$],[0,-1,0],L);if(!H)continue;let W={y:C-H.t,normal:H.normal,box:H.box};if(X===0)return W;m(W.normal)&&(!U||W.y>U.y)&&(U=W)}return U}let _=()=>n.speedOf(u,s.pos),M=()=>70*(r.height/1.7)**3;function S(){if(!u)return;let C=_();p=[C[0],C[2]],s.vel[0]+=p[0],s.vel[2]+=p[1],u=null}function y(){let C=d(),L=s.pos[1]+f()+C;return!n.overlaps(s.pos[0],s.pos[2],L,Math.max(L,s.pos[1]+r.height-C),C-.02).length}function w(C,L,U,X,Z){let{physics:V}=n,$=C.body,H=Math.min($.p[1],(Math.max(X,C.min[1])+Math.min(Z,C.max[1]))/2),W=[s.pos[0]-L[0]*d(),qn(H,C.min[1],C.max[1]),s.pos[2]-L[2]*d()],J=s.vel.map((oe,fe)=>oe+(u&&u!==C?_()[fe]:0)),ee=hi(J,L)-hi(V.velocity($,W),L);return ee<0&&V.push($,L.map(oe=>oe*-Math.min(-ee/(1/M()+V.ease($,W,L)),X1*U+.15*M()*Math.max(0,-ee-1))),W),hi(V.velocity($,W),L)}function P(C){let L=d(),U=s.grounded?f():Bm;for(let X=0;X<4;X++){let Z=s.pos[1]+U+L,V=n.overlaps(s.pos[0],s.pos[2],Z,Math.max(Z,s.pos[1]+v()-L),L);if(n.near)for(let I of n.near(s)){let z=s.pos[0]-I.pos[0],Y=s.pos[2]-I.pos[2],A=Math.hypot(z,Y),j=L+I.radius;A<j&&s.pos[1]<I.pos[1]+I.tall&&s.pos[1]+v()>I.pos[1]&&V.push({normal:A>1e-4?[z/A,0,Y/A]:[1,0,0],depth:j-A,box:null})}if(!V.length)return;let{normal:$,depth:H,box:W}=V.reduce((I,z)=>z.depth>I.depth?z:I),J=Math.hypot($[0],$[2]);if(m($)){s.pos[1]+=Math.min(H/$[1],L)+1e-5,s.vel[1]=Math.max(0,s.vel[1]);continue}let ee=J>.05&&($[1]>=0||s.grounded),oe=ee?[$[0]/J,0,$[2]/J]:$,fe=(ee?H/J:H)+1e-5;for(let I=0;I<3;I++)s.pos[I]+=oe[I]*Math.min(fe,L);let re=W?.body?Math.min(6,w(W,oe,C,Z-L,s.pos[1]+v())):0,G=hi(s.vel,oe)-re;if(G<0)for(let I=0;I<3;I++)s.vel[I]-=oe[I]*G;ee&&(s.blocked=!0)}}function R(C,L){let U=(n.water-s.pos[1])/r.height,X=s.swimming=U>V1;X&&(s.grounded&&S(),s.grounded=!1);let Z=Math.hypot(L.x,L.z),V=Z>1?1/Z:1,$=s.crouched?r.walkSpeed*H1:L.run?r.runSpeed:r.walkSpeed,H=X?(L.run?1.1:.75)*r.walkSpeed:$*(1-.5*qn((U-.15)/.5,0,1)),W=[L.x*V*H,L.z*V*H];if(!s.grounded&&!X&&(W[0]+=p[0],W[1]+=p[1]),h){let A=W[0]*h[0]+W[1]*h[2],j=h[0]**2+h[2]**2;A<0&&(W[0]-=h[0]*A/j,W[1]-=h[2]*A/j)}let J=Math.max(6,H*8)*(s.grounded||X?1:r.airControl)*C,ee=W[0]-s.vel[0],oe=W[1]-s.vel[2],fe=Math.hypot(ee,oe);if(fe>1e-9&&!(h&&Z<.01)&&(s.vel[0]+=ee*Math.min(1,J/fe),s.vel[2]+=oe*Math.min(1,J/fe)),l>0&&(c<=so||X)){let A=u?Math.max(0,_()[1]):0;S(),s.vel[1]=mc(r.gravity,r.jumpHeight)+A,s.grounded=!1,c=so+1,l=0,h=null}l-=C;let re=s.pos[1],G=s.vel[1],[I,,z]=s.pos;X?s.vel[1]+=(qn((U-W1)*r.height,-.5,.5)*16-s.vel[1]*5)*C:s.grounded||(s.vel[1]=Math.max(-k1,s.vel[1]-r.gravity*C)),s.pos[0]+=s.vel[0]*C,s.pos[2]+=s.vel[2]*C,s.grounded||(s.pos[1]+=(G+s.vel[1])/2*C);for(let A of[0,2])s.pos[A]=qn(s.pos[A],-n.scene.bounds,n.scene.bounds);P(C);let Y=s.grounded;if(s.grounded=s.sliding=!1,h=null,s.vel[1]<=1e-6){let A=Math.hypot(s.vel[0],s.vel[2])*C*Math.tan(Math.min(80,r.maxSlope)*Math.PI/180)+.005,j=Y?re+f()+A:Math.max(re,s.pos[1])+Bm,q=j-(Y?re-b():s.pos[1]-.001),B=g(j,q),te=({y:ae,box:se})=>{if(s.pos[1]=ae,s.vel[1]=0,s.grounded=!0,u=se.mobile||se.body?se:null,se.body){let pe=Y?0:Math.max(0,-G+_()[1]),Ee=1/M()+n.physics.ease(se.body,s.pos,[0,1,0]);n.physics.push(se.body,[0,-(M()*r.gravity*C+pe/Ee),0],s.pos)}if(!(Y||X)&&(s.landings++,p=[0,0],u)){let pe=_();s.vel[0]-=pe[0],s.vel[2]-=pe[2]}};if(B&&m(B.normal))te(B);else if(B&&B.y>=s.pos[1]-.02){let[ae,se,pe]=B.normal,Ee=Math.hypot(ae,pe),Te=Math.max(0,B.y-s.pos[1])*se/Ee;s.pos[0]+=ae/Ee*(Te+1e-4),s.pos[2]+=pe/Ee*(Te+1e-4);let xe=hi(s.vel,B.normal);if(xe<0)for(let ue=0;ue<3;ue++)s.vel[ue]-=B.normal[ue]*xe;let Ue=g(j,q);Ue&&m(Ue.normal)?(te(Ue),s.blocked=!0):(h=B.normal,s.sliding=!0)}}n.land&&Ai(n.land,s.pos[0],s.pos[2])>s.pos[1]+.12&&Math.max(Math.abs(s.pos[0]),Math.abs(s.pos[2]))<n.land.half&&(s.pos[0]=I,s.pos[2]=z,s.vel[0]=s.vel[2]=0,s.pos[1]=Math.max(s.pos[1],Ai(n.land,I,z)),s.vel[1]=Math.max(0,s.vel[1]),s.blocked=!0),Y&&!s.grounded&&S(),c=s.grounded?0:c+C}let T=null,O=()=>i&&s.grounded&&u?.loose?.drive&&!u.off?u.body:null;function x(){T&&(T.controls=null),T=null}s.toggleDrive=()=>(T?x():!s.carrying&&!s.crouched&&(T=O()),!!T),Object.defineProperties(s,{rover:{get:O},driving:{get:()=>!!T&&T===O()}}),s.step=(C,L={})=>{T&&(T!==O()||L.jump)&&x(),T&&(T.controls={throttle:qn(L.throttle||0,-1,1),steer:qn(L.side||0,-1,1),brake:!!L.crouch},s.yaw=Math.atan2(T.axes[2][0],T.axes[2][2]),L={});let U={x:L.x||0,z:L.z||0,run:!!L.run};L.jump&&(l=z1),s.blocked=!1;let X=[...s.pos];if(n.gravity=r.gravity,s.grounded&&u){let $=_();for(let H=0;H<3;H++)s.pos[H]+=$[H]*C}L.crouch&&!s.swimming?s.crouched=!0:s.crouched&&y()&&(s.crouched=!1);let Z=Math.max(1,Math.ceil(Math.max(Math.hypot(...s.vel),r.runSpeed)*C/(d()*.5)));for(let $=0;$<Z;$++)R(C/Z,U);if(Math.hypot(U.x,U.z)>.05){let $=Math.atan2(U.x,U.z)-s.yaw;s.yaw+=Math.atan2(Math.sin($),Math.cos($))*(1-Math.exp(-12*C))}T&&T!==O()&&x(),N(),s.pos[1]<-15&&(s.respawns++,s.respawn(s.place||t())),o=s.sliding&&Math.hypot(...s.pos.map(($,H)=>$-X[H]))<.004?o+C:0,o>.4&&(c=0);let V=Math.hypot(s.vel[0],s.vel[2]);return s.speed=V,s.state=s.swimming?"swim":s.grounded?V<.15?"idle":V<(r.walkSpeed+r.runSpeed)/2?"walk":"run":s.sliding?"slide":c<.08?s.state:s.vel[1]>0?"jump":"fall",s};let D=()=>{let C=n.physics.held,L=d()+.12+Math.max(...C.half),U=s.pos[1]+Math.max(r.height*.5,C.half[1]+.1);return[s.pos[0]+Math.sin(s.yaw)*L,U,s.pos[2]+Math.cos(s.yaw)*L]},N=()=>{let{physics:C}=n;if(!i||!C?.held)return;let L=D();if(Math.hypot(...L.map((X,Z)=>X-C.held.p[Z]))>1.6*Math.max(1,r.height/1.7)+Math.max(...C.held.half)){C.hold(null);return}C.carry(L,s.yaw,[s.vel[0],0,s.vel[2]])};return s.grab=()=>{let{physics:C}=n;if(!C)return{ok:!1,why:"none"};if(C.held)return C.hold(null),{ok:!0,held:null};let L=null,U=null;for(let X of C.bodies){if(X.box.off)continue;let Z=X.p.map((H,W)=>Math.max(0,Math.abs(H-s.pos[W]-(W===1?r.height*.45:0))-(X.box.max[W]-X.box.min[W])/2)),V=Math.hypot(Z[0],Z[2]),$=(X.p[0]-s.pos[0])*Math.sin(s.yaw)+(X.p[2]-s.pos[2])*Math.cos(s.yaw);if(!(V>j1*r.height/1.7||Z[1]>r.height*.5||$<0||u?.body===X)){if(X.m>q1||C.joints.some(H=>H.b===X||H.a===X)){U=X;continue}(!L||V<L.gap)&&(L={b:X,gap:V})}}return L?(C.hold(L.b),N(),{ok:!0,held:L.b.id}):{ok:!1,why:U?"heavy":"none"}},s.throwIt=()=>{let{physics:C}=n,L=C?.held;if(!L)return!1;C.hold(null);let U=Math.min(9,60/Math.sqrt(L.m));return L.v=[s.vel[0]+Math.sin(s.yaw)*U,U*.45,s.vel[2]+Math.cos(s.yaw)*U],!0},s.respawn=(C=t())=>{x(),s.pos=[...C.pos],s.vel=[0,0,0],s.yaw=C.yaw*Math.PI/180,s.grounded=s.crouched=s.swimming=!1,o=0,i&&n.physics?.hold(null),h=u=null,p=[0,0],c=so+1,l=0},s.moveTo=(C,L)=>{x(),s.pos=[...C],s.vel=[0,0,0],L!==void 0&&(s.yaw=L*Math.PI/180),s.grounded=!1,o=0,h=u=null,p=[0,0],c=so+1,l=0;let{physics:U}=n;if(i&&U?.held){let X=U.held;U.put(X,D()),N()}},s.launch=C=>{x(),S(),s.vel[1]=mc(r.gravity,C),s.grounded=!1,c=so+1,l=0,h=null},Object.defineProperties(s,{radius:{get:d},tall:{get:v},riding:{get:()=>u?.mobile&&(Math.hypot(...u.vel)>1e-6||u.motion&&!u.stopped)?u.id:null},deck:{get:()=>u},carrying:{get:()=>i&&!!n.physics?.held}}),s.speed=0,s.respawn(),s}var vd=256,yd=.75,Wm=1.5,gc=24,Xm=2.6,Y1=58;function $1(n,e,t,i,r,a){let s=i*.78,o=r-1;return[0,30,60].map((c,l)=>({id:`${n}-${l}`,type:"box",solid:!0,pos:[e,(o+a)/2,t],size:[s*2,a-o,s*2],rot:[0,c,0]}))}var xd=9,Z1=1/40;function J1(n,e){let t=[],i=[],r=[];for(let a of n){let{id:s,x:o,z:c,r:l,reach:h=0,weight:u,bounce:p,grip:d}=a,v=[[0,0]];if(h){let m=_=>Math.abs(e(o+Math.cos(_)*h,c-Math.sin(_)*h)-e(o-Math.cos(_)*h,c+Math.sin(_)*h)),g=0;for(let _=1;_<24;_++)m(_*Math.PI/24)<m(g)&&(g=_*Math.PI/24);a.turn=g,v=[0,-1,1].map(_=>[Math.cos(g)*h*_,-Math.sin(g)*h*_])}let f=Math.max(...v.map(([m,g])=>e(o+m,c+g)))+l+.01,b=v.map(([m,g],_)=>(t.push({id:`${s}.${_}`,type:"ball",solid:!0,pos:[o+m,f,c+g],size:[l*2,l*2,l*2],rot:[0,(a.turn||0)*180/Math.PI,0],physics:{weight:u/v.length,bounce:p,grip:d}}),_&&i.push({id:`${s}-${_}`,type:"weld",a:`${s}.0`,b:`${s}.${_}`,at:[o+m/2,f,c+g/2]}),`${s}.${_}`));r.push({...a,ids:b,away:!1,hit:0})}return{objects:t,joints:i,items:r}}function qm({ground:n,obstacles:e,loose:t=[],radius:i,scale:r=1}){let a=vd+1,s=vd*yd/2,o=new Float32Array(a*a);for(let S=0;S<a;S++)for(let y=0;y<a;y++)o[S*a+y]=n(y*yd-s,S*yd-s);let c=e.flatMap((S,y)=>(S.tiers||[[S.r,S.top]]).flatMap(([w,P],R)=>$1(`${y}-${R}`,S.x,S.z,w,n(S.x,S.z),P))),{objects:l,joints:h,items:u}=J1(t,n),p=Hm({bounds:i+1,spawn:{pos:[0,n(0,0),0],yaw:0},objects:[...c,...l],joints:h,terrain:Sm({cells:vd,heights:o,paint:new Uint8Array(a*a)})}),d=Vm(p,{height:Xm*r,jumpHeight:Wm,gravity:gc,maxSlope:Y1},{hands:!1}),v=mc(gc,Wm),f=!1,{physics:b}=p,m=new Map((b?.bodies||[]).map(S=>[S.id,S])),g=S=>{for(let y of S.balls)y.awake=!1,y.rest=1};for(let S of u)S.balls=S.ids.map(y=>m.get(y)),g(S);p.gravity=gc;function _(S){for(let y of u){if(y.hit=0,y.away){if(Math.hypot(d.pos[0]-y.x,d.pos[2]-y.z)<30)continue;for(let w of b.joints)y.balls.includes(w.a)&&(w.J=[0,0,0],w.T=[0,0,0]);for(let w of y.ids)p.setOff(w,!1);g(y),y.away=!1;continue}for(let w of y.balls){if(!w.awake){w.was=null;continue}w.was&&(y.hit=Math.max(y.hit,Math.hypot(w.v[0]-w.was[0],w.v[1]-w.was[1],w.v[2]-w.was[2])-gc*S*1.5));let P=Math.hypot(...w.v),R=w.p[1]-w.r-n(w.p[0],w.p[2])<.12,T=P>xd?xd/P:1;R&&P>0&&(T*=Math.max(0,1-y.drag*S/P));for(let D=0;D<3;D++)(D!==1||P>xd)&&(w.v[D]*=T),w.w[D]*=T;let O=Math.hypot(w.p[0],w.p[2]),x=O-(i-w.r);if(x>0){let D=w.p[0]/O,N=w.p[2]/O,C=Math.max(0,w.v[0]*D+w.v[2]*N)*1.4;w.p[0]-=D*x,w.p[2]-=N*x,w.v[0]-=D*C,w.v[2]-=N*C}w.was=[...w.v]}}}let M={items:u,x:0,y:0,z:0,vx:0,vz:0,airborne:!1,tookOff:!1,flight:0,floor:0,onLand:!0,edge:!1,jump(){f=!0},nudge(S,y,w){for(let P of u)if(!(P.away||Math.abs(P.balls[0].p[0]-S)>4||Math.abs(P.balls[0].p[2]-y)>4))for(let R of P.balls){let T=R.p[0]-S,O=R.p[2]-y,x=Math.hypot(T,O)||1;if(x>w+R.r||Math.abs(R.p[1]-R.r-n(S,y))>1.2)continue;let D=Math.min(3,1.1+12/P.weight)-(R.v[0]*T+R.v[2]*O)/x;D>0&&b.push(R,[T/x*D*R.m,0,O/x*D*R.m],R.p)}},remove(S){S.away=!0;for(let y of S.ids)p.setOff(y,!0)},place(S,y){d.pos=[S,n(S,y),y],d.vel=[0,0,0],f=!1,M.move(1/60,0,0,1)},move(S,y,w,P,R=r){if(!(S>0))return M;d.config.height=Xm*R,d.config.runSpeed=d.config.walkSpeed=P;let T=d.vel[1];for(let Z=Math.ceil(S/Z1-1e-9),V=0;V<Z;V++)p.step(S/Z),u.length&&_(S/Z),d.step(S/Z,{x:y/P,z:w/P,run:!0,jump:f&&!V});M.tookOff=!d.grounded&&T<=.01&&d.vel[1]>v/2,f=!1;let O=Math.hypot(d.pos[0],d.pos[2]);if(M.edge=O>i,M.edge){let Z=d.pos[0]/O,V=d.pos[2]/O,$=Math.max(0,d.vel[0]*Z+d.vel[2]*V);d.pos[0]=Z*i,d.pos[2]=V*i,d.vel[0]-=Z*$,d.vel[2]-=V*$,d.grounded&&(d.pos[1]=n(d.pos[0],d.pos[2]))}if(![...d.pos,...d.vel].every(Number.isFinite))throw new Error("The player left the world.");let[x,D,N]=d.pos,C=Ai(p.land,x,N),L=n(x,N)-C,U=p.raycast([x,D+.3,N],[0,-1,0],40),X=U?D+.3-U.t:C;return Object.assign(M,{x,z:N,y:D+L,vx:d.vel[0],vz:d.vel[2],floor:X+L,onLand:X-C<.12,airborne:!d.grounded&&(d.state==="jump"||d.state==="fall"),flight:Math.min(1,Math.max(0,(v-d.vel[1])/(2*v)))}),M}};return M.place(0,0),M}var jm=Math.PI*2,K1={boulder:{r:.85,weight:75,bounce:.05,grip:.9,drag:1.9},stone:{r:.55,weight:45,bounce:.1,grip:.9,drag:2.4},log:{r:.42,weight:34,bounce:.05,grip:.9,drag:2.4,reach:.78},gourd:{r:.5,weight:7,bounce:.35,grip:.8,drag:3.4},ember:{r:.5,weight:14,bounce:.25,grip:.8,drag:3.2},puff:{r:.55,weight:2.5,bounce:.7,grip:.7,drag:2.6},weed:{r:.6,weight:2,bounce:.55,grip:.7,drag:2.3}},Q1=[["gourd","log","stone","gourd","boulder","gourd","log","boulder","gourd"],["ember","stone","log","ember","boulder","ember","stone","boulder","log"],["puff","puff","log","puff","stone","puff","boulder","puff","log"],["weed","stone","weed","weed","log","weed","boulder","weed","stone"]];function Ym(n,{rnd:e,ground:t,open:i}){let r=[];return Q1[n].forEach((a,s)=>{let o=K1[a],c=o.r+(o.reach||0)+.5;for(let l=0;l<80;l++){let h=s<3,u=e()*jm,p=h?10+e()*8:18+Math.sqrt(e())*48,d=Math.cos(u)*p,v=Math.sin(u)*p;if(!(Math.hypot(t(d+.6,v)-t(d-.6,v),t(d,v+.6)-t(d,v-.6))/1.2>.2||!i(d,v,c)||r.some(b=>Math.hypot(b.x-d,b.z-v)<4))){r.push({id:`${a}${s}`,kind:a,x:d,z:v,...o});break}}}),r}var oo=new be,ey=new be;function is(n){let e=[],t=[],i=[];for(let{g:a,color:s,smooth:o}of n){let c=a.index?a.toNonIndexed():a;o||c.computeVertexNormals();let l=c.attributes.position,h=c.attributes.normal;for(let u=0;u<l.count;u+=3){let p=[l.getX(u)+l.getX(u+1)+l.getX(u+2),l.getY(u)+l.getY(u+1)+l.getY(u+2),l.getZ(u)+l.getZ(u+1)+l.getZ(u+2)];oo.set(typeof s=="function"?s(...p.map(d=>d/3)):s);for(let d=u;d<u+3;d++)e.push(l.getX(d),l.getY(d),l.getZ(d)),t.push(h.getX(d),h.getY(d),h.getZ(d)),i.push(oo.r,oo.g,oo.b)}c!==a&&c.dispose(),a.dispose()}let r=new ct;return r.setAttribute("position",new Re(e,3)),r.setAttribute("normal",new Re(t,3)),r.setAttribute("color",new Re(i,3)),r}function vc(n,e){let t=n.attributes.position,i=new F;for(let r=0;r<t.count;r++)e(i.fromBufferAttribute(t,r)),t.setXYZ(r,i.x,i.y,i.z);return n}var br=(n,e,t)=>oo.set(n).lerp(ey.set(e),t).getHex(),rs={rock(n,e){let t=vc(new Ln(n,1),r=>r.multiplyScalar(1+.05*Math.sin(r.x*7.3/n+1)*Math.cos(r.z*5.1/n-r.y*6.7/n))),i=e.tree==="cactus"||e.lava?br(e.rock,e.ground,.55):br(e.rock,e.leaf[0],.8);return is([{g:t,color:(r,a,s)=>a>n*(.42+.18*Math.sin(r*5/n+s*3/n))?i:br(e.rock,0,.06+.06*Math.sin(r*9/n+a*4/n))}])},log(n,e,t){let i=new Lt(n,n*1.04,t,11,5,!0);vc(i,o=>{let c=1+.05*Math.sin(o.y*5+Math.atan2(o.z,o.x)*3);o.x*=c,o.z*=c});let r=br(e.trunk,15915436,.62),a=[{g:i,color:(o,c,l)=>br(e.trunk,0,.1+.1*Math.sin(Math.atan2(l,o)*5.5))}];for(let o of[-1,1])for(let[c,l,h]of[[1.02,0,r],[.66,.012,br(r,e.trunk,.4)],[.36,.024,r]])a.push({g:new Fa(n*c,11).rotateX(-o*Math.PI/2).translate(0,o*(t/2+l),0),color:h});let s=e.glow?e.accent:e.lava?2759962:e.leaf[1];for(let[o,c]of[[-.5,.4],[-.28,1],[.55,3.6]])a.push({g:new Ln(1,0).scale(.15,.2,.15).translate(Math.cos(c)*n*.93,o,Math.sin(c)*n*.93),color:s});return is(a).rotateZ(Math.PI/2)},gourd(n,e){let t=vc(new Mt(n,32,14),i=>{let r=1-.09*Math.abs(Math.cos(Math.atan2(i.z,i.x)*4))*Math.hypot(i.x,i.z)/n;i.x*=r,i.z*=r,i.y*=.93});return is([{g:t,smooth:!0,color:(i,r,a)=>br(e.flowers[0],14715452,.5+.5*Math.cos(Math.atan2(a,i)*8))},{g:new Lt(.045,.085,.2,6).translate(0,n*.97,0),color:5995066},{g:new Dn(1).scale(.24,.025,.12).translate(.2,n*.95,.04),color:e.leaf[1]}])},shell(n){let e=new Ln(n,1),t=e.attributes.position;for(let i=0;i<t.count;i+=3)for(let r of["X","Y","Z"]){let a=t[`get${r}`](i),s=t[`get${r}`](i+1),o=t[`get${r}`](i+2),c=(a+s+o)/3;[a,s,o].forEach((l,h)=>t[`set${r}`](i+h,c+(l-c)*.8))}return is([{g:e,color:(i,r)=>br(2956056,5911849,.5+.5*Math.sin(i*11+r*17))}])},spots(n,e){let t=[];for(let i=0;i<16;i++){let r=1-(i+.5)/8,a=i*2.4,s=Math.sqrt(1-r*r),o=new F(Math.cos(a)*s,r,Math.sin(a)*s),c=.07+.05*Math.abs(Math.sin(i*2.3)),l=new Mt(1,8,6).scale(c,c,.03);l.applyQuaternion(new Yt().setFromUnitVectors(new F(0,0,1),o)).translate(o.x*n*.985,o.y*n*.985,o.z*n*.985),t.push({g:l,color:i%3?e.leaf[2]:e.leaf[1]})}return is(t)},weed(n){let e=[];for(let t=0;t<13;t++){let i=n*(.62+.36*(t*.618%1)),r=new ji(i,.02+.012*(t%3),4,18,jm*(.72+.28*(t*.37%1)));vc(r,a=>{a.z+=.07*Math.sin(a.x*9+t)}),e.push({g:r.rotateX(t*1.9).rotateY(t*2.4),color:[11108682,9069620,12884828][t%3]})}return is(e)}};function $m(n,e,{geo:t,mat:i,mesh:r}){let{kind:a,r:s}=n,o=`push-${e.name}-${a}`,c=i(16777215,.88),l=c.userData.painted;l||(l=c.userData.painted=c.clone(),l.vertexColors=!0,l.userData={});let h=(p,d)=>r(t(`${o}-${p}`,d),l),u=new Ct;return(a==="boulder"||a==="stone")&&u.add(h("rock",()=>rs.rock(s,e))),a==="log"&&u.add(h("log",()=>rs.log(s,e,2*n.reach+s*1.5))),a==="gourd"&&u.add(h("gourd",()=>rs.gourd(s,e))),a==="weed"&&u.add(h("weed",()=>rs.weed(s))),a==="ember"&&u.add(h("shell",()=>rs.shell(s)),r(t(`${o}-core`,()=>new Mt(s*.86,14,10)),i(16747061,.6,16734740,{glow:1.5}),!1)),a==="puff"&&u.add(h("spots",()=>rs.spots(s,e)),r(t(`${o}-body`,()=>new Mt(s*.98,20,14)),i(12578534,.7,e.accent,{glow:.42}))),u}var K=n=>document.querySelector(n),mt=n=>[...document.querySelectorAll(n)],{clamp:st,lerp:Ft,smoothstep:ot}=Qr,ke=Math.PI*2,St=[{name:"Verdara",biome:"Lush \xB7 Gentle",danger:1,color:"#68b976",blurb:"Rolling meadows and plenty of fruit. Most locals are curious, not hungry.",sky:10212810,nightSky:1518141,fog:12115408,nightFog:1782080,ground:5019740,accent:14217062,water:8378056,leaf:[6270549,7651426,5151306,8833371],trunk:6966580,rock:7373947,flowers:[16373102,16091805,13215231,16777215],tree:"round",predators:.12,hunger:1,dayLight:1},{name:"Emberune",biome:"Volcanic \xB7 Fierce",danger:3,color:"#e56d43",blurb:"Lava pools scorch the careless and predators hunt in the ash. Fortune favors the bold.",sky:9065033,nightSky:2363410,fog:9065546,nightFog:2757651,ground:7158051,accent:16753216,water:16734751,leaf:[12405049,13657146,10238512,14711356],trunk:3875616,rock:5718074,flowers:[16757575,16740419],tree:"spire",predators:.45,hunger:1.1,dayLight:.9,lava:!0},{name:"Lumora",biome:"Biolume \xB7 Strange",danger:2,color:"#5b70cf",blurb:"Endless twilight. Glowing fungi feed skittish, strange life that startles easily.",sky:2834552,nightSky:725040,fog:3296115,nightFog:1120826,ground:3229807,accent:7337168,water:7337168,leaf:[5494965,8052991,11635967,5494965],trunk:13620991,rock:4938374,flowers:[7337168,11635967,8052991],tree:"mushroom",glow:!0,predators:.28,hunger:1,dayLight:.55},{name:"Aridia",biome:"Desert \xB7 Sparse",danger:2,color:"#dcad5e",blurb:"Blazing dunes where hunger bites fast. The oasis is your lifeline.",sky:15253378,nightSky:2235706,fog:14068331,nightFog:2761792,ground:12158274,accent:14018920,water:6079446,leaf:[5737803,7052882,5210181],trunk:9071173,rock:10188104,flowers:[16748465,16765286],tree:"cactus",predators:.3,hunger:1.45,dayLight:1.05}],jn={diet:[["Herbivore","\u{1F33F}",0],["Omnivore","\u{1F34E}",12],["Carnivore","\u{1F9B7}",18]],body:[["Cephalized","\u25CF",0],["Fusiform","\u2B2D",10],["Osteoderms","\u2B22",22]],mouth:[["Grinding","\u25E1",0],["Keratin Beak","\u25C7",8],["Carnassial","\u22C0",18]],legs:[["Plantigrade","\u2229",0],["Digitigrade","\u27CB",14],["Saltatorial","\u2301",18]]},Er={diet:["Herbivores digest plant tissue only, but social species are easier to befriend.","Omnivores eat anything, though each meal is a little less efficient.","Carnivores gain the most from meat and hit harder, but timid prey flee sooner."],body:["Cephalization concentrates sensory structures at the anterior end.","A fusiform profile reduces drag and supports efficient forward locomotion.","Osteoderms are dermal bone plates that trade flexibility and speed for protection."],mouth:["Broad grinding surfaces process fibrous plant tissue.","A keratinized beak shears food without mineralized teeth.","Carnassial-like edges concentrate force for slicing animal tissue."],legs:["Plantigrade feet contact the ground from heel to toe for stability.","Digitigrade posture elevates the heel and lengthens effective stride.","Saltatorial hindlimbs store and release elastic energy for jumping."]},ho=["#d8ef66","#ff8b62","#75ded1","#a993e9","#f2d7a0","#e95d72","#6fb2ff","#f5b84b"],ty=["#d8ef66","#ff8b62","#75ded1","#a993e9","#f2d7a0","#e95d72","#8fd46b","#f5b84b","#6fb2ff","#c77dff","#ffd166","#4ecdc4"],os=[{id:"fleet",name:"Fleet Feet",icon:"\u26A1",text:"+18% move speed per rank. Longer, springier legs."},{id:"thorn",name:"Thorn Hide",icon:"\u2726",text:"Take 25% less damage per rank. Grows dorsal thorns."},{id:"kindred",name:"Kindred Call",icon:"\u266B",text:"Wider harmony window and +1 pack size per rank. Grows a crest."},{id:"fang",name:"Apex Jaw",icon:"\u2694",text:"+2 bite damage per rank for you and your pack. Grows tusks."},{id:"senses",name:"Keen Senses",icon:"\u25C9",text:"+40% radar range per rank. Grows glowing antennae."},{id:"gut",name:"Iron Gut",icon:"\u2668",text:"Hunger drains 25% slower per rank. Rank 2 digests anything."}],ug=3,uo=5,ny=100,Tr=84,la=7,po=240,Od="oddkin-wild-worlds-save-v2",hs={curious:{label:"CURIOUS",mood:"Curious about you",window:1.35,hostile:!1},timid:{label:"TIMID",mood:"Skittish, ready to bolt",window:1,hostile:!1},territorial:{label:"TERRITORIAL",mood:"Guarding its ground",window:.85,hostile:!0},predator:{label:"PREDATOR",mood:"Sizing you up as prey",window:.62,hostile:!0}},Pc=()=>({tail:0,reach:1,stride:1,height:1,eyes:0,coat:0,head:0,diet:0,body:0,mouth:0,legs:0,arms:0,legPairs:1,spine:1,width:1,color:ho[0],faceX:0,faceY:0}),Ic=()=>Object.fromEntries(os.map(n=>[n.id,0])),E={screen:"planet",planet:0,name:"Pip",genome:Pc(),tier:0,adapt:Ic(),bones:0,boneGoal:5,health:100,hunger:100,clock:po*.08,player:{x:0,z:0},entities:[],species:[],journal:new Set,stats:{friends:0,defeats:0,bones:0,time:0},paused:!1,creatorMode:"new",victory:!1,keepExploring:!1};function Bn(n){return()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}var wn=(n,e)=>e[Math.floor(n()*e.length)],dg=n=>typeof n=="string"?parseInt(n.slice(1),16):n,rt=(n,e,t,i)=>Math.hypot(n-t,e-i),Ar=(n,e)=>Math.atan2(Math.sin(e-n),Math.cos(e-n)),Un=[27,-22,9],iy=[Un,[-38,30,7],[44,34,6],[-20,-52,7]],Cr=[Un],xc=St[0];function Lc(n,e){return n*(1+.105*Math.sin(3*e+n)+.065*Math.cos(5*e)+.035*Math.sin(9*e))}function On(n,e,[t,i,r]){return Math.hypot(n-t,e-i)-Lc(r,Math.atan2(e-i,n-t))}function Le(n,e){for(let t of Cr){let[i,r,a]=t;if(Math.abs(n-i)>a+8||Math.abs(e-r)>a+8)continue;let s=On(n,e,t);if(s<6){let o=co(i,r)+.18+st(s*.19,-.48,.32);return Ft(o,co(n,e),ot(s,1.5,6))}}return co(n,e)}var ui;function ry(){if(ui)return ui;let n=256,e=new Uint8Array(n*n*4),t=Bn(138),i=[4,12,32,96].map(r=>{let a=Array.from({length:r*r},t),s=(o,c)=>a[c%r*r+o%r];return(o,c)=>{let l=Math.floor(o*r),h=Math.floor(c*r),u=ot(o*r-l,0,1),p=ot(c*r-h,0,1);return Ft(Ft(s(l,h),s(l+1,h),u),Ft(s(l,h+1),s(l+1,h+1),u),p)}});for(let r=0;r<n*n;r++){let a=r%n/n,s=Math.floor(r/n)/n,o=i.reduce((l,h)=>l+h(a,s),0)/4,c=st(110+175*o+t()*38,0,255);e.set([c,Math.min(255,c*(.89+.22*o)),c*.91,255],4*r)}return ui=new ii(e,n,n),ui.wrapS=ui.wrapT=zr,ui.repeat.set(15,15),ui.generateMipmaps=!0,ui.magFilter=It,ui.minFilter=oi,ui.needsUpdate=!0,ui}function ay(n,e,[t,i,r]){let a=[],s=[],o=[],c=new be(e.water);for(let d=0;d<=10;d++){let v=d/10;for(let f=0;f<96;f++){let b=f*ke/96,m=v*Lc(r,b);a.push(m*Math.cos(b),0,m*Math.sin(b)),o.push(1,1,1,e.lava?1:.86-.63*ot(v,.52,1));let g=d*96+f,_=d*96+(f+1)%96;d&&s.push(g-96,_,g),d>1&&s.push(g-96,_-96,_)}}let l=new ct;l.setAttribute("position",new Re(a,3)),l.setAttribute("color",new Re(o,4)),l.setIndex(s),l.computeVertexNormals();let h=new vr({color:c,vertexColors:!0,transparent:!e.lava,depthWrite:!!e.lava,roughness:e.lava?.65:.22,emissive:e.lava?16728328:e.glow?e.water:0,emissiveIntensity:e.lava?1.35:.32}),u=Ze(l,h,!1);if(u.position.set(t,co(t,i)+.19,i),u.userData.dispose=u.userData.ownGeometry=u.userData.ownMaterial=!0,n.add(u),e.lava){let d={value:0};return h.onBeforeCompile=v=>{v.uniforms.heatTime=d,v.fragmentShader=`uniform float heatTime;
`+v.fragmentShader.replace("#include <opaque_fragment>",`
        vec2 rockUV=cameraPosition.xz+(vec4(-vViewPosition,0.)*viewMatrix).xz;
        float drift=heatTime*.42;
        float crust=sin(rockUV.x*2.7+cos(rockUV.y*3.+drift))+cos(rockUV.y*2.3+sin(rockUV.x*4.-drift));
        outgoingLight=mix(outgoingLight*vec3(1.6,2.4,1.),vec3(.115,.017,.012),smoothstep(.15,.51,abs(crust)));
        #include <opaque_fragment>`)},d}let p={value:0};return h.onBeforeCompile=d=>{d.uniforms.waveTime=p,d.uniforms.skyTint={value:En.background},d.fragmentShader=`uniform float waveTime; uniform vec3 skyTint;
`+d.fragmentShader.replace("#include <opaque_fragment>",`
      vec2 lake=cameraPosition.xz+(vec4(-vViewPosition,0.0)*viewMatrix).xz;
      float wave=sin(lake.x*3.2+lake.y*1.7+waveTime)+cos(lake.y*5.1-waveTime*1.3);
      float edge=1.0-abs(dot(normalize(vViewPosition),normal));
      outgoingLight=mix(outgoingLight,skyTint,clamp(.12+.62*edge*edge+.08*wave,0.,.82));
      outgoingLight+=skyTint*.32*smoothstep(1.72,2.,wave);
      #include <opaque_fragment>`)},p}function sy(n,e){let t=Bn(315+E.planet),i=Ye(16777215),r=Ie("gravel",()=>new Ln(1,0)),a=Ie("frond",()=>new Dn(1)),s=Ie("wood",()=>new Lt(.65,1,1,6)),o=Le(0,0);for(let c=0;c<104;c++){let l=c*2.4,h=.84+t()*.7,u=h*Math.cos(l),p=h*Math.sin(l),d=o+.11+(h-.84)*.43+t()*.1;n.add("wicker",s,i,et(u,d,p,0,-l+Math.PI/2,Math.PI/2,.048,.54+t()*.52,.05),wn(t,[7619369,10578492,13867864])),c%3===0&&n.add("lining",a,i,et(u*.78,d-.05,p*.78,0,-l,.38,.39,.06,.14),e.accent),c<12&&n.add("shell",r,i,et(u*1.25,Le(u*1.25,p*1.25)+.055,p*1.25,t(),l,0,.13,.045,.09),16770748)}for(let c=0;c<70;c++){let l=c*2.4,h=144+t()*36,u=14+t()*25;n.add("ridge",Ie("peak",()=>new Pn(1,1,7)),i,et(h*Math.cos(l),-6,h*Math.sin(l),.15,l,.21,u,u*(.9+t()),u*.8),e.rock,!1)}for(let c=0;c<380;c++){let l=t()*ke,h=5+Math.sqrt(t())*80,u=h*Math.cos(l),p=h*Math.sin(l);if(e.glow&&Math.abs(sa(u,p))<2.5||Cr.some(v=>On(u,p,v)<1.8))continue;for(let v=0;v<6;v++){let f=u+t()*2-1,b=p+t()*2-1,m=.04+t()**3*.25;n.add("gravel",r,i,et(f,Le(f,b),b,0,t()*ke,0,m,m*.58,m*.82),e.rock,!1)}if(c%3===0)continue;let d=.32+t()*.68;for(let v=0;v<10;v++){let f=v*2.4+l,b=d*(.5+t()*.5),m=c%2?.48:1.02,g=u+Math.cos(f)*b*Math.cos(m),_=p+Math.sin(f)*b*Math.cos(m);n.add("leaves",a,i,et(g,Le(u,p)+b*Math.sin(m),_,0,-f,m,b,.058,b*(c%2?.29:.12)),new be(e.ground).lerp(new be(e.accent),.18+.52*t()).getHex(),!1),v<3&&c%2&&n.add("buds",r,i,et(g,Le(u,p)+b*.88,_,0,f,0,.1,.18,.1),wn(t,e.flowers),!1)}}}function sa(n,e){return n-27-7*Math.sin((e+22)*.105)-3*Math.sin((e+22)*.26)}function co(n,e){let t=Math.hypot(n,e);return(xc.tree==="cactus"?1.6*Math.sin(.17*n+.055*e+Math.sin(.14*e)):xc.lava?.58*Math.abs(Math.sin(.28*n)*Math.cos(.24*e)):xc.glow?-.72*Math.exp(-.14*sa(n,e)**2):0)*ot(t,8,22)+Math.sin(n*.045)*2+Math.cos(e*.052)*1.55+Math.sin((n+e)*.025)*1.2+Math.sin(Math.hypot(n,e)*.07)*.65}var Mc=new Map;function Ie(n,e){let t=Mc.get(n);return t||(t=e(),Mc.set(n,t)),t}var Zm=new Map;function Ye(n,e=.78,t=0,i={}){let r=[n,e,t,i.flat?1:0,i.opacity??1,i.glow??.6].join("|"),a=Zm.get(r);return a||(a=new vr({color:n,roughness:e,metalness:0,emissive:t,emissiveIntensity:t?i.glow??.6:0,flatShading:!!i.flat,transparent:(i.opacity??1)<1,opacity:i.opacity??1}),Zm.set(r,a)),a}function Ze(n,e,t=!0){let i=new Rt(n,e);return i.castShadow=t,i.receiveShadow=!0,i}var qw=new Be,oy=new Yt,ly=new ni,cy=new F,hy=new F,Cd=new be;function et(n,e,t,i=0,r=0,a=0,s=1,o=s,c=s){return new Be().compose(cy.set(n,e,t),oy.setFromEuler(ly.set(i,r,a)),hy.set(s,o,c))}var fo=class{constructor(){this.sets=new Map}add(e,t,i,r,a=16777215,s=!0){let o=this.sets.get(e);o||(o={geometry:t,material:i,cast:s,items:[]},this.sets.set(e,o)),o.items.push({matrix:r,color:a})}build(e){for(let[t,i]of this.sets){let r=new Mi(i.geometry,i.material,i.items.length);i.items.forEach((a,s)=>{r.setMatrixAt(s,a.matrix),r.setColorAt(s,Cd.set(a.color))}),r.instanceMatrix.needsUpdate=!0,r.instanceColor&&(r.instanceColor.needsUpdate=!0),r.name=t,r.castShadow=i.cast,r.receiveShadow=!0,r.computeBoundingSphere(),r.userData.dispose=!0,e.add(r)}}},bt={ctx:null,muted:!1};try{bt.muted=localStorage.getItem("oddkin-muted")==="1"}catch{}function an(n,e=.12,t="sine",i=.12,r=0,a=0){if(!bt.muted)try{bt.ctx||(bt.ctx=new(window.AudioContext||window.webkitAudioContext));let s=bt.ctx,o=s.currentTime+r;s.state==="suspended"&&s.resume();let c=s.createOscillator(),l=s.createGain();c.type=t,c.frequency.setValueAtTime(n,o),a&&c.frequency.exponentialRampToValueAtTime(Math.max(40,n+a),o+e),l.gain.setValueAtTime(1e-4,o),l.gain.exponentialRampToValueAtTime(i,o+.012),l.gain.exponentialRampToValueAtTime(1e-4,o+e),c.connect(l).connect(s.destination),c.start(o),c.stop(o+e+.02)}catch{}}var Li={pickup:()=>{an(660,.1,"triangle"),an(990,.14,"triangle",.1,.07)},eat:()=>{an(320,.08,"square",.05),an(260,.1,"square",.05,.08)},bite:()=>an(220,.12,"sawtooth",.07,0,-120),hurt:()=>an(140,.25,"sawtooth",.09,0,-60),beat:n=>an([523,659,784][n]||784,.18,"sine",.14),miss:()=>an(160,.18,"square",.06,0,-40),friend:()=>[523,659,784,1046].forEach((n,e)=>an(n,.18,"triangle",.1,e*.08)),evolve:()=>[392,494,587,784].forEach((n,e)=>an(n,.6,"sine",.08,e*.05)),discover:()=>{an(880,.1,"sine",.07),an(1320,.18,"sine",.06,.09)}};function us(){return ny+E.tier*10}function mo(n=E.genome){return["diet","body","mouth","legs"].reduce((e,t)=>e+jn[t][n[t]][2],0)+n.arms*10+(n.legPairs-1)*12}function _o(){let n=E.genome,e=E.adapt;return{speed:4+n.legs*2+e.fleet*2-(n.body===2?1:0),social:5+(n.mouth===0?2:0)+(n.diet===0?1:0)+n.arms+e.kindred*2,attack:2+n.mouth*2+n.body+(n.diet===2?1:0)+e.fang*2,health:5+n.body*2+(n.legPairs-1)}}var Qi=()=>60+_o().health*8,Rd=()=>3+E.adapt.kindred,uy=()=>34*(1+E.adapt.senses*.4),Rr=()=>.85+E.tier*.07;function Dc(n){let e=E.genome.diet;return e===1||E.adapt.gut>=2||e===0&&n==="plant"||e===2&&n==="meat"}function Nc(n){return{...n}}var _d=new Map;function pg(n,e){if(!e)return Ye(n,.62);if(!_d.has(e)){let a=new Uint8Array(262144),s=Bn(937+e),o=Array.from({length:128},()=>[s(),s(),.004+.013*s()]);for(let l=0;l<256;l++)for(let h=0;h<256;h++){let u=h/256,p=l/256,d=Math.hypot((u*10+Math.floor(p*6)*.5)%1-.5,p*6%1-.5),v=Math.cos(u*ke*10+1.6*Math.sin(p*12)),b=(e===1?d<.26:e===2?v>.35:e===3?Math.abs(d-.28)<.055:e===4?Math.sin(28*p+2*Math.cos(8*u*ke))>0:p<.48+.06*Math.cos(6*u*ke))?52:255;if(e===6){b=235;for(let[m,g,_]of o){let M=Math.abs(u-m);if(2*Math.min(M,1-M)**2+(p-g)**2<_*_){b=73;break}}}else if(e===7){let m=p*13,g=(u*22+.5*Math.floor(m))%1-.5,_=m%1-.85+1.95*g*g;b=130+95*ot(Math.abs(_),0,.14)+29*g}else if(e===8){let m=u*116+1.3*Math.sin(p*17+Math.sin(u*ke*9));b=st(194+27*Math.sin(ke*m)+23*Math.sin(3*ke*m+p*38)+s()*22,0,255)}a.set([b,b,b,255],4*(h+l*256))}let c=new ii(a,256,256);c.magFilter=It,c.minFilter=oi,c.generateMipmaps=c.needsUpdate=!0,_d.set(e,{map:c,materials:new Map})}let{map:t,materials:i}=_d.get(e);return i.has(n)||i.set(n,new vr({color:n,map:t,roughness:.64})),i.get(n)}function dy(){let n=new pr,e=new Yi(-2,2,1.55,-1.55,.1,30),t=new ai(16774094,3);t.position.set(-3,6,4),n.add(t,new xr(16777215,8943462,2)),ie.renderer.setSize(144,112,!1);for(let i of mt('.trait-btn:not([data-type="diet"]),[data-head],[data-feature]')){let r=i.dataset.type||i.dataset.feature||"head",a={...Pc(),color:"#81dec5",[r]:Number(i.dataset.i??i.dataset.head)},s=er(a);n.add(s);let[o,c,l]={tail:[1.6,.83,2.05],head:[2.45,1.22,.4],eyes:[1.98,1.9,.18],mouth:[1.46,2,.5],legs:[.6,1.55,1.05],coat:[1.56,1.2,2.22]}[r]||[1.36,.96,.94];s.rotation.y=Math.PI+l,e.position.set(0,o+.9,9),e.lookAt(0,o,0),e.zoom=c,e.updateProjectionMatrix(),ie.renderer.render(n,e);let h=document.createElement("canvas");h.width=144,h.height=112,h.getContext("2d").drawImage(ie.renderer.domElement,0,0,144,112),i.querySelector("span")?.remove(),i.prepend(h),n.remove(s)}}function py(){for(let[e,t]of Object.entries({tail:["None","Whip","Curl","Plume"],eyes:["Round","Wide","Slit"],coat:["Solid","Spots","Stripes","Rings","Waves","Mantle","Freckles","Scales","Fur"]}))K("#"+e+"-options").innerHTML=t.map((i,r)=>`<button data-feature="${e}" data-i="${r}">${i}</button>`).join("");mt("[data-feature]").forEach(e=>e.onclick=()=>{E.genome[e.dataset.feature]=+e.dataset.i,di()}),mt("[data-page]").forEach(e=>e.onclick=()=>{mt("[data-page]").forEach(t=>{t.setAttribute("aria-pressed",String(t===e)),K("#"+t.dataset.page).hidden=t!==e}),K(".shelf-scroll").scrollTop=0,Jm(!1),Mo()}),K("#sculpt").onclick=()=>Jm(!ie.sculpt);for(let e of["height","reach","stride"])K("#"+e+"-slider").oninput=t=>{aa||(aa=bc()),E.genome[e]=+t.target.value/100,di()};let n;mt(".option-grid button,.swatch").forEach(e=>{e.draggable=!0,e.ondragstart=t=>{n=e,t.dataTransfer.setData("text/plain",e.textContent),_t.classList.add("receiving")},e.ondragend=()=>{n=null,_t.classList.remove("receiving")}}),_t.ondragover=e=>{n&&e.preventDefault()},_t.ondrop=e=>{e.preventDefault(),n?.click()}}function Jm(n){ie.sculpt=n,K("#sculpt").setAttribute("aria-pressed",String(n)),K(".preview-help").textContent=n?"Drag sideways for width \xB7 Up for height":"Drag to rotate \xB7 Drag the face to move it"}var fy=(()=>{let e=new Uint8Array(16384),t=Bn(504);for(let r=0;r<128;r++)for(let a=0;a<128;a++){let s=a/128*ke,o=r/128*ke,c=Math.cos(16*s+1.8*Math.sin(o*8))*Math.cos(12*o);e[r*128+a]=128+54*c+54*(t()-.5)}let i=new ii(e,128,128,$a);return i.wrapS=i.wrapT=zr,i.repeat.set(3,2),i.magFilter=It,i.minFilter=oi,i.generateMipmaps=!0,i.needsUpdate=!0,i})(),Md=new Map;function Km(n,e,t=!1){let i=n.id+"-"+e+"-"+t;if(!Md.has(i)){let r=n.clone();r.vertexColors=t,e&&(r.bumpMap=n.map||fy,r.bumpScale=n.map?.016:.008),Md.set(i,r)}return Md.get(i)}function Fd(n,e,t){n.computeVertexNormals();let i=n.attributes.normal,r=new F,a=new F;for(let s=0;s<=e;s++){let o=s*(t+1);r.fromBufferAttribute(i,o).add(a.fromBufferAttribute(i,o+t)).normalize(),r.lengthSq()<.01&&r.set(0,s===0?1:-1,0);for(let c of[o,o+t])i.setXYZ(c,r.x,r.y,r.z)}}function my(n,e,t){let i=n.attributes.position,r=[],a=[];for(let s of["travel","lift"]){let o=new ct,c=i.clone();o.setIndex(n.index),o.setAttribute("position",c);for(let h=0;h<c.count;h++){let u=i.getY(h),p=ot(-u,-.02,.85),d=Math.exp(-(((u+.35)/.21)**2));s==="travel"?c.setZ(h,c.getZ(h)+.48*p):(c.setY(h,u+.24*p),c.setZ(h,c.getZ(h)-.12*d))}Fd(o,e,t);let l=o.attributes.normal;for(let h=0;h<c.array.length;h++)c.array[h]-=i.array[h],l.array[h]-=n.attributes.normal.array[h];r.push(c),a.push(l)}n.morphTargetsRelative=!0,n.morphAttributes.position=r,n.morphAttributes.normal=a}function Pi(n,e,t=24,i=18){return Ie("organic-"+n,()=>{let r=new Mt(1,t,i),a=r.attributes.position;for(let s=0;s<a.count;s++)a.setXYZ(s,...e(a.getX(s),a.getY(s),a.getZ(s)));if(Fd(r,i,t),n.startsWith("body")){let s=[];for(let o=0;o<a.count;o++){let c=ot(a.getY(o),-.65,.85),l=Math.abs(a.getX(o)),h=1-.33*c-.085*l;s.push(h,h*(.93+.07*c),h*(.8+.2*c))}r.setAttribute("color",new Re(s,3))}return r})}function bd(n,e){return Ie("sweep-"+n,()=>{let t=new Hr(e.map(([l,h,u])=>new F(l,h,u))),i=(e.length-1)*3,r=10,a=new Xr(t,i,1,r,!1),s=a.attributes.position,o=a.attributes.normal,c=new F;for(let l=0;l<=i;l++){let h=t.getUtoTmapping(l/i);t.getPoint(h,c);let u=h*(e.length-1),p=Math.min(Math.floor(u),e.length-2),d=Ft(e[p][3],e[p+1][3],ot(u-p,0,1));for(let v=l*(r+1);v<(l+1)*(r+1);v++)s.setXYZ(v,c.x+d*o.getX(v),c.y+d*o.getY(v),c.z+d*o.getZ(v))}if(Fd(a,i,r),n.startsWith("leg")&&my(a,i,r),n.startsWith("tail")){let l=s.clone();for(let h=0;h<s.count;h++){let u=Math.floor(h/(r+1))/i;l.setXYZ(h,.41*u*u,0,0)}a.morphTargetsRelative=!0,a.morphAttributes.position=[l]}return a})}function er(n,{scale:e=1,mut:t=null,cheapShadows:i=!1,juvenile:r=!1}={}){let a=new Ct,s=new Ct,o=new Ct;a.add(o),o.add(s);let c=dg(n.color),l=Km(Ye(c,.62),!i),h=Ye(1522997,.6),u=Ye(16776688,.3),p=Ye(531234,.085),d=Ye(new be(c).offsetHSL(.02,-.08,-.2).getHex(),.7),v=Ye(15204208,.4,15204208,{glow:1.2}),f=(n.stride||1)+(t?.fleet||0)*.12,b=(f-1)*1.05,m=H=>(H.castShadow=!i,H),g=Pi("body"+n.body,(H,W,J)=>{let ee=Math.exp(-((W-.44)**2)*7),oe=n.body===1?1-.28*J:n.body===2?1-.15*W:1-.21*W+.11*ee,fe=n.body===1?-.19*J:n.body===2?.13*(1-J*J):-.09*J;return[H*oe,W+fe,J*(1-.08*W)-.14*ee]},32,24),_=[[1.06,1,1.03],[.81,.89,1.32],[1.18,.95,1.08]][n.body],M=_[2]*n.spine,S=m(Ze(g,Km(pg(c,n.coat),!i,!0)));S.scale.set(_[0]*n.width,_[1]*(.85+.15*n.spine),M),S.position.y=1.55,s.add(S);let y=Ye(new be(c).lerp(new be(16772026),.52).getHex(),.74),w=Ze(Pi("bib",(H,W,J)=>[H*(1-.26*W),W,J+.45*W]),y,!1);w.scale.set(S.scale.x*.69,.67,M*.39),w.position.set(0,1.29,-M*.65),s.add(w);let P=[],R=[],T=[],O=null;if(n.tail){O=new Ct,O.position.set(0,1.39,M*.64);let H=n.tail===2,W=m(Ze(bd("tail"+n.tail,[[0,0,0,.23],[0,-.06,.45,.28],[0,-.12,.84,.19],[0,.04,1.2,.14],[0,.34,1.38,.1],[0,.62,H?1.28:1.55,.07],[0,.74,H?.99:1.76,0]]),l));if(O.add(W),O.userData.trunk=W,n.tail===3){let J=Ze(Pi("plume",(ee,oe,fe)=>[ee*(1-oe*.45),oe,fe]),d);J.position.set(0,.62,1.63),J.scale.set(.33,.56,.12),J.rotation.x=.79,O.add(J),O.userData.fan=J}s.add(O)}if(n.head)for(let H of[-1,1]){let W=new Ct,J=S.scale.x;W.position.set(H*J*.48,1.55+S.scale.y*.72,-M*.22),W.rotation.z=-H*(n.head===2?1.12:.42);let ee=(oe,fe,re,G,I,z)=>{let Y=Ze(Ie("headOval",()=>new Mt(1,16,12)),oe);return Y.scale.set(fe,I,z),Y.position.set(0,re,G),W.add(Y),Y};if(n.head===1)ee(l,.23,.36,0,.54,.15),ee(d,.145,.42,-.085,.37,.08);else if(n.head===2)for(let oe of[-1,0,1])ee(oe?l:d,.16,.33,oe*.18,oe?.45:.54,.15).rotation.x=oe*.45;else ee(h,.045,.34,0,.56,.045),ee(v,.13,.86,0,.15,.13);W.userData={side:H,base:W.rotation.z},P.push(W),s.add(W)}let x=[];for(let H=0;H<n.legPairs;H++)for(let W of[-1,1]){let J=new Ct,ee=n.legPairs===1?0:(H/(n.legPairs-1)-.5)*1.15*n.spine;J.position.set(W*.43*S.scale.x,1.08*f,ee),J.scale.set(W,f,1);let oe=n.legs===2,fe=n.legs===1,re=m(Ze(bd("leg"+n.legs,[[0,.31,0,0],[.025,.08,0,oe?.32:.245],[oe?.26:.13,-.32,oe?-.32:-.13,oe?.255:.18],[.19,-.56,fe?.2:oe?.24:.03,.132],[.18,-.8,fe?.16:.02,.108],[.18,-.99,-.045,.15],[.18,-1.025,-.1,0]]),l)),G=m(Ze(Pi("paw",(I,z,Y)=>{let A=Math.cos(I*8)*Math.max(0,-Y)**2;return[I*(1-.21*Y),z<0?z*.64:z+.13*A,Y-.15*A]},24,12),d));G.scale.set(n.legs===0?.32:.23,.155,oe?.47:.33),G.position.set(.18,-.98,-.14),J.add(re,G),J.userData={leg:re,foot:G},J.userData.phase=n.legs===2?H*.6:(W>0?0:Math.PI)+H*Math.PI,x.push(J),o.add(J)}let D=[];for(let H=0;H<n.arms;H++)for(let W of[-1,1]){let J=new Ct;J.scale.setScalar(n.reach||1),J.position.set(W*.78*S.scale.x,1.72+H*.26,(-.24+H*.37)*M),J.scale.x*=W,J.rotation.z=W*(.1+.62*Math.max(0,(n.reach||1)-1)+.54*Math.max(0,1-f));let ee=m(Ze(bd("forearm",[[-.16,.08,0,0],[.04,0,0,.19],[.32,-.17,.06,.154],[.45,-.35,.07,.106],[.49,-.53,-.1,.13],[.47,-.66,-.21,.09],[.47,-.73,-.24,0]]),l)),oe=m(Ze(Pi("hand",(fe,re,G)=>[fe,re+.12*Math.cos(8*fe)*Math.min(0,re),G]),d));oe.scale.set(.15,.216,.17),oe.position.set(.47,-.74,-.24),J.add(ee,oe),J.userData.phase=W>0?Math.PI:0,D.push(J),s.add(J)}let N=n.faceX/105,C=n.faceY/100,L=new Ct;L.position.set(N,1.78-C,-M*1.03);let U=st(S.scale.x,.76,1.16);L.scale.set(U,1,1),r&&L.scale.multiplyScalar(1.24),s.add(L);let X=m(Ze(Pi("brow",(H,W,J)=>[H*(1+.16*W),W,J]),l));X.scale.set(.78,.59,.43),X.position.set(0,.06,.19),L.add(X);let Z=Ze(Pi("muzzle",(H,W,J)=>[H,W-.13*H*H,J]),y);Z.position.set(0,-.27,-.08),Z.scale.set(.52,.31,.32),L.add(Z);for(let H of[-1,1]){let W=new Ct;W.position.set(H*.342,.22,-.16);let J=n.eyes===1?1.17:1;W.scale.setScalar(J*(r?1.075:1));let ee=Ze(Ie("eye",()=>new Mt(.28,20,14)),u),oe=Ze(Ie("iris",()=>new Mt(.197,16,12)),d);oe.position.set(-H*.033,0,-.191);let fe=Ze(Ie("pupil",()=>new Mt(.144,16,12)),p);fe.position.set(-H*.044,0,-.273),n.eyes===2&&fe.scale.set(.48,1.24,1);let re=Ze(Ie("glint",()=>new Mt(.04,8,6)),u,!1);re.position.set(fe.position.x+.035,.063,-.396),re.material=Ye(16777215,.1,16777215,{glow:.75});let G=new Ct;G.add(oe,fe,re),W.add(ee,G),W.userData={side:H,gaze:G,dot:fe},R.push(W),L.add(W)}let V;if(n.mouth===1){let H=Ze(Pi("bill",(W,J,ee)=>[W*(1+.6*ee),J-.72*ee*ee,ee]),Ye(16758087));H.position.set(0,-.22,-.39),H.scale.set(.28,.155,.41),V=H,L.add(H)}else{let H=Ze(Pi("smile",(W,J,ee)=>[W,J+1.12*W*W,ee+.82*W*W]),h);H.scale.set(.3,n.mouth===2?.115:.045,.067),H.position.set(0,-.345,-.39),V=H,L.add(H);for(let W of[-1,1]){let J=Ze(Ie("nostril",()=>new Mt(.033,8,6)),d,!1);if(J.position.set(W*.091,-.174,-.379),L.add(J),n.mouth===2){let ee=Ze(Ie("tooth",()=>new Pn(.057,.18,10)),u,!1);ee.rotation.x=Math.PI,ee.position.set(W*.154,-.323,-.443),L.add(ee)}}}if(L.traverse(H=>{H.isMesh&&(H.userData.editPart="face")}),n.body===2)for(let H=-2;H<=2;H++){let W=m(Ze(Ie("plate",()=>new Pn(.13,.42,5)),h));W.position.set(0,2.5-Math.abs(H)*.05,H*.32*n.spine),s.add(W)}for(let H=0;H<(t?.gut||0);H++){let W=-.58+H*.26,J=Ze(Ie("gut-band"+H,()=>{let ee=Math.sqrt(1-W*W),oe=Array.from({length:15},(fe,re)=>{let G=(re/14-.5)*2.45;return new F(ee*Math.sin(G)*(1-.26*W),W,.45*W-ee*Math.cos(G)-.045)});return new Xr(new Hr(oe),20,.082,7,!1)}),Ye(15565605,.42,8730112),!1);J.userData.trait="gut",w.add(J)}if(t){for(let H=0;H<t.thorn*3;H++){let W=(H+.5)/(t.thorn*3),J=Ze(Ie("thorn",()=>new Pn(.1,.55,5)),d),ee=Ft(-1.1,1.1,W);J.position.set(Math.sin(H*2.4)*.35*n.width,1.55+Math.cos(ee)*.98,Math.sin(ee)*M),J.rotation.x=ee,J.userData.trait="thorn",s.add(J)}if(t.kindred)for(let H=0;H<2+t.kindred;H++){let W=Ze(Ie("feather",()=>new Pn(.07,.8,4)),Ye(16747473,.5,5903424));W.position.set((H-(1+t.kindred)/2)*.18,2.62,-M*.25),W.rotation.set(-.35,0,(H-(1+t.kindred)/2)*.35),W.scale.y=.8+t.kindred*.2,W.userData.trait="kindred",s.add(W)}if(t.senses)for(let H of[-1,1]){let W=Ze(Ie("sensor",()=>new Lt(.025,.035,.7,6).translate(0,.35,0)),h,!1);W.position.set(H*.18,2.36,-M*.43),W.rotation.set(-.5,0,H*-.4);let J=Ze(Ie("bulb",()=>new Mt(.1+.02,10,8)),v,!1);J.position.set(0,.7,0),J.scale.setScalar(.8+t.senses*.25),W.add(J),T.push(W),J.userData.trait="senses",W.userData.trait="senses",s.add(W)}if(t.fang)for(let H of[-1,1]){let W=Ze(Ie("tusk",()=>new Pn(.08,.5,6)),u);W.position.set(H*.33,-.415,-.34),W.rotation.set(-.6,0,H*.3),W.scale.setScalar(.8+t.fang*.25),W.userData.trait="fang",L.add(W)}}let $=n.height||1;return s.scale.y=$,b+=.85*(1-$),s.position.y=b,a.scale.setScalar(e),a.userData={juvenile:r,feelers:T,restX:S.scale.x,pupilY:R[0].userData.dot.scale.y,bank:0,drive:0,focus:0,fear:0,interest:0,look:0,hungry:0,rig:o,height:$,jaw:V,jawY:V.scale.y,jawBase:V.position.y,bill:n.mouth===1,faceZ:L.position.z,cycle:0,torso:s,body:S,limbs:x,arms:D,lift:b,tail:O,eyes:R,ears:P,face:L,restY:S.scale.y,hop:n.legs===2},a}var Ii={eat:1.15,bite:.48,drink:1.65,jump:.94,lay:1.85,fall:1.35,call:.72,hurt:.34};function pn(n,e,t="plant"){let i=n.userData;i.prop?.removeFromParent(),i.prop=null,(e==="eat"||e==="drink")&&(i.prop=e==="eat"?Tg(t):Ze(Ie("sip",()=>new Mt(.08,10,8)),Ye(9170687,.18,2722235),!1),i.prop.visible=!1,i.face.add(i.prop)),i.clip={name:e,elapsed:0}}function gy(n,e,t,i){let{rig:r,torso:a,face:s,jaw:o,clip:c}=n;c&&(c.elapsed=c.flight==null?c.elapsed+e:Ii.jump*(.16+.65*c.flight));let l=c?st(c.elapsed/Ii[c.name],0,1):0,h=(T,O,x)=>ot(l,T,O)*(1-ot(l,O,x)),u=T=>c?.name===T,p=ot(l,0,.18)*(1-ot(l,.78,1)),d=u("eat")?p*(.5-.5*Math.cos(8*Math.PI*l)):0,v=u("drink")?p:0,f=v*(.5-.5*Math.cos(6*Math.PI*l)),b=u("bite")?h(.18,.43,1):0,m=u("bite")?h(0,.17,.39):0,g=u("call")?p:0,_=u("lay")?p:0,M=u("fall")?ot(l,.08,.65):0,S=u("hurt")?h(0,.22,1):0,y=u("jump")?st((l-.16)/.65,0,1):0,w=4*y*(1-y),P=u("jump")?h(0,.12,.24)+h(.72,.84,1):0,R=d*.75+f*.45+g+(u("bite")?h(0,.25,.48):0);if(n.prop){n.prop.visible=l<.94;let T=n.bill?-.83:-.54;if(u("eat")){let O=ot(l,0,.25);n.prop.position.set(0,-.36-.44*(1-O)-.05*d,T-.34*(1-O)),n.prop.scale.setScalar(.61*(1-ot(l,.21,.94)))}else{let O=l*5%1;n.prop.position.set(0,-.34-.48*(1-O),T),n.prop.scale.set(1,1.55,1).multiplyScalar(v*Math.sin(Math.PI*O))}(!c||l>=1)&&(n.prop.removeFromParent(),n.prop=null)}n.air=n.aloft??w,r.position.y=(c?.real?0:w*1.42)+M*.44,r.position.z=.16*m-.46*b+.15*S,r.rotation.z=M*1.39,r.rotation.x=w*(y-.5)*.72,a.position.y-=.24*P+.28*_+.24*v+.12*d+.22*M,a.rotation.x=-.14*t-.32*v-.13*d-.19*b+.14*m+.12*g+.15*_+.24*S,a.scale.y=n.height*(1-.1*P-.09*_-.13*M+.04*w),s.rotation.x+=-.27*v+.11*f-.16*d+.22*g+.12*m,s.position.z=n.faceZ-.21*b-.08*g,o.scale.y=n.jawY*(1+(n.bill?.38:1.05)*R),o.position.y=n.jawBase-.065*R;for(let T of n.eyes)T.scale.y*=1-.96*M-.63*S;n.tail&&(n.tail.rotation.x-=_*.88+w*.3);for(let T of n.arms)T.rotation.x+=.67*w+.63*b+.42*d-.48*t+.45*g;for(let T of n.limbs){let O=.48*w+.33*M;T.rotation.x=O,T.userData.leg.morphTargetInfluences[1]+=.65*O,T.userData.foot.position.y+=.156*O}l>=1&&!u("fall")&&!n.preview&&(n.clip=null)}function fg(n){let e=Ze(Pi("egg",(t,i,r)=>[t*(1-.18*i),i,r*(1-.18*i)]),pg(dg(n.color),1));return e.scale.set(.32,.46,.32),e}var rn=null,Sn=null;function mg(){let{x:n,z:e}=E.player;return!rn&&Math.hypot(n,e)<la?"lay":!St[E.planet].lava&&On(n,e,Un)<1.25?"drink":""}function vy(){let n=mg();if(!n){gt("Drink at the pond or lay an egg at an empty nest.");return}n==="drink"&&(we.rotation.y=Math.atan2(E.player.x-27,E.player.z+22)),pn(we,n)}function yy(n,e){let t=we.userData.clip;if(t&&!t.done&&t.elapsed>Ii[t.name]*.6&&(t.done=!0,t.name==="drink"&&(E.health=Math.min(Qi(),E.health+5),Yn.burst(E.player.x,we.position.y+.55,E.player.z,9367551,10,1,2),an(420,.18,"sine",.04,0,270),gt("Fresh water \xB7 +5 health")),t.name==="lay"&&!rn)){let c=fg(E.genome),l=E.player.x+Math.sin(we.rotation.y)*1.1,h=E.player.z+Math.cos(we.rotation.y)*1.1;c.position.set(l,Le(l,h)+.46,h),ht.add(c),rn={egg:c,age:0,genome:{...E.genome}},gt("Your egg will hatch in 12 seconds.")}if(!rn)return;let{egg:i}=rn;if(rn.age+=n,rn.baby){rn.baby.userData.watch=E.player,Di(rn.baby,e,0,1.6,!0);return}if(i.rotation.z=.25*Math.sin(rn.age*17)*ot(rn.age,8,12),rn.age<12)return;let{x:r,y:a,z:s}=i.position;ht.remove(i);let o=rn.baby=er({...rn.genome,stride:.78,spine:rn.genome.spine*.86},{scale:.38,juvenile:!0});o.position.set(r,a-.46,s),ht.add(o),pn(o,"jump"),Yn.burst(r,a,s,16773045,20,2,2),gt("Hatched! Your little Oddkin lives at the nest."),an(660,.22,"sine",.035,0,280)}function xy(n,e,t,i,r){let a=n.userData,s=n.rotation.y,o=1-Math.exp(-9*e),c=e?Ar(a.prevYaw??s,s)/e:0;a.prevYaw=s,a.bank=Ft(a.bank,st(c*.14,-1,1)*i,o),a.drive=Ft(a.drive,i,1-Math.exp(-4*e));let l=i-a.drive,h=a.clip?.name==="bite"&&a.clip.elapsed<Ii.bite;a.fear=Ft(a.fear,+(a.mood==="flee"),o),a.focus=Ft(a.focus,Number(a.mood==="chase"||h),o),a.interest=Ft(a.interest,Number(a.mood==="listen"||a.mood==="approach"||a.juvenile),o);let{fear:u,focus:p,interest:d,bank:v}=a,f=.22*Math.sin(1.3*t)+.11*Math.sin(3.7*t);if(a.pointer)f=-a.pointer.x;else if(a.watch){let m=a.watch.x-n.position.x,g=a.watch.z-n.position.z;if(m*m+g*g<144){let _=Ar(s,Math.atan2(-m,-g));Math.abs(_)<2.35&&(f=st(_,-1,1))}}a.look=Ft(a.look,f,1-Math.exp(-13*e)),a.face.rotation.y=.24*a.look,a.face.rotation.z+=.16*d*Math.sin(t*1.7)-.065*v,a.face.rotation.x+=.11*d-.14*a.hungry-.09*p,a.torso.rotation.z+=.125*v,a.torso.position.x=-.07*v,a.torso.position.y-=.065*p+.055*a.hungry;let b=Math.min(1,Math.abs((t+1.1)%4.37-.115)/.105);for(let m of a.eyes){let{side:g,gaze:_,dot:M}=m.userData;_.rotation.y=.36*a.look,_.rotation.x=.3*(a.pointer?.y??0)+.09*d-.11*a.hungry+.035*Math.sin(t*2),m.rotation.z=g*.27*p,m.scale.y=m.scale.x*(.07+.93*b)*(1+.13*u-.32*p-.22*a.hungry),M.scale.y=a.pupilY*(1+.12*u+.06*d-.15*p)}for(let m of a.ears){let{side:g,base:_}=m.userData,M=Math.pow(Math.max(0,Math.sin(t*1.8+g)),18)*Math.sin(t*23);m.rotation.z=_-g*(.43*u+.21*p+.14*a.hungry-.13*d)+.12*v,m.rotation.x=.08*Math.sin(t*2.6)+i*.19*Math.sin(r-.5)+.25*M+.28*l}for(let m of a.feelers)m.rotation.x=-.5+.18*Math.sin(t*3+m.position.x)+.24*i*Math.sin(r-.8)+.38*l,m.rotation.z=-Math.sign(m.position.x)*.4+.24*v;return l}function Di(n,e,t,i=0,r=!1){let a=n.userData,s=e+i,o=st(e-(a.lastTime??e),0,.08);a.lastTime=e;let c=ot(t,1,1.6);t=Math.min(t,1.22),a.cycle=(a.cycle+o*(7+t*5+3*c)*(a.hop?.55:1))%ke;let l=a.cycle+i,h=.12*c*Math.sin(l)**2+(a.hop?.28*Math.max(0,Math.sin(l)):.055*Math.sin(l)**2)*t,u=Math.sin(s*(a.juvenile?3.4:2.1));a.torso.position.y=a.lift+h+u*.022,a.torso.rotation.z=Math.sin(l)*.035*t,a.torso.rotation.y=Math.cos(l)*.058*t,a.body.scale.y=a.restY*(1+.017*u),a.face.rotation.z=.026*Math.sin(s*1.7)-a.torso.rotation.z*.6,a.face.rotation.x=.026*Math.sin(l-.4)*t;let p=xy(n,o,s,t,l);if(a.body.scale.x=a.restX*(1+.014*u+.019*t*Math.cos(2*l)+.026*Math.abs(p)),a.tail){a.tail.rotation.y=-.35*a.bank+.24*Math.sin(s*3.1)-.32*t*Math.sin(l-.8),a.tail.rotation.x=.1*Math.sin(s*2.4)+.3*a.fear-.18*a.interest+.26*p;let m=.55*Math.sin(s*3.1-1.35)-.42*t*Math.sin(l-2),{trunk:g,fan:_}=a.tail.userData;g.morphTargetInfluences[0]=m,_&&(_.position.x=.32*m,_.rotation.z=-.32*m+.12*Math.sin(s*4.1-l))}let d=n.rotation.y,v=Math.sin(d),f=Math.cos(d),b=n.scale.x;for(let m of a.limbs){let{phase:g,foot:_,leg:M}=m.userData,S=l+g,y=Math.max(0,Math.sin(S)),w=Math.cos(S)*t*(a.hop?.52:1);_.position.z=-.14+.48*w;let P=0;if(r&&a.floor===void 0){let x=m.position.x+m.scale.x*_.position.x,D=m.position.z+_.position.z,N=n.position.x+b*(f*x+v*D),C=n.position.z+b*(f*D-v*x);P=(Le(N,C)-n.position.y)/b,a.aloft&&(P=Ft(P,0,ot(a.aloft,0,.15)))}let R=P+(a.hop?h:.205*y*t)-h*.55,T=st(R/m.scale.y,-.23,.29),O=st(R-T*m.scale.y,-.12,.12);m.position.y=1.08*m.scale.y+h*.55+O,M.morphTargetInfluences[0]=w,M.morphTargetInfluences[1]=T/.24,_.position.y=-.98+T,_.rotation.x=-.24*y*t*Math.cos(S)}for(let m of a.arms)m.rotation.x=Math.cos(l+m.userData.phase)*.4*t+Math.sin(s*1.6)*.06;gy(a,o,c,l),a.torso.rotation.x-=.13*p,a.torso.scale.x=1+.075*(a.clip?.name==="jump"?Math.max(0,1-a.torso.scale.y/a.height)*10:0)}var Qm=["Moss","Nib","Brum","Zig","Tuff","Glim","Snor","Plum","Vex","Wob","Quill","Fen"],eg=["whisk","ble","snout","kin","aroo","hopper","munch","ling","beak","tail","fang","drift"];function _y(n){let e=St[n],t=Bn(1300+n*977),i=[];for(let r=0;r<6;r++){let a=r===0?"curious":r===1?"timid":r===5||t()<e.predators?"predator":wn(t,["curious","timid","territorial"]),s=a==="predator"?2:a==="timid"?0:Math.floor(t()*2),o={diet:s,body:a==="territorial"?2:Math.floor(t()*3),mouth:s===2?2:s===0?0:1,legs:a==="timid"?1+Math.floor(t()*2):Math.floor(t()*3),arms:t()<.3?1:0,tail:r%4,head:(r+n)%4,coat:[6,8,1,7,3,2][r],eyes:a==="predator"?2:a==="timid"?1:0,legPairs:t()<.25?2:1,spine:.8+t()*.7,width:.8+t()*.45,color:wn(t,ty),faceX:(t()-.5)*20,faceY:(t()-.5)*16},c=Qm[(r*7+n*3+Math.floor(t()*3))%Qm.length]+eg[(r*5+n)%eg.length];i.push({id:r,name:c,genome:o,temper:a,size:a==="predator"?.95+t()*.3:a==="territorial"?.85+t()*.2:.55+t()*.3,hp:{curious:7,timid:6,territorial:13,predator:16}[a],attack:{curious:3,timid:0,territorial:7,predator:10}[a],speed:{curious:3,timid:5.2,territorial:3.6,predator:4.6}[a],herds:a==="predator"?2:3,herdSize:a==="predator"?[1,2]:[2,4]})}return i}function My(n){let e=n.genome;return`A ${jn.diet[e.diet][0].toLowerCase()} with ${jn.body[e.body][0].toLowerCase()} build and ${jn.legs[e.legs][0].toLowerCase()} legs. ${Er.legs[e.legs]}`}function by(){py(),K("#planet-list").innerHTML=St.map((n,e)=>`
    <button class="planet-option" role="radio" aria-checked="${e===0}" data-i="${e}">
      <i class="planet-orb" aria-hidden="true" style="--land:${n.color};--sea:#${n.ground.toString(16).padStart(6,"0")}"></i>
      <span><strong>${n.name.toUpperCase()}</strong><small>${n.biome} \xB7 <span class="danger-pips" aria-label="Danger ${n.danger} of 3">${"\u25B2".repeat(n.danger)}</span></small><span class="blurb">${n.blurb}</span></span>
      <b>0${e+1}</b>
    </button>`).join(""),mt(".planet-option").forEach(n=>n.addEventListener("click",()=>gg(+n.dataset.i)));for(let n of["diet","body","mouth","legs"])K(`#${n}-options`).innerHTML=jn[n].map((e,t)=>`<button class="trait-btn" data-type="${n}" data-i="${t}"><span aria-hidden="true">${e[1]}</span>${e[0]}<small>${e[2]?`${e[2]} genes`:"FREE"}</small></button>`).join("");K("#color-options").innerHTML=ho.map((n,e)=>`<button class="swatch" data-i="${e}" style="background:${n}" aria-label="Color ${e+1}"></button>`).join(""),mt(".trait-btn").forEach(n=>n.addEventListener("click",()=>Sy(n.dataset.type,+n.dataset.i))),mt(".swatch").forEach(n=>n.addEventListener("click",()=>{E.genome.color=ho[+n.dataset.i],di()})),mt("[data-head]").forEach(n=>n.onclick=()=>{E.genome.head=+n.dataset.head,di()}),K("#jump-btn").onclick=()=>Ki("jump"),K("#context-btn").onclick=()=>Ki("context"),K("#motion-preview").onchange=n=>wc(n.target.value),K("#walk-test").onclick=()=>wc(ie.action?"":"walk"),K("#reset-view").onclick=Bd,K("#undo-build").onclick=()=>{let n=ls.pop();n&&(Object.assign(E.genome,n.genome),K("#creature-name").value=n.name,di())},K(".creator-panel").addEventListener("click",n=>{n.target.closest(".trait-btn,.swatch,[data-counter],[data-head],[data-feature],#randomize-btn")&&Sc()},!0),mt(".sculpt-row input").forEach(n=>n.addEventListener("change",()=>{aa&&Sc(aa),aa=null})),K("#spine-slider").addEventListener("input",n=>{aa||(aa=bc()),E.genome.spine=+n.target.value/100,di()}),K("#width-slider").addEventListener("input",n=>{aa||(aa=bc()),E.genome.width=+n.target.value/100,di()}),mt("[data-counter]").forEach(n=>n.addEventListener("click",()=>wy(n.dataset.counter,+n.dataset.delta))),K("#randomize-btn").addEventListener("click",Ey),K("#choose-planet").addEventListener("click",()=>yg("new")),K("#continue-btn").addEventListener("click",Vy),K("#back-planets").addEventListener("click",()=>Uc("planet")),K("#begin-game").addEventListener("click",()=>E.creatorMode==="evolve"?Hy():Gy()),K("#pause-btn").addEventListener("click",()=>Tc(!0)),K("#resume-btn").addEventListener("click",()=>Tc(!1)),K("#restart-btn").addEventListener("click",rg),K("#evolve-btn").addEventListener("click",Hd),K("#keep-exploring").addEventListener("click",()=>{cs(),K("#victory-growth").replaceChildren(),E.keepExploring=!0,K("#victory-modal").classList.add("hidden"),E.paused=!1,ha()}),K("#victory-new").addEventListener("click",rg),K("#mute-btn").addEventListener("click",Gg),Hg(),Wg(),Mo()}function gg(n){E.planet=n,K("#planet-screen").style.setProperty("--world",St[n].color),K("#planet-climate").textContent=["Rainforest \xB7 Abundant fruit","Calderas \xB7 Lava hazards","Twilight \xB7 Glowing streams","Dunes \xB7 Scarce water"][n],mt(".planet-option").forEach(e=>e.setAttribute("aria-checked",String(+e.dataset.i===n))),K("#selected-name").textContent=St[n].name.toUpperCase(),bo(!1)}function Sy(n,e){let t=E.genome[n];if(E.genome[n]=e,mo()>us()){E.genome[n]=t,gt("That adaptation exceeds your gene budget","bad");return}di()}function wy(n,e){let[t,i]=n==="arms"?[0,2]:[1,3],r=E.genome[n];if(E.genome[n]=st(r+e,t,i),mo()>us()){E.genome[n]=r,gt("Not enough genes left for another limb set","bad");return}di()}function Ey(){let n=Math.random,e=E.genome;for(let i=0;i<40&&(Object.assign(e,{diet:Math.floor(n()*3),body:Math.floor(n()*3),mouth:Math.floor(n()*3),legs:Math.floor(n()*3),arms:Math.floor(n()*3),legPairs:1+Math.floor(n()*3),spine:.7+n(),width:.7+n()*.75,tail:Math.floor(n()*4),eyes:Math.floor(n()*3),coat:Math.floor(n()*9),height:.85+n()*.4,head:Math.floor(n()*4),color:wn(n,ho),faceX:(n()-.5)*30,faceY:(n()-.5)*24}),!(mo()<=us()));i++);for(;mo()>us();)e.arms?e.arms--:e.legPairs>1?e.legPairs--:e.body=0;let t=["Pip","Ziggle","Mox","Tuft","Bramble","Quibble","Nox","Jinx","Puddle","Snorkel","Wisp","Gumbo"];E.creatorMode==="new"&&(K("#creature-name").value=wn(n,t)),di()}var ls=[],aa=null,bc=()=>({genome:{...E.genome},name:K("#creature-name").value});function Sc(n=bc()){ls.push(n),ls.length>40&&ls.shift(),K("#undo-build").disabled=!1}function vg(){ie.fixed=!1,K("#view-angle").value="free"}function Bd(){vg(),Object.assign(ie,as,{zoomTarget:as.zoom})}function di(){Mo(),go(),Oc()}function Mo(){let n=E.genome,e=us(),t=mo();K("#undo-build").disabled=!ls.length,mt("[data-head]").forEach(a=>a.setAttribute("aria-pressed",String(+a.dataset.head===n.head)));for(let a of["height","reach","stride"])K("#"+a+"-slider").value=Math.round(n[a]*100);K("#reach-slider").disabled=!n.arms,mt("[data-feature]").forEach(a=>a.setAttribute("aria-pressed",String(n[a.dataset.feature]===+a.dataset.i))),K("#budget-value").textContent=e-t,K("#gene-meter").max=e,K("#gene-meter").value=e-t;for(let a of mt(".shelf-scroll input[type=range]")){let s=a.parentElement.querySelector("output");s||(s=document.createElement("output"),s.setAttribute("for",a.id),a.after(s)),s.textContent=a.value+"%"}K(".budget").classList.toggle("low",e-t<15),mt(".trait-btn").forEach(a=>{let s=a.dataset.type,o=+a.dataset.i,c=t-jn[s][n[s]][2]+jn[s][o][2]<=e;a.classList.toggle("selected",o===n[s]),a.setAttribute("aria-pressed",String(o===n[s])),a.disabled=!c,a.title=Er[s][o]}),mt(".swatch").forEach(a=>a.classList.toggle("selected",ho[+a.dataset.i]===n.color)),mt("[data-counter]").forEach(a=>{let s=a.dataset.counter,o=+a.dataset.delta,[c,l]=s==="arms"?[0,2]:[1,3],h=st(n[s]+o,c,l);a.disabled=h===n[s]||t+(s==="arms"?10:12)*(h-n[s])>e}),K("#arms-count").textContent=n.arms,K("#leg-pairs-count").textContent=n.legPairs,K("#spine-slider").value=Math.round(n.spine*100),K("#width-slider").value=Math.round(n.width*100);let i=_o();K("#stats").innerHTML=Object.entries(i).map(([a,s])=>`<div class="stat"><span>${a.toUpperCase()}</span><div><i style="width:${Math.min(s,12)/12*100}%"></i></div><b>${s}</b></div>`).join("");let r=K('[data-page][aria-pressed="true"]').dataset.page;K("#anatomy-note").textContent={shape:Er.body[n.body]+" Tap a part or drag it onto the stage.",face:Er.mouth[n.mouth]+" "+Er.diet[n.diet],move:Er.legs[n.legs]+" Try Walk to see the gait.",paint:"Choose a color and a coat. Both travel with you into the wild."}[r]}function yg(n){ls.length=0,aa=null,Bd(),wc(""),E.creatorMode=n;let e=n==="evolve";K("#creator-heading").textContent=e?"Reshape":"Birth Pool",K('[data-page="shape"]').click(),ie.iconsReady||(dy(),ie.iconsReady=!0),K("#back-planets").classList.toggle("hidden",e),K("#creature-name").disabled=e,K("#begin-game").innerHTML=e?"RETURN <b>\u2192</b>":"HATCH <b>\u2192</b>",e||(E.tier=0,E.adapt=Ic()),Mo(),go(),Uc("creator")}function Uc(n){E.screen=n,mt(".screen").forEach(e=>e.classList.remove("active")),K(`#${n}-screen`).classList.add("active"),we&&(we.visible=n!=="creator"),n==="planet"&&Wg()}var _t=K("#preview"),as={yaw:Math.PI+.35,pitch:.08,zoom:7},ie={renderer:null,scene:null,camera:null,creature:null,yaw:as.yaw,pitch:as.pitch,zoom:as.zoom,zoomTarget:as.zoom,drag:!1,mode:"rotate",last:{x:0,y:0}},tg=new Ga,Pd=new de;function Ty(){ie.renderer=new io({antialias:!0,alpha:!0}),ie.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)),ie.renderer.shadowMap.enabled=!0,ie.renderer.outputColorSpace=ln,ie.renderer.toneMapping=Xa,ie.renderer.toneMappingExposure=1.15,_t.appendChild(ie.renderer.domElement),ie.scene=new pr,ie.camera=new Qt(34,1,.1,30),ie.scene.add(new xr(16775135,2376764,3));let n=new ai(16773065,4);n.position.set(-4,7,-4),n.castShadow=!0,n.shadow.radius=2.4,n.shadow.normalBias=.018,ie.scene.add(n);let e=new ai(8650711,2);e.position.set(5,3,4),ie.scene.add(e);let t=Ze(new Lt(2.25,2.5,.28,48),Ye(2444612,.72));t.position.y=-.15,ie.scene.add(t);let i=Ze(new Lt(2.21,2.24,.06,64),Ye(9746586));i.position.y=-.015,ie.scene.add(i);let r=new Uint8Array(4096*4);for(let l=0;l<4096;l++){let h=Math.hypot(l%64-31.5,Math.floor(l/64)-31.5)/32;r.set([10,30,26,Math.round(208*Math.max(0,1-h*h)**3)],4*l)}let a=new ii(r,64,64);a.magFilter=It,a.needsUpdate=!0,ie.contact=new Rt(new ri(1,1),new tn({map:a,transparent:!0,depthWrite:!1})),ie.contact.rotation.x=-Math.PI/2,ie.contact.position.y=.022,ie.scene.add(ie.contact);for(let l of[1.91,2.13]){let h=Ze(new ji(l,.022,6,72),Ye(16310169));h.rotation.x=Math.PI/2,h.position.y=.02,ie.scene.add(h)}go();let s=()=>tg.intersectObject(ie.creature,!0).some(l=>l.object.userData.editPart==="face"),o=l=>{let h=_t.getBoundingClientRect();Pd.set((l.clientX-h.left)/h.width*2-1,-((l.clientY-h.top)/h.height*2-1)),tg.setFromCamera(Pd,ie.camera)},c=()=>{ie.faceEdited=!1,ie.drag=!1,ie.mode="rotate",delete _t.dataset.mode,_t.classList.remove("dragging")};_t.addEventListener("pointerdown",l=>{o(l),ie.mode=ie.sculpt?"sculpt":s()?"face":"rotate",ie.drag=!0,ie.last={x:l.clientX,y:l.clientY},_t.dataset.mode=ie.mode,_t.classList.add("dragging"),_t.setPointerCapture(l.pointerId)}),_t.addEventListener("pointerleave",()=>{ie.tracking=!1}),_t.addEventListener("pointermove",l=>{if(ie.tracking=l.pointerType==="mouse",!ie.drag){o(l),_t.dataset.hover=s()?"face":"body";return}let h=l.clientX-ie.last.x,u=l.clientY-ie.last.y;if(ie.mode==="sculpt"){ie.faceEdited||(Sc(),ie.faceEdited=!0);let p=E.genome;p.width=st(p.width+h*.005,.7,1.45),p.height=st(p.height-u*.005,.8,1.35),di()}else if(ie.mode==="face"){ie.faceEdited||(Sc(),ie.faceEdited=!0);let p=Math.cos(ie.yaw)<0?1:-1;E.genome.faceX=st(E.genome.faceX-h*.55*p,-30,30),E.genome.faceY=st(E.genome.faceY+u*.45,-24,24),go(),Oc()}else vg(),ie.yaw+=h*.009,ie.pitch=st(ie.pitch+u*.006,-.35,.45);ie.last={x:l.clientX,y:l.clientY}}),_t.addEventListener("pointerleave",()=>delete _t.dataset.hover),_t.addEventListener("pointerup",l=>{c(),_t.hasPointerCapture(l.pointerId)&&_t.releasePointerCapture(l.pointerId)}),_t.addEventListener("pointercancel",c),_t.addEventListener("wheel",l=>{let h=l.deltaMode===1?16:l.deltaMode===2?_t.clientHeight:1;ie.zoomTarget=st(ie.zoomTarget+st(l.deltaY*h,-100,100)*.0035,5.6,9),l.preventDefault()},{passive:!1}),_t.addEventListener("dblclick",Bd)}function wc(n){ie.action=n,K("#motion-preview").value=n,K("#walk-test").setAttribute("aria-pressed",String(!!n)),K("#walk-test").textContent=n?"Stop":"Walk",ie.creature&&(ie.creature.userData.clip=null,Ii[n]&&pn(ie.creature,n),ie.egg&&ie.scene.remove(ie.egg),ie.egg=null,n==="lay"&&(ie.egg=fg(E.genome),ie.egg.visible=!1,ie.scene.add(ie.egg)))}function go(){if(!ie.scene)return;ie.creature&&ie.scene.remove(ie.creature);let n=1.15*(E.creatorMode==="evolve"?1+E.tier*.03:1);ie.creature=er(E.genome,{scale:n,mut:Nc(E.adapt)}),ie.creature.position.y=.05,ie.creature.userData.preview=!0,ie.scene.add(ie.creature),wc(ie.action||"")}function Ay(n){if(!ie.renderer||E.screen!=="creator")return;let e=_t.getBoundingClientRect(),t=Math.max(1,e.width),i=Math.max(1,e.height),r=ie.renderer.getPixelRatio();if((ie.renderer.domElement.width!==Math.floor(t*r)||ie.renderer.domElement.height!==Math.floor(i*r))&&(ie.renderer.setSize(t,i,!1),ie.camera.aspect=t/i,ie.camera.updateProjectionMatrix()),ie.zoom=Ft(ie.zoom,ie.zoomTarget,.16),ie.creature){ie.creature.rotation.y=ie.yaw+(ie.drag||ie.fixed?0:Math.sin(n*.35)*.08);let c=ie.creature.userData.torso.position.y-ie.creature.userData.lift;ie.contact.rotation.z=ie.creature.rotation.y,ie.contact.scale.set(Math.min(4.3,2.2+E.genome.width),Math.min(4.3,2+E.genome.spine),1),ie.contact.material.opacity=st(.86-c-(ie.creature.userData.air||0)*.45,.23,.92);let l=ie.creature.userData;l.pointer=ie.tracking&&!ie.drag&&Math.cos(ie.yaw)<-.25?Pd:null,Ii[ie.action]&&(!l.clip||l.clip.elapsed>Ii[ie.action]+.55)&&pn(ie.creature,ie.action),Di(ie.creature,n,ie.action==="run"?1.7:ie.action==="walk"?1:0),ie.egg&&(ie.egg.visible=(l.clip?.elapsed||0)>Ii.lay*.6,ie.egg.position.set(1.28,.49,.5))}let a=(ie.action==="jump"?2.32:1.6)+(E.genome.height-1)*1.15+(E.genome.head?.28:0)+E.tier*.08+(E.genome.stride-1)*.55+E.adapt.fleet*.07,s=ie.zoom*Math.max(a*.65,1.12*i/t)*(ie.action==="jump"?1.12:1),o=st(.1+ie.pitch,.05,1.1);ie.camera.position.set(0,a+s*Math.sin(o),s*Math.cos(o)),ie.camera.lookAt(0,a,0),ie.renderer.render(ie.scene,ie.camera)}function xg(){if(!ie.renderer)return;let n={yaw:ie.yaw,pitch:ie.pitch};go(),ie.renderer.setSize(160,160,!1),ie.camera.aspect=1,ie.camera.updateProjectionMatrix(),ie.creature.rotation.set(0,Math.PI+.45,0),ie.camera.position.set(0,2.2,5.6),ie.camera.lookAt(0,1.5,0),ie.renderer.render(ie.scene,ie.camera);try{K("#portrait").src=ie.renderer.domElement.toDataURL("image/png")}catch{}ie.renderer.domElement.width=0,Object.assign(ie,n)}var vn=K("#game"),Fn;try{Fn=new io({canvas:vn,antialias:!0,powerPreference:"high-performance"})}catch{throw K("#webgl-error").classList.remove("hidden"),new Error("WebGL unavailable")}Fn.setPixelRatio(Math.min(devicePixelRatio,1.75));Fn.shadowMap.enabled=!0;Fn.shadowMap.type=qr;Fn.outputColorSpace=ln;Fn.toneMapping=Xa;Fn.toneMappingExposure=1.05;var En=new pr,Nt=new Qt(58,innerWidth/innerHeight,.1,500),ht=new Ct;En.add(ht);var We={hemi:null,sun:null,day:1,lastDay:1},je=null,Id=!1,we=null,tr=[],fs=[],wr=null,bn={},Me={velocity:new F,yaw:Math.PI,pitch:.38,distance:10.5,dragging:!1,lastX:0,lastY:0,lunge:0,attackCd:0},ng=(()=>{let n=Bn(42),e=[];for(let a=0;a<700;a++){let s=n()*ke,o=n()*.9+.08,c=260;e.push(Math.cos(s)*Math.cos(o*Math.PI/2)*c,Math.sin(o*Math.PI/2)*c,Math.sin(s)*Math.cos(o*Math.PI/2)*c)}let t=new ct;t.setAttribute("position",new Re(e,3));let i=new Oa({color:16777215,size:1.6,sizeAttenuation:!1,transparent:!0,opacity:0,fog:!1,depthWrite:!1}),r=new Us(t,i);return En.add(r),r})(),Yn=(()=>{let e=new Mi(new Ln(.09,0),new tn({color:16777215}),220);e.frustumCulled=!1,e.instanceMatrix.setUsage(Za);let t=Array.from({length:220},()=>({life:0,max:1,pos:new F,vel:new F,size:1}));for(let r=0;r<220;r++)e.setMatrixAt(r,et(0,-999,0,0,0,0,0)),e.setColorAt(r,Cd.set(16777215));En.add(e);let i=0;return{burst(r,a,s,o,c=14,l=3,h=3){for(let u=0;u<c;u++){let p=t[i];p.life=p.max=.6+Math.random()*.5,p.pos.set(r,a,s),p.vel.set((Math.random()-.5)*l,Math.random()*h+1,(Math.random()-.5)*l),p.size=.7+Math.random()*1.1,e.setColorAt(i,Cd.set(o)),i=(i+1)%220}e.instanceColor.needsUpdate=!0},update(r){for(let a=0;a<220;a++){let s=t[a];if(s.life<=0)continue;s.life-=r,s.vel.y-=7*r,s.pos.addScaledVector(s.vel,r);let o=Math.max(0,s.life/s.max)*s.size;e.setMatrixAt(a,s.life>0?et(s.pos.x,s.pos.y,s.pos.z,0,0,0,o):et(0,-999,0,0,0,0,0))}e.instanceMatrix.needsUpdate=!0}}})();function Cy(){for(We.sun?.shadow.dispose(),We.drawLighting=null,zd=null,rn=null,Sn=null,Me.lunge=Me.attackCd=0,ht.traverse(n=>{n.userData.dispose&&(n.dispose?.(),n.userData.ownGeometry&&n.geometry.dispose(),n.userData.ownMaterial&&n.material.dispose())});ht.children.length;)ht.remove(ht.children[0]);tr=[],je=null,fs=[],E.entities=[],we=null}function ig(n,e,t,i,r){let a=.7+t()*1.2,s=t()*ke,o=Le(i,r),c=et(i,o,r,0,s,0,a),l=(u,p,d,v,f,b=!0)=>n.add(u,p,d,c.clone().multiply(v),f,b),h=()=>new be(wn(t,e.leaf)).offsetHSL((t()-.5)*.03,0,(t()-.5)*.08).getHex();if(e.tree==="round"){for(let p=0;p<5;p++){let d=s+p*ke/5,v=Math.cos(d)*a*.65,f=Math.sin(d)*a*.65,b=Le(i+2*v,r+2*f)-o;n.add("roots",Ie("root",()=>new Dn(1)),Ye(16777215),et(i+v,o+.09+b*.5,r+f,0,-d,Math.atan2(b-.24,1.3*a),.91*a,.18*a,.16*a),e.trunk,!1)}l("trunk",Ie("trunk",()=>new Lt(.2,.42,2.8,7)),Ye(16777215,.9,0,{flat:!0}),et(0,1.4,0,0,0,(t()-.5)*.12),e.trunk);let u=3+Math.floor(t()*3);for(let p=0;p<u;p++){let d=p/u*ke+t(),v=.9+t()*.5;l("crown",Ie("crown",()=>new Ln(1,0)),Ye(16777215,.88,0,{flat:!0}),et(Math.cos(d)*.65,3+t()*.7,Math.sin(d)*.55,t(),t(),0,v*1.1,v*.9,v),h())}}else if(e.tree==="spire"){l("trunk",Ie("trunk",()=>new Lt(.2,.42,2.8,7)),Ye(16777215,.9,0,{flat:!0}),et(0,1.4,0,0,0,(t()-.5)*.2),e.trunk);for(let u=0;u<2;u++)l("spire",Ie("spire",()=>new Pn(1,2.2,6)),Ye(16777215,.7,5904384,{flat:!0,glow:.5}),et((t()-.5)*.3,2.9+u*1.1,0,0,t(),0,1-u*.3),h())}else if(e.tree==="mushroom")l("stalk",Ie("stalk-m",()=>new Lt(.22,.34,2.4,8)),Ye(16777215,.6,2241365,{glow:.4}),et(0,1.2,0,0,0,(t()-.5)*.2),e.trunk),l("cap",Ie("cap",()=>new Mt(1.4,14,8,0,ke,0,Math.PI/2)),Ye(16777215,.45,1735270,{flat:!0,glow:.9}),et(0,2.3,0,0,0,0,1,.6+t()*.3,1),h());else{let u=h();l("cactus",Ie("cactus",()=>new qi(.34,2.1,6,10)),Ye(16777215,.8,0,{flat:!0}),et(0,1.4,0),u);for(let p of[-1,1]){if(t()<.3)continue;let d=1.1+t()*.8;l("cactus-arm",Ie("cactus-arm",()=>new qi(.2,.7,6,8)),Ye(16777215,.8,0,{flat:!0}),et(p*.6,d+.35,0),u),l("cactus-arm",Ie("cactus-arm",()=>new qi(.2,.7,6,8)),Ye(16777215,.8,0,{flat:!0}),et(p*.35,d,0,0,0,Math.PI/2,.8),u)}}a>.9&&tr.push({x:i,z:r,top:o+4.4*a,r:(e.tree==="cactus"?.6:1.1)*a})}function _g(){if(!bt.muted)try{let n=bt.ctx||(bt.ctx=new(window.AudioContext||window.webkitAudioContext));if(n.resume().catch(()=>{}),bt.wind)return;let e=n.createBuffer(1,n.sampleRate*4,n.sampleRate),t=e.getChannelData(0);for(let s=0;s<t.length;s++)t[s]=Math.random()*2-1;let i=n.createBufferSource(),r=n.createBiquadFilter(),a=n.createGain();i.buffer=e,i.loop=!0,r.type="bandpass",r.Q.value=.65,a.gain.value=0,i.connect(r).connect(a).connect(n.destination),i.start(),bt.wind={filter:r,gain:a}}catch{}}function kd(){bt.wind&&bt.wind.gain.gain.setTargetAtTime(0,bt.ctx.currentTime,.04)}document.addEventListener("visibilitychange",kd);var Mg,zd,ra;function bg(){if(ra)return ra;let n=64,e=new Uint8Array(n*n*4);for(let t=0;t<n*n;t++){let i=(t%n+.5)/32-1,r=(Math.floor(t/n)+.5)/32-1;e.set([255,255,255,255*Math.max(0,1-i*i-r*r)**3],4*t)}return ra=new ii(e,n,n),ra.minFilter=ra.magFilter=It,ra.needsUpdate=!0,ra}function Ry(n){let e=n.attributes.color,t=n.attributes.position,{width:i,widthSegments:r}=n.parameters,a=i/r;for(let{x:s,z:o,r:c}of tr){let l=c+1.65,h=Math.round(s/a+r/2),u=Math.round(o/a+r/2),p=Math.ceil(l/a);for(let d=Math.max(0,u-p);d<=Math.min(r,u+p);d++)for(let v=Math.max(0,h-p);v<=Math.min(r,h+p);v++){let f=d*(r+1)+v,b=1-.38*(1-ot(rt(t.getX(f),t.getZ(f),s,o),0,l));e.setXYZ(f,e.getX(f)*b,e.getY(f)*b,e.getZ(f)*b)}}e.needsUpdate=!0}function Py(n,e){let t=[];if(e.glow){for(let m of n.children)if(!(!m.isInstancedMesh||m.name!=="lamp"))for(let g=0;g<m.count;g++){let _=m.instanceMatrix.array,M=g*16;t.push(new F(_[M+12],_[M+13],_[M+14]))}}function i(m,g){let _=new tn({map:bg(),transparent:!0,depthWrite:!1,fog:!1,blending:g?Zs:jr,color:g?16777215:1053474,toneMapped:!1,polygonOffset:!g,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),M=new Mi(Ie("lightQuad",()=>new ri(1,1)),_,m);return M.frustumCulled=!1,M.userData.dispose=M.userData.ownMaterial=!0,M.instanceMatrix.setUsage(Za),M.renderOrder=g?3:1,M.count=0,n.add(M),M}let r=i(128,!1),a=i(t.length+256,!0),s=new Be,o=new F,c=new F,l=new F(0,0,1),h=new F,u=new Yt,p=new be,d=new F;function v(m,g,_){if(a.count>=a.instanceMatrix.count)return;let M=m.distanceTo(Nt.position);if(M>46||M<.6)return;let S=g*(1-ot(M,26,46));s.compose(m,Nt.quaternion,c.set(S,S,1)),a.setMatrixAt(a.count,s),a.setColorAt(a.count++,p.setHex(_))}function f(m){if(!m?.visible||m.position.distanceToSquared(Nt.position)>2116)return;let{x:g,z:_}=m.position,M=m.userData.air||0,S=m.scale.x*(1-.43*M);if(r.count<r.instanceMatrix.count){let y=m.userData.floor;y===void 0?h.set(Le(g-.35,_)-Le(g+.35,_),.7,Le(g,_-.35)-Le(g,_+.35)).normalize():h.copy(l),u.setFromUnitVectors(l,h),o.set(g,(y??Le(g,_))+.046,_),s.compose(o,u,c.set(3.35*S,3.35*S,1)),r.setMatrixAt(r.count++,s)}for(let y of m.userData.feelers)v(y.children[0].getWorldPosition(d),1.1*S,15204208);for(let y of m.userData.ears){let w=y.children[1];w?.material.emissiveIntensity>1&&v(w.getWorldPosition(d),1.18*S,15204208)}}function b(m){if(!m.away)for(let g of m.balls){let[_,M,S]=g.p,y=Le(_,S),w=2.7*g.r*(1-ot(M-g.r-y,0,2.4));w<.05||r.count>=r.instanceMatrix.count||o.set(_,y+.046,S).distanceToSquared(Nt.position)>2116||(h.set(Le(_-.35,S)-Le(_+.35,S),.7,Le(_,S-.35)-Le(_,S+.35)).normalize(),s.compose(o,u.setFromUnitVectors(l,h),c.set(w,w,1)),r.setMatrixAt(r.count++,s))}}return()=>{r.count=a.count=0,f(we);for(let m of je?.items||[])b(m);f(rn?.baby);for(let m of E.entities)m.type==="creature"&&(f(m.mesh),f(m.calf)),m.type==="bone"&&!m.taken&&m.mesh.visible&&v(m.mesh.position,3.1,16767600);for(let m of t)v(m,2.6,5897447);r.material.opacity=.39+.13*We.day,a.material.opacity=.32-.18*We.day,r.instanceMatrix.needsUpdate=a.instanceMatrix.needsUpdate=!0,a.instanceColor&&(a.instanceColor.needsUpdate=!0)}}var _c=new F,yc=new be(16749914),Iy=new be(9681663),Ly=new be(10668031),Sg=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");function Dy(n,e,t,i){let r=We.sun,a=We.hemi,s=(1-ot(Math.abs(t),.02,.38))*i,o=s*(1-Math.cos(e*ke))*.5,c=1-st(i,0,1),l=(E.clock+11)%43;We.flash=!Sg?.matches&&(n.lava||n.tree==="round")?ot(l,0,.16)*(1-ot(l,.16,.95)):0,We.golden=s,En.fog.color.lerp(yc,s*(n.glow?.15:.48)),En.background.lerp(yc,s*.16),a.color.set(n.glow?10399743:16774623).lerp(Iy,c),a.intensity=.97+1.11*i+.48*We.flash,r.color.set(16774364).lerp(yc,s).lerp(Ly,c),r.intensity=.83+2.45*i+.85*We.flash;let h=E.screen==="play"?E.player.x:0,u=E.screen==="play"?E.player.z:0;_c.set(Math.cos(e*ke),.23+Math.abs(t)*1.27,.58).normalize(),r.target.position.set(h,0,u),r.position.copy(r.target.position).addScaledVector(_c,72),We.fill.position.set(h-_c.x*32,14,u-32),We.fill.intensity=(n.glow?.65:.28)+.28*c,We.fill.color.set(n.glow?6553585:n.lava?16740417:9554943).lerp(yc,o)}function Ny(n,e){let t={lightAxis:{value:_c},golden:{value:0},stormFlash:{value:0},elapsed:{value:0},daylight:{value:1},horizon:{value:En.fog.color},zenith:{value:En.background},satellite:{value:new be(e.glow?11705343:e.lava?16741688:e.tree==="cactus"?16770460:14613247)}},i=new gn({side:cn,depthWrite:!1,uniforms:t,defines:{BIOME:St.indexOf(e)},vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,fragmentShader:`
      varying vec3 direction;
      uniform vec3 lightAxis;
      uniform float elapsed,daylight,golden,stormFlash;
      uniform vec3 horizon,zenith,satellite;
      float hash21(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float cloudNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
                   mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(direction);
        float h=max(0.,d.y),t=elapsed*.018;
        vec3 col=mix(horizon,zenith*vec3(.54,.71,1.),smoothstep(.01,.58,h));
        float lightDist=length(d-lightAxis);
        vec3 keyTint=mix(vec3(.44,.67,1.),vec3(1.,.91,.64),daylight);
        keyTint=mix(keyTint,vec3(1.,.42,.13),golden);
        col+=keyTint*(exp(-lightDist*7.)*(.2+daylight)+2.1*(1.-smoothstep(.032,.036,lightDist)));
        col+=vec3(.98,.27,.08)*golden*exp(-h*5.)*(.21+.49*max(0.,dot(d,lightAxis)));
        vec3 axis=normalize(vec3(.39,.215,1.));
        vec3 east=normalize(cross(axis,vec3(0,1,0)));
        vec2 q=vec2(dot(d,east),dot(d,cross(east,axis)));
        #if BIOME == 2
          q*=7.;
          float curtain=sin(d.x*12.+d.z*6.+t*2.)*.055+sin(d.z*17.-t)*.04;
          col+=vec3(.03,.52,.33)*exp(-14.*abs(h-.32-curtain))*(.35+.28*sin(d.x*95.+t));
        #elif BIOME == 1
          q*=11.;
          col+=satellite*.32*exp(-h*6.)*daylight;
        #elif BIOME == 3
          q*=13.;
          col+=satellite*.24*exp(-h*7.)*daylight;
        #else
          q*=16.;
        #endif
        if(dot(d,axis)>0.){
          float r=length(q);
          col+=satellite*.24*exp(-max(0.,r-1.)*2.6);
          if(r<1.){
            vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
            float light=max(0.,dot(n,normalize(vec3(.7,.38,.46))));
            float band=.88+.12*sin(q.y*29.+2.*sin(q.x*3.));
            col=satellite*band*(.22+light);
            #if BIOME == 1 || BIOME == 3
              col+=satellite*daylight*1.6;
            #endif
          }
          #if BIOME == 2
            float ring=length(vec2(q.x,(q.y-.29*q.x)*4.8));
            if(ring>1.25 && ring<2.24 && (r>1. || q.y<.29*q.x))
              col=mix(col,satellite,.45+.25*cos(ring*36.));
          #endif
        }
        #if BIOME == 0
          float shafts=pow(max(0.,sin(37.*d.x+11.*h+t*2.)*.5+.5),6.);
          col+=vec3(.22,.21,.12)*shafts*daylight*max(0.,d.z)*exp(-3.*h);
        #elif BIOME == 3
          float twin=length(d-normalize(vec3(-.56,.2,1.)));
          col+=vec3(.94,.41,.12)*(1.-smoothstep(.034,.036,twin));
        #endif
        vec2 uv=d.xz/(h+.09)+vec2(t,0.);
        float clouds=cloudNoise(uv*1.7)*.65+cloudNoise(uv*4.2-t)*.35;
        #if BIOME == 1
          col=mix(col,horizon*.26,smoothstep(.32,.8,clouds)*smoothstep(.02,.21,h));
        #else
          col=mix(col,zenith+vec3(.44)*daylight,smoothstep(.53,.84,clouds)*smoothstep(.02,.3,h)*.57);
        #endif
        col+=vec3(.47,.56,.72)*stormFlash*clouds*smoothstep(.025,.35,h);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}),r=new Rt(Ie("skyDome",()=>new Mt(1,32,20)),i);return r.frustumCulled=!1,r.renderOrder=100,r.userData.dispose=r.userData.ownMaterial=!0,n.add(r),a=>{t.elapsed.value=a,t.daylight.value=We.day,t.golden.value=We.golden||0,t.stormFlash.value=We.flash||0}}function Uy(n,e){let t=new fo,i=Bn(546+E.planet),r=e.tree==="cactus",a=Ie("column",()=>new Lt(.86,1,1,7)),s=Ie("slab",()=>new gr(1)),o=Ye(16777215,.93,0,{flat:!0}),c=[];for(let p=0;p<7;p++){let d=p*ke/7-.3,v=99*Math.sin(d),f=99*Math.cos(d),b=et(v,0,f,0,d,0),m=(g,_,M,S,y)=>t.add(g,_,M,b.clone().multiply(S),y,!1);if(r)for(let g=0;g<=18;g++){let _=g*Math.PI/18;m("sandstone",s,o,et(15*Math.cos(_),22*Math.sin(_)-1,0,0,0,_,3.6+4*Math.abs(Math.cos(_)),5.4,6+i()*2),g%3?11952436:14387018)}else if(e.lava){let g=25+i()*24;m("caldera",Ie("caldera",()=>new Lt(.23,1,1,13)),o,et(0,g/2-6,0,0,0,0,24,g,24),3679793),m("vent",a,Ye(16743463,.8,16726789,{glow:2}),et(0,g-6,0,0,0,0,5.8,1.4,5.8),16777215);for(let _=0;_<22;_++){let M=6+i()*15;m("basalt",a,o,et(_*2-21,M*.5-5,-9+i()*7,0,0,0,2,M,2),e.rock)}}else if(e.glow)for(let g=0;g<6;g++){let _=12+i()*26,M=i()*25-12,S=i()*10;m("gills",a,o,et(M,_/2-4,S,0,0,0,1.7,_,1.7),9273534),m("canopy",s,Ye(16777215,.55,5589452,{glow:.7}),et(M,_-4,S,0,0,i()*.28,9,3.6,9),wn(i,e.leaf))}else{let g=18+i()*14;for(let _=-4;_<=4;_++){let M=g+Math.abs(_)*2;m("cliff",a,o,et(_*4,M/2-5,0,0,0,0,4,M,5),e.rock),m("moss",s,o,et(_*4,M-5,0,0,0,0,5,2,6),wn(i,e.leaf))}c.push({a:d,x:v,z:f,h:g})}}for(let p=0;p<105;p++){let d=i()*ke,v=10+i()*68,f=v*Math.sin(d),b=v*Math.cos(d);if(e.glow&&Math.abs(sa(f,b))<3||Cr.some(g=>On(f,b,g)<2))continue;let m=Le(f,b);if(e.glow)for(let g=0;g<5;g++){let _=.35+i()*1.3,M=f+i()*1.6,S=b+i()*1.6,y=Le(M,S);t.add("hypha",a,o,et(M,y+_/2,S,0,0,0,.07,_,.07),e.trunk,!1),t.add("lamp",s,Ye(16777215,.42,2207142,{glow:1.3}),et(M,y+_,S,0,0,.18,.41,.2,.41),wn(i,e.leaf),!1)}else if(!e.lava&&!r){let g=wn(i,e.leaf);for(let _=0;_<7;_++){let M=_*2.4,S=et(f,m,b,0,M,0),y=.8+i()*.85;for(let w=1;w<=6;w++){let P=w/6;t.add("fern",Ie("pinna",()=>new Dn(1)),o,S.clone().multiply(et(P*y,Math.sin(P*2.4)*y*.78,0,0,0,1.25-2*P,.24*y,.045,.42*(1.1-P))),g,!1)}}}}t.build(n);let l=new Mi(Ie("weather",()=>new Dn(1)),new tn({color:r?16764546:e.glow?9306111:e.lava?3680050:11859455,transparent:!0,opacity:r?.43:.65,depthWrite:!1}),c.length?c.length*48:288);l.frustumCulled=!1,l.userData.dispose=l.userData.ownMaterial=!0,n.add(l);let h=Array.from({length:l.count},()=>[i(),i(),i()]),u=new Be;return p=>{for(let d=0;d<h.length;d++){let[v,f,b]=h[d];if(c.length){let{a:m,x:g,z:_,h:M}=c[d%c.length],S=(p*.67+f)%1,y=(v-.5)*6,w=5+2*S;u.makeScale(.85,3+b,.78).setPosition(g+y*Math.cos(m)-w*Math.sin(m),M-4-S*S*M,_-y*Math.sin(m)-w*Math.cos(m))}else if(r){let m=d%3*ke/3+p*.043,g=(f+p*.16)%1,_=p*4+v*ke+g*5,M=(.32+g*2.6)*(.6+b*.6),S=43*Math.sin(m)+M*Math.cos(_),y=43*Math.cos(m)+M*Math.sin(_);u.makeScale(.25,.09,.22).setPosition(S,Le(S,y)+g*9,y)}else{let m=(p*.094+b)%1,g=E.player.x+Qr.euclideanModulo(v*54+p*1.3-E.player.x,54)-27,_=E.player.z+Qr.euclideanModulo(f*54-E.player.z,54)-27,M=Math.sin(m*Math.PI)*(.04+.06*v);u.makeScale(M,M,M).setPosition(g,Le(g,_)+(e.lava?1-m:m)*14,_)}l.setMatrixAt(d,u)}l.instanceMatrix.needsUpdate=!0}}function Oy(n,e,t,i){let r=Bn(173+E.planet),a=e.tree==="cactus",s=new fo;for(let _=0;_<64;_++){let M=_*ke/64,S=135+r()*24;s.add("ridge",Ie("ridge",()=>new gr(1)),Ye(16777215,1,0,{flat:!0}),et(Math.cos(M)*S,-7,Math.sin(M)*S,.2,M,r()*.4,18+r()*14,14+r()*(e.lava?46:a?17:29),18),_%3?e.rock:e.ground,!1)}s.build(n);let o=i.instanceMatrix.array.slice(),c=new Float32Array(i.count*2),l=new Map,h=(_,M)=>_*256+M;for(let _=0;_<i.count;_++){let M=h(Math.floor(o[_*16+12]/3),Math.floor(o[_*16+14]/3));l.has(M)||l.set(M,[]),l.get(M).push(_)}function u(_,M){let S=Math.floor(_/3),y=Math.floor(M/3);for(let w=S-1;w<=S+1;w++)for(let P=y-1;P<=y+1;P++){let R=l.get(h(w,P));if(R)for(let T of R){let O=o[T*16+12]-_,x=o[T*16+14]-M,D=Math.hypot(O,x);if(D>=1.45)continue;let N=(1-D/1.45)*o[T*16+5]/Math.max(.12,D);c[2*T]=O*N,c[2*T+1]=x*N}}}i.instanceMatrix.setUsage(Za);let p=new Mi(Ie("mote",()=>new Dn(1)),new tn({color:e.lava?16755270:a?16768931:e.glow?e.accent:16774828,transparent:!0,opacity:.8,depthWrite:!1}),140);p.userData.dispose=p.userData.ownMaterial=!0,p.frustumCulled=!1;let d=Array.from({length:p.count},()=>[r()*40,r()*40,r(),r()*ke]);n.add(p);let v=[];if(!e.lava)for(let[_,M,S]of t)for(let y=0;y<4;y++){let w=new Rt(Ie("ripple",()=>new Wr(.975,1,48)),new tn({color:14942207,transparent:!0,depthWrite:!1}));w.userData.dispose=w.userData.ownMaterial=!0,w.rotation.x=-Math.PI/2,w.position.set(_+Math.cos(y*3)*S*.3,co(_,M)+.21,M+Math.sin(y*3)*S*.3),n.add(w),v.push(w)}let f=0,b=3,m=0,g=new Be;return _=>{let M=E.screen==="play"&&!E.paused&&!document.hidden,S=M&&!bt.muted&&bt.wind;if(!S&&m&&(kd(),m=0),E.paused||document.hidden)return;f+=_;let y=.5+.3*Math.sin(f*.61)+.2*Math.cos(f*1.17);if(S&&f>=m){let O=bt.ctx.currentTime;if(S.filter.frequency.setTargetAtTime((e.lava?125:a?620:e.glow?340:460)*(.7+y),O,.18),S.gain.gain.setTargetAtTime(.028+y*.046,O,.18),m=f+.12,f>=b&&!e.lava){let x=We.day<.25,D=(x?3200:e.glow?900:1850)*(.85+r()*.3);an(D,.13,"sine",.012,0,x?120:600),an(D*1.18,.18,"sine",.009,.19,-350),b=f+(a?12:5)+r()*7}}let w=Math.exp(-5*_);for(let O=0;O<c.length;O++)c[O]*=w;if(M){u(E.player.x,E.player.z);for(let O of E.entities)O.type==="creature"&&!O.dead&&(u(O.x,O.z),O.calf&&u(O.calf.position.x,O.calf.position.z))}let P=i.instanceMatrix.array;for(let O=0;O<o.length;O+=16){let x=c[O/8]+(.09+.22*y)*Math.sin(f*2.3-o[O+12]*.45+o[O+14]*.22)*o[O+5];P[O+6]=o[O+6]+c[O/8+1],P[O+14]=o[O+14]+c[O/8+1]*.5,P[O+4]=o[O+4]+x,P[O+12]=o[O+12]+x*.5}i.instanceMatrix.needsUpdate=!0,v.forEach((O,x)=>{let D=(f*.29+x*.25)%1;O.scale.setScalar(.15+D*2.5),O.material.opacity=.45*Math.sin(Math.PI*D)});let R=M?E.player.x:0,T=M?E.player.z:0;for(let O=0;O<d.length;O++){let[x,D,N,C]=d[O],L=R+Qr.euclideanModulo(x+f*(a?3:.55)+Math.sin(C+f)-R,40)-20,U=T+Qr.euclideanModulo(D+Math.cos(C+f*.7)-T,40)-20,X=(N+f*(e.lava?.24:.1))%1,Z=Le(L,U)+.24+(a?.7*N:e.lava?X*5:N*3+.22*Math.sin(f+C)),$=st((19-Math.hypot(L-R,U-T))/5,0,1)*Math.sin(Math.PI*X)*(e.glow||e.lava?.06:a?.022:.05-.025*We.day);g.makeScale($*(a?4:1),$,$).setPosition(L,Z,U),p.setMatrixAt(O,g)}p.instanceMatrix.needsUpdate=!0}}function Fy(n,e,t,i){let r=new Rt(Mc.get("rock"));r.matrixWorld.copy(n);let a=new Ga,s=new F(0,-1,0),o=Le(e,t),c=(h,u)=>(a.set(new F(e+h,o+20,t+u),s),a.intersectObject(r)[0]?.point.y??o),l=0;for(let h=0;h<8;h++)l+=c(Math.cos(h*ke/8)*i*.68,Math.sin(h*ke/8)*i*.68)/8;return[[i,l],[i*.5,Math.max(l,c(0,0))]]}function By(){let n=St[E.planet],e=Ym(E.planet,{rnd:Bn(9100+E.planet*77),ground:Le,open:(t,i,r)=>!xo(t,i,r)&&Cr.every(a=>On(t,i,a)>4+r)&&(!n.glow||Math.abs(sa(t,i))>2+r)});try{je=qm({ground:Le,obstacles:tr,loose:e,radius:Tr-.01,scale:Rr()})}catch(t){console.warn("Oddkin: using simple movement.",t),je=null;return}for(let t of je.items)t.model=$m(t,n,{geo:Ie,mat:Ye,mesh:Ze}),ht.add(t.model);wg()}var Sd=0;function wg(n=0){Sd-=n;for(let e of je.items){let[t]=e.balls;!e.away&&t.awake&&St[E.planet].lava&&Cr.some(r=>On(t.p[0],t.p[2],r)<-.8)&&(Yn.burst(t.p[0],t.p[1],t.p[2],16753216,18,2.5,4),je.remove(e)),e.model.visible=!e.away,e.model.position.set(...t.p),e.model.quaternion.set(...t.q);let i=rt(t.p[0],t.p[2],E.player.x,E.player.z);e.hit>1.6&&Sd<=0&&i<20&&(Sd=.14,an(st(330-55*Math.log(e.weight),60,300),.11,"sine",Math.min(.09,e.hit*.016)*(1-i/20)+.001,0,-35))}}function bo(n=!0){Cy(),Id=n;let e=St[E.planet],t=Bn(800+E.planet*541);En.background=new be(e.sky),En.fog=new Is(e.fog,.0095),We.hemi=new xr(16774358,e.ground,2.2),We.sun=new ai(16773314,3.2),We.sun.castShadow=!0,We.sun.shadow.mapSize.set(We.shadowSize||1024,We.shadowSize||1024),Object.assign(We.sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,far:160}),We.sun.shadow.bias=-28e-5,We.sun.shadow.normalBias=.024,We.sun.shadow.radius=2.65,We.fill=new ai(9620223,.35),We.fill.target=We.sun.target,ht.add(We.fill),ht.add(We.hemi,We.sun,We.sun.target),xc=e;let i=Cr=e.lava?iy:[Un],r=new ri(190,190,220,220);r.rotateX(-Math.PI/2);let a=r.attributes.position,s=[],o=new be(e.ground),c=o.clone().offsetHSL(.025,.03,.09),l=o.clone().offsetHSL(-.015,.02,-.08),h=new be(2758162),u=new be(e.ground).offsetHSL(0,-.05,.12);for(let T=0;T<a.count;T++){let O=a.getX(T),x=a.getZ(T);a.setY(T,Le(O,x));let D=Math.sin(O*.19)*Math.cos(x*.17)*.5+.5,N=l.clone().lerp(c,D*.7+.15);for(let[C,L,U]of e.lava?i:[]){let X=rt(O,x,C,L);X<U+5&&N.lerp(h,(1-ot(X,U,U+5))*.85)}rt(O,x,0,0)<9&&N.lerp(u,(1-ot(rt(O,x,0,0),4,9))*.6),s.push(N.r,N.g,N.b)}r.setAttribute("color",new Re(s,3)),r.computeVertexNormals();let p=Ze(r,new vr({map:ry(),vertexColors:!0,roughness:.95}),!1);p.userData.dispose=p.userData.ownGeometry=!0,ht.add(p);let d=Ny(ht,e),v=Uy(ht,e),f={value:0},b={value:1};p.material.onBeforeCompile=T=>{T.uniforms.flowTime=f,T.uniforms.sunWarmth=b,T.fragmentShader=`uniform float flowTime, sunWarmth;
`+T.fragmentShader.replace("#include <opaque_fragment>",`
      vec2 groundXZ=cameraPosition.xz+(vec4(-vViewPosition,0.)*viewMatrix).xz;
      vec2 wind=groundXZ*.069+flowTime*vec2(.084,.027);
      float shade=sin(wind.x+.75*sin(wind.y))+cos(wind.y*1.7-.4*sin(wind.x*2.));
      outgoingLight*=1.-.22*sunWarmth*smoothstep(.12,1.59,shade);
      ${e.lava?`
        float heat=sin(groundXZ.y*4.+flowTime*3.+sin(groundXZ.x*5.+flowTime));
        outgoingLight+=vec3(.062,.019,.004)*smoothstep(12.,48.,length(vViewPosition))*(1.+heat);
      `:e.glow?`
        float along=groundXZ.y+22.;
        float across=groundXZ.x-27.-7.*sin(along*.105)-3.*sin(along*.26);
        float stream=1.-smoothstep(.82,1.55,abs(across+.13*sin(along*3.+flowTime)));
        float current=.65+.18*sin(along*3.-flowTime*2.+sin(across*6.));
        outgoingLight=mix(outgoingLight,vec3(.04,.94,.81)*current,stream);
      `:e.tree==="cactus"?`
        float sand=groundXZ.x*11.+groundXZ.y*3.+sin(groundXZ.y*1.2)+2.*sin(groundXZ.x);
        float mirage=sin(groundXZ.y*3.+flowTime*3.+sin(groundXZ.x*2.+flowTime));
        outgoingLight=mix(outgoingLight,vec3(.56,.61,.64),sunWarmth*(.13+.07*mirage)*smoothstep(26.,65.,length(vViewPosition)));
        outgoingLight*=1.+.09*sin(sand)*(1.-smoothstep(6.,22.,length(vViewPosition)));
      `:""}
      #include <opaque_fragment>`)},p.material.customProgramCacheKey=()=>e.name;let m=i.map(T=>ay(ht,e,T)).filter(Boolean);if(e.lava)for(let T of i){let[O,x,D]=T;fs.push({x:O,z:x,r:D*1.21,pool:T})}wr=new Rt(Ie("nest-ring",()=>new Wr(la-.25,la,64)),new tn({color:e.accent,transparent:!0,opacity:.35,depthWrite:!1})),wr.rotation.x=-Math.PI/2;let g=wr.geometry.attributes.position;for(let T=0;T<g.count;T++)g.setZ(T,Le(g.getX(T),-g.getY(T))+.09);g.needsUpdate=!0,wr.userData.dispose=wr.userData.ownMaterial=!0,ht.add(wr);let _=new fo,M=(T,O)=>(!e.glow||Math.abs(sa(T,O))>2)&&rt(T,O,0,0)>8&&!i.some(([x,D,N])=>rt(T,O,x,D)<N+2),S=e.tree==="cactus"?70:130;for(let T=0;T<S;T++){let O=t()*ke,x=10+Math.sqrt(t())*78,D=Math.cos(O)*x,N=Math.sin(O)*x;M(D,N)&&ig(_,e,t,D,N)}for(let T=0;T<70;T++){let O=T/70*ke+t()*.05,x=Tr+4+t()*5;ig(_,e,t,Math.cos(O)*x,Math.sin(O)*x)}for(let T=0;T<55;T++){let O=t()*ke,x=9+Math.sqrt(t())*80,D=Math.cos(O)*x,N=Math.sin(O)*x;if(!M(D,N))continue;let C=.6+t()*1.6,L=et(D,Le(D,N)+C*.1,N,t(),t()*ke,t()*.3,C*1.15,C*(.45+t()*.45),C*.9);_.add("rock",Ie("rock",()=>new gr(1,0)),Ye(16777215,.9,0,{flat:!0}),L,new be(e.rock).offsetHSL(0,0,(t()-.5)*.08).getHex()),C>1.1&&tr.push({x:D,z:N,top:Le(D,N)+C,r:C*.95,tiers:Fy(L,D,N,C*.95)})}let y=Ye(16777215,.92,e.glow?e.accent:0,{glow:.35}),w=e.tree==="cactus"?1300:4200,P=new be(e.tree==="cactus"?13218666:e.accent);for(let T=0;T<w;T++){let O=t()*ke,x=3+Math.sqrt(t())*84,D=Math.cos(O)*x,N=Math.sin(O)*x;if(e.glow&&Math.abs(sa(D,N))<1.55||i.some(L=>On(D,N,L)<.35))continue;let C=.3+t()*.72;_.add("grass",Ie("grass",()=>new Pn(.07,1,4)),y,et(D,Le(D,N)+C*.45,N,(t()-.5)*.3,t()*ke,(t()-.5)*.3,.8,C,.5),P.clone().offsetHSL((t()-.5)*.04,0,(t()-.5)*.18).getHex(),!1)}for(let T=0;T<160;T++){let O=t()*ke,x=5+Math.sqrt(t())*80,D=Math.cos(O)*x,N=Math.sin(O)*x,C=Le(D,N),L=.7+t()*.8;e.glow&&Math.abs(sa(D,N))<1.55||i.some(U=>On(D,N,U)<.35)||(_.add("stem",Ie("stem",()=>new Lt(.025,.035,.45,5)),Ye(5216589),et(D,C+.22*L,N,0,0,0,L),16777215,!1),_.add("bloom",Ie("bloom",()=>new Ln(.16,0)),Ye(16777215,.6,e.glow||e.lava?4473924:0,{flat:!0,glow:.8}),et(D,C+.5*L,N,t(),t(),0,L,L*.7,L),wn(t,e.flowers),!1))}sy(_,e),_.build(ht),Ry(r),We.drawLighting=Py(ht,e);let R=Oy(ht,e,i,ht.children.find(T=>T.geometry===Mc.get("grass")));Mg=T=>{if(R(T),!(E.paused||document.hidden)){f.value+=T,b.value=We.day,d(f.value),v(f.value);for(let O of m)O.value=f.value}},zd=n?sx(ht,e):null,n?(By(),zy()):(we=er(E.genome,{scale:2,mut:Nc(E.adapt)}),we.position.set(0,Le(0,0),0),ht.add(we))}function vo(n,e,t,i=10){for(let r=0;r<30;r++){let a=n()*ke,s=e+Math.sqrt(n())*(t-e),o=Math.cos(a)*s,c=Math.sin(a)*s;if(!(rt(o,c,0,0)<i)&&!fs.some(l=>rt(o,c,l.x,l.z)<l.r+2)&&!tr.some(l=>rt(o,c,l.x,l.z)<l.r+1))return{x:o,z:c}}return{x:e,z:0}}function Eg(n,e,t,i={}){let r=1+E.tier*.18,a=er(n.genome,{scale:n.size,cheapShadows:!0});a.position.set(e,Le(e,t),t),ht.add(a);let s={type:"creature",sp:n,x:e,z:t,angle:Math.random()*ke,hp:Math.round(n.hp*r),maxHp:Math.round(n.hp*r),nextRest:0,restUntil:0,mode:"wander",mesh:a,homeX:i.homeX??e,homeZ:i.homeZ??t,cd:0,callCd:0,cooldown:0,ally:!1,dead:!1,dying:0,provoked:0,stride:0,offset:Math.random()*10,pop:0};return E.entities.push(s),s}function Ec(n,e,t=16){let i=vo(e,n.temper==="predator"?Math.max(28,t):t,78,n.temper==="predator"?24:12),r=n.herdSize[0]+Math.floor(e()*(n.herdSize[1]-n.herdSize[0]+1)),s=n.temper==="curious"||n.temper==="timid"?{leg:0,until:E.clock+5+Math.random()*8,bearing:Math.atan2(i.z,i.x)}:null;for(let o=0;o<r;o++){let c=Eg(n,i.x+(e()-.5)*5,i.z+(e()-.5)*5,{homeX:i.x,homeZ:i.z});c.herd=s,c.slot=o-(r-1)/2,s&&o===0&&r>=3&&(c.calf=er({...n.genome,stride:.8,spine:n.genome.spine*.85},{scale:n.size*.57,juvenile:!0,cheapShadows:!0}),c.calf.position.copy(c.mesh.position),ht.add(c.calf))}}function ky(){let n=new Ct,e=Ye(16773309,.45,5850898),t=Ze(Ie("bone-shaft",()=>new Lt(.14,.14,1.2,10)),e);t.rotation.z=Math.PI/2,n.add(t);for(let a of[-.64,.64])for(let s of[-.13,.13]){let o=Ze(Ie("bone-end",()=>new Mt(.22,12,9)),e);o.position.set(a,0,s),n.add(o)}let i=Ze(Ie("bone-ring",()=>new ji(.9,.035,8,30)),new tn({color:15204208,transparent:!0,opacity:.7}),!1);i.rotation.x=Math.PI/2,i.position.y=-.28,n.add(i);let r=new Rt(Ie("beam",()=>new Lt(.12,.12,14,6,1,!0)),new tn({color:15204208,transparent:!0,opacity:.16,depthWrite:!1,fog:!1}));return r.position.y=7,r.visible=!1,n.add(r),n.userData.beam=r,n.scale.setScalar(1.2),n}function Tg(n){let e=new Ct,t=St[E.planet];if(n==="plant"){let i=Ze(Ie("fruit",()=>new Mt(.32,16,12)),t.glow?Ye(8052991,.4,1739424,{glow:.9}):Ye(14965606,.55));i.scale.y=.82;let r=Ze(Ie("fruit-leaf",()=>new Mt(.18,10,7)),Ye(5217360),!1);r.scale.set(1.5,.25,.75),r.position.set(.12,.32,0),e.add(i,r)}else{let i=Ze(Ie("meat",()=>new qi(.22,.55,8,12)),Ye(14252136,.62));i.rotation.z=Math.PI/2;let r=Ze(Ie("meat-bone",()=>new Lt(.07,.07,.95,7)),Ye(15916983),!1);r.rotation.z=Math.PI/2,e.add(i,r)}return e}function oa(n,e,t,i){let r=n==="bone"?ky():Tg(i);r.position.set(e,Le(e,t)+.5,t),ht.add(r);let a={type:n,kind:i,x:e,z:t,taken:!1,mesh:r,phase:Math.random()*ke,age:0};return E.entities.push(a),a}function zy(){let n=Bn(4200+E.planet*131+E.tier*17);E.species=_y(E.planet),Me.velocity.set(0,0,0),we=er(E.genome,{scale:Rr(),mut:Nc(E.adapt)}),we.position.set(E.player.x,Le(E.player.x,E.player.z),E.player.z),ht.add(we);for(let t of E.species)for(let i=0;i<t.herds;i++)Ec(t,n);for(let t=0;t<Math.min(E.tier,3);t++)Ec(E.species[5],n,30);oa("bone",4,0);for(let t=0;t<20;t++){let i=vo(n,8,78,6);oa("bone",i.x,i.z)}let e=St[E.planet];for(let t=0;t<44;t++){let i=e.tree==="cactus"&&t<16?{x:27+Math.cos(t)*(10+n()*5),z:-22+Math.sin(t)*(10+n()*5)}:vo(n,5,78,4);oa("food",i.x,i.z,n()>.68?"meat":"plant")}}function Oc(){if(!we)return;let{x:n,z:e}=we.position,t=we.rotation.y;ht.remove(we),we=er(E.genome,{scale:Id?Rr():2,mut:Nc(E.adapt)}),we.position.set(n,Id&&je?je.y:Le(n,e),e),we.rotation.y=t,we.visible=E.screen!=="creator",ht.add(we)}function Ag(){Object.assign(E,{tier:0,adapt:Ic(),bones:0,boneGoal:5,clock:po*.08,victory:!1,keepExploring:!1}),E.stats={friends:0,defeats:0,bones:0,time:0},E.journal=new Set,E.lineage=[yo()],E.player.x=E.player.z=0}function Gy(){E.name=K("#creature-name").value.trim()||"Pip",Ag(),E.health=Qi(),E.hunger=100,bo(!0),Gd(),gt(`Welcome to ${St[E.planet].name}, ${E.name}! Your first bone glows near the nest.`,"good"),ha()}function Gd(){_g(),E.paused=!1,xg(),Me.yaw=Math.PI,Nt.position.set(E.player.x,Le(E.player.x,E.player.z)+6,E.player.z-10),Uc("play"),ps()}function Hy(){let n=E.lineage.at(-1);JSON.stringify(n.genome)!==JSON.stringify(E.genome)&&(n.reshaped=!0),n.genome={...E.genome},E.health=Math.min(E.health,Qi()),Oc(),Gd(),gt(`${E.name} returns, reshaped.`,"good"),ha()}function Vy(){let n=Vg();if(n){Object.assign(E,{planet:n.planet,name:n.name,genome:{...Pc(),...n.genome},tier:n.tier,adapt:{...Ic(),...n.adapt},bones:n.bones,boneGoal:n.boneGoal,health:n.health,hunger:n.hunger,clock:n.clock,stats:{...E.stats,observations:{},...n.stats},journal:new Set(n.journal),victory:!!n.victory,keepExploring:!!n.keepExploring}),E.player.x=E.player.z=0,E.lineage=Array.isArray(n.lineage)&&n.lineage.length?n.lineage:[yo()],K("#creature-name").value=E.name,E.creatorMode="new",bo(!0);for(let e of n.allies||[]){let t=E.species[e];if(!t)continue;let i=Eg(t,(Math.random()-.5)*6,(Math.random()-.5)*6);Ug(i,!0)}Gd(),gt(`Welcome back, ${E.name}. Day ${Math.floor(E.clock/po)+1} on ${St[E.planet].name}.`,"good")}}function rg(){cs(),ex(),E.paused=!1,mt(".modal").forEach(n=>n.classList.add("hidden")),Pr(!1),Ag(),E.genome=Pc(),K("#creature-name").value="Pip",E.health=100,bo(!1),Uc("planet"),Mo()}function Tc(n){Bt.active||E.screen==="play"&&(!K("#evolve-modal").classList.contains("hidden")||!K("#victory-modal").classList.contains("hidden")||(E.paused=n,So(),n&&Pr(!1),K("#pause-modal").classList.toggle("hidden",!n),n&&(jy(),K("#resume-btn").focus({preventScroll:!0}),K(".journal-card").scrollTop=0)))}function yo(n=null,e=[]){return{tier:E.tier,genome:{...E.genome},adapt:{...E.adapt},trait:n,alternatives:e}}function Cg(){let n=Bn(77+E.tier*13+E.planet);return os.filter(e=>E.adapt[e.id]<ug).sort(()=>n()-.5).slice(0,3)}function Ld(n){let e=er(n.genome,{mut:n.adapt}),t=new pr,i=new Yi(-1,1,1,-1,.1,35),r=new ai(16772561,3.3),a=new ai(8320988,2.2);r.position.set(-4,6,5),a.position.set(3,4,-3),t.add(e,r,a,new xr(16775650,7706003,1.75));let s=new Mn().setFromObject(e,!0),o=s.getCenter(new F),c=s.getSize(new F),l=Math.max(3.8,c.y*1.23,Math.hypot(c.x,c.z)*1.09);function h(u,p=.65,d=1){let v=u.width,f=u.height,b=v/f;i.left=-b,i.right=b,i.zoom=2*d*Math.min(1,b)/l,i.updateProjectionMatrix(),e.rotation.y=Math.PI+p,i.position.set(0,o.y+1.85,10),i.lookAt(0,o.y,0);let m=ie.renderer,g=m.getPixelRatio();(m.domElement.width!==Math.floor(v*g)||m.domElement.height!==Math.floor(f*g))&&m.setSize(v,f,!1),m.render(t,i);let _=u.getContext("2d");_.clearRect(0,0,v,f),_.drawImage(m.domElement,0,0,v,f)}return{model:e,paint:h}}function ss(n,e,t=176,i=176){let r=document.createElement("canvas");return r.width=t,r.height=i,r.setAttribute("role","img"),r.setAttribute("aria-label",e),Ld(n).paint(r),r}var Wy={fleet:"Watch the legs lengthen as the hips rise.",thorn:"Look along the back for three new defensive spines.",kindred:"The pink crest fans out above the head.",fang:"Two tusks grow beneath the snout.",senses:"Glowing tips grow on the paired feelers.",gut:"A new amber band forms across the abdomen."};function Xy(n,e,t){let i=n.userData,r=t.userData,a=[],s=[];t.traverse(l=>{l.userData.trait===e&&a.push(l)}),n.traverse(l=>{if(l.userData.trait!==e)return;let h=a[s.length];s.push({o:l,from:h?.scale.clone()||new F(.001,.001,.001),to:l.scale.clone(),anchor:h?.position.clone()||l.position.clone(),end:l.position.clone(),startRotation:h?.quaternion.clone()||l.quaternion.clone(),endRotation:l.quaternion.clone()})});let o=i.limbs.map((l,h)=>[l,r.limbs[h].scale.y,l.scale.y]),c=i.lift;return l=>{let h=ot(l,.12,.83);if(e==="fleet"){i.lift=Ft(r.lift,c,h);for(let[p,d,v]of o)p.scale.y=Ft(d,v,h)}Di(n,1.8*l,0),s.forEach(({o:p,from:d,to:v,anchor:f,end:b,startRotation:m,endRotation:g},_)=>{let M=e==="thorn"?.065*_:0,S=ot(l,M,Math.min(.98,M+.46));p.scale.lerpVectors(d,v,S),p.position.lerpVectors(f,b,h),e!=="senses"&&p.quaternion.slerpQuaternions(m,g,h)});let u=.055*Math.sin(Math.PI*h);i.body.scale.x*=1+u,i.body.scale.y*=1+u}}var Ac=0;function cs(){cancelAnimationFrame(Ac),Ac=0}function ag(n,e,t,i){cs(),n.replaceChildren();let r=Ld(t),a=t.adapt[i.id],s=Ld(e),o=Xy(r.model,i.id,s.model),c=i.id==="thorn"?1.18:i.id==="gut"?.22:.63,l=document.createElement("div");l.className="evo-pair",l.innerHTML="<figure><figcaption>BEFORE</figcaption></figure><figure><figcaption>AFTER</figcaption></figure>";let h=document.createElement("canvas");h.width=300,h.height=228,h.setAttribute("role","img"),h.setAttribute("aria-label","Previous form"),s.paint(h,c);let u=h.cloneNode();u.setAttribute("aria-label",i.name+" rank "+a),l.firstElementChild.prepend(h),l.lastElementChild.prepend(u);let p=document.createElement("p"),d=document.createElement("button");d.className="replay-growth",p.textContent=Wy[i.id]+" "+i.text,n.append(l,p,d);function v(m){if(m===0){s.paint(u,c);return}o(m),r.paint(u,c+.6*Math.sin(Math.PI*m),1+.1*Math.sin(Math.PI*m))}function f(){cs(),v(1),d.textContent="Replay growth"}function b(){let m=performance.now();d.textContent="Skip animation";let g=_=>{if(!n.isConnected||n.closest(".hidden")){cs();return}let M=st((_-m)/2200,0,1);if(M>=1){f();return}v(M),Ac=requestAnimationFrame(g)};g(m)}d.onclick=()=>Ac?f():b(),Sg?.matches?f():b()}function qy(){let n=K("#lineage-list"),e=K("#lineage-detail");n.replaceChildren();let t=E.lineage,i=s=>os.find(o=>o.id===s.trait)?.name||(s.tier?"Saved form":"Hatchling");function r(s){let o=t[s],c=t[s-1];for(let[p,d]of[...n.children].entries())d.setAttribute("aria-pressed",String(p===s));e.replaceChildren();let l=document.createElement("p"),h=os.find(p=>p.id===o.trait);if(l.textContent=h?h.name+" \xB7 Rank "+o.adapt[h.id]+" \u2014 "+h.text:o.tier?"This expedition started before lineage tracking. Earlier forms are unavailable.":"The original form you designed in the Birth Pool.",o.reshaped&&(l.textContent+=" This form also includes your Birth Pool edits."),e.append(l),c){let p=document.createElement("div");p.className="lineage-compare",p.append(ss(c,"Tier "+c.tier),document.createTextNode("\u2192"),ss(o,"Tier "+o.tier)),e.prepend(p)}let u=os.filter(p=>o.alternatives?.includes(p.id));if(u.length&&c){let p=document.createElement("details");p.innerHTML="<summary>Other paths at this stage</summary>";for(let d of u){let v={...c,adapt:{...c.adapt,[d.id]:c.adapt[d.id]+1}},f=document.createElement("div"),b=document.createElement("span");b.textContent=d.name+" \xB7 "+d.text,f.append(ss(v,d.name),b),p.append(f)}e.append(p)}}t.forEach((s,o)=>{let c=document.createElement("button");c.textContent="T"+s.tier+" \xB7 "+i(s),c.prepend(ss(s,i(s))),c.onclick=()=>r(o),n.append(c)}),r(t.length-1);let a=()=>{n.scrollLeft=n.scrollWidth};K(".lineage").ontoggle=a,a()}function jy(){let n=E.stats,e=[[`${E.tier}/${uo}`,"EVOLUTIONS"],[E.journal.size+"/"+E.species.length,"SPECIES"],[n.friends,"BEFRIENDED"],[n.defeats,"DEFEATED"]];K("#journal-summary").innerHTML=e.map(([t,i])=>`<div><b>${t}</b><small>${i}</small></div>`).join(""),K("#journal-list").innerHTML=E.species.map(t=>E.journal.has(t.id)?`<div class="journal-entry recorded" data-species="${t.id}"><div><strong>${t.name.toUpperCase()}</strong><em class="${t.temper}">${hs[t.temper].label}</em><p class="specimen-code">No. 0${t.id+1} \xB7 ${St[E.planet].name} \xB7 ${jn.diet[t.genome.diet][0]}</p><p>${My(t)}</p><details><summary>Anatomy</summary><p>${Er.body[t.genome.body]} ${Er.mouth[t.genome.mouth]}</p></details>${cx(t)}</div></div>`:'<div class="journal-entry unknown"><i style="background:#bbb"></i><div><strong>UNKNOWN SPECIES</strong><p>Explore further to observe it.</p></div></div>').join("");for(let t of mt(".journal-entry.recorded")){let i=E.species[+t.dataset.species];t.prepend(ss(i,i.name))}qy()}function Hd(){if(Sn||["jump","lay","drink"].includes(we?.userData.clip?.name)||E.bones<E.boneGoal||E.screen!=="play"||E.paused)return;Pr(!1),E.paused=!0,So();let n=Cg();if(K("#growth").replaceChildren(),!n.length){E.paused=!1,gt("Every adaptation is maxed out. You are complete.","good");return}K("#evolve-eyebrow").textContent=E.tier>=uo?"BONUS EVOLUTION":`EVOLUTION ${E.tier+1} OF ${uo}`,K("#evolve-title").textContent="Choose an adaptation",K("#evolve-sub").textContent="Your discoveries have unlocked a permanent trait.",K("#evolution-options").innerHTML=n.map(e=>`<button class="evolution-option" data-id="${e.id}"><span aria-hidden="true">${e.icon}</span><strong>${e.name} \xB7 RANK ${E.adapt[e.id]+1}</strong><small>${e.text}</small></button>`).join(""),mt(".evolution-option").forEach((e,t)=>{let i=n[t],r=yo();r.adapt[i.id]++,e.querySelector("span").replaceWith(ss(r,i.name)),e.addEventListener("click",()=>Rg(i))}),K("#evolve-modal").classList.remove("hidden"),K(".evolution-card").scrollTop=0,K(".evolution-option").focus()}function Rg(n){if(!n||E.bones<E.boneGoal||E.adapt[n.id]>=ug)return;let e=yo(),t=Cg().map(s=>s.id).filter(s=>s!==n.id);E.tier++,E.adapt[n.id]++;let i=yo(n.id,t);E.lineage.push(i),xg(),E.bones-=E.boneGoal,E.boneGoal+=2;let r=Qi();E.health=r,Oc(),Li.evolve();let a=we.position;if(Yn.burst(a.x,a.y+2,a.z,15204208,40,6,5),Ec(E.species[5],Math.random,30),ha(),E.tier>=uo&&!E.victory){K("#evolve-modal").classList.add("hidden"),Yy(),ag(K("#victory-growth"),e,i,n),K(".victory-card").scrollTop=0;return}ag(K("#growth"),e,i,n),K("#evolve-eyebrow").textContent=`EVOLUTION ${E.tier} COMPLETE`,K("#evolve-title").textContent=`${n.name} awakened`,K("#evolve-sub").textContent=`You now have ${us()} genes (+10). Reshape your body in the Birth Pool, or head straight back out.`,K("#evolution-options").innerHTML=`
    <button class="evolution-option" data-next="reshape"><span aria-hidden="true">\u{1F9EC}</span><strong>RESHAPE</strong><small>Spend your new genes on diet, body, and limbs.</small></button>
    <button class="evolution-option wide" data-next="wild"><span aria-hidden="true">\u{1F33F}</span><strong>BACK TO THE WILD</strong><small>Keep your current form. You can reshape at your next evolution.</small></button>`,mt("[data-next]").forEach(s=>s.addEventListener("click",()=>{K("#evolve-modal").classList.add("hidden"),cs(),K("#growth").replaceChildren(),s.dataset.next==="reshape"?yg("evolve"):(E.paused=!1,ps(),gt(`Evolution ${E.tier}: ${n.name} rank ${E.adapt[n.id]}!`,"good"))})),K(".evolution-option").focus({preventScroll:!0}),K(".evolution-card").scrollTop=0,ps()}function Yy(){E.victory=!0,E.paused=!0;let n=E.stats,e=St[E.planet];K("#victory-title").textContent=`Apex of ${e.name}`;let t=E.entities.filter(i=>i.ally&&!i.dead).length;K("#victory-sub").textContent=`${E.name} has evolved five times and now shapes life on ${e.name}. ${t?`A pack of ${t} runs at your side.`:"You made it alone \u2014 a true solitary apex."}`,K("#victory-stats").innerHTML=[[Math.floor(n.time/60)+"m","EXPEDITION"],[n.friends,"BEFRIENDED"],[n.defeats,"DEFEATED"],[`${E.journal.size}/${E.species.length}`,"SPECIES"]].map(([i,r])=>`<div><b>${i}</b><small>${r}</small></div>`).join(""),K("#victory-modal").classList.remove("hidden"),K("#keep-exploring").focus(),ha()}function Vd(n,e){let t=null,i=e;for(let r of E.entities){if(!n(r))continue;let a=rt(r.x,r.z,E.player.x,E.player.z);a<i&&(i=a,t=r)}return t}var ca=n=>n.type==="creature"&&!n.dead&&!n.ally,$y=n=>(n.type==="bone"||n.type==="food")&&!n.taken&&!n.drop;function Ki(n){if(E.screen!=="play"||E.paused)return;let e=we.userData.clip?.name;if(!(Sn||["lay","drink"].includes(e))){if(n==="jump"&&je&&!Pe.active){je.jump();return}e!=="jump"&&(n==="jump"&&!Pe.active?pn(we,"jump"):n==="context"&&!Pe.active?vy():n==="collect"?Zy():n==="friend"?Pe.active?Ng():Lg():n==="attack"&&Jy())}}function Zy(){let n=Vd($y,3.8);if(!n){gt("Move closer to food or a glowing bone");return}if(n.type==="bone"){n.taken=!0,n.mesh.visible=!1,Wd("Evolution bone collected!"),Li.pickup(),Yn.burst(n.x,n.mesh.position.y,n.z,15204208,18);return}if(!Dc(n.kind)){gt(`Your ${jn.diet[E.genome.diet][0].toLowerCase()} gut can't digest that`,"bad");return}n.taken=!0,n.mesh.visible=!1;let e=E.genome.diet,t=e===1||E.adapt.gut>=2&&!(e===0&&n.kind==="plant"||e===2&&n.kind==="meat")?24:n.kind==="meat"?36:30;E.hunger=Math.min(100,E.hunger+t),E.health=Math.min(Qi(),E.health+8),we.rotation.y=Math.atan2(E.player.x-n.x,E.player.z-n.z),pn(we,"eat",n.kind),Li.eat(),Yn.burst(n.x,n.mesh.position.y,n.z,n.kind==="plant"?10216299:16751226,10,2,2),gt(n.kind==="plant"?`Fruit! +${t} hunger`:`Protein! +${t} hunger`)}function Wd(n){E.bones++,E.stats.bones++,n&&gt(E.bones===E.boneGoal?"Your DNA is ready \u2014 press V to evolve!":n,"good"),ps()}function Jy(){if(Me.attackCd>0)return;Me.attackCd=.5,Me.lunge=1;let n=Vd(ca,3.4+Rr());if(n&&(we.rotation.y=Math.atan2(E.player.x-n.x,E.player.z-n.z)),pn(we,"bite"),Li.bite(),!n)return;let e=_o().attack+Math.floor(Math.random()*3);Pg(n,e,!0)}function Pg(n,e,t){n.hp-=e,n.provoked=12,pn(n.mesh,"hurt"),Yn.burst(n.x,n.mesh.position.y+1.5*n.sp.size,n.z,16777215,8,3,2);for(let i of E.entities)i!==n&&ca(i)&&i.sp===n.sp&&rt(i.x,i.z,n.x,n.z)<12&&(i.provoked=10);n.hp>0||(n.dead=!0,n.dying=Ii.fall,pn(n.mesh,"fall"),E.stats.defeats++,oa("food",n.x,n.z,"meat"),Wd(`${n.sp.name} defeated. DNA gained.`),t&&E.target===n&&(E.target=null))}var Pe={active:!1,target:null,angle:0,speed:3.4,zone:0,width:1,hits:0,misses:0,flash:0,flashColor:""},Ig=K("#call-canvas"),Ky=Ig.getContext("2d");function Lg(){let n=Vd(ca,5.5);if(!n){gt("Get closer to a wild creature to call to it");return}if(E.entities.filter(t=>t.ally&&!t.dead).length>=Rd()){gt(`Your pack is full (${Rd()}). Evolve Kindred Call for more room.`,"bad");return}if(n.callCd>0){gt(`${n.sp.name} is ignoring you for now`);return}if(n.mode==="chase"&&n.provoked>0){gt(`${n.sp.name} is too riled up to listen!`,"bad");return}let e=_o().social;Object.assign(Pe,{active:!0,target:n,angle:-Math.PI/2,hits:0,misses:0,flash:0,speed:3.2+(hs[n.sp.temper].hostile?.8:0)+E.tier*.1,width:st(hs[n.sp.temper].window+e*.045+E.adapt.kindred*.18,.45,2.2)}),Pe.zone=Pe.angle+1.6+Math.random()*2.4,n.mode="listen",K("#call").classList.remove("hidden"),K("#call-text").innerHTML=`Calling ${n.sp.name}: press <b>F</b> in the green`}function Dg(){let n=Ar(Pe.zone,Pe.angle);return Math.abs(n)<=Pe.width/2}function Ng(){if(Pe.active){if(Dg()){if(pn(we,"call"),Li.beat(Pe.hits),Pe.hits++,Pe.flash=1,Pe.flashColor="#d5f164",Yn.burst(Pe.target.x,Pe.target.mesh.position.y+2.2,Pe.target.z,16747473,6,1.5,2),Pe.hits>=3){Ug(Pe.target),Pr(!0);return}Pe.zone=Pe.angle+1.4+Math.random()*2.8}else if(Li.miss(),Pe.misses++,Pe.flash=1,Pe.flashColor="#ff7058",Pe.misses>=2){let n=Pe.target;Pr(!1),n.callCd=8,hs[n.sp.temper].hostile?(n.provoked=8,gt(`${n.sp.name} took that as a threat!`,"bad")):(n.provoked=5,gt(`${n.sp.name} lost interest.`,"bad"))}}}function Pr(){Pe.target&&Pe.target.mode==="listen"&&(Pe.target.mode="wander"),Pe.active=!1,Pe.target=null,K("#call").classList.add("hidden")}function Qy(n){if(!Pe.active)return;Pe.angle+=Pe.speed*n,Pe.flash=Math.max(0,Pe.flash-n*3);let e=Ky,t=Ig.width,i=t/2,r=t*.36;e.clearRect(0,0,t,t),e.lineCap="round",e.lineWidth=22,e.strokeStyle="rgba(7,27,25,.6)",e.beginPath(),e.arc(i,i,r,0,ke),e.stroke(),e.strokeStyle="#7fffc4",e.beginPath(),e.arc(i,i,r,Pe.zone-Pe.width/2,Pe.zone+Pe.width/2),e.stroke(),e.fillStyle="#fff";let a=i+Math.cos(Pe.angle)*r,s=i+Math.sin(Pe.angle)*r;e.beginPath(),e.arc(a,s,16,0,ke),e.fill(),Pe.flash>0&&(e.globalAlpha=Pe.flash,e.fillStyle=Pe.flashColor,e.beginPath(),e.arc(i,i,r-26,0,ke),e.fill(),e.globalAlpha=1);for(let c=0;c<3;c++)e.fillStyle=c<Pe.hits?"#d5f164":"rgba(255,255,255,.3)",e.beginPath(),e.arc(i+(c-1)*34,i,11,0,ke),e.fill();e.fillStyle="#ff7058";for(let c=0;c<Pe.misses;c++)e.beginPath(),e.arc(i+(c-.5)*26,i+40,6,0,ke),e.fill();let o=Pe.target;(!o||o.dead||rt(o.x,o.z,E.player.x,E.player.z)>8)&&(Pr(),gt("The call faded."))}function Ug(n,e=!1){n.ally=!0,n.mode="follow",n.provoked=0,!e&&(E.stats.friends++,Li.friend(),Yn.burst(n.x,n.mesh.position.y+2,n.z,16747473,22,3,4),Wd(`${n.sp.name} joined your pack!`),ha())}var yn={x:0,y:0,id:null,sprint:!1};addEventListener("keydown",n=>{if(Bt.active){(n.code!=="KeyP"||!n.repeat)&&xx(n);return}if(!(n.target instanceof HTMLInputElement||n.target instanceof HTMLSelectElement)){if(n.code==="KeyP"&&!n.repeat&&E.screen==="play"){Rc(!0);return}if(!(n.code==="Space"&&n.target instanceof HTMLButtonElement&&n.target.matches(":focus-visible"))){if(n.code==="Escape"&&E.screen==="play"){n.preventDefault(),Tc(!E.paused);return}if(n.code==="KeyM"&&E.screen==="play"){Gg();return}E.screen!=="play"||E.paused||(bn[n.code]=!0,["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(n.code)&&n.preventDefault(),!n.repeat&&(n.code==="KeyJ"&&Ki("jump"),n.code==="KeyR"&&Ki("context"),n.code==="KeyE"&&Ki("collect"),n.code==="KeyF"&&Ki("friend"),n.code==="Space"&&Ki("attack"),n.code==="KeyV"&&Hd()))}}});addEventListener("keyup",n=>{bn[n.code]=!1});addEventListener("blur",So);document.addEventListener("visibilitychange",()=>{document.hidden&&E.screen==="play"&&!E.paused&&Tc(!0)});vn.addEventListener("pointerdown",n=>{E.screen!=="play"||E.paused&&!Bt.active||(Me.dragging=!0,Me.lastX=n.clientX,Me.lastY=n.clientY,vn.setPointerCapture(n.pointerId),vn.classList.add("looking"))});vn.addEventListener("pointermove",n=>{if(!Me.dragging)return;let e=n.clientX-Me.lastX,t=n.clientY-Me.lastY;Me.lastX=n.clientX,Me.lastY=n.clientY,Me.yaw-=e*.006,Me.pitch=st(Me.pitch+t*.004,Bt.active?-.12:.12,Bt.active?1.35:.85)});var Og=n=>{Me.dragging=!1,vn.hasPointerCapture(n.pointerId)&&vn.releasePointerCapture(n.pointerId),vn.classList.remove("looking")};vn.addEventListener("pointerup",Og);vn.addEventListener("pointercancel",Og);vn.addEventListener("wheel",n=>{E.screen==="play"&&(E.paused&&!Bt.active||(Me.distance=st(Me.distance+Math.sign(n.deltaY),Bt.active?3:6.5,Bt.active?25:16),Bt.active&&(K("#photo-distance").value=Me.distance),n.preventDefault()))},{passive:!1});function So(){for(let n of Object.keys(bn))bn[n]=!1;Me.dragging=!1,yn.x=yn.y=0,vn.classList.remove("looking")}function Fg(){document.body.classList.add("touch-mode")}matchMedia("(pointer: coarse)").matches&&Fg();addEventListener("touchstart",Fg,{once:!0,passive:!0});var ds=K("#stick"),Bg=K("#stick-knob");ds.addEventListener("pointerdown",n=>{yn.id=n.pointerId,ds.setPointerCapture(n.pointerId),zg(n)});ds.addEventListener("pointermove",n=>{n.pointerId===yn.id&&zg(n)});var kg=()=>{yn.id=null,yn.x=yn.y=0,Bg.style.transform=""};ds.addEventListener("pointerup",kg);ds.addEventListener("pointercancel",kg);function zg(n){let e=ds.getBoundingClientRect(),t=e.width/2,i=n.clientX-(e.left+t),r=n.clientY-(e.top+t),a=Math.hypot(i,r);a>t&&(i*=t/a,r*=t/a),yn.x=i/t,yn.y=-r/t,Bg.style.transform=`translate(${i}px, ${r}px)`}mt(".touch-actions button").forEach(n=>n.addEventListener("pointerdown",e=>{e.preventDefault();let t=n.dataset.action;t==="sprint"?(yn.sprint=!yn.sprint,n.classList.toggle("on",yn.sprint)):Ki(t)}));function Gg(){bt.muted=!bt.muted,bt.muted?kd():E.screen==="play"&&_g();try{localStorage.setItem("oddkin-muted",bt.muted?"1":"0")}catch{}Hg()}function Hg(){let n=K("#mute-btn");n.setAttribute("aria-pressed",String(bt.muted)),n.setAttribute("aria-label",bt.muted?"Unmute sound":"Mute sound")}function ha(){if(!Sn&&!(E.screen!=="play"&&E.creatorMode!=="evolve"))try{localStorage.setItem(Od,JSON.stringify({v:2,lineage:E.lineage,planet:E.planet,name:E.name,genome:E.genome,tier:E.tier,adapt:E.adapt,bones:E.bones,boneGoal:E.boneGoal,health:Math.round(E.health),hunger:Math.round(E.hunger),clock:E.clock,stats:E.stats,journal:[...E.journal],victory:E.victory,keepExploring:E.keepExploring,allies:E.entities.filter(n=>n.ally&&!n.dead).map(n=>n.sp.id)}))}catch{}}function Vg(){try{let n=JSON.parse(localStorage.getItem(Od));return n&&n.v===2&&St[n.planet]?n:null}catch{return null}}function ex(){try{localStorage.removeItem(Od)}catch{}}function Wg(){let n=Vg();K("#continue-btn").classList.toggle("hidden",!n),n&&(K("#continue-label").textContent=`${n.name.toUpperCase()} \xB7 ${St[n.planet].name.toUpperCase()} \xB7 TIER ${n.tier}`)}function gt(n,e=""){let t=K("#toast");t.textContent=n,t.className=`toast show ${e}`,clearTimeout(gt.t),gt.t=setTimeout(()=>t.classList.remove("show"),2600)}function ps(){let n=mg();K("#context-btn").hidden=!n,K("#context-btn span").textContent=n==="lay"?"Lay egg":"Drink";let e=Qi();K("#photo-btn").disabled=!!(Pe.active||Sn);let t=E.target&&rt(E.player.x,E.player.z,E.target.x,E.target.z)<3.8,i=E.hunger<25?"Find food soon":E.health<e*.3?"Return to the nest to heal":n==="drink"?"Fresh water nearby":t&&E.target.type==="bone"?"Collect the glowing bone":t&&E.target.type==="food"&&Dc(E.target.kind)?"Food within reach":"";K("#field-hint").textContent=i,K("#field-hint").hidden=!i,K(".vitals").classList.toggle("critical",E.health<e*.3||E.hunger<25),K("#hud-name").textContent=E.name.toUpperCase(),K("#hud-diet").textContent=jn.diet[E.genome.diet][0].toUpperCase(),K("#hud-tier").textContent=E.victory?"APEX SPECIES":`EVOLUTION ${E.tier} OF ${uo}`,K("#pack-count").textContent=E.entities.filter(s=>s.ally&&!s.dead).length,K("#pack-max").textContent=Rd(),K("#bone-count").textContent=E.bones,K("#bone-goal").textContent=E.boneGoal;let r=Math.min(E.bones,E.boneGoal),a=r>=E.boneGoal;K("#objective-progress").style.width=`${r/E.boneGoal*100}%`,K("#objective-text").textContent=a?"Your DNA is ready \u2014 evolve!":E.victory?"Apex reached. The world is yours to explore.":r===0&&E.tier===0?"Find your first bone":`Gather ${E.boneGoal-r} more evolution bone${E.boneGoal-r===1?"":"s"}`,K("#evolve-btn").classList.toggle("hidden",!a),K(".bones").classList.toggle("ready",a),K("#health-bar").style.width=`${E.health/e*100}%`,K("#health-text").textContent=Math.ceil(E.health),K("#hunger-bar").style.width=`${E.hunger}%`,K("#hunger-text").textContent=Math.ceil(E.hunger),K("#hunger-bar").style.background=E.hunger<25?"var(--coral)":""}var wd="";function tx(){let n=E.target,e=K("#target-card");if(!n){e.classList.add("hidden"),wd="";return}e.classList.remove("hidden");let t=n.type==="creature",i=K("#target-hp");i.classList.toggle("hidden",!t),t&&(i.firstElementChild.style.width=`${Math.max(0,n.hp/n.maxHp)*100}%`);let r=t?`${n.sp.id}:${n.mode}:${n.provoked>0}`:`${n.type}:${n.kind}`;if(r!==wd)if(wd=r,n.type==="bone")K("#target-kind").textContent="ANCIENT REMAINS",K("#target-name").textContent="EVOLUTION BONE",K("#target-mood").textContent="Glowing with old DNA",K("#target-actions").innerHTML="<b>E</b> Collect",e.classList.remove("hostile");else if(n.type==="food"){let a=Dc(n.kind);K("#target-kind").textContent="EDIBLE FIND",K("#target-name").textContent=n.kind==="plant"?"WILD FRUIT":"FRESH MEAT",K("#target-mood").textContent=a?"You can digest this":`Your ${jn.diet[E.genome.diet][0].toLowerCase()} gut can't digest this`,K("#target-actions").innerHTML=a?"<b>E</b> Eat":"",e.classList.toggle("hostile",!a)}else{let a=hs[n.sp.temper],s=n.mode==="chase"||a.hostile&&n.provoked>0;K("#target-kind").textContent=`${a.label} \xB7 ${jn.diet[n.sp.genome.diet][0].toUpperCase()}`,K("#target-name").textContent=n.sp.name.toUpperCase(),K("#target-mood").textContent=s?"Hostile \u2014 it will attack!":n.mode==="flee"?"Fleeing":Cc[n.mode]||a.mood,K("#target-actions").innerHTML="<b>F</b> Call <b>SPACE</b> Bite",e.classList.toggle("hostile",s)}}var Xg=K("#radar"),Dt=Xg.getContext("2d");function nx(){let n=Xg.width,e=n/2,t=uy();Dt.clearRect(0,0,n,n),Dt.save(),Dt.beginPath(),Dt.arc(e,e,e-2,0,ke),Dt.clip(),Dt.strokeStyle="rgba(255,255,255,.12)",Dt.lineWidth=2;for(let s of[.33,.66])Dt.beginPath(),Dt.arc(e,e,(e-2)*s,0,ke),Dt.stroke();let i=Math.cos(Me.yaw),r=Math.sin(Me.yaw),a=(s,o,c,l)=>{let h=s-E.player.x,u=o-E.player.z,p=h*i-u*r,d=h*r+u*i,v=p/t*(e-10),f=d/t*(e-10),b=Math.hypot(v,f);if(b>e-10){if(c!=="#e7ff70")return;v*=(e-10)/b,f*=(e-10)/b,l*=.7}Dt.fillStyle=c,Dt.beginPath(),Dt.arc(e+v,e+f,l,0,ke),Dt.fill()};a(0,0,"rgba(213,241,100,.35)",la/t*(e-10));for(let s of E.entities)s.type==="bone"&&!s.taken?a(s.x,s.z,"#e7ff70",7):s.type==="food"&&!s.taken&&Dc(s.kind)?a(s.x,s.z,"rgba(255,255,255,.55)",3.5):s.type==="creature"&&!s.dead&&a(s.x,s.z,s.ally?"#7fffc4":s.sp.temper==="predator"?"#ff7058":s.sp.temper==="territorial"?"#f1bd54":"#cfe7ff",6);Dt.restore(),Dt.fillStyle="#fff",Dt.beginPath(),Dt.moveTo(e,e-12),Dt.lineTo(e-8,e+8),Dt.lineTo(e+8,e+8),Dt.closePath(),Dt.fill()}function xo(n,e,t=.5){return tr.some(i=>Math.hypot(n-i.x,e-i.z)<i.r+t)}var Ed=0,sg=0,lo=0,Td=0,Ad=0;function Dd(n,e){if(Sn)return;!we.userData.clip&&n>1&&pn(we,"hurt");let t=Math.max(1,n*Math.pow(.75,E.adapt.thorn));E.health=Math.max(0,E.health-t),K("#vignette").classList.add("hurt"),clearTimeout(sg),sg=setTimeout(()=>K("#vignette").classList.remove("hurt"),220),E.health<=0&&(Sn={message:e,remaining:Ii.fall},pn(we,"fall"),Pr(),So())}function ix(n){Sn=null,we.userData.clip=null,we.position.set(0,Le(0,0),0),Di(we,we.userData.lastTime,0);let e=Math.floor(E.bones/2);E.bones-=e,E.health=Qi()*.6,E.hunger=Math.max(E.hunger,55),E.player.x=E.player.z=0,je?.place(0,0),Me.velocity.set(0,0,0),Pr();for(let t of E.entities)t.type==="creature"&&t.mode==="chase"&&(t.mode="wander",t.provoked=0);Li.hurt(),gt(`${n} You woke at the nest${e?` and dropped ${e} bone${e>1?"s":""}`:""}.`,"bad"),ps()}function Nd(n){let e=St[E.planet];E.screen==="play"&&!E.paused&&(E.clock+=n);let t=E.clock/po%1,i=Math.sin(t*ke),r=ot(i+.3,-.1,.4)*e.dayLight;We.day=r;let a=new be(e.nightSky),s=new be(e.sky);En.background.copy(a).lerp(s,Math.min(1,r)),En.fog.color.copy(new be(e.nightFog)).lerp(new be(e.fog),Math.min(1,r)),We.hemi&&Dy(e,t,i,r),ng.position.copy(Nt.position),ng.material.opacity=st(1-r*1.6,0,1),wr&&(wr.material.opacity=.2+(1-r)*.3);let o=Math.floor(E.clock/po)+1,c=r>.8?"DAY":r<.2?"NIGHT":Math.cos(t*ke)>0?"DAWN":"DUSK",l=`DAY ${o} \xB7 ${c}${r<.2?" \xB7 PREDATORS PROWL":""}`;l!==Nd.last&&(K("#clock-label").textContent=l,Nd.last=l);let h=r<.35||E.adapt.senses>0;for(let u of E.entities)u.type==="bone"&&u.mesh.userData.beam&&(u.mesh.userData.beam.visible=h&&!u.taken)}function qg(n,e){if(!je)return null;let t=Me.velocity,i=we.userData;try{je.move(n,t.x,t.z,e,Rr())}catch(r){console.warn("Oddkin: using simple movement.",r);for(let a of je.items)a.model.visible=!1;return je=null,i.aloft=i.floor=void 0,i.clip=null,null}return wg(n),E.player.x=je.x,E.player.z=je.z,t.set(je.vx,0,je.vz),je.tookOff&&pn(we,"jump"),je.airborne&&!i.clip&&pn(we,"jump"),i.clip?.name==="jump"&&(i.clip.real=!0,i.clip.flight=je.airborne?je.flight:null),i.aloft=je.airborne?st((je.y-je.floor)/1.6,0,1):0,i.floor=je.onLand?void 0:je.floor,je.edge||Math.hypot(je.x,je.z)>=Tr-.5}function rx(n){let e=.45*Rr(),t=E.player.x+Me.velocity.x*n,i=E.player.z+Me.velocity.z*n;return Math.hypot(t,E.player.z)<Tr&&!xo(t,E.player.z,e)?E.player.x=t:Me.velocity.x=0,Math.hypot(E.player.x,i)<Tr&&!xo(E.player.x,i,e)?E.player.z=i:Me.velocity.z=0,Math.hypot(t,i)>=Tr-.5}function ax(n,e){let t=["lay","drink"].includes(we.userData.clip?.name);t&&Me.velocity.set(0,0,0);let i=Pe.active||t,r=i?0:(bn.KeyD||bn.ArrowRight?1:0)-(bn.KeyA||bn.ArrowLeft?1:0)+yn.x,a=i?0:(bn.KeyW||bn.ArrowUp?1:0)-(bn.KeyS||bn.ArrowDown?1:0)+yn.y,s=Math.min(1,Math.hypot(r,a)),o=new F(-Math.sin(Me.yaw),0,-Math.cos(Me.yaw)),c=new F(-o.z,0,o.x),l=new F().addScaledVector(o,a).addScaledVector(c,r);l.lengthSq()>0&&l.normalize().multiplyScalar(s);let h=(bn.ShiftLeft||bn.ShiftRight||yn.sprint)&&s>.1,u=_o(),p=(h?9.2:5.4)*(1+E.adapt.fleet*.18)*(.84+u.speed*.03);Me.velocity.lerp(l.multiplyScalar(p),1-Math.exp(-(s>0?11:8)*n)),Me.velocity.length()<.035&&Me.velocity.set(0,0,0),(qg(n,p)??rx(n))&&s>0&&lo<=0&&(gt("The wilds end here \u2014 turn back."),lo=3);let v=Me.velocity.length();if(v>.2){let S=Math.atan2(-Me.velocity.x,-Me.velocity.z);we.rotation.y+=Ar(we.rotation.y,S)*(1-Math.exp(-13*n))}else if(Pe.active&&Pe.target){let S=Math.atan2(-(Pe.target.x-E.player.x),-(Pe.target.z-E.player.z));we.rotation.y+=Ar(we.rotation.y,S)*(1-Math.exp(-8*n))}let f=Math.min(h?1.7:1,v/5.4);Me.lunge=Math.max(0,Me.lunge-n*4),Me.attackCd=Math.max(0,Me.attackCd-n);let b=Math.sin(Me.lunge*Math.PI)*.6;we.position.set(E.player.x-Math.sin(we.rotation.y)*b,je?je.y:Le(E.player.x,E.player.z),E.player.z-Math.cos(we.rotation.y)*b);let m=we.userData;m.hungry=1-ot(E.hunger,5,32),m.watch=E.target?.mesh?.position,m.mood=E.target?.mode==="chase"?"flee":E.target?"approach":"",Di(we,e,f,0,!0);let g=St[E.planet],_=(s>0?h?.72:.38:.19)*g.hunger*Math.pow(.75,E.adapt.gut);E.hunger=Math.max(0,E.hunger-n*_),E.hunger===0&&Dd(n*4,"Hunger got the better of you.");let M=Math.hypot(E.player.x,E.player.z)<la;M?E.health=Math.min(Qi(),E.health+n*8):E.hunger>60&&(E.health=Math.min(Qi(),E.health+n*.6)),lo-=n;for(let S of fs)we.userData.air<.12&&On(E.player.x,E.player.z,S.pool)<0&&(Dd(n*16,"The lava was too much."),Math.random()<n*20&&Yn.burst(E.player.x,we.position.y+.3,E.player.z,16753216,2,1.5,2),lo<=0&&(gt("Too hot! Get out of the lava!","bad"),lo=2.5));return{sprinting:h,atNest:M}}function sx(n,e){let t=Bn(241+E.planet),i=[],r=[];for(let S of n.children){if(!S.isInstancedMesh||!["bloom","trunk","stalk","cactus"].includes(S.name))continue;let y=S.instanceMatrix.array;for(let w=0;w<y.length;w+=16){let P=y[w+12],R=y[w+13],T=y[w+14];S.name==="bloom"?i.push({x:P,y:R,z:T}):Math.hypot(P,T)<78&&r.push({x:P,y:R,z:T})}}function a(S,y,w){let P=new Mi(S,y,w);return P.instanceMatrix.setUsage(Za),P.frustumCulled=!1,P.userData.dispose=P.userData.ownMaterial=!0,n.add(P),P}let s=a(Ie("wings",()=>new Dn(1)),new tn({color:e.glow?9633784:16767602}),Math.min(i.length,42)*2),o=a(Ie("lightQuad",()=>new ri(1,1)),new tn({color:2694177,transparent:!0,opacity:.62,depthWrite:!1,map:bg(),polygonOffset:!0,polygonOffsetFactor:-1}),384);o.count=0;let c=[],l=new Be,h=new Yt,u=new F(0,0,1),p=new F,d=new F,v=new F,f=0,b=3,m=0,g=0;function _(S){if(!S?.visible||S.userData.air>.08)return;let{x:y,z:w}=S.position;if(rt(y,w,E.player.x,E.player.z)>25)return;let P=S.userData,R=S.scale.x;if(!P.print){P.print={x:y,z:w,side:1};return}let T=P.print,O=rt(y,w,T.x,T.z);if(O<Math.max(.38,R*.84)||(T.x=y,T.z=w,O>4||Cr.some(C=>On(y,w,C)<.2)))return;T.side*=-1;let x=S.rotation.y,D=y+Math.cos(x)*R*.39*T.side,N=w-Math.sin(x)*R*.39*T.side;d.set(Le(D-.2,N)-Le(D+.2,N),.4,Le(D,N-.2)-Le(D,N+.2)).normalize(),h.setFromUnitVectors(u,d),c[f]={x:D,y:Le(D,N)+.036,z:N,q:h.clone(),a:x,s:R,born:m},f=(f+1)%128}function M(){if(E.entities.filter(O=>O.type==="food"&&!O.taken).length>=50)return;let S=r.filter(O=>rt(O.x,O.z,E.player.x,E.player.z)<29);if(!S.length)return;let y=wn(t,S),w=t()*ke,P=y.x+Math.sin(w)*1.9,R=y.z+Math.cos(w)*1.9;if(xo(P,R,.18)||Cr.some(O=>On(P,R,O)<.4))return;let T=oa("food",P,R,"plant");T.drop={tree:y,t:0,height:Math.max(1.8,y.y-Le(P,R)+1.2)}}return S=>{m+=S,m>=g&&(hx(),g=m+.25),m>b&&(M(),b=m+8+t()*7),_(we);for(let y of E.entities)y.type==="creature"&&!y.dead&&(_(y.mesh),y.calf&&_(y.calf));o.count=0;for(let y of c){let w=1-ot(m-y.born,8,19);if(!w)continue;let P=y.s*w;for(let R=-1;R<=1;R++){let T=R===0?0:-.19;p.set(y.x+P*(R*.12*Math.cos(y.a)+T*Math.sin(y.a)),y.y,y.z+P*(T*Math.cos(y.a)-R*.12*Math.sin(y.a))),v.setScalar(P*(R===0?.64:.33)),o.setMatrixAt(o.count++,l.compose(p,y.q,v))}}o.instanceMatrix.needsUpdate=!0;for(let y=0;y<s.count/2;y++){let w=i[y],P=m+y*7,R=.27+.64*Math.sin(P*.7)**4,T=w.x+R*Math.cos(P*2.3),O=w.z+R*Math.sin(P*2.3),x=w.y+.34+.19*Math.sin(P*3.2);for(let D=0;D<2;D++){let N=D*2-1;l.makeRotationZ(N*(.6+.59*Math.sin(P*29))),l.scale(v.set(.093,.025,.064)).setPosition(T+N*.064,x,O),s.setMatrixAt(2*y+D,l)}}s.instanceMatrix.needsUpdate=!0}}function ox(n,e){let t=n.drop;t.t+=e;let i=Math.min(1,t.t/.82),r=Le(n.x,n.z)+.35,a=i<.7?t.height*(1-(i/.7)**2):.34*Math.sin((i-.7)/.3*Math.PI);n.mesh.position.set(Ft(t.tree.x,n.x,.36+.64*i),r+a,Ft(t.tree.z,n.z,.36+.64*i)),i===1&&(n.drop=null)}var Cc={travel:"Moving with the herd",graze:"Grazing",drink:"Drinking at the shore",groom:"Grooming",sleep:"Sleeping",stalk:"Stalking prey",escape:"Escaping a predator",guard:"Shielding a calf",retreat:"Backing away from a guarding adult",rest:"Resting"};function lx(n,e){var r;if(e>14||!Cc[n.mode])return;let t=(r=E.stats).observations??(r.observations={}),i=n.sp.id;t[i]??(t[i]=[]),t[i].includes(n.mode)||t[i].push(n.mode)}function cx(n){let e=E.stats.observations?.[n.id];if(!Array.isArray(e))return"";let t=Object.keys(Cc).filter(i=>e.includes(i)).map(i=>Cc[i]);return t.length?"<p>Observed \xB7 "+t.join(" \xB7 ")+"</p>":""}function hx(){let n=E.clock,e=E.entities.filter(ca),t=e.filter(i=>i.sp.temper==="predator");for(let i of e){i.danger=null,i.prey=null;let r=i.herd;if(!r||r.until>n||We.day<.35)continue;r.leg++;let a=!St[E.planet].lava&&r.leg%3===1,s=r.bearing+r.leg*2.4;if(a){let o=Lc(Un[2],s)+.55;r.x=Un[0]+Math.cos(s)*o,r.z=Un[1]+Math.sin(s)*o}else{let o=24+18*Math.sin(s*1.7)**2;r.x=Math.cos(s)*o,r.z=Math.sin(s)*o}r.water=a,r.until=n+12+rt(i.x,i.z,r.x,r.z)/(i.sp.speed*.64)}for(let i of t){if(n<i.cooldown||i.mode==="chase"||i.mode==="listen"||i.provoked>0)continue;let r=We.day<.35?24:17;for(let s of e){if(!s.herd||Math.hypot(s.x,s.z)<la+3||s.mode==="listen")continue;let o=rt(s.x,s.z,i.x,i.z);o<r&&(r=o,i.prey=s)}if(!i.prey)continue;let a=e.find(s=>s.herd===i.prey.herd&&s.calf&&s.mode==="guard"&&rt(s.x,s.z,i.x,i.z)<5.5);if(a){i.retreatAngle=Math.atan2(i.x-a.x,i.z-a.z),i.cooldown=n+9,i.prey=null;continue}if(r<9)for(let s of e)s.herd===i.prey.herd&&rt(s.x,s.z,i.x,i.z)<12&&(s.danger=i)}}function ux(n,e){let t=E.clock,i=n.herd,r=n.sp.speed;n.watch=null;let a=(s,o)=>(n.watch=s,[Math.atan2(s.x-n.x,s.z-n.z),r*o]);if(t<n.cooldown-5)return n.mode="retreat",[n.retreatAngle,.72*r];if(n.danger&&ca(n.danger)){if(n.calf){n.mode="guard";let{x:o,z:c}=n.calf.position,l=Math.atan2(n.danger.x-o,n.danger.z-c),h={x:o+2*Math.sin(l),z:c+2*Math.cos(l)};return rt(h.x,h.z,n.x,n.z)>.5?a(h,.88):a(n.danger,0)}n.mode="escape";let[s]=a(n.danger,0);return[s+Math.PI,1.05*r]}if(n.prey&&ca(n.prey)){n.mode="stalk";let s=rt(n.x,n.z,n.prey.x,n.prey.z);return a(n.prey,s<3.5?0:s<8?.66:.29)}if(i&&i.leg>0&&!e){let s;if(i.water){let o=i.bearing+i.leg*2.4+n.slot*.27,c=Lc(Un[2],o)+.6;s={x:Un[0]+c*Math.cos(o),z:Un[1]+c*Math.sin(o)}}else s={x:i.x+n.slot*2.1,z:i.z+Math.abs(n.slot)*1.6};if(rt(n.x,n.z,s.x,s.z)>.65)return n.mode="travel",a(s,.69);if(i.water&&On(n.x,n.z,Un)<1.45)return n.mode="drink",a({x:Un[0],z:Un[1]},0)}if(t>=n.nextRest){let s=n.sp.genome.diet!==2;n.restMode=e&&i?"sleep":Math.random()<.33?"groom":s?"graze":"rest",n.nextRest=t+4+Math.random()*5,n.restUntil=t+2.5+Math.random()*2,n.wanderAngle=Math.random()*ke}return t<n.restUntil||e&&i?(n.mode=e&&i?"sleep":n.restMode,[null,0]):[!i&&rt(n.x,n.z,n.homeX,n.homeZ)>8?Math.atan2(n.homeX-n.x,n.homeZ-n.z):n.wanderAngle,.27*r]}function dx(n,e,t){let i=n.mesh.userData,r=n.mode,a=1-Math.exp(-7*t);for(let c of["sleep","groom","graze","stalk","drink"])i[c]=Ft(i[c]||0,+(r===c),a);let s=i.graze+i.drink,o=.5+.5*Math.sin(e*4+n.offset);i.torso.position.y-=.4*i.sleep+.18*i.stalk+.24*s,i.torso.rotation.x-=.22*i.sleep+.12*i.stalk+(.31+.12*o)*s,i.face.rotation.x-=.22*i.sleep+.36*s,i.face.rotation.y+=i.groom*(.75+.27*Math.sin(e*5)),i.face.rotation.z+=i.groom*.43+i.sleep*.28,i.jaw.position.y-=.055*s*o;for(let c of i.eyes)c.scale.y*=1-.97*i.sleep;for(let c of i.arms)c.rotation.x+=i.groom*(1.14+.23*Math.sin(e*5))}function og(n,e,t){let i=n.calf;if(!i)return;if(n.dead){let u=E.entities.find(p=>p.herd===n.herd&&ca(p)&&!p.calf);u?u.calf=i:ht.remove(i),n.calf=null;return}if(i.visible=n.mesh.visible,!i.visible)return;let r=i.position,a=n.mode==="guard"&&n.danger?Math.atan2(n.danger.x-n.x,n.danger.z-n.z):n.angle,s=n.x-1.8*Math.sin(a)+.62*Math.cos(a),o=n.z-1.8*Math.cos(a)-.62*Math.sin(a),c=rt(r.x,r.z,s,o),l=Math.min(c,e*n.sp.speed*1.3),h=Math.atan2(s-r.x,o-r.z);if(c>.18){i.rotation.y+=Ar(i.rotation.y,h+Math.PI)*(1-Math.exp(-9*e));let u=r.x+l*Math.sin(h),p=r.z+l*Math.cos(h);!fs.some(d=>On(u,p,d.pool)<.3)&&Math.hypot(u,p)<Tr&&r.set(u,Le(u,p),p)}c>7&&r.copy(n.mesh.position),i.userData.watch=n,Di(i,t,Math.min(1.35,c*2),n.offset,!0)}function px(n,e,t){let i=E.player.x,r=E.player.z,a=We.day<.35,s=[],o=null,c=5.2,l=null,h=12;for(let u of E.entities){if(u.type==="bone"||u.type==="food"){if(u.taken)continue;if(u.drop){ox(u,n);continue}u.mesh.rotation.y+=n*(u.type==="bone"?1:.55),u.mesh.position.y=Le(u.x,u.z)+(u.type==="bone"?.6:.35)+Math.sin(e*2+u.phase)*(u.type==="bone"?.15:.06);let M=rt(u.x,u.z,i,r);M<c&&(c=M,o=u);continue}if(u.calf&&u.dead&&og(u,n,e),u.dead){u.dying>0&&(u.dying-=n,Di(u.mesh,e,0,u.offset,!0),u.mesh.scale.setScalar(u.sp.size*Math.max(.01,ot(u.dying,0,.42))),u.dying<=0&&(u.mesh.visible=!1,ht.remove(u.mesh)));continue}u.cd=Math.max(0,u.cd-n),u.callCd=Math.max(0,u.callCd-n),u.provoked=Math.max(0,u.provoked-n),u.pop=Math.max(0,u.pop-n*5);let p=i-u.x,d=r-u.z,v=Math.hypot(p,d),f=Math.atan2(p,d),b=u.sp,m=b.temper,g=null,_=0;if(!u.mesh.visible&&v<90&&(u.mesh.visible=!0),v>95){u.mesh.visible=!1,u.calf&&(u.calf.visible=!1);continue}if(u.watch=null,u.ally){s.push(u);let M=u.foe&&!u.foe.dead&&rt(u.foe.x,u.foe.z,i,r)<16?u.foe:null;if(M){let S=rt(M.x,M.z,u.x,u.z);g=Math.atan2(M.x-u.x,M.z-u.z),_=S>1.8+M.sp.size?b.speed*1.5:0,S<2.2+M.sp.size&&u.cd<=0&&(u.cd=1.1,u.pop=1,pn(u.mesh,"bite"),Pg(M,2+E.adapt.fang*2+Math.round(b.attack*.3),!1))}else{let S=s.length*1.3,y=i+Math.sin(we.rotation.y+2.4+S)*3.2,w=r+Math.cos(we.rotation.y+2.4+S)*3.2,P=rt(y,w,u.x,u.z);P>1&&(g=Math.atan2(y-u.x,w-u.z),_=Math.min(b.speed*1.8,P*1.6)),v>40&&(u.x=i+(Math.random()-.5)*4,u.z=r+(Math.random()-.5)*4)}}else if(u.mode==="listen")g=null,u.angle+=Ar(u.angle,f)*(1-Math.exp(-6*n));else{let M="wander";if(m==="predator"){let S=(10+E.tier*1.5)*(a?1.5:1)*(t.sprinting?1.2:1);(v<S||u.provoked>0&&v<30)&&!t.atNest&&(M="chase")}else if(m==="territorial")(rt(i,r,u.homeX,u.homeZ)<7||u.provoked>0)&&!t.atNest&&v<20&&(M="chase");else if(m==="timid"){let S=(t.sprinting?10:6)+(E.genome.diet===2?3:0);(v<S||u.provoked>0)&&(M="flee")}else m==="curious"&&(u.provoked>0?M="flee":v<12&&v>3.4?M="approach":v<=3.4&&(M="idle"));M==="chase"&&rt(u.x,u.z,0,0)<la+1.5&&(M="wander"),u.mode=M,M==="chase"?(g=f,_=v>1.8+b.size?b.speed*(1+E.tier*.06)*(a?1.1:1):0,v<2.3+b.size*.8&&u.cd<=0&&(u.cd=1.25,pn(u.mesh,"bite"),Li.hurt(),Dd(b.attack*(1+E.tier*.12),`${b.name} knocked you out!`),Yn.burst(i,we.position.y+1.4,r,16740440,8,3,2)),(!l||v<h)&&(l=u,h=v)):M==="flee"?(g=f+Math.PI,_=b.speed):M==="approach"?(g=f,_=b.speed*.5):M==="wander"&&([g,_]=ux(u,a),u.detour>0&&_>0&&(u.detour-=n,g=u.avoidAngle))}if(g!=null&&(u.angle+=Ar(u.angle,g)*(1-Math.exp(-5*n))),_>0){let M=u.x+Math.sin(u.angle)*_*n,S=u.z+Math.cos(u.angle)*_*n;xo(M,S,.4*b.size)||Math.hypot(M,S)>Tr-1||fs.some(w=>rt(M,S,w.x,w.z)<w.r+1)?(u.angle+=1.4,u.avoidAngle=u.angle,u.detour=.68):(u.x=M,u.z=S)}u.stride=Ft(u.stride,Math.min(1.2,_/4),1-Math.exp(-8*n)),u.mesh.position.set(u.x,Le(u.x,u.z),u.z),u.mesh.rotation.y=u.angle+Math.PI,u.mesh.scale.setScalar(b.size*(1+u.pop*.12)),u.mesh.userData.watch=u.foe||u.watch||E.player,u.mesh.userData.mood=u.foe||u.mode==="stalk"?"chase":u.mode==="escape"?"flee":u.mode,Di(u.mesh,e,u.stride,u.offset,!0),dx(u,e+u.offset,n),og(u,n,e),v<45&&je?.nudge(u.x,u.z,.55*b.size),lx(u,v),!u.ally&&v<c&&(c=v,o=u)}for(let u of s)(!u.foe||u.foe.dead)&&(u.foe=l||(E.target&&E.target.type==="creature"&&E.target.provoked>0&&!E.target.ally?E.target:null));E.target=o}function fx(){for(let n of E.entities)n.type!=="creature"||n.dead||E.journal.has(n.sp.id)||rt(n.x,n.z,E.player.x,E.player.z)<14&&(E.journal.add(n.sp.id),Li.discover(),gt(`New species logged: ${n.sp.name} (${hs[n.sp.temper].label.toLowerCase()})`,n.sp.temper==="predator"?"bad":""))}function mx(n){if(Ad-=n,Ad>0)return;Ad=15;let e=Math.random;E.entities=E.entities.filter(a=>(a.type==="bone"||a.type==="food")&&a.taken?(ht.remove(a.mesh),!1):!(a.type==="creature"&&a.dead&&a.dying<=0));let t=()=>{for(let a=0;a<20;a++){let s=vo(e,10,78,6);if(rt(s.x,s.z,E.player.x,E.player.z)>25)return s}return vo(e,10,78,6)},i=a=>E.entities.filter(s=>s.type===a&&!s.taken).length;for(;i("bone")<8;){let a=t();oa("bone",a.x,a.z)}if(i("food")<30)for(let a=0;a<6;a++){let s=t();oa("food",s.x,s.z,e()>.65?"meat":"plant")}E.entities.filter(a=>a.type==="creature"&&!a.dead&&!a.ally).length<22&&Ec(wn(e,E.species),e,30)}function gx(n,e){if(E.screen!=="play"||E.paused||!we)return;if(Sn){je&&(Me.velocity.multiplyScalar(Math.exp(-8*n)),qg(n,5.4)!==null&&we.position.set(je.x,je.y,je.z)),Di(we,e,0),Sn.remaining-=n,Sn.remaining<=0&&ix(Sn.message);return}E.stats.time+=n;let t=ax(n,e);Sn||(yy(n,e),zd?.(n),px(n,e,t),fx(),mx(n),Qy(n),tx(),Ed-=n,Ed<=0&&(Ed=.1,nx(),ps()),Td-=n,Td<=0&&(Td=10,ha()))}var jg=[{label:"Light",ratio:1,shadow:512},{label:"Balanced",ratio:1.35,shadow:1024},{label:"High",ratio:1.75,shadow:2048}],Xd={quality:"auto",level:1,elapsed:0,frames:0,fast:0};function Ud(n){let e=Xd,t=jg[n];e.level=n,e.frames=e.elapsed=e.fast=0,Fn.setPixelRatio(Math.min(devicePixelRatio,t.ratio)),Fn.setSize(innerWidth,innerHeight,!1),We.shadowSize=t.shadow;let i=We.sun?.shadow;i&&i.mapSize.x!==t.shadow&&(i.map?.dispose(),i.map=null,i.mapSize.set(t.shadow,t.shadow));for(let r of mt("[data-quality-status]"))r.textContent=t.label}function vx(n){let e=Xd;if(e.quality!=="auto"||document.hidden||E.paused||E.screen!=="play"||n<=0||(e.frames++,e.elapsed+=n,e.elapsed<3))return;let t=e.frames/e.elapsed;e.frames=e.elapsed=0,e.fast=t>54?e.fast+1:0,t<32&&e.level>0?Ud(e.level-1):e.fast>=4&&e.level<2&&Ud(e.level+1)}function lg(n){Xd.quality=n;for(let t of mt("[data-quality]"))t.value=n;let e=innerWidth<800||navigator.hardwareConcurrency<=4?0:1;Ud(n==="auto"?e:Number(n));try{localStorage.setItem("oddkin-display",n)}catch{}}var Bt={active:!1,grid:!0,saved:null};function Rc(n){n===Bt.active||E.screen!=="play"||n&&(E.paused||Sn||Pe.active)||(Bt.active=n,E.paused=n,So(),document.body.classList.toggle("photographing",n),K("#play-screen").inert=n,K("#photo-tools").classList.toggle("hidden",!n),K("#photo-grid").classList.toggle("hidden",!n||!Bt.grid),n?(Bt.saved={yaw:Me.yaw,pitch:Me.pitch,distance:Me.distance},K("#photo-distance").value=Me.distance,K("#photo-status").textContent="Drag to orbit \xB7 Arrows to fine-tune",K("#photo-exit").focus()):(Object.assign(Me,Bt.saved),K("#photo-btn").focus({preventScroll:!0})))}function yx(){if(!Bt.active)return;let n=K("#photo-status");try{Fn.render(En,Nt),vn.toBlob(e=>{if(!e){n.textContent="Capture unavailable. Try again.";return}let t=URL.createObjectURL(e),i=document.createElement("a");i.download="Oddkin-"+St[E.planet].name+"-"+Date.now()+".png",i.href=t,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(t),3e4),n.textContent="PNG requested \xB7 "+vn.width+" \xD7 "+vn.height},"image/png")}catch{n.textContent="This browser could not capture the scene."}}function xx(n){if(n.code==="Escape"||n.code==="KeyP"){n.preventDefault(),Rc(!1);return}if(!(n.target instanceof HTMLInputElement)){if(n.code==="ArrowLeft")Me.yaw+=.065;else if(n.code==="ArrowRight")Me.yaw-=.065;else if(n.code==="ArrowUp")Me.pitch=st(Me.pitch+.04,-.12,1.35);else if(n.code==="ArrowDown")Me.pitch=st(Me.pitch-.04,-.12,1.35);else return;n.preventDefault()}}function _x(){for(let e of mt("[data-quality]"))e.innerHTML='<option value="auto">Auto</option>'+jg.map((t,i)=>'<option value="'+i+'">'+t.label+"</option>").join(""),e.onchange=()=>lg(e.value);let n;try{n=localStorage.getItem("oddkin-display")}catch{}lg(["0","1","2"].includes(n)?n:"auto"),K("#photo-btn").onclick=()=>Rc(!0),K("#photo-exit").onclick=()=>Rc(!1),K("#photo-save").onclick=yx,K("#photo-distance").oninput=e=>{Me.distance=Number(e.target.value)},K("#photo-reset").onclick=()=>{Object.assign(Me,Bt.saved),K("#photo-distance").value=Me.distance},K("#photo-thirds").onclick=e=>{Bt.grid=!Bt.grid,e.currentTarget.setAttribute("aria-pressed",String(Bt.grid)),K("#photo-grid").classList.toggle("hidden",!Bt.grid)},K("#view-angle").onchange=e=>{let t=e.target.value;if(t==="free"){ie.fixed=!1;return}ie.fixed=!0,ie.yaw={front:Math.PI,side:Math.PI/2,back:0,above:Math.PI+.45}[t],ie.pitch=t==="above"?.94:.04,ie.zoomTarget=7},K("#planet-list").onkeydown=e=>{let t={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.code];if(!t)return;e.preventDefault();let i=(E.planet+t+St.length)%St.length;gg(i),mt(".planet-option")[i].focus()}}function cg(n,e){let t=e.x-n.x,i=e.z-n.z,r=e.y-n.y,a=Math.hypot(t,i);if(a<.01)return 1;let s=1;for(let o of tr){let c=o.x-n.x,l=o.z-n.z,h=o.r+.36,u=(c*t+l*i)/a;if(u<0||u>a+h)continue;let p=(c*i-l*t)/a;if(Math.abs(p)>h)continue;let d=(u-Math.sqrt(h*h-p*p))/a;d>=s||d<0||n.y+r*d<o.top+.32&&(s=d)}for(let o=1;o<=12;o++){let c=o/12;if(c>s)break;if(n.y+r*c<Le(n.x+t*c,n.z+i*c)+.38){s=(o-1)/12;break}}return st(s,Math.min(1,2.3/Math.hypot(t,r,i)),1)}var Ri=new F,Sr=new F;function Mx(n){let{x:e,z:t}=E.player,i=Le(e,t);Me.lift=Ft(Me.lift||0,je?je.y-i:0,1-Math.exp(-5*n)),Ri.set(e,i+Me.lift+1.45*Rr()+.2,t),Bt.active||Ri.addScaledVector(Me.velocity,.15);let r=Me.distance*(.9+Rr()*.12),a=Math.cos(Me.pitch)*r;Sr.set(Ri.x+Math.sin(Me.yaw)*a,Ri.y+Math.sin(Me.pitch)*r,Ri.z+Math.cos(Me.yaw)*a),Sr.y=Math.max(Sr.y,Le(Sr.x,Sr.z)+.55),Sr.lerp(Ri,1-cg(Ri,Sr)),Nt.position.lerp(Sr,1-Math.exp(-10*n)),Nt.position.lerp(Ri,1-cg(Ri,Nt.position)),Nt.position.y=Math.max(Nt.position.y,Le(Nt.position.x,Nt.position.z)+.45),Nt.lookAt(Ri)}var hg=performance.now(),Yg=0;function $g(n){requestAnimationFrame($g),Yg++;let e=Math.min((n-hg)/1e3,.05);hg=n,vx(e);let t=n/1e3;Nd(e),Mg?.(e),gx(e,t),E.paused||Yn.update(e),E.screen==="play"&&we?Mx(e):(we&&E.screen==="planet"&&Di(we,t,0),E.screen==="creator"?(Nt.position.set(0,3.6,9),Nt.lookAt(0,3.3,-8)):(Nt.position.set(Math.sin(t*.08)*18,10,Math.cos(t*.08)*18),Nt.lookAt(0,1.5,0))),We.drawLighting?.(),Fn.render(En,Nt),Ay(t)}addEventListener("resize",()=>{Nt.aspect=innerWidth/innerHeight,Nt.updateProjectionMatrix(),Fn.setSize(innerWidth,innerHeight,!1)});Fn.setSize(innerWidth,innerHeight,!1);location.hash==="#debug"&&(window.oddkin={state:E,call:Pe,interact:Ki,openEvolution:Hd,applyEvolution:Rg,startCall:Lg,callPress:Ng,inZone:Dg,ADAPTATIONS:os,frames:()=>Yg,motion:Me,body:()=>je,obstacles:()=>tr,player:()=>we,terrainHeight:Le,breakBody:()=>{je.move=()=>{throw new Error("test")}}});Ty();by();_x();bo(!1);requestAnimationFrame($g);})();
/**
 * @license
 * Copyright 2010-2026 Three.js Authors
 * SPDX-License-Identifier: MIT
 */
