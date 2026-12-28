(()=>{var Fp=0,Ah=1,Bp=2;var Wr=1,kp=2,Ba=3,ka=0,ln=1,Mi=2,bi=0,Xr=1,qs=2,Ch=3,Rh=4,zp=5;var za=100,Gp=101,Hp=102,Vp=103,Wp=104,Xp=200,qp=201,jp=202,Yp=203,$p=204,Zp=205,Jp=206,Kp=207,Qp=208,ef=209,tf=210,nf=211,rf=212,af=213,sf=214,Ph=0,Ih=1,Lh=2,Dl=3,Dh=4,Nh=5,Uh=6,Oh=7,of=0,lf=1,cf=2,ii=0,Fh=1,Bh=2,kh=3,Ga=4,zh=5,Gh=6,Hh=7;var Vh=300,Ha=301,qr=302,Nl=303,Ul=304,js=306,Fr=1e3,ur=1001,Jo=1002,Bn=1003,hf=1004;var Ys=1005;var Ct=1006,Ol=1007;var ri=1008;var Ln=1009,Wh=1010,Xh=1011,Va=1012,Fl=1013,Yi=1014,zn=1015,Si=1016,Bl=1017,kl=1018,Wa=1020,qh=35902,jh=35899,uf=1021,df=1022,ai=1023,xr=1026,jr=1027,Xa=1028,zl=1029,Yr=1030,Yh=1031;var $h=1033,Gl=33776,Hl=33777,Vl=33778,Wl=33779,Zh=35840,Jh=35841,Kh=35842,Qh=35843,eu=36196,tu=37492,nu=37496,iu=37488,ru=37489,Xl=37490,au=37491,su=37808,ou=37809,lu=37810,cu=37811,hu=37812,uu=37813,du=37814,pu=37815,fu=37816,mu=37817,gu=37818,vu=37819,yu=37820,xu=37821,_u=36492,Mu=36494,bu=36495,Su=36283,wu=36284,ql=36285,Eu=36286;var bs=2300,Ko=2301,Zo=2302,dh=2303,ph=2400,fh=2401,mh=2402;var Tu=0,pf=1,$r="",sn="srgb",Ss="srgb-linear",ws="linear",ht="srgb";var Ur=7680;var ff=512,mf=513,gf=514,jl=515,vf=516,yf=517,Yl=518,xf=519,gh=35044,qa=35048;var Au="300 es",Gi=2e3,Aa=2001;function Gg(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function Es(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function _f(){let n=Es("canvas");return n.style.display="block",n}var tp={},Ca=null;function Cu(...n){let e="THREE."+n.shift();Ca?Ca("log",e,...n):console.log(e,...n)}function Mf(n){let e=n[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=n[1];t&&t.isStackTrace?n[0]+=" "+t.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function De(...n){let e="THREE."+(n=Mf(n)).shift();if(Ca)Ca("warn",e,...n);else{let t=n[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...n)}}function Ue(...n){let e="THREE."+(n=Mf(n)).shift();if(Ca)Ca("error",e,...n);else{let t=n[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...n)}}function Or(...n){let e=n.join(" ");e in tp||(tp[e]=!0,De(...n))}function bf(n,e,t){return new Promise(function(i,r){setTimeout(function a(){switch(n.clientWaitSync(e,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:r();break;case n.TIMEOUT_EXPIRED:setTimeout(a,t);break;default:i()}},t)})}var Sf={[Ph]:1,[Lh]:6,[Dh]:7,[Dl]:5,[Ih]:0,[Uh]:2,[Oh]:4,[Nh]:3},xi=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){let i=this._listeners;return i!==void 0&&i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){let i=this._listeners;if(i===void 0)return;let r=i[e];if(r!==void 0){let a=r.indexOf(t);a!==-1&&r.splice(a,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let i=t[e.type];if(i!==void 0){e.target=this;let r=i.slice(0);for(let a=0,s=r.length;a<s;a++)r[a].call(this,e);e.target=null}}},rn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],np=1234567,Ea=Math.PI/180,Ra=180/Math.PI;function Zr(){let n=4294967295*Math.random()|0,e=4294967295*Math.random()|0,t=4294967295*Math.random()|0,i=4294967295*Math.random()|0;return(rn[255&n]+rn[n>>8&255]+rn[n>>16&255]+rn[n>>24&255]+"-"+rn[255&e]+rn[e>>8&255]+"-"+rn[e>>16&15|64]+rn[e>>24&255]+"-"+rn[63&t|128]+rn[t>>8&255]+"-"+rn[t>>16&255]+rn[t>>24&255]+rn[255&i]+rn[i>>8&255]+rn[i>>16&255]+rn[i>>24&255]).toLowerCase()}function Ke(n,e,t){return Math.max(e,Math.min(t,n))}function vh(n,e){return(n%e+e)%e}function xs(n,e,t){return(1-t)*n+t*e}function wa(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("THREE.MathUtils: Invalid component type.")}}function mn(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return Math.round(4294967295*n);case Uint16Array:return Math.round(65535*n);case Uint8Array:return Math.round(255*n);case Int32Array:return Math.round(2147483647*n);case Int16Array:return Math.round(32767*n);case Int8Array:return Math.round(127*n);default:throw new Error("THREE.MathUtils: Invalid component type.")}}var Jr={DEG2RAD:Ea,RAD2DEG:Ra,generateUUID:Zr,clamp:Ke,euclideanModulo:vh,mapLinear:function(n,e,t,i,r){return i+(n-e)*(r-i)/(t-e)},inverseLerp:function(n,e,t){return n!==e?(t-n)/(e-n):0},lerp:xs,damp:function(n,e,t,i){return xs(n,e,1-Math.exp(-t*i))},pingpong:function(n,e=1){return e-Math.abs(vh(n,2*e)-e)},smoothstep:function(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e))*n*(3-2*n)},smootherstep:function(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e))*n*n*(n*(6*n-15)+10)},randInt:function(n,e){return n+Math.floor(Math.random()*(e-n+1))},randFloat:function(n,e){return n+Math.random()*(e-n)},randFloatSpread:function(n){return n*(.5-Math.random())},seededRandom:function(n){n!==void 0&&(np=n);let e=np+=1831565813;return e=Math.imul(e^e>>>15,1|e),e^=e+Math.imul(e^e>>>7,61|e),((e^e>>>14)>>>0)/4294967296},degToRad:function(n){return n*Ea},radToDeg:function(n){return n*Ra},isPowerOfTwo:function(n){return!(n&n-1)&&n!==0},ceilPowerOfTwo:function(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))},floorPowerOfTwo:function(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))},setQuaternionFromProperEuler:function(n,e,t,i,r){let a=Math.cos,s=Math.sin,o=a(t/2),c=s(t/2),l=a((e+i)/2),h=s((e+i)/2),u=a((e-i)/2),p=s((e-i)/2),d=a((i-e)/2),g=s((i-e)/2);switch(r){case"XYX":n.set(o*h,c*u,c*p,o*l);break;case"YZY":n.set(c*p,o*h,c*u,o*l);break;case"ZXZ":n.set(c*u,c*p,o*h,o*l);break;case"XZX":n.set(o*h,c*g,c*d,o*l);break;case"YXY":n.set(c*d,o*h,c*g,o*l);break;case"ZYZ":n.set(c*g,c*d,o*h,o*l);break;default:De("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+r)}},normalize:mn,denormalize:wa},Du=class Du{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6],this.y=r[1]*t+r[4]*i+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Ke(this.x,e.x,t.x),this.y=Ke(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Ke(this.x,e,t),this.y=Ke(this.y,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Ke(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(Ke(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),r=Math.sin(t),a=this.x-e.x,s=this.y-e.y;return this.x=a*i-s*r+e.x,this.y=a*r+s*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};Du.prototype.isVector2=!0;var de=Du,on=class{constructor(e=0,t=0,i=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=r}static slerpFlat(e,t,i,r,a,s,o){let c=i[r+0],l=i[r+1],h=i[r+2],u=i[r+3],p=a[s+0],d=a[s+1],g=a[s+2],f=a[s+3];if(u!==f||c!==p||l!==d||h!==g){let _=c*p+l*d+h*g+u*f;_<0&&(p=-p,d=-d,g=-g,f=-f,_=-_);let m=1-o;if(_<.9995){let v=Math.acos(_),M=Math.sin(v);m=Math.sin(m*v)/M,c=c*m+p*(o=Math.sin(o*v)/M),l=l*m+d*o,h=h*m+g*o,u=u*m+f*o}else{c=c*m+p*o,l=l*m+d*o,h=h*m+g*o,u=u*m+f*o;let v=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=v,l*=v,h*=v,u*=v}}e[t]=c,e[t+1]=l,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,i,r,a,s){let o=i[r],c=i[r+1],l=i[r+2],h=i[r+3],u=a[s],p=a[s+1],d=a[s+2],g=a[s+3];return e[t]=o*g+h*u+c*d-l*p,e[t+1]=c*g+h*p+l*u-o*d,e[t+2]=l*g+h*d+o*p-c*u,e[t+3]=h*g-o*u-c*p-l*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,r){return this._x=e,this._y=t,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,r=e._y,a=e._z,s=e._order,o=Math.cos,c=Math.sin,l=o(i/2),h=o(r/2),u=o(a/2),p=c(i/2),d=c(r/2),g=c(a/2);switch(s){case"XYZ":this._x=p*h*u+l*d*g,this._y=l*d*u-p*h*g,this._z=l*h*g+p*d*u,this._w=l*h*u-p*d*g;break;case"YXZ":this._x=p*h*u+l*d*g,this._y=l*d*u-p*h*g,this._z=l*h*g-p*d*u,this._w=l*h*u+p*d*g;break;case"ZXY":this._x=p*h*u-l*d*g,this._y=l*d*u+p*h*g,this._z=l*h*g+p*d*u,this._w=l*h*u-p*d*g;break;case"ZYX":this._x=p*h*u-l*d*g,this._y=l*d*u+p*h*g,this._z=l*h*g-p*d*u,this._w=l*h*u+p*d*g;break;case"YZX":this._x=p*h*u+l*d*g,this._y=l*d*u+p*h*g,this._z=l*h*g-p*d*u,this._w=l*h*u-p*d*g;break;case"XZY":this._x=p*h*u-l*d*g,this._y=l*d*u-p*h*g,this._z=l*h*g+p*d*u,this._w=l*h*u+p*d*g;break;default:De("Quaternion: .setFromEuler() encountered an unknown order: "+s)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,r=Math.sin(i);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],r=t[4],a=t[8],s=t[1],o=t[5],c=t[9],l=t[2],h=t[6],u=t[10],p=i+o+u;if(p>0){let d=.5/Math.sqrt(p+1);this._w=.25/d,this._x=(h-c)*d,this._y=(a-l)*d,this._z=(s-r)*d}else if(i>o&&i>u){let d=2*Math.sqrt(1+i-o-u);this._w=(h-c)/d,this._x=.25*d,this._y=(r+s)/d,this._z=(a+l)/d}else if(o>u){let d=2*Math.sqrt(1+o-i-u);this._w=(a-l)/d,this._x=(r+s)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-i-o);this._w=(s-r)/d,this._x=(a+l)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<1e-8?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Ke(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let r=Math.min(1,t/i);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,r=e._y,a=e._z,s=e._w,o=t._x,c=t._y,l=t._z,h=t._w;return this._x=i*h+s*o+r*l-a*c,this._y=r*h+s*c+a*o-i*l,this._z=a*h+s*l+i*c-r*o,this._w=s*h-i*o-r*c-a*l,this._onChangeCallback(),this}slerp(e,t){let i=e._x,r=e._y,a=e._z,s=e._w,o=this.dot(e);o<0&&(i=-i,r=-r,a=-a,s=-s,o=-o);let c=1-t;if(o<.9995){let l=Math.acos(o),h=Math.sin(l);c=Math.sin(c*l)/h,t=Math.sin(t*l)/h,this._x=this._x*c+i*t,this._y=this._y*c+r*t,this._z=this._z*c+a*t,this._w=this._w*c+s*t,this._onChangeCallback()}else this._x=this._x*c+i*t,this._y=this._y*c+r*t,this._z=this._z*c+a*t,this._w=this._w*c+s*t,this.normalize();return this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),a=Math.sqrt(i);return this.set(r*Math.sin(e),r*Math.cos(e),a*Math.sin(t),a*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},Nu=class Nu{constructor(e=0,t=0,i=0){this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(ip.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(ip.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,r=this.z,a=e.elements;return this.x=a[0]*t+a[3]*i+a[6]*r,this.y=a[1]*t+a[4]*i+a[7]*r,this.z=a[2]*t+a[5]*i+a[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,a=e.elements,s=1/(a[3]*t+a[7]*i+a[11]*r+a[15]);return this.x=(a[0]*t+a[4]*i+a[8]*r+a[12])*s,this.y=(a[1]*t+a[5]*i+a[9]*r+a[13])*s,this.z=(a[2]*t+a[6]*i+a[10]*r+a[14])*s,this}applyQuaternion(e){let t=this.x,i=this.y,r=this.z,a=e.x,s=e.y,o=e.z,c=e.w,l=2*(s*r-o*i),h=2*(o*t-a*r),u=2*(a*i-s*t);return this.x=t+c*l+s*u-o*h,this.y=i+c*h+o*l-a*u,this.z=r+c*u+a*h-s*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,r=this.z,a=e.elements;return this.x=a[0]*t+a[4]*i+a[8]*r,this.y=a[1]*t+a[5]*i+a[9]*r,this.z=a[2]*t+a[6]*i+a[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Ke(this.x,e.x,t.x),this.y=Ke(this.y,e.y,t.y),this.z=Ke(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Ke(this.x,e,t),this.y=Ke(this.y,e,t),this.z=Ke(this.z,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Ke(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,r=e.y,a=e.z,s=t.x,o=t.y,c=t.z;return this.x=r*c-a*o,this.y=a*s-i*c,this.z=i*o-r*s,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return kc.copy(this).projectOnVector(e),this.sub(kc)}reflect(e){return this.sub(kc.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(Ke(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,r=this.z-e.z;return t*t+i*i+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let r=Math.sin(t)*e;return this.x=r*Math.sin(i),this.y=Math.cos(t)*e,this.z=r*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,4*t)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,3*t)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=2*Math.random()-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};Nu.prototype.isVector3=!0;var k=Nu,kc=new k,ip=new on,Uu=class Uu{constructor(e,t,i,r,a,s,o,c,l){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,r,a,s,o,c,l)}set(e,t,i,r,a,s,o,c,l){let h=this.elements;return h[0]=e,h[1]=r,h[2]=o,h[3]=t,h[4]=a,h[5]=c,h[6]=i,h[7]=s,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,a=this.elements,s=i[0],o=i[3],c=i[6],l=i[1],h=i[4],u=i[7],p=i[2],d=i[5],g=i[8],f=r[0],_=r[3],m=r[6],v=r[1],M=r[4],b=r[7],S=r[2],x=r[5],T=r[8];return a[0]=s*f+o*v+c*S,a[3]=s*_+o*M+c*x,a[6]=s*m+o*b+c*T,a[1]=l*f+h*v+u*S,a[4]=l*_+h*M+u*x,a[7]=l*m+h*b+u*T,a[2]=p*f+d*v+g*S,a[5]=p*_+d*M+g*x,a[8]=p*m+d*b+g*T,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],c=e[6],l=e[7],h=e[8];return t*s*h-t*o*l-i*a*h+i*o*c+r*a*l-r*s*c}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=h*s-o*l,p=o*c-h*a,d=l*a-s*c,g=t*u+i*p+r*d;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let f=1/g;return e[0]=u*f,e[1]=(r*l-h*i)*f,e[2]=(o*i-r*s)*f,e[3]=p*f,e[4]=(h*t-r*c)*f,e[5]=(r*a-o*t)*f,e[6]=d*f,e[7]=(i*c-l*t)*f,e[8]=(s*t-i*a)*f,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,r,a,s,o){let c=Math.cos(a),l=Math.sin(a);return this.set(i*c,i*l,-i*(c*s+l*o)+s+e,-r*l,r*c,-r*(-l*s+c*o)+o+t,0,0,1),this}scale(e,t){return Or("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(zc.makeScale(e,t)),this}rotate(e){return Or("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(zc.makeRotation(-e)),this}translate(e,t){return Or("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(zc.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<9;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}};Uu.prototype.isMatrix3=!0;var Ve=Uu,zc=new Ve,rp=new Ve().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),ap=new Ve().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Hg(){let n={enabled:!0,workingColorSpace:Ss,spaces:{},convert:function(r,a,s){return this.enabled!==!1&&a!==s&&a&&s&&(this.spaces[a].transfer===ht&&(r.r=zi(r.r),r.g=zi(r.g),r.b=zi(r.b)),this.spaces[a].primaries!==this.spaces[s].primaries&&(r.applyMatrix3(this.spaces[a].toXYZ),r.applyMatrix3(this.spaces[s].fromXYZ)),this.spaces[s].transfer===ht&&(r.r=Ta(r.r),r.g=Ta(r.g),r.b=Ta(r.b))),r},workingToColorSpace:function(r,a){return this.convert(r,this.workingColorSpace,a)},colorSpaceToWorking:function(r,a){return this.convert(r,a,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===""?ws:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,a=this.workingColorSpace){return r.fromArray(this.spaces[a].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,a,s){return r.copy(this.spaces[a].toXYZ).multiply(this.spaces[s].fromXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(r,a){return Or("ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),n.workingToColorSpace(r,a)},toWorkingColorSpace:function(r,a){return Or("ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),n.colorSpaceToWorking(r,a)}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[Ss]:{primaries:e,whitePoint:i,transfer:ws,toXYZ:rp,fromXYZ:ap,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:sn},outputColorSpaceConfig:{drawingBufferColorSpace:sn}},[sn]:{primaries:e,whitePoint:i,transfer:ht,toXYZ:rp,fromXYZ:ap,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:sn}}}),n}var nt=Hg();function zi(n){return n<.04045?.0773993808*n:Math.pow(.9478672986*n+.0521327014,2.4)}function Ta(n){return n<.0031308?12.92*n:1.055*Math.pow(n,.41666)-.055}var da,Qo=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let i;if(e instanceof HTMLCanvasElement)i=e;else{da===void 0&&(da=Es("canvas")),da.width=e.width,da.height=e.height;let r=da.getContext("2d");e instanceof ImageData?r.putImageData(e,0,0):r.drawImage(e,0,0,e.width,e.height),i=da}return i.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Es("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let r=i.getImageData(0,0,e.width,e.height),a=r.data;for(let s=0;s<a.length;s++)a[s]=255*zi(a[s]/255);return i.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(255*zi(t[i]/255)):t[i]=zi(t[i]);return{data:t,width:e.width,height:e.height}}return De("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},Vg=0,Pa=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Vg++}),this.uuid=Zr(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width,t.height,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let a;if(Array.isArray(r)){a=[];for(let s=0,o=r.length;s<o;s++)r[s].isDataTexture?a.push(Gc(r[s].image)):a.push(Gc(r[s]))}else a=Gc(r);i.url=a}return t||(e.images[this.uuid]=i),i}};function Gc(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?Qo.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(De("Texture: Unable to serialize Texture."),{})}var Wg=0,Hc=new k,xn=class n extends xi{constructor(e=n.DEFAULT_IMAGE,t=n.DEFAULT_MAPPING,i=1001,r=1001,a=1006,s=1008,o=1023,c=1009,l=n.DEFAULT_ANISOTROPY,h=""){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Wg++}),this.uuid=Zr(),this.name="",this.source=new Pa(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=a,this.minFilter=s,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new de(0,0),this.repeat=new de(1,1),this.center=new de(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ve,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.normalized=!1}get width(){return this.source.getSize(Hc).x}get height(){return this.source.getSize(Hc).y}get depth(){return this.source.getSize(Hc).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let i=e[t];if(i===void 0){De(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r!==void 0?r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[t]=i:De(`Texture.setValues(): property '${t}' does not exist.`)}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Vh)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Fr:e.x=e.x-Math.floor(e.x);break;case ur:e.x=e.x<0?0:1;break;case Jo:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case Fr:e.y=e.y-Math.floor(e.y);break;case ur:e.y=e.y<0?0:1;break;case Jo:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};xn.DEFAULT_IMAGE=null,xn.DEFAULT_MAPPING=Vh,xn.DEFAULT_ANISOTROPY=1;var Ou=class Ou{constructor(e=0,t=0,i=0,r=1){this.x=e,this.y=t,this.z=i,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,r){return this.x=e,this.y=t,this.z=i,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,a=this.w,s=e.elements;return this.x=s[0]*t+s[4]*i+s[8]*r+s[12]*a,this.y=s[1]*t+s[5]*i+s[9]*r+s[13]*a,this.z=s[2]*t+s[6]*i+s[10]*r+s[14]*a,this.w=s[3]*t+s[7]*i+s[11]*r+s[15]*a,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,i,r,a,c=e.elements,l=c[0],h=c[4],u=c[8],p=c[1],d=c[5],g=c[9],f=c[2],_=c[6],m=c[10];if(Math.abs(h-p)<.01&&Math.abs(u-f)<.01&&Math.abs(g-_)<.01){if(Math.abs(h+p)<.1&&Math.abs(u+f)<.1&&Math.abs(g+_)<.1&&Math.abs(l+d+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let M=(l+1)/2,b=(d+1)/2,S=(m+1)/2,x=(h+p)/4,T=(u+f)/4,L=(g+_)/4;return M>b&&M>S?M<.01?(i=0,r=.707106781,a=.707106781):(i=Math.sqrt(M),r=x/i,a=T/i):b>S?b<.01?(i=.707106781,r=0,a=.707106781):(r=Math.sqrt(b),i=x/r,a=L/r):S<.01?(i=.707106781,r=.707106781,a=0):(a=Math.sqrt(S),i=T/a,r=L/a),this.set(i,r,a,t),this}let v=Math.sqrt((_-g)*(_-g)+(u-f)*(u-f)+(p-h)*(p-h));return Math.abs(v)<.001&&(v=1),this.x=(_-g)/v,this.y=(u-f)/v,this.z=(p-h)/v,this.w=Math.acos((l+d+m-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Ke(this.x,e.x,t.x),this.y=Ke(this.y,e.y,t.y),this.z=Ke(this.z,e.z,t.z),this.w=Ke(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Ke(this.x,e,t),this.y=Ke(this.y,e,t),this.z=Ke(this.z,e,t),this.w=Ke(this.w,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Ke(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};Ou.prototype.isVector4=!0;var ft=Ou,el=class extends xi{constructor(e=1,t=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Ct,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},i),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=i.depth,this.scissor=new ft(0,0,e,t),this.scissorTest=!1,this.viewport=new ft(0,0,e,t),this.textures=[];let r={width:e,height:t,depth:i.depth},a=new xn(r),s=i.count;for(let o=0;o<s;o++)this.textures[o]=a.clone(),this.textures[o].isRenderTargetTexture=!0,this.textures[o].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview,this.useArrayDepthTexture=i.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Ct,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,i=1){if(this.width!==e||this.height!==t||this.depth!==i){this.width=e,this.height=t,this.depth=i;for(let r=0,a=this.textures.length;r<a;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=i,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,i=e.textures.length;t<i;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let r=Object.assign({},e.textures[t].image);this.textures[t].source=new Pa(r)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},Rn=class extends el{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}},Ts=class extends xn{constructor(e=null,t=1,i=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Bn,this.minFilter=Bn,this.wrapR=ur,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var tl=class extends xn{constructor(e=null,t=1,i=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Bn,this.minFilter=Bn,this.wrapR=ur,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Ll=class Ll{constructor(e,t,i,r,a,s,o,c,l,h,u,p,d,g,f,_){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,r,a,s,o,c,l,h,u,p,d,g,f,_)}set(e,t,i,r,a,s,o,c,l,h,u,p,d,g,f,_){let m=this.elements;return m[0]=e,m[4]=t,m[8]=i,m[12]=r,m[1]=a,m[5]=s,m[9]=o,m[13]=c,m[2]=l,m[6]=h,m[10]=u,m[14]=p,m[3]=d,m[7]=g,m[11]=f,m[15]=_,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Ll().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),i.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,i=e.elements,r=1/pa.setFromMatrixColumn(e,0).length(),a=1/pa.setFromMatrixColumn(e,1).length(),s=1/pa.setFromMatrixColumn(e,2).length();return t[0]=i[0]*r,t[1]=i[1]*r,t[2]=i[2]*r,t[3]=0,t[4]=i[4]*a,t[5]=i[5]*a,t[6]=i[6]*a,t[7]=0,t[8]=i[8]*s,t[9]=i[9]*s,t[10]=i[10]*s,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,r=e.y,a=e.z,s=Math.cos(i),o=Math.sin(i),c=Math.cos(r),l=Math.sin(r),h=Math.cos(a),u=Math.sin(a);if(e.order==="XYZ"){let p=s*h,d=s*u,g=o*h,f=o*u;t[0]=c*h,t[4]=-c*u,t[8]=l,t[1]=d+g*l,t[5]=p-f*l,t[9]=-o*c,t[2]=f-p*l,t[6]=g+d*l,t[10]=s*c}else if(e.order==="YXZ"){let p=c*h,d=c*u,g=l*h,f=l*u;t[0]=p+f*o,t[4]=g*o-d,t[8]=s*l,t[1]=s*u,t[5]=s*h,t[9]=-o,t[2]=d*o-g,t[6]=f+p*o,t[10]=s*c}else if(e.order==="ZXY"){let p=c*h,d=c*u,g=l*h,f=l*u;t[0]=p-f*o,t[4]=-s*u,t[8]=g+d*o,t[1]=d+g*o,t[5]=s*h,t[9]=f-p*o,t[2]=-s*l,t[6]=o,t[10]=s*c}else if(e.order==="ZYX"){let p=s*h,d=s*u,g=o*h,f=o*u;t[0]=c*h,t[4]=g*l-d,t[8]=p*l+f,t[1]=c*u,t[5]=f*l+p,t[9]=d*l-g,t[2]=-l,t[6]=o*c,t[10]=s*c}else if(e.order==="YZX"){let p=s*c,d=s*l,g=o*c,f=o*l;t[0]=c*h,t[4]=f-p*u,t[8]=g*u+d,t[1]=u,t[5]=s*h,t[9]=-o*h,t[2]=-l*h,t[6]=d*u+g,t[10]=p-f*u}else if(e.order==="XZY"){let p=s*c,d=s*l,g=o*c,f=o*l;t[0]=c*h,t[4]=-u,t[8]=l*h,t[1]=p*u+f,t[5]=s*h,t[9]=d*u-g,t[2]=g*u-d,t[6]=o*h,t[10]=f*u+p}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Xg,e,qg)}lookAt(e,t,i){let r=this.elements;return Tn.subVectors(e,t),Tn.lengthSq()===0&&(Tn.z=1),Tn.normalize(),ir.crossVectors(i,Tn),ir.lengthSq()===0&&(Math.abs(i.z)===1?Tn.x+=1e-4:Tn.z+=1e-4,Tn.normalize(),ir.crossVectors(i,Tn)),ir.normalize(),bo.crossVectors(Tn,ir),r[0]=ir.x,r[4]=bo.x,r[8]=Tn.x,r[1]=ir.y,r[5]=bo.y,r[9]=Tn.y,r[2]=ir.z,r[6]=bo.z,r[10]=Tn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,a=this.elements,s=i[0],o=i[4],c=i[8],l=i[12],h=i[1],u=i[5],p=i[9],d=i[13],g=i[2],f=i[6],_=i[10],m=i[14],v=i[3],M=i[7],b=i[11],S=i[15],x=r[0],T=r[4],L=r[8],P=r[12],E=r[1],B=r[5],y=r[9],U=r[13],D=r[2],C=r[6],I=r[10],N=r[14],X=r[3],J=r[7],W=r[11],$=r[15];return a[0]=s*x+o*E+c*D+l*X,a[4]=s*T+o*B+c*C+l*J,a[8]=s*L+o*y+c*I+l*W,a[12]=s*P+o*U+c*N+l*$,a[1]=h*x+u*E+p*D+d*X,a[5]=h*T+u*B+p*C+d*J,a[9]=h*L+u*y+p*I+d*W,a[13]=h*P+u*U+p*N+d*$,a[2]=g*x+f*E+_*D+m*X,a[6]=g*T+f*B+_*C+m*J,a[10]=g*L+f*y+_*I+m*W,a[14]=g*P+f*U+_*N+m*$,a[3]=v*x+M*E+b*D+S*X,a[7]=v*T+M*B+b*C+S*J,a[11]=v*L+M*y+b*I+S*W,a[15]=v*P+M*U+b*N+S*$,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],r=e[8],a=e[12],s=e[1],o=e[5],c=e[9],l=e[13],h=e[2],u=e[6],p=e[10],d=e[14],g=e[3],f=e[7],_=e[11],m=e[15],v=c*d-l*p,M=o*d-l*u,b=o*p-c*u,S=s*d-l*h,x=s*p-c*h,T=s*u-o*h;return t*(f*v-_*M+m*b)-i*(g*v-_*S+m*x)+r*(g*M-f*S+m*T)-a*(g*b-f*x+_*T)}determinantAffine(){let e=this.elements,t=e[0],i=e[4],r=e[8],a=e[1],s=e[5],o=e[9],c=e[2],l=e[6],h=e[10];return t*(s*h-o*l)-i*(a*h-o*c)+r*(a*l-s*c)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=e[9],p=e[10],d=e[11],g=e[12],f=e[13],_=e[14],m=e[15],v=t*o-i*s,M=t*c-r*s,b=t*l-a*s,S=i*c-r*o,x=i*l-a*o,T=r*l-a*c,L=h*f-u*g,P=h*_-p*g,E=h*m-d*g,B=u*_-p*f,y=u*m-d*f,U=p*m-d*_,D=v*U-M*y+b*B+S*E-x*P+T*L;if(D===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let C=1/D;return e[0]=(o*U-c*y+l*B)*C,e[1]=(r*y-i*U-a*B)*C,e[2]=(f*T-_*x+m*S)*C,e[3]=(p*x-u*T-d*S)*C,e[4]=(c*E-s*U-l*P)*C,e[5]=(t*U-r*E+a*P)*C,e[6]=(_*b-g*T-m*M)*C,e[7]=(h*T-p*b+d*M)*C,e[8]=(s*y-o*E+l*L)*C,e[9]=(i*E-t*y-a*L)*C,e[10]=(g*x-f*b+m*v)*C,e[11]=(u*b-h*x-d*v)*C,e[12]=(o*P-s*B-c*L)*C,e[13]=(t*B-i*P+r*L)*C,e[14]=(f*M-g*S-_*v)*C,e[15]=(h*S-u*M+p*v)*C,this}scale(e){let t=this.elements,i=e.x,r=e.y,a=e.z;return t[0]*=i,t[4]*=r,t[8]*=a,t[1]*=i,t[5]*=r,t[9]*=a,t[2]*=i,t[6]*=r,t[10]*=a,t[3]*=i,t[7]*=r,t[11]*=a,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,r))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),r=Math.sin(t),a=1-i,s=e.x,o=e.y,c=e.z,l=a*s,h=a*o;return this.set(l*s+i,l*o-r*c,l*c+r*o,0,l*o+r*c,h*o+i,h*c-r*s,0,l*c-r*o,h*c+r*s,a*c*c+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,r,a,s){return this.set(1,i,a,0,e,1,s,0,t,r,1,0,0,0,0,1),this}compose(e,t,i){let r=this.elements,a=t._x,s=t._y,o=t._z,c=t._w,l=a+a,h=s+s,u=o+o,p=a*l,d=a*h,g=a*u,f=s*h,_=s*u,m=o*u,v=c*l,M=c*h,b=c*u,S=i.x,x=i.y,T=i.z;return r[0]=(1-(f+m))*S,r[1]=(d+b)*S,r[2]=(g-M)*S,r[3]=0,r[4]=(d-b)*x,r[5]=(1-(p+m))*x,r[6]=(_+v)*x,r[7]=0,r[8]=(g+M)*T,r[9]=(_-v)*T,r[10]=(1-(p+f))*T,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,i){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let a=this.determinantAffine();if(a===0)return i.set(1,1,1),t.identity(),this;let s=pa.set(r[0],r[1],r[2]).length(),o=pa.set(r[4],r[5],r[6]).length(),c=pa.set(r[8],r[9],r[10]).length();a<0&&(s=-s),$n.copy(this);let l=1/s,h=1/o,u=1/c;return $n.elements[0]*=l,$n.elements[1]*=l,$n.elements[2]*=l,$n.elements[4]*=h,$n.elements[5]*=h,$n.elements[6]*=h,$n.elements[8]*=u,$n.elements[9]*=u,$n.elements[10]*=u,t.setFromRotationMatrix($n),i.x=s,i.y=o,i.z=c,this}makePerspective(e,t,i,r,a,s,o=2e3,c=!1){let l=this.elements,h=2*a/(t-e),u=2*a/(i-r),p=(t+e)/(t-e),d=(i+r)/(i-r),g,f;if(c)g=a/(s-a),f=s*a/(s-a);else if(o===Gi)g=-(s+a)/(s-a),f=-2*s*a/(s-a);else{if(o!==Aa)throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);g=-s/(s-a),f=-s*a/(s-a)}return l[0]=h,l[4]=0,l[8]=p,l[12]=0,l[1]=0,l[5]=u,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=g,l[14]=f,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,i,r,a,s,o=2e3,c=!1){let l=this.elements,h=2/(t-e),u=2/(i-r),p=-(t+e)/(t-e),d=-(i+r)/(i-r),g,f;if(c)g=1/(s-a),f=s/(s-a);else if(o===Gi)g=-2/(s-a),f=-(s+a)/(s-a);else{if(o!==Aa)throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);g=-1/(s-a),f=-a/(s-a)}return l[0]=h,l[4]=0,l[8]=0,l[12]=p,l[1]=0,l[5]=u,l[9]=0,l[13]=d,l[2]=0,l[6]=0,l[10]=g,l[14]=f,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<16;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}};Ll.prototype.isMatrix4=!0;var Be=Ll,pa=new k,$n=new Be,Xg=new k(0,0,0),qg=new k(1,1,1),ir=new k,bo=new k,Tn=new k,sp=new Be,op=new on,Kn=class n{constructor(e=0,t=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=r}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,r=this._order){return this._x=e,this._y=t,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let r=e.elements,a=r[0],s=r[4],o=r[8],c=r[1],l=r[5],h=r[9],u=r[2],p=r[6],d=r[10];switch(t){case"XYZ":this._y=Math.asin(Ke(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-s,a)):(this._x=Math.atan2(p,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Ke(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,a),this._z=0);break;case"ZXY":this._x=Math.asin(Ke(p,-1,1)),Math.abs(p)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-s,l)):(this._y=0,this._z=Math.atan2(c,a));break;case"ZYX":this._y=Math.asin(-Ke(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(p,d),this._z=Math.atan2(c,a)):(this._x=0,this._z=Math.atan2(-s,l));break;case"YZX":this._z=Math.asin(Ke(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,a)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-Ke(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(p,l),this._y=Math.atan2(o,a)):(this._x=Math.atan2(-h,d),this._y=0);break;default:De("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return sp.makeRotationFromQuaternion(e),this.setFromRotationMatrix(sp,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return op.setFromEuler(this),this.setFromQuaternion(op,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Kn.DEFAULT_ORDER="XYZ";var Ia=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},jg=0,lp=new k,fa=new on,Ni=new Be,So=new k,ds=new k,Yg=new k,$g=new on,cp=new k(1,0,0),hp=new k(0,1,0),up=new k(0,0,1),dp={type:"added"},Zg={type:"removed"},ma={type:"childadded",child:null},Vc={type:"childremoved",child:null},Qt=class n extends xi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:jg++}),this.uuid=Zr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let e=new k,t=new Kn,i=new on,r=new k(1,1,1);t._onChange(function(){i.setFromEuler(t,!1)}),i._onChange(function(){t.setFromQuaternion(i,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new Be},normalMatrix:{value:new Ve}}),this.matrix=new Be,this.matrixWorld=new Be,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ia,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return fa.setFromAxisAngle(e,t),this.quaternion.multiply(fa),this}rotateOnWorldAxis(e,t){return fa.setFromAxisAngle(e,t),this.quaternion.premultiply(fa),this}rotateX(e){return this.rotateOnAxis(cp,e)}rotateY(e){return this.rotateOnAxis(hp,e)}rotateZ(e){return this.rotateOnAxis(up,e)}translateOnAxis(e,t){return lp.copy(e).applyQuaternion(this.quaternion),this.position.add(lp.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(cp,e)}translateY(e){return this.translateOnAxis(hp,e)}translateZ(e){return this.translateOnAxis(up,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Ni.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?So.copy(e):So.set(e,t,i);let r=this.parent;this.updateWorldMatrix(!0,!1),ds.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Ni.lookAt(ds,So,this.up):Ni.lookAt(So,ds,this.up),this.quaternion.setFromRotationMatrix(Ni),r&&(Ni.extractRotation(r.matrixWorld),fa.setFromRotationMatrix(Ni),this.quaternion.premultiply(fa.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Ue("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(dp),ma.child=e,this.dispatchEvent(ma),ma.child=null):Ue("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Zg),Vc.child=e,this.dispatchEvent(Vc),Vc.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Ni.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Ni.multiply(e.parent.matrixWorld)),e.applyMatrix4(Ni),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(dp),ma.child=e,this.dispatchEvent(ma),ma.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,r=this.children.length;i<r;i++){let a=this.children[i].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let r=this.children;for(let a=0,s=r.length;a<s;a++)r[a].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ds,e,Yg),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ds,$g,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,i=e.y,r=e.z,a=this.matrix.elements;a[12]+=t-a[0]*t-a[4]*i-a[8]*r,a[13]+=i-a[1]*t-a[5]*i-a[9]*r,a[14]+=r-a[2]*t-a[6]*i-a[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t,i=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),t===!0){let a=this.children;for(let s=0,o=a.length;s<o;s++)a[s].updateWorldMatrix(!1,!0,i)}}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};function a(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(e)),c.uuid}if(r.uuid=this.uuid,r.type=this.type,this.name!==""&&(r.name=this.name),this.castShadow===!0&&(r.castShadow=!0),this.receiveShadow===!0&&(r.receiveShadow=!0),this.visible===!1&&(r.visible=!1),this.frustumCulled===!1&&(r.frustumCulled=!1),this.renderOrder!==0&&(r.renderOrder=this.renderOrder),this.static!==!1&&(r.static=this.static),Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.matrixAutoUpdate===!1&&(r.matrixAutoUpdate=!1),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(o=>({...o})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON())),this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=a(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];a(e.shapes,u)}else a(e.shapes,c)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(a(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(a(e.materials,this.material[c]));r.material=o}else r.material=a(e.materials,this.material);if(this.children.length>0){r.children=[];for(let o=0;o<this.children.length;o++)r.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];r.animations.push(a(e.animations,c))}}if(t){let o=s(e.geometries),c=s(e.materials),l=s(e.textures),h=s(e.images),u=s(e.shapes),p=s(e.skeletons),d=s(e.animations),g=s(e.nodes);o.length>0&&(i.geometries=o),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),h.length>0&&(i.images=h),u.length>0&&(i.shapes=u),p.length>0&&(i.skeletons=p),d.length>0&&(i.animations=d),g.length>0&&(i.nodes=g)}return i.object=r,i;function s(o){let c=[];for(let l in o){let h=o[l];delete h.metadata,c.push(h)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let r=e.children[i];this.add(r.clone())}return this}};Qt.DEFAULT_UP=new k(0,1,0),Qt.DEFAULT_MATRIX_AUTO_UPDATE=!0,Qt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Lt=class extends Qt{constructor(){super(),this.isGroup=!0,this.type="Group"}},Jg={type:"move"},La=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Lt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Lt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new k,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new k),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Lt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new k,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new k,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let r=null,a=null,s=null,o=this._targetRay,c=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){s=!0;for(let f of e.hand.values()){let _=t.getJointPose(f,i),m=this._getHandJoint(l,f);_!==null&&(m.matrix.fromArray(_.transform.matrix),m.matrix.decompose(m.position,m.rotation,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=_.radius),m.visible=_!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],p=h.position.distanceTo(u.position),d=.02,g=.005;l.inputState.pinching&&p>d+g?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&p<=d-g&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(a=t.getPose(e.gripSpace,i),a!==null&&(c.matrix.fromArray(a.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,a.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(a.linearVelocity)):c.hasLinearVelocity=!1,a.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(a.angularVelocity)):c.hasAngularVelocity=!1,c.eventsEnabled&&c.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,i),r===null&&a!==null&&(r=a),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Jg)))}return o!==null&&(o.visible=r!==null),c!==null&&(c.visible=a!==null),l!==null&&(l.visible=s!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let i=new Lt;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}},wf={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},rr={h:0,s:0,l:0},wo={h:0,s:0,l:0};function Wc(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+6*(e-n)*t:t<.5?e:t<2/3?n+6*(e-n)*(2/3-t):n}var we=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let r=e;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=sn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(255&e)/255,nt.colorSpaceToWorking(this,t),this}setRGB(e,t,i,r=nt.workingColorSpace){return this.r=e,this.g=t,this.b=i,nt.colorSpaceToWorking(this,r),this}setHSL(e,t,i,r=nt.workingColorSpace){if(e=vh(e,1),t=Ke(t,0,1),i=Ke(i,0,1),t===0)this.r=this.g=this.b=i;else{let a=i<=.5?i*(1+t):i+t-i*t,s=2*i-a;this.r=Wc(s,a,e+1/3),this.g=Wc(s,a,e),this.b=Wc(s,a,e-1/3)}return nt.colorSpaceToWorking(this,r),this}setStyle(e,t=sn){function i(a){a!==void 0&&parseFloat(a)<1&&De("Color: Alpha component of "+e+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let a,s=r[1],o=r[2];switch(s){case"rgb":case"rgba":if(a=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(a[4]),this.setRGB(Math.min(255,parseInt(a[1],10))/255,Math.min(255,parseInt(a[2],10))/255,Math.min(255,parseInt(a[3],10))/255,t);if(a=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(a[4]),this.setRGB(Math.min(100,parseInt(a[1],10))/100,Math.min(100,parseInt(a[2],10))/100,Math.min(100,parseInt(a[3],10))/100,t);break;case"hsl":case"hsla":if(a=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(a[4]),this.setHSL(parseFloat(a[1])/360,parseFloat(a[2])/100,parseFloat(a[3])/100,t);break;default:De("Color: Unknown color model "+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let a=r[1],s=a.length;if(s===3)return this.setRGB(parseInt(a.charAt(0),16)/15,parseInt(a.charAt(1),16)/15,parseInt(a.charAt(2),16)/15,t);if(s===6)return this.setHex(parseInt(a,16),t);De("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=sn){let i=wf[e.toLowerCase()];return i!==void 0?this.setHex(i,t):De("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=zi(e.r),this.g=zi(e.g),this.b=zi(e.b),this}copyLinearToSRGB(e){return this.r=Ta(e.r),this.g=Ta(e.g),this.b=Ta(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=sn){return nt.workingToColorSpace(an.copy(this),e),65536*Math.round(Ke(255*an.r,0,255))+256*Math.round(Ke(255*an.g,0,255))+Math.round(Ke(255*an.b,0,255))}getHexString(e=sn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=nt.workingColorSpace){nt.workingToColorSpace(an.copy(this),t);let i=an.r,r=an.g,a=an.b,s=Math.max(i,r,a),o=Math.min(i,r,a),c,l,h=(o+s)/2;if(o===s)c=0,l=0;else{let u=s-o;switch(l=h<=.5?u/(s+o):u/(2-s-o),s){case i:c=(r-a)/u+(r<a?6:0);break;case r:c=(a-i)/u+2;break;case a:c=(i-r)/u+4}c/=6}return e.h=c,e.s=l,e.l=h,e}getRGB(e,t=nt.workingColorSpace){return nt.workingToColorSpace(an.copy(this),t),e.r=an.r,e.g=an.g,e.b=an.b,e}getStyle(e=sn){nt.workingToColorSpace(an.copy(this),e);let t=an.r,i=an.g,r=an.b;return e!==sn?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(255*t)},${Math.round(255*i)},${Math.round(255*r)})`}offsetHSL(e,t,i){return this.getHSL(rr),this.setHSL(rr.h+e,rr.s+t,rr.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(rr),e.getHSL(wo);let i=xs(rr.h,wo.h,t),r=xs(rr.s,wo.s,t),a=xs(rr.l,wo.l,t);return this.setHSL(i,r,a),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,r=this.b,a=e.elements;return this.r=a[0]*t+a[3]*i+a[6]*r,this.g=a[1]*t+a[4]*i+a[7]*r,this.b=a[2]*t+a[5]*i+a[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},an=new we;we.NAMES=wf;var As=class n{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new we(e),this.density=t}clone(){return new n(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var dr=class extends Qt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Kn,this.environmentIntensity=1,this.environmentRotation=new Kn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}},Zn=new k,Ui=new k,Xc=new k,Oi=new k,ga=new k,va=new k,pp=new k,qc=new k,jc=new k,Yc=new k,$c=new ft,Zc=new ft,Jc=new ft,ki=class n{constructor(e=new k,t=new k,i=new k){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,r){r.subVectors(i,t),Zn.subVectors(e,t),r.cross(Zn);let a=r.lengthSq();return a>0?r.multiplyScalar(1/Math.sqrt(a)):r.set(0,0,0)}static getBarycoord(e,t,i,r,a){Zn.subVectors(r,t),Ui.subVectors(i,t),Xc.subVectors(e,t);let s=Zn.dot(Zn),o=Zn.dot(Ui),c=Zn.dot(Xc),l=Ui.dot(Ui),h=Ui.dot(Xc),u=s*l-o*o;if(u===0)return a.set(0,0,0),null;let p=1/u,d=(l*c-o*h)*p,g=(s*h-o*c)*p;return a.set(1-d-g,g,d)}static containsPoint(e,t,i,r){return this.getBarycoord(e,t,i,r,Oi)!==null&&Oi.x>=0&&Oi.y>=0&&Oi.x+Oi.y<=1}static getInterpolation(e,t,i,r,a,s,o,c){return this.getBarycoord(e,t,i,r,Oi)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(a,Oi.x),c.addScaledVector(s,Oi.y),c.addScaledVector(o,Oi.z),c)}static getInterpolatedAttribute(e,t,i,r,a,s){return $c.setScalar(0),Zc.setScalar(0),Jc.setScalar(0),$c.fromBufferAttribute(e,t),Zc.fromBufferAttribute(e,i),Jc.fromBufferAttribute(e,r),s.setScalar(0),s.addScaledVector($c,a.x),s.addScaledVector(Zc,a.y),s.addScaledVector(Jc,a.z),s}static isFrontFacing(e,t,i,r){return Zn.subVectors(i,t),Ui.subVectors(e,t),Zn.cross(Ui).dot(r)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,r){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,i,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Zn.subVectors(this.c,this.b),Ui.subVectors(this.a,this.b),.5*Zn.cross(Ui).length()}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return n.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return n.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,r,a){return n.getInterpolation(e,this.a,this.b,this.c,t,i,r,a)}containsPoint(e){return n.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return n.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let i=this.a,r=this.b,a=this.c,s,o;ga.subVectors(r,i),va.subVectors(a,i),qc.subVectors(e,i);let c=ga.dot(qc),l=va.dot(qc);if(c<=0&&l<=0)return t.copy(i);jc.subVectors(e,r);let h=ga.dot(jc),u=va.dot(jc);if(h>=0&&u<=h)return t.copy(r);let p=c*u-h*l;if(p<=0&&c>=0&&h<=0)return s=c/(c-h),t.copy(i).addScaledVector(ga,s);Yc.subVectors(e,a);let d=ga.dot(Yc),g=va.dot(Yc);if(g>=0&&d<=g)return t.copy(a);let f=d*l-c*g;if(f<=0&&l>=0&&g<=0)return o=l/(l-g),t.copy(i).addScaledVector(va,o);let _=h*g-d*u;if(_<=0&&u-h>=0&&d-g>=0)return pp.subVectors(a,r),o=(u-h)/(u-h+(d-g)),t.copy(r).addScaledVector(pp,o);let m=1/(_+f+p);return s=f*m,o=p*m,t.copy(i).addScaledVector(ga,s).addScaledVector(va,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Mn=class{constructor(e=new k(1/0,1/0,1/0),t=new k(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(Jn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(Jn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=Jn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let a=i.getAttribute("position");if(t===!0&&a!==void 0&&e.isInstancedMesh!==!0)for(let s=0,o=a.count;s<o;s++)e.isMesh===!0?e.getVertexPosition(s,Jn):Jn.fromBufferAttribute(a,s),Jn.applyMatrix4(e.matrixWorld),this.expandByPoint(Jn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Eo.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Eo.copy(i.boundingBox)),Eo.applyMatrix4(e.matrixWorld),this.union(Eo)}let r=e.children;for(let a=0,s=r.length;a<s;a++)this.expandByObject(r[a],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Jn),Jn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(ps),To.subVectors(this.max,ps),ya.subVectors(e.a,ps),xa.subVectors(e.b,ps),_a.subVectors(e.c,ps),ar.subVectors(xa,ya),sr.subVectors(_a,xa),Ir.subVectors(ya,_a);let t=[0,-ar.z,ar.y,0,-sr.z,sr.y,0,-Ir.z,Ir.y,ar.z,0,-ar.x,sr.z,0,-sr.x,Ir.z,0,-Ir.x,-ar.y,ar.x,0,-sr.y,sr.x,0,-Ir.y,Ir.x,0];return!!Kc(t,ya,xa,_a,To)&&(t=[1,0,0,0,1,0,0,0,1],!!Kc(t,ya,xa,_a,To)&&(Ao.crossVectors(ar,sr),t=[Ao.x,Ao.y,Ao.z],Kc(t,ya,xa,_a,To)))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Jn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=.5*this.getSize(Jn).length()),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(Fi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Fi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Fi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Fi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Fi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Fi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Fi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Fi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Fi)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Fi=[new k,new k,new k,new k,new k,new k,new k,new k],Jn=new k,Eo=new Mn,ya=new k,xa=new k,_a=new k,ar=new k,sr=new k,Ir=new k,ps=new k,To=new k,Ao=new k,Lr=new k;function Kc(n,e,t,i,r){for(let a=0,s=n.length-3;a<=s;a+=3){Lr.fromArray(n,a);let o=r.x*Math.abs(Lr.x)+r.y*Math.abs(Lr.y)+r.z*Math.abs(Lr.z),c=e.dot(Lr),l=t.dot(Lr),h=i.dot(Lr);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}var sx=Kg();function Kg(){let n=new ArrayBuffer(4),e=new Float32Array(n),t=new Uint32Array(n),i=new Uint32Array(512),r=new Uint32Array(512);for(let c=0;c<256;++c){let l=c-127;l<-27?(i[c]=0,i[256|c]=32768,r[c]=24,r[256|c]=24):l<-14?(i[c]=1024>>-l-14,i[256|c]=1024>>-l-14|32768,r[c]=-l-1,r[256|c]=-l-1):l<=15?(i[c]=l+15<<10,i[256|c]=l+15<<10|32768,r[c]=13,r[256|c]=13):l<128?(i[c]=31744,i[256|c]=64512,r[c]=24,r[256|c]=24):(i[c]=31744,i[256|c]=64512,r[c]=13,r[256|c]=13)}let a=new Uint32Array(2048),s=new Uint32Array(64),o=new Uint32Array(64);for(let c=1;c<1024;++c){let l=c<<13,h=0;for(;!(8388608&l);)l<<=1,h-=8388608;l&=-8388609,h+=947912704,a[c]=l|h}for(let c=1024;c<2048;++c)a[c]=939524096+(c-1024<<13);for(let c=1;c<31;++c)s[c]=c<<23;s[31]=1199570944,s[32]=2147483648;for(let c=33;c<63;++c)s[c]=2147483648+(c-32<<23);s[63]=3347054592;for(let c=1;c<64;++c)c!==32&&(o[c]=1024);return{floatView:e,uint32View:t,baseTable:i,shiftTable:r,mantissaTable:a,exponentTable:s,offsetTable:o}}var zt=new k,Co=new de,Qg=0,_n=class extends xi{constructor(e,t,i=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Qg++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=gh,this.updateRanges=[],this.gpuType=zn,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let r=0,a=this.itemSize;r<a;r++)this.array[e+r]=t.array[i+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)Co.fromBufferAttribute(this,t),Co.applyMatrix3(e),this.setXY(t,Co.x,Co.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)zt.fromBufferAttribute(this,t),zt.applyMatrix3(e),this.setXYZ(t,zt.x,zt.y,zt.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)zt.fromBufferAttribute(this,t),zt.applyMatrix4(e),this.setXYZ(t,zt.x,zt.y,zt.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)zt.fromBufferAttribute(this,t),zt.applyNormalMatrix(e),this.setXYZ(t,zt.x,zt.y,zt.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)zt.fromBufferAttribute(this,t),zt.transformDirection(e),this.setXYZ(t,zt.x,zt.y,zt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=wa(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=mn(i,this.array)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=wa(t,this.array)),t}setX(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=wa(t,this.array)),t}setY(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=wa(t,this.array)),t}setZ(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=wa(t,this.array)),t}setW(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=mn(t,this.array),i=mn(i,this.array)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,r){return e*=this.itemSize,this.normalized&&(t=mn(t,this.array),i=mn(i,this.array),r=mn(r,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this}setXYZW(e,t,i,r,a){return e*=this.itemSize,this.normalized&&(t=mn(t,this.array),i=mn(i,this.array),r=mn(r,this.array),a=mn(a,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this.array[e+3]=a,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==gh&&(e.usage=this.usage),e}dispose(){this.dispatchEvent({type:"dispose"})}};var Cs=class extends _n{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var Rs=class extends _n{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var Le=class extends _n{constructor(e,t,i){super(new Float32Array(e),t,i)}},e0=new Mn,fs=new k,Qc=new k,kn=class{constructor(e=new k,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):e0.setFromPoints(e).getCenter(i);let r=0;for(let a=0,s=e.length;a<s;a++)r=Math.max(r,i.distanceToSquared(e[a]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;fs.subVectors(e,this.center);let t=fs.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),r=.5*(i-this.radius);this.center.addScaledVector(fs,r/i),this.radius+=r}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Qc.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(fs.copy(e.center).add(Qc)),this.expandByPoint(fs.copy(e.center).sub(Qc))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},t0=0,Fn=new Be,eh=new Qt,Ma=new k,An=new Mn,ms=new Mn,jt=new k,pt=class n extends xi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:t0++}),this.uuid=Zr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new((function(t){for(let i=t.length-1;i>=0;--i)if(t[i]>=65535)return!0;return!1})(e)?Rs:Cs)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let a=new Ve().getNormalMatrix(e);i.applyNormalMatrix(a),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Fn.makeRotationFromQuaternion(e),this.applyMatrix4(Fn),this}rotateX(e){return Fn.makeRotationX(e),this.applyMatrix4(Fn),this}rotateY(e){return Fn.makeRotationY(e),this.applyMatrix4(Fn),this}rotateZ(e){return Fn.makeRotationZ(e),this.applyMatrix4(Fn),this}translate(e,t,i){return Fn.makeTranslation(e,t,i),this.applyMatrix4(Fn),this}scale(e,t,i){return Fn.makeScale(e,t,i),this.applyMatrix4(Fn),this}lookAt(e){return eh.lookAt(e),eh.updateMatrix(),this.applyMatrix4(eh.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ma).negate(),this.translate(Ma.x,Ma.y,Ma.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let r=0,a=e.length;r<a;r++){let s=e[r];i.push(s.x,s.y,s.z||0)}this.setAttribute("position",new Le(i,3))}else{let i=Math.min(e.length,t.count);for(let r=0;r<i;r++){let a=e[r];t.setXYZ(r,a.x,a.y,a.z||0)}e.length>t.count&&De("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Mn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)return Ue("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),void this.boundingBox.set(new k(-1/0,-1/0,-1/0),new k(1/0,1/0,1/0));if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,r=t.length;i<r;i++){let a=t[i];An.setFromBufferAttribute(a),this.morphTargetsRelative?(jt.addVectors(this.boundingBox.min,An.min),this.boundingBox.expandByPoint(jt),jt.addVectors(this.boundingBox.max,An.max),this.boundingBox.expandByPoint(jt)):(this.boundingBox.expandByPoint(An.min),this.boundingBox.expandByPoint(An.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ue('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new kn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)return Ue("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),void this.boundingSphere.set(new k,1/0);if(e){let i=this.boundingSphere.center;if(An.setFromBufferAttribute(e),t)for(let a=0,s=t.length;a<s;a++){let o=t[a];ms.setFromBufferAttribute(o),this.morphTargetsRelative?(jt.addVectors(An.min,ms.min),An.expandByPoint(jt),jt.addVectors(An.max,ms.max),An.expandByPoint(jt)):(An.expandByPoint(ms.min),An.expandByPoint(ms.max))}An.getCenter(i);let r=0;for(let a=0,s=e.count;a<s;a++)jt.fromBufferAttribute(e,a),r=Math.max(r,i.distanceToSquared(jt));if(t)for(let a=0,s=t.length;a<s;a++){let o=t[a],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)jt.fromBufferAttribute(o,l),c&&(Ma.fromBufferAttribute(e,l),jt.add(Ma)),r=Math.max(r,i.distanceToSquared(jt))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Ue('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0)return void Ue("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");let i=t.position,r=t.normal,a=t.uv,s=this.getAttribute("tangent");s!==void 0&&s.count===i.count||(s=new _n(new Float32Array(4*i.count),4),this.setAttribute("tangent",s));let o=[],c=[];for(let L=0;L<i.count;L++)o[L]=new k,c[L]=new k;let l=new k,h=new k,u=new k,p=new de,d=new de,g=new de,f=new k,_=new k;function m(L,P,E){l.fromBufferAttribute(i,L),h.fromBufferAttribute(i,P),u.fromBufferAttribute(i,E),p.fromBufferAttribute(a,L),d.fromBufferAttribute(a,P),g.fromBufferAttribute(a,E),h.sub(l),u.sub(l),d.sub(p),g.sub(p);let B=1/(d.x*g.y-g.x*d.y);isFinite(B)&&(f.copy(h).multiplyScalar(g.y).addScaledVector(u,-d.y).multiplyScalar(B),_.copy(u).multiplyScalar(d.x).addScaledVector(h,-g.x).multiplyScalar(B),o[L].add(f),o[P].add(f),o[E].add(f),c[L].add(_),c[P].add(_),c[E].add(_))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let L=0,P=v.length;L<P;++L){let E=v[L],B=E.start;for(let y=B,U=B+E.count;y<U;y+=3)m(e.getX(y+0),e.getX(y+1),e.getX(y+2))}let M=new k,b=new k,S=new k,x=new k;function T(L){S.fromBufferAttribute(r,L),x.copy(S);let P=o[L];M.copy(P),M.sub(S.multiplyScalar(S.dot(P))).normalize(),b.crossVectors(x,P);let E=b.dot(c[L])<0?-1:1;s.setXYZW(L,M.x,M.y,M.z,E)}for(let L=0,P=v.length;L<P;++L){let E=v[L],B=E.start;for(let y=B,U=B+E.count;y<U;y+=3)T(e.getX(y+0)),T(e.getX(y+1)),T(e.getX(y+2))}this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==t.count)i=new _n(new Float32Array(3*t.count),3),this.setAttribute("normal",i);else for(let p=0,d=i.count;p<d;p++)i.setXYZ(p,0,0,0);let r=new k,a=new k,s=new k,o=new k,c=new k,l=new k,h=new k,u=new k;if(e)for(let p=0,d=e.count;p<d;p+=3){let g=e.getX(p+0),f=e.getX(p+1),_=e.getX(p+2);r.fromBufferAttribute(t,g),a.fromBufferAttribute(t,f),s.fromBufferAttribute(t,_),h.subVectors(s,a),u.subVectors(r,a),h.cross(u),o.fromBufferAttribute(i,g),c.fromBufferAttribute(i,f),l.fromBufferAttribute(i,_),o.add(h),c.add(h),l.add(h),i.setXYZ(g,o.x,o.y,o.z),i.setXYZ(f,c.x,c.y,c.z),i.setXYZ(_,l.x,l.y,l.z)}else for(let p=0,d=t.count;p<d;p+=3)r.fromBufferAttribute(t,p+0),a.fromBufferAttribute(t,p+1),s.fromBufferAttribute(t,p+2),h.subVectors(s,a),u.subVectors(r,a),h.cross(u),i.setXYZ(p+0,h.x,h.y,h.z),i.setXYZ(p+1,h.x,h.y,h.z),i.setXYZ(p+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)jt.fromBufferAttribute(e,t),jt.normalize(),e.setXYZ(t,jt.x,jt.y,jt.z)}toNonIndexed(){function e(o,c){let l=o.array,h=o.itemSize,u=o.normalized,p=new l.constructor(c.length*h),d=0,g=0;for(let f=0,_=c.length;f<_;f++){d=o.isInterleavedBufferAttribute?c[f]*o.data.stride+o.offset:c[f]*h;for(let m=0;m<h;m++)p[g++]=l[d++]}return new _n(p,h,u)}if(this.index===null)return De("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new n,i=this.index.array,r=this.attributes;for(let o in r){let c=e(r[o],i);t.setAttribute(o,c)}let a=this.morphAttributes;for(let o in a){let c=[],l=a[o];for(let h=0,u=l.length;h<u;h++){let p=e(l[h],i);c.push(p)}t.morphAttributes[o]=c}t.morphTargetsRelative=this.morphTargetsRelative;let s=this.groups;for(let o=0,c=s.length;o<c;o++){let l=s[o];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(e[l]=c[l]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let c in i){let l=i[c];e.data.attributes[c]=l.toJSON(e.data)}let r={},a=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,p=l.length;u<p;u++){let d=l[u];h.push(d.toJSON(e.data))}h.length>0&&(r[c]=h,a=!0)}a&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let s=this.groups;s.length>0&&(e.data.groups=JSON.parse(JSON.stringify(s)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone());let r=e.attributes;for(let l in r){let h=r[l];this.setAttribute(l,h.clone(t))}let a=e.morphAttributes;for(let l in a){let h=[],u=a[l];for(let p=0,d=u.length;p<d;p++)h.push(u[p].clone(t));this.morphAttributes[l]=h}this.morphTargetsRelative=e.morphTargetsRelative;let s=e.groups;for(let l=0,h=s.length;l<h;l++){let u=s[l];this.addGroup(u.start,u.count,u.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var ox=new k;var n0=0,Hi=class extends xi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:n0++}),this.uuid=Zr(),this.name="",this.type="Material",this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new we(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ur,this.stencilZFail=Ur,this.stencilZPass=Ur,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let i=e[t];if(i===void 0){De(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r!==void 0?r&&r.isColor?r.set(i):r&&r.isVector2&&i&&i.isVector2||r&&r.isEuler&&i&&i.isEuler||r&&r.isVector3&&i&&i.isVector3?r.copy(i):this[t]=i:De(`Material: '${t}' is not a property of THREE.${this.type}.`)}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};function r(a){let s=[];for(let o in a){let c=a[o];delete c.metadata,s.push(c)}return s}if(i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==1&&(i.blending=this.blending),this.side!==0&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==204&&(i.blendSrc=this.blendSrc),this.blendDst!==205&&(i.blendDst=this.blendDst),this.blendEquation!==100&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==3&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==519&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Ur&&(i.stencilFail=this.stencilFail),this.stencilZFail!==Ur&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==Ur&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.allowOverride===!1&&(i.allowOverride=!1),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData),t){let a=r(e.textures),s=r(e.images);a.length>0&&(i.textures=a),s.length>0&&(i.images=s)}return i}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new we().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessRange=e.iridescenceThicknessRange),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let i=e.normalScale;Array.isArray(i)===!1&&(i=[i,i]),this.normalScale=new de().fromArray(i)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new de().fromArray(e.clearcoatNormalScale)),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,i=null;if(t!==null){let r=t.length;i=new Array(r);for(let a=0;a!==r;++a)i[a]=t[a].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}};var lx=new k,cx=new k,hx=new k,ux=new de,dx=new de,px=new Be,fx=new k,mx=new k,gx=new k,vx=new de,yx=new de,xx=new de;var _x=new k,Mx=new k;var Bi=new k,th=new k,Ro=new k,or=new k,nh=new k,Po=new k,ih=new k,pr=class{constructor(e=new k,t=new k(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Bi)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=Bi.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Bi.copy(this.origin).addScaledVector(this.direction,t),Bi.distanceToSquared(e))}distanceSqToSegment(e,t,i,r){th.copy(e).add(t).multiplyScalar(.5),Ro.copy(t).sub(e).normalize(),or.copy(this.origin).sub(th);let a=.5*e.distanceTo(t),s=-this.direction.dot(Ro),o=or.dot(this.direction),c=-or.dot(Ro),l=or.lengthSq(),h=Math.abs(1-s*s),u,p,d,g;if(h>0)if(u=s*c-o,p=s*o-c,g=a*h,u>=0)if(p>=-g)if(p<=g){let f=1/h;u*=f,p*=f,d=u*(u+s*p+2*o)+p*(s*u+p+2*c)+l}else p=a,u=Math.max(0,-(s*p+o)),d=-u*u+p*(p+2*c)+l;else p=-a,u=Math.max(0,-(s*p+o)),d=-u*u+p*(p+2*c)+l;else p<=-g?(u=Math.max(0,-(-s*a+o)),p=u>0?-a:Math.min(Math.max(-a,-c),a),d=-u*u+p*(p+2*c)+l):p<=g?(u=0,p=Math.min(Math.max(-a,-c),a),d=p*(p+2*c)+l):(u=Math.max(0,-(s*a+o)),p=u>0?a:Math.min(Math.max(-a,-c),a),d=-u*u+p*(p+2*c)+l);else p=s>0?-a:a,u=Math.max(0,-(s*p+o)),d=-u*u+p*(p+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(th).addScaledVector(Ro,p),d}intersectSphere(e,t){Bi.subVectors(e.center,this.origin);let i=Bi.dot(this.direction),r=Bi.dot(Bi)-i*i,a=e.radius*e.radius;if(r>a)return null;let s=Math.sqrt(a-r),o=i-s,c=i+s;return c<0?null:o<0?this.at(c,t):this.at(o,t)}intersectsSphere(e){return!(e.radius<0)&&this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){let i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0?!0:e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,r,a,s,o,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,p=this.origin;return l>=0?(i=(e.min.x-p.x)*l,r=(e.max.x-p.x)*l):(i=(e.max.x-p.x)*l,r=(e.min.x-p.x)*l),h>=0?(a=(e.min.y-p.y)*h,s=(e.max.y-p.y)*h):(a=(e.max.y-p.y)*h,s=(e.min.y-p.y)*h),i>s||a>r?null:((a>i||isNaN(i))&&(i=a),(s<r||isNaN(r))&&(r=s),u>=0?(o=(e.min.z-p.z)*u,c=(e.max.z-p.z)*u):(o=(e.max.z-p.z)*u,c=(e.min.z-p.z)*u),i>c||o>r?null:((o>i||i!=i)&&(i=o),(c<r||r!=r)&&(r=c),r<0?null:this.at(i>=0?i:r,t)))}intersectsBox(e){return this.intersectBox(e,Bi)!==null}intersectTriangle(e,t,i,r,a){nh.subVectors(t,e),Po.subVectors(i,e),ih.crossVectors(nh,Po);let s,o=this.direction.dot(ih);if(o>0){if(r)return null;s=1}else{if(!(o<0))return null;s=-1,o=-o}or.subVectors(this.origin,e);let c=s*this.direction.dot(Po.crossVectors(or,Po));if(c<0)return null;let l=s*this.direction.dot(nh.cross(or));if(l<0||c+l>o)return null;let h=-s*or.dot(ih);return h<0?null:this.at(h/o,a)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},en=class extends Hi{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new we(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kn,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},fp=new Be,Dr=new pr,Io=new kn,mp=new k,Lo=new k,Do=new k,No=new k,rh=new k,Uo=new k,gp=new k,Oo=new k,Tt=class extends Qt{constructor(e=new pt,t=new en){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let i=e[t[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){let s=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[s]=r}}}}getVertexPosition(e,t){let i=this.geometry,r=i.attributes.position,a=i.morphAttributes.position,s=i.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(a&&o){Uo.set(0,0,0);for(let c=0,l=a.length;c<l;c++){let h=o[c],u=a[c];h!==0&&(rh.fromBufferAttribute(u,e),s?Uo.addScaledVector(rh,h):Uo.addScaledVector(rh.sub(t),h))}t.add(Uo)}return t}raycast(e,t){let i=this.geometry,r=this.material,a=this.matrixWorld;if(r!==void 0){if(i.boundingSphere===null&&i.computeBoundingSphere(),Io.copy(i.boundingSphere),Io.applyMatrix4(a),Dr.copy(e.ray).recast(e.near),Io.containsPoint(Dr.origin)===!1&&(Dr.intersectSphere(Io,mp)===null||Dr.origin.distanceToSquared(mp)>(e.far-e.near)**2))return;fp.copy(a).invert(),Dr.copy(e.ray).applyMatrix4(fp),i.boundingBox!==null&&Dr.intersectsBox(i.boundingBox)===!1||this._computeIntersections(e,t,Dr)}}_computeIntersections(e,t,i){let r,a=this.geometry,s=this.material,o=a.index,c=a.attributes.position,l=a.attributes.uv,h=a.attributes.uv1,u=a.attributes.normal,p=a.groups,d=a.drawRange;if(o!==null)if(Array.isArray(s))for(let g=0,f=p.length;g<f;g++){let _=p[g],m=s[_.materialIndex];for(let v=Math.max(_.start,d.start),M=Math.min(o.count,Math.min(_.start+_.count,d.start+d.count));v<M;v+=3)r=Fo(this,m,e,i,l,h,u,o.getX(v),o.getX(v+1),o.getX(v+2)),r&&(r.faceIndex=Math.floor(v/3),r.face.materialIndex=_.materialIndex,t.push(r))}else for(let g=Math.max(0,d.start),f=Math.min(o.count,d.start+d.count);g<f;g+=3)r=Fo(this,s,e,i,l,h,u,o.getX(g),o.getX(g+1),o.getX(g+2)),r&&(r.faceIndex=Math.floor(g/3),t.push(r));else if(c!==void 0)if(Array.isArray(s))for(let g=0,f=p.length;g<f;g++){let _=p[g],m=s[_.materialIndex];for(let v=Math.max(_.start,d.start),M=Math.min(c.count,Math.min(_.start+_.count,d.start+d.count));v<M;v+=3)r=Fo(this,m,e,i,l,h,u,v,v+1,v+2),r&&(r.faceIndex=Math.floor(v/3),r.face.materialIndex=_.materialIndex,t.push(r))}else for(let g=Math.max(0,d.start),f=Math.min(c.count,d.start+d.count);g<f;g+=3)r=Fo(this,s,e,i,l,h,u,g,g+1,g+2),r&&(r.faceIndex=Math.floor(g/3),t.push(r))}};function Fo(n,e,t,i,r,a,s,o,c,l){n.getVertexPosition(o,Lo),n.getVertexPosition(c,Do),n.getVertexPosition(l,No);let h=(function(u,p,d,g,f,_,m,v){let M;if(M=p.side===1?g.intersectTriangle(m,_,f,!0,v):g.intersectTriangle(f,_,m,p.side===0,v),M===null)return null;Oo.copy(v),Oo.applyMatrix4(u.matrixWorld);let b=d.ray.origin.distanceTo(Oo);return b<d.near||b>d.far?null:{distance:b,point:Oo.clone(),object:u}})(n,e,t,i,Lo,Do,No,gp);if(h){let u=new k;ki.getBarycoord(gp,Lo,Do,No,u),r&&(h.uv=ki.getInterpolatedAttribute(r,o,c,l,u,new de)),a&&(h.uv1=ki.getInterpolatedAttribute(a,o,c,l,u,new de)),s&&(h.normal=ki.getInterpolatedAttribute(s,o,c,l,u,new k),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let p={a:o,b:c,c:l,normal:new k,materialIndex:0};ki.getNormal(Lo,Do,No,p.normal),h.face=p,h.barycoord=u}return h}var bx=new ft,Sx=new ft,wx=new ft,Ex=new ft,Tx=new Be,Ax=new k,Cx=new kn,Rx=new Be,Px=new pr;var Qn=class extends xn{constructor(e=null,t=1,i=1,r,a,s,o,c,l=1003,h=1003,u,p){super(null,s,o,c,l,h,r,a,u,p),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Ix=new Be,Lx=new Be;var Ps=class extends _n{constructor(e,t,i,r=1){super(e,t,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},ba=new Be,vp=new Be,Bo=[],yp=new Mn,i0=new Be,gs=new Tt,vs=new kn,_i=class extends Tt{constructor(e,t,i){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Ps(new Float32Array(16*i),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let r=0;r<i;r++)this.setMatrixAt(r,i0)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Mn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,ba),yp.copy(e.boundingBox).applyMatrix4(ba),this.boundingBox.union(yp)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new kn),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,ba),vs.copy(e.boundingSphere).applyMatrix4(ba),this.boundingSphere.union(vs)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,3*e)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,16*e)}getMorphAt(e,t){let i=t.morphTargetInfluences,r=this.morphTexture.source.data.data,a=e*(i.length+1)+1;for(let s=0;s<i.length;s++)i[s]=r[a+s]}raycast(e,t){let i=this.matrixWorld,r=this.count;if(gs.geometry=this.geometry,gs.material=this.material,gs.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),vs.copy(this.boundingSphere),vs.applyMatrix4(i),e.ray.intersectsSphere(vs)!==!1))for(let a=0;a<r;a++){this.getMatrixAt(a,ba),vp.multiplyMatrices(i,ba),gs.matrixWorld=vp,gs.raycast(e,Bo);for(let s=0,o=Bo.length;s<o;s++){let c=Bo[s];c.instanceId=a,c.object=this,t.push(c)}Bo.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new Ps(new Float32Array(3*this.instanceMatrix.count).fill(1),3)),t.toArray(this.instanceColor.array,3*e),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,16*e),this}setMorphAt(e,t){let i=t.morphTargetInfluences,r=i.length+1;this.morphTexture===null&&(this.morphTexture=new Qn(new Float32Array(r*this.count),r,this.count,Xa,zn));let a=this.morphTexture.source.data.data,s=0;for(let l=0;l<i.length;l++)s+=i[l];let o=this.geometry.morphTargetsRelative?1:1-s,c=r*e;return a[c]=o,a.set(i,c+1),this}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},ah=new k,r0=new k,a0=new Ve,vi=class{constructor(e=new k(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,r){return this.normal.set(e,t,i),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){let r=ah.subVectors(i,t).cross(r0.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,i=!0){let r=e.delta(ah),a=this.normal.dot(r);if(a===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let s=-(e.start.dot(this.normal)+this.constant)/a;return i===!0&&(s<0||s>1)?null:t.copy(e.start).addScaledVector(r,s)}intersectsLine(e){let t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let i=t||a0.getNormalMatrix(e),r=this.coplanarPoint(ah).applyMatrix4(e),a=this.normal.applyMatrix3(i).normalize();return this.constant=-r.dot(a),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}},Nr=new kn,s0=new de(.5,.5),ko=new k,Vi=class{constructor(e=new vi,t=new vi,i=new vi,r=new vi,a=new vi,s=new vi){this.planes=[e,t,i,r,a,s]}set(e,t,i,r,a,s){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(i),o[3].copy(r),o[4].copy(a),o[5].copy(s),this}copy(e){let t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=2e3,i=!1){let r=this.planes,a=e.elements,s=a[0],o=a[1],c=a[2],l=a[3],h=a[4],u=a[5],p=a[6],d=a[7],g=a[8],f=a[9],_=a[10],m=a[11],v=a[12],M=a[13],b=a[14],S=a[15];if(r[0].setComponents(l-s,d-h,m-g,S-v).normalize(),r[1].setComponents(l+s,d+h,m+g,S+v).normalize(),r[2].setComponents(l+o,d+u,m+f,S+M).normalize(),r[3].setComponents(l-o,d-u,m-f,S-M).normalize(),i)r[4].setComponents(c,p,_,b).normalize(),r[5].setComponents(l-c,d-p,m-_,S-b).normalize();else if(r[4].setComponents(l-c,d-p,m-_,S-b).normalize(),t===Gi)r[5].setComponents(l+c,d+p,m+_,S+b).normalize();else{if(t!==Aa)throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);r[5].setComponents(c,p,_,b).normalize()}return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Nr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Nr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Nr)}intersectsSprite(e){Nr.center.set(0,0,0);let t=s0.distanceTo(e.center);return Nr.radius=.7071067811865476+t,Nr.applyMatrix4(e.matrixWorld),this.intersectsSphere(Nr)}intersectsSphere(e){let t=this.planes,i=e.center,r=-e.radius;for(let a=0;a<6;a++)if(t[a].distanceToPoint(i)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let i=0;i<6;i++){let r=t[i];if(ko.x=r.normal.x>0?e.max.x:e.min.x,ko.y=r.normal.y>0?e.max.y:e.min.y,ko.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(ko)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},xp=new Be,nl=class n{constructor(){this.coordinateSystem=Gi,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,i=this._frustums;for(let r=0;r<t.length;r++){let a=t[r];xp.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse),i[r]===void 0&&(i[r]=new Vi),i[r].setFromProjectionMatrix(xp,a.coordinateSystem,a.reversedDepth)}return this._count=t.length,this}intersectsObject(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,i=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new Vi),t[r].copy(i[r]);return this._count=e._count,this}clone(){return new n().copy(this)}};var yh=class{constructor(){this.index=0,this.pool=[],this.list=[]}push(e,t,i,r){let a=this.pool,s=this.list;this.index>=a.length&&a.push({start:-1,count:-1,z:-1,index:-1});let o=a[this.index];s.push(o),this.index++,o.start=e,o.count=t,o.z=i,o.index=r}reset(){this.list.length=0,this.index=0}},Dx=new Be,Nx=new we(1,1,1),Ux=new Vi,Ox=new nl,Fx=new Mn,Bx=new kn,kx=new k,zx=new k,Gx=new k,Hx=new yh,Vx=new Tt;var Wx=new k,Xx=new k,qx=new Be,jx=new pr,Yx=new kn,$x=new k,Zx=new k;var Jx=new k,Kx=new k;var Da=class extends Hi{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new we(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},_p=new Be,xh=new pr,zo=new kn,Go=new k,Is=class extends Qt{constructor(e=new pt,t=new Da){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}raycast(e,t){let i=this.geometry,r=this.matrixWorld,a=e.params.Points.threshold,s=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),zo.copy(i.boundingSphere),zo.applyMatrix4(r),zo.radius+=a,e.ray.intersectsSphere(zo)===!1)return;_p.copy(r).invert(),xh.copy(e.ray).applyMatrix4(_p);let o=a/((this.scale.x+this.scale.y+this.scale.z)/3),c=o*o,l=i.index,h=i.attributes.position;if(l!==null)for(let u=Math.max(0,s.start),p=Math.min(l.count,s.start+s.count);u<p;u++){let d=l.getX(u);Go.fromBufferAttribute(h,d),Mp(Go,d,c,r,e,t,this)}else for(let u=Math.max(0,s.start),p=Math.min(h.count,s.start+s.count);u<p;u++)Go.fromBufferAttribute(h,u),Mp(Go,u,c,r,e,t,this)}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let i=e[t[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){let s=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[s]=r}}}}};function Mp(n,e,t,i,r,a,s){let o=xh.distanceSqToPoint(n);if(o<t){let c=new k;xh.closestPointToPoint(n,c),c.applyMatrix4(i);let l=r.ray.origin.distanceTo(c);if(l<r.near||l>r.far)return;a.push({distance:l,distanceToRay:Math.sqrt(o),point:c,index:e,face:null,faceIndex:null,barycoord:null,object:s})}}var Ls=class extends xn{constructor(e=[],t=301,i,r,a,s,o,c,l,h){super(e,t,i,r,a,s,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}};var Wi=class extends xn{constructor(e,t,i=1014,r,a,s,o=1003,c=1003,l,h=1026,u=1){if(h!==xr&&h!==1027)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");super({width:e,height:t,depth:u},r,a,s,o,c,h,i,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Pa(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}},il=class extends Wi{constructor(e,t=1014,i=301,r,a,s=1003,o=1003,c,l=1026){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,i,r,a,s,o,c,l),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Ds=class extends xn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Br=class n extends pt{constructor(e=1,t=1,i=1,r=1,a=1,s=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:r,heightSegments:a,depthSegments:s};let o=this;r=Math.floor(r),a=Math.floor(a),s=Math.floor(s);let c=[],l=[],h=[],u=[],p=0,d=0;function g(f,_,m,v,M,b,S,x,T,L,P){let E=b/T,B=S/L,y=b/2,U=S/2,D=x/2,C=T+1,I=L+1,N=0,X=0,J=new k;for(let W=0;W<I;W++){let $=W*B-U;for(let H=0;H<C;H++){let V=H*E-y;J[f]=V*v,J[_]=$*M,J[m]=D,l.push(J.x,J.y,J.z),J[f]=0,J[_]=0,J[m]=x>0?1:-1,h.push(J.x,J.y,J.z),u.push(H/T),u.push(1-W/L),N+=1}}for(let W=0;W<L;W++)for(let $=0;$<T;$++){let H=p+$+C*W,V=p+$+C*(W+1),Z=p+($+1)+C*(W+1),ee=p+($+1)+C*W;c.push(H,V,ee),c.push(V,Z,ee),X+=6}o.addGroup(d,X,P),d+=X,p+=N}g("z","y","x",-1,-1,i,t,e,s,a,0),g("z","y","x",1,-1,i,t,-e,s,a,1),g("x","z","y",1,1,e,i,t,r,s,2),g("x","z","y",1,-1,e,i,-t,r,s,3),g("x","y","z",1,-1,e,t,i,r,a,4),g("x","y","z",-1,-1,e,t,-i,r,a,5),this.setIndex(c),this.setAttribute("position",new Le(l,3)),this.setAttribute("normal",new Le(h,3)),this.setAttribute("uv",new Le(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},Xi=class n extends pt{constructor(e=1,t=1,i=4,r=8,a=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:i,radialSegments:r,heightSegments:a},t=Math.max(0,t),i=Math.max(1,Math.floor(i)),r=Math.max(3,Math.floor(r)),a=Math.max(1,Math.floor(a));let s=[],o=[],c=[],l=[],h=t/2,u=Math.PI/2*e,p=t,d=2*u+p,g=2*i+a,f=r+1,_=new k,m=new k;for(let v=0;v<=g;v++){let M=0,b=0,S=0,x=0;if(v<=i){let P=v/i,E=P*Math.PI/2;b=-h-e*Math.cos(E),S=e*Math.sin(E),x=-e*Math.cos(E),M=P*u}else if(v<=i+a){let P=(v-i)/a;b=P*t-h,S=e,x=0,M=u+P*p}else{let P=(v-i-a)/i,E=P*Math.PI/2;b=h+e*Math.sin(E),S=e*Math.cos(E),x=e*Math.sin(E),M=u+p+P*u}let T=Math.max(0,Math.min(1,M/d)),L=0;v===0?L=.5/r:v===g&&(L=-.5/r);for(let P=0;P<=r;P++){let E=P/r,B=E*Math.PI*2,y=Math.sin(B),U=Math.cos(B);m.x=-S*U,m.y=b,m.z=S*y,o.push(m.x,m.y,m.z),_.set(-S*U,x,S*y),_.normalize(),c.push(_.x,_.y,_.z),l.push(E+L,T)}if(v>0){let P=(v-1)*f;for(let E=0;E<r;E++){let B=P+E,y=P+E+1,U=v*f+E,D=v*f+E+1;s.push(B,y,U),s.push(y,D,U)}}}this.setIndex(s),this.setAttribute("position",new Le(o,3)),this.setAttribute("normal",new Le(c,3)),this.setAttribute("uv",new Le(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},rl=class n extends pt{constructor(e=1,t=32,i=0,r=2*Math.PI){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:i,thetaLength:r},t=Math.max(3,t);let a=[],s=[],o=[],c=[],l=new k,h=new de;s.push(0,0,0),o.push(0,0,1),c.push(.5,.5);for(let u=0,p=3;u<=t;u++,p+=3){let d=i+u/t*r;l.x=e*Math.cos(d),l.y=e*Math.sin(d),s.push(l.x,l.y,l.z),o.push(0,0,1),h.x=(s[p]/e+1)/2,h.y=(s[p+1]/e+1)/2,c.push(h.x,h.y)}for(let u=1;u<=t;u++)a.push(u,u+1,0);this.setIndex(a),this.setAttribute("position",new Le(s,3)),this.setAttribute("normal",new Le(o,3)),this.setAttribute("uv",new Le(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Vt=class n extends pt{constructor(e=1,t=1,i=1,r=32,a=1,s=!1,o=0,c=2*Math.PI){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:r,heightSegments:a,openEnded:s,thetaStart:o,thetaLength:c};let l=this;r=Math.floor(r),a=Math.floor(a);let h=[],u=[],p=[],d=[],g=0,f=[],_=i/2,m=0;function v(M){let b=g,S=new de,x=new k,T=0,L=M===!0?e:t,P=M===!0?1:-1;for(let B=1;B<=r;B++)u.push(0,_*P,0),p.push(0,P,0),d.push(.5,.5),g++;let E=g;for(let B=0;B<=r;B++){let y=B/r*c+o,U=Math.cos(y),D=Math.sin(y);x.x=L*D,x.y=_*P,x.z=L*U,u.push(x.x,x.y,x.z),p.push(0,P,0),S.x=.5*U+.5,S.y=.5*D*P+.5,d.push(S.x,S.y),g++}for(let B=0;B<r;B++){let y=b+B,U=E+B;M===!0?h.push(U,U+1,y):h.push(U+1,U,y),T+=3}l.addGroup(m,T,M===!0?1:2),m+=T}(function(){let M=new k,b=new k,S=0,x=(t-e)/i;for(let T=0;T<=a;T++){let L=[],P=T/a,E=P*(t-e)+e;for(let B=0;B<=r;B++){let y=B/r,U=y*c+o,D=Math.sin(U),C=Math.cos(U);b.x=E*D,b.y=-P*i+_,b.z=E*C,u.push(b.x,b.y,b.z),M.set(D,x,C).normalize(),p.push(M.x,M.y,M.z),d.push(y,1-P),L.push(g++)}f.push(L)}for(let T=0;T<r;T++)for(let L=0;L<a;L++){let P=f[L][T],E=f[L+1][T],B=f[L+1][T+1],y=f[L][T+1];(e>0||L!==0)&&(h.push(P,E,y),S+=3),(t>0||L!==a-1)&&(h.push(E,B,y),S+=3)}l.addGroup(m,S,0),m+=S})(),s===!1&&(e>0&&v(!0),t>0&&v(!1)),this.setIndex(h),this.setAttribute("position",new Le(u,3)),this.setAttribute("normal",new Le(p,3)),this.setAttribute("uv",new Le(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Pn=class n extends Vt{constructor(e=1,t=1,i=32,r=1,a=!1,s=0,o=2*Math.PI){super(0,e,t,i,r,a,s,o),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:i,heightSegments:r,openEnded:a,thetaStart:s,thetaLength:o}}static fromJSON(e){return new n(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},fr=class n extends pt{constructor(e=[],t=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:i,detail:r};let a=[],s=[];function o(d,g,f,_){let m=_+1,v=[];for(let M=0;M<=m;M++){v[M]=[];let b=d.clone().lerp(f,M/m),S=g.clone().lerp(f,M/m),x=m-M;for(let T=0;T<=x;T++)v[M][T]=T===0&&M===m?b:b.clone().lerp(S,T/x)}for(let M=0;M<m;M++)for(let b=0;b<2*(m-M)-1;b++){let S=Math.floor(b/2);b%2==0?(c(v[M][S+1]),c(v[M+1][S]),c(v[M][S])):(c(v[M][S+1]),c(v[M+1][S+1]),c(v[M+1][S]))}}function c(d){a.push(d.x,d.y,d.z)}function l(d,g){let f=3*d;g.x=e[f+0],g.y=e[f+1],g.z=e[f+2]}function h(d,g,f,_){_<0&&d.x===1&&(s[g]=d.x-1),f.x===0&&f.z===0&&(s[g]=_/2/Math.PI+.5)}function u(d){return Math.atan2(d.z,-d.x)}function p(d){return Math.atan2(-d.y,Math.sqrt(d.x*d.x+d.z*d.z))}(function(d){let g=new k,f=new k,_=new k;for(let m=0;m<t.length;m+=3)l(t[m+0],g),l(t[m+1],f),l(t[m+2],_),o(g,f,_,d)})(r),(function(d){let g=new k;for(let f=0;f<a.length;f+=3)g.x=a[f+0],g.y=a[f+1],g.z=a[f+2],g.normalize().multiplyScalar(d),a[f+0]=g.x,a[f+1]=g.y,a[f+2]=g.z})(i),(function(){let d=new k;for(let g=0;g<a.length;g+=3){d.x=a[g+0],d.y=a[g+1],d.z=a[g+2];let f=u(d)/2/Math.PI+.5,_=p(d)/Math.PI+.5;s.push(f,1-_)}(function(){let g=new k,f=new k,_=new k,m=new k,v=new de,M=new de,b=new de;for(let S=0,x=0;S<a.length;S+=9,x+=6){g.set(a[S+0],a[S+1],a[S+2]),f.set(a[S+3],a[S+4],a[S+5]),_.set(a[S+6],a[S+7],a[S+8]),v.set(s[x+0],s[x+1]),M.set(s[x+2],s[x+3]),b.set(s[x+4],s[x+5]),m.copy(g).add(f).add(_).divideScalar(3);let T=u(m);h(v,x+0,g,T),h(M,x+2,f,T),h(b,x+4,_,T)}})(),(function(){for(let g=0;g<s.length;g+=6){let f=s[g+0],_=s[g+2],m=s[g+4],v=Math.max(f,_,m),M=Math.min(f,_,m);v>.9&&M<.1&&(f<.2&&(s[g+0]+=1),_<.2&&(s[g+2]+=1),m<.2&&(s[g+4]+=1))}})()})(),this.setAttribute("position",new Le(a,3)),this.setAttribute("normal",new Le(a.slice(),3)),this.setAttribute("uv",new Le(s,2)),r===0?this.computeVertexNormals():this.normalizeNormals()}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.vertices,e.indices,e.radius,e.detail)}},mr=class n extends fr{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2,r=1/i;super([-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-r,-i,0,-r,i,0,r,-i,0,r,i,-r,-i,0,-r,i,0,r,-i,0,r,i,0,-i,0,-r,i,0,-r,-i,0,r,i,0,r],[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9],e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},Ho=new k,Vo=new k,sh=new k,Wo=new ki,al=class extends pt{constructor(e=null,t=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:e,thresholdAngle:t},e!==null){let r=Math.pow(10,4),a=Math.cos(Ea*t),s=e.getIndex(),o=e.getAttribute("position"),c=s?s.count:o.count,l=[0,0,0],h=["a","b","c"],u=new Array(3),p={},d=[];for(let g=0;g<c;g+=3){s?(l[0]=s.getX(g),l[1]=s.getX(g+1),l[2]=s.getX(g+2)):(l[0]=g,l[1]=g+1,l[2]=g+2);let{a:f,b:_,c:m}=Wo;if(f.fromBufferAttribute(o,l[0]),_.fromBufferAttribute(o,l[1]),m.fromBufferAttribute(o,l[2]),Wo.getNormal(sh),u[0]=`${Math.round(f.x*r)},${Math.round(f.y*r)},${Math.round(f.z*r)}`,u[1]=`${Math.round(_.x*r)},${Math.round(_.y*r)},${Math.round(_.z*r)}`,u[2]=`${Math.round(m.x*r)},${Math.round(m.y*r)},${Math.round(m.z*r)}`,u[0]!==u[1]&&u[1]!==u[2]&&u[2]!==u[0])for(let v=0;v<3;v++){let M=(v+1)%3,b=u[v],S=u[M],x=Wo[h[v]],T=Wo[h[M]],L=`${b}_${S}`,P=`${S}_${b}`;P in p&&p[P]?(sh.dot(p[P].normal)<=a&&(d.push(x.x,x.y,x.z),d.push(T.x,T.y,T.z)),p[P]=null):L in p||(p[L]={index0:l[v],index1:l[M],normal:sh.clone()})}}for(let g in p)if(p[g]){let{index0:f,index1:_}=p[g];Ho.fromBufferAttribute(o,f),Vo.fromBufferAttribute(o,_),d.push(Ho.x,Ho.y,Ho.z),d.push(Vo.x,Vo.y,Vo.z)}this.setAttribute("position",new Le(d,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}},In=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){De("Curve: .getPoint() not implemented.")}getPointAt(e,t){let i=this.getUtoTmapping(e);return this.getPoint(i,t)}getPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return t}getSpacedPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPointAt(i/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],i,r=this.getPoint(0),a=0;t.push(0);for(let s=1;s<=e;s++)i=this.getPoint(s/e),a+=i.distanceTo(r),t.push(a),r=i;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let i=this.getLengths(),r=0,a=i.length,s;s=t||e*i[a-1];let o,c=0,l=a-1;for(;c<=l;)if(r=Math.floor(c+(l-c)/2),o=i[r]-s,o<0)c=r+1;else{if(!(o>0)){l=r;break}l=r-1}if(r=l,i[r]===s)return r/(a-1);let h=i[r];return(r+(s-h)/(i[r+1]-h))/(a-1)}getTangent(e,t){let r=e-1e-4,a=e+1e-4;r<0&&(r=0),a>1&&(a=1);let s=this.getPoint(r),o=this.getPoint(a),c=t||(s.isVector2?new de:new k);return c.copy(o).sub(s).normalize(),c}getTangentAt(e,t){let i=this.getUtoTmapping(e);return this.getTangent(i,t)}computeFrenetFrames(e,t=!1){let i=new k,r=[],a=[],s=[],o=new k,c=new Be;for(let d=0;d<=e;d++){let g=d/e;r[d]=this.getTangentAt(g,new k)}a[0]=new k,s[0]=new k;let l=Number.MAX_VALUE,h=Math.abs(r[0].x),u=Math.abs(r[0].y),p=Math.abs(r[0].z);h<=l&&(l=h,i.set(1,0,0)),u<=l&&(l=u,i.set(0,1,0)),p<=l&&i.set(0,0,1),o.crossVectors(r[0],i).normalize(),a[0].crossVectors(r[0],o),s[0].crossVectors(r[0],a[0]);for(let d=1;d<=e;d++){if(a[d]=a[d-1].clone(),s[d]=s[d-1].clone(),o.crossVectors(r[d-1],r[d]),o.length()>Number.EPSILON){o.normalize();let g=Math.acos(Ke(r[d-1].dot(r[d]),-1,1));a[d].applyMatrix4(c.makeRotationAxis(o,g))}s[d].crossVectors(r[d],a[d])}if(t===!0){let d=Math.acos(Ke(a[0].dot(a[e]),-1,1));d/=e,r[0].dot(o.crossVectors(a[0],a[e]))>0&&(d=-d);for(let g=1;g<=e;g++)a[g].applyMatrix4(c.makeRotationAxis(r[g],d*g)),s[g].crossVectors(r[g],a[g])}return{tangents:r,normals:a,binormals:s}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}},Na=class extends In{constructor(e=0,t=0,i=1,r=1,a=0,s=2*Math.PI,o=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=i,this.yRadius=r,this.aStartAngle=a,this.aEndAngle=s,this.aClockwise=o,this.aRotation=c}getPoint(e,t=new de){let i=t,r=2*Math.PI,a=this.aEndAngle-this.aStartAngle,s=Math.abs(a)<Number.EPSILON;for(;a<0;)a+=r;for(;a>r;)a-=r;a<Number.EPSILON&&(a=s?0:r),this.aClockwise!==!0||s||(a===r?a=-r:a-=r);let o=this.aStartAngle+e*a,c=this.aX+this.xRadius*Math.cos(o),l=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),p=c-this.aX,d=l-this.aY;c=p*h-d*u+this.aX,l=p*u+d*h+this.aY}return i.set(c,l)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},sl=class extends Na{constructor(e,t,i,r,a,s){super(e,t,i,i,r,a,s),this.isArcCurve=!0,this.type="ArcCurve"}};function Ru(){let n=0,e=0,t=0,i=0;function r(a,s,o,c){n=a,e=o,t=-3*a+3*s-2*o-c,i=2*a-2*s+o+c}return{initCatmullRom:function(a,s,o,c,l){r(s,o,l*(o-a),l*(c-s))},initNonuniformCatmullRom:function(a,s,o,c,l,h,u){let p=(s-a)/l-(o-a)/(l+h)+(o-s)/h,d=(o-s)/h-(c-s)/(h+u)+(c-o)/u;p*=h,d*=h,r(s,o,p,d)},calc:function(a){let s=a*a;return n+e*a+t*s+i*(s*a)}}}var bp=new k,Sp=new k,oh=new Ru,lh=new Ru,ch=new Ru,kr=class extends In{constructor(e=[],t=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=i,this.tension=r}getPoint(e,t=new k){let i=t,r=this.points,a=r.length,s=(a-(this.closed?0:1))*e,o,c,l=Math.floor(s),h=s-l;this.closed?l+=l>0?0:(Math.floor(Math.abs(l)/a)+1)*a:h===0&&l===a-1&&(l=a-2,h=1),this.closed||l>0?o=r[(l-1)%a]:(Sp.subVectors(r[0],r[1]).add(r[0]),o=Sp);let u=r[l%a],p=r[(l+1)%a];if(this.closed||l+2<a?c=r[(l+2)%a]:(bp.subVectors(r[a-1],r[a-2]).add(r[a-1]),c=bp),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,g=Math.pow(o.distanceToSquared(u),d),f=Math.pow(u.distanceToSquared(p),d),_=Math.pow(p.distanceToSquared(c),d);f<1e-4&&(f=1),g<1e-4&&(g=f),_<1e-4&&(_=f),oh.initNonuniformCatmullRom(o.x,u.x,p.x,c.x,g,f,_),lh.initNonuniformCatmullRom(o.y,u.y,p.y,c.y,g,f,_),ch.initNonuniformCatmullRom(o.z,u.z,p.z,c.z,g,f,_)}else this.curveType==="catmullrom"&&(oh.initCatmullRom(o.x,u.x,p.x,c.x,this.tension),lh.initCatmullRom(o.y,u.y,p.y,c.y,this.tension),ch.initCatmullRom(o.z,u.z,p.z,c.z,this.tension));return i.set(oh.calc(h),lh.calc(h),ch.calc(h)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new k().fromArray(r))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function wp(n,e,t,i,r){let a=.5*(i-e),s=.5*(r-t),o=n*n;return(2*t-2*i+a+s)*(n*o)+(-3*t+3*i-2*a-s)*o+a*n+t}function _s(n,e,t,i){return(function(r,a){let s=1-r;return s*s*a})(n,e)+(function(r,a){return 2*(1-r)*r*a})(n,t)+(function(r,a){return r*r*a})(n,i)}function Ms(n,e,t,i,r){return(function(a,s){let o=1-a;return o*o*o*s})(n,e)+(function(a,s){let o=1-a;return 3*o*o*a*s})(n,t)+(function(a,s){return 3*(1-a)*a*a*s})(n,i)+(function(a,s){return a*a*a*s})(n,r)}var Ns=class extends In{constructor(e=new de,t=new de,i=new de,r=new de){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=i,this.v3=r}getPoint(e,t=new de){let i=t,r=this.v0,a=this.v1,s=this.v2,o=this.v3;return i.set(Ms(e,r.x,a.x,s.x,o.x),Ms(e,r.y,a.y,s.y,o.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},ol=class extends In{constructor(e=new k,t=new k,i=new k,r=new k){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=i,this.v3=r}getPoint(e,t=new k){let i=t,r=this.v0,a=this.v1,s=this.v2,o=this.v3;return i.set(Ms(e,r.x,a.x,s.x,o.x),Ms(e,r.y,a.y,s.y,o.y),Ms(e,r.z,a.z,s.z,o.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},Us=class extends In{constructor(e=new de,t=new de){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new de){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new de){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ll=class extends In{constructor(e=new k,t=new k){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new k){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new k){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Os=class extends In{constructor(e=new de,t=new de,i=new de){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new de){let i=t,r=this.v0,a=this.v1,s=this.v2;return i.set(_s(e,r.x,a.x,s.x),_s(e,r.y,a.y,s.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Fs=class extends In{constructor(e=new k,t=new k,i=new k){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new k){let i=t,r=this.v0,a=this.v1,s=this.v2;return i.set(_s(e,r.x,a.x,s.x),_s(e,r.y,a.y,s.y),_s(e,r.z,a.z,s.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Bs=class extends In{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new de){let i=t,r=this.points,a=(r.length-1)*e,s=Math.floor(a),o=a-s,c=r[s===0?s:s-1],l=r[s],h=r[s>r.length-2?r.length-1:s+1],u=r[s>r.length-3?r.length-1:s+2];return i.set(wp(o,c.x,l.x,h.x,u.x),wp(o,c.y,l.y,h.y,u.y)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new de().fromArray(r))}return this}},cl=Object.freeze({__proto__:null,ArcCurve:sl,CatmullRomCurve3:kr,CubicBezierCurve:Ns,CubicBezierCurve3:ol,EllipseCurve:Na,LineCurve:Us,LineCurve3:ll,QuadraticBezierCurve:Os,QuadraticBezierCurve3:Fs,SplineCurve:Bs}),hl=class extends In{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let i=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new cl[i](t,e))}return this}getPoint(e,t){let i=e*this.getLength(),r=this.getCurveLengths(),a=0;for(;a<r.length;){if(r[a]>=i){let s=r[a]-i,o=this.curves[a],c=o.getLength(),l=c===0?0:1-s/c;return o.getPointAt(l,t)}a++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let i=0,r=this.curves.length;i<r;i++)t+=this.curves[i].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],i;for(let r=0,a=this.curves;r<a.length;r++){let s=a[r],o=s.isEllipseCurve?2*e:s.isLineCurve||s.isLineCurve3?1:s.isSplineCurve?e*s.points.length:e,c=s.getPoints(o);for(let l=0;l<c.length;l++){let h=c[l];i&&i.equals(h)||(t.push(h),i=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let r=e.curves[t];this.curves.push(r.clone())}return this.autoClose=e.autoClose,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,i=this.curves.length;t<i;t++){let r=this.curves[t];e.curves.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let r=e.curves[t];this.curves.push(new cl[r.type]().fromJSON(r))}return this}},ks=class extends hl{constructor(e){super(),this.type="Path",this.currentPoint=new de,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,i=e.length;t<i;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let i=new Us(this.currentPoint.clone(),new de(e,t));return this.curves.push(i),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,i,r){let a=new Os(this.currentPoint.clone(),new de(e,t),new de(i,r));return this.curves.push(a),this.currentPoint.set(i,r),this}bezierCurveTo(e,t,i,r,a,s){let o=new Ns(this.currentPoint.clone(),new de(e,t),new de(i,r),new de(a,s));return this.curves.push(o),this.currentPoint.set(a,s),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),i=new Bs(t);return this.curves.push(i),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,i,r,a,s){let o=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(e+o,t+c,i,r,a,s),this}absarc(e,t,i,r,a,s){return this.absellipse(e,t,i,i,r,a,s),this}ellipse(e,t,i,r,a,s,o,c){let l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+l,t+h,i,r,a,s,o,c),this}absellipse(e,t,i,r,a,s,o,c){let l=new Na(e,t,i,r,a,s,o,c);if(this.curves.length>0){let u=l.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(l);let h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},zs=class extends ks{constructor(e){super(e),this.uuid=Zr(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let i=0,r=this.holes.length;i<r;i++)t[i]=this.holes[i].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,i=e.holes.length;t<i;t++){let r=e.holes[t];this.holes.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,i=this.holes.length;t<i;t++){let r=this.holes[t];e.holes.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,i=e.holes.length;t<i;t++){let r=e.holes[t];this.holes.push(new ks().fromJSON(r))}return this}};function o0(n,e,t=2){let i=e&&e.length,r=i?e[0]*t:n.length,a=Ep(n,0,r,t,!0),s=[];if(!a||a.next===a.prev)return s;let o,c,l;if(i&&(a=(function(h,u,p,d){let g=[];for(let f=0,_=u.length;f<_;f++){let m=Ep(h,u[f]*d,f<_-1?u[f+1]*d:h.length,d,!1);m===m.next&&(m.steiner=!0),g.push(m0(m))}g.sort(d0);for(let f=0;f<g.length;f++)p=p0(g[f],p);return p})(n,e,a,t)),n.length>80*t){o=n[0],c=n[1];let h=o,u=c;for(let p=t;p<r;p+=t){let d=n[p],g=n[p+1];d<o&&(o=d),g<c&&(c=g),d>h&&(h=d),g>u&&(u=g)}l=Math.max(h-o,u-c),l=l!==0?32767/l:0}return Gs(a,s,t,o,c,l,0),s}function Ep(n,e,t,i,r){let a;if(r===(function(s,o,c,l){let h=0;for(let u=o,p=c-l;u<c;u+=l)h+=(s[p]-s[u])*(s[u+1]+s[p+1]),p=u;return h})(n,e,t,i)>0)for(let s=e;s<t;s+=i)a=Tp(s/i|0,n[s],n[s+1],a);else for(let s=t-i;s>=e;s-=i)a=Tp(s/i|0,n[s],n[s+1],a);return a&&Ua(a,a.next)&&(Vs(a),a=a.next),a}function zr(n,e){if(!n)return n;e||(e=n);let t,i=n;do if(t=!1,i.steiner||!Ua(i,i.next)&&Et(i.prev,i,i.next)!==0)i=i.next;else{if(Vs(i),i=e=i.prev,i===i.next)break;t=!0}while(t||i!==e);return e}function Gs(n,e,t,i,r,a,s){if(!n)return;!s&&a&&(function(c,l,h,u){let p=c;do p.z===0&&(p.z=_h(p.x,p.y,l,h,u)),p.prevZ=p.prev,p.nextZ=p.next,p=p.next;while(p!==c);p.prevZ.nextZ=null,p.prevZ=null,(function(d){let g,f=1;do{let _,m=d;d=null;let v=null;for(g=0;m;){g++;let M=m,b=0;for(let x=0;x<f&&(b++,M=M.nextZ,M);x++);let S=f;for(;b>0||S>0&&M;)b!==0&&(S===0||!M||m.z<=M.z)?(_=m,m=m.nextZ,b--):(_=M,M=M.nextZ,S--),v?v.nextZ=_:d=_,_.prevZ=v,v=_;m=M}v.nextZ=null,f*=2}while(g>1)})(p)})(n,i,r,a);let o=n;for(;n.prev!==n.next;){let c=n.prev,l=n.next;if(a?c0(n,i,r,a):l0(n))e.push(c.i,n.i,l.i),Vs(n),n=l.next,o=l.next;else if((n=l)===o){s?s===1?Gs(n=h0(zr(n),e),e,t,i,r,a,2):s===2&&u0(n,e,t,i,r,a):Gs(zr(n),e,t,i,r,a,1);break}}}function l0(n){let e=n.prev,t=n,i=n.next;if(Et(e,t,i)>=0)return!1;let r=e.x,a=t.x,s=i.x,o=e.y,c=t.y,l=i.y,h=Math.min(r,a,s),u=Math.min(o,c,l),p=Math.max(r,a,s),d=Math.max(o,c,l),g=i.next;for(;g!==e;){if(g.x>=h&&g.x<=p&&g.y>=u&&g.y<=d&&ys(r,o,a,c,s,l,g.x,g.y)&&Et(g.prev,g,g.next)>=0)return!1;g=g.next}return!0}function c0(n,e,t,i){let r=n.prev,a=n,s=n.next;if(Et(r,a,s)>=0)return!1;let o=r.x,c=a.x,l=s.x,h=r.y,u=a.y,p=s.y,d=Math.min(o,c,l),g=Math.min(h,u,p),f=Math.max(o,c,l),_=Math.max(h,u,p),m=_h(d,g,e,t,i),v=_h(f,_,e,t,i),M=n.prevZ,b=n.nextZ;for(;M&&M.z>=m&&b&&b.z<=v;){if(M.x>=d&&M.x<=f&&M.y>=g&&M.y<=_&&M!==r&&M!==s&&ys(o,h,c,u,l,p,M.x,M.y)&&Et(M.prev,M,M.next)>=0||(M=M.prevZ,b.x>=d&&b.x<=f&&b.y>=g&&b.y<=_&&b!==r&&b!==s&&ys(o,h,c,u,l,p,b.x,b.y)&&Et(b.prev,b,b.next)>=0))return!1;b=b.nextZ}for(;M&&M.z>=m;){if(M.x>=d&&M.x<=f&&M.y>=g&&M.y<=_&&M!==r&&M!==s&&ys(o,h,c,u,l,p,M.x,M.y)&&Et(M.prev,M,M.next)>=0)return!1;M=M.prevZ}for(;b&&b.z<=v;){if(b.x>=d&&b.x<=f&&b.y>=g&&b.y<=_&&b!==r&&b!==s&&ys(o,h,c,u,l,p,b.x,b.y)&&Et(b.prev,b,b.next)>=0)return!1;b=b.nextZ}return!0}function h0(n,e){let t=n;do{let i=t.prev,r=t.next.next;!Ua(i,r)&&Tf(i,t,t.next,r)&&Hs(i,r)&&Hs(r,i)&&(e.push(i.i,t.i,r.i),Vs(t),Vs(t.next),t=n=r),t=t.next}while(t!==n);return zr(t)}function u0(n,e,t,i,r,a){let s=n;do{let o=s.next.next;for(;o!==s.prev;){if(s.i!==o.i&&g0(s,o)){let c=Af(s,o);return s=zr(s,s.next),c=zr(c,c.next),Gs(s,e,t,i,r,a,0),void Gs(c,e,t,i,r,a,0)}o=o.next}s=s.next}while(s!==n)}function d0(n,e){let t=n.x-e.x;return t===0&&(t=n.y-e.y,t===0)&&(t=(n.next.y-n.y)/(n.next.x-n.x)-(e.next.y-e.y)/(e.next.x-e.x)),t}function p0(n,e){let t=(function(r,a){let s=a,o=r.x,c=r.y,l,h=-1/0;if(Ua(r,s))return s;do{if(Ua(r,s.next))return s.next;if(c<=s.y&&c>=s.next.y&&s.next.y!==s.y){let f=s.x+(c-s.y)*(s.next.x-s.x)/(s.next.y-s.y);if(f<=o&&f>h&&(h=f,l=s.x<s.next.x?s:s.next,f===o))return l}s=s.next}while(s!==a);if(!l)return null;let u=l,p=l.x,d=l.y,g=1/0;s=l;do{if(o>=s.x&&s.x>=p&&o!==s.x&&Ef(c<d?o:h,c,p,d,c<d?h:o,c,s.x,s.y)){let f=Math.abs(c-s.y)/(o-s.x);Hs(s,r)&&(f<g||f===g&&(s.x>l.x||s.x===l.x&&f0(l,s)))&&(l=s,g=f)}s=s.next}while(s!==u);return l})(n,e);if(!t)return e;let i=Af(t,n);return zr(i,i.next),zr(t,t.next)}function f0(n,e){return Et(n.prev,n,e.prev)<0&&Et(e.next,n,n.next)<0}function _h(n,e,t,i,r){return(n=1431655765&((n=858993459&((n=252645135&((n=16711935&((n=(n-t)*r|0)|n<<8))|n<<4))|n<<2))|n<<1))|(e=1431655765&((e=858993459&((e=252645135&((e=16711935&((e=(e-i)*r|0)|e<<8))|e<<4))|e<<2))|e<<1))<<1}function m0(n){let e=n,t=n;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==n);return t}function Ef(n,e,t,i,r,a,s,o){return(r-s)*(e-o)>=(n-s)*(a-o)&&(n-s)*(i-o)>=(t-s)*(e-o)&&(t-s)*(a-o)>=(r-s)*(i-o)}function ys(n,e,t,i,r,a,s,o){return!(n===s&&e===o)&&Ef(n,e,t,i,r,a,s,o)}function g0(n,e){return n.next.i!==e.i&&n.prev.i!==e.i&&!(function(t,i){let r=t;do{if(r.i!==t.i&&r.next.i!==t.i&&r.i!==i.i&&r.next.i!==i.i&&Tf(r,r.next,t,i))return!0;r=r.next}while(r!==t);return!1})(n,e)&&(Hs(n,e)&&Hs(e,n)&&(function(t,i){let r=t,a=!1,s=(t.x+i.x)/2,o=(t.y+i.y)/2;do r.y>o!=r.next.y>o&&r.next.y!==r.y&&s<(r.next.x-r.x)*(o-r.y)/(r.next.y-r.y)+r.x&&(a=!a),r=r.next;while(r!==t);return a})(n,e)&&(Et(n.prev,n,e.prev)||Et(n,e.prev,e))||Ua(n,e)&&Et(n.prev,n,n.next)>0&&Et(e.prev,e,e.next)>0)}function Et(n,e,t){return(e.y-n.y)*(t.x-e.x)-(e.x-n.x)*(t.y-e.y)}function Ua(n,e){return n.x===e.x&&n.y===e.y}function Tf(n,e,t,i){let r=qo(Et(n,e,t)),a=qo(Et(n,e,i)),s=qo(Et(t,i,n)),o=qo(Et(t,i,e));return r!==a&&s!==o||!(r!==0||!Xo(n,t,e))||!(a!==0||!Xo(n,i,e))||!(s!==0||!Xo(t,n,i))||!(o!==0||!Xo(t,e,i))}function Xo(n,e,t){return e.x<=Math.max(n.x,t.x)&&e.x>=Math.min(n.x,t.x)&&e.y<=Math.max(n.y,t.y)&&e.y>=Math.min(n.y,t.y)}function qo(n){return n>0?1:n<0?-1:0}function Hs(n,e){return Et(n.prev,n,n.next)<0?Et(n,e,n.next)>=0&&Et(n,n.prev,e)>=0:Et(n,e,n.prev)<0||Et(n,n.next,e)<0}function Af(n,e){let t=Mh(n.i,n.x,n.y),i=Mh(e.i,e.x,e.y),r=n.next,a=e.prev;return n.next=e,e.prev=n,t.next=r,r.prev=t,i.next=t,t.prev=i,a.next=i,i.prev=a,i}function Tp(n,e,t,i){let r=Mh(n,e,t);return i?(r.next=i.next,r.prev=i,i.next.prev=r,i.next=r):(r.prev=r,r.next=r),r}function Vs(n){n.next.prev=n.prev,n.prev.next=n.next,n.prevZ&&(n.prevZ.nextZ=n.nextZ),n.nextZ&&(n.nextZ.prevZ=n.prevZ)}function Mh(n,e,t){return{i:n,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}var bh=class{static triangulate(e,t,i=2){return o0(e,t,i)}},yi=class n{static area(e){let t=e.length,i=0;for(let r=t-1,a=0;a<t;r=a++)i+=e[r].x*e[a].y-e[a].x*e[r].y;return .5*i}static isClockWise(e){return n.area(e)<0}static triangulateShape(e,t){let i=[],r=[],a=[];Ap(e),Cp(i,e);let s=e.length;t.forEach(Ap);for(let c=0;c<t.length;c++)r.push(s),s+=t[c].length,Cp(i,t[c]);let o=bh.triangulate(i,r);for(let c=0;c<o.length;c+=3)a.push(o.slice(c,c+3));return a}};function Ap(n){let e=n.length;e>2&&n[e-1].equals(n[0])&&n.pop()}function Cp(n,e){for(let t=0;t<e.length;t++)n.push(e[t].x),n.push(e[t].y)}var ul=class n extends pt{constructor(e=new zs([new de(.5,.5),new de(-.5,.5),new de(-.5,-.5),new de(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let i=this,r=[],a=[];for(let o=0,c=e.length;o<c;o++)s(e[o]);function s(o){let c=[],l=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,u=t.depth!==void 0?t.depth:1,p=t.bevelEnabled===void 0||t.bevelEnabled,d=t.bevelThickness!==void 0?t.bevelThickness:.2,g=t.bevelSize!==void 0?t.bevelSize:d-.1,f=t.bevelOffset!==void 0?t.bevelOffset:0,_=t.bevelSegments!==void 0?t.bevelSegments:3,m=t.extrudePath,v=t.UVGenerator!==void 0?t.UVGenerator:v0,M,b,S,x,T,L=!1;if(m){M=m.getSpacedPoints(h),L=!0,p=!1;let z=!!m.isCatmullRomCurve3&&m.closed;b=m.computeFrenetFrames(h,z),S=new k,x=new k,T=new k}p||(_=0,d=0,g=0,f=0);let P=o.extractPoints(l),E=P.shape,B=P.holes;if(!yi.isClockWise(E)){E=E.reverse();for(let z=0,Y=B.length;z<Y;z++){let A=B[z];yi.isClockWise(A)&&(B[z]=A.reverse())}}function y(z){let Y=10000000000000001e-36,A=z[0];for(let j=1;j<=z.length;j++){let q=j%z.length,O=z[q],te=O.x-A.x,ae=O.y-A.y,se=te*te+ae*ae,pe=Math.max(Math.abs(O.x),Math.abs(O.y),Math.abs(A.x),Math.abs(A.y));se<=Y*pe*pe?(z.splice(q,1),j--):A=O}}y(E),B.forEach(y);let U=B.length,D=E;for(let z=0;z<U;z++){let Y=B[z];E=E.concat(Y)}function C(z,Y,A){return Y||Ue("ExtrudeGeometry: vec does not exist"),z.clone().addScaledVector(Y,A)}let I=E.length;function N(z,Y,A){let j,q,O,te=z.x-Y.x,ae=z.y-Y.y,se=A.x-z.x,pe=A.y-z.y,Ee=te*te+ae*ae,Te=te*pe-ae*se;if(Math.abs(Te)>Number.EPSILON){let xe=Math.sqrt(Ee),Ne=Math.sqrt(se*se+pe*pe),ue=Y.x-ae/xe,ge=Y.y+te/xe,me=((A.x-pe/Ne-ue)*pe-(A.y+se/Ne-ge)*se)/(te*pe-ae*se);j=ue+te*me-z.x,q=ge+ae*me-z.y;let be=j*j+q*q;if(be<=2)return new de(j,q);O=Math.sqrt(be/2)}else{let xe=!1;te>Number.EPSILON?se>Number.EPSILON&&(xe=!0):te<-Number.EPSILON?se<-Number.EPSILON&&(xe=!0):Math.sign(ae)===Math.sign(pe)&&(xe=!0),xe?(j=-ae,q=te,O=Math.sqrt(Ee)):(j=te,q=ae,O=Math.sqrt(Ee/2))}return new de(j/O,q/O)}let X=[];for(let z=0,Y=D.length,A=Y-1,j=z+1;z<Y;z++,A++,j++)A===Y&&(A=0),j===Y&&(j=0),X[z]=N(D[z],D[A],D[j]);let J=[],W,$,H=X.concat();for(let z=0,Y=U;z<Y;z++){let A=B[z];W=[];for(let j=0,q=A.length,O=q-1,te=j+1;j<q;j++,O++,te++)O===q&&(O=0),te===q&&(te=0),W[j]=N(A[j],A[O],A[te]);J.push(W),H=H.concat(W)}if(_===0)$=yi.triangulateShape(D,B);else{let z=[],Y=[];for(let A=0;A<_;A++){let j=A/_,q=d*Math.cos(j*Math.PI/2),O=g*Math.sin(j*Math.PI/2)+f;for(let te=0,ae=D.length;te<ae;te++){let se=C(D[te],X[te],O);oe(se.x,se.y,-q),j===0&&z.push(se)}for(let te=0,ae=U;te<ae;te++){let se=B[te];W=J[te];let pe=[];for(let Ee=0,Te=se.length;Ee<Te;Ee++){let xe=C(se[Ee],W[Ee],O);oe(xe.x,xe.y,-q),j===0&&pe.push(xe)}j===0&&Y.push(pe)}}$=yi.triangulateShape(z,Y)}let V=$.length,Z=g+f;for(let z=0;z<I;z++){let Y=p?C(E[z],H[z],Z):E[z];L?(x.copy(b.normals[0]).multiplyScalar(Y.x),S.copy(b.binormals[0]).multiplyScalar(Y.y),T.copy(M[0]).add(x).add(S),oe(T.x,T.y,T.z)):oe(Y.x,Y.y,0)}for(let z=1;z<=h;z++)for(let Y=0;Y<I;Y++){let A=p?C(E[Y],H[Y],Z):E[Y];L?(x.copy(b.normals[z]).multiplyScalar(A.x),S.copy(b.binormals[z]).multiplyScalar(A.y),T.copy(M[z]).add(x).add(S),oe(T.x,T.y,T.z)):oe(A.x,A.y,u/h*z)}for(let z=_-1;z>=0;z--){let Y=z/_,A=d*Math.cos(Y*Math.PI/2),j=g*Math.sin(Y*Math.PI/2)+f;for(let q=0,O=D.length;q<O;q++){let te=C(D[q],X[q],j);oe(te.x,te.y,u+A)}for(let q=0,O=B.length;q<O;q++){let te=B[q];W=J[q];for(let ae=0,se=te.length;ae<se;ae++){let pe=C(te[ae],W[ae],j);L?oe(pe.x,pe.y+M[h-1].y,M[h-1].x+A):oe(pe.x,pe.y,u+A)}}}function ee(z,Y){let A=z.length;for(;--A>=0;){let j=A,q=A-1;q<0&&(q=z.length-1);for(let O=0,te=h+2*_;O<te;O++){let ae=I*O,se=I*(O+1);re(Y+j+ae,Y+q+ae,Y+q+se,Y+j+se)}}}function oe(z,Y,A){c.push(z),c.push(Y),c.push(A)}function fe(z,Y,A){G(z),G(Y),G(A);let j=r.length/3,q=v.generateTopUV(i,r,j-3,j-2,j-1);R(q[0]),R(q[1]),R(q[2])}function re(z,Y,A,j){G(z),G(Y),G(j),G(Y),G(A),G(j);let q=r.length/3,O=v.generateSideWallUV(i,r,q-6,q-3,q-2,q-1);R(O[0]),R(O[1]),R(O[3]),R(O[1]),R(O[2]),R(O[3])}function G(z){r.push(c[3*z+0]),r.push(c[3*z+1]),r.push(c[3*z+2])}function R(z){a.push(z.x),a.push(z.y)}(function(){let z=r.length/3;if(p){let Y=0,A=I*Y;for(let j=0;j<V;j++){let q=$[j];fe(q[2]+A,q[1]+A,q[0]+A)}Y=h+2*_,A=I*Y;for(let j=0;j<V;j++){let q=$[j];fe(q[0]+A,q[1]+A,q[2]+A)}}else{for(let Y=0;Y<V;Y++){let A=$[Y];fe(A[2],A[1],A[0])}for(let Y=0;Y<V;Y++){let A=$[Y];fe(A[0]+I*h,A[1]+I*h,A[2]+I*h)}}i.addGroup(z,r.length/3-z,0)})(),(function(){let z=r.length/3,Y=0;ee(D,Y),Y+=D.length;for(let A=0,j=B.length;A<j;A++){let q=B[A];ee(q,Y),Y+=q.length}i.addGroup(z,r.length/3-z,1)})()}this.setAttribute("position",new Le(r,3)),this.setAttribute("uv",new Le(a,2)),this.computeVertexNormals()}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return(function(t,i,r){if(r.shapes=[],Array.isArray(t))for(let a=0,s=t.length;a<s;a++){let o=t[a];r.shapes.push(o.uuid)}else r.shapes.push(t.uuid);return r.options=Object.assign({},i),i.extrudePath!==void 0&&(r.options.extrudePath=i.extrudePath.toJSON()),r})(this.parameters.shapes,this.parameters.options,e)}static fromJSON(e,t){let i=[];for(let a=0,s=e.shapes.length;a<s;a++){let o=t[e.shapes[a]];i.push(o)}let r=e.options.extrudePath;return r!==void 0&&(e.options.extrudePath=new cl[r.type]().fromJSON(r)),new n(i,e.options)}},v0={generateTopUV:function(n,e,t,i,r){let a=e[3*t],s=e[3*t+1],o=e[3*i],c=e[3*i+1],l=e[3*r],h=e[3*r+1];return[new de(a,s),new de(o,c),new de(l,h)]},generateSideWallUV:function(n,e,t,i,r,a){let s=e[3*t],o=e[3*t+1],c=e[3*t+2],l=e[3*i],h=e[3*i+1],u=e[3*i+2],p=e[3*r],d=e[3*r+1],g=e[3*r+2],f=e[3*a],_=e[3*a+1],m=e[3*a+2];return Math.abs(o-h)<Math.abs(s-l)?[new de(s,1-c),new de(l,1-u),new de(p,1-g),new de(f,1-m)]:[new de(o,1-c),new de(h,1-u),new de(d,1-g),new de(_,1-m)]}},qi=class n extends fr{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2;super([-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},dl=class n extends pt{constructor(e=[new de(0,-.5),new de(.5,0),new de(0,.5)],t=12,i=0,r=2*Math.PI){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:i,phiLength:r},t=Math.floor(t),r=Ke(r,0,2*Math.PI);let a=[],s=[],o=[],c=[],l=[],h=1/t,u=new k,p=new de,d=new k,g=new k,f=new k,_=0,m=0;for(let v=0;v<=e.length-1;v++)switch(v){case 0:_=e[v+1].x-e[v].x,m=e[v+1].y-e[v].y,d.x=1*m,d.y=-_,d.z=0*m,f.copy(d),d.normalize(),c.push(d.x,d.y,d.z);break;case e.length-1:c.push(f.x,f.y,f.z);break;default:_=e[v+1].x-e[v].x,m=e[v+1].y-e[v].y,d.x=1*m,d.y=-_,d.z=0*m,g.copy(d),d.x+=f.x,d.y+=f.y,d.z+=f.z,d.normalize(),c.push(d.x,d.y,d.z),f.copy(g)}for(let v=0;v<=t;v++){let M=i+v*h*r,b=Math.sin(M),S=Math.cos(M);for(let x=0;x<=e.length-1;x++){u.x=e[x].x*b,u.y=e[x].y,u.z=e[x].x*S,s.push(u.x,u.y,u.z),p.x=v/t,p.y=x/(e.length-1),o.push(p.x,p.y);let T=c[3*x+0]*b,L=c[3*x+1],P=c[3*x+0]*S;l.push(T,L,P)}}for(let v=0;v<t;v++)for(let M=0;M<e.length-1;M++){let b=M+v*e.length,S=b,x=b+e.length,T=b+e.length+1,L=b+1;a.push(S,x,L),a.push(T,L,x)}this.setIndex(a),this.setAttribute("position",new Le(s,3)),this.setAttribute("uv",new Le(o,2)),this.setAttribute("normal",new Le(l,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.points,e.segments,e.phiStart,e.phiLength)}},ei=class n extends fr{constructor(e=1,t=0){super([1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2],e,t),this.type="OctahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},ti=class n extends pt{constructor(e=1,t=1,i=1,r=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:r};let a=e/2,s=t/2,o=Math.floor(i),c=Math.floor(r),l=o+1,h=c+1,u=e/o,p=t/c,d=[],g=[],f=[],_=[];for(let m=0;m<h;m++){let v=m*p-s;for(let M=0;M<l;M++){let b=M*u-a;g.push(b,-v,0),f.push(0,0,1),_.push(M/o),_.push(1-m/c)}}for(let m=0;m<c;m++)for(let v=0;v<o;v++){let M=v+l*m,b=v+l*(m+1),S=v+1+l*(m+1),x=v+1+l*m;d.push(M,b,x),d.push(b,S,x)}this.setIndex(d),this.setAttribute("position",new Le(g,3)),this.setAttribute("normal",new Le(f,3)),this.setAttribute("uv",new Le(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.widthSegments,e.heightSegments)}},Gr=class n extends pt{constructor(e=.5,t=1,i=32,r=1,a=0,s=2*Math.PI){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:i,phiSegments:r,thetaStart:a,thetaLength:s},i=Math.max(3,i);let o=[],c=[],l=[],h=[],u=e,p=(t-e)/(r=Math.max(1,r)),d=new k,g=new de;for(let f=0;f<=r;f++){for(let _=0;_<=i;_++){let m=a+_/i*s;d.x=u*Math.cos(m),d.y=u*Math.sin(m),c.push(d.x,d.y,d.z),l.push(0,0,1),g.x=(d.x/t+1)/2,g.y=(d.y/t+1)/2,h.push(g.x,g.y)}u+=p}for(let f=0;f<r;f++){let _=f*(i+1);for(let m=0;m<i;m++){let v=m+_,M=v,b=v+i+1,S=v+i+2,x=v+1;o.push(M,b,x),o.push(b,S,x)}}this.setIndex(o),this.setAttribute("position",new Le(c,3)),this.setAttribute("normal",new Le(l,3)),this.setAttribute("uv",new Le(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}},pl=class n extends pt{constructor(e=new zs([new de(0,.5),new de(-.5,-.5),new de(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};let i=[],r=[],a=[],s=[],o=0,c=0;if(Array.isArray(e)===!1)l(e);else for(let h=0;h<e.length;h++)l(e[h]),this.addGroup(o,c,h),o+=c,c=0;function l(h){let u=r.length/3,p=h.extractPoints(t),d=p.shape,g=p.holes;yi.isClockWise(d)===!1&&(d=d.reverse());for(let _=0,m=g.length;_<m;_++){let v=g[_];yi.isClockWise(v)===!0&&(g[_]=v.reverse())}let f=yi.triangulateShape(d,g);for(let _=0,m=g.length;_<m;_++){let v=g[_];d=d.concat(v)}for(let _=0,m=d.length;_<m;_++){let v=d[_];r.push(v.x,v.y,0),a.push(0,0,1),s.push(v.x,v.y)}for(let _=0,m=f.length;_<m;_++){let v=f[_],M=v[0]+u,b=v[1]+u,S=v[2]+u;i.push(M,b,S),c+=3}}this.setIndex(i),this.setAttribute("position",new Le(r,3)),this.setAttribute("normal",new Le(a,3)),this.setAttribute("uv",new Le(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return(function(t,i){if(i.shapes=[],Array.isArray(t))for(let r=0,a=t.length;r<a;r++){let s=t[r];i.shapes.push(s.uuid)}else i.shapes.push(t.uuid);return i})(this.parameters.shapes,e)}static fromJSON(e,t){let i=[];for(let r=0,a=e.shapes.length;r<a;r++){let s=t[e.shapes[r]];i.push(s)}return new n(i,e.curveSegments)}},Wt=class n extends pt{constructor(e=1,t=32,i=16,r=0,a=2*Math.PI,s=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:r,phiLength:a,thetaStart:s,thetaLength:o},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));let c=Math.min(s+o,Math.PI),l=0,h=[],u=new k,p=new k,d=[],g=[],f=[],_=[];for(let m=0;m<=i;m++){let v=[],M=m/i,b=s+M*o,S=e*Math.cos(b),x=Math.sqrt(e*e-S*S),T=0;m===0&&s===0?T=.5/t:m===i&&c===Math.PI&&(T=-.5/t);for(let L=0;L<=t;L++){let P=L/t,E=r+P*a;u.x=-x*Math.cos(E),u.y=S,u.z=x*Math.sin(E),g.push(u.x,u.y,u.z),p.copy(u).normalize(),f.push(p.x,p.y,p.z),_.push(P+T,1-M),v.push(l++)}h.push(v)}for(let m=0;m<i;m++)for(let v=0;v<t;v++){let M=h[m][v+1],b=h[m][v],S=h[m+1][v],x=h[m+1][v+1];(m!==0||s>0)&&d.push(M,b,x),(m!==i-1||c<Math.PI)&&d.push(b,S,x)}this.setIndex(d),this.setAttribute("position",new Le(g,3)),this.setAttribute("normal",new Le(f,3)),this.setAttribute("uv",new Le(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}},fl=class n extends fr{constructor(e=1,t=0){super([1,1,1,-1,-1,1,-1,1,-1,1,-1,-1],[2,1,0,0,3,2,1,3,0,2,3,1],e,t),this.type="TetrahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},Hr=class n extends pt{constructor(e=1,t=.4,i=12,r=48,a=2*Math.PI,s=0,o=2*Math.PI){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:i,tubularSegments:r,arc:a,thetaStart:s,thetaLength:o},i=Math.floor(i),r=Math.floor(r);let c=[],l=[],h=[],u=[],p=new k,d=new k,g=new k;for(let f=0;f<=i;f++){let _=s+f/i*o;for(let m=0;m<=r;m++){let v=m/r*a;d.x=(e+t*Math.cos(_))*Math.cos(v),d.y=(e+t*Math.cos(_))*Math.sin(v),d.z=t*Math.sin(_),l.push(d.x,d.y,d.z),p.x=e*Math.cos(v),p.y=e*Math.sin(v),g.subVectors(d,p).normalize(),h.push(g.x,g.y,g.z),u.push(m/r),u.push(f/i)}}for(let f=1;f<=i;f++)for(let _=1;_<=r;_++){let m=(r+1)*f+_-1,v=(r+1)*(f-1)+_-1,M=(r+1)*(f-1)+_,b=(r+1)*f+_;c.push(m,v,b),c.push(v,M,b)}this.setIndex(c),this.setAttribute("position",new Le(l,3)),this.setAttribute("normal",new Le(h,3)),this.setAttribute("uv",new Le(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc)}},ml=class n extends pt{constructor(e=1,t=.4,i=64,r=8,a=2,s=3){super(),this.type="TorusKnotGeometry",this.parameters={radius:e,tube:t,tubularSegments:i,radialSegments:r,p:a,q:s},i=Math.floor(i),r=Math.floor(r);let o=[],c=[],l=[],h=[],u=new k,p=new k,d=new k,g=new k,f=new k,_=new k,m=new k;for(let M=0;M<=i;++M){let b=M/i*a*Math.PI*2;v(b,a,s,e,d),v(b+.01,a,s,e,g),_.subVectors(g,d),m.addVectors(g,d),f.crossVectors(_,m),m.crossVectors(f,_),f.normalize(),m.normalize();for(let S=0;S<=r;++S){let x=S/r*Math.PI*2,T=-t*Math.cos(x),L=t*Math.sin(x);u.x=d.x+(T*m.x+L*f.x),u.y=d.y+(T*m.y+L*f.y),u.z=d.z+(T*m.z+L*f.z),c.push(u.x,u.y,u.z),p.subVectors(u,d).normalize(),l.push(p.x,p.y,p.z),h.push(M/i),h.push(S/r)}}for(let M=1;M<=i;M++)for(let b=1;b<=r;b++){let S=(r+1)*(M-1)+(b-1),x=(r+1)*M+(b-1),T=(r+1)*M+b,L=(r+1)*(M-1)+b;o.push(S,x,L),o.push(x,T,L)}function v(M,b,S,x,T){let L=Math.cos(M),P=Math.sin(M),E=S/b*M,B=Math.cos(E);T.x=x*(2+B)*.5*L,T.y=x*(2+B)*P*.5,T.z=x*Math.sin(E)*.5}this.setIndex(o),this.setAttribute("position",new Le(c,3)),this.setAttribute("normal",new Le(l,3)),this.setAttribute("uv",new Le(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.tubularSegments,e.radialSegments,e.p,e.q)}},Vr=class n extends pt{constructor(e=new Fs(new k(-1,-1,0),new k(-1,1,0),new k(1,1,0)),t=64,i=1,r=8,a=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:i,radialSegments:r,closed:a};let s=e.computeFrenetFrames(t,a);this.tangents=s.tangents,this.normals=s.normals,this.binormals=s.binormals;let o=new k,c=new k,l=new de,h=new k,u=[],p=[],d=[],g=[];function f(_){h=e.getPointAt(_/t,h);let m=s.normals[_],v=s.binormals[_];for(let M=0;M<=r;M++){let b=M/r*Math.PI*2,S=Math.sin(b),x=-Math.cos(b);c.x=x*m.x+S*v.x,c.y=x*m.y+S*v.y,c.z=x*m.z+S*v.z,c.normalize(),p.push(c.x,c.y,c.z),o.x=h.x+i*c.x,o.y=h.y+i*c.y,o.z=h.z+i*c.z,u.push(o.x,o.y,o.z)}}(function(){for(let _=0;_<t;_++)f(_);f(a===!1?t:0),(function(){for(let _=0;_<=t;_++)for(let m=0;m<=r;m++)l.x=_/t,l.y=m/r,d.push(l.x,l.y)})(),(function(){for(let _=1;_<=t;_++)for(let m=1;m<=r;m++){let v=(r+1)*(_-1)+(m-1),M=(r+1)*_+(m-1),b=(r+1)*_+m,S=(r+1)*(_-1)+m;g.push(v,M,S),g.push(M,b,S)}})()})(),this.setIndex(g),this.setAttribute("position",new Le(u,3)),this.setAttribute("normal",new Le(p,3)),this.setAttribute("uv",new Le(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new n(new cl[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}},gl=class extends pt{constructor(e=null){if(super(),this.type="WireframeGeometry",this.parameters={geometry:e},e!==null){let t=[],i=new Set,r=new k,a=new k;if(e.index!==null){let s=e.attributes.position,o=e.index,c=e.groups;c.length===0&&(c=[{start:0,count:o.count,materialIndex:0}]);for(let l=0,h=c.length;l<h;++l){let u=c[l],p=u.start;for(let d=p,g=p+u.count;d<g;d+=3)for(let f=0;f<3;f++){let _=o.getX(d+f),m=o.getX(d+(f+1)%3);r.fromBufferAttribute(s,_),a.fromBufferAttribute(s,m),Rp(r,a,i)===!0&&(t.push(r.x,r.y,r.z),t.push(a.x,a.y,a.z))}}}else{let s=e.attributes.position;for(let o=0,c=s.count/3;o<c;o++)for(let l=0;l<3;l++){let h=3*o+l,u=3*o+(l+1)%3;r.fromBufferAttribute(s,h),a.fromBufferAttribute(s,u),Rp(r,a,i)===!0&&(t.push(r.x,r.y,r.z),t.push(a.x,a.y,a.z))}}this.setAttribute("position",new Le(t,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}};function Rp(n,e,t){let i=`${n.x},${n.y},${n.z}-${e.x},${e.y},${e.z}`,r=`${e.x},${e.y},${e.z}-${n.x},${n.y},${n.z}`;return t.has(i)!==!0&&t.has(r)!==!0&&(t.add(i),t.add(r),!0)}var Qx=Object.freeze({__proto__:null,BoxGeometry:Br,CapsuleGeometry:Xi,CircleGeometry:rl,ConeGeometry:Pn,CylinderGeometry:Vt,DodecahedronGeometry:mr,EdgesGeometry:al,ExtrudeGeometry:ul,IcosahedronGeometry:qi,LatheGeometry:dl,OctahedronGeometry:ei,PlaneGeometry:ti,PolyhedronGeometry:fr,RingGeometry:Gr,ShapeGeometry:pl,SphereGeometry:Wt,TetrahedronGeometry:fl,TorusGeometry:Hr,TorusKnotGeometry:ml,TubeGeometry:Vr,WireframeGeometry:gl});function Kr(n){let e={};for(let t in n){e[t]={};for(let i in n[t]){let r=n[t][i];if(Pp(r))r.isRenderTargetTexture?(De("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=r.clone();else if(Array.isArray(r))if(Pp(r[0])){let a=[];for(let s=0,o=r.length;s<o;s++)a[s]=r[s].clone();e[t][i]=a}else e[t][i]=r.slice();else e[t][i]=r}}return e}function cn(n){let e={};for(let t=0;t<n.length;t++){let i=Kr(n[t]);for(let r in i)e[r]=i[r]}return e}function Pp(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function Pu(n){let e=n.getRenderTarget();return e===null?n.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:nt.workingColorSpace}var Cf={clone:Kr,merge:cn},gn=class extends Hi{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,this.fragmentShader=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Kr(e.uniforms),this.uniformsGroups=(function(t){let i=[];for(let r=0;r<t.length;r++)i.push(t[r].clone());return i})(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let r in this.uniforms){let a=this.uniforms[r].value;a&&a.isTexture?t.uniforms[r]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[r]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[r]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[r]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[r]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[r]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[r]={type:"m4",value:a.toArray()}:t.uniforms[r]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let i={};for(let r in this.extensions)this.extensions[r]===!0&&(i[r]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let i in e.uniforms){let r=e.uniforms[i];switch(this.uniforms[i]={},r.type){case"t":this.uniforms[i].value=t[r.value]||null;break;case"c":this.uniforms[i].value=new we().setHex(r.value);break;case"v2":this.uniforms[i].value=new de().fromArray(r.value);break;case"v3":this.uniforms[i].value=new k().fromArray(r.value);break;case"v4":this.uniforms[i].value=new ft().fromArray(r.value);break;case"m3":this.uniforms[i].value=new Ve().fromArray(r.value);break;case"m4":this.uniforms[i].value=new Be().fromArray(r.value);break;default:this.uniforms[i].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let i in e.extensions)this.extensions[i]=e.extensions[i];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},vl=class extends gn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},gr=class extends Hi{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new we(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new we(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new de(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var yl=class extends Hi{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=3200,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},xl=class extends Hi{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function jo(n,e){return n&&n.constructor!==e?typeof e.BYTES_PER_ELEMENT=="number"?new e(n):Array.prototype.slice.call(n):n}var vr=class{constructor(e,t,i,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,r=t[i],a=t[i-1];n:{e:{let s;t:{i:if(!(e<r)){for(let o=i+2;;){if(r===void 0){if(e<a)break i;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===o)break;if(a=r,r=t[++i],e<r)break e}s=t.length;break t}if(!(e>=a)){let o=t[1];e<o&&(i=2,a=o);for(let c=i-2;;){if(a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===c)break;if(r=a,a=t[--i-1],e>=a)break e}s=i,i=0;break t}break n}for(;i<s;){let o=i+s>>>1;e<t[o]?s=o:i=o+1}if(r=t[i],a=t[i-1],a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,a,r)}return this.interpolate_(i,a,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,r=this.valueSize,a=e*r;for(let s=0;s!==r;++s)t[s]=i[a+s];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},_l=class extends vr{constructor(e,t,i,r){super(e,t,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ph,endingEnd:ph}}intervalChanged_(e,t,i){let r=this.parameterPositions,a=e-2,s=e+1,o=r[a],c=r[s];if(o===void 0)switch(this.getSettings_().endingStart){case fh:a=e,o=2*t-i;break;case mh:a=r.length-2,o=t+r[a]-r[a+1];break;default:a=e,o=i}if(c===void 0)switch(this.getSettings_().endingEnd){case fh:s=e,c=2*i-t;break;case mh:s=1,c=i+r[1]-r[0];break;default:s=e-1,c=t}let l=.5*(i-t),h=this.valueSize;this._weightPrev=l/(t-o),this._weightNext=l/(c-i),this._offsetPrev=a*h,this._offsetNext=s*h}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this._offsetPrev,u=this._offsetNext,p=this._weightPrev,d=this._weightNext,g=(i-t)/(r-t),f=g*g,_=f*g,m=-p*_+2*p*f-p*g,v=(1+p)*_+(-1.5-2*p)*f+(-.5+p)*g+1,M=(-1-d)*_+(1.5+d)*f+.5*g,b=d*_-d*f;for(let S=0;S!==o;++S)a[S]=m*s[h+S]+v*s[l+S]+M*s[c+S]+b*s[u+S];return a}},Ml=class extends vr{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=(i-t)/(r-t),u=1-h;for(let p=0;p!==o;++p)a[p]=s[l+p]*u+s[c+p]*h;return a}},bl=class extends vr{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e){return this.copySampleValue_(e-1)}},Sl=class extends vr{interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this.inTangents,u=this.outTangents;if(!h||!u){let g=(i-t)/(r-t),f=1-g;for(let _=0;_!==o;++_)a[_]=s[l+_]*f+s[c+_]*g;return a}let p=2*o,d=e-1;for(let g=0;g!==o;++g){let f=s[l+g],_=s[c+g],m=d*p+2*g,v=u[m],M=u[m+1],b=e*p+2*g,S=h[b],x=h[b+1],T,L,P,E,B,y=(i-t)/(r-t);for(let U=0;U<8;U++){T=y*y,L=T*y,P=1-y,E=P*P,B=E*P;let D=B*t+3*E*y*v+3*P*T*S+L*r-i;if(Math.abs(D)<1e-10)break;let C=3*E*(v-t)+6*P*y*(S-v)+3*T*(r-S);if(Math.abs(C)<1e-10)break;y-=D/C,y=Math.max(0,Math.min(1,y))}a[g]=B*f+3*E*y*M+3*P*T*x+L*_}return a}},Cn=class{constructor(e,t,i,r){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=jo(t,this.TimeBufferType),this.values=jo(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:jo(e.times,Array),values:jo(e.values,Array)};let r=e.getInterpolation();r!==e.DefaultInterpolation&&(i.interpolation=r)}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new bl(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Ml(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new _l(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Sl(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case bs:t=this.InterpolantFactoryMethodDiscrete;break;case Ko:t=this.InterpolantFactoryMethodLinear;break;case Zo:t=this.InterpolantFactoryMethodSmooth;break;case dh:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0){if(e===this.DefaultInterpolation)throw new Error(i);this.setInterpolation(this.DefaultInterpolation)}return De("KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return bs;case this.InterpolantFactoryMethodLinear:return Ko;case this.InterpolantFactoryMethodSmooth:return Zo;case this.InterpolantFactoryMethodBezier:return dh}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]*=e}return this}trim(e,t){let i=this.times,r=i.length,a=0,s=r-1;for(;a!==r&&i[a]<e;)++a;for(;s!==-1&&i[s]>t;)--s;if(++s,a!==0||s!==r){a>=s&&(s=Math.max(s,1),a=s-1);let o=this.getValueSize();this.times=i.slice(a,s),this.values=this.values.slice(a*o,s*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Ue("KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,r=this.values,a=i.length;a===0&&(Ue("KeyframeTrack: Track is empty.",this),e=!1);let s=null;for(let o=0;o!==a;o++){let c=i[o];if(typeof c=="number"&&isNaN(c)){Ue("KeyframeTrack: Time is not a valid number.",this,o,c),e=!1;break}if(s!==null&&s>c){Ue("KeyframeTrack: Out of order keys.",this,o,c,s),e=!1;break}s=c}if(r!==void 0&&Gg(r))for(let o=0,c=r.length;o!==c;++o){let l=r[o];if(isNaN(l)){Ue("KeyframeTrack: Value is not a valid number.",this,o,l),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===Zo,a=e.length-1,s=1;for(let o=1;o<a;++o){let c=!1,l=e[o];if(l!==e[o+1]&&(o!==1||l!==e[0]))if(r)c=!0;else{let h=o*i,u=h-i,p=h+i;for(let d=0;d!==i;++d){let g=t[h+d];if(g!==t[u+d]||g!==t[p+d]){c=!0;break}}}if(c){if(o!==s){e[s]=e[o];let h=o*i,u=s*i;for(let p=0;p!==i;++p)t[u+p]=t[h+p]}++s}}if(a>0){e[s]=e[a];for(let o=a*i,c=s*i,l=0;l!==i;++l)t[c+l]=t[o+l];++s}return s!==e.length?(this.times=e.slice(0,s),this.values=t.slice(0,s*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=new this.constructor(this.name,e,t);return i.createInterpolant=this.createInterpolant,i}};Cn.prototype.ValueTypeName="",Cn.prototype.TimeBufferType=Float32Array,Cn.prototype.ValueBufferType=Float32Array,Cn.prototype.DefaultInterpolation=Ko;var cr=class extends Cn{constructor(e,t,i){super(e,t,i)}};cr.prototype.ValueTypeName="bool",cr.prototype.ValueBufferType=Array,cr.prototype.DefaultInterpolation=bs,cr.prototype.InterpolantFactoryMethodLinear=void 0,cr.prototype.InterpolantFactoryMethodSmooth=void 0;var wl=class extends Cn{constructor(e,t,i,r){super(e,t,i,r)}};wl.prototype.ValueTypeName="color";var El=class extends Cn{constructor(e,t,i,r){super(e,t,i,r)}};El.prototype.ValueTypeName="number";var Tl=class extends vr{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=(i-t)/(r-t),l=e*o;for(let h=l+o;l!==h;l+=4)on.slerpFlat(a,0,s,l-o,s,l,c);return a}},Ws=class extends Cn{constructor(e,t,i,r){super(e,t,i,r)}InterpolantFactoryMethodLinear(e){return new Tl(this.times,this.values,this.getValueSize(),e)}};Ws.prototype.ValueTypeName="quaternion",Ws.prototype.InterpolantFactoryMethodSmooth=void 0;var hr=class extends Cn{constructor(e,t,i){super(e,t,i)}};hr.prototype.ValueTypeName="string",hr.prototype.ValueBufferType=Array,hr.prototype.DefaultInterpolation=bs,hr.prototype.InterpolantFactoryMethodLinear=void 0,hr.prototype.InterpolantFactoryMethodSmooth=void 0;var Al=class extends Cn{constructor(e,t,i,r){super(e,t,i,r)}};Al.prototype.ValueTypeName="vector";var Cl=class{constructor(e,t,i){let r=this,a,s=!1,o=0,c=0,l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this._abortController=null,this.itemStart=function(h){c++,s===!1&&r.onStart!==void 0&&r.onStart(h,o,c),s=!0},this.itemEnd=function(h){o++,r.onProgress!==void 0&&r.onProgress(h,o,c),o===c&&(s=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(h){r.onError!==void 0&&r.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),a?a(h):h},this.setURLModifier=function(h){return a=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,p=l.length;u<p;u+=2){let d=l[u],g=l[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Rf=new Cl,Rl=class{constructor(e){this.manager=e!==void 0?e:Rf,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let i=this;return new Promise(function(r,a){i.load(e,r,t,a)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}abort(){return this}};Rl.DEFAULT_MATERIAL_NAME="__DEFAULT";var Xs=class extends Qt{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new we(e),this.intensity=t}dispose(){this.dispatchEvent({type:"dispose"})}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},yr=class extends Xs{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Qt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new we(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},hh=new Be,Ip=new k,Lp=new k,Sh=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new de(512,512),this.mapType=Ln,this.map=null,this.mapPass=null,this.matrix=new Be,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Vi,this._frameExtents=new de(1,1),this._viewportCount=1,this._viewports=[new ft(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera,i=this.matrix;Ip.setFromMatrixPosition(e.matrixWorld),t.position.copy(Ip),Lp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Lp),t.updateMatrixWorld(),hh.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(hh,t.coordinateSystem,t.reversedDepth),t.coordinateSystem===Aa||t.reversedDepth?i.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(hh)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),this.mapSize.x===512&&this.mapSize.y===512||(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Yo=new k,$o=new on,gi=new k,Oa=class extends Qt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Be,this.projectionMatrix=new Be,this.projectionMatrixInverse=new Be,this.coordinateSystem=Gi,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Yo,$o,gi),gi.x===1&&gi.y===1&&gi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Yo,$o,gi.set(1,1,1)).invert()}updateWorldMatrix(e,t,i=!1){super.updateWorldMatrix(e,t,i),this.matrixWorld.decompose(Yo,$o,gi),gi.x===1&&gi.y===1&&gi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Yo,$o,gi.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},lr=new k,Dp=new de,Np=new de,Kt=class extends Oa{constructor(e=50,t=1,i=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=2*Ra*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(.5*Ea*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return 2*Ra*Math.atan(Math.tan(.5*Ea*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){lr.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(lr.x,lr.y).multiplyScalar(-e/lr.z),lr.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(lr.x,lr.y).multiplyScalar(-e/lr.z)}getViewSize(e,t){return this.getViewBounds(e,Dp,Np),t.subVectors(Np,Dp)}setViewOffset(e,t,i,r,a,s){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=a,this.view.height=s,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(.5*Ea*this.fov)/this.zoom,i=2*t,r=this.aspect*i,a=-.5*r,s=this.view;if(this.view!==null&&this.view.enabled){let c=s.fullWidth,l=s.fullHeight;a+=s.offsetX*r/c,t-=s.offsetY*i/l,r*=s.width/c,i*=s.height/l}let o=this.filmOffset;o!==0&&(a+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(a,a+r,t,t-i,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var ji=class extends Oa{constructor(e=-1,t=1,i=1,r=-1,a=.1,s=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=r,this.near=a,this.far=s,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,r,a,s){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=a,this.view.height=s,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,r=(this.top+this.bottom)/2,a=i-e,s=i+e,o=r+t,c=r-t;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;a+=l*this.view.offsetX,s=a+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(a,s,o,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},wh=class extends Sh{constructor(){super(new ji(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},ni=class extends Xs{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Qt.DEFAULT_UP),this.updateMatrix(),this.target=new Qt,this.shadow=new wh}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}};var e_=new Be,t_=new Be,n_=new Be;var Sa=-90,Pl=class extends Qt{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new Kt(Sa,1,e,t);r.layers=this.layers,this.add(r);let a=new Kt(Sa,1,e,t);a.layers=this.layers,this.add(a);let s=new Kt(Sa,1,e,t);s.layers=this.layers,this.add(s);let o=new Kt(Sa,1,e,t);o.layers=this.layers,this.add(o);let c=new Kt(Sa,1,e,t);c.layers=this.layers,this.add(c);let l=new Kt(Sa,1,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[i,r,a,s,o,c]=t;for(let l of t)this.remove(l);if(e===Gi)i.up.set(0,1,0),i.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),a.up.set(0,0,-1),a.lookAt(0,1,0),s.up.set(0,0,1),s.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else{if(e!==Aa)throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);i.up.set(0,-1,0),i.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),a.up.set(0,0,1),a.lookAt(0,1,0),s.up.set(0,0,-1),s.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1)}for(let l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[a,s,o,c,l,h]=this.children,u=e.getRenderTarget(),p=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;let f=i.texture.generateMipmaps;i.texture.generateMipmaps=!1;let _=!1;_=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(i,0,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(i,1,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(i,2,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(i,3,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),e.setRenderTarget(i,4,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),i.texture.generateMipmaps=f,e.setRenderTarget(i,5,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,p,d),e.xr.enabled=g,i.texture.needsPMREMUpdate=!0}},Il=class extends Kt{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}};var i_=new k,r_=new on,a_=new k,s_=new k,o_=new k;var l_=new k,c_=new on,h_=new k,u_=new k;var Iu="\\[\\]\\.:\\/",y0=new RegExp("["+Iu+"]","g"),uh="[^"+Iu+"]",x0="[^"+Iu.replace("\\.","")+"]",_0=new RegExp("^"+/((?:WC+[\/:])*)/.source.replace("WC",uh)+/(WCOD+)?/.source.replace("WCOD",x0)+/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",uh)+/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",uh)+"$"),M0=["material","materials","bones","map"],xt=class n{constructor(e,t,i){this.path=t,this.parsedPath=i||n.parseTrackName(t),this.node=n.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new n.Composite(e,t,i):new n(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(y0,"")}static parseTrackName(e){let t=_0.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let a=i.nodeName.substring(r+1);M0.indexOf(a)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=a)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(a){for(let s=0;s<a.length;s++){let o=a[s];if(o.name===t||o.uuid===t)return o;let c=i(o.children);if(c)return c}return null},r=i(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)e[t++]=i[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,r=t.propertyName,a=t.propertyIndex;if(e||(e=n.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e)return void De("PropertyBinding: No target node found for track: "+this.path+".");if(i){let l=t.objectIndex;switch(i){case"materials":if(!e.material)return void Ue("PropertyBinding: Can not bind to material as node does not have a material.",this);if(!e.material.materials)return void Ue("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);e=e.material.materials;break;case"bones":if(!e.skeleton)return void Ue("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===l){l=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material)return void Ue("PropertyBinding: Can not bind to material as node does not have a material.",this);if(!e.material.map)return void Ue("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);e=e.material.map;break;default:if(e[i]===void 0)return void Ue("PropertyBinding: Can not bind to objectName of node undefined.",this);e=e[i]}if(l!==void 0){if(e[l]===void 0)return void Ue("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);e=e[l]}}let s=e[r];if(s===void 0)return void Ue("PropertyBinding: Trying to update property for track: "+t.nodeName+"."+r+" but it wasn't found.",e);let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(r==="morphTargetInfluences"){if(!e.geometry)return void Ue("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);if(!e.geometry.morphAttributes)return void Ue("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);e.morphTargetDictionary[a]!==void 0&&(a=e.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=s,this.propertyIndex=a}else s.fromArray!==void 0&&s.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=s):Array.isArray(s)?(c=this.BindingType.EntireArray,this.resolvedProperty=s):this.propertyName=r;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};xt.Composite=class{constructor(n,e,t){let i=t||xt.parseTrackName(e);this._targetGroup=n,this._bindings=n.subscribe_(e,i)}getValue(n,e){this.bind();let t=this._targetGroup.nCachedObjects_,i=this._bindings[t];i!==void 0&&i.getValue(n,e)}setValue(n,e){let t=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=t.length;i!==r;++i)t[i].setValue(n,e)}bind(){let n=this._bindings;for(let e=this._targetGroup.nCachedObjects_,t=n.length;e!==t;++e)n[e].bind()}unbind(){let n=this._bindings;for(let e=this._targetGroup.nCachedObjects_,t=n.length;e!==t;++e)n[e].unbind()}},xt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},xt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},xt.prototype.GetterByBindingType=[xt.prototype._getValue_direct,xt.prototype._getValue_array,xt.prototype._getValue_arrayElement,xt.prototype._getValue_toArray],xt.prototype.SetterByBindingTypeAndVersioning=[[xt.prototype._setValue_direct,xt.prototype._setValue_direct_setNeedsUpdate,xt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[xt.prototype._setValue_array,xt.prototype._setValue_array_setNeedsUpdate,xt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[xt.prototype._setValue_arrayElement,xt.prototype._setValue_arrayElement_setNeedsUpdate,xt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[xt.prototype._setValue_fromArray,xt.prototype._setValue_fromArray_setNeedsUpdate,xt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var d_=new Float32Array(1);var Up=new Be,Fa=class{constructor(e,t,i=0,r=1/0){this.ray=new pr(e,t),this.near=i,this.far=r,this.camera=null,this.layers=new Ia,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Ue("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Up.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Up),this}intersectObject(e,t=!0,i=[]){return Eh(e,this,i,t),i.sort(Op),i}intersectObjects(e,t=!0,i=[]){for(let r=0,a=e.length;r<a;r++)Eh(e[r],this,i,t);return i.sort(Op),i}};function Op(n,e){return n.distance-e.distance}function Eh(n,e,t,i){let r=!0;if(n.layers.test(e.layers)&&n.raycast(e,t)===!1&&(r=!1),r===!0&&i===!0){let a=n.children;for(let s=0,o=a.length;s<o;s++)Eh(a[s],e,t,!0)}}var Fu=class Fu{constructor(e,t,i,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let i=0;i<4;i++)this.elements[i]=e[i+t];return this}set(e,t,i,r){let a=this.elements;return a[0]=e,a[2]=t,a[1]=i,a[3]=r,this}};Fu.prototype.isMatrix2=!0;var Th=Fu,p_=new de;var f_=new k,m_=new k,g_=new k,v_=new k,y_=new k,x_=new k,__=new k;var M_=new k;var b_=new k,S_=new Be,w_=new Be;var E_=new k,T_=new we,A_=new we;var C_=new k,R_=new k,P_=new k;var I_=new k,L_=new Oa;var D_=new Mn;var N_=new k;function Lu(n,e,t,i){let r=(function(a){switch(a){case Ln:case Wh:return{byteLength:1,components:1};case Va:case Xh:case Si:return{byteLength:2,components:1};case Bl:case kl:return{byteLength:2,components:4};case Yi:case Fl:case zn:return{byteLength:4,components:1};case qh:case jh:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${a}.`)})(i);switch(t){case 1021:return n*e;case Xa:case zl:return n*e/r.components*r.byteLength;case 1030:case 1031:return n*e*2/r.components*r.byteLength;case 1022:return n*e*3/r.components*r.byteLength;case ai:case 1033:return n*e*4/r.components*r.byteLength;case 33776:case 33777:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case 33778:case 33779:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case 35841:case 35843:return Math.max(n,16)*Math.max(e,8)/4;case 35840:case 35842:return Math.max(n,8)*Math.max(e,8)/2;case 36196:case 37492:case 37488:case 37489:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case 37496:case 37490:case 37491:case 37808:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case 37809:return Math.floor((n+4)/5)*Math.floor((e+3)/4)*16;case 37810:return Math.floor((n+4)/5)*Math.floor((e+4)/5)*16;case 37811:return Math.floor((n+5)/6)*Math.floor((e+4)/5)*16;case 37812:return Math.floor((n+5)/6)*Math.floor((e+5)/6)*16;case 37813:return Math.floor((n+7)/8)*Math.floor((e+4)/5)*16;case 37814:return Math.floor((n+7)/8)*Math.floor((e+5)/6)*16;case 37815:return Math.floor((n+7)/8)*Math.floor((e+7)/8)*16;case 37816:return Math.floor((n+9)/10)*Math.floor((e+4)/5)*16;case 37817:return Math.floor((n+9)/10)*Math.floor((e+5)/6)*16;case 37818:return Math.floor((n+9)/10)*Math.floor((e+7)/8)*16;case 37819:return Math.floor((n+9)/10)*Math.floor((e+9)/10)*16;case 37820:return Math.floor((n+11)/12)*Math.floor((e+9)/10)*16;case 37821:return Math.floor((n+11)/12)*Math.floor((e+11)/12)*16;case 36492:case 36494:case 36495:return Math.ceil(n/4)*Math.ceil(e/4)*16;case 36283:case 36284:return Math.ceil(n/4)*Math.ceil(e/4)*8;case 36285:case 36286:return Math.ceil(n/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"185"}})),typeof window<"u"&&(window.__THREE__?De("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="185");function Kf(){let n=null,e=!1,t=null,i=null;function r(a,s){t(a,s),i=n.requestAnimationFrame(r)}return{start:function(){e!==!0&&t!==null&&n!==null&&(i=n.requestAnimationFrame(r),e=!0)},stop:function(){n!==null&&n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(a){t=a},setContext:function(a){n=a}}}function S0(n){let e=new WeakMap;return{get:function(t){return t.isInterleavedBufferAttribute&&(t=t.data),e.get(t)},remove:function(t){t.isInterleavedBufferAttribute&&(t=t.data);let i=e.get(t);i&&(n.deleteBuffer(i.buffer),e.delete(t))},update:function(t,i){if(t.isInterleavedBufferAttribute&&(t=t.data),t.isGLBufferAttribute){let a=e.get(t);return void((!a||a.version<t.version)&&e.set(t,{buffer:t.buffer,type:t.type,bytesPerElement:t.elementSize,version:t.version}))}let r=e.get(t);if(r===void 0)e.set(t,(function(a,s){let o=a.array,c=a.usage,l=o.byteLength,h=n.createBuffer(),u;if(n.bindBuffer(s,h),n.bufferData(s,o,c),a.onUploadCallback(),o instanceof Float32Array)u=n.FLOAT;else if(typeof Float16Array<"u"&&o instanceof Float16Array)u=n.HALF_FLOAT;else if(o instanceof Uint16Array)u=a.isFloat16BufferAttribute?n.HALF_FLOAT:n.UNSIGNED_SHORT;else if(o instanceof Int16Array)u=n.SHORT;else if(o instanceof Uint32Array)u=n.UNSIGNED_INT;else if(o instanceof Int32Array)u=n.INT;else if(o instanceof Int8Array)u=n.BYTE;else if(o instanceof Uint8Array)u=n.UNSIGNED_BYTE;else{if(!(o instanceof Uint8ClampedArray))throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+o);u=n.UNSIGNED_BYTE}return{buffer:h,type:u,bytesPerElement:o.BYTES_PER_ELEMENT,version:a.version,size:l}})(t,i));else if(r.version<t.version){if(r.size!==t.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");(function(a,s,o){let c=s.array,l=s.updateRanges;if(n.bindBuffer(o,a),l.length===0)n.bufferSubData(o,0,c);else{l.sort((u,p)=>u.start-p.start);let h=0;for(let u=1;u<l.length;u++){let p=l[h],d=l[u];d.start<=p.start+p.count+1?p.count=Math.max(p.count,d.start+d.count-p.start):(++h,l[h]=d)}l.length=h+1;for(let u=0,p=l.length;u<p;u++){let d=l[u];n.bufferSubData(o,d.start*c.BYTES_PER_ELEMENT,c,d.start,d.count)}s.clearUpdateRanges()}s.onUploadCallback()})(r.buffer,t,i),r.version=t.version}}}}var $e={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},ye={common:{diffuse:{value:new we(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ve},alphaMap:{value:null},alphaMapTransform:{value:new Ve},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ve}},envmap:{envMap:{value:null},envMapRotation:{value:new Ve},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ve}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ve}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ve},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ve},normalScale:{value:new de(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ve},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ve}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ve}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ve}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new we(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new k},probesMax:{value:new k},probesResolution:{value:new k}},points:{diffuse:{value:new we(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ve},alphaTest:{value:0},uvTransform:{value:new Ve}},sprite:{diffuse:{value:new we(16777215)},opacity:{value:1},center:{value:new de(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ve},alphaMap:{value:null},alphaMapTransform:{value:new Ve},alphaTest:{value:0}}},Ei={basic:{uniforms:cn([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.fog]),vertexShader:$e.meshbasic_vert,fragmentShader:$e.meshbasic_frag},lambert:{uniforms:cn([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,ye.lights,{emissive:{value:new we(0)},envMapIntensity:{value:1}}]),vertexShader:$e.meshlambert_vert,fragmentShader:$e.meshlambert_frag},phong:{uniforms:cn([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,ye.lights,{emissive:{value:new we(0)},specular:{value:new we(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:$e.meshphong_vert,fragmentShader:$e.meshphong_frag},standard:{uniforms:cn([ye.common,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.roughnessmap,ye.metalnessmap,ye.fog,ye.lights,{emissive:{value:new we(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:$e.meshphysical_vert,fragmentShader:$e.meshphysical_frag},toon:{uniforms:cn([ye.common,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.gradientmap,ye.fog,ye.lights,{emissive:{value:new we(0)}}]),vertexShader:$e.meshtoon_vert,fragmentShader:$e.meshtoon_frag},matcap:{uniforms:cn([ye.common,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,{matcap:{value:null}}]),vertexShader:$e.meshmatcap_vert,fragmentShader:$e.meshmatcap_frag},points:{uniforms:cn([ye.points,ye.fog]),vertexShader:$e.points_vert,fragmentShader:$e.points_frag},dashed:{uniforms:cn([ye.common,ye.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:$e.linedashed_vert,fragmentShader:$e.linedashed_frag},depth:{uniforms:cn([ye.common,ye.displacementmap]),vertexShader:$e.depth_vert,fragmentShader:$e.depth_frag},normal:{uniforms:cn([ye.common,ye.bumpmap,ye.normalmap,ye.displacementmap,{opacity:{value:1}}]),vertexShader:$e.meshnormal_vert,fragmentShader:$e.meshnormal_frag},sprite:{uniforms:cn([ye.sprite,ye.fog]),vertexShader:$e.sprite_vert,fragmentShader:$e.sprite_frag},background:{uniforms:{uvTransform:{value:new Ve},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:$e.background_vert,fragmentShader:$e.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ve}},vertexShader:$e.backgroundCube_vert,fragmentShader:$e.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:$e.cube_vert,fragmentShader:$e.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:$e.equirect_vert,fragmentShader:$e.equirect_frag},distance:{uniforms:cn([ye.common,ye.displacementmap,{referencePosition:{value:new k},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:$e.distance_vert,fragmentShader:$e.distance_frag},shadow:{uniforms:cn([ye.lights,ye.fog,{color:{value:new we(0)},opacity:{value:1}}]),vertexShader:$e.shadow_vert,fragmentShader:$e.shadow_frag}};Ei.physical={uniforms:cn([Ei.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ve},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ve},clearcoatNormalScale:{value:new de(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ve},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ve},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ve},sheen:{value:0},sheenColor:{value:new we(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ve},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ve},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ve},transmissionSamplerSize:{value:new de},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ve},attenuationDistance:{value:0},attenuationColor:{value:new we(0)},specularColor:{value:new we(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ve},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ve},anisotropyVector:{value:new de},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ve}}]),vertexShader:$e.meshphysical_vert,fragmentShader:$e.meshphysical_frag};var $l={r:0,b:0,g:0},w0=new Be,Qf=new Ve;function E0(n,e,t,i,r,a){let s=new we(0),o,c,l=r===!0?0:1,h=null,u=0,p=null;function d(f){let _=f.isScene===!0?f.background:null;if(_&&_.isTexture){let m=f.backgroundBlurriness>0;_=e.get(_,m)}return _}function g(f,_){f.getRGB($l,Pu(n)),t.buffers.color.setClear($l.r,$l.g,$l.b,_,a)}return{getClearColor:function(){return s},setClearColor:function(f,_=1){s.set(f),l=_,g(s,l)},getClearAlpha:function(){return l},setClearAlpha:function(f){l=f,g(s,l)},render:function(f){let _=!1,m=d(f);m===null?g(s,l):m&&m.isColor&&(g(m,1),_=!0);let v=n.xr.getEnvironmentBlendMode();v==="additive"?t.buffers.color.setClear(0,0,0,1,a):v==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,a),(n.autoClear||_)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))},addToRenderList:function(f,_){let m=d(_);m&&(m.isCubeTexture||m.mapping===js)?(c===void 0&&(c=new Tt(new Br(1,1,1),new gn({name:"BackgroundCubeMaterial",uniforms:Kr(Ei.backgroundCube.uniforms),vertexShader:Ei.backgroundCube.vertexShader,fragmentShader:Ei.backgroundCube.fragmentShader,side:ln,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(v,M,b){this.matrixWorld.copyPosition(b.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(c)),c.material.uniforms.envMap.value=m,c.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(w0.makeRotationFromEuler(_.backgroundRotation)).transpose(),m.isCubeTexture&&m.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Qf),c.material.toneMapped=nt.getTransfer(m.colorSpace)!==ht,h===m&&u===m.version&&p===n.toneMapping||(c.material.needsUpdate=!0,h=m,u=m.version,p=n.toneMapping),c.layers.enableAll(),f.unshift(c,c.geometry,c.material,0,0,null)):m&&m.isTexture&&(o===void 0&&(o=new Tt(new ti(2,2),new gn({name:"BackgroundMaterial",uniforms:Kr(Ei.background.uniforms),vertexShader:Ei.background.vertexShader,fragmentShader:Ei.background.fragmentShader,side:ka,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),o.geometry.deleteAttribute("normal"),Object.defineProperty(o.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(o)),o.material.uniforms.t2D.value=m,o.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,o.material.toneMapped=nt.getTransfer(m.colorSpace)!==ht,m.matrixAutoUpdate===!0&&m.updateMatrix(),o.material.uniforms.uvTransform.value.copy(m.matrix),h===m&&u===m.version&&p===n.toneMapping||(o.material.needsUpdate=!0,h=m,u=m.version,p=n.toneMapping),o.layers.enableAll(),f.unshift(o,o.geometry,o.material,0,0,null))},dispose:function(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),o!==void 0&&(o.geometry.dispose(),o.material.dispose(),o=void 0)}}}function T0(n,e){let t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},r=l(null),a=r,s=!1;function o(m){return n.bindVertexArray(m)}function c(m){return n.deleteVertexArray(m)}function l(m){let v=[],M=[],b=[];for(let S=0;S<t;S++)v[S]=0,M[S]=0,b[S]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:v,enabledAttributes:M,attributeDivisors:b,object:m,attributes:{},index:null}}function h(){let m=a.newAttributes;for(let v=0,M=m.length;v<M;v++)m[v]=0}function u(m){p(m,0)}function p(m,v){let M=a.newAttributes,b=a.enabledAttributes,S=a.attributeDivisors;M[m]=1,b[m]===0&&(n.enableVertexAttribArray(m),b[m]=1),S[m]!==v&&(n.vertexAttribDivisor(m,v),S[m]=v)}function d(){let m=a.newAttributes,v=a.enabledAttributes;for(let M=0,b=v.length;M<b;M++)v[M]!==m[M]&&(n.disableVertexAttribArray(M),v[M]=0)}function g(m,v,M,b,S,x,T){T===!0?n.vertexAttribIPointer(m,v,M,S,x):n.vertexAttribPointer(m,v,M,b,S,x)}function f(){_(),s=!0,a!==r&&(a=r,o(a.object))}function _(){r.geometry=null,r.program=null,r.wireframe=!1}return{setup:function(m,v,M,b,S){let x=!1,T=(function(L,P,E,B){let y=B.wireframe===!0,U=i[P.id];U===void 0&&(U={},i[P.id]=U);let D=L.isInstancedMesh===!0?L.id:0,C=U[D];C===void 0&&(C={},U[D]=C);let I=C[E.id];I===void 0&&(I={},C[E.id]=I);let N=I[y];return N===void 0&&(N=l(n.createVertexArray()),I[y]=N),N})(m,b,M,v);a!==T&&(a=T,o(a.object)),x=(function(L,P,E,B){let y=a.attributes,U=P.attributes,D=0,C=E.getAttributes();for(let I in C)if(C[I].location>=0){let N=y[I],X=U[I];if(X===void 0&&(I==="instanceMatrix"&&L.instanceMatrix&&(X=L.instanceMatrix),I==="instanceColor"&&L.instanceColor&&(X=L.instanceColor)),N===void 0||N.attribute!==X||X&&N.data!==X.data)return!0;D++}return a.attributesNum!==D||a.index!==B})(m,b,M,S),x&&(function(L,P,E,B){let y={},U=P.attributes,D=0,C=E.getAttributes();for(let I in C)if(C[I].location>=0){let N=U[I];N===void 0&&(I==="instanceMatrix"&&L.instanceMatrix&&(N=L.instanceMatrix),I==="instanceColor"&&L.instanceColor&&(N=L.instanceColor));let X={};X.attribute=N,N&&N.data&&(X.data=N.data),y[I]=X,D++}a.attributes=y,a.attributesNum=D,a.index=B})(m,b,M,S),S!==null&&e.update(S,n.ELEMENT_ARRAY_BUFFER),(x||s)&&(s=!1,(function(L,P,E,B){h();let y=B.attributes,U=E.getAttributes(),D=P.defaultAttributeValues;for(let C in U){let I=U[C];if(I.location>=0){let N=y[C];if(N===void 0&&(C==="instanceMatrix"&&L.instanceMatrix&&(N=L.instanceMatrix),C==="instanceColor"&&L.instanceColor&&(N=L.instanceColor)),N!==void 0){let X=N.normalized,J=N.itemSize,W=e.get(N);if(W===void 0)continue;let $=W.buffer,H=W.type,V=W.bytesPerElement,Z=H===n.INT||H===n.UNSIGNED_INT||N.gpuType===Fl;if(N.isInterleavedBufferAttribute){let ee=N.data,oe=ee.stride,fe=N.offset;if(ee.isInstancedInterleavedBuffer){for(let re=0;re<I.locationSize;re++)p(I.location+re,ee.meshPerAttribute);L.isInstancedMesh!==!0&&B._maxInstanceCount===void 0&&(B._maxInstanceCount=ee.meshPerAttribute*ee.count)}else for(let re=0;re<I.locationSize;re++)u(I.location+re);n.bindBuffer(n.ARRAY_BUFFER,$);for(let re=0;re<I.locationSize;re++)g(I.location+re,J/I.locationSize,H,X,oe*V,(fe+J/I.locationSize*re)*V,Z)}else{if(N.isInstancedBufferAttribute){for(let ee=0;ee<I.locationSize;ee++)p(I.location+ee,N.meshPerAttribute);L.isInstancedMesh!==!0&&B._maxInstanceCount===void 0&&(B._maxInstanceCount=N.meshPerAttribute*N.count)}else for(let ee=0;ee<I.locationSize;ee++)u(I.location+ee);n.bindBuffer(n.ARRAY_BUFFER,$);for(let ee=0;ee<I.locationSize;ee++)g(I.location+ee,J/I.locationSize,H,X,J*V,J/I.locationSize*ee*V,Z)}}else if(D!==void 0){let X=D[C];if(X!==void 0)switch(X.length){case 2:n.vertexAttrib2fv(I.location,X);break;case 3:n.vertexAttrib3fv(I.location,X);break;case 4:n.vertexAttrib4fv(I.location,X);break;default:n.vertexAttrib1fv(I.location,X)}}}}d()})(m,v,M,b),S!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(S).buffer))},reset:f,resetDefaultState:_,dispose:function(){f();for(let m in i){let v=i[m];for(let M in v){let b=v[M];for(let S in b){let x=b[S];for(let T in x)c(x[T].object),delete x[T];delete b[S]}}delete i[m]}},releaseStatesOfGeometry:function(m){if(i[m.id]===void 0)return;let v=i[m.id];for(let M in v){let b=v[M];for(let S in b){let x=b[S];for(let T in x)c(x[T].object),delete x[T];delete b[S]}}delete i[m.id]},releaseStatesOfObject:function(m){for(let v in i){let M=i[v],b=m.isInstancedMesh===!0?m.id:0,S=M[b];if(S!==void 0){for(let x in S){let T=S[x];for(let L in T)c(T[L].object),delete T[L];delete S[x]}delete M[b],Object.keys(M).length===0&&delete i[v]}}},releaseStatesOfProgram:function(m){for(let v in i){let M=i[v];for(let b in M){let S=M[b];if(S[m.id]===void 0)continue;let x=S[m.id];for(let T in x)c(x[T].object),delete x[T];delete S[m.id]}}},initAttributes:h,enableAttribute:u,disableUnusedAttributes:d}}function A0(n,e,t){let i;this.setMode=function(r){i=r},this.render=function(r,a){n.drawArrays(i,r,a),t.update(a,i,1)},this.renderInstances=function(r,a,s){s!==0&&(n.drawArraysInstanced(i,r,a,s),t.update(a,i,s))},this.renderMultiDraw=function(r,a,s){if(s===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,r,0,a,0,s);let o=0;for(let c=0;c<s;c++)o+=a[c];t.update(o,i,1)}}function C0(n,e,t,i){let r;function a(h){if(h==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";h="mediump"}return h==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let s=t.precision!==void 0?t.precision:"highp",o=a(s);o!==s&&(De("WebGLRenderer:",s,"not supported, using",o,"instead."),s=o);let c=t.logarithmicDepthBuffer===!0,l=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control");return t.reversedDepthBuffer===!0&&l===!1&&De("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),{isWebGL2:!0,getMaxAnisotropy:function(){if(r!==void 0)return r;if(e.has("EXT_texture_filter_anisotropic")===!0){let h=e.get("EXT_texture_filter_anisotropic");r=n.getParameter(h.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else r=0;return r},getMaxPrecision:a,textureFormatReadable:function(h){return h===ai||i.convert(h)===n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(h){let u=h===Si&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(h!==Ln&&i.convert(h)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&h!==zn&&!u)},precision:s,logarithmicDepthBuffer:c,reversedDepthBuffer:l,maxTextures:n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),maxVertexTextures:n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),maxTextureSize:n.getParameter(n.MAX_TEXTURE_SIZE),maxCubemapSize:n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),maxAttributes:n.getParameter(n.MAX_VERTEX_ATTRIBS),maxVertexUniforms:n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),maxVaryings:n.getParameter(n.MAX_VARYING_VECTORS),maxFragmentUniforms:n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),maxSamples:n.getParameter(n.MAX_SAMPLES),samples:n.getParameter(n.SAMPLES)}}function R0(n){let e=this,t=null,i=0,r=!1,a=!1,s=new vi,o=new Ve,c={value:null,needsUpdate:!1};function l(h,u,p,d){let g=h!==null?h.length:0,f=null;if(g!==0){if(f=c.value,d!==!0||f===null){let _=p+4*g,m=u.matrixWorldInverse;o.getNormalMatrix(m),(f===null||f.length<_)&&(f=new Float32Array(_));for(let v=0,M=p;v!==g;++v,M+=4)s.copy(h[v]).applyMatrix4(m,o),s.normal.toArray(f,M),f[M+3]=s.constant}c.value=f,c.needsUpdate=!0}return e.numPlanes=g,e.numIntersection=0,f}this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(h,u){let p=h.length!==0||u||i!==0||r;return r=u,i=h.length,p},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(h,u){t=l(h,u,0)},this.setState=function(h,u,p){let d=h.clippingPlanes,g=h.clipIntersection,f=h.clipShadows,_=n.get(h);if(!r||d===null||d.length===0||a&&!f)a?l(null):(function(){c.value!==t&&(c.value=t,c.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0})();else{let m=a?0:i,v=4*m,M=_.clippingState||null;c.value=M,M=l(d,u,v,p);for(let b=0;b!==v;++b)M[b]=t[b];_.clippingState=M,this.numIntersection=g?this.numPlanes:0,this.numPlanes+=m}}}Qf.set(-1,0,0,0,1,0,0,0,1);var Pf=[.125,.215,.35,.446,.526,.582],$s=20,Zs=new ji,If=new we,Bu=null,ku=0,zu=0,Gu=!1,P0=new k,Jl=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._sigmas=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,i=.1,r=100,a={}){let{size:s=256,position:o=P0}=a;Bu=this._renderer.getRenderTarget(),ku=this._renderer.getActiveCubeFace(),zu=this._renderer.getActiveMipmapLevel(),Gu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(s);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(e,i,r,c,o),t>0&&this._blur(c,0,0,t),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Nf(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Df(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(Bu,ku,zu),this._renderer.xr.enabled=Gu,e.scissorTest=!1,ja(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===Ha||e.mapping===qr?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Bu=this._renderer.getRenderTarget(),ku=this._renderer.getActiveCubeFace(),zu=this._renderer.getActiveMipmapLevel(),Gu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=t||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:Ct,minFilter:Ct,generateMipmaps:!1,type:Si,format:ai,colorSpace:Ss,depthBuffer:!1},r=Lf(e,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Lf(e,t,i);let{_lodMax:a}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods,sigmas:this._sigmas}=(function(s){let o=[],c=[],l=[],h=s,u=s-4+1+Pf.length;for(let p=0;p<u;p++){let d=Math.pow(2,h);o.push(d);let g=1/d;p>s-4?g=Pf[p-s+4-1]:p===0&&(g=0),c.push(g);let f=1/(d-2),_=-f,m=1+f,v=[_,_,m,_,m,m,_,_,m,m,_,m],M=6,b=6,S=3,x=2,T=1,L=new Float32Array(S*b*M),P=new Float32Array(x*b*M),E=new Float32Array(T*b*M);for(let y=0;y<M;y++){let U=y%3*2/3-1,D=y>2?0:-1,C=[U,D,0,U+2/3,D,0,U+2/3,D+1,0,U,D,0,U+2/3,D+1,0,U,D+1,0];L.set(C,S*b*y),P.set(v,x*b*y);let I=[y,y,y,y,y,y];E.set(I,T*b*y)}let B=new pt;B.setAttribute("position",new _n(L,S)),B.setAttribute("uv",new _n(P,x)),B.setAttribute("faceIndex",new _n(E,T)),l.push(new Tt(B,null)),h>4&&h--}return{lodMeshes:l,sizeLods:o,sigmas:c}})(a)),this._blurMaterial=(function(s,o,c){let l=new Float32Array($s),h=new k(0,1,0);return new gn({name:"SphericalGaussianBlur",defines:{n:$s,CUBEUV_TEXEL_WIDTH:1/o,CUBEUV_TEXEL_HEIGHT:1/c,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:l},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:h}},vertexShader:Kl(),fragmentShader:`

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
		`,blending:bi,depthTest:!1,depthWrite:!1})})(a,e,t),this._ggxMaterial=(function(s,o,c){return new gn({name:"PMREMGGXConvolution",defines:{GGX_SAMPLES:256,CUBEUV_TEXEL_WIDTH:1/o,CUBEUV_TEXEL_HEIGHT:1/c,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:Kl(),fragmentShader:`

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
		`,blending:bi,depthTest:!1,depthWrite:!1})})(a,e,t)}return r}_compileMaterial(e){let t=new Tt(new pt,e);this._renderer.compile(t,Zs)}_sceneToCubeUV(e,t,i,r,a){let s=new Kt(90,1,t,i),o=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],l=this._renderer,h=l.autoClear,u=l.toneMapping;l.getClearColor(If),l.toneMapping=ii,l.autoClear=!1,l.state.buffers.depth.getReversed()&&(l.setRenderTarget(r),l.clearDepth(),l.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new Tt(new Br,new en({name:"PMREM.Background",side:ln,depthWrite:!1,depthTest:!1})));let p=this._backgroundBox,d=p.material,g=!1,f=e.background;f?f.isColor&&(d.color.copy(f),e.background=null,g=!0):(d.color.copy(If),g=!0);for(let _=0;_<6;_++){let m=_%3;m===0?(s.up.set(0,o[_],0),s.position.set(a.x,a.y,a.z),s.lookAt(a.x+c[_],a.y,a.z)):m===1?(s.up.set(0,0,o[_]),s.position.set(a.x,a.y,a.z),s.lookAt(a.x,a.y+c[_],a.z)):(s.up.set(0,o[_],0),s.position.set(a.x,a.y,a.z),s.lookAt(a.x,a.y,a.z+c[_]));let v=this._cubeSize;ja(r,m*v,_>2?v:0,v,v),l.setRenderTarget(r),g&&l.render(p,s),l.render(e,s)}l.toneMapping=u,l.autoClear=h,e.background=f}_textureToCubeUV(e,t){let i=this._renderer,r=e.mapping===Ha||e.mapping===qr;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=Nf()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Df());let a=r?this._cubemapMaterial:this._equirectMaterial,s=this._lodMeshes[0];s.material=a,a.uniforms.envMap.value=e;let o=this._cubeSize;ja(t,0,0,3*o,2*o),i.setRenderTarget(t),i.render(s,Zs)}_applyPMREM(e){let t=this._renderer,i=t.autoClear;t.autoClear=!1;let r=this._lodMeshes.length;for(let a=1;a<r;a++)this._applyGGXFilter(e,a-1,a);t.autoClear=i}_applyGGXFilter(e,t,i){let r=this._renderer,a=this._pingPongRenderTarget,s=this._ggxMaterial,o=this._lodMeshes[i];o.material=s;let c=s.uniforms,l=i/(this._lodMeshes.length-1),h=t/(this._lodMeshes.length-1),u=Math.sqrt(l*l-h*h)*(0+1.25*l),{_lodMax:p}=this,d=this._sizeLods[i],g=3*d*(i>p-4?i-p+4:0),f=4*(this._cubeSize-d);c.envMap.value=e.texture,c.roughness.value=u,c.mipInt.value=p-t,ja(a,g,f,3*d,2*d),r.setRenderTarget(a),r.render(o,Zs),c.envMap.value=a.texture,c.roughness.value=0,c.mipInt.value=p-i,ja(e,g,f,3*d,2*d),r.setRenderTarget(e),r.render(o,Zs)}_blur(e,t,i,r,a){let s=this._pingPongRenderTarget;this._halfBlur(e,s,t,i,r,"latitudinal",a),this._halfBlur(s,e,i,i,r,"longitudinal",a)}_halfBlur(e,t,i,r,a,s,o){let c=this._renderer,l=this._blurMaterial;s!=="latitudinal"&&s!=="longitudinal"&&Ue("blur direction must be either latitudinal or longitudinal!");let h=this._lodMeshes[r];h.material=l;let u=l.uniforms,p=this._sizeLods[i]-1,d=isFinite(a)?Math.PI/(2*p):2*Math.PI/39,g=a/d,f=isFinite(a)?1+Math.floor(3*g):$s;f>$s&&De(`sigmaRadians, ${a}, is too large and will clip, as it requested ${f} samples when the maximum is set to 20`);let _=[],m=0;for(let b=0;b<$s;++b){let S=b/g,x=Math.exp(-S*S/2);_.push(x),b===0?m+=x:b<f&&(m+=2*x)}for(let b=0;b<_.length;b++)_[b]=_[b]/m;u.envMap.value=e.texture,u.samples.value=f,u.weights.value=_,u.latitudinal.value=s==="latitudinal",o&&(u.poleAxis.value=o);let{_lodMax:v}=this;u.dTheta.value=d,u.mipInt.value=v-i;let M=this._sizeLods[r];ja(t,3*M*(r>v-4?r-v+4:0),4*(this._cubeSize-M),3*M,2*M),c.setRenderTarget(t),c.render(h,Zs)}};function Lf(n,e,t){let i=new Rn(n,e,t);return i.texture.mapping=js,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function ja(n,e,t,i,r){n.viewport.set(e,t,i,r),n.scissor.set(e,t,i,r)}function Df(){return new gn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Kl(),fragmentShader:`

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
		`,blending:bi,depthTest:!1,depthWrite:!1})}function Nf(){return new gn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Kl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:bi,depthTest:!1,depthWrite:!1})}function Kl(){return`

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
	`}var Ql=class extends Rn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},r=[i,i,i,i,i,i];this.texture=new Ls(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new Br(5,5,5),a=new gn({name:"CubemapFromEquirect",uniforms:Kr(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:ln,blending:bi});a.uniforms.tEquirect.value=t;let s=new Tt(r,a),o=t.minFilter;return t.minFilter===ri&&(t.minFilter=Ct),new Pl(1,10,this).update(e,s),t.minFilter=o,s.geometry.dispose(),s.material.dispose(),this}clear(e,t=!0,i=!0,r=!0){let a=e.getRenderTarget();for(let s=0;s<6;s++)e.setRenderTarget(this,s),e.clear(t,i,r);e.setRenderTarget(a)}};function I0(n){let e=new WeakMap,t=new WeakMap,i=null;function r(o,c){return c===Nl?o.mapping=Ha:c===Ul&&(o.mapping=qr),o}function a(o){let c=o.target;c.removeEventListener("dispose",a);let l=e.get(c);l!==void 0&&(e.delete(c),l.dispose())}function s(o){let c=o.target;c.removeEventListener("dispose",s);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}return{get:function(o,c=!1){return o==null?null:c?(function(l){if(l&&l.isTexture){let h=l.mapping,u=h===Nl||h===Ul,p=h===Ha||h===qr;if(u||p){let d=t.get(l),g=d!==void 0?d.texture.pmremVersion:0;if(l.isRenderTargetTexture&&l.pmremVersion!==g)return i===null&&(i=new Jl(n)),d=u?i.fromEquirectangular(l,d):i.fromCubemap(l,d),d.texture.pmremVersion=l.pmremVersion,t.set(l,d),d.texture;if(d!==void 0)return d.texture;{let f=l.image;return u&&f&&f.height>0||p&&f&&(function(_){let m=0,v=6;for(let M=0;M<v;M++)_[M]!==void 0&&m++;return m===v})(f)?(i===null&&(i=new Jl(n)),d=u?i.fromEquirectangular(l):i.fromCubemap(l),d.texture.pmremVersion=l.pmremVersion,t.set(l,d),l.addEventListener("dispose",s),d.texture):null}}}return l})(o):(function(l){if(l&&l.isTexture){let h=l.mapping;if(h===Nl||h===Ul){if(e.has(l))return r(e.get(l).texture,l.mapping);{let u=l.image;if(u&&u.height>0){let p=new Ql(u.height);return p.fromEquirectangularTexture(n,l),e.set(l,p),l.addEventListener("dispose",a),r(p.texture,l.mapping)}return null}}}return l})(o)},dispose:function(){e=new WeakMap,t=new WeakMap,i!==null&&(i.dispose(),i=null)}}}function L0(n){let e={};function t(i){if(e[i]!==void 0)return e[i];let r=n.getExtension(i);return e[i]=r,r}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){let r=t(i);return r===null&&Or("WebGLRenderer: "+i+" extension not supported."),r}}}function D0(n,e,t,i){let r={},a=new WeakMap;function s(c){let l=c.target;l.index!==null&&e.remove(l.index);for(let u in l.attributes)e.remove(l.attributes[u]);l.removeEventListener("dispose",s),delete r[l.id];let h=a.get(l);h&&(e.remove(h),a.delete(l)),i.releaseStatesOfGeometry(l),l.isInstancedBufferGeometry===!0&&delete l._maxInstanceCount,t.memory.geometries--}function o(c){let l=[],h=c.index,u=c.attributes.position,p=0;if(u===void 0)return;if(h!==null){let f=h.array;p=h.version;for(let _=0,m=f.length;_<m;_+=3){let v=f[_+0],M=f[_+1],b=f[_+2];l.push(v,M,M,b,b,v)}}else{let f=u.array;p=u.version;for(let _=0,m=f.length/3-1;_<m;_+=3){let v=_+0,M=_+1,b=_+2;l.push(v,M,M,b,b,v)}}let d=new(u.count>=65535?Rs:Cs)(l,1);d.version=p;let g=a.get(c);g&&e.remove(g),a.set(c,d)}return{get:function(c,l){return r[l.id]===!0||(l.addEventListener("dispose",s),r[l.id]=!0,t.memory.geometries++),l},update:function(c){let l=c.attributes;for(let h in l)e.update(l[h],n.ARRAY_BUFFER)},getWireframeAttribute:function(c){let l=a.get(c);if(l){let h=c.index;h!==null&&l.version<h.version&&o(c)}else o(c);return a.get(c)}}}function N0(n,e,t){let i,r,a;this.setMode=function(s){i=s},this.setIndex=function(s){r=s.type,a=s.bytesPerElement},this.render=function(s,o){n.drawElements(i,o,r,s*a),t.update(o,i,1)},this.renderInstances=function(s,o,c){c!==0&&(n.drawElementsInstanced(i,o,r,s*a,c),t.update(o,i,c))},this.renderMultiDraw=function(s,o,c){if(c===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,o,0,r,s,0,c);let l=0;for(let h=0;h<c;h++)l+=o[h];t.update(l,i,1)}}function U0(n){let e={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:{geometries:0,textures:0},render:e,programs:null,autoReset:!0,reset:function(){e.calls=0,e.triangles=0,e.points=0,e.lines=0},update:function(t,i,r){switch(e.calls++,i){case n.TRIANGLES:e.triangles+=r*(t/3);break;case n.LINES:e.lines+=r*(t/2);break;case n.LINE_STRIP:e.lines+=r*(t-1);break;case n.LINE_LOOP:e.lines+=r*t;break;case n.POINTS:e.points+=r*t;break;default:Ue("WebGLInfo: Unknown draw mode:",i)}}}}function O0(n,e,t){let i=new WeakMap,r=new ft;return{update:function(a,s,o){let c=a.morphTargetInfluences,l=s.morphAttributes.position||s.morphAttributes.normal||s.morphAttributes.color,h=l!==void 0?l.length:0,u=i.get(s);if(u===void 0||u.count!==h){let L=function(){x.dispose(),i.delete(s),s.removeEventListener("dispose",L)};u!==void 0&&u.texture.dispose();let p=s.morphAttributes.position!==void 0,d=s.morphAttributes.normal!==void 0,g=s.morphAttributes.color!==void 0,f=s.morphAttributes.position||[],_=s.morphAttributes.normal||[],m=s.morphAttributes.color||[],v=0;p===!0&&(v=1),d===!0&&(v=2),g===!0&&(v=3);let M=s.attributes.position.count*v,b=1;M>e.maxTextureSize&&(b=Math.ceil(M/e.maxTextureSize),M=e.maxTextureSize);let S=new Float32Array(M*b*4*h),x=new Ts(S,M,b,h);x.type=zn,x.needsUpdate=!0;let T=4*v;for(let P=0;P<h;P++){let E=f[P],B=_[P],y=m[P],U=M*b*4*P;for(let D=0;D<E.count;D++){let C=D*T;p===!0&&(r.fromBufferAttribute(E,D),S[U+C+0]=r.x,S[U+C+1]=r.y,S[U+C+2]=r.z,S[U+C+3]=0),d===!0&&(r.fromBufferAttribute(B,D),S[U+C+4]=r.x,S[U+C+5]=r.y,S[U+C+6]=r.z,S[U+C+7]=0),g===!0&&(r.fromBufferAttribute(y,D),S[U+C+8]=r.x,S[U+C+9]=r.y,S[U+C+10]=r.z,S[U+C+11]=y.itemSize===4?r.w:1)}}u={count:h,texture:x,size:new de(M,b)},i.set(s,u),s.addEventListener("dispose",L)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)o.getUniforms().setValue(n,"morphTexture",a.morphTexture,t);else{let p=0;for(let g=0;g<c.length;g++)p+=c[g];let d=s.morphTargetsRelative?1:1-p;o.getUniforms().setValue(n,"morphTargetBaseInfluence",d),o.getUniforms().setValue(n,"morphTargetInfluences",c)}o.getUniforms().setValue(n,"morphTargetsTexture",u.texture,t),o.getUniforms().setValue(n,"morphTargetsTextureSize",u.size)}}}function F0(n,e,t,i,r){let a=new WeakMap;function s(o){let c=o.target;c.removeEventListener("dispose",s),i.releaseStatesOfObject(c),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:function(o){let c=r.render.frame,l=o.geometry,h=e.get(o,l);if(a.get(h)!==c&&(e.update(h),a.set(h,c)),o.isInstancedMesh&&(o.hasEventListener("dispose",s)===!1&&o.addEventListener("dispose",s),a.get(o)!==c&&(t.update(o.instanceMatrix,n.ARRAY_BUFFER),o.instanceColor!==null&&t.update(o.instanceColor,n.ARRAY_BUFFER),a.set(o,c))),o.isSkinnedMesh){let u=o.skeleton;a.get(u)!==c&&(u.update(),a.set(u,c))}return h},dispose:function(){a=new WeakMap}}}var B0={[Fh]:"LINEAR_TONE_MAPPING",[Bh]:"REINHARD_TONE_MAPPING",[kh]:"CINEON_TONE_MAPPING",[Ga]:"ACES_FILMIC_TONE_MAPPING",[Gh]:"AGX_TONE_MAPPING",[Hh]:"NEUTRAL_TONE_MAPPING",[zh]:"CUSTOM_TONE_MAPPING"};function k0(n,e,t,i,r,a){let s=new Rn(e,t,{type:n,depthBuffer:r,stencilBuffer:a,samples:i?4:0,depthTexture:r?new Wi(e,t):void 0}),o=new Rn(e,t,{type:Si,depthBuffer:!1,stencilBuffer:!1}),c=new pt;c.setAttribute("position",new Le([-1,3,0,-1,-1,0,3,-1,0],3)),c.setAttribute("uv",new Le([0,2,0,0,2,0],2));let l=new vl({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),h=new Tt(c,l),u=new ji(-1,1,1,-1,0,1),p,d=null,g=null,f=!1,_=null,m=[],v=!1;this.setSize=function(M,b){s.setSize(M,b),o.setSize(M,b);for(let S=0;S<m.length;S++){let x=m[S];x.setSize&&x.setSize(M,b)}},this.setEffects=function(M){m=M,v=m.length>0&&m[0].isRenderPass===!0;let b=s.width,S=s.height;for(let x=0;x<m.length;x++){let T=m[x];T.setSize&&T.setSize(b,S)}},this.begin=function(M,b){if(f||M.toneMapping===ii&&m.length===0)return!1;if(_=b,b!==null){let S=b.width,x=b.height;s.width===S&&s.height===x||this.setSize(S,x)}return v===!1&&M.setRenderTarget(s),p=M.toneMapping,M.toneMapping=ii,!0},this.hasRenderPass=function(){return v},this.end=function(M,b){M.toneMapping=p,f=!0;let S=s,x=o;for(let T=0;T<m.length;T++){let L=m[T];if(L.enabled!==!1&&(L.render(M,x,S,b),L.needsSwap!==!1)){let P=S;S=x,x=P}}if(d!==M.outputColorSpace||g!==M.toneMapping){d=M.outputColorSpace,g=M.toneMapping,l.defines={},nt.getTransfer(d)===ht&&(l.defines.SRGB_TRANSFER="");let T=B0[g];T&&(l.defines[T]=""),l.needsUpdate=!0}l.uniforms.tDiffuse.value=S.texture,M.setRenderTarget(_),M.render(h,u),_=null,f=!1},this.isCompositing=function(){return f},this.dispose=function(){s.depthTexture&&s.depthTexture.dispose(),s.dispose(),o.dispose(),c.dispose(),l.dispose()}}var em=new xn,Wu=new Wi(1,1),tm=new Ts,nm=new tl,im=new Ls,Uf=[],Of=[],Ff=new Float32Array(16),Bf=new Float32Array(9),kf=new Float32Array(4);function $a(n,e,t){let i=n[0];if(i<=0||i>0)return n;let r=e*t,a=Uf[r];if(a===void 0&&(a=new Float32Array(r),Uf[r]=a),e!==0){i.toArray(a,0);for(let s=1,o=0;s!==e;++s)o+=t,n[s].toArray(a,o)}return a}function Xt(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function qt(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function ec(n,e){let t=Of[e];t===void 0&&(t=new Int32Array(e),Of[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function z0(n,e){let t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function G0(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Xt(t,e))return;n.uniform2fv(this.addr,e),qt(t,e)}}function H0(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)t[0]===e.r&&t[1]===e.g&&t[2]===e.b||(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Xt(t,e))return;n.uniform3fv(this.addr,e),qt(t,e)}}function V0(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Xt(t,e))return;n.uniform4fv(this.addr,e),qt(t,e)}}function W0(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Xt(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),qt(t,e)}else{if(Xt(t,i))return;kf.set(i),n.uniformMatrix2fv(this.addr,!1,kf),qt(t,i)}}function X0(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Xt(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),qt(t,e)}else{if(Xt(t,i))return;Bf.set(i),n.uniformMatrix3fv(this.addr,!1,Bf),qt(t,i)}}function q0(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Xt(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),qt(t,e)}else{if(Xt(t,i))return;Ff.set(i),n.uniformMatrix4fv(this.addr,!1,Ff),qt(t,i)}}function j0(n,e){let t=this.cache;t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function Y0(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Xt(t,e))return;n.uniform2iv(this.addr,e),qt(t,e)}}function $0(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Xt(t,e))return;n.uniform3iv(this.addr,e),qt(t,e)}}function Z0(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Xt(t,e))return;n.uniform4iv(this.addr,e),qt(t,e)}}function J0(n,e){let t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function K0(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Xt(t,e))return;n.uniform2uiv(this.addr,e),qt(t,e)}}function Q0(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Xt(t,e))return;n.uniform3uiv(this.addr,e),qt(t,e)}}function ev(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Xt(t,e))return;n.uniform4uiv(this.addr,e),qt(t,e)}}function tv(n,e,t){let i=this.cache,r=t.allocateTextureUnit(),a;i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),this.type===n.SAMPLER_2D_SHADOW?(Wu.compareFunction=t.isReversedDepthBuffer()?Yl:jl,a=Wu):a=em,t.setTexture2D(e||a,r)}function nv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture3D(e||nm,r)}function iv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTextureCube(e||im,r)}function rv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture2DArray(e||tm,r)}function av(n,e){n.uniform1fv(this.addr,e)}function sv(n,e){let t=$a(e,this.size,2);n.uniform2fv(this.addr,t)}function ov(n,e){let t=$a(e,this.size,3);n.uniform3fv(this.addr,t)}function lv(n,e){let t=$a(e,this.size,4);n.uniform4fv(this.addr,t)}function cv(n,e){let t=$a(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function hv(n,e){let t=$a(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function uv(n,e){let t=$a(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function dv(n,e){n.uniform1iv(this.addr,e)}function pv(n,e){n.uniform2iv(this.addr,e)}function fv(n,e){n.uniform3iv(this.addr,e)}function mv(n,e){n.uniform4iv(this.addr,e)}function gv(n,e){n.uniform1uiv(this.addr,e)}function vv(n,e){n.uniform2uiv(this.addr,e)}function yv(n,e){n.uniform3uiv(this.addr,e)}function xv(n,e){n.uniform4uiv(this.addr,e)}function _v(n,e,t){let i=this.cache,r=e.length,a=ec(t,r),s;Xt(i,a)||(n.uniform1iv(this.addr,a),qt(i,a)),s=this.type===n.SAMPLER_2D_SHADOW?Wu:em;for(let o=0;o!==r;++o)t.setTexture2D(e[o]||s,a[o])}function Mv(n,e,t){let i=this.cache,r=e.length,a=ec(t,r);Xt(i,a)||(n.uniform1iv(this.addr,a),qt(i,a));for(let s=0;s!==r;++s)t.setTexture3D(e[s]||nm,a[s])}function bv(n,e,t){let i=this.cache,r=e.length,a=ec(t,r);Xt(i,a)||(n.uniform1iv(this.addr,a),qt(i,a));for(let s=0;s!==r;++s)t.setTextureCube(e[s]||im,a[s])}function Sv(n,e,t){let i=this.cache,r=e.length,a=ec(t,r);Xt(i,a)||(n.uniform1iv(this.addr,a),qt(i,a));for(let s=0;s!==r;++s)t.setTexture2DArray(e[s]||tm,a[s])}var Xu=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=(function(r){switch(r){case 5126:return z0;case 35664:return G0;case 35665:return H0;case 35666:return V0;case 35674:return W0;case 35675:return X0;case 35676:return q0;case 5124:case 35670:return j0;case 35667:case 35671:return Y0;case 35668:case 35672:return $0;case 35669:case 35673:return Z0;case 5125:return J0;case 36294:return K0;case 36295:return Q0;case 36296:return ev;case 35678:case 36198:case 36298:case 36306:case 35682:return tv;case 35679:case 36299:case 36307:return nv;case 35680:case 36300:case 36308:case 36293:return iv;case 36289:case 36303:case 36311:case 36292:return rv}})(t.type)}},qu=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=(function(r){switch(r){case 5126:return av;case 35664:return sv;case 35665:return ov;case 35666:return lv;case 35674:return cv;case 35675:return hv;case 35676:return uv;case 5124:case 35670:return dv;case 35667:case 35671:return pv;case 35668:case 35672:return fv;case 35669:case 35673:return mv;case 5125:return gv;case 36294:return vv;case 36295:return yv;case 36296:return xv;case 35678:case 36198:case 36298:case 36306:case 35682:return _v;case 35679:case 36299:case 36307:return Mv;case 35680:case 36300:case 36308:case 36293:return bv;case 36289:case 36303:case 36311:case 36292:return Sv}})(t.type)}},ju=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){let r=this.seq;for(let a=0,s=r.length;a!==s;++a){let o=r[a];o.setValue(e,t[o.id],i)}}},Hu=/(\w+)(\])?(\[|\.)?/g;function zf(n,e){n.seq.push(e),n.map[e.id]=e}function wv(n,e,t){let i=n.name,r=i.length;for(Hu.lastIndex=0;;){let a=Hu.exec(i),s=Hu.lastIndex,o=a[1],c=a[2]==="]",l=a[3];if(c&&(o|=0),l===void 0||l==="["&&s+2===r){zf(t,l===void 0?new Xu(o,n,e):new qu(o,n,e));break}{let h=t.map[o];h===void 0&&(h=new ju(o),zf(t,h)),t=h}}}var Ya=class{constructor(e,t){this.seq=[],this.map={};let i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let o=e.getActiveUniform(t,s);wv(o,e.getUniformLocation(t,o.name),this)}let r=[],a=[];for(let s of this.seq)s.type===e.SAMPLER_2D_SHADOW||s.type===e.SAMPLER_CUBE_SHADOW||s.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(s):a.push(s);r.length>0&&(this.seq=r.concat(a))}setValue(e,t,i,r){let a=this.map[t];a!==void 0&&a.setValue(e,i,r)}setOptional(e,t,i){let r=t[i];r!==void 0&&this.setValue(e,i,r)}static upload(e,t,i,r){for(let a=0,s=t.length;a!==s;++a){let o=t[a],c=i[o.id];c.needsUpdate!==!1&&o.setValue(e,c.value,r)}}static seqWithValue(e,t){let i=[];for(let r=0,a=e.length;r!==a;++r){let s=e[r];s.id in t&&i.push(s)}return i}};function Gf(n,e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}var Ev=0,Hf=new Ve;function Vf(n,e,t){let i=n.getShaderParameter(e,n.COMPILE_STATUS),r=(n.getShaderInfoLog(e)||"").trim();if(i&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let s=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+(function(o,c){let l=o.split(`
`),h=[],u=Math.max(c-6,0),p=Math.min(c+6,l.length);for(let d=u;d<p;d++){let g=d+1;h.push(`${g===c?">":" "} ${g}: ${l[d]}`)}return h.join(`
`)})(n.getShaderSource(e),s)}return r}function Tv(n,e){let t=(function(i){nt._getMatrix(Hf,nt.workingColorSpace,i);let r=`mat3( ${Hf.elements.map(a=>a.toFixed(4))} )`;switch(nt.getTransfer(i)){case ws:return[r,"LinearTransferOETF"];case ht:return[r,"sRGBTransferOETF"];default:return De("WebGLProgram: Unsupported color space: ",i),[r,"LinearTransferOETF"]}})(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}var Av={[Fh]:"Linear",[Bh]:"Reinhard",[kh]:"Cineon",[Ga]:"ACESFilmic",[Gh]:"AgX",[Hh]:"Neutral",[zh]:"Custom"};function Cv(n,e){let t=Av[e];return t===void 0?(De("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+n+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var Zl=new k;function Rv(){return nt.getLuminanceCoefficients(Zl),["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${Zl.x.toFixed(4)}, ${Zl.y.toFixed(4)}, ${Zl.z.toFixed(4)} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Js(n){return n!==""}function Wf(n,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function Xf(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var Pv=/^[ \t]*#include +<([\w\d./]+)>/gm;function Yu(n){return n.replace(Pv,Lv)}var Iv=new Map;function Lv(n,e){let t=$e[e];if(t===void 0){let i=Iv.get(e);if(i===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");t=$e[i],De('WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i)}return Yu(t)}var Dv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function qf(n){return n.replace(Dv,Nv)}function Nv(n,e,t,i){let r="";for(let a=parseInt(e);a<parseInt(t);a++)r+=i.replace(/\[\s*i\s*\]/g,"[ "+a+" ]").replace(/UNROLLED_LOOP_INDEX/g,a);return r}function jf(n){let e=`precision ${n.precision} float;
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
#define LOW_PRECISION`),e}var Uv={[Wr]:"SHADOWMAP_TYPE_PCF",[Ba]:"SHADOWMAP_TYPE_VSM"},Ov={[Ha]:"ENVMAP_TYPE_CUBE",[qr]:"ENVMAP_TYPE_CUBE",[js]:"ENVMAP_TYPE_CUBE_UV"},Fv={[qr]:"ENVMAP_MODE_REFRACTION"},Bv={[of]:"ENVMAP_BLENDING_MULTIPLY",[lf]:"ENVMAP_BLENDING_MIX",[cf]:"ENVMAP_BLENDING_ADD"};function kv(n,e,t,i){let r=n.getContext(),a=t.defines,s=t.vertexShader,o=t.fragmentShader,c=(function(B){return Uv[B.shadowMapType]||"SHADOWMAP_TYPE_BASIC"})(t),l=(function(B){return B.envMap===!1?"ENVMAP_TYPE_CUBE":Ov[B.envMapMode]||"ENVMAP_TYPE_CUBE"})(t),h=(function(B){return B.envMap===!1?"ENVMAP_MODE_REFLECTION":Fv[B.envMapMode]||"ENVMAP_MODE_REFLECTION"})(t),u=(function(B){return B.envMap===!1?"ENVMAP_BLENDING_NONE":Bv[B.combine]||"ENVMAP_BLENDING_NONE"})(t),p=(function(B){let y=B.envMapCubeUVHeight;if(y===null)return null;let U=Math.log2(y)-2,D=1/y;return{texelWidth:1/(3*Math.max(Math.pow(2,U),112)),texelHeight:D,maxMip:U}})(t),d=(function(B){return[B.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",B.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Js).join(`
`)})(t),g=(function(B){let y=[];for(let U in B){let D=B[U];D!==!1&&y.push("#define "+U+" "+D)}return y.join(`
`)})(a),f=r.createProgram(),_,m,v=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(_=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(Js).join(`
`),_.length>0&&(_+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(Js).join(`
`),m.length>0&&(m+=`
`)):(_=[jf(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Js).join(`
`),m=[jf(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",p?"#define CUBEUV_TEXEL_WIDTH "+p.texelWidth:"",p?"#define CUBEUV_TEXEL_HEIGHT "+p.texelHeight:"",p?"#define CUBEUV_MAX_MIP "+p.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.numLightProbeGrids>0?"#define USE_LIGHT_PROBES_GRID":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==ii?"#define TONE_MAPPING":"",t.toneMapping!==ii?$e.tonemapping_pars_fragment:"",t.toneMapping!==ii?Cv("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",$e.colorspace_pars_fragment,Tv("linearToOutputTexel",t.outputColorSpace),Rv(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Js).join(`
`)),s=Yu(s),s=Wf(s,t),s=Xf(s,t),o=Yu(o),o=Wf(o,t),o=Xf(o,t),s=qf(s),o=qf(o),t.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,_=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,m=["#define varying in",t.glslVersion===Au?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Au?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let M=v+_+s,b=v+m+o,S=Gf(r,r.VERTEX_SHADER,M),x=Gf(r,r.FRAGMENT_SHADER,b);function T(B){if(n.debug.checkShaderErrors){let y=r.getProgramInfoLog(f)||"",U=r.getShaderInfoLog(S)||"",D=r.getShaderInfoLog(x)||"",C=y.trim(),I=U.trim(),N=D.trim(),X=!0,J=!0;if(r.getProgramParameter(f,r.LINK_STATUS)===!1)if(X=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(r,f,S,x);else{let W=Vf(r,S,"vertex"),$=Vf(r,x,"fragment");Ue("WebGLProgram: Shader Error "+r.getError()+" - VALIDATE_STATUS "+r.getProgramParameter(f,r.VALIDATE_STATUS)+`

Material Name: `+B.name+`
Material Type: `+B.type+`

Program Info Log: `+C+`
`+W+`
`+$)}else C!==""?De("WebGLProgram: Program Info Log:",C):I!==""&&N!==""||(J=!1);J&&(B.diagnostics={runnable:X,programLog:C,vertexShader:{log:I,prefix:_},fragmentShader:{log:N,prefix:m}})}r.deleteShader(S),r.deleteShader(x),L=new Ya(r,f),P=(function(y,U){let D={},C=y.getProgramParameter(U,y.ACTIVE_ATTRIBUTES);for(let I=0;I<C;I++){let N=y.getActiveAttrib(U,I),X=N.name,J=1;N.type===y.FLOAT_MAT2&&(J=2),N.type===y.FLOAT_MAT3&&(J=3),N.type===y.FLOAT_MAT4&&(J=4),D[X]={type:N.type,location:y.getAttribLocation(U,X),locationSize:J}}return D})(r,f)}let L,P;r.attachShader(f,S),r.attachShader(f,x),t.index0AttributeName!==void 0?r.bindAttribLocation(f,0,t.index0AttributeName):t.hasPositionAttribute===!0&&r.bindAttribLocation(f,0,"position"),r.linkProgram(f),this.getUniforms=function(){return L===void 0&&T(this),L},this.getAttributes=function(){return P===void 0&&T(this),P};let E=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return E===!1&&(E=r.getProgramParameter(f,37297)),E},this.destroy=function(){i.releaseStatesOfProgram(this),r.deleteProgram(f),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=Ev++,this.cacheKey=e,this.usedTimes=1,this.program=f,this.vertexShader=S,this.fragmentShader=x,this}var zv=0,$u=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,i){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(i)===!1&&(r.add(i),i.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){let t=this.shaderCache,i=t.get(e);return i===void 0&&(i=new Zu(e),t.set(e,i)),i}},Zu=class{constructor(e){this.id=zv++,this.code=e,this.usedTimes=0}};function Gv(n,e,t,i,r,a){let s=new Ia,o=new $u,c=new Set,l=[],h=new Map,u=i.logarithmicDepthBuffer,p=i.precision,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function g(f){return c.add(f),f===0?"uv":`uv${f}`}return{getParameters:function(f,_,m,v,M,b){let S=v.fog,x=M.geometry,T=f.isMeshStandardMaterial||f.isMeshLambertMaterial||f.isMeshPhongMaterial?v.environment:null,L=f.isMeshStandardMaterial||f.isMeshLambertMaterial&&!f.envMap||f.isMeshPhongMaterial&&!f.envMap,P=e.get(f.envMap||T,L),E=P&&P.mapping===js?P.image.height:null,B=d[f.type];f.precision!==null&&(p=i.getMaxPrecision(f.precision),p!==f.precision&&De("WebGLProgram.getParameters:",f.precision,"not supported, using",p,"instead."));let y=x.morphAttributes.position||x.morphAttributes.normal||x.morphAttributes.color,U=y!==void 0?y.length:0,D,C,I,N,X=0;if(x.morphAttributes.position!==void 0&&(X=1),x.morphAttributes.normal!==void 0&&(X=2),x.morphAttributes.color!==void 0&&(X=3),B){let Xn=Ei[B];D=Xn.vertexShader,C=Xn.fragmentShader}else{D=f.vertexShader,C=f.fragmentShader;let Xn=o.getVertexShaderStage(f),Cr=o.getFragmentShaderStage(f);o.update(f,Xn,Cr),I=Xn.id,N=Cr.id}let J=n.getRenderTarget(),W=n.state.buffers.depth.getReversed(),$=M.isInstancedMesh===!0,H=M.isBatchedMesh===!0,V=!!f.map,Z=!!f.matcap,ee=!!P,oe=!!f.aoMap,fe=!!f.lightMap,re=!!f.bumpMap&&f.wireframe===!1,G=!!f.normalMap,R=!!f.displacementMap,z=!!f.emissiveMap,Y=!!f.metalnessMap,A=!!f.roughnessMap,j=f.anisotropy>0,q=f.clearcoat>0,O=f.dispersion>0,te=f.iridescence>0,ae=f.sheen>0,se=f.transmission>0,pe=j&&!!f.anisotropyMap,Ee=q&&!!f.clearcoatMap,Te=q&&!!f.clearcoatNormalMap,xe=q&&!!f.clearcoatRoughnessMap,Ne=te&&!!f.iridescenceMap,ue=te&&!!f.iridescenceThicknessMap,ge=ae&&!!f.sheenColorMap,me=ae&&!!f.sheenRoughnessMap,be=!!f.specularMap,vt=!!f.specularColorMap,ct=!!f.specularIntensityMap,It=se&&!!f.transmissionMap,fn=se&&!!f.thicknessMap,Ie=!!f.gradientMap,dt=!!f.alphaMap,Je=f.alphaTest>0,Zt=!!f.alphaHash,yt=!!f.extensions,Gt=ii;f.toneMapped&&(J!==null&&J.isXRRenderTarget!==!0||(Gt=n.toneMapping));let At={shaderID:B,shaderType:f.type,shaderName:f.name,vertexShader:D,fragmentShader:C,defines:f.defines,customVertexShaderID:I,customFragmentShaderID:N,isRawShaderMaterial:f.isRawShaderMaterial===!0,glslVersion:f.glslVersion,precision:p,batching:H,batchingColor:H&&M._colorsTexture!==null,instancing:$,instancingColor:$&&M.instanceColor!==null,instancingMorph:$&&M.morphTexture!==null,outputColorSpace:J===null?n.outputColorSpace:J.isXRRenderTarget===!0?J.texture.colorSpace:nt.workingColorSpace,alphaToCoverage:!!f.alphaToCoverage,map:V,matcap:Z,envMap:ee,envMapMode:ee&&P.mapping,envMapCubeUVHeight:E,aoMap:oe,lightMap:fe,bumpMap:re,normalMap:G,displacementMap:R,emissiveMap:z,normalMapObjectSpace:G&&f.normalMapType===pf,normalMapTangentSpace:G&&f.normalMapType===Tu,packedNormalMap:G&&f.normalMapType===Tu&&(Un=f.normalMap.format,Un===Yr||Un===Xl||Un===ql),metalnessMap:Y,roughnessMap:A,anisotropy:j,anisotropyMap:pe,clearcoat:q,clearcoatMap:Ee,clearcoatNormalMap:Te,clearcoatRoughnessMap:xe,dispersion:O,iridescence:te,iridescenceMap:Ne,iridescenceThicknessMap:ue,sheen:ae,sheenColorMap:ge,sheenRoughnessMap:me,specularMap:be,specularColorMap:vt,specularIntensityMap:ct,transmission:se,transmissionMap:It,thicknessMap:fn,gradientMap:Ie,opaque:f.transparent===!1&&f.blending===Xr&&f.alphaToCoverage===!1,alphaMap:dt,alphaTest:Je,alphaHash:Zt,combine:f.combine,mapUv:V&&g(f.map.channel),aoMapUv:oe&&g(f.aoMap.channel),lightMapUv:fe&&g(f.lightMap.channel),bumpMapUv:re&&g(f.bumpMap.channel),normalMapUv:G&&g(f.normalMap.channel),displacementMapUv:R&&g(f.displacementMap.channel),emissiveMapUv:z&&g(f.emissiveMap.channel),metalnessMapUv:Y&&g(f.metalnessMap.channel),roughnessMapUv:A&&g(f.roughnessMap.channel),anisotropyMapUv:pe&&g(f.anisotropyMap.channel),clearcoatMapUv:Ee&&g(f.clearcoatMap.channel),clearcoatNormalMapUv:Te&&g(f.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:xe&&g(f.clearcoatRoughnessMap.channel),iridescenceMapUv:Ne&&g(f.iridescenceMap.channel),iridescenceThicknessMapUv:ue&&g(f.iridescenceThicknessMap.channel),sheenColorMapUv:ge&&g(f.sheenColorMap.channel),sheenRoughnessMapUv:me&&g(f.sheenRoughnessMap.channel),specularMapUv:be&&g(f.specularMap.channel),specularColorMapUv:vt&&g(f.specularColorMap.channel),specularIntensityMapUv:ct&&g(f.specularIntensityMap.channel),transmissionMapUv:It&&g(f.transmissionMap.channel),thicknessMapUv:fn&&g(f.thicknessMap.channel),alphaMapUv:dt&&g(f.alphaMap.channel),vertexTangents:!!x.attributes.tangent&&(G||j),vertexNormals:!!x.attributes.normal,vertexColors:f.vertexColors,vertexAlphas:f.vertexColors===!0&&!!x.attributes.color&&x.attributes.color.itemSize===4,pointsUvs:M.isPoints===!0&&!!x.attributes.uv&&(V||dt),fog:!!S,useFog:f.fog===!0,fogExp2:!!S&&S.isFogExp2,flatShading:f.wireframe===!1&&(f.flatShading===!0||x.attributes.normal===void 0&&G===!1&&(f.isMeshLambertMaterial||f.isMeshPhongMaterial||f.isMeshStandardMaterial||f.isMeshPhysicalMaterial)),sizeAttenuation:f.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:W,skinning:M.isSkinnedMesh===!0,hasPositionAttribute:x.attributes.position!==void 0,morphTargets:x.morphAttributes.position!==void 0,morphNormals:x.morphAttributes.normal!==void 0,morphColors:x.morphAttributes.color!==void 0,morphTargetsCount:U,morphTextureStride:X,numDirLights:_.directional.length,numPointLights:_.point.length,numSpotLights:_.spot.length,numSpotLightMaps:_.spotLightMap.length,numRectAreaLights:_.rectArea.length,numHemiLights:_.hemi.length,numDirLightShadows:_.directionalShadowMap.length,numPointLightShadows:_.pointShadowMap.length,numSpotLightShadows:_.spotShadowMap.length,numSpotLightShadowsWithMaps:_.numSpotLightShadowsWithMaps,numLightProbes:_.numLightProbes,numLightProbeGrids:b.length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:f.dithering,shadowMapEnabled:n.shadowMap.enabled&&m.length>0,shadowMapType:n.shadowMap.type,toneMapping:Gt,decodeVideoTexture:V&&f.map.isVideoTexture===!0&&nt.getTransfer(f.map.colorSpace)===ht,decodeVideoTextureEmissive:z&&f.emissiveMap.isVideoTexture===!0&&nt.getTransfer(f.emissiveMap.colorSpace)===ht,premultipliedAlpha:f.premultipliedAlpha,doubleSided:f.side===Mi,flipSided:f.side===ln,useDepthPacking:f.depthPacking>=0,depthPacking:f.depthPacking||0,index0AttributeName:f.index0AttributeName,extensionClipCullDistance:yt&&f.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(yt&&f.extensions.multiDraw===!0||H)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:f.customProgramCacheKey()};var Un;return At.vertexUv1s=c.has(1),At.vertexUv2s=c.has(2),At.vertexUv3s=c.has(3),c.clear(),At},getProgramCacheKey:function(f){let _=[];if(f.shaderID?_.push(f.shaderID):(_.push(f.customVertexShaderID),_.push(f.customFragmentShaderID)),f.defines!==void 0)for(let m in f.defines)_.push(m),_.push(f.defines[m]);return f.isRawShaderMaterial===!1&&((function(m,v){m.push(v.precision),m.push(v.outputColorSpace),m.push(v.envMapMode),m.push(v.envMapCubeUVHeight),m.push(v.mapUv),m.push(v.alphaMapUv),m.push(v.lightMapUv),m.push(v.aoMapUv),m.push(v.bumpMapUv),m.push(v.normalMapUv),m.push(v.displacementMapUv),m.push(v.emissiveMapUv),m.push(v.metalnessMapUv),m.push(v.roughnessMapUv),m.push(v.anisotropyMapUv),m.push(v.clearcoatMapUv),m.push(v.clearcoatNormalMapUv),m.push(v.clearcoatRoughnessMapUv),m.push(v.iridescenceMapUv),m.push(v.iridescenceThicknessMapUv),m.push(v.sheenColorMapUv),m.push(v.sheenRoughnessMapUv),m.push(v.specularMapUv),m.push(v.specularColorMapUv),m.push(v.specularIntensityMapUv),m.push(v.transmissionMapUv),m.push(v.thicknessMapUv),m.push(v.combine),m.push(v.fogExp2),m.push(v.sizeAttenuation),m.push(v.morphTargetsCount),m.push(v.morphAttributeCount),m.push(v.numDirLights),m.push(v.numPointLights),m.push(v.numSpotLights),m.push(v.numSpotLightMaps),m.push(v.numHemiLights),m.push(v.numRectAreaLights),m.push(v.numDirLightShadows),m.push(v.numPointLightShadows),m.push(v.numSpotLightShadows),m.push(v.numSpotLightShadowsWithMaps),m.push(v.numLightProbes),m.push(v.shadowMapType),m.push(v.toneMapping),m.push(v.numClippingPlanes),m.push(v.numClipIntersection),m.push(v.depthPacking)})(_,f),(function(m,v){s.disableAll(),v.instancing&&s.enable(0),v.instancingColor&&s.enable(1),v.instancingMorph&&s.enable(2),v.matcap&&s.enable(3),v.envMap&&s.enable(4),v.normalMapObjectSpace&&s.enable(5),v.normalMapTangentSpace&&s.enable(6),v.clearcoat&&s.enable(7),v.iridescence&&s.enable(8),v.alphaTest&&s.enable(9),v.vertexColors&&s.enable(10),v.vertexAlphas&&s.enable(11),v.vertexUv1s&&s.enable(12),v.vertexUv2s&&s.enable(13),v.vertexUv3s&&s.enable(14),v.vertexTangents&&s.enable(15),v.anisotropy&&s.enable(16),v.alphaHash&&s.enable(17),v.batching&&s.enable(18),v.dispersion&&s.enable(19),v.batchingColor&&s.enable(20),v.gradientMap&&s.enable(21),v.packedNormalMap&&s.enable(22),v.vertexNormals&&s.enable(23),m.push(s.mask),s.disableAll(),v.fog&&s.enable(0),v.useFog&&s.enable(1),v.flatShading&&s.enable(2),v.logarithmicDepthBuffer&&s.enable(3),v.reversedDepthBuffer&&s.enable(4),v.skinning&&s.enable(5),v.morphTargets&&s.enable(6),v.morphNormals&&s.enable(7),v.morphColors&&s.enable(8),v.premultipliedAlpha&&s.enable(9),v.shadowMapEnabled&&s.enable(10),v.doubleSided&&s.enable(11),v.flipSided&&s.enable(12),v.useDepthPacking&&s.enable(13),v.dithering&&s.enable(14),v.transmission&&s.enable(15),v.sheen&&s.enable(16),v.opaque&&s.enable(17),v.pointsUvs&&s.enable(18),v.decodeVideoTexture&&s.enable(19),v.decodeVideoTextureEmissive&&s.enable(20),v.alphaToCoverage&&s.enable(21),v.numLightProbeGrids>0&&s.enable(22),v.hasPositionAttribute&&s.enable(23),m.push(s.mask)})(_,f),_.push(n.outputColorSpace)),_.push(f.customProgramCacheKey),_.join()},getUniforms:function(f){let _=d[f.type],m;if(_){let v=Ei[_];m=Cf.clone(v.uniforms)}else m=f.uniforms;return m},acquireProgram:function(f,_){let m=h.get(_);return m!==void 0?++m.usedTimes:(m=new kv(n,_,f,r),l.push(m),h.set(_,m)),m},releaseProgram:function(f){if(--f.usedTimes===0){let _=l.indexOf(f);l[_]=l[l.length-1],l.pop(),h.delete(f.cacheKey),f.destroy()}},releaseShaderCache:function(f){o.remove(f)},programs:l,dispose:function(){o.dispose()}}}function Hv(){let n=new WeakMap;return{has:function(e){return n.has(e)},get:function(e){let t=n.get(e);return t===void 0&&(t={},n.set(e,t)),t},remove:function(e){n.delete(e)},update:function(e,t,i){n.get(e)[t]=i},dispose:function(){n=new WeakMap}}}function Vv(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.materialVariant!==e.materialVariant?n.materialVariant-e.materialVariant:n.z!==e.z?n.z-e.z:n.id-e.id}function Yf(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function $f(){let n=[],e=0,t=[],i=[],r=[];function a(o){let c=0;return o.isInstancedMesh&&(c+=2),o.isSkinnedMesh&&(c+=1),c}function s(o,c,l,h,u,p){let d=n[e];return d===void 0?(d={id:o.id,object:o,geometry:c,material:l,materialVariant:a(o),groupOrder:h,renderOrder:o.renderOrder,z:u,group:p},n[e]=d):(d.id=o.id,d.object=o,d.geometry=c,d.material=l,d.materialVariant=a(o),d.groupOrder=h,d.renderOrder=o.renderOrder,d.z=u,d.group=p),e++,d}return{opaque:t,transmissive:i,transparent:r,init:function(){e=0,t.length=0,i.length=0,r.length=0},push:function(o,c,l,h,u,p){let d=s(o,c,l,h,u,p);l.transmission>0?i.push(d):l.transparent===!0?r.push(d):t.push(d)},unshift:function(o,c,l,h,u,p){let d=s(o,c,l,h,u,p);l.transmission>0?i.unshift(d):l.transparent===!0?r.unshift(d):t.unshift(d)},finish:function(){for(let o=e,c=n.length;o<c;o++){let l=n[o];if(l.id===null)break;l.id=null,l.object=null,l.geometry=null,l.material=null,l.group=null}},sort:function(o,c,l){t.length>1&&t.sort(o||Vv),i.length>1&&i.sort(c||Yf),r.length>1&&r.sort(c||Yf),l&&(t.reverse(),i.reverse(),r.reverse())}}}function Wv(){let n=new WeakMap;return{get:function(e,t){let i=n.get(e),r;return i===void 0?(r=new $f,n.set(e,[r])):t>=i.length?(r=new $f,i.push(r)):r=i[t],r},dispose:function(){n=new WeakMap}}}function Xv(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new k,color:new we};break;case"SpotLight":t={position:new k,direction:new k,color:new we,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new k,color:new we,distance:0,decay:0};break;case"HemisphereLight":t={direction:new k,skyColor:new we,groundColor:new we};break;case"RectAreaLight":t={color:new we,position:new k,halfWidth:new k,halfHeight:new k}}return n[e.id]=t,t}}}var qv=0;function jv(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function Yv(n){let e=new Xv,t=(function(){let o={};return{get:function(c){if(o[c.id]!==void 0)return o[c.id];let l;switch(c.type){case"DirectionalLight":case"SpotLight":l={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new de};break;case"PointLight":l={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new de,shadowCameraNear:1,shadowCameraFar:1e3}}return o[c.id]=l,l}}})(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let o=0;o<9;o++)i.probe.push(new k);let r=new k,a=new Be,s=new Be;return{setup:function(o){let c=0,l=0,h=0;for(let T=0;T<9;T++)i.probe[T].set(0,0,0);let u=0,p=0,d=0,g=0,f=0,_=0,m=0,v=0,M=0,b=0,S=0;o.sort(jv);for(let T=0,L=o.length;T<L;T++){let P=o[T],E=P.color,B=P.intensity,y=P.distance,U=null;if(P.shadow&&P.shadow.map&&(U=P.shadow.map.texture.format===Yr?P.shadow.map.texture:P.shadow.map.depthTexture||P.shadow.map.texture),P.isAmbientLight)c+=E.r*B,l+=E.g*B,h+=E.b*B;else if(P.isLightProbe){for(let D=0;D<9;D++)i.probe[D].addScaledVector(P.sh.coefficients[D],B);S++}else if(P.isDirectionalLight){let D=e.get(P);if(D.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let C=P.shadow,I=t.get(P);I.shadowIntensity=C.intensity,I.shadowBias=C.bias,I.shadowNormalBias=C.normalBias,I.shadowRadius=C.radius,I.shadowMapSize=C.mapSize,i.directionalShadow[u]=I,i.directionalShadowMap[u]=U,i.directionalShadowMatrix[u]=P.shadow.matrix,_++}i.directional[u]=D,u++}else if(P.isSpotLight){let D=e.get(P);D.position.setFromMatrixPosition(P.matrixWorld),D.color.copy(E).multiplyScalar(B),D.distance=y,D.coneCos=Math.cos(P.angle),D.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),D.decay=P.decay,i.spot[d]=D;let C=P.shadow;if(P.map&&(i.spotLightMap[M]=P.map,M++,C.updateMatrices(P),P.castShadow&&b++),i.spotLightMatrix[d]=C.matrix,P.castShadow){let I=t.get(P);I.shadowIntensity=C.intensity,I.shadowBias=C.bias,I.shadowNormalBias=C.normalBias,I.shadowRadius=C.radius,I.shadowMapSize=C.mapSize,i.spotShadow[d]=I,i.spotShadowMap[d]=U,v++}d++}else if(P.isRectAreaLight){let D=e.get(P);D.color.copy(E).multiplyScalar(B),D.halfWidth.set(.5*P.width,0,0),D.halfHeight.set(0,.5*P.height,0),i.rectArea[g]=D,g++}else if(P.isPointLight){let D=e.get(P);if(D.color.copy(P.color).multiplyScalar(P.intensity),D.distance=P.distance,D.decay=P.decay,P.castShadow){let C=P.shadow,I=t.get(P);I.shadowIntensity=C.intensity,I.shadowBias=C.bias,I.shadowNormalBias=C.normalBias,I.shadowRadius=C.radius,I.shadowMapSize=C.mapSize,I.shadowCameraNear=C.camera.near,I.shadowCameraFar=C.camera.far,i.pointShadow[p]=I,i.pointShadowMap[p]=U,i.pointShadowMatrix[p]=P.shadow.matrix,m++}i.point[p]=D,p++}else if(P.isHemisphereLight){let D=e.get(P);D.skyColor.copy(P.color).multiplyScalar(B),D.groundColor.copy(P.groundColor).multiplyScalar(B),i.hemi[f]=D,f++}}g>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=ye.LTC_FLOAT_1,i.rectAreaLTC2=ye.LTC_FLOAT_2):(i.rectAreaLTC1=ye.LTC_HALF_1,i.rectAreaLTC2=ye.LTC_HALF_2)),i.ambient[0]=c,i.ambient[1]=l,i.ambient[2]=h;let x=i.hash;x.directionalLength===u&&x.pointLength===p&&x.spotLength===d&&x.rectAreaLength===g&&x.hemiLength===f&&x.numDirectionalShadows===_&&x.numPointShadows===m&&x.numSpotShadows===v&&x.numSpotMaps===M&&x.numLightProbes===S||(i.directional.length=u,i.spot.length=d,i.rectArea.length=g,i.point.length=p,i.hemi.length=f,i.directionalShadow.length=_,i.directionalShadowMap.length=_,i.pointShadow.length=m,i.pointShadowMap.length=m,i.spotShadow.length=v,i.spotShadowMap.length=v,i.directionalShadowMatrix.length=_,i.pointShadowMatrix.length=m,i.spotLightMatrix.length=v+M-b,i.spotLightMap.length=M,i.numSpotLightShadowsWithMaps=b,i.numLightProbes=S,x.directionalLength=u,x.pointLength=p,x.spotLength=d,x.rectAreaLength=g,x.hemiLength=f,x.numDirectionalShadows=_,x.numPointShadows=m,x.numSpotShadows=v,x.numSpotMaps=M,x.numLightProbes=S,i.version=qv++)},setupView:function(o,c){let l=0,h=0,u=0,p=0,d=0,g=c.matrixWorldInverse;for(let f=0,_=o.length;f<_;f++){let m=o[f];if(m.isDirectionalLight){let v=i.directional[l];v.direction.setFromMatrixPosition(m.matrixWorld),r.setFromMatrixPosition(m.target.matrixWorld),v.direction.sub(r),v.direction.transformDirection(g),l++}else if(m.isSpotLight){let v=i.spot[u];v.position.setFromMatrixPosition(m.matrixWorld),v.position.applyMatrix4(g),v.direction.setFromMatrixPosition(m.matrixWorld),r.setFromMatrixPosition(m.target.matrixWorld),v.direction.sub(r),v.direction.transformDirection(g),u++}else if(m.isRectAreaLight){let v=i.rectArea[p];v.position.setFromMatrixPosition(m.matrixWorld),v.position.applyMatrix4(g),s.identity(),a.copy(m.matrixWorld),a.premultiply(g),s.extractRotation(a),v.halfWidth.set(.5*m.width,0,0),v.halfHeight.set(0,.5*m.height,0),v.halfWidth.applyMatrix4(s),v.halfHeight.applyMatrix4(s),p++}else if(m.isPointLight){let v=i.point[h];v.position.setFromMatrixPosition(m.matrixWorld),v.position.applyMatrix4(g),h++}else if(m.isHemisphereLight){let v=i.hemi[d];v.direction.setFromMatrixPosition(m.matrixWorld),v.direction.transformDirection(g),d++}}},state:i}}function Zf(n){let e=new Yv(n),t=[],i=[],r=[],a={lightsArray:t,shadowsArray:i,lightProbeGridArray:r,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:function(s){a.camera=s,t.length=0,i.length=0,r.length=0},state:a,setupLights:function(){e.setup(t)},setupLightsView:function(s){e.setupView(t,s)},pushLight:function(s){t.push(s)},pushShadow:function(s){i.push(s)},pushLightProbeGrid:function(s){r.push(s)}}}function $v(n){let e=new WeakMap;return{get:function(t,i=0){let r=e.get(t),a;return r===void 0?(a=new Zf(n),e.set(t,[a])):i>=r.length?(a=new Zf(n),r.push(a)):a=r[i],a},dispose:function(){e=new WeakMap}}}var Zv=[new k(1,0,0),new k(-1,0,0),new k(0,1,0),new k(0,-1,0),new k(0,0,1),new k(0,0,-1)],Jv=[new k(0,-1,0),new k(0,-1,0),new k(0,0,1),new k(0,0,-1),new k(0,-1,0),new k(0,-1,0)],Jf=new Be,Ks=new k,Vu=new k;function Kv(n,e,t){let i=new Vi,r=new de,a=new de,s=new ft,o=new yl,c=new xl,l={},h=t.maxTextureSize,u={[ka]:ln,[ln]:ka,[Mi]:Mi},p=new gn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new de},radius:{value:4}},vertexShader:`void main() {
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
}`}),d=p.clone();d.defines.HORIZONTAL_PASS=1;let g=new pt;g.setAttribute("position",new _n(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let f=new Tt(g,p),_=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Wr;let m=this.type;function v(x,T){let L=e.update(f);p.defines.VSM_SAMPLES!==x.blurSamples&&(p.defines.VSM_SAMPLES=x.blurSamples,d.defines.VSM_SAMPLES=x.blurSamples,p.needsUpdate=!0,d.needsUpdate=!0),x.mapPass===null&&(x.mapPass=new Rn(r.x,r.y,{format:Yr,type:Si})),p.uniforms.shadow_pass.value=x.map.depthTexture,p.uniforms.resolution.value=x.mapSize,p.uniforms.radius.value=x.radius,n.setRenderTarget(x.mapPass),n.clear(),n.renderBufferDirect(T,null,L,p,f,null),d.uniforms.shadow_pass.value=x.mapPass.texture,d.uniforms.resolution.value=x.mapSize,d.uniforms.radius.value=x.radius,n.setRenderTarget(x.map),n.clear(),n.renderBufferDirect(T,null,L,d,f,null)}function M(x,T,L,P){let E=null,B=L.isPointLight===!0?x.customDistanceMaterial:x.customDepthMaterial;if(B!==void 0)E=B;else if(E=L.isPointLight===!0?c:o,n.localClippingEnabled&&T.clipShadows===!0&&Array.isArray(T.clippingPlanes)&&T.clippingPlanes.length!==0||T.displacementMap&&T.displacementScale!==0||T.alphaMap&&T.alphaTest>0||T.map&&T.alphaTest>0||T.alphaToCoverage===!0){let y=E.uuid,U=T.uuid,D=l[y];D===void 0&&(D={},l[y]=D);let C=D[U];C===void 0&&(C=E.clone(),D[U]=C,T.addEventListener("dispose",S)),E=C}return E.visible=T.visible,E.wireframe=T.wireframe,E.side=P===Ba?T.shadowSide!==null?T.shadowSide:T.side:T.shadowSide!==null?T.shadowSide:u[T.side],E.alphaMap=T.alphaMap,E.alphaTest=T.alphaToCoverage===!0?.5:T.alphaTest,E.map=T.map,E.clipShadows=T.clipShadows,E.clippingPlanes=T.clippingPlanes,E.clipIntersection=T.clipIntersection,E.displacementMap=T.displacementMap,E.displacementScale=T.displacementScale,E.displacementBias=T.displacementBias,E.wireframeLinewidth=T.wireframeLinewidth,E.linewidth=T.linewidth,L.isPointLight===!0&&E.isMeshDistanceMaterial===!0&&(n.properties.get(E).light=L),E}function b(x,T,L,P,E){if(x.visible===!1)return;if(x.layers.test(T.layers)&&(x.isMesh||x.isLine||x.isPoints)&&(x.castShadow||x.receiveShadow&&E===Ba)&&(!x.frustumCulled||i.intersectsObject(x))){x.modelViewMatrix.multiplyMatrices(L.matrixWorldInverse,x.matrixWorld);let y=e.update(x),U=x.material;if(Array.isArray(U)){let D=y.groups;for(let C=0,I=D.length;C<I;C++){let N=D[C],X=U[N.materialIndex];if(X&&X.visible){let J=M(x,X,P,E);x.onBeforeShadow(n,x,T,L,y,J,N),n.renderBufferDirect(L,null,y,J,x,N),x.onAfterShadow(n,x,T,L,y,J,N)}}}else if(U.visible){let D=M(x,U,P,E);x.onBeforeShadow(n,x,T,L,y,D,null),n.renderBufferDirect(L,null,y,D,x,null),x.onAfterShadow(n,x,T,L,y,D,null)}}let B=x.children;for(let y=0,U=B.length;y<U;y++)b(B[y],T,L,P,E)}function S(x){x.target.removeEventListener("dispose",S);for(let T in l){let L=l[T],P=x.target.uuid;P in L&&(L[P].dispose(),delete L[P])}}this.render=function(x,T,L){if(_.enabled===!1||_.autoUpdate===!1&&_.needsUpdate===!1||x.length===0)return;this.type===kp&&(De("WebGLShadowMap: PCFSoftShadowMap has been deprecated. Using PCFShadowMap instead."),this.type=Wr);let P=n.getRenderTarget(),E=n.getActiveCubeFace(),B=n.getActiveMipmapLevel(),y=n.state;y.setBlending(bi),y.buffers.depth.getReversed()===!0?y.buffers.color.setClear(0,0,0,0):y.buffers.color.setClear(1,1,1,1),y.buffers.depth.setTest(!0),y.setScissorTest(!1);let U=m!==this.type;U&&T.traverse(function(D){D.material&&(Array.isArray(D.material)?D.material.forEach(C=>C.needsUpdate=!0):D.material.needsUpdate=!0)});for(let D=0,C=x.length;D<C;D++){let I=x[D],N=I.shadow;if(N===void 0){De("WebGLShadowMap:",I,"has no shadow.");continue}if(N.autoUpdate===!1&&N.needsUpdate===!1)continue;r.copy(N.mapSize);let X=N.getFrameExtents();r.multiply(X),a.copy(N.mapSize),(r.x>h||r.y>h)&&(r.x>h&&(a.x=Math.floor(h/X.x),r.x=a.x*X.x,N.mapSize.x=a.x),r.y>h&&(a.y=Math.floor(h/X.y),r.y=a.y*X.y,N.mapSize.y=a.y));let J=n.state.buffers.depth.getReversed();if(N.camera._reversedDepth=J,N.map===null||U===!0){if(N.map!==null&&(N.map.depthTexture!==null&&(N.map.depthTexture.dispose(),N.map.depthTexture=null),N.map.dispose()),this.type===Ba){if(I.isPointLight){De("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}N.map=new Rn(r.x,r.y,{format:Yr,type:Si,minFilter:Ct,magFilter:Ct,generateMipmaps:!1}),N.map.texture.name=I.name+".shadowMap",N.map.depthTexture=new Wi(r.x,r.y,zn),N.map.depthTexture.name=I.name+".shadowMapDepth",N.map.depthTexture.format=xr,N.map.depthTexture.compareFunction=null,N.map.depthTexture.minFilter=Bn,N.map.depthTexture.magFilter=Bn}else I.isPointLight?(N.map=new Ql(r.x),N.map.depthTexture=new il(r.x,Yi)):(N.map=new Rn(r.x,r.y),N.map.depthTexture=new Wi(r.x,r.y,Yi)),N.map.depthTexture.name=I.name+".shadowMap",N.map.depthTexture.format=xr,this.type===Wr?(N.map.depthTexture.compareFunction=J?Yl:jl,N.map.depthTexture.minFilter=Ct,N.map.depthTexture.magFilter=Ct):(N.map.depthTexture.compareFunction=null,N.map.depthTexture.minFilter=Bn,N.map.depthTexture.magFilter=Bn);N.camera.updateProjectionMatrix()}let W=N.map.isWebGLCubeRenderTarget?6:1;for(let $=0;$<W;$++){if(N.map.isWebGLCubeRenderTarget)n.setRenderTarget(N.map,$),n.clear();else{$===0&&(n.setRenderTarget(N.map),n.clear());let H=N.getViewport($);s.set(a.x*H.x,a.y*H.y,a.x*H.z,a.y*H.w),y.viewport(s)}if(I.isPointLight){let H=N.camera,V=N.matrix,Z=I.distance||H.far;Z!==H.far&&(H.far=Z,H.updateProjectionMatrix()),Ks.setFromMatrixPosition(I.matrixWorld),H.position.copy(Ks),Vu.copy(H.position),Vu.add(Zv[$]),H.up.copy(Jv[$]),H.lookAt(Vu),H.updateMatrixWorld(),V.makeTranslation(-Ks.x,-Ks.y,-Ks.z),Jf.multiplyMatrices(H.projectionMatrix,H.matrixWorldInverse),N._frustum.setFromProjectionMatrix(Jf,H.coordinateSystem,H.reversedDepth)}else N.updateMatrices(I);i=N.getFrustum(),b(T,L,N.camera,I,this.type)}N.isPointLightShadow!==!0&&this.type===Ba&&v(N,L),N.needsUpdate=!1}m=this.type,_.needsUpdate=!1,n.setRenderTarget(P,E,B)}}function Qv(n,e){let t=new function(){let A=!1,j=new ft,q=null,O=new ft(0,0,0,0);return{setMask:function(te){q===te||A||(n.colorMask(te,te,te,te),q=te)},setLocked:function(te){A=te},setClear:function(te,ae,se,pe,Ee){Ee===!0&&(te*=pe,ae*=pe,se*=pe),j.set(te,ae,se,pe),O.equals(j)===!1&&(n.clearColor(te,ae,se,pe),O.copy(j))},reset:function(){A=!1,q=null,O.set(-1,0,0,0)}}},i=new function(){let A=!1,j=!1,q=null,O=null,te=null;return{setReversed:function(ae){if(j!==ae){let se=e.get("EXT_clip_control");ae?se.clipControlEXT(se.LOWER_LEFT_EXT,se.ZERO_TO_ONE_EXT):se.clipControlEXT(se.LOWER_LEFT_EXT,se.NEGATIVE_ONE_TO_ONE_EXT),j=ae;let pe=te;te=null,this.setClear(pe)}},getReversed:function(){return j},setTest:function(ae){ae?ee(n.DEPTH_TEST):oe(n.DEPTH_TEST)},setMask:function(ae){q===ae||A||(n.depthMask(ae),q=ae)},setFunc:function(ae){if(j&&(ae=Sf[ae]),O!==ae){switch(ae){case Ph:n.depthFunc(n.NEVER);break;case Ih:n.depthFunc(n.ALWAYS);break;case Lh:n.depthFunc(n.LESS);break;case Dl:n.depthFunc(n.LEQUAL);break;case Dh:n.depthFunc(n.EQUAL);break;case Nh:n.depthFunc(n.GEQUAL);break;case Uh:n.depthFunc(n.GREATER);break;case Oh:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}O=ae}},setLocked:function(ae){A=ae},setClear:function(ae){te!==ae&&(te=ae,j&&(ae=1-ae),n.clearDepth(ae))},reset:function(){A=!1,q=null,O=null,te=null,j=!1}}},r=new function(){let A=!1,j=null,q=null,O=null,te=null,ae=null,se=null,pe=null,Ee=null;return{setTest:function(Te){A||(Te?ee(n.STENCIL_TEST):oe(n.STENCIL_TEST))},setMask:function(Te){j===Te||A||(n.stencilMask(Te),j=Te)},setFunc:function(Te,xe,Ne){q===Te&&O===xe&&te===Ne||(n.stencilFunc(Te,xe,Ne),q=Te,O=xe,te=Ne)},setOp:function(Te,xe,Ne){ae===Te&&se===xe&&pe===Ne||(n.stencilOp(Te,xe,Ne),ae=Te,se=xe,pe=Ne)},setLocked:function(Te){A=Te},setClear:function(Te){Ee!==Te&&(n.clearStencil(Te),Ee=Te)},reset:function(){A=!1,j=null,q=null,O=null,te=null,ae=null,se=null,pe=null,Ee=null}}},a=new WeakMap,s=new WeakMap,o={},c={},l={},h=new WeakMap,u=[],p=null,d=!1,g=null,f=null,_=null,m=null,v=null,M=null,b=null,S=new we(0,0,0),x=0,T=!1,L=null,P=null,E=null,B=null,y=null,U=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),D=!1,C=0,I=n.getParameter(n.VERSION);I.indexOf("WebGL")!==-1?(C=parseFloat(/^WebGL (\d)/.exec(I)[1]),D=C>=1):I.indexOf("OpenGL ES")!==-1&&(C=parseFloat(/^OpenGL ES (\d)/.exec(I)[1]),D=C>=2);let N=null,X={},J=n.getParameter(n.SCISSOR_BOX),W=n.getParameter(n.VIEWPORT),$=new ft().fromArray(J),H=new ft().fromArray(W);function V(A,j,q,O){let te=new Uint8Array(4),ae=n.createTexture();n.bindTexture(A,ae),n.texParameteri(A,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(A,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let se=0;se<q;se++)A===n.TEXTURE_3D||A===n.TEXTURE_2D_ARRAY?n.texImage3D(j,0,n.RGBA,1,1,O,0,n.RGBA,n.UNSIGNED_BYTE,te):n.texImage2D(j+se,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,te);return ae}let Z={};function ee(A){o[A]!==!0&&(n.enable(A),o[A]=!0)}function oe(A){o[A]!==!1&&(n.disable(A),o[A]=!1)}Z[n.TEXTURE_2D]=V(n.TEXTURE_2D,n.TEXTURE_2D,1),Z[n.TEXTURE_CUBE_MAP]=V(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),Z[n.TEXTURE_2D_ARRAY]=V(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),Z[n.TEXTURE_3D]=V(n.TEXTURE_3D,n.TEXTURE_3D,1,1),t.setClear(0,0,0,1),i.setClear(1),r.setClear(0),ee(n.DEPTH_TEST),i.setFunc(Dl),R(!1),z(Ah),ee(n.CULL_FACE),G(bi);let fe={[za]:n.FUNC_ADD,[Gp]:n.FUNC_SUBTRACT,[Hp]:n.FUNC_REVERSE_SUBTRACT};fe[Vp]=n.MIN,fe[Wp]=n.MAX;let re={[Xp]:n.ZERO,[qp]:n.ONE,[jp]:n.SRC_COLOR,[$p]:n.SRC_ALPHA,[tf]:n.SRC_ALPHA_SATURATE,[Qp]:n.DST_COLOR,[Jp]:n.DST_ALPHA,[Yp]:n.ONE_MINUS_SRC_COLOR,[Zp]:n.ONE_MINUS_SRC_ALPHA,[ef]:n.ONE_MINUS_DST_COLOR,[Kp]:n.ONE_MINUS_DST_ALPHA,[nf]:n.CONSTANT_COLOR,[rf]:n.ONE_MINUS_CONSTANT_COLOR,[af]:n.CONSTANT_ALPHA,[sf]:n.ONE_MINUS_CONSTANT_ALPHA};function G(A,j,q,O,te,ae,se,pe,Ee,Te){if(A!==bi){if(d===!1&&(ee(n.BLEND),d=!0),A===zp)te=te||j,ae=ae||q,se=se||O,j===f&&te===v||(n.blendEquationSeparate(fe[j],fe[te]),f=j,v=te),q===_&&O===m&&ae===M&&se===b||(n.blendFuncSeparate(re[q],re[O],re[ae],re[se]),_=q,m=O,M=ae,b=se),pe.equals(S)!==!1&&Ee===x||(n.blendColor(pe.r,pe.g,pe.b,Ee),S.copy(pe),x=Ee),g=A,T=!1;else if(A!==g||Te!==T){if(f===za&&v===za||(n.blendEquation(n.FUNC_ADD),f=za,v=za),Te)switch(A){case Xr:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case qs:n.blendFunc(n.ONE,n.ONE);break;case Ch:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Rh:n.blendFuncSeparate(n.DST_COLOR,n.ONE_MINUS_SRC_ALPHA,n.ZERO,n.ONE);break;default:Ue("WebGLState: Invalid blending: ",A)}else switch(A){case Xr:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case qs:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ONE,n.ONE);break;case Ch:Ue("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Rh:Ue("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Ue("WebGLState: Invalid blending: ",A)}_=null,m=null,M=null,b=null,S.set(0,0,0),x=0,g=A,T=Te}}else d===!0&&(oe(n.BLEND),d=!1)}function R(A){L!==A&&(A?n.frontFace(n.CW):n.frontFace(n.CCW),L=A)}function z(A){A!==Fp?(ee(n.CULL_FACE),A!==P&&(A===Ah?n.cullFace(n.BACK):A===Bp?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):oe(n.CULL_FACE),P=A}function Y(A,j,q){A?(ee(n.POLYGON_OFFSET_FILL),B===j&&y===q||(B=j,y=q,i.getReversed()&&(j=-j),n.polygonOffset(j,q))):oe(n.POLYGON_OFFSET_FILL)}return{buffers:{color:t,depth:i,stencil:r},enable:ee,disable:oe,bindFramebuffer:function(A,j){return l[A]!==j&&(n.bindFramebuffer(A,j),l[A]=j,A===n.DRAW_FRAMEBUFFER&&(l[n.FRAMEBUFFER]=j),A===n.FRAMEBUFFER&&(l[n.DRAW_FRAMEBUFFER]=j),!0)},drawBuffers:function(A,j){let q=u,O=!1;if(A){q=h.get(j),q===void 0&&(q=[],h.set(j,q));let te=A.textures;if(q.length!==te.length||q[0]!==n.COLOR_ATTACHMENT0){for(let ae=0,se=te.length;ae<se;ae++)q[ae]=n.COLOR_ATTACHMENT0+ae;q.length=te.length,O=!0}}else q[0]!==n.BACK&&(q[0]=n.BACK,O=!0);O&&n.drawBuffers(q)},useProgram:function(A){return p!==A&&(n.useProgram(A),p=A,!0)},setBlending:G,setMaterial:function(A,j){A.side===Mi?oe(n.CULL_FACE):ee(n.CULL_FACE);let q=A.side===ln;j&&(q=!q),R(q),A.blending===Xr&&A.transparent===!1?G(bi):G(A.blending,A.blendEquation,A.blendSrc,A.blendDst,A.blendEquationAlpha,A.blendSrcAlpha,A.blendDstAlpha,A.blendColor,A.blendAlpha,A.premultipliedAlpha),i.setFunc(A.depthFunc),i.setTest(A.depthTest),i.setMask(A.depthWrite),t.setMask(A.colorWrite);let O=A.stencilWrite;r.setTest(O),O&&(r.setMask(A.stencilWriteMask),r.setFunc(A.stencilFunc,A.stencilRef,A.stencilFuncMask),r.setOp(A.stencilFail,A.stencilZFail,A.stencilZPass)),Y(A.polygonOffset,A.polygonOffsetFactor,A.polygonOffsetUnits),A.alphaToCoverage===!0?ee(n.SAMPLE_ALPHA_TO_COVERAGE):oe(n.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:R,setCullFace:z,setLineWidth:function(A){A!==E&&(D&&n.lineWidth(A),E=A)},setPolygonOffset:Y,setScissorTest:function(A){A?ee(n.SCISSOR_TEST):oe(n.SCISSOR_TEST)},activeTexture:function(A){A===void 0&&(A=n.TEXTURE0+U-1),N!==A&&(n.activeTexture(A),N=A)},bindTexture:function(A,j,q){q===void 0&&(q=N===null?n.TEXTURE0+U-1:N);let O=X[q];O===void 0&&(O={type:void 0,texture:void 0},X[q]=O),O.type===A&&O.texture===j||(N!==q&&(n.activeTexture(q),N=q),n.bindTexture(A,j||Z[A]),O.type=A,O.texture=j)},unbindTexture:function(){let A=X[N];A!==void 0&&A.type!==void 0&&(n.bindTexture(A.type,null),A.type=void 0,A.texture=void 0)},compressedTexImage2D:function(){try{n.compressedTexImage2D(...arguments)}catch(A){Ue("WebGLState:",A)}},compressedTexImage3D:function(){try{n.compressedTexImage3D(...arguments)}catch(A){Ue("WebGLState:",A)}},texImage2D:function(){try{n.texImage2D(...arguments)}catch(A){Ue("WebGLState:",A)}},texImage3D:function(){try{n.texImage3D(...arguments)}catch(A){Ue("WebGLState:",A)}},pixelStorei:function(A,j){c[A]!==j&&(n.pixelStorei(A,j),c[A]=j)},getParameter:function(A){return c[A]!==void 0?c[A]:n.getParameter(A)},updateUBOMapping:function(A,j){let q=s.get(j);q===void 0&&(q=new WeakMap,s.set(j,q));let O=q.get(A);O===void 0&&(O=n.getUniformBlockIndex(j,A.name),q.set(A,O))},uniformBlockBinding:function(A,j){let q=s.get(j).get(A);a.get(j)!==q&&(n.uniformBlockBinding(j,q,A.__bindingPointIndex),a.set(j,q))},texStorage2D:function(){try{n.texStorage2D(...arguments)}catch(A){Ue("WebGLState:",A)}},texStorage3D:function(){try{n.texStorage3D(...arguments)}catch(A){Ue("WebGLState:",A)}},texSubImage2D:function(){try{n.texSubImage2D(...arguments)}catch(A){Ue("WebGLState:",A)}},texSubImage3D:function(){try{n.texSubImage3D(...arguments)}catch(A){Ue("WebGLState:",A)}},compressedTexSubImage2D:function(){try{n.compressedTexSubImage2D(...arguments)}catch(A){Ue("WebGLState:",A)}},compressedTexSubImage3D:function(){try{n.compressedTexSubImage3D(...arguments)}catch(A){Ue("WebGLState:",A)}},scissor:function(A){$.equals(A)===!1&&(n.scissor(A.x,A.y,A.z,A.w),$.copy(A))},viewport:function(A){H.equals(A)===!1&&(n.viewport(A.x,A.y,A.z,A.w),H.copy(A))},reset:function(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),i.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),n.pixelStorei(n.PACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,n.BROWSER_DEFAULT_WEBGL),n.pixelStorei(n.PACK_ROW_LENGTH,0),n.pixelStorei(n.PACK_SKIP_PIXELS,0),n.pixelStorei(n.PACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_ROW_LENGTH,0),n.pixelStorei(n.UNPACK_IMAGE_HEIGHT,0),n.pixelStorei(n.UNPACK_SKIP_PIXELS,0),n.pixelStorei(n.UNPACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_SKIP_IMAGES,0),o={},c={},N=null,X={},l={},h=new WeakMap,u=[],p=null,d=!1,g=null,f=null,_=null,m=null,v=null,M=null,b=null,S=new we(0,0,0),x=0,T=!1,L=null,P=null,E=null,B=null,y=null,$.set(0,0,n.canvas.width,n.canvas.height),H.set(0,0,n.canvas.width,n.canvas.height),t.reset(),i.reset(),r.reset()}}}function e1(n,e,t,i,r,a,s){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator<"u"&&/OculusBrowser/g.test(navigator.userAgent),l=new de,h=new WeakMap,u=new Set,p,d=new WeakMap,g=!1;try{g=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function f(G,R){return g?new OffscreenCanvas(G,R):Es("canvas")}function _(G,R,z){let Y=1,A=re(G);if((A.width>z||A.height>z)&&(Y=z/Math.max(A.width,A.height)),Y<1){if(typeof HTMLImageElement<"u"&&G instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&G instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&G instanceof ImageBitmap||typeof VideoFrame<"u"&&G instanceof VideoFrame){let j=Math.floor(Y*A.width),q=Math.floor(Y*A.height);p===void 0&&(p=f(j,q));let O=R?f(j,q):p;return O.width=j,O.height=q,O.getContext("2d").drawImage(G,0,0,j,q),De("WebGLRenderer: Texture has been resized from ("+A.width+"x"+A.height+") to ("+j+"x"+q+")."),O}return"data"in G&&De("WebGLRenderer: Image in DataTexture is too big ("+A.width+"x"+A.height+")."),G}return G}function m(G){return G.generateMipmaps}function v(G){n.generateMipmap(G)}function M(G){return G.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:G.isWebGL3DRenderTarget?n.TEXTURE_3D:G.isWebGLArrayRenderTarget||G.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function b(G,R,z,Y,A,j=!1){if(G!==null){if(n[G]!==void 0)return n[G];De("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+G+"'")}let q;Y&&(q=e.get("EXT_texture_norm16"),q||De("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let O=R;if(R===n.RED&&(z===n.FLOAT&&(O=n.R32F),z===n.HALF_FLOAT&&(O=n.R16F),z===n.UNSIGNED_BYTE&&(O=n.R8),z===n.UNSIGNED_SHORT&&q&&(O=q.R16_EXT),z===n.SHORT&&q&&(O=q.R16_SNORM_EXT)),R===n.RED_INTEGER&&(z===n.UNSIGNED_BYTE&&(O=n.R8UI),z===n.UNSIGNED_SHORT&&(O=n.R16UI),z===n.UNSIGNED_INT&&(O=n.R32UI),z===n.BYTE&&(O=n.R8I),z===n.SHORT&&(O=n.R16I),z===n.INT&&(O=n.R32I)),R===n.RG&&(z===n.FLOAT&&(O=n.RG32F),z===n.HALF_FLOAT&&(O=n.RG16F),z===n.UNSIGNED_BYTE&&(O=n.RG8),z===n.UNSIGNED_SHORT&&q&&(O=q.RG16_EXT),z===n.SHORT&&q&&(O=q.RG16_SNORM_EXT)),R===n.RG_INTEGER&&(z===n.UNSIGNED_BYTE&&(O=n.RG8UI),z===n.UNSIGNED_SHORT&&(O=n.RG16UI),z===n.UNSIGNED_INT&&(O=n.RG32UI),z===n.BYTE&&(O=n.RG8I),z===n.SHORT&&(O=n.RG16I),z===n.INT&&(O=n.RG32I)),R===n.RGB_INTEGER&&(z===n.UNSIGNED_BYTE&&(O=n.RGB8UI),z===n.UNSIGNED_SHORT&&(O=n.RGB16UI),z===n.UNSIGNED_INT&&(O=n.RGB32UI),z===n.BYTE&&(O=n.RGB8I),z===n.SHORT&&(O=n.RGB16I),z===n.INT&&(O=n.RGB32I)),R===n.RGBA_INTEGER&&(z===n.UNSIGNED_BYTE&&(O=n.RGBA8UI),z===n.UNSIGNED_SHORT&&(O=n.RGBA16UI),z===n.UNSIGNED_INT&&(O=n.RGBA32UI),z===n.BYTE&&(O=n.RGBA8I),z===n.SHORT&&(O=n.RGBA16I),z===n.INT&&(O=n.RGBA32I)),R===n.RGB&&(z===n.UNSIGNED_SHORT&&q&&(O=q.RGB16_EXT),z===n.SHORT&&q&&(O=q.RGB16_SNORM_EXT),z===n.UNSIGNED_INT_5_9_9_9_REV&&(O=n.RGB9_E5),z===n.UNSIGNED_INT_10F_11F_11F_REV&&(O=n.R11F_G11F_B10F)),R===n.RGBA){let te=j?ws:nt.getTransfer(A);z===n.FLOAT&&(O=n.RGBA32F),z===n.HALF_FLOAT&&(O=n.RGBA16F),z===n.UNSIGNED_BYTE&&(O=te===ht?n.SRGB8_ALPHA8:n.RGBA8),z===n.UNSIGNED_SHORT&&q&&(O=q.RGBA16_EXT),z===n.SHORT&&q&&(O=q.RGBA16_SNORM_EXT),z===n.UNSIGNED_SHORT_4_4_4_4&&(O=n.RGBA4),z===n.UNSIGNED_SHORT_5_5_5_1&&(O=n.RGB5_A1)}return O!==n.R16F&&O!==n.R32F&&O!==n.RG16F&&O!==n.RG32F&&O!==n.RGBA16F&&O!==n.RGBA32F||e.get("EXT_color_buffer_float"),O}function S(G,R){let z;return G?R===null||R===Yi||R===Wa?z=n.DEPTH24_STENCIL8:R===zn?z=n.DEPTH32F_STENCIL8:R===Va&&(z=n.DEPTH24_STENCIL8,De("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):R===null||R===Yi||R===Wa?z=n.DEPTH_COMPONENT24:R===zn?z=n.DEPTH_COMPONENT32F:R===Va&&(z=n.DEPTH_COMPONENT16),z}function x(G,R){return m(G)===!0||G.isFramebufferTexture&&G.minFilter!==Bn&&G.minFilter!==Ct?Math.log2(Math.max(R.width,R.height))+1:G.mipmaps!==void 0&&G.mipmaps.length>0?G.mipmaps.length:G.isCompressedTexture&&Array.isArray(G.image)?R.mipmaps.length:1}function T(G){let R=G.target;R.removeEventListener("dispose",T),(function(z){let Y=i.get(z);if(Y.__webglInit===void 0)return;let A=z.source,j=d.get(A);if(j){let q=j[Y.__cacheKey];q.usedTimes--,q.usedTimes===0&&P(z),Object.keys(j).length===0&&d.delete(A)}i.remove(z)})(R),R.isVideoTexture&&h.delete(R),R.isHTMLTexture&&u.delete(R)}function L(G){let R=G.target;R.removeEventListener("dispose",L),(function(z){let Y=i.get(z);if(z.depthTexture&&(z.depthTexture.dispose(),i.remove(z.depthTexture)),z.isWebGLCubeRenderTarget)for(let j=0;j<6;j++){if(Array.isArray(Y.__webglFramebuffer[j]))for(let q=0;q<Y.__webglFramebuffer[j].length;q++)n.deleteFramebuffer(Y.__webglFramebuffer[j][q]);else n.deleteFramebuffer(Y.__webglFramebuffer[j]);Y.__webglDepthbuffer&&n.deleteRenderbuffer(Y.__webglDepthbuffer[j])}else{if(Array.isArray(Y.__webglFramebuffer))for(let j=0;j<Y.__webglFramebuffer.length;j++)n.deleteFramebuffer(Y.__webglFramebuffer[j]);else n.deleteFramebuffer(Y.__webglFramebuffer);if(Y.__webglDepthbuffer&&n.deleteRenderbuffer(Y.__webglDepthbuffer),Y.__webglMultisampledFramebuffer&&n.deleteFramebuffer(Y.__webglMultisampledFramebuffer),Y.__webglColorRenderbuffer)for(let j=0;j<Y.__webglColorRenderbuffer.length;j++)Y.__webglColorRenderbuffer[j]&&n.deleteRenderbuffer(Y.__webglColorRenderbuffer[j]);Y.__webglDepthRenderbuffer&&n.deleteRenderbuffer(Y.__webglDepthRenderbuffer)}let A=z.textures;for(let j=0,q=A.length;j<q;j++){let O=i.get(A[j]);O.__webglTexture&&(n.deleteTexture(O.__webglTexture),s.memory.textures--),i.remove(A[j])}i.remove(z)})(R)}function P(G){let R=i.get(G);n.deleteTexture(R.__webglTexture);let z=G.source;delete d.get(z)[R.__cacheKey],s.memory.textures--}let E=0;function B(G,R){let z=i.get(G);if(G.isVideoTexture&&(function(Y){let A=s.render.frame;h.get(Y)!==A&&(h.set(Y,A),Y.update())})(G),G.isRenderTargetTexture===!1&&G.isExternalTexture!==!0&&G.version>0&&z.__version!==G.version){let Y=G.image;if(Y===null)De("WebGLRenderer: Texture marked for update but no image data found.");else{if(Y.complete!==!1)return void X(z,G,R);De("WebGLRenderer: Texture marked for update but image is incomplete")}}else G.isExternalTexture&&(z.__webglTexture=G.sourceTexture?G.sourceTexture:null);t.bindTexture(n.TEXTURE_2D,z.__webglTexture,n.TEXTURE0+R)}let y={[Fr]:n.REPEAT,[ur]:n.CLAMP_TO_EDGE,[Jo]:n.MIRRORED_REPEAT},U={[Bn]:n.NEAREST,[hf]:n.NEAREST_MIPMAP_NEAREST,[Ys]:n.NEAREST_MIPMAP_LINEAR,[Ct]:n.LINEAR,[Ol]:n.LINEAR_MIPMAP_NEAREST,[ri]:n.LINEAR_MIPMAP_LINEAR},D={[ff]:n.NEVER,[xf]:n.ALWAYS,[mf]:n.LESS,[jl]:n.LEQUAL,[gf]:n.EQUAL,[Yl]:n.GEQUAL,[vf]:n.GREATER,[yf]:n.NOTEQUAL};function C(G,R){if(R.type!==zn||e.has("OES_texture_float_linear")!==!1||R.magFilter!==Ct&&R.magFilter!==Ol&&R.magFilter!==Ys&&R.magFilter!==ri&&R.minFilter!==Ct&&R.minFilter!==Ol&&R.minFilter!==Ys&&R.minFilter!==ri||De("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(G,n.TEXTURE_WRAP_S,y[R.wrapS]),n.texParameteri(G,n.TEXTURE_WRAP_T,y[R.wrapT]),G!==n.TEXTURE_3D&&G!==n.TEXTURE_2D_ARRAY||n.texParameteri(G,n.TEXTURE_WRAP_R,y[R.wrapR]),n.texParameteri(G,n.TEXTURE_MAG_FILTER,U[R.magFilter]),n.texParameteri(G,n.TEXTURE_MIN_FILTER,U[R.minFilter]),R.compareFunction&&(n.texParameteri(G,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(G,n.TEXTURE_COMPARE_FUNC,D[R.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(R.magFilter===Bn||R.minFilter!==Ys&&R.minFilter!==ri||R.type===zn&&e.has("OES_texture_float_linear")===!1)return;if(R.anisotropy>1||i.get(R).__currentAnisotropy){let z=e.get("EXT_texture_filter_anisotropic");n.texParameterf(G,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(R.anisotropy,r.getMaxAnisotropy())),i.get(R).__currentAnisotropy=R.anisotropy}}}function I(G,R){let z=!1;G.__webglInit===void 0&&(G.__webglInit=!0,R.addEventListener("dispose",T));let Y=R.source,A=d.get(Y);A===void 0&&(A={},d.set(Y,A));let j=(function(q){let O=[];return O.push(q.wrapS),O.push(q.wrapT),O.push(q.wrapR||0),O.push(q.magFilter),O.push(q.minFilter),O.push(q.anisotropy),O.push(q.internalFormat),O.push(q.format),O.push(q.type),O.push(q.generateMipmaps),O.push(q.premultiplyAlpha),O.push(q.flipY),O.push(q.unpackAlignment),O.push(q.colorSpace),O.join()})(R);if(j!==G.__cacheKey){A[j]===void 0&&(A[j]={texture:n.createTexture(),usedTimes:0},s.memory.textures++,z=!0),A[j].usedTimes++;let q=A[G.__cacheKey];q!==void 0&&(A[G.__cacheKey].usedTimes--,q.usedTimes===0&&P(R)),G.__cacheKey=j,G.__webglTexture=A[j].texture}return z}function N(G,R,z){return Math.floor(Math.floor(G/z)/R)}function X(G,R,z){let Y=n.TEXTURE_2D;(R.isDataArrayTexture||R.isCompressedArrayTexture)&&(Y=n.TEXTURE_2D_ARRAY),R.isData3DTexture&&(Y=n.TEXTURE_3D);let A=I(G,R),j=R.source;t.bindTexture(Y,G.__webglTexture,n.TEXTURE0+z);let q=i.get(j);if(j.version!==q.__version||A===!0){if(t.activeTexture(n.TEXTURE0+z),!(typeof ImageBitmap<"u"&&R.image instanceof ImageBitmap)){let ge=nt.getPrimaries(nt.workingColorSpace),me=R.colorSpace===$r?null:nt.getPrimaries(R.colorSpace),be=R.colorSpace===$r||ge===me?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,R.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,R.premultiplyAlpha),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,be)}t.pixelStorei(n.UNPACK_ALIGNMENT,R.unpackAlignment);let O=_(R.image,!1,r.maxTextureSize);O=fe(R,O);let te=a.convert(R.format,R.colorSpace),ae=a.convert(R.type),se,pe=b(R.internalFormat,te,ae,R.normalized,R.colorSpace,R.isVideoTexture);C(Y,R);let Ee=R.mipmaps,Te=R.isVideoTexture!==!0,xe=q.__version===void 0||A===!0,Ne=j.dataReady,ue=x(R,O);if(R.isDepthTexture)pe=S(R.format===jr,R.type),xe&&(Te?t.texStorage2D(n.TEXTURE_2D,1,pe,O.width,O.height):t.texImage2D(n.TEXTURE_2D,0,pe,O.width,O.height,0,te,ae,null));else if(R.isDataTexture)if(Ee.length>0){Te&&xe&&t.texStorage2D(n.TEXTURE_2D,ue,pe,Ee[0].width,Ee[0].height);for(let ge=0,me=Ee.length;ge<me;ge++)se=Ee[ge],Te?Ne&&t.texSubImage2D(n.TEXTURE_2D,ge,0,0,se.width,se.height,te,ae,se.data):t.texImage2D(n.TEXTURE_2D,ge,pe,se.width,se.height,0,te,ae,se.data);R.generateMipmaps=!1}else Te?(xe&&t.texStorage2D(n.TEXTURE_2D,ue,pe,O.width,O.height),Ne&&(function(ge,me,be,vt){let ct=ge.updateRanges;if(ct.length===0)t.texSubImage2D(n.TEXTURE_2D,0,0,0,me.width,me.height,be,vt,me.data);else{ct.sort((Je,Zt)=>Je.start-Zt.start);let It=0;for(let Je=1;Je<ct.length;Je++){let Zt=ct[It],yt=ct[Je],Gt=Zt.start+Zt.count,At=N(yt.start,me.width,4),Un=N(Zt.start,me.width,4);yt.start<=Gt+1&&At===Un&&N(yt.start+yt.count-1,me.width,4)===At?Zt.count=Math.max(Zt.count,yt.start+yt.count-Zt.start):(++It,ct[It]=yt)}ct.length=It+1;let fn=t.getParameter(n.UNPACK_ROW_LENGTH),Ie=t.getParameter(n.UNPACK_SKIP_PIXELS),dt=t.getParameter(n.UNPACK_SKIP_ROWS);t.pixelStorei(n.UNPACK_ROW_LENGTH,me.width);for(let Je=0,Zt=ct.length;Je<Zt;Je++){let yt=ct[Je],Gt=Math.floor(yt.start/4),At=Math.ceil(yt.count/4),Un=Gt%me.width,Xn=Math.floor(Gt/me.width),Cr=At;t.pixelStorei(n.UNPACK_SKIP_PIXELS,Un),t.pixelStorei(n.UNPACK_SKIP_ROWS,Xn),t.texSubImage2D(n.TEXTURE_2D,0,Un,Xn,Cr,1,be,vt,me.data)}ge.clearUpdateRanges(),t.pixelStorei(n.UNPACK_ROW_LENGTH,fn),t.pixelStorei(n.UNPACK_SKIP_PIXELS,Ie),t.pixelStorei(n.UNPACK_SKIP_ROWS,dt)}})(R,O,te,ae)):t.texImage2D(n.TEXTURE_2D,0,pe,O.width,O.height,0,te,ae,O.data);else if(R.isCompressedTexture)if(R.isCompressedArrayTexture){Te&&xe&&t.texStorage3D(n.TEXTURE_2D_ARRAY,ue,pe,Ee[0].width,Ee[0].height,O.depth);for(let ge=0,me=Ee.length;ge<me;ge++)if(se=Ee[ge],R.format!==ai)if(te!==null)if(Te){if(Ne)if(R.layerUpdates.size>0){let be=Lu(se.width,se.height,R.format,R.type);for(let vt of R.layerUpdates){let ct=se.data.subarray(vt*be/se.data.BYTES_PER_ELEMENT,(vt+1)*be/se.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,ge,0,0,vt,se.width,se.height,1,te,ct)}R.clearLayerUpdates()}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,ge,0,0,0,se.width,se.height,O.depth,te,se.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,ge,pe,se.width,se.height,O.depth,0,se.data,0,0);else De("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Te?Ne&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,ge,0,0,0,se.width,se.height,O.depth,te,ae,se.data):t.texImage3D(n.TEXTURE_2D_ARRAY,ge,pe,se.width,se.height,O.depth,0,te,ae,se.data)}else{Te&&xe&&t.texStorage2D(n.TEXTURE_2D,ue,pe,Ee[0].width,Ee[0].height);for(let ge=0,me=Ee.length;ge<me;ge++)se=Ee[ge],R.format!==ai?te!==null?Te?Ne&&t.compressedTexSubImage2D(n.TEXTURE_2D,ge,0,0,se.width,se.height,te,se.data):t.compressedTexImage2D(n.TEXTURE_2D,ge,pe,se.width,se.height,0,se.data):De("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Te?Ne&&t.texSubImage2D(n.TEXTURE_2D,ge,0,0,se.width,se.height,te,ae,se.data):t.texImage2D(n.TEXTURE_2D,ge,pe,se.width,se.height,0,te,ae,se.data)}else if(R.isDataArrayTexture)if(Te){if(xe&&t.texStorage3D(n.TEXTURE_2D_ARRAY,ue,pe,O.width,O.height,O.depth),Ne)if(R.layerUpdates.size>0){let ge=Lu(O.width,O.height,R.format,R.type);for(let me of R.layerUpdates){let be=O.data.subarray(me*ge/O.data.BYTES_PER_ELEMENT,(me+1)*ge/O.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,me,O.width,O.height,1,te,ae,be)}R.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,O.width,O.height,O.depth,te,ae,O.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,pe,O.width,O.height,O.depth,0,te,ae,O.data);else if(R.isData3DTexture)Te?(xe&&t.texStorage3D(n.TEXTURE_3D,ue,pe,O.width,O.height,O.depth),Ne&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,O.width,O.height,O.depth,te,ae,O.data)):t.texImage3D(n.TEXTURE_3D,0,pe,O.width,O.height,O.depth,0,te,ae,O.data);else if(R.isFramebufferTexture){if(xe)if(Te)t.texStorage2D(n.TEXTURE_2D,ue,pe,O.width,O.height);else{let ge=O.width,me=O.height;for(let be=0;be<ue;be++)t.texImage2D(n.TEXTURE_2D,be,pe,ge,me,0,te,ae,null),ge>>=1,me>>=1}}else if(R.isHTMLTexture){if("texElementImage2D"in n){let ge=n.canvas;if(ge.hasAttribute("layoutsubtree")||ge.setAttribute("layoutsubtree","true"),O.parentNode!==ge)return ge.appendChild(O),u.add(R),ge.onpaint=me=>{let be=me.changedElements;for(let vt of u)be.includes(vt.image)&&(vt.needsUpdate=!0)},void ge.requestPaint();if(n.texElementImage2D.length===3)n.texElementImage2D(n.TEXTURE_2D,n.RGBA8,O);else{let be=n.RGBA,vt=n.RGBA,ct=n.UNSIGNED_BYTE;n.texElementImage2D(n.TEXTURE_2D,0,be,vt,ct,O)}n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE)}}else if(Ee.length>0){if(Te&&xe){let ge=re(Ee[0]);t.texStorage2D(n.TEXTURE_2D,ue,pe,ge.width,ge.height)}for(let ge=0,me=Ee.length;ge<me;ge++)se=Ee[ge],Te?Ne&&t.texSubImage2D(n.TEXTURE_2D,ge,0,0,te,ae,se):t.texImage2D(n.TEXTURE_2D,ge,pe,te,ae,se);R.generateMipmaps=!1}else if(Te){if(xe){let ge=re(O);t.texStorage2D(n.TEXTURE_2D,ue,pe,ge.width,ge.height)}Ne&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,te,ae,O)}else t.texImage2D(n.TEXTURE_2D,0,pe,te,ae,O);m(R)&&v(Y),q.__version=j.version,R.onUpdate&&R.onUpdate(R)}G.__version=R.version}function J(G,R,z,Y,A,j){let q=a.convert(z.format,z.colorSpace),O=a.convert(z.type),te=b(z.internalFormat,q,O,z.normalized,z.colorSpace),ae=i.get(R),se=i.get(z);if(se.__renderTarget=R,!ae.__hasExternalTextures){let pe=Math.max(1,R.width>>j),Ee=Math.max(1,R.height>>j);A===n.TEXTURE_3D||A===n.TEXTURE_2D_ARRAY?t.texImage3D(A,j,te,pe,Ee,R.depth,0,q,O,null):t.texImage2D(A,j,te,pe,Ee,0,q,O,null)}t.bindFramebuffer(n.FRAMEBUFFER,G),oe(R)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,Y,A,se.__webglTexture,0,ee(R)):(A===n.TEXTURE_2D||A>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&A<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,Y,A,se.__webglTexture,j),t.bindFramebuffer(n.FRAMEBUFFER,null)}function W(G,R,z){if(n.bindRenderbuffer(n.RENDERBUFFER,G),R.depthBuffer){let Y=R.depthTexture,A=Y&&Y.isDepthTexture?Y.type:null,j=S(R.stencilBuffer,A),q=R.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;oe(R)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,ee(R),j,R.width,R.height):z?n.renderbufferStorageMultisample(n.RENDERBUFFER,ee(R),j,R.width,R.height):n.renderbufferStorage(n.RENDERBUFFER,j,R.width,R.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,q,n.RENDERBUFFER,G)}else{let Y=R.textures;for(let A=0;A<Y.length;A++){let j=Y[A],q=a.convert(j.format,j.colorSpace),O=a.convert(j.type),te=b(j.internalFormat,q,O,j.normalized,j.colorSpace);oe(R)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,ee(R),te,R.width,R.height):z?n.renderbufferStorageMultisample(n.RENDERBUFFER,ee(R),te,R.width,R.height):n.renderbufferStorage(n.RENDERBUFFER,te,R.width,R.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function $(G,R,z){let Y=R.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(n.FRAMEBUFFER,G),!R.depthTexture||!R.depthTexture.isDepthTexture)throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let A=i.get(R.depthTexture);if(A.__renderTarget=R,A.__webglTexture&&R.depthTexture.image.width===R.width&&R.depthTexture.image.height===R.height||(R.depthTexture.image.width=R.width,R.depthTexture.image.height=R.height,R.depthTexture.needsUpdate=!0),Y){if(A.__webglInit===void 0&&(A.__webglInit=!0,R.depthTexture.addEventListener("dispose",T)),A.__webglTexture===void 0){A.__webglTexture=n.createTexture(),t.bindTexture(n.TEXTURE_CUBE_MAP,A.__webglTexture),C(n.TEXTURE_CUBE_MAP,R.depthTexture);let ae=a.convert(R.depthTexture.format),se=a.convert(R.depthTexture.type),pe;R.depthTexture.format===xr?pe=n.DEPTH_COMPONENT24:R.depthTexture.format===jr&&(pe=n.DEPTH24_STENCIL8);for(let Ee=0;Ee<6;Ee++)n.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ee,0,pe,R.width,R.height,0,ae,se,null)}}else B(R.depthTexture,0);let j=A.__webglTexture,q=ee(R),O=Y?n.TEXTURE_CUBE_MAP_POSITIVE_X+z:n.TEXTURE_2D,te=R.depthTexture.format===jr?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;if(R.depthTexture.format===xr)oe(R)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,te,O,j,0,q):n.framebufferTexture2D(n.FRAMEBUFFER,te,O,j,0);else{if(R.depthTexture.format!==jr)throw new Error("THREE.WebGLTextures: Unknown depthTexture format.");oe(R)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,te,O,j,0,q):n.framebufferTexture2D(n.FRAMEBUFFER,te,O,j,0)}}function H(G){let R=i.get(G),z=G.isWebGLCubeRenderTarget===!0;if(R.__boundDepthTexture!==G.depthTexture){let Y=G.depthTexture;if(R.__depthDisposeCallback&&R.__depthDisposeCallback(),Y){let A=()=>{delete R.__boundDepthTexture,delete R.__depthDisposeCallback,Y.removeEventListener("dispose",A)};Y.addEventListener("dispose",A),R.__depthDisposeCallback=A}R.__boundDepthTexture=Y}if(G.depthTexture&&!R.__autoAllocateDepthBuffer)if(z)for(let Y=0;Y<6;Y++)$(R.__webglFramebuffer[Y],G,Y);else{let Y=G.texture.mipmaps;Y&&Y.length>0?$(R.__webglFramebuffer[0],G,0):$(R.__webglFramebuffer,G,0)}else if(z){R.__webglDepthbuffer=[];for(let Y=0;Y<6;Y++)if(t.bindFramebuffer(n.FRAMEBUFFER,R.__webglFramebuffer[Y]),R.__webglDepthbuffer[Y]===void 0)R.__webglDepthbuffer[Y]=n.createRenderbuffer(),W(R.__webglDepthbuffer[Y],G,!1);else{let A=G.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,j=R.__webglDepthbuffer[Y];n.bindRenderbuffer(n.RENDERBUFFER,j),n.framebufferRenderbuffer(n.FRAMEBUFFER,A,n.RENDERBUFFER,j)}}else{let Y=G.texture.mipmaps;if(Y&&Y.length>0?t.bindFramebuffer(n.FRAMEBUFFER,R.__webglFramebuffer[0]):t.bindFramebuffer(n.FRAMEBUFFER,R.__webglFramebuffer),R.__webglDepthbuffer===void 0)R.__webglDepthbuffer=n.createRenderbuffer(),W(R.__webglDepthbuffer,G,!1);else{let A=G.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,j=R.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,j),n.framebufferRenderbuffer(n.FRAMEBUFFER,A,n.RENDERBUFFER,j)}}t.bindFramebuffer(n.FRAMEBUFFER,null)}let V=[],Z=[];function ee(G){return Math.min(r.maxSamples,G.samples)}function oe(G){let R=i.get(G);return G.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&R.__useRenderToTexture!==!1}function fe(G,R){let z=G.colorSpace,Y=G.format,A=G.type;return G.isCompressedTexture===!0||G.isVideoTexture===!0||z!==Ss&&z!==$r&&(nt.getTransfer(z)===ht?Y===ai&&A===Ln||De("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Ue("WebGLTextures: Unsupported texture color space:",z)),R}function re(G){return typeof HTMLImageElement<"u"&&G instanceof HTMLImageElement?(l.width=G.naturalWidth||G.width,l.height=G.naturalHeight||G.height):typeof VideoFrame<"u"&&G instanceof VideoFrame?(l.width=G.displayWidth,l.height=G.displayHeight):(l.width=G.width,l.height=G.height),l}this.allocateTextureUnit=function(){let G=E;return G>=r.maxTextures&&De("WebGLTextures: Trying to use "+G+" texture units while this GPU supports only "+r.maxTextures),E+=1,G},this.resetTextureUnits=function(){E=0},this.getTextureUnits=function(){return E},this.setTextureUnits=function(G){E=G},this.setTexture2D=B,this.setTexture2DArray=function(G,R){let z=i.get(G);G.isRenderTargetTexture===!1&&G.version>0&&z.__version!==G.version?X(z,G,R):(G.isExternalTexture&&(z.__webglTexture=G.sourceTexture?G.sourceTexture:null),t.bindTexture(n.TEXTURE_2D_ARRAY,z.__webglTexture,n.TEXTURE0+R))},this.setTexture3D=function(G,R){let z=i.get(G);G.isRenderTargetTexture===!1&&G.version>0&&z.__version!==G.version?X(z,G,R):t.bindTexture(n.TEXTURE_3D,z.__webglTexture,n.TEXTURE0+R)},this.setTextureCube=function(G,R){let z=i.get(G);G.isCubeDepthTexture!==!0&&G.version>0&&z.__version!==G.version?(function(Y,A,j){if(A.image.length!==6)return;let q=I(Y,A),O=A.source;t.bindTexture(n.TEXTURE_CUBE_MAP,Y.__webglTexture,n.TEXTURE0+j);let te=i.get(O);if(O.version!==te.__version||q===!0){t.activeTexture(n.TEXTURE0+j);let ae=nt.getPrimaries(nt.workingColorSpace),se=A.colorSpace===$r?null:nt.getPrimaries(A.colorSpace),pe=A.colorSpace===$r||ae===se?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,A.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,A.premultiplyAlpha),t.pixelStorei(n.UNPACK_ALIGNMENT,A.unpackAlignment),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,pe);let Ee=A.isCompressedTexture||A.image[0].isCompressedTexture,Te=A.image[0]&&A.image[0].isDataTexture,xe=[];for(let Ie=0;Ie<6;Ie++)xe[Ie]=Ee||Te?Te?A.image[Ie].image:A.image[Ie]:_(A.image[Ie],!0,r.maxCubemapSize),xe[Ie]=fe(A,xe[Ie]);let Ne=xe[0],ue=a.convert(A.format,A.colorSpace),ge=a.convert(A.type),me=b(A.internalFormat,ue,ge,A.normalized,A.colorSpace),be=A.isVideoTexture!==!0,vt=te.__version===void 0||q===!0,ct=O.dataReady,It,fn=x(A,Ne);if(C(n.TEXTURE_CUBE_MAP,A),Ee){be&&vt&&t.texStorage2D(n.TEXTURE_CUBE_MAP,fn,me,Ne.width,Ne.height);for(let Ie=0;Ie<6;Ie++){It=xe[Ie].mipmaps;for(let dt=0;dt<It.length;dt++){let Je=It[dt];A.format!==ai?ue!==null?be?ct&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,dt,0,0,Je.width,Je.height,ue,Je.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,dt,me,Je.width,Je.height,0,Je.data):De("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):be?ct&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,dt,0,0,Je.width,Je.height,ue,ge,Je.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,dt,me,Je.width,Je.height,0,ue,ge,Je.data)}}}else{if(It=A.mipmaps,be&&vt){It.length>0&&fn++;let Ie=re(xe[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,fn,me,Ie.width,Ie.height)}for(let Ie=0;Ie<6;Ie++)if(Te){be?ct&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,0,0,0,xe[Ie].width,xe[Ie].height,ue,ge,xe[Ie].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,0,me,xe[Ie].width,xe[Ie].height,0,ue,ge,xe[Ie].data);for(let dt=0;dt<It.length;dt++){let Je=It[dt].image[Ie].image;be?ct&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,dt+1,0,0,Je.width,Je.height,ue,ge,Je.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,dt+1,me,Je.width,Je.height,0,ue,ge,Je.data)}}else{be?ct&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,0,0,0,ue,ge,xe[Ie]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,0,me,ue,ge,xe[Ie]);for(let dt=0;dt<It.length;dt++){let Je=It[dt];be?ct&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,dt+1,0,0,ue,ge,Je.image[Ie]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,dt+1,me,ue,ge,Je.image[Ie])}}}m(A)&&v(n.TEXTURE_CUBE_MAP),te.__version=O.version,A.onUpdate&&A.onUpdate(A)}Y.__version=A.version})(z,G,R):t.bindTexture(n.TEXTURE_CUBE_MAP,z.__webglTexture,n.TEXTURE0+R)},this.rebindTextures=function(G,R,z){let Y=i.get(G);R!==void 0&&J(Y.__webglFramebuffer,G,G.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),z!==void 0&&H(G)},this.setupRenderTarget=function(G){let R=G.texture,z=i.get(G),Y=i.get(R);G.addEventListener("dispose",L);let A=G.textures,j=G.isWebGLCubeRenderTarget===!0,q=A.length>1;if(q||(Y.__webglTexture===void 0&&(Y.__webglTexture=n.createTexture()),Y.__version=R.version,s.memory.textures++),j){z.__webglFramebuffer=[];for(let O=0;O<6;O++)if(R.mipmaps&&R.mipmaps.length>0){z.__webglFramebuffer[O]=[];for(let te=0;te<R.mipmaps.length;te++)z.__webglFramebuffer[O][te]=n.createFramebuffer()}else z.__webglFramebuffer[O]=n.createFramebuffer()}else{if(R.mipmaps&&R.mipmaps.length>0){z.__webglFramebuffer=[];for(let O=0;O<R.mipmaps.length;O++)z.__webglFramebuffer[O]=n.createFramebuffer()}else z.__webglFramebuffer=n.createFramebuffer();if(q)for(let O=0,te=A.length;O<te;O++){let ae=i.get(A[O]);ae.__webglTexture===void 0&&(ae.__webglTexture=n.createTexture(),s.memory.textures++)}if(G.samples>0&&oe(G)===!1){z.__webglMultisampledFramebuffer=n.createFramebuffer(),z.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let O=0;O<A.length;O++){let te=A[O];z.__webglColorRenderbuffer[O]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,z.__webglColorRenderbuffer[O]);let ae=a.convert(te.format,te.colorSpace),se=a.convert(te.type),pe=b(te.internalFormat,ae,se,te.normalized,te.colorSpace,G.isXRRenderTarget===!0),Ee=ee(G);n.renderbufferStorageMultisample(n.RENDERBUFFER,Ee,pe,G.width,G.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+O,n.RENDERBUFFER,z.__webglColorRenderbuffer[O])}n.bindRenderbuffer(n.RENDERBUFFER,null),G.depthBuffer&&(z.__webglDepthRenderbuffer=n.createRenderbuffer(),W(z.__webglDepthRenderbuffer,G,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(j){t.bindTexture(n.TEXTURE_CUBE_MAP,Y.__webglTexture),C(n.TEXTURE_CUBE_MAP,R);for(let O=0;O<6;O++)if(R.mipmaps&&R.mipmaps.length>0)for(let te=0;te<R.mipmaps.length;te++)J(z.__webglFramebuffer[O][te],G,R,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+O,te);else J(z.__webglFramebuffer[O],G,R,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+O,0);m(R)&&v(n.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(q){for(let O=0,te=A.length;O<te;O++){let ae=A[O],se=i.get(ae),pe=n.TEXTURE_2D;(G.isWebGL3DRenderTarget||G.isWebGLArrayRenderTarget)&&(pe=G.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(pe,se.__webglTexture),C(pe,ae),J(z.__webglFramebuffer,G,ae,n.COLOR_ATTACHMENT0+O,pe,0),m(ae)&&v(pe)}t.unbindTexture()}else{let O=n.TEXTURE_2D;if((G.isWebGL3DRenderTarget||G.isWebGLArrayRenderTarget)&&(O=G.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(O,Y.__webglTexture),C(O,R),R.mipmaps&&R.mipmaps.length>0)for(let te=0;te<R.mipmaps.length;te++)J(z.__webglFramebuffer[te],G,R,n.COLOR_ATTACHMENT0,O,te);else J(z.__webglFramebuffer,G,R,n.COLOR_ATTACHMENT0,O,0);m(R)&&v(O),t.unbindTexture()}G.depthBuffer&&H(G)},this.updateRenderTargetMipmap=function(G){let R=G.textures;for(let z=0,Y=R.length;z<Y;z++){let A=R[z];if(m(A)){let j=M(G),q=i.get(A).__webglTexture;t.bindTexture(j,q),v(j),t.unbindTexture()}}},this.updateMultisampleRenderTarget=function(G){if(G.samples>0){if(oe(G)===!1){let R=G.textures,z=G.width,Y=G.height,A=n.COLOR_BUFFER_BIT,j=G.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,q=i.get(G),O=R.length>1;if(O)for(let ae=0;ae<R.length;ae++)t.bindFramebuffer(n.FRAMEBUFFER,q.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ae,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,q.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+ae,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,q.__webglMultisampledFramebuffer);let te=G.texture.mipmaps;te&&te.length>0?t.bindFramebuffer(n.DRAW_FRAMEBUFFER,q.__webglFramebuffer[0]):t.bindFramebuffer(n.DRAW_FRAMEBUFFER,q.__webglFramebuffer);for(let ae=0;ae<R.length;ae++){if(G.resolveDepthBuffer&&(G.depthBuffer&&(A|=n.DEPTH_BUFFER_BIT),G.stencilBuffer&&G.resolveStencilBuffer&&(A|=n.STENCIL_BUFFER_BIT)),O){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,q.__webglColorRenderbuffer[ae]);let se=i.get(R[ae]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,se,0)}n.blitFramebuffer(0,0,z,Y,0,0,z,Y,A,n.NEAREST),c===!0&&(V.length=0,Z.length=0,V.push(n.COLOR_ATTACHMENT0+ae),G.depthBuffer&&G.resolveDepthBuffer===!1&&(V.push(j),Z.push(j),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,Z)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,V))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),O)for(let ae=0;ae<R.length;ae++){t.bindFramebuffer(n.FRAMEBUFFER,q.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ae,n.RENDERBUFFER,q.__webglColorRenderbuffer[ae]);let se=i.get(R[ae]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,q.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+ae,n.TEXTURE_2D,se,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,q.__webglMultisampledFramebuffer)}else if(G.depthBuffer&&G.resolveDepthBuffer===!1&&c){let R=G.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[R])}}},this.setupDepthRenderbuffer=H,this.setupFrameBufferTexture=J,this.useMultisampledRTT=oe,this.isReversedDepthBuffer=function(){return t.buffers.depth.getReversed()}}function t1(n,e){return{convert:function(t,i=$r){let r,a=nt.getTransfer(i);if(t===Ln)return n.UNSIGNED_BYTE;if(t===Bl)return n.UNSIGNED_SHORT_4_4_4_4;if(t===kl)return n.UNSIGNED_SHORT_5_5_5_1;if(t===qh)return n.UNSIGNED_INT_5_9_9_9_REV;if(t===jh)return n.UNSIGNED_INT_10F_11F_11F_REV;if(t===Wh)return n.BYTE;if(t===Xh)return n.SHORT;if(t===Va)return n.UNSIGNED_SHORT;if(t===Fl)return n.INT;if(t===Yi)return n.UNSIGNED_INT;if(t===zn)return n.FLOAT;if(t===Si)return n.HALF_FLOAT;if(t===uf)return n.ALPHA;if(t===df)return n.RGB;if(t===ai)return n.RGBA;if(t===xr)return n.DEPTH_COMPONENT;if(t===jr)return n.DEPTH_STENCIL;if(t===Xa)return n.RED;if(t===zl)return n.RED_INTEGER;if(t===Yr)return n.RG;if(t===Yh)return n.RG_INTEGER;if(t===$h)return n.RGBA_INTEGER;if(t===Gl||t===Hl||t===Vl||t===Wl)if(a===ht){if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r===null)return null;if(t===Gl)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(t===Hl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(t===Vl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(t===Wl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else{if(r=e.get("WEBGL_compressed_texture_s3tc"),r===null)return null;if(t===Gl)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(t===Hl)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(t===Vl)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(t===Wl)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}if(t===Zh||t===Jh||t===Kh||t===Qh){if(r=e.get("WEBGL_compressed_texture_pvrtc"),r===null)return null;if(t===Zh)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(t===Jh)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(t===Kh)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(t===Qh)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}if(t===eu||t===tu||t===nu||t===iu||t===ru||t===Xl||t===au){if(r=e.get("WEBGL_compressed_texture_etc"),r===null)return null;if(t===eu||t===tu)return a===ht?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(t===nu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(t===iu)return r.COMPRESSED_R11_EAC;if(t===ru)return r.COMPRESSED_SIGNED_R11_EAC;if(t===Xl)return r.COMPRESSED_RG11_EAC;if(t===au)return r.COMPRESSED_SIGNED_RG11_EAC}if(t===su||t===ou||t===lu||t===cu||t===hu||t===uu||t===du||t===pu||t===fu||t===mu||t===gu||t===vu||t===yu||t===xu){if(r=e.get("WEBGL_compressed_texture_astc"),r===null)return null;if(t===su)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(t===ou)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(t===lu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(t===cu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(t===hu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(t===uu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(t===du)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(t===pu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(t===fu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(t===mu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(t===gu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(t===vu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(t===yu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(t===xu)return a===ht?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}if(t===_u||t===Mu||t===bu){if(r=e.get("EXT_texture_compression_bptc"),r===null)return null;if(t===_u)return a===ht?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(t===Mu)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(t===bu)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}if(t===Su||t===wu||t===ql||t===Eu){if(r=e.get("EXT_texture_compression_rgtc"),r===null)return null;if(t===Su)return r.COMPRESSED_RED_RGTC1_EXT;if(t===wu)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(t===ql)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(t===Eu)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}return t===Wa?n.UNSIGNED_INT_24_8:n[t]!==void 0?n[t]:null}}}var Ju=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let i=new Ds(e.texture);e.depthNear===t.depthNear&&e.depthFar===t.depthFar||(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=i}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,i=new gn({vertexShader:`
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

}`,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Tt(new ti(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Ku=class extends xi{constructor(e,t){super();let i=this,r=null,a=1,s=null,o="local-floor",c=1,l=null,h=null,u=null,p=null,d=null,g=null,f=typeof XRWebGLBinding<"u",_=new Ju,m={},v=t.getContextAttributes(),M=null,b=null,S=[],x=[],T=new de,L=null,P=new Kt;P.viewport=new ft;let E=new Kt;E.viewport=new ft;let B=[P,E],y=new Il,U=null,D=null;function C(V){let Z=x.indexOf(V.inputSource);if(Z===-1)return;let ee=S[Z];ee!==void 0&&(ee.update(V.inputSource,V.frame,l||s),ee.dispatchEvent({type:V.type,data:V.inputSource}))}function I(){r.removeEventListener("select",C),r.removeEventListener("selectstart",C),r.removeEventListener("selectend",C),r.removeEventListener("squeeze",C),r.removeEventListener("squeezestart",C),r.removeEventListener("squeezeend",C),r.removeEventListener("end",I),r.removeEventListener("inputsourceschange",N);for(let V=0;V<S.length;V++){let Z=x[V];Z!==null&&(x[V]=null,S[V].disconnect(Z))}U=null,D=null,_.reset();for(let V in m)delete m[V];e.setRenderTarget(M),d=null,p=null,u=null,r=null,b=null,H.stop(),i.isPresenting=!1,e.setPixelRatio(L),e.setSize(T.width,T.height,!1),i.dispatchEvent({type:"sessionend"})}function N(V){for(let Z=0;Z<V.removed.length;Z++){let ee=V.removed[Z],oe=x.indexOf(ee);oe>=0&&(x[oe]=null,S[oe].disconnect(ee))}for(let Z=0;Z<V.added.length;Z++){let ee=V.added[Z],oe=x.indexOf(ee);if(oe===-1){for(let re=0;re<S.length;re++){if(re>=x.length){x.push(ee),oe=re;break}if(x[re]===null){x[re]=ee,oe=re;break}}if(oe===-1)break}let fe=S[oe];fe&&fe.connect(ee)}}this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(V){let Z=S[V];return Z===void 0&&(Z=new La,S[V]=Z),Z.getTargetRaySpace()},this.getControllerGrip=function(V){let Z=S[V];return Z===void 0&&(Z=new La,S[V]=Z),Z.getGripSpace()},this.getHand=function(V){let Z=S[V];return Z===void 0&&(Z=new La,S[V]=Z),Z.getHandSpace()},this.setFramebufferScaleFactor=function(V){a=V,i.isPresenting===!0&&De("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(V){o=V,i.isPresenting===!0&&De("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||s},this.setReferenceSpace=function(V){l=V},this.getBaseLayer=function(){return p!==null?p:d},this.getBinding=function(){return u===null&&f&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return g},this.getSession=function(){return r},this.setSession=async function(V){if(r=V,r!==null){if(M=e.getRenderTarget(),r.addEventListener("select",C),r.addEventListener("selectstart",C),r.addEventListener("selectend",C),r.addEventListener("squeeze",C),r.addEventListener("squeezestart",C),r.addEventListener("squeezeend",C),r.addEventListener("end",I),r.addEventListener("inputsourceschange",N),v.xrCompatible!==!0&&await t.makeXRCompatible(),L=e.getPixelRatio(),e.getSize(T),f&&"createProjectionLayer"in XRWebGLBinding.prototype){let Z=null,ee=null,oe=null;v.depth&&(oe=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Z=v.stencil?jr:xr,ee=v.stencil?Wa:Yi);let fe={colorFormat:t.RGBA8,depthFormat:oe,scaleFactor:a};u=this.getBinding(),p=u.createProjectionLayer(fe),r.updateRenderState({layers:[p]}),e.setPixelRatio(1),e.setSize(p.textureWidth,p.textureHeight,!1),b=new Rn(p.textureWidth,p.textureHeight,{format:ai,type:Ln,depthTexture:new Wi(p.textureWidth,p.textureHeight,ee,void 0,void 0,void 0,void 0,void 0,void 0,Z),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1})}else{let Z={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:a};d=new XRWebGLLayer(r,t,Z),r.updateRenderState({baseLayer:d}),e.setPixelRatio(1),e.setSize(d.framebufferWidth,d.framebufferHeight,!1),b=new Rn(d.framebufferWidth,d.framebufferHeight,{format:ai,type:Ln,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(c),l=null,s=await r.requestReferenceSpace(o),H.setContext(r),H.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};let X=new k,J=new k;function W(V,Z){Z===null?V.matrixWorld.copy(V.matrix):V.matrixWorld.multiplyMatrices(Z.matrixWorld,V.matrix),V.matrixWorldInverse.copy(V.matrixWorld).invert()}this.updateCamera=function(V){if(r===null)return;let Z=V.near,ee=V.far;_.texture!==null&&(_.depthNear>0&&(Z=_.depthNear),_.depthFar>0&&(ee=_.depthFar)),y.near=E.near=P.near=Z,y.far=E.far=P.far=ee,U===y.near&&D===y.far||(r.updateRenderState({depthNear:y.near,depthFar:y.far}),U=y.near,D=y.far),y.layers.mask=6|V.layers.mask,P.layers.mask=-5&y.layers.mask,E.layers.mask=-3&y.layers.mask;let oe=V.parent,fe=y.cameras;W(y,oe);for(let re=0;re<fe.length;re++)W(fe[re],oe);fe.length===2?(function(re,G,R){X.setFromMatrixPosition(G.matrixWorld),J.setFromMatrixPosition(R.matrixWorld);let z=X.distanceTo(J),Y=G.projectionMatrix.elements,A=R.projectionMatrix.elements,j=Y[14]/(Y[10]-1),q=Y[14]/(Y[10]+1),O=(Y[9]+1)/Y[5],te=(Y[9]-1)/Y[5],ae=(Y[8]-1)/Y[0],se=(A[8]+1)/A[0],pe=j*ae,Ee=j*se,Te=z/(-ae+se),xe=Te*-ae;if(G.matrixWorld.decompose(re.position,re.quaternion,re.scale),re.translateX(xe),re.translateZ(Te),re.matrixWorld.compose(re.position,re.quaternion,re.scale),re.matrixWorldInverse.copy(re.matrixWorld).invert(),Y[10]===-1)re.projectionMatrix.copy(G.projectionMatrix),re.projectionMatrixInverse.copy(G.projectionMatrixInverse);else{let Ne=j+Te,ue=q+Te,ge=pe-xe,me=Ee+(z-xe),be=O*q/ue*Ne,vt=te*q/ue*Ne;re.projectionMatrix.makePerspective(ge,me,be,vt,Ne,ue),re.projectionMatrixInverse.copy(re.projectionMatrix).invert()}})(y,P,E):y.projectionMatrix.copy(P.projectionMatrix),(function(re,G,R){R===null?re.matrix.copy(G.matrixWorld):(re.matrix.copy(R.matrixWorld),re.matrix.invert(),re.matrix.multiply(G.matrixWorld)),re.matrix.decompose(re.position,re.quaternion,re.scale),re.updateMatrixWorld(!0),re.projectionMatrix.copy(G.projectionMatrix),re.projectionMatrixInverse.copy(G.projectionMatrixInverse),re.isPerspectiveCamera&&(re.fov=2*Ra*Math.atan(1/re.projectionMatrix.elements[5]),re.zoom=1)})(V,y,oe)},this.getCamera=function(){return y},this.getFoveation=function(){if(p!==null||d!==null)return c},this.setFoveation=function(V){c=V,p!==null&&(p.fixedFoveation=V),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=V)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(y)},this.getCameraTexture=function(V){return m[V]};let $=null,H=new Kf;H.setAnimationLoop(function(V,Z){if(h=Z.getViewerPose(l||s),g=Z,h!==null){let ee=h.views;d!==null&&(e.setRenderTargetFramebuffer(b,d.framebuffer),e.setRenderTarget(b));let oe=!1;ee.length!==y.cameras.length&&(y.cameras.length=0,oe=!0);for(let re=0;re<ee.length;re++){let G=ee[re],R=null;if(d!==null)R=d.getViewport(G);else{let Y=u.getViewSubImage(p,G);R=Y.viewport,re===0&&(e.setRenderTargetTextures(b,Y.colorTexture,Y.depthStencilTexture),e.setRenderTarget(b))}let z=B[re];z===void 0&&(z=new Kt,z.layers.enable(re),z.viewport=new ft,B[re]=z),z.matrix.fromArray(G.transform.matrix),z.matrix.decompose(z.position,z.quaternion,z.scale),z.projectionMatrix.fromArray(G.projectionMatrix),z.projectionMatrixInverse.copy(z.projectionMatrix).invert(),z.viewport.set(R.x,R.y,R.width,R.height),re===0&&(y.matrix.copy(z.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),oe===!0&&y.cameras.push(z)}let fe=r.enabledFeatures;if(fe&&fe.includes("depth-sensing")&&r.depthUsage=="gpu-optimized"&&f){u=i.getBinding();let re=u.getDepthInformation(ee[0]);re&&re.isValid&&re.texture&&_.init(re,r.renderState)}if(fe&&fe.includes("camera-access")&&f){e.state.unbindTexture(),u=i.getBinding();for(let re=0;re<ee.length;re++){let G=ee[re].camera;if(G){let R=m[G];R||(R=new Ds,m[G]=R);let z=u.getCameraImage(G);R.sourceTexture=z}}}}for(let ee=0;ee<S.length;ee++){let oe=x[ee],fe=S[ee];oe!==null&&fe!==void 0&&fe.update(oe,Z,l||s)}$&&$(V,Z),Z.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:Z}),g=null}),this.setAnimationLoop=function(V){$=V},this.dispose=function(){}}},n1=new Be,rm=new Ve;function i1(n,e){function t(r,a){r.matrixAutoUpdate===!0&&r.updateMatrix(),a.value.copy(r.matrix)}function i(r,a){r.opacity.value=a.opacity,a.color&&r.diffuse.value.copy(a.color),a.emissive&&r.emissive.value.copy(a.emissive).multiplyScalar(a.emissiveIntensity),a.map&&(r.map.value=a.map,t(a.map,r.mapTransform)),a.alphaMap&&(r.alphaMap.value=a.alphaMap,t(a.alphaMap,r.alphaMapTransform)),a.bumpMap&&(r.bumpMap.value=a.bumpMap,t(a.bumpMap,r.bumpMapTransform),r.bumpScale.value=a.bumpScale,a.side===ln&&(r.bumpScale.value*=-1)),a.normalMap&&(r.normalMap.value=a.normalMap,t(a.normalMap,r.normalMapTransform),r.normalScale.value.copy(a.normalScale),a.side===ln&&r.normalScale.value.negate()),a.displacementMap&&(r.displacementMap.value=a.displacementMap,t(a.displacementMap,r.displacementMapTransform),r.displacementScale.value=a.displacementScale,r.displacementBias.value=a.displacementBias),a.emissiveMap&&(r.emissiveMap.value=a.emissiveMap,t(a.emissiveMap,r.emissiveMapTransform)),a.specularMap&&(r.specularMap.value=a.specularMap,t(a.specularMap,r.specularMapTransform)),a.alphaTest>0&&(r.alphaTest.value=a.alphaTest);let s=e.get(a),o=s.envMap,c=s.envMapRotation;o&&(r.envMap.value=o,r.envMapRotation.value.setFromMatrix4(n1.makeRotationFromEuler(c)).transpose(),o.isCubeTexture&&o.isRenderTargetTexture===!1&&r.envMapRotation.value.premultiply(rm),r.reflectivity.value=a.reflectivity,r.ior.value=a.ior,r.refractionRatio.value=a.refractionRatio),a.lightMap&&(r.lightMap.value=a.lightMap,r.lightMapIntensity.value=a.lightMapIntensity,t(a.lightMap,r.lightMapTransform)),a.aoMap&&(r.aoMap.value=a.aoMap,r.aoMapIntensity.value=a.aoMapIntensity,t(a.aoMap,r.aoMapTransform))}return{refreshFogUniforms:function(r,a){a.color.getRGB(r.fogColor.value,Pu(n)),a.isFog?(r.fogNear.value=a.near,r.fogFar.value=a.far):a.isFogExp2&&(r.fogDensity.value=a.density)},refreshMaterialUniforms:function(r,a,s,o,c){a.isNodeMaterial?a.uniformsNeedUpdate=!1:a.isMeshBasicMaterial?i(r,a):a.isMeshLambertMaterial?(i(r,a),a.envMap&&(r.envMapIntensity.value=a.envMapIntensity)):a.isMeshToonMaterial?(i(r,a),(function(l,h){h.gradientMap&&(l.gradientMap.value=h.gradientMap)})(r,a)):a.isMeshPhongMaterial?(i(r,a),(function(l,h){l.specular.value.copy(h.specular),l.shininess.value=Math.max(h.shininess,1e-4)})(r,a),a.envMap&&(r.envMapIntensity.value=a.envMapIntensity)):a.isMeshStandardMaterial?(i(r,a),(function(l,h){l.metalness.value=h.metalness,h.metalnessMap&&(l.metalnessMap.value=h.metalnessMap,t(h.metalnessMap,l.metalnessMapTransform)),l.roughness.value=h.roughness,h.roughnessMap&&(l.roughnessMap.value=h.roughnessMap,t(h.roughnessMap,l.roughnessMapTransform)),h.envMap&&(l.envMapIntensity.value=h.envMapIntensity)})(r,a),a.isMeshPhysicalMaterial&&(function(l,h,u){l.ior.value=h.ior,h.sheen>0&&(l.sheenColor.value.copy(h.sheenColor).multiplyScalar(h.sheen),l.sheenRoughness.value=h.sheenRoughness,h.sheenColorMap&&(l.sheenColorMap.value=h.sheenColorMap,t(h.sheenColorMap,l.sheenColorMapTransform)),h.sheenRoughnessMap&&(l.sheenRoughnessMap.value=h.sheenRoughnessMap,t(h.sheenRoughnessMap,l.sheenRoughnessMapTransform))),h.clearcoat>0&&(l.clearcoat.value=h.clearcoat,l.clearcoatRoughness.value=h.clearcoatRoughness,h.clearcoatMap&&(l.clearcoatMap.value=h.clearcoatMap,t(h.clearcoatMap,l.clearcoatMapTransform)),h.clearcoatRoughnessMap&&(l.clearcoatRoughnessMap.value=h.clearcoatRoughnessMap,t(h.clearcoatRoughnessMap,l.clearcoatRoughnessMapTransform)),h.clearcoatNormalMap&&(l.clearcoatNormalMap.value=h.clearcoatNormalMap,t(h.clearcoatNormalMap,l.clearcoatNormalMapTransform),l.clearcoatNormalScale.value.copy(h.clearcoatNormalScale),h.side===ln&&l.clearcoatNormalScale.value.negate())),h.dispersion>0&&(l.dispersion.value=h.dispersion),h.iridescence>0&&(l.iridescence.value=h.iridescence,l.iridescenceIOR.value=h.iridescenceIOR,l.iridescenceThicknessMinimum.value=h.iridescenceThicknessRange[0],l.iridescenceThicknessMaximum.value=h.iridescenceThicknessRange[1],h.iridescenceMap&&(l.iridescenceMap.value=h.iridescenceMap,t(h.iridescenceMap,l.iridescenceMapTransform)),h.iridescenceThicknessMap&&(l.iridescenceThicknessMap.value=h.iridescenceThicknessMap,t(h.iridescenceThicknessMap,l.iridescenceThicknessMapTransform))),h.transmission>0&&(l.transmission.value=h.transmission,l.transmissionSamplerMap.value=u.texture,l.transmissionSamplerSize.value.set(u.width,u.height),h.transmissionMap&&(l.transmissionMap.value=h.transmissionMap,t(h.transmissionMap,l.transmissionMapTransform)),l.thickness.value=h.thickness,h.thicknessMap&&(l.thicknessMap.value=h.thicknessMap,t(h.thicknessMap,l.thicknessMapTransform)),l.attenuationDistance.value=h.attenuationDistance,l.attenuationColor.value.copy(h.attenuationColor)),h.anisotropy>0&&(l.anisotropyVector.value.set(h.anisotropy*Math.cos(h.anisotropyRotation),h.anisotropy*Math.sin(h.anisotropyRotation)),h.anisotropyMap&&(l.anisotropyMap.value=h.anisotropyMap,t(h.anisotropyMap,l.anisotropyMapTransform))),l.specularIntensity.value=h.specularIntensity,l.specularColor.value.copy(h.specularColor),h.specularColorMap&&(l.specularColorMap.value=h.specularColorMap,t(h.specularColorMap,l.specularColorMapTransform)),h.specularIntensityMap&&(l.specularIntensityMap.value=h.specularIntensityMap,t(h.specularIntensityMap,l.specularIntensityMapTransform))})(r,a,c)):a.isMeshMatcapMaterial?(i(r,a),(function(l,h){h.matcap&&(l.matcap.value=h.matcap)})(r,a)):a.isMeshDepthMaterial?i(r,a):a.isMeshDistanceMaterial?(i(r,a),(function(l,h){let u=e.get(h).light;l.referencePosition.value.setFromMatrixPosition(u.matrixWorld),l.nearDistance.value=u.shadow.camera.near,l.farDistance.value=u.shadow.camera.far})(r,a)):a.isMeshNormalMaterial?i(r,a):a.isLineBasicMaterial?((function(l,h){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,h.map&&(l.map.value=h.map,t(h.map,l.mapTransform))})(r,a),a.isLineDashedMaterial&&(function(l,h){l.dashSize.value=h.dashSize,l.totalSize.value=h.dashSize+h.gapSize,l.scale.value=h.scale})(r,a)):a.isPointsMaterial?(function(l,h,u,p){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,l.size.value=h.size*u,l.scale.value=.5*p,h.map&&(l.map.value=h.map,t(h.map,l.uvTransform)),h.alphaMap&&(l.alphaMap.value=h.alphaMap,t(h.alphaMap,l.alphaMapTransform)),h.alphaTest>0&&(l.alphaTest.value=h.alphaTest)})(r,a,s,o):a.isSpriteMaterial?(function(l,h){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,l.rotation.value=h.rotation,h.map&&(l.map.value=h.map,t(h.map,l.mapTransform)),h.alphaMap&&(l.alphaMap.value=h.alphaMap,t(h.alphaMap,l.alphaMapTransform)),h.alphaTest>0&&(l.alphaTest.value=h.alphaTest)})(r,a):a.isShadowMaterial?(r.color.value.copy(a.color),r.opacity.value=a.opacity):a.isShaderMaterial&&(a.uniformsNeedUpdate=!1)}}}function r1(n,e,t,i){let r={},a={},s=[],o=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function c(p,d,g,f){if((function(_,m,v,M){let b=_.value,S=m+"_"+v;if(M[S]===void 0)return typeof b=="number"||typeof b=="boolean"?M[S]=b:ArrayBuffer.isView(b)?M[S]=b.slice():M[S]=b.clone(),!0;{let x=M[S];if(typeof b=="number"||typeof b=="boolean"){if(x!==b)return M[S]=b,!0}else{if(ArrayBuffer.isView(b))return!0;if(x.equals(b)===!1)return x.copy(b),!0}}return!1})(p,d,g,f)===!0){let _=p.__offset,m=p.value;if(Array.isArray(m)){let v=0;for(let M=0;M<m.length;M++){let b=m[M],S=h(b);l(b,p.__data,v),typeof b=="number"||typeof b=="boolean"||b.isMatrix3||ArrayBuffer.isView(b)||(v+=S.storage/Float32Array.BYTES_PER_ELEMENT)}}else l(m,p.__data,0);n.bufferSubData(n.UNIFORM_BUFFER,_,p.__data)}}function l(p,d,g){typeof p=="number"||typeof p=="boolean"?d[0]=p:p.isMatrix3?(d[0]=p.elements[0],d[1]=p.elements[1],d[2]=p.elements[2],d[3]=0,d[4]=p.elements[3],d[5]=p.elements[4],d[6]=p.elements[5],d[7]=0,d[8]=p.elements[6],d[9]=p.elements[7],d[10]=p.elements[8],d[11]=0):ArrayBuffer.isView(p)?d.set(new p.constructor(p.buffer,p.byteOffset,d.length)):p.toArray(d,g)}function h(p){let d={boundary:0,storage:0};return typeof p=="number"||typeof p=="boolean"?(d.boundary=4,d.storage=4):p.isVector2?(d.boundary=8,d.storage=8):p.isVector3||p.isColor?(d.boundary=16,d.storage=12):p.isVector4?(d.boundary=16,d.storage=16):p.isMatrix3?(d.boundary=48,d.storage=48):p.isMatrix4?(d.boundary=64,d.storage=64):p.isTexture?De("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(p)?(d.boundary=16,d.storage=p.byteLength):De("WebGLRenderer: Unsupported uniform value type.",p),d}function u(p){let d=p.target;d.removeEventListener("dispose",u);let g=s.indexOf(d.__bindingPointIndex);s.splice(g,1),n.deleteBuffer(r[d.id]),delete r[d.id],delete a[d.id]}return{bind:function(p,d){let g=d.program;i.uniformBlockBinding(p,g)},update:function(p,d){let g=r[p.id];g===void 0&&((function(m){let v=m.uniforms,M=0,b=16;for(let x=0,T=v.length;x<T;x++){let L=Array.isArray(v[x])?v[x]:[v[x]];for(let P=0,E=L.length;P<E;P++){let B=L[P],y=Array.isArray(B.value)?B.value:[B.value];for(let U=0,D=y.length;U<D;U++){let C=h(y[U]),I=M%b,N=I%C.boundary,X=I+N;M+=N,X!==0&&b-X<C.storage&&(M+=b-X),B.__data=new Float32Array(C.storage/Float32Array.BYTES_PER_ELEMENT),B.__offset=M,M+=C.storage}}}let S=M%b;S>0&&(M+=b-S),m.__size=M,m.__cache={}})(p),g=(function(m){let v=(function(){for(let x=0;x<o;x++)if(s.indexOf(x)===-1)return s.push(x),x;return Ue("WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0})();m.__bindingPointIndex=v;let M=n.createBuffer(),b=m.__size,S=m.usage;return n.bindBuffer(n.UNIFORM_BUFFER,M),n.bufferData(n.UNIFORM_BUFFER,b,S),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,v,M),M})(p),r[p.id]=g,p.addEventListener("dispose",u));let f=d.program;i.updateUBOMapping(p,f);let _=e.render.frame;a[p.id]!==_&&((function(m){let v=r[m.id],M=m.uniforms,b=m.__cache;n.bindBuffer(n.UNIFORM_BUFFER,v);for(let S=0,x=M.length;S<x;S++){let T=M[S];if(Array.isArray(T))for(let L=0,P=T.length;L<P;L++)c(T[L],S,L,b);else c(T,S,0,b)}n.bindBuffer(n.UNIFORM_BUFFER,null)})(p),a[p.id]=_)},dispose:function(){for(let p in r)n.deleteBuffer(r[p]);s=[],r={},a={}}}}rm.set(-1,0,0,0,1,0,0,0,1);var a1=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),wi=null,Qs=class{constructor(e={}){let{canvas:t=_f(),context:i=null,depth:r=!0,stencil:a=!1,alpha:s=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:p=!1,outputBufferType:d=Ln}=e,g;if(this.isWebGLRenderer=!0,i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=i.getContextAttributes().alpha}else g=s;let f=d,_=new Set([$h,Yh,zl]),m=new Set([Ln,Yi,Va,Wa,Bl,kl]),v=new Uint32Array(4),M=new Int32Array(4),b=new k,S=null,x=null,T=[],L=[],P=null;this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=ii,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let E=this,B=!1,y=null,U=null,D=null,C=null;this._outputColorSpace=sn;let I=0,N=0,X=null,J=-1,W=null,$=new ft,H=new ft,V=null,Z=new we(0),ee=0,oe=t.width,fe=t.height,re=1,G=null,R=null,z=new ft(0,0,oe,fe),Y=new ft(0,0,oe,fe),A=!1,j=new Vi,q=!1,O=!1,te=new Be,ae=new k,se=new ft,pe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Ee=!1;function Te(){return X===null?re:1}let xe,Ne,ue,ge,me,be,vt,ct,It,fn,Ie,dt,Je,Zt,yt,Gt,At,Un,Xn,Cr,di,tr,yo,Q=i;function Bd(F,ne){return t.getContext(F,ne)}try{let F={alpha:!0,depth:r,stencil:a,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"185"}`),t.addEventListener("webglcontextlost",zd,!1),t.addEventListener("webglcontextrestored",Gd,!1),t.addEventListener("webglcontextcreationerror",Hd,!1),Q===null){let ne="webgl2";if(Q=Bd(ne,F),Q===null)throw Bd(ne)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}}catch(F){throw Ue("WebGLRenderer: "+F.message),F}function kd(){xe=new L0(Q),xe.init(),di=new t1(Q,xe),Ne=new C0(Q,xe,e,di),ue=new Qv(Q,xe),Ne.reversedDepthBuffer&&p&&ue.buffers.depth.setReversed(!0),U=Q.createFramebuffer(),D=Q.createFramebuffer(),C=Q.createFramebuffer(),ge=new U0(Q),me=new Hv,be=new e1(Q,xe,ue,me,Ne,di,ge),vt=new I0(E),ct=new S0(Q),tr=new T0(Q,ct),It=new D0(Q,ct,ge,tr),fn=new F0(Q,It,ct,tr,ge),Un=new O0(Q,Ne,be),yt=new R0(me),Ie=new Gv(E,vt,xe,Ne,tr,yt),dt=new i1(E,me),Je=new Wv,Zt=new $v(xe),At=new E0(E,vt,ue,fn,g,c),Gt=new Kv(E,fn,Ne),yo=new r1(Q,ge,Ne,ue),Xn=new A0(Q,xe,ge),Cr=new N0(Q,xe,ge),ge.programs=Ie.programs,E.capabilities=Ne,E.extensions=xe,E.properties=me,E.renderLists=Je,E.shadowMap=Gt,E.state=ue,E.info=ge}kd(),f!==Ln&&(P=new k0(f,t.width,t.height,o,r,a));let Ft=new Ku(E,Q);function zd(F){F.preventDefault(),Cu("WebGLRenderer: Context Lost."),B=!0}function Gd(){Cu("WebGLRenderer: Context Restored."),B=!1;let F=ge.autoReset,ne=Gt.enabled,le=Gt.autoUpdate,he=Gt.needsUpdate,ce=Gt.type;kd(),ge.autoReset=F,Gt.enabled=ne,Gt.autoUpdate=le,Gt.needsUpdate=he,Gt.type=ce}function Hd(F){Ue("WebGLRenderer: A WebGL context could not be created. Reason: ",F.statusMessage)}function Vd(F){let ne=F.target;ne.removeEventListener("dispose",Vd),(function(le){(function(he){let ce=me.get(he).programs;ce!==void 0&&(ce.forEach(function(ve){Ie.releaseProgram(ve)}),he.isShaderMaterial&&Ie.releaseShaderCache(he))})(le),me.remove(le)})(ne)}function Wd(F,ne,le){F.transparent===!0&&F.side===Mi&&F.forceSinglePass===!1?(F.side=ln,F.needsUpdate=!0,_o(F,ne,le),F.side=ka,F.needsUpdate=!0,_o(F,ne,le),F.side=Mi):_o(F,ne,le)}this.xr=Ft,this.getContext=function(){return Q},this.getContextAttributes=function(){return Q.getContextAttributes()},this.forceContextLoss=function(){let F=xe.get("WEBGL_lose_context");F&&F.loseContext()},this.forceContextRestore=function(){let F=xe.get("WEBGL_lose_context");F&&F.restoreContext()},this.getPixelRatio=function(){return re},this.setPixelRatio=function(F){F!==void 0&&(re=F,this.setSize(oe,fe,!1))},this.getSize=function(F){return F.set(oe,fe)},this.setSize=function(F,ne,le=!0){Ft.isPresenting?De("WebGLRenderer: Can't change size while VR device is presenting."):(oe=F,fe=ne,t.width=Math.floor(F*re),t.height=Math.floor(ne*re),le===!0&&(t.style.width=F+"px",t.style.height=ne+"px"),P!==null&&P.setSize(t.width,t.height),this.setViewport(0,0,F,ne))},this.getDrawingBufferSize=function(F){return F.set(oe*re,fe*re).floor()},this.setDrawingBufferSize=function(F,ne,le){oe=F,fe=ne,re=le,t.width=Math.floor(F*le),t.height=Math.floor(ne*le),this.setViewport(0,0,F,ne)},this.setEffects=function(F){if(f!==Ln){if(F){for(let ne=0;ne<F.length;ne++)if(F[ne].isOutputPass===!0){De("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}P.setEffects(F||[])}else Ue("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.")},this.getCurrentViewport=function(F){return F.copy($)},this.getViewport=function(F){return F.copy(z)},this.setViewport=function(F,ne,le,he){F.isVector4?z.set(F.x,F.y,F.z,F.w):z.set(F,ne,le,he),ue.viewport($.copy(z).multiplyScalar(re).round())},this.getScissor=function(F){return F.copy(Y)},this.setScissor=function(F,ne,le,he){F.isVector4?Y.set(F.x,F.y,F.z,F.w):Y.set(F,ne,le,he),ue.scissor(H.copy(Y).multiplyScalar(re).round())},this.getScissorTest=function(){return A},this.setScissorTest=function(F){ue.setScissorTest(A=F)},this.setOpaqueSort=function(F){G=F},this.setTransparentSort=function(F){R=F},this.getClearColor=function(F){return F.copy(At.getClearColor())},this.setClearColor=function(){At.setClearColor(...arguments)},this.getClearAlpha=function(){return At.getClearAlpha()},this.setClearAlpha=function(){At.setClearAlpha(...arguments)},this.clear=function(F=!0,ne=!0,le=!0){let he=0;if(F){let ce=!1;if(X!==null){let ve=X.texture.format;ce=_.has(ve)}if(ce){let ve=X.texture.type,_e=m.has(ve),Ae=At.getClearColor(),Ce=At.getClearAlpha(),ze=Ae.r,it=Ae.g,rt=Ae.b;_e?(v[0]=ze,v[1]=it,v[2]=rt,v[3]=Ce,Q.clearBufferuiv(Q.COLOR,0,v)):(M[0]=ze,M[1]=it,M[2]=rt,M[3]=Ce,Q.clearBufferiv(Q.COLOR,0,M))}else he|=Q.COLOR_BUFFER_BIT}ne&&(he|=Q.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),le&&(he|=Q.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),he!==0&&Q.clear(he)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(F){F.setRenderer(this),y=F},this.dispose=function(){t.removeEventListener("webglcontextlost",zd,!1),t.removeEventListener("webglcontextrestored",Gd,!1),t.removeEventListener("webglcontextcreationerror",Hd,!1),At.dispose(),Je.dispose(),Zt.dispose(),me.dispose(),vt.dispose(),fn.dispose(),tr.dispose(),yo.dispose(),Ie.dispose(),Ft.dispose(),Ft.removeEventListener("sessionstart",Xd),Ft.removeEventListener("sessionend",qd),Rr.stop()},this.renderBufferDirect=function(F,ne,le,he,ce,ve){ne===null&&(ne=pe);let _e=ce.isMesh&&ce.matrixWorld.determinantAffine()<0,Ae=(function(tt,St,Jt,Ge,Xe){St.isScene!==!0&&(St=pe),be.resetTextureUnits();let qn=St.fog,Dc=Ge.isMeshStandardMaterial||Ge.isMeshLambertMaterial||Ge.isMeshPhongMaterial?St.environment:null,Mo=X===null?E.outputColorSpace:X.isXRRenderTarget===!0?X.texture.colorSpace:nt.workingColorSpace,us=Ge.isMeshStandardMaterial||Ge.isMeshLambertMaterial&&!Ge.envMap||Ge.isMeshPhongMaterial&&!Ge.envMap,pi=vt.get(Ge.envMap||Dc,us),la=Ge.vertexColors===!0&&!!Jt.attributes.color&&Jt.attributes.color.itemSize===4,Di=!!Jt.attributes.tangent&&(!!Ge.normalMap||Ge.anisotropy>0),Nc=!!Jt.morphAttributes.position,ca=!!Jt.morphAttributes.normal,Bg=!!Jt.morphAttributes.color,Kd=ii;Ge.toneMapped&&(X!==null&&X.isXRRenderTarget!==!0||(Kd=E.toneMapping));let Qd=Jt.morphAttributes.position||Jt.morphAttributes.normal||Jt.morphAttributes.color,kg=Qd!==void 0?Qd.length:0,He=me.get(Ge),Pr=x.state.lights;if(q===!0&&(O===!0||tt!==W)){let kt=tt===W&&Ge.id===J;yt.setState(Ge,tt,kt)}let jn=!1;Ge.version===He.__version?He.needsLights&&He.lightsStateVersion!==Pr.state.version||He.outputColorSpace!==Mo||Xe.isBatchedMesh&&He.batching===!1?jn=!0:Xe.isBatchedMesh||He.batching!==!0?Xe.isBatchedMesh&&He.batchingColor===!0&&Xe.colorTexture===null||Xe.isBatchedMesh&&He.batchingColor===!1&&Xe.colorTexture!==null||Xe.isInstancedMesh&&He.instancing===!1?jn=!0:Xe.isInstancedMesh||He.instancing!==!0?Xe.isSkinnedMesh&&He.skinning===!1?jn=!0:Xe.isSkinnedMesh||He.skinning!==!0?Xe.isInstancedMesh&&He.instancingColor===!0&&Xe.instanceColor===null||Xe.isInstancedMesh&&He.instancingColor===!1&&Xe.instanceColor!==null||Xe.isInstancedMesh&&He.instancingMorph===!0&&Xe.morphTexture===null||Xe.isInstancedMesh&&He.instancingMorph===!1&&Xe.morphTexture!==null||He.envMap!==pi||Ge.fog===!0&&He.fog!==qn?jn=!0:He.numClippingPlanes===void 0||He.numClippingPlanes===yt.numPlanes&&He.numIntersection===yt.numIntersection?(He.vertexAlphas!==la||He.vertexTangents!==Di||He.morphTargets!==Nc||He.morphNormals!==ca||He.morphColors!==Bg||He.toneMapping!==Kd||He.morphTargetsCount!==kg||!!He.lightProbeGrid!=x.state.lightProbeGridArray.length>0)&&(jn=!0):jn=!0:jn=!0:jn=!0:jn=!0:(jn=!0,He.__version=Ge.version);let nr=He.currentProgram;jn===!0&&(nr=_o(Ge,St,Xe),y&&Ge.isNodeMaterial&&y.onUpdateProgram(Ge,nr,He));let ep=!1,ha=!1,Uc=!1,wt=nr.getUniforms(),On=He.uniforms;if(ue.useProgram(nr.program)&&(ep=!0,ha=!0,Uc=!0),Ge.id!==J&&(J=Ge.id,ha=!0),He.needsLights){let kt=(function(mi,Fc){if(mi.length===0)return null;if(mi.length===1)return mi[0].texture!==null?mi[0]:null;b.setFromMatrixPosition(Fc.matrixWorld);for(let ua=0,zg=mi.length;ua<zg;ua++){let Bc=mi[ua];if(Bc.texture!==null&&Bc.boundingBox.containsPoint(b))return Bc}return null})(x.state.lightProbeGridArray,Xe);He.lightProbeGrid!==kt&&(He.lightProbeGrid=kt,ha=!0)}if(ep||W!==tt){ue.buffers.depth.getReversed()&&tt.reversedDepth!==!0&&(tt._reversedDepth=!0,tt.updateProjectionMatrix()),wt.setValue(Q,"projectionMatrix",tt.projectionMatrix),wt.setValue(Q,"viewMatrix",tt.matrixWorldInverse);let kt=wt.map.cameraPosition;kt!==void 0&&kt.setValue(Q,ae.setFromMatrixPosition(tt.matrixWorld)),Ne.logarithmicDepthBuffer&&wt.setValue(Q,"logDepthBufFC",2/(Math.log(tt.far+1)/Math.LN2)),(Ge.isMeshPhongMaterial||Ge.isMeshToonMaterial||Ge.isMeshLambertMaterial||Ge.isMeshBasicMaterial||Ge.isMeshStandardMaterial||Ge.isShaderMaterial)&&wt.setValue(Q,"isOrthographic",tt.isOrthographicCamera===!0),W!==tt&&(W=tt,ha=!0,Uc=!0)}if(He.needsLights&&(Pr.state.directionalShadowMap.length>0&&wt.setValue(Q,"directionalShadowMap",Pr.state.directionalShadowMap,be),Pr.state.spotShadowMap.length>0&&wt.setValue(Q,"spotShadowMap",Pr.state.spotShadowMap,be),Pr.state.pointShadowMap.length>0&&wt.setValue(Q,"pointShadowMap",Pr.state.pointShadowMap,be)),Xe.isSkinnedMesh){wt.setOptional(Q,Xe,"bindMatrix"),wt.setOptional(Q,Xe,"bindMatrixInverse");let kt=Xe.skeleton;kt&&(kt.boneTexture===null&&kt.computeBoneTexture(),wt.setValue(Q,"boneTexture",kt.boneTexture,be))}Xe.isBatchedMesh&&(wt.setOptional(Q,Xe,"batchingTexture"),wt.setValue(Q,"batchingTexture",Xe._matricesTexture,be),wt.setOptional(Q,Xe,"batchingIdTexture"),wt.setValue(Q,"batchingIdTexture",Xe._indirectTexture,be),wt.setOptional(Q,Xe,"batchingColorTexture"),Xe._colorsTexture!==null&&wt.setValue(Q,"batchingColorTexture",Xe._colorsTexture,be));let Oc=Jt.morphAttributes;if(Oc.position===void 0&&Oc.normal===void 0&&Oc.color===void 0||Un.update(Xe,Jt,nr),(ha||He.receiveShadow!==Xe.receiveShadow)&&(He.receiveShadow=Xe.receiveShadow,wt.setValue(Q,"receiveShadow",Xe.receiveShadow)),(Ge.isMeshStandardMaterial||Ge.isMeshLambertMaterial||Ge.isMeshPhongMaterial)&&Ge.envMap===null&&St.environment!==null&&(On.envMapIntensity.value=St.environmentIntensity),On.dfgLUT!==void 0&&(On.dfgLUT.value=(wi===null&&(wi=new Qn(a1,16,16,Yr,Si),wi.name="DFG_LUT",wi.minFilter=Ct,wi.magFilter=Ct,wi.wrapS=ur,wi.wrapT=ur,wi.generateMipmaps=!1,wi.needsUpdate=!0),wi)),ha){if(wt.setValue(Q,"toneMappingExposure",E.toneMappingExposure),He.needsLights&&(Yn=Uc,(fi=On).ambientLightColor.needsUpdate=Yn,fi.lightProbe.needsUpdate=Yn,fi.directionalLights.needsUpdate=Yn,fi.directionalLightShadows.needsUpdate=Yn,fi.pointLights.needsUpdate=Yn,fi.pointLightShadows.needsUpdate=Yn,fi.spotLights.needsUpdate=Yn,fi.spotLightShadows.needsUpdate=Yn,fi.rectAreaLights.needsUpdate=Yn,fi.hemisphereLights.needsUpdate=Yn),qn&&Ge.fog===!0&&dt.refreshFogUniforms(On,qn),dt.refreshMaterialUniforms(On,Ge,re,fe,x.state.transmissionRenderTarget[tt.id]),He.needsLights&&He.lightProbeGrid){let kt=He.lightProbeGrid;On.probesSH.value=kt.texture,On.probesMin.value.copy(kt.boundingBox.min),On.probesMax.value.copy(kt.boundingBox.max),On.probesResolution.value.copy(kt.resolution)}Ya.upload(Q,Zd(He),On,be)}var fi,Yn;if(Ge.isShaderMaterial&&Ge.uniformsNeedUpdate===!0&&(Ya.upload(Q,Zd(He),On,be),Ge.uniformsNeedUpdate=!1),Ge.isSpriteMaterial&&wt.setValue(Q,"center",Xe.center),wt.setValue(Q,"modelViewMatrix",Xe.modelViewMatrix),wt.setValue(Q,"normalMatrix",Xe.normalMatrix),wt.setValue(Q,"modelMatrix",Xe.matrixWorld),Ge.uniformsGroups!==void 0){let kt=Ge.uniformsGroups;for(let mi=0,Fc=kt.length;mi<Fc;mi++){let ua=kt[mi];yo.update(ua,nr),yo.bind(ua,nr)}}return nr})(F,ne,le,he,ce);ue.setMaterial(he,_e);let Ce=le.index,ze=1;if(he.wireframe===!0){if(Ce=It.getWireframeAttribute(le),Ce===void 0)return;ze=2}let it=le.drawRange,rt=le.attributes.position,Fe=it.start*ze,ot=(it.start+it.count)*ze;ve!==null&&(Fe=Math.max(Fe,ve.start*ze),ot=Math.min(ot,(ve.start+ve.count)*ze)),Ce!==null?(Fe=Math.max(Fe,0),ot=Math.min(ot,Ce.count)):rt!=null&&(Fe=Math.max(Fe,0),ot=Math.min(ot,rt.count));let Ht=ot-Fe;if(Ht<0||Ht===1/0)return;let Bt;tr.setup(ce,he,Ae,le,Ce);let bt=Xn;if(Ce!==null&&(Bt=ct.get(Ce),bt=Cr,bt.setIndex(Bt)),ce.isMesh)he.wireframe===!0?(ue.setLineWidth(he.wireframeLinewidth*Te()),bt.setMode(Q.LINES)):bt.setMode(Q.TRIANGLES);else if(ce.isLine){let tt=he.linewidth;tt===void 0&&(tt=1),ue.setLineWidth(tt*Te()),ce.isLineSegments?bt.setMode(Q.LINES):ce.isLineLoop?bt.setMode(Q.LINE_LOOP):bt.setMode(Q.LINE_STRIP)}else ce.isPoints?bt.setMode(Q.POINTS):ce.isSprite&&bt.setMode(Q.TRIANGLES);if(ce.isBatchedMesh)if(xe.get("WEBGL_multi_draw"))bt.renderMultiDraw(ce._multiDrawStarts,ce._multiDrawCounts,ce._multiDrawCount);else{let tt=ce._multiDrawStarts,St=ce._multiDrawCounts,Jt=ce._multiDrawCount,Ge=Ce?ct.get(Ce).bytesPerElement:1,Xe=me.get(he).currentProgram.getUniforms();for(let qn=0;qn<Jt;qn++)Xe.setValue(Q,"_gl_DrawID",qn),bt.render(tt[qn]/Ge,St[qn])}else if(ce.isInstancedMesh)bt.renderInstances(Fe,Ht,ce.count);else if(le.isInstancedBufferGeometry){let tt=le._maxInstanceCount!==void 0?le._maxInstanceCount:1/0,St=Math.min(le.instanceCount,tt);bt.renderInstances(Fe,Ht,St)}else bt.render(Fe,Ht)},this.compile=function(F,ne,le=null){le===null&&(le=F),x=Zt.get(le),x.init(ne),L.push(x),le.traverseVisible(function(ce){ce.isLight&&ce.layers.test(ne.layers)&&(x.pushLight(ce),ce.castShadow&&x.pushShadow(ce))}),F!==le&&F.traverseVisible(function(ce){ce.isLight&&ce.layers.test(ne.layers)&&(x.pushLight(ce),ce.castShadow&&x.pushShadow(ce))}),x.setupLights();let he=new Set;return F.traverse(function(ce){if(!(ce.isMesh||ce.isPoints||ce.isLine||ce.isSprite))return;let ve=ce.material;if(ve)if(Array.isArray(ve))for(let _e=0;_e<ve.length;_e++){let Ae=ve[_e];Wd(Ae,le,ce),he.add(Ae)}else Wd(ve,le,ce),he.add(ve)}),x=L.pop(),he},this.compileAsync=function(F,ne,le=null){let he=this.compile(F,ne,le);return new Promise(ce=>{function ve(){he.forEach(function(_e){me.get(_e).currentProgram.isReady()&&he.delete(_e)}),he.size!==0?setTimeout(ve,10):ce(F)}xe.get("KHR_parallel_shader_compile")!==null?ve():setTimeout(ve,10)})};let Ic=null;function Xd(){Rr.stop()}function qd(){Rr.start()}let Rr=new Kf;function Lc(F,ne,le,he){if(F.visible===!1)return;if(F.layers.test(ne.layers)){if(F.isGroup)le=F.renderOrder;else if(F.isLOD)F.autoUpdate===!0&&F.update(ne);else if(F.isLightProbeGrid)x.pushLightProbeGrid(F);else if(F.isLight)x.pushLight(F),F.castShadow&&x.pushShadow(F);else if(F.isSprite){if(!F.frustumCulled||j.intersectsSprite(F)){he&&se.setFromMatrixPosition(F.matrixWorld).applyMatrix4(te);let ve=fn.update(F),_e=F.material;_e.visible&&S.push(F,ve,_e,le,se.z,null)}}else if((F.isMesh||F.isLine||F.isPoints)&&(!F.frustumCulled||j.intersectsObject(F))){let ve=fn.update(F),_e=F.material;if(he&&(F.boundingSphere!==void 0?(F.boundingSphere===null&&F.computeBoundingSphere(),se.copy(F.boundingSphere.center)):(ve.boundingSphere===null&&ve.computeBoundingSphere(),se.copy(ve.boundingSphere.center)),se.applyMatrix4(F.matrixWorld).applyMatrix4(te)),Array.isArray(_e)){let Ae=ve.groups;for(let Ce=0,ze=Ae.length;Ce<ze;Ce++){let it=Ae[Ce],rt=_e[it.materialIndex];rt&&rt.visible&&S.push(F,ve,rt,le,se.z,it)}}else _e.visible&&S.push(F,ve,_e,le,se.z,null)}}let ce=F.children;for(let ve=0,_e=ce.length;ve<_e;ve++)Lc(ce[ve],ne,le,he)}function jd(F,ne,le,he){let{opaque:ce,transmissive:ve,transparent:_e}=F;x.setupLightsView(le),q===!0&&yt.setGlobalState(E.clippingPlanes,le),he&&ue.viewport($.copy(he)),ce.length>0&&xo(ce,ne,le),ve.length>0&&xo(ve,ne,le),_e.length>0&&xo(_e,ne,le),ue.buffers.depth.setTest(!0),ue.buffers.depth.setMask(!0),ue.buffers.color.setMask(!0),ue.setPolygonOffset(!1)}function Yd(F,ne,le,he){if((le.isScene===!0?le.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[he.id]===void 0){let rt=xe.has("EXT_color_buffer_half_float")||xe.has("EXT_color_buffer_float");x.state.transmissionRenderTarget[he.id]=new Rn(1,1,{generateMipmaps:!0,type:rt?Si:Ln,minFilter:ri,samples:Math.max(4,Ne.samples),stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:nt.workingColorSpace})}let ce=x.state.transmissionRenderTarget[he.id],ve=he.viewport||$;ce.setSize(ve.z*E.transmissionResolutionScale,ve.w*E.transmissionResolutionScale);let _e=E.getRenderTarget(),Ae=E.getActiveCubeFace(),Ce=E.getActiveMipmapLevel();E.setRenderTarget(ce),E.getClearColor(Z),ee=E.getClearAlpha(),ee<1&&E.setClearColor(16777215,.5),E.clear(),Ee&&At.render(le);let ze=E.toneMapping;E.toneMapping=ii;let it=he.viewport;if(he.viewport!==void 0&&(he.viewport=void 0),x.setupLightsView(he),q===!0&&yt.setGlobalState(E.clippingPlanes,he),xo(F,le,he),be.updateMultisampleRenderTarget(ce),be.updateRenderTargetMipmap(ce),xe.has("WEBGL_multisampled_render_to_texture")===!1){let rt=!1;for(let Fe=0,ot=ne.length;Fe<ot;Fe++){let Ht=ne[Fe],{object:Bt,geometry:bt,material:tt,group:St}=Ht;if(tt.side===Mi&&Bt.layers.test(he.layers)){let Jt=tt.side;tt.side=ln,tt.needsUpdate=!0,$d(Bt,le,he,bt,tt,St),tt.side=Jt,tt.needsUpdate=!0,rt=!0}}rt===!0&&(be.updateMultisampleRenderTarget(ce),be.updateRenderTargetMipmap(ce))}E.setRenderTarget(_e,Ae,Ce),E.setClearColor(Z,ee),it!==void 0&&(he.viewport=it),E.toneMapping=ze}function xo(F,ne,le){let he=ne.isScene===!0?ne.overrideMaterial:null;for(let ce=0,ve=F.length;ce<ve;ce++){let _e=F[ce],{object:Ae,geometry:Ce,group:ze}=_e,it=_e.material;it.allowOverride===!0&&he!==null&&(it=he),Ae.layers.test(le.layers)&&$d(Ae,ne,le,Ce,it,ze)}}function $d(F,ne,le,he,ce,ve){F.onBeforeRender(E,ne,le,he,ce,ve),F.modelViewMatrix.multiplyMatrices(le.matrixWorldInverse,F.matrixWorld),F.normalMatrix.getNormalMatrix(F.modelViewMatrix),ce.onBeforeRender(E,ne,le,he,F,ve),ce.transparent===!0&&ce.side===Mi&&ce.forceSinglePass===!1?(ce.side=ln,ce.needsUpdate=!0,E.renderBufferDirect(le,ne,he,ce,F,ve),ce.side=ka,ce.needsUpdate=!0,E.renderBufferDirect(le,ne,he,ce,F,ve),ce.side=Mi):E.renderBufferDirect(le,ne,he,ce,F,ve),F.onAfterRender(E,ne,le,he,ce,ve)}function _o(F,ne,le){ne.isScene!==!0&&(ne=pe);let he=me.get(F),ce=x.state.lights,ve=x.state.shadowsArray,_e=ce.state.version,Ae=Ie.getParameters(F,ce.state,ve,ne,le,x.state.lightProbeGridArray),Ce=Ie.getProgramCacheKey(Ae),ze=he.programs;he.environment=F.isMeshStandardMaterial||F.isMeshLambertMaterial||F.isMeshPhongMaterial?ne.environment:null,he.fog=ne.fog;let it=F.isMeshStandardMaterial||F.isMeshLambertMaterial&&!F.envMap||F.isMeshPhongMaterial&&!F.envMap;he.envMap=vt.get(F.envMap||he.environment,it),he.envMapRotation=he.environment!==null&&F.envMap===null?ne.environmentRotation:F.envMapRotation,ze===void 0&&(F.addEventListener("dispose",Vd),ze=new Map,he.programs=ze);let rt=ze.get(Ce);if(rt!==void 0){if(he.currentProgram===rt&&he.lightsStateVersion===_e)return Jd(F,Ae),rt}else Ae.uniforms=Ie.getUniforms(F),y!==null&&F.isNodeMaterial&&y.build(F,le,Ae),F.onBeforeCompile(Ae,E),rt=Ie.acquireProgram(Ae,Ce),ze.set(Ce,rt),he.uniforms=Ae.uniforms;let Fe=he.uniforms;return(F.isShaderMaterial||F.isRawShaderMaterial)&&F.clipping!==!0||(Fe.clippingPlanes=yt.uniform),Jd(F,Ae),he.needsLights=(function(ot){return ot.isMeshLambertMaterial||ot.isMeshToonMaterial||ot.isMeshPhongMaterial||ot.isMeshStandardMaterial||ot.isShadowMaterial||ot.isShaderMaterial&&ot.lights===!0})(F),he.lightsStateVersion=_e,he.needsLights&&(Fe.ambientLightColor.value=ce.state.ambient,Fe.lightProbe.value=ce.state.probe,Fe.directionalLights.value=ce.state.directional,Fe.directionalLightShadows.value=ce.state.directionalShadow,Fe.spotLights.value=ce.state.spot,Fe.spotLightShadows.value=ce.state.spotShadow,Fe.rectAreaLights.value=ce.state.rectArea,Fe.ltc_1.value=ce.state.rectAreaLTC1,Fe.ltc_2.value=ce.state.rectAreaLTC2,Fe.pointLights.value=ce.state.point,Fe.pointLightShadows.value=ce.state.pointShadow,Fe.hemisphereLights.value=ce.state.hemi,Fe.directionalShadowMatrix.value=ce.state.directionalShadowMatrix,Fe.spotLightMatrix.value=ce.state.spotLightMatrix,Fe.spotLightMap.value=ce.state.spotLightMap,Fe.pointShadowMatrix.value=ce.state.pointShadowMatrix),he.lightProbeGrid=x.state.lightProbeGridArray.length>0,he.currentProgram=rt,he.uniformsList=null,rt}function Zd(F){if(F.uniformsList===null){let ne=F.currentProgram.getUniforms();F.uniformsList=Ya.seqWithValue(ne.seq,F.uniforms)}return F.uniformsList}function Jd(F,ne){let le=me.get(F);le.outputColorSpace=ne.outputColorSpace,le.batching=ne.batching,le.batchingColor=ne.batchingColor,le.instancing=ne.instancing,le.instancingColor=ne.instancingColor,le.instancingMorph=ne.instancingMorph,le.skinning=ne.skinning,le.morphTargets=ne.morphTargets,le.morphNormals=ne.morphNormals,le.morphColors=ne.morphColors,le.morphTargetsCount=ne.morphTargetsCount,le.numClippingPlanes=ne.numClippingPlanes,le.numIntersection=ne.numClipIntersection,le.vertexAlphas=ne.vertexAlphas,le.vertexTangents=ne.vertexTangents,le.toneMapping=ne.toneMapping}Rr.setAnimationLoop(function(F){Ic&&Ic(F)}),typeof self<"u"&&Rr.setContext(self),this.setAnimationLoop=function(F){Ic=F,Ft.setAnimationLoop(F),F===null?Rr.stop():Rr.start()},Ft.addEventListener("sessionstart",Xd),Ft.addEventListener("sessionend",qd),this.render=function(F,ne){if(ne!==void 0&&ne.isCamera!==!0)return void Ue("WebGLRenderer.render: camera is not an instance of THREE.Camera.");if(B===!0)return;y!==null&&y.renderStart(F,ne);let le=Ft.enabled===!0&&Ft.isPresenting===!0,he=P!==null&&(X===null||le)&&P.begin(E,X);if(F.matrixWorldAutoUpdate===!0&&F.updateMatrixWorld(),ne.parent===null&&ne.matrixWorldAutoUpdate===!0&&ne.updateMatrixWorld(),Ft.enabled!==!0||Ft.isPresenting!==!0||P!==null&&P.isCompositing()!==!1||(Ft.cameraAutoUpdate===!0&&Ft.updateCamera(ne),ne=Ft.getCamera()),F.isScene===!0&&F.onBeforeRender(E,F,ne,X),x=Zt.get(F,L.length),x.init(ne),x.state.textureUnits=be.getTextureUnits(),L.push(x),te.multiplyMatrices(ne.projectionMatrix,ne.matrixWorldInverse),j.setFromProjectionMatrix(te,Gi,ne.reversedDepth),O=this.localClippingEnabled,q=yt.init(this.clippingPlanes,O),S=Je.get(F,T.length),S.init(),T.push(S),Ft.enabled===!0&&Ft.isPresenting===!0){let ve=E.xr.getDepthSensingMesh();ve!==null&&Lc(ve,ne,-1/0,E.sortObjects)}Lc(F,ne,0,E.sortObjects),S.finish(),E.sortObjects===!0&&S.sort(G,R,ne.reversedDepth),Ee=Ft.enabled===!1||Ft.isPresenting===!1||Ft.hasDepthSensing()===!1,Ee&&At.addToRenderList(S,F),this.info.render.frame++,this.info.autoReset===!0&&this.info.reset(),q===!0&&yt.beginShadows();let ce=x.state.shadowsArray;if(Gt.render(ce,F,ne),q===!0&&yt.endShadows(),(he&&P.hasRenderPass())===!1){let ve=S.opaque,_e=S.transmissive;if(x.setupLights(),ne.isArrayCamera){let Ae=ne.cameras;if(_e.length>0)for(let Ce=0,ze=Ae.length;Ce<ze;Ce++)Yd(ve,_e,F,Ae[Ce]);Ee&&At.render(F);for(let Ce=0,ze=Ae.length;Ce<ze;Ce++){let it=Ae[Ce];jd(S,F,it,it.viewport)}}else _e.length>0&&Yd(ve,_e,F,ne),Ee&&At.render(F),jd(S,F,ne)}X!==null&&N===0&&(be.updateMultisampleRenderTarget(X),be.updateRenderTargetMipmap(X)),he&&P.end(E),F.isScene===!0&&F.onAfterRender(E,F,ne),tr.resetDefaultState(),J=-1,W=null,L.pop(),L.length>0?(x=L[L.length-1],be.setTextureUnits(x.state.textureUnits),q===!0&&yt.setGlobalState(E.clippingPlanes,x.state.camera)):x=null,T.pop(),S=T.length>0?T[T.length-1]:null,y!==null&&y.renderEnd()},this.getActiveCubeFace=function(){return I},this.getActiveMipmapLevel=function(){return N},this.getRenderTarget=function(){return X},this.setRenderTargetTextures=function(F,ne,le){let he=me.get(F);he.__autoAllocateDepthBuffer=F.resolveDepthBuffer===!1,he.__autoAllocateDepthBuffer===!1&&(he.__useRenderToTexture=!1),me.get(F.texture).__webglTexture=ne,me.get(F.depthTexture).__webglTexture=he.__autoAllocateDepthBuffer?void 0:le,he.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(F,ne){let le=me.get(F);le.__webglFramebuffer=ne,le.__useDefaultFramebuffer=ne===void 0},this.setRenderTarget=function(F,ne=0,le=0){X=F,I=ne,N=le;let he=null,ce=!1,ve=!1;if(F){let _e=me.get(F);if(_e.__useDefaultFramebuffer!==void 0)return ue.bindFramebuffer(Q.FRAMEBUFFER,_e.__webglFramebuffer),$.copy(F.viewport),H.copy(F.scissor),V=F.scissorTest,ue.viewport($),ue.scissor(H),ue.setScissorTest(V),void(J=-1);if(_e.__webglFramebuffer===void 0)be.setupRenderTarget(F);else if(_e.__hasExternalTextures)be.rebindTextures(F,me.get(F.texture).__webglTexture,me.get(F.depthTexture).__webglTexture);else if(F.depthBuffer){let ze=F.depthTexture;if(_e.__boundDepthTexture!==ze){if(ze!==null&&me.has(ze)&&(F.width!==ze.image.width||F.height!==ze.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");be.setupDepthRenderbuffer(F)}}let Ae=F.texture;(Ae.isData3DTexture||Ae.isDataArrayTexture||Ae.isCompressedArrayTexture)&&(ve=!0);let Ce=me.get(F).__webglFramebuffer;F.isWebGLCubeRenderTarget?(he=Array.isArray(Ce[ne])?Ce[ne][le]:Ce[ne],ce=!0):he=F.samples>0&&be.useMultisampledRTT(F)===!1?me.get(F).__webglMultisampledFramebuffer:Array.isArray(Ce)?Ce[le]:Ce,$.copy(F.viewport),H.copy(F.scissor),V=F.scissorTest}else $.copy(z).multiplyScalar(re).floor(),H.copy(Y).multiplyScalar(re).floor(),V=A;if(le!==0&&(he=U),ue.bindFramebuffer(Q.FRAMEBUFFER,he)&&ue.drawBuffers(F,he),ue.viewport($),ue.scissor(H),ue.setScissorTest(V),ce){let _e=me.get(F.texture);Q.framebufferTexture2D(Q.FRAMEBUFFER,Q.COLOR_ATTACHMENT0,Q.TEXTURE_CUBE_MAP_POSITIVE_X+ne,_e.__webglTexture,le)}else if(ve){let _e=ne;for(let Ae=0;Ae<F.textures.length;Ae++){let Ce=me.get(F.textures[Ae]);Q.framebufferTextureLayer(Q.FRAMEBUFFER,Q.COLOR_ATTACHMENT0+Ae,Ce.__webglTexture,le,_e)}}else if(F!==null&&le!==0){let _e=me.get(F.texture);Q.framebufferTexture2D(Q.FRAMEBUFFER,Q.COLOR_ATTACHMENT0,Q.TEXTURE_2D,_e.__webglTexture,le)}J=-1},this.readRenderTargetPixels=function(F,ne,le,he,ce,ve,_e,Ae=0){if(!F||!F.isWebGLRenderTarget)return void Ue("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ce=me.get(F).__webglFramebuffer;if(F.isWebGLCubeRenderTarget&&_e!==void 0&&(Ce=Ce[_e]),Ce){ue.bindFramebuffer(Q.FRAMEBUFFER,Ce);try{let ze=F.textures[Ae],it=ze.format,rt=ze.type;if(F.textures.length>1&&Q.readBuffer(Q.COLOR_ATTACHMENT0+Ae),!Ne.textureFormatReadable(it))return void Ue("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");if(!Ne.textureTypeReadable(rt))return void Ue("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");ne>=0&&ne<=F.width-he&&le>=0&&le<=F.height-ce&&Q.readPixels(ne,le,he,ce,di.convert(it),di.convert(rt),ve)}finally{let ze=X!==null?me.get(X).__webglFramebuffer:null;ue.bindFramebuffer(Q.FRAMEBUFFER,ze)}}},this.readRenderTargetPixelsAsync=async function(F,ne,le,he,ce,ve,_e,Ae=0){if(!F||!F.isWebGLRenderTarget)throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ce=me.get(F).__webglFramebuffer;if(F.isWebGLCubeRenderTarget&&_e!==void 0&&(Ce=Ce[_e]),Ce){if(ne>=0&&ne<=F.width-he&&le>=0&&le<=F.height-ce){ue.bindFramebuffer(Q.FRAMEBUFFER,Ce);let ze=F.textures[Ae],it=ze.format,rt=ze.type;if(F.textures.length>1&&Q.readBuffer(Q.COLOR_ATTACHMENT0+Ae),!Ne.textureFormatReadable(it))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ne.textureTypeReadable(rt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Fe=Q.createBuffer();Q.bindBuffer(Q.PIXEL_PACK_BUFFER,Fe),Q.bufferData(Q.PIXEL_PACK_BUFFER,ve.byteLength,Q.STREAM_READ),Q.readPixels(ne,le,he,ce,di.convert(it),di.convert(rt),0);let ot=X!==null?me.get(X).__webglFramebuffer:null;ue.bindFramebuffer(Q.FRAMEBUFFER,ot);let Ht=Q.fenceSync(Q.SYNC_GPU_COMMANDS_COMPLETE,0);return Q.flush(),await bf(Q,Ht,4),Q.bindBuffer(Q.PIXEL_PACK_BUFFER,Fe),Q.getBufferSubData(Q.PIXEL_PACK_BUFFER,0,ve),Q.deleteBuffer(Fe),Q.deleteSync(Ht),ve}throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(F,ne=null,le=0){let he=Math.pow(2,-le),ce=Math.floor(F.image.width*he),ve=Math.floor(F.image.height*he),_e=ne!==null?ne.x:0,Ae=ne!==null?ne.y:0;be.setTexture2D(F,0),Q.copyTexSubImage2D(Q.TEXTURE_2D,le,0,0,_e,Ae,ce,ve),ue.unbindTexture()},this.copyTextureToTexture=function(F,ne,le=null,he=null,ce=0,ve=0){let _e,Ae,Ce,ze,it,rt,Fe,ot,Ht,Bt=F.isCompressedTexture?F.mipmaps[ve]:F.image;if(le!==null)_e=le.max.x-le.min.x,Ae=le.max.y-le.min.y,Ce=le.isBox3?le.max.z-le.min.z:1,ze=le.min.x,it=le.min.y,rt=le.isBox3?le.min.z:0;else{let pi=Math.pow(2,-ce);_e=Math.floor(Bt.width*pi),Ae=Math.floor(Bt.height*pi),Ce=F.isDataArrayTexture?Bt.depth:F.isData3DTexture?Math.floor(Bt.depth*pi):1,ze=0,it=0,rt=0}he!==null?(Fe=he.x,ot=he.y,Ht=he.z):(Fe=0,ot=0,Ht=0);let bt=di.convert(ne.format),tt=di.convert(ne.type),St;ne.isData3DTexture?(be.setTexture3D(ne,0),St=Q.TEXTURE_3D):ne.isDataArrayTexture||ne.isCompressedArrayTexture?(be.setTexture2DArray(ne,0),St=Q.TEXTURE_2D_ARRAY):(be.setTexture2D(ne,0),St=Q.TEXTURE_2D),ue.activeTexture(Q.TEXTURE0),ue.pixelStorei(Q.UNPACK_FLIP_Y_WEBGL,ne.flipY),ue.pixelStorei(Q.UNPACK_PREMULTIPLY_ALPHA_WEBGL,ne.premultiplyAlpha),ue.pixelStorei(Q.UNPACK_ALIGNMENT,ne.unpackAlignment);let Jt=ue.getParameter(Q.UNPACK_ROW_LENGTH),Ge=ue.getParameter(Q.UNPACK_IMAGE_HEIGHT),Xe=ue.getParameter(Q.UNPACK_SKIP_PIXELS),qn=ue.getParameter(Q.UNPACK_SKIP_ROWS),Dc=ue.getParameter(Q.UNPACK_SKIP_IMAGES);ue.pixelStorei(Q.UNPACK_ROW_LENGTH,Bt.width),ue.pixelStorei(Q.UNPACK_IMAGE_HEIGHT,Bt.height),ue.pixelStorei(Q.UNPACK_SKIP_PIXELS,ze),ue.pixelStorei(Q.UNPACK_SKIP_ROWS,it),ue.pixelStorei(Q.UNPACK_SKIP_IMAGES,rt);let Mo=F.isDataArrayTexture||F.isData3DTexture,us=ne.isDataArrayTexture||ne.isData3DTexture;if(F.isDepthTexture){let pi=me.get(F),la=me.get(ne),Di=me.get(pi.__renderTarget),Nc=me.get(la.__renderTarget);ue.bindFramebuffer(Q.READ_FRAMEBUFFER,Di.__webglFramebuffer),ue.bindFramebuffer(Q.DRAW_FRAMEBUFFER,Nc.__webglFramebuffer);for(let ca=0;ca<Ce;ca++)Mo&&(Q.framebufferTextureLayer(Q.READ_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,me.get(F).__webglTexture,ce,rt+ca),Q.framebufferTextureLayer(Q.DRAW_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,me.get(ne).__webglTexture,ve,Ht+ca)),Q.blitFramebuffer(ze,it,_e,Ae,Fe,ot,_e,Ae,Q.DEPTH_BUFFER_BIT,Q.NEAREST);ue.bindFramebuffer(Q.READ_FRAMEBUFFER,null),ue.bindFramebuffer(Q.DRAW_FRAMEBUFFER,null)}else if(ce!==0||F.isRenderTargetTexture||me.has(F)){let pi=me.get(F),la=me.get(ne);ue.bindFramebuffer(Q.READ_FRAMEBUFFER,D),ue.bindFramebuffer(Q.DRAW_FRAMEBUFFER,C);for(let Di=0;Di<Ce;Di++)Mo?Q.framebufferTextureLayer(Q.READ_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,pi.__webglTexture,ce,rt+Di):Q.framebufferTexture2D(Q.READ_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,Q.TEXTURE_2D,pi.__webglTexture,ce),us?Q.framebufferTextureLayer(Q.DRAW_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,la.__webglTexture,ve,Ht+Di):Q.framebufferTexture2D(Q.DRAW_FRAMEBUFFER,Q.COLOR_ATTACHMENT0,Q.TEXTURE_2D,la.__webglTexture,ve),ce!==0?Q.blitFramebuffer(ze,it,_e,Ae,Fe,ot,_e,Ae,Q.COLOR_BUFFER_BIT,Q.NEAREST):us?Q.copyTexSubImage3D(St,ve,Fe,ot,Ht+Di,ze,it,_e,Ae):Q.copyTexSubImage2D(St,ve,Fe,ot,ze,it,_e,Ae);ue.bindFramebuffer(Q.READ_FRAMEBUFFER,null),ue.bindFramebuffer(Q.DRAW_FRAMEBUFFER,null)}else us?F.isDataTexture||F.isData3DTexture?Q.texSubImage3D(St,ve,Fe,ot,Ht,_e,Ae,Ce,bt,tt,Bt.data):ne.isCompressedArrayTexture?Q.compressedTexSubImage3D(St,ve,Fe,ot,Ht,_e,Ae,Ce,bt,Bt.data):Q.texSubImage3D(St,ve,Fe,ot,Ht,_e,Ae,Ce,bt,tt,Bt):F.isDataTexture?Q.texSubImage2D(Q.TEXTURE_2D,ve,Fe,ot,_e,Ae,bt,tt,Bt.data):F.isCompressedTexture?Q.compressedTexSubImage2D(Q.TEXTURE_2D,ve,Fe,ot,Bt.width,Bt.height,bt,Bt.data):Q.texSubImage2D(Q.TEXTURE_2D,ve,Fe,ot,_e,Ae,bt,tt,Bt);ue.pixelStorei(Q.UNPACK_ROW_LENGTH,Jt),ue.pixelStorei(Q.UNPACK_IMAGE_HEIGHT,Ge),ue.pixelStorei(Q.UNPACK_SKIP_PIXELS,Xe),ue.pixelStorei(Q.UNPACK_SKIP_ROWS,qn),ue.pixelStorei(Q.UNPACK_SKIP_IMAGES,Dc),ve===0&&ne.generateMipmaps&&Q.generateMipmap(St),ue.unbindTexture()},this.initRenderTarget=function(F){me.get(F).__webglFramebuffer===void 0&&be.setupRenderTarget(F)},this.initTexture=function(F){F.isCubeTexture?be.setTextureCube(F,0):F.isData3DTexture?be.setTexture3D(F,0):F.isDataArrayTexture||F.isCompressedArrayTexture?be.setTexture2DArray(F,0):be.setTexture2D(F,0),ue.unbindTexture()},this.resetState=function(){I=0,N=0,X=null,ue.reset(),tr.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Gi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=nt._getDrawingBufferColorSpace(e),t.unpackColorSpace=nt._getUnpackColorSpace()}};var o1=Math.PI/180,DS=35*o1;var NS=[[-18,"#070d24","#18233f","#ff7a3a","#20283a",.5],[-7,"#18245a","#4d426f","#ff7a3a","#2c3040",.68],[-1,"#3b5796","#d98058","#ff7a3a","#4a4844",.95],[7,"#5488c6","#f3c48e","#ffb878","#66685a",1.3],[22,"#5296da","#c4def0","#fff0d8","#6d7a64",1.7],[90,"#4a8fd8","#cbe2f2","#fff5e6","#6d7a64",1.85]].map(([n,...e])=>[n,...e.map(t=>typeof t=="string"?[1,3,5].map(i=>parseInt(t.slice(i,i+2),16)/255):t)]);var Qu={bell:"Bell",splash:"Splash",knock:"Wooden knock",wolf:"Wolf",goat:"Goat",rustle:"Rustling leaves",chime:"Success chime",river:"River and birds (keeps playing)",quiet:"Stop the river"};var Za=1e6,hn=n=>String(Math.round(n*100)/100),rd={atLeast:{label:"is at least",test:(n,e)=>n>=e},atMost:{label:"is at most",test:(n,e)=>n<=e},is:{label:"is exactly",test:(n,e)=>n===e},not:{label:"is not",test:(n,e)=>n!==e}},Ja=["thing","Thing",""],nc=["body","Thing or person",""],c1=["person","Person",""],ad=["mind","Person and state",""],ic=["zone","Area",""],ed=["who","Who","@player"],td=["var","Variable",""],rc=["item","Item",""],nd=n=>["number",n,1,{min:1,max:99,step:1}],am=n=>["number",n,1,{min:1,max:10,step:1}],id=(n,e)=>n===1?e:`${hn(n)} \xD7 ${e}`,tc=(n,e=.1,t=600)=>["number","Seconds",n,{min:e,max:t,step:.5}],om={var:td,op:["op","Test","atLeast"],value:["number","Number",1,{min:-Za,max:Za,step:1}]},h1=(n,e)=>`${e.var(n.var)} ${rd[n.op].label} ${hn(n.value)}`,GS={start:{label:"the level starts",fields:{},say:()=>"the level starts"},touch:{label:"the player touches",fields:{thing:nc,again:["number","Again every (s), 0: once",0,{min:0,max:60,step:.5}]},say:(n,e)=>`the player touches ${e.thing(n.thing)}${n.again>0?`, and every ${hn(n.again)} s while touching`:""}`},use:{label:"the player uses (F key)",fields:{thing:Ja,label:["text","Button says","Use",{max:24}]},say:(n,e)=>`the player uses ${e.thing(n.thing)}`},enter:{label:"something enters an area",fields:{who:ed,zone:ic},say:(n,e)=>`${e.who(n.who)} enters ${e.zone(n.zone)}`},leave:{label:"something leaves an area",fields:{who:ed,zone:ic},say:(n,e)=>`${e.who(n.who)} leaves ${e.zone(n.zone)}`},becomes:{label:"a variable reaches",fields:om,say:(n,e)=>`${e.var(n.var)} becomes: ${rd[n.op].label.replace("is ","")} ${hn(n.value)}`},mind:{label:"a person starts to\u2026",fields:{mind:ad},say:(n,e)=>`${e.mind(n.mind)} begins`},goal:{label:"a goal is finished",fields:{zone:["goal","Goal",""]},say:(n,e)=>`the goal ${e.zone(n.zone)} is finished`},item:{label:"the player uses an item",fields:{item:rc},say:(n,e)=>`the player uses ${e.item(n.item)} from the bag`},hurt:{label:"the player is hurt",fields:{},say:()=>"the player is hurt"},faint:{label:"the player runs out of hearts",fields:{},say:()=>"the player runs out of hearts"},every:{label:"time passes, every\u2026",fields:{seconds:tc(1,.2)},say:n=>`${hn(n.seconds)} seconds pass, again and again`}},HS={var:{label:"a variable",fields:om,say:h1},in:{label:"something is in an area",fields:{who:ed,zone:ic},say:(n,e)=>`${e.who(n.who)} is in ${e.zone(n.zone)}`},holding:{label:"the player is carrying",fields:{thing:Ja},say:(n,e)=>`the player is carrying ${e.thing(n.thing)}`},has:{label:"the bag holds",fields:{item:rc,count:nd("At least")},say:(n,e)=>`the bag holds ${id(n.count,e.item(n.item))}`},health:{label:"the number of hearts",fields:{op:["op","Test","atMost"],value:["number","Hearts",1,{min:0,max:10,step:1}]},say:n=>`the number of hearts ${rd[n.op].label} ${hn(n.value)}`},hurt:{label:"the player has lost a heart",fields:{},say:()=>"the player has lost a heart"},shown:{label:"a thing is there or gone",fields:{thing:nc,on:["on","Is it there?",!0,{yes:"is there",no:"is gone"}]},say:(n,e)=>`${e.thing(n.thing)} is ${n.on?"there":"gone"}`},mind:{label:"a person is busy with",fields:{mind:ad},say:(n,e)=>`${e.mind(n.mind)} is going on`},goal:{label:"a goal is finished",fields:{zone:["goal","Goal",""],on:["on","Finished?",!0,{yes:"is finished",no:"is not finished"}]},say:(n,e)=>`the goal ${e.zone(n.zone)} is ${n.on?"":"not "}finished`}},VS={say:{label:"say",fields:{text:["text","Words","Hello!",{max:200,long:!0}]},say:n=>`say \u201C${n.text.replace(/\.$/,"")}\u201D`},add:{label:"add to a variable",fields:{var:td,by:["number","Add",1,{min:-Za,max:Za,step:1}]},say:(n,e)=>n.by<0?`take ${hn(-n.by)} from ${e.var(n.var)}`:`add ${hn(n.by)} to ${e.var(n.var)}`},set:{label:"set a variable",fields:{var:td,value:["number","To",0,{min:-Za,max:Za,step:1}]},say:(n,e)=>`set ${e.var(n.var)} to ${hn(n.value)}`},hide:{label:"make it vanish",fields:{thing:nc},say:(n,e)=>`make ${e.thing(n.thing)} vanish`},show:{label:"bring it back",fields:{thing:nc},say:(n,e)=>`bring back ${e.thing(n.thing)}`},slide:{label:"slide it",fields:{thing:Ja,by:["by","By (m)",[0,2.2,0]],seconds:tc(1.5)},say:(n,e)=>`slide ${e.thing(n.thing)} ${u1(n.by)} in ${hn(n.seconds)} s`},back:{label:"slide it back",fields:{thing:Ja,seconds:tc(1.5)},say:(n,e)=>`slide ${e.thing(n.thing)} back in ${hn(n.seconds)} s`},run:{label:"start or stop a moving thing",fields:{thing:Ja,on:["on","Do what?",!0,{yes:"start",no:"stop"}]},say:(n,e)=>`${n.on?"start":"stop"} ${e.thing(n.thing)}`},light:{label:"switch a lamp",fields:{thing:Ja,on:["on","Switch it",!0,{yes:"on",no:"off"}]},say:(n,e)=>`switch ${e.thing(n.thing)} ${n.on?"on":"off"}`},send:{label:"send the player to",fields:{zone:["place","Place","@start"]},say:(n,e)=>`send the player to ${e.zone(n.zone)}`},mind:{label:"change what a person does",fields:{mind:ad},say:(n,e)=>`start ${e.mind(n.mind)}`},talk:{label:"start a conversation",fields:{person:c1},say:(n,e)=>`talk with ${e.thing(n.person)}`},hurt:{label:"hurt the player",fields:{by:am("Hearts")},say:n=>`take ${hn(n.by)} heart${n.by===1?"":"s"}`},heal:{label:"heal the player",fields:{by:am("Hearts")},say:n=>`give back ${hn(n.by)} heart${n.by===1?"":"s"}`},give:{label:"put in the bag",fields:{item:rc,count:nd("How many")},say:(n,e)=>`put ${id(n.count,e.item(n.item))} in the bag`},take:{label:"take from the bag",fields:{item:rc,count:nd("How many")},say:(n,e)=>`take ${id(n.count,e.item(n.item))} from the bag`},checkpoint:{label:"save the player\u2019s place",fields:{zone:ic},say:(n,e)=>`save the player\u2019s place at ${e.zone(n.zone)}`},boost:{label:"throw the player up",fields:{up:["number","Metres",3,{min:.2,max:20,step:.5}]},say:n=>`throw the player ${hn(n.up)} m up`},goal:{label:"finish a goal",fields:{zone:["goal","Goal",""]},say:(n,e)=>`finish the goal ${e.zone(n.zone)}`},sound:{label:"play a sound",fields:{sound:["pick","Sound","chime",{options:Qu}]},say:n=>`play \u201C${Qu[n.sound]}\u201D`},wait:{label:"wait",fields:{seconds:tc(2)},say:n=>`wait ${hn(n.seconds)} s`},restart:{label:"start the level again",fields:{},say:()=>"start the level again"}};function u1([n,e,t]){return[[e,"up","down"],[n,"along X","back along X"],[t,"along Z","back along Z"]].filter(([r])=>Math.abs(r)>.001).map(([r,a,s])=>`${hn(Math.abs(r))} m ${r>0?a:s}`).join(" and ")||"nowhere"}var d1=n=>n.when?.type==="touch"||n.when?.type==="use";function p1(n,e){if(!e)return[];if(e[0]==="&"){let t=n.objects.filter(i=>i.group===e.slice(1)).map(i=>i.id);return t.length?[{key:e,ids:t}]:[]}if(e[0]==="#"){let t=new Map;for(let i of n.objects)if(i.tag===e.slice(1)){let r=i.group?`&${i.group}`:i.id;t.has(r)?t.get(r).ids.push(i.id):t.set(r,{key:r,ids:[i.id]})}for(let i of n.people||[])i.tag===e.slice(1)&&t.set(i.id,{key:i.id,ids:[i.id]});return[...t.values()]}return n.objects.some(t=>t.id===e)||n.people?.some(t=>t.id===e)?[{key:e,ids:[e]}]:[]}var f1=n=>[...(n.rules||[]).map(e=>({of:e,script:e})),...(n.people||[]).flatMap(e=>(e.talk||[]).flatMap(t=>[...t.if?[{of:e,line:t,script:{if:t.if,do:[]}}]:[],...t.choices.map(i=>({of:e,line:t,script:{...i.if&&{if:i.if},do:i.do||[]}}))]))];function lm(n){let e=new Set;for(let{script:t}of f1(n))for(let i of[...t.do,...t.else||[]])if(i.type==="slide"||i.type==="back")for(let r of p1(n,i.thing==="@it"?t.when?.thing:i.thing))for(let a of r.ids)e.add(a);return e}var sm={thing:(n,e,t,i)=>e.things.has(n)||n==="@it"&&i!=="when"&&d1(t),who:(n,e)=>n==="@player"||n==="@any"||e.loose.has(n)||e.people.has(n),person:(n,e)=>e.people.has(n),mind:(n,e)=>e.minds.has(n),zone:(n,e)=>e.zones.has(n),goal:(n,e)=>e.goals.has(n),place:(n,e)=>n==="@start"||n==="@checkpoint"||e.zones.has(n),item:(n,e)=>e.items.has(n),var:(n,e)=>e.vars.has(n)};sm.body=(n,e,t,i)=>e.folk.has(n)||sm.thing(n,e,t,i);var sd=n=>["m",n,.5,60,.5],cm=n=>["s",n,.1,600,.5],hm={sees:{label:"they see the player"},lost:{label:"they have not seen the player for",value:cm(4)},hears:{label:"they hear running within",value:sd(6)},near:{label:"the player is closer than",value:sd(3)},far:{label:"the player is farther than",value:sd(8)},touches:{label:"they touch the player"},arrives:{label:"they get there"},after:{label:"time is up after",value:cm(3)}};var g1={height:1.7,color:"#8fa9c4",walk:1.4,run:4,sight:9,view:120,tour:"round",rest:1},v1=(n,e="")=>({when:n,...hm[n].value&&{value:hm[n].value[1]},to:e});var Yt=(n,e,t,i=[],r={})=>({id:n,name:e,do:t,...r,exits:i}),Dt=(n,e,t)=>({...v1(n,e),...t!==void 0&&{value:t}}),Ka=n=>({...g1,pos:[0,0,0],yaw:0,stops:[],...n}),ac=(n,e,t=[],i={})=>({id:n,text:e,...i,choices:t}),y1={villager:{label:"Villager",icon:"\u{1F9D1}\u200D\u{1F33E}",make:()=>({people:[Ka({name:"Villager",color:"#c98f5a",states:[Yt("s1","Wandering","wander",[Dt("near","s2",2.5)]),Yt("s2","Saying hello","watch",[Dt("far","s1",4)],{says:"Hello!"})],talk:[ac("l1","Hello there! What brings you here?",[{text:"Just looking around.",to:"l2"},{text:"Bye.",to:""}]),ac("l2","Take your time. It is a nice day for it.")]})]})},guard:{label:"Guard",icon:"\u{1F482}",make:()=>({people:[Ka({name:"Guard",color:"#b5483a",stops:[[0,0,0],[4,0,0],[4,0,-4],[0,0,-4]],states:[Yt("s1","Patrolling","patrol",[Dt("sees","s2"),Dt("hears","s3",5)]),Yt("s2","Chasing","chase",[Dt("touches","s4"),Dt("lost","s3",2)],{fast:!0,says:"Stop right there!"}),Yt("s3","Searching","search",[Dt("sees","s2"),Dt("after","s1",8)],{says:"Who is there?"}),Yt("s4","Got you","stand",[Dt("after","s1",2)],{says:"Got you!"})]})],rules:[{name:"Caught by the guard",when:{type:"mind",mind:"guard/s4"},do:[{type:"say",text:"You were caught. Back to the start!"},{type:"send",zone:"@start"}]}]})},monster:{label:"Monster",icon:"\u{1F47E}",make:()=>({health:!0,people:[Ka({name:"Monster",color:"#7a3fa0",height:1.3,tag:"monster",sight:8,view:150,run:3.4,states:[Yt("s1","Prowling","wander",[Dt("sees","s2")]),Yt("s2","Chasing","chase",[Dt("touches","s3"),Dt("lost","s1",2)],{fast:!0,says:"Grrr!"}),Yt("s3","Catching its breath","stand",[Dt("after","s1",2.5)])]})],rules:[{name:"Monsters hurt",when:{type:"touch",thing:"#monster",again:1.5},do:[{type:"hurt",by:1}]}]})},friend:{label:"Friend",icon:"\u{1F9D1}\u200D\u{1F91D}\u200D\u{1F9D1}",make:()=>({people:[Ka({name:"Friend",color:"#4f9d78",view:360,sight:14,states:[Yt("s1","Waiting","stand"),Yt("s2","Following","follow",[],{fast:!0})],talk:[ac("l1","Shall I come with you?",[{text:"Yes, follow me.",to:"",do:[{type:"mind",mind:"friend/s2"}]},{text:"Wait here, please.",to:"",do:[{type:"mind",mind:"friend/s1"}]}])]})]})},shy:{label:"Shy one",icon:"\u{1F648}",make:()=>({people:[Ka({name:"Shy one",color:"#a58cc9",height:1.2,view:200,run:5,states:[Yt("s1","Wandering","wander",[Dt("sees","s2"),Dt("hears","s2",7)]),Yt("s2","Running away","flee",[Dt("far","s3",10)],{fast:!0,says:"Eek!"}),Yt("s3","Calming down","stand",[Dt("near","s2",5),Dt("after","s1",4)])]})]})},guide:{label:"Guide",icon:"\u{1F9ED}",make:()=>({people:[Ka({name:"Guide",color:"#d0a23a",stops:[[0,0,-4],[4,0,-8]],tour:"once",rest:0,states:[Yt("s1","Waiting","watch"),Yt("s2","Leading the way","patrol",[Dt("arrives","s4"),Dt("far","s3",7)],{says:"This way!"}),Yt("s3","Waiting for you","watch",[Dt("near","s2",3)],{says:"Over here!"}),Yt("s4","There","watch",[],{says:"Here we are."})],talk:[ac("l1","I can show you the way.",[{text:"Lead on!",to:"",do:[{type:"mind",mind:"guide/s2"}]},{text:"Not now.",to:""}])]})]})}},qS=Object.fromEntries(Object.entries(y1).map(([n,e])=>[n,e.label]));var _r=(n,e,t)=>Math.min(t,Math.max(e,n));var x1=[{id:"grass",label:"Grass",color:"#6f9a58"},{id:"meadow",label:"Dry grass",color:"#a9a35c"},{id:"dirt",label:"Dirt path",color:"#8d6b4a"},{id:"sand",label:"Sand",color:"#d9c48f"},{id:"rock",label:"Rock",color:"#83817d"},{id:"snow",label:"Snow",color:"#eef2f5"}],YS=Object.fromEntries(x1.map((n,e)=>[n.id,e])),_1={pine:{label:"Pine",icon:"\u{1F332}",trunk:[.18,3],gap:2.4},oak:{label:"Oak",icon:"\u{1F333}",trunk:[.24,3],gap:3.2},bush:{label:"Bush",icon:"\u{1F33F}",gap:1.3},boulder:{label:"Boulder",icon:"\u{1FAA8}",trunk:[.5,.75],gap:1.8},grass:{label:"Tall grass",icon:"\u{1F33E}",gap:.45},flower:{label:"Flowers",icon:"\u{1F33C}",gap:.55}};var um=n=>{let e="";for(let t=0;t<n.length;t+=8192)e+=String.fromCharCode(...n.subarray(t,t+8192));return btoa(e)},dm=n=>Uint8Array.from(atob(n),e=>e.charCodeAt(0)),od=new WeakMap;function fm({cells:n,heights:e,paint:t}){let i=Int16Array.from(e,a=>Math.round(_r(a,-8,30)*100)),r={cells:n,cell:.75,heights:um(new Uint8Array(i.buffer)),paint:um(t)};return od.set(r,mm(n,.75,i,t)),r}function mm(n,e,t,i){let r=Float32Array.from(t,o=>o/100),a=1/0,s=-1/0;for(let o of r)o<a&&(a=o),o>s&&(s=o);return{cells:n,cell:e,row:n+1,half:n*e/2,heights:r,paint:i,low:a,high:s}}function gm(n){let e=od.get(n);return e||od.set(n,e=mm(n.cells,n.cell,new Int16Array(dm(n.heights).buffer),dm(n.paint))),e}function Ti(n,e,t){let{cells:i,cell:r,row:a,half:s,heights:o}=n,c=_r((e+s)/r,0,i),l=_r((t+s)/r,0,i),h=Math.min(i-1,Math.floor(c)),u=Math.min(i-1,Math.floor(l)),p=c-h,d=l-u,g=u*a+h,f=o[g],_=o[g+1],m=o[g+a],v=o[g+a+1];return p+d<=1?f+p*(_-f)+d*(m-f):v+(1-p)*(m-v)+(1-d)*(_-v)}function sc(n,e,t){let{cells:i,cell:r,row:a,half:s,heights:o}=n,c=_r((e+s)/r,0,i),l=_r((t+s)/r,0,i),h=Math.min(i-1,Math.floor(c)),u=Math.min(i-1,Math.floor(l)),p=u*a+h,d=c-h+l-u<=1,g=(d?o[p+1]-o[p]:o[p+a+1]-o[p+a])/r,f=(d?o[p+a]-o[p]:o[p+a+1]-o[p+1])/r,_=Math.hypot(g,1,f);return[-g/_,1/_,-f/_]}var vm=(n,e,t)=>Math.abs(e)<=n.half&&Math.abs(t)<=n.half;function ym(n,e,t,i){let[r,a,s]=e,[o,c,l]=t;if(Math.abs(o)<1e-9&&Math.abs(l)<1e-9){if(c>=0||!vm(n,r,s))return null;let x=(a-Ti(n,r,s))/-c;return x>=0&&x<=i?{t:x,normal:sc(n,r,s)}:null}let h=0,u=i;for(let[x,T,L,P]of[[r,o,-n.half,n.half],[s,l,-n.half,n.half],[a,c,n.low-.001,n.high+.001]]){if(Math.abs(T)<1e-12){if(x<L||x>P)return null;continue}let E=(L-x)/T,B=(P-x)/T;h=Math.max(h,Math.min(E,B)),u=Math.min(u,Math.max(E,B))}if(h>u)return null;let{cell:p,cells:d,half:g,row:f,heights:_}=n,m=x=>_r(Math.floor((x+g)/p),0,d-1),v=m(r+o*(h+1e-7)),M=m(s+l*(h+1e-7)),b=o>0?1:-1,S=l>0?1:-1;for(let x=0;x<d*2+4;x++){let T=M*f+v,L=v*p-g,P=M*p-g,E=null;for(let U of[!0,!1]){let D=(U?_[T+1]-_[T]:_[T+f+1]-_[T+f])/p,C=(U?_[T+f]-_[T]:_[T+f+1]-_[T+1])/p,I=U?_[T]:_[T+f+1]-(D+C)*p,N=c-D*o-C*l;if(N>=-1e-12)continue;let X=(I+D*(r-L)+C*(s-P)-a)/N;if(X<-1e-6||X>i||E&&X>=E.t)continue;let J=(r+o*X-L)/p,W=(s+l*X-P)/p,$=1e-5;if(J<-$||W<-$||J>1+$||W>1+$||(U?J+W>1+$:J+W<1-$))continue;let H=Math.hypot(D,1,C);E={t:Math.max(0,X),normal:[-D/H,1/H,-C/H]}}if(E)return E;let B=Math.abs(o)<1e-12?1/0:(L+(b>0?p:0)-r)/o,y=Math.abs(l)<1e-12?1/0:(P+(S>0?p:0)-s)/l;if(Math.min(B,y)>u||(B<y?v+=b:M+=S,v<0||M<0||v>=d||M>=d))return null}return null}function pm(n,e,t,i){let r=(x,T)=>[x[0]-T[0],x[1]-T[1],x[2]-T[2]],a=(x,T)=>x[0]*T[0]+x[1]*T[1]+x[2]*T[2],s=(x,T,L)=>[x[0]+T[0]*L,x[1]+T[1]*L,x[2]+T[2]*L],o=r(t,e),c=r(i,e),l=r(n,e),h=a(o,l),u=a(c,l);if(h<=0&&u<=0)return e;let p=r(n,t),d=a(o,p),g=a(c,p);if(d>=0&&g<=d)return t;let f=h*g-d*u;if(f<=0&&h>=0&&d<=0)return s(e,o,h/(h-d));let _=r(n,i),m=a(o,_),v=a(c,_);if(v>=0&&m<=v)return i;let M=m*u-h*v;if(M<=0&&u>=0&&v<=0)return s(e,c,u/(u-v));let b=d*v-m*g;if(b<=0&&g-d>=0&&m-v>=0)return s(t,r(i,t),(g-d)/(g-d+m-v));let S=1/(b+M+f);return s(s(e,o,M*S),c,f*S)}function oc(n,e,t,i,r,a){if(!vm(n,e,t)||i-a>n.high)return null;let s=Ti(n,e,t);if(i<=s){let g=sc(n,e,t);return{normal:g,depth:(s-i)*g[1]+a}}let{cell:o,cells:c,half:l,row:h,heights:u}=n,p=g=>_r(Math.floor((g+l)/o),0,c-1),d=null;for(let g=p(t-a);g<=p(t+a);g++)for(let f=p(e-a);f<=p(e+a);f++){let _=g*h+f;if(Math.max(u[_],u[_+1],u[_+h],u[_+h+1])<i-a)continue;let m=(b,S)=>[(f+b)*o-l,u[_+S*h+b],(g+S)*o-l],v=m(1,0),M=m(0,1);for(let b of[m(0,0),m(1,1)]){let S=[e,i,t],x=pm(S,b,v,M);for(let P=0;P<3;P++)S=[e,_r(x[1],i,r),t],x=pm(S,b,v,M);let T=[S[0]-x[0],S[1]-x[1],S[2]-x[2]],L=Math.hypot(...T);L<a&&L>1e-6&&(!d||a-L>d.depth)&&(d={normal:T.map(P=>P/L),depth:a-L})}}return d}function xm(n,e){return n.flatMap(({kind:t,at:i})=>{let r=_1[t].trunk,a=[];if(r)for(let s=0;s<i.length;s+=3){let o=r[0]*i[s+2],c=r[1]*i[s+2];a.push({id:`${t}-${s/3}`,pos:[i[s],e(i[s],i[s+1])+c/2-.15,i[s+1]],size:[o*2,c+.3,o*2],rot:[0,0,0]})}return a})}function _m([n,e,t]){let i=Math.PI/180,r=Math.cos(n*i),a=Math.sin(n*i),s=Math.cos(e*i),o=Math.sin(e*i),c=Math.cos(t*i),l=Math.sin(t*i);return[[s*c,r*l+a*c*o,a*l-r*c*o],[-s*l,r*c-a*l*o,a*c+r*l*o],[o,-a*s,r*s]]}function Mm(n,e){let t=e/n.period%1,i=t<.5?t*2:2-t*2,r=Math.min(1,Math.max(0,(i-.15)/.7));return r*r*(3-2*r)}var ld=6,eo=.02,M1=.8,bm=1e3,ea=(n,e,t)=>Math.min(t,Math.max(e,n)),qe=(n,e)=>n[0]*e[0]+n[1]*e[1]+n[2]*e[2],un=(n,e)=>[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]],Ye=(n,e)=>[n[0]-e[0],n[1]-e[1],n[2]-e[2]],tn=(n,e,t)=>[n[0]+e[0]*t,n[1]+e[1]*t,n[2]+e[2]*t],cd=n=>{let e=Math.hypot(n[0],n[1],n[2])||1;return[n[0]/e,n[1]/e,n[2]/e]},b1=({type:n,size:e})=>n==="ball"?Math.PI/6*e[0]**3:e[0]*e[1]*e[2],Qr=(n,e)=>[n[3]*e[0]+n[0]*e[3]+n[1]*e[2]-n[2]*e[1],n[3]*e[1]-n[0]*e[2]+n[1]*e[3]+n[2]*e[0],n[3]*e[2]+n[0]*e[1]-n[1]*e[0]+n[2]*e[3],n[3]*e[3]-n[0]*e[0]-n[1]*e[1]-n[2]*e[2]],to=n=>[-n[0],-n[1],-n[2],n[3]];function Sm([n,e,t]){let i=n[0]+e[1]+t[2],r;if(i>0){let a=Math.sqrt(i+1)*2;r=[(e[2]-t[1])/a,(t[0]-n[2])/a,(n[1]-e[0])/a,a/4]}else if(n[0]>e[1]&&n[0]>t[2]){let a=Math.sqrt(1+n[0]-e[1]-t[2])*2;r=[a/4,(e[0]+n[1])/a,(t[0]+n[2])/a,(e[2]-t[1])/a]}else if(e[1]>t[2]){let a=Math.sqrt(1+e[1]-n[0]-t[2])*2;r=[(e[0]+n[1])/a,a/4,(t[1]+e[2])/a,(t[0]-n[2])/a]}else{let a=Math.sqrt(1+t[2]-n[0]-e[1])*2;r=[(t[0]+n[2])/a,(t[1]+e[2])/a,a/4,(n[1]-e[0])/a]}return r}function lc(n){let[e,t,i,r]=n.q,[a,s,o]=n.axes,c=n.I,[l,h,u]=n.il;a[0]=1-2*(t*t+i*i),a[1]=2*(e*t+r*i),a[2]=2*(e*i-r*t),s[0]=2*(e*t-r*i),s[1]=1-2*(e*e+i*i),s[2]=2*(t*i+r*e),o[0]=2*(e*i+r*t),o[1]=2*(t*i-r*e),o[2]=1-2*(e*e+t*t),c[0]=l*a[0]*a[0]+h*s[0]*s[0]+u*o[0]*o[0],c[1]=l*a[0]*a[1]+h*s[0]*s[1]+u*o[0]*o[1],c[2]=l*a[0]*a[2]+h*s[0]*s[2]+u*o[0]*o[2],c[3]=l*a[1]*a[1]+h*s[1]*s[1]+u*o[1]*o[1],c[4]=l*a[1]*a[2]+h*s[1]*s[2]+u*o[1]*o[2],c[5]=l*a[2]*a[2]+h*s[2]*s[2]+u*o[2]*o[2]}var Gn=(n,e)=>[0,1,2].map(t=>n.axes[0][t]*e[0]+n.axes[1][t]*e[1]+n.axes[2][t]*e[2]),ta=(n,e)=>n.axes.map(t=>qe(t,e)),Zi=(n,e)=>{let t=n.I;return[t[0]*e[0]+t[1]*e[1]+t[2]*e[2],t[1]*e[0]+t[3]*e[1]+t[4]*e[2],t[2]*e[0]+t[4]*e[1]+t[5]*e[2]]};function $t(n,e,t,i){if(!n.im)return;let r=Zi(n,un(t,e));for(let a=0;a<3;a++)n.v[a]+=e[a]*n.im*i,n.w[a]+=r[a]*i}function Ai(n,e,t){if(!n.im)return;let i=Zi(n,e);for(let r=0;r<3;r++)n.w[r]+=i[r]*t}var si=(n,e)=>{let t=un(n.w,e);return[n.v[0]+t[0],n.v[1]+t[1],n.v[2]+t[2]]},$i=(n,e,t)=>{if(!n.im)return 0;let i=un(e,t);return n.im+qe(i,Zi(n,i))},hd=(n,e)=>n.half[0]*Math.abs(qe(n.axes[0],e))+n.half[1]*Math.abs(qe(n.axes[1],e))+n.half[2]*Math.abs(qe(n.axes[2],e));function Tm(n){if(n.length<=4)return n;let e=l=>n.reduce((h,u)=>l(u)>l(h)?u:h),t=(l,h)=>Math.hypot(...Ye(l.p,h.p)),i=e(l=>-l.s),r=e(l=>t(l,i)),a=Ye(r.p,i.p),s=e(l=>Math.hypot(...un(a,Ye(l.p,i.p)))),o=un(a,Ye(s.p,i.p)),c=e(l=>l===i||l===r||l===s?-1/0:Math.max(-qe(un(a,Ye(l.p,i.p)),o),-qe(un(Ye(s.p,r.p),Ye(l.p,r.p)),o),-qe(un(Ye(i.p,s.p),Ye(l.p,s.p)),o)));return[...new Set([i,r,s,c])]}function S1(n,e,t){let i=Ye(e.p,n.p),r=-1/0,a=null;for(let[b,S,x]of[[n,e,1],[e,n,-1]])for(let T=0;T<3;T++){let L=b.axes[T],P=qe(i,L)*x,E=Math.abs(P)-b.half[T]-hd(S,L);if(E>t)return null;E>r+(a&&a.ref!==b?.002:1e-5)&&(r=E,a={ref:b,other:S,i:T,side:P<0?-1:1})}let s=null,o=r+.004;for(let b=0;b<3;b++)for(let S=0;S<3;S++){let x=un(n.axes[b],e.axes[S]),T=Math.hypot(...x);if(T<.001)continue;let L=qe(i,x)/T;x=x.map(E=>E/T*(L<0?-1:1));let P=Math.abs(L)-hd(n,x)-hd(e,x);if(P>t)return null;P>o&&(o=P,s={i:b,j:S,n:x})}if(s){let{i:b,j:S,n:x}=s,T=[...n.p],L=[...e.p];for(let X=0;X<3;X++){if(X!==b){let J=n.half[X]*(qe(n.axes[X],x)>0?1:-1);for(let W=0;W<3;W++)T[W]+=n.axes[X][W]*J}if(X!==S){let J=e.half[X]*(qe(e.axes[X],x)>0?-1:1);for(let W=0;W<3;W++)L[W]+=e.axes[X][W]*J}}let P=n.axes[b],E=e.axes[S],B=Ye(T,L),y=qe(P,E),U=1-y*y,D=qe(P,B),C=qe(E,B),I=tn(T,P,(y*C-D)/U),N=tn(L,E,(C-y*D)/U);return{n:x,points:[{p:I.map((X,J)=>(X+N[J])/2),s:o}]}}let{ref:c,other:l,i:h,side:u}=a,p=c.axes[h].map(b=>b*u),d=0,g=0;for(let b=0;b<3;b++){let S=qe(l.axes[b],p);Math.abs(S)>Math.abs(g)&&(g=S,d=b)}let f=tn(l.p,l.axes[d],l.half[d]*(g>0?-1:1)),_=(d+1)%3,m=(d+2)%3,v=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([b,S])=>tn(tn(f,l.axes[_],b*l.half[_]),l.axes[m],S*l.half[m]));for(let b of[(h+1)%3,(h+2)%3])for(let S of[1,-1]){let x=[],T=v.map(L=>qe(Ye(L,c.p),c.axes[b])*S-c.half[b]);v.forEach((L,P)=>{let E=(P+1)%v.length;T[P]<=0&&x.push(L),T[P]*T[E]<0&&x.push(tn(L,Ye(v[E],L),T[P]/(T[P]-T[E])))}),v=x}let M=v.map(b=>{let S=qe(Ye(b,c.p),p)-c.half[h];return{p:tn(b,p,-S/2),s:S}}).filter(b=>b.s<=t);return M.length?{n:c===n?p:p.map(b=>-b),points:Tm(M)}:null}function wm(n,e,t){let i=ta(n,Ye(e.p,n.p)),r=i.map((h,u)=>ea(h,-n.half[u],n.half[u])),a=Ye(i,r),s=Math.hypot(...a);if(s-e.r>t)return null;let o,c;if(s>1e-6)o=a.map(h=>h/s),c=s-e.r;else{let h=0;for(let u=1;u<3;u++)n.half[u]-Math.abs(i[u])<n.half[h]-Math.abs(i[h])&&(h=u);o=[0,0,0],o[h]=i[h]<0?-1:1,c=Math.abs(i[h])-n.half[h]-e.r}let l=Gn(n,o);return{n:l,points:[{p:tn(e.p,l,-e.r-c/2),s:c}]}}function w1(n,e,t){if(n.r&&e.r){let i=Ye(e.p,n.p),r=Math.hypot(...i),a=r-n.r-e.r;if(a>t)return null;let s=r>1e-6?i.map(o=>o/r):[0,1,0];return{n:s,points:[{p:tn(n.p,s,n.r+a/2),s:a}]}}if(e.r)return wm(n,e,t);if(n.r){let i=wm(e,n,t);return i&&{n:i.n.map(r=>-r),points:i.points}}return S1(n,e,t)}var Am=[];for(let n of[-1,0,1])for(let e of[-1,0,1])for(let t of[-1,0,1])(n||e||t)&&Am.push([n,e,t]);function E1(n,e,t){if(e.min[1]-t>n.high)return[];if(e.r){let r=oc(n,e.p[0],e.p[2],e.p[1],e.p[1],e.r+t);if(!r)return[];let a=t-r.depth;return[{n:r.normal,p:tn(e.p,r.normal,-e.r-a/2),s:a}]}let i=[];for(let r of Am){let a=tn(e.p,Gn(e,r.map((c,l)=>c*e.half[l])),1);if(Math.abs(a[0])>n.half||Math.abs(a[2])>n.half)continue;let s=sc(n,a[0],a[2]),o=(a[1]-Ti(n,a[0],a[2]))*s[1];o<=t&&o>-2&&i.push({n:s,p:tn(a,s,-o/2),s:o})}return Tm(i)}var Em=(n,e,t)=>{let i=2*Math.PI*n,r=2*e+t*i,a=t*i*r,s=1/(1+a);return{rate:i/r,mass:a*s,keep:s}},cc={rate:0,mass:1,keep:0},T1=n=>{let[e,t,i,r,a,s]=n,o=r*s-a*a,c=i*a-t*s,l=t*a-i*r,h=1/(e*o+t*c+i*l||1e-12);return[o*h,c*h,l*h,(e*s-i*i)*h,(t*i-e*a)*h,(e*r-t*t)*h]},A1=(n,e)=>[n[0]*e[0]+n[1]*e[1]+n[2]*e[2],n[1]*e[0]+n[3]*e[1]+n[4]*e[2],n[2]*e[0]+n[4]*e[1]+n[5]*e[2]];function Cm(n,e,{land:t=null}={}){let i=new Map,r=[],a=[];for(let y of e){let U=y.loose,{half:D}=y,C=y.ball||0,I={id:y.id,box:y,half:D,r:C,p:[...y.pos],v:[0,0,0],w:[0,0,0],axes:y.axes,I:[0,0,0,0,0,0],im:0,min:y.min,max:y.max,grip:U?U.grip:.6,bounce:U?U.bounce:0,awake:!!U,rest:0};if(U){let N=U.weight,[X,J,W]=D.map($=>4*$*$);Object.assign(I,{m:N,im:1/N,il:C?[2.5/N/C/C,2.5/N/C/C,2.5/N/C/C]:[12/N/(J+W),12/N/(X+W),12/N/(X+J)],volume:b1({type:C?"ball":"box",size:D.map($=>$*2)}),q:Sm(y.axes),home:[...y.pos]}),I.homeQ=I.q,I.prevP=[...I.p],I.prevQ=I.q,I.axes=y.axes=y.axes.map($=>[...$]),y.spin=[0,0,0],y.body=I,lc(I),a.push(I)}else r.push(I);i.set(I.id,I)}r.sort((y,U)=>y.min[0]-U.min[0]);let s=r.reduce((y,U)=>Math.max(y,U.box.mobile?0:U.max[0]-U.min[0]),0),o=r.filter(y=>!y.box.mobile),c=r.filter(y=>y.box.mobile),l={id:null,p:[0,0,0],v:[0,0,0],w:[0,0,0],axes:[[1,0,0],[0,1,0],[0,0,1]],q:[0,0,0,1],I:[0,0,0,0,0,0],im:0,half:[0,0,0],r:0,grip:.8,bounce:0},h=(n.joints||[]).map(y=>{let U=i.get(y.a),D=y.b?i.get(y.b):l;if(!U?.im||!D)return null;let C=y.from||y.at,I=y.to||y.at,N=cd(y.axis||[0,1,0]),X={...y,a:U,b:D,la:ta(U,Ye(C,U.p)),lb:ta(D,Ye(I,D.p)),J:[0,0,0],T:[0,0,0],M:0,L:0};return D.q||(D.q=Sm(D.axes)),X.xa=ta(U,N),X.xb=ta(D,N),X.rel=Qr(to(U.q),D.q),X}).filter(Boolean),u=(y,U)=>y.id<U.id?`${y.id}|${U.id}`:`${U.id}|${y.id}`,p=new Set(h.filter(y=>y.b!==l).map(y=>u(y.a,y.b))),d=new Map,g=null,f=y=>{if(y.im&&(y.rest=0,!y.awake)){y.awake=!0;for(let U of d.values())U.a===y?f(U.b):U.b===y&&f(U.a);for(let U of h)U.a===y?f(U.b):U.b===y&&f(U.a)}};function _(y){let U=new Map;for(let[C,I]of d)!I.b.awake&&!I.a.im&&!I.a.box?.mobile&&!I.a.box?.off&&!I.b.box.off&&U.set(C,I);let D=(C,I)=>{if(C.box.off||I.box.off)return;if(!C.awake&&!I.awake&&!C.moving){let W=d.get(u(C,I));W&&U.set(u(C,I),W);return}let N=eo;for(let W=0;W<3;W++)if(C.min[W]-N>I.max[W]||I.min[W]-N>C.max[W])return;let X=u(C,I);if(p.has(X))return;C.im&&C.id>I.id&&([C,I]=[I,C]);let J=w1(C,I,N+Math.min(.2,Math.hypot(...Ye(I.v,C.v))*y));J&&m(U,X,C,I,J.points.map(W=>({...W,n:J.n})))};a.sort((C,I)=>C.min[0]-I.min[0]);for(let C=0;C<a.length;C++){let I=a[C];for(let W=C+1;W<a.length&&a[W].min[0]-eo<=I.max[0];W++)D(I,a[W]);for(let W of c)D(W,I);if(!I.awake||I.box.off)continue;let N=0,X=o.length,J=I.min[0]-s-eo;for(;N<X;){let W=N+X>>1;o[W].min[0]<J?N=W+1:X=W}for(;N<o.length&&o[N].min[0]-eo<=I.max[0];N++)D(o[N],I);if(t){let W=E1(t,I,eo+Math.min(.2,Math.hypot(...I.v)*y));W.length&&m(U,`|land|${I.id}`,l,I,W)}}d=U}function m(y,U,D,C,I){let N=d.get(U)?.points||[],X=Math.sqrt(D.grip*C.grip),J=Math.max(D.bounce,C.bounce);y.set(U,{a:D,b:C,grip:X,bounce:J,points:I.map(({p:W,s:$,n:H})=>{let V=Ye(W,D.p),Z=Ye(W,C.p),ee=ta(D,V),oe=ta(C,Z),fe=N.find(R=>Math.hypot(...Ye(R.lb,oe))<.05),re=cd(Math.abs(H[1])<.9?un(H,[0,1,0]):un(H,[1,0,0])),G=un(H,re);return{s:$,n:H,t1:re,t2:G,ra:V,rb:Z,la:ee,lb:oe,gap:$-qe(Ye(Z,V),H)-qe(Ye(C.p,D.p),H),J:fe?.J||0,J1:fe?.J1||0,J2:fe?.J2||0,most:0,m:1/($i(D,V,H)+$i(C,Z,H)),m1:1/($i(D,V,re)+$i(C,Z,re)),m2:1/($i(D,V,G)+$i(C,Z,G)),hit:qe(Ye(si(C,Z),si(D,V)),H)}})})}function v(y){let U=new Map(a.map(N=>[N,N])),D=N=>{for(;U.get(N)!==N;)U.set(N,U.get(U.get(N))),N=U.get(N);return N},C=(N,X)=>{if(N.im&&X.im)U.set(D(N),D(X));else{let[J,W]=N.im?[X,N]:[N,X];J.moving&&(W.rest=0)}};for(let N of d.values())C(N.a,N.b);for(let N of h)C(N.a,N.b),N.motor&&(N.a.rest=0);let I=new Map;for(let N of a){N.awake&&(N.rest=Math.hypot(...N.v)<.06&&Math.hypot(...N.w)<.1&&g?.body!==N?N.rest+y:0);let X=D(N);I.set(X,Math.min(I.get(X)??1/0,N.rest))}for(let N of a){let X=I.get(D(N))>.6;X&&N.awake&&(N.v.fill(0),N.w.fill(0)),!X&&!N.awake&&(N.rest=0),N.awake=!X}}function M(y,U,D,C,I){let N=y.motor;if(!N||U[1]>-y.half[1]*.7||C*qe(y.axes[1],D)<.55)return;let X=N.speed-N.turn*U[0],J=N.turn*U[2];for(let W=0;W<3;W++)I[W]-=C*(X*y.axes[2][W]+J*y.axes[0][W])}function b(y,U,D,C){let{a:I,b:N}=y;for(let X of y.points){let{n:J,t1:W,t2:$,ra:H,rb:V}=X,Z=X.gap+qe(Ye(N.p,I.p),J)+qe(Ye(Gn(N,X.lb),Gn(I,X.la)),J),ee=C&&Z<0?D:cc,oe=Z>0?Z/U:C?Math.max(D.rate*Z,-3):0,fe=Ye(si(N,V),si(I,H)),re=Math.max(0,X.J-X.m*ee.mass*(qe(fe,J)+oe)-ee.keep*X.J),G=re-X.J;if(X.J=re,re>X.most&&(X.most=re),G){let O=[J[0]*G,J[1]*G,J[2]*G];$t(I,O,H,-1),$t(N,O,V,1),fe=Ye(si(N,V),si(I,H))}I.motor&&M(I,X.la,J,-1,fe),N.motor&&M(N,X.lb,J,1,fe);let R=X.J1-X.m1*qe(fe,W),z=X.J2-X.m2*qe(fe,$),Y=y.grip*X.J,A=Math.hypot(R,z);A>Y&&(R*=Y/A,z*=Y/A);let j=R-X.J1,q=z-X.J2;if(X.J1=R,X.J2=z,j||q){let O=[W[0]*j+$[0]*q,W[1]*j+$[1]*q,W[2]*j+$[2]*q];$t(I,O,H,-1),$t(N,O,V,1)}}}function S(y,U,D,C,I,N,X=-1/0,J=1/0){let W=1/(qe(D,Zi(y,D))*(y.im?1:0)+qe(D,Zi(U,D))*(U.im?1:0)),$=ea(I-W*N.mass*(qe(Ye(U.w,y.w),D)+N.rate*C)-N.keep*I,X,J),H=$-I;return Ai(y,D,-H),Ai(U,D,H),$}let x=y=>{let U=Qr(to(y.rel),Qr(to(y.a.q),y.b.q)),D=2*Math.atan2(qe(U,y.xb),U[3]);return Math.atan2(Math.sin(D),Math.cos(D))};function T(y,U,D,C){let{a:I,b:N}=y;if(C){if(y.ra=Gn(I,y.la),y.rb=Gn(N,y.lb),y.c=Ye(tn(N.p,y.rb,1),tn(I.p,y.ra,1)),y.type==="rope"||y.type==="spring")y.len=Math.hypot(...y.c),y.n=y.len>1e-4?y.c.map($=>$/y.len):[0,1,0],y.k=$i(I,y.ra,y.n)+$i(N,y.rb,y.n);else{let $=[I,N].reduce((H,V,Z)=>{if(!V.im)return H;let[ee,oe,fe]=Z?y.rb:y.ra,re=V.I,G=[[0,-fe,oe],[fe,0,-ee],[-oe,ee,0]],R=[[re[0],re[1],re[2]],[re[1],re[3],re[4]],[re[2],re[4],re[5]]],z=(Y,A)=>{let j=0;for(let q=0;q<3;q++)for(let O=0;O<3;O++)j+=G[Y][q]*R[q][O]*G[A][O];return j};return[H[0]+V.im+z(0,0),H[1]+z(0,1),H[2]+z(0,2),H[3]+V.im+z(1,1),H[4]+z(1,2),H[5]+V.im+z(2,2)]},[0,0,0,0,0,0]);if(y.K=T1($),y.type==="hinge")y.n=Gn(I,y.xa),y.u=cd(Math.abs(y.n[1])<.9?un(y.n,[0,1,0]):un(y.n,[1,0,0])),y.t=un(y.n,y.u),y.e=un(y.n,Gn(N,y.xb)),y.limit!==void 0&&(y.angle=x(y));else{let H=Qr(N.q,to(Qr(I.q,y.rel))),V=H[3]<0?-2:2;y.e=[H[0]*V,H[1]*V,H[2]*V]}}if(y.type==="rope"||y.type==="spring"){let $=y.n.map(H=>H*y.M);$t(I,$,y.ra,-1),$t(N,$,y.rb,1)}else $t(I,y.J,y.ra,-1),$t(N,y.J,y.rb,1),(y.type==="hinge"?[y.u,y.t]:[[1,0,0],[0,1,0],[0,0,1]]).forEach((H,V)=>{Ai(I,H,-y.T[V]),Ai(N,H,y.T[V])}),y.type==="hinge"&&(Ai(I,y.n,-y.M-y.L),Ai(N,y.n,y.M+y.L))}let X=()=>Ye(si(N,y.rb),si(I,y.ra));if(y.type==="rope"||y.type==="spring"){let $=qe(X(),y.n),H=y.len-y.length,V;if(y.type==="spring"){let ee=y.strength,oe=2*.06*Math.sqrt(ee/y.k),fe=1/(U*(oe+U*ee));V=y.M-($+H*U*ee*fe+fe*y.M)/(y.k+fe)}else{let ee=H<0?H/U:D.rate*H,oe=H<0?cc:D;V=Math.min(0,y.M-oe.mass/y.k*($+ee)-oe.keep*y.M)}let Z=y.n.map(ee=>ee*(V-y.M));y.M=V,$t(I,Z,y.ra,-1),$t(N,Z,y.rb,1);return}if(y.type==="hinge"){if(y.motor){let $=1/(qe(y.n,Zi(I,y.n))+qe(y.n,Zi(N,y.n))),H=-y.motor*Math.PI/180,V=ea(y.M+$*(H-qe(Ye(N.w,I.w),y.n)),-4e3*U,4e3*U);Ai(I,y.n,-(V-y.M)),Ai(N,y.n,V-y.M),y.M=V}if(y.limit!==void 0){let $=y.limit*Math.PI/180,H=Math.abs(y.angle)-$,V=Math.sign(y.angle)||1,Z=H<0?cc:D,ee=1/(qe(y.n,Zi(I,y.n))+qe(y.n,Zi(N,y.n))),oe=qe(Ye(N.w,I.w),y.n)*V,fe=Math.min(0,y.L*V-ee*Z.mass*(oe+(H<0?H/U:D.rate*H))-Z.keep*y.L*V)*V;Ai(I,y.n,-(fe-y.L)),Ai(N,y.n,fe-y.L),y.L=fe}y.T[0]=S(I,N,y.u,qe(y.e,y.u),y.T[0],D),y.T[1]=S(I,N,y.t,qe(y.e,y.t),y.T[1],D)}else[[1,0,0],[0,1,0],[0,0,1]].forEach(($,H)=>{y.T[H]=S(I,N,$,y.e[H],y.T[H],D)});let J=X(),W=A1(y.K,J.map(($,H)=>$+D.rate*y.c[H])).map(($,H)=>-D.mass*$-D.keep*y.J[H]);y.J=tn(y.J,W,1),$t(I,W,y.ra,-1),$t(N,W,y.rb,1)}function L(y,U,D){let C=n.water.level;if(y.min[1]>C)return;let I=y.max[1]-y.min[1],N=y.volume/8,X=0;for(let W of[-.5,.5])for(let $ of[-.5,.5])for(let H of[-.5,.5]){let V=y.r?[W*y.r,$*y.r,H*y.r]:Gn(y,[W*y.half[0],$*y.half[1],H*y.half[2]]),Z=ea((C-(y.p[1]+V[1]))/(I/2)+.5,0,1);Z&&(X+=Z/8,$t(y,[0,bm*N*Z*D*U,0],V,1))}let J=Math.exp(-U*X*Math.max(1.2,.8*bm*y.volume*y.im));for(let W=0;W<3;W++)y.v[W]*=J,y.w[W]*=J}function P(y,U=9.81){for(let W of c){W.moving=Math.hypot(...W.box.vel)>1e-6;for(let $=0;$<3;$++)W.p[$]=W.box.prev[$],W.v[$]=W.box.vel[$]}for(let W of a)W.prevP=[...W.p],W.prevQ=W.q;for(let W of a)if(W.box.loose.drive){let $=W.box.loose.drive,H=W.controls;if(W.controls=null,!H||W.box.off){W.motor=null;continue}let V=H.brake?0:H.throttle,Z=$.speed*V*(V<0?.5:1),ee=qe(W.v,W.axes[2]),oe=y*(H.brake?18:V?$.acceleration:2);W.motor={speed:ee+ea(Z-ee,-oe,oe),turn:H.brake?0:-H.steer*$.steering*Math.PI/180},(V||H.steer||H.brake)&&f(W)}g&&f(g.body),_(y),v(y);let D=y/ld,C=Em(Math.min(30,.25/D),10,D),I=Em(Math.min(60,.25/D),2,D),N=[...d.values()].filter(W=>W.a.awake||W.b.awake),X=h.filter(W=>(W.a.awake||W.b.im&&W.b.awake)&&!W.a.box.off&&!W.b.box?.off),J=a.filter(W=>W.awake&&!W.box.off);for(let W=0;W<ld;W++){for(let $ of J){g?.body===$?B($,D):$.v[1]-=U*D,n.water&&L($,D,U);let H=Math.hypot(...$.w),V=H>40?40/H:1,Z=(1-.12*D)*V;for(let ee=0;ee<3;ee++)$.v[ee]*=1-.01*D,$.w[ee]*=Z}for(let $ of N)for(let H of $.points)if(H.J||H.J1||H.J2){let V=[0,1,2].map(Z=>H.n[Z]*H.J+H.t1[Z]*H.J1+H.t2[Z]*H.J2);$t($.a,V,H.ra,-1),$t($.b,V,H.rb,1)}for(let $ of X)T($,D,I,!0);for(let $ of N)b($,D,C,!0);for(let $ of c)for(let H=0;H<3;H++)$.p[H]+=$.v[H]*D;for(let $ of J){for(let ee=0;ee<3;ee++)$.p[ee]+=$.v[ee]*D;let H=Qr([$.w[0]*D/2,$.w[1]*D/2,$.w[2]*D/2,0],$.q),V=$.q.map((ee,oe)=>ee+H[oe]),Z=Math.hypot(...V);$.q=V.map(ee=>ee/Z),lc($)}for(let $ of X)T($,D,cc,!1);for(let $ of N)b($,D,C,!1)}for(let W of N){let $=0;for(let H of W.points){if($+=H.J,!W.bounce||H.hit>-M1||!H.most)continue;let V=qe(Ye(si(W.b,H.rb),si(W.a,H.ra)),H.n),Z=Math.max(0,H.J-H.m*(V+W.bounce*H.hit)),ee=H.n.map(oe=>oe*(Z-H.J));H.J=Z,$t(W.a,ee,H.ra,-1),$t(W.b,ee,H.rb,1)}for(let H of[W.a,W.b])if(H.r&&H.im&&$){let V=Math.hypot(...H.w),Z=.012*H.r*$*ld*H.il[0],ee=V?Math.max(0,1-Z/V):0;for(let oe=0;oe<3;oe++)H.w[oe]*=ee}}for(let W of J)(!W.p.every(Number.isFinite)||W.p[1]<-20)&&(W.p=[...W.home],W.q=W.homeQ,W.v.fill(0),W.w.fill(0),W.prevP=[...W.p],W.prevQ=W.q,lc(W),g?.body===W&&(g=null)),W.box.loose.drive&&(W.travel=(W.travel||0)+qe(Ye(W.p,W.prevP),W.axes[2]),W.heading=(W.heading||0)+W.w[1]*y),E(W,y);for(let W of a)W.awake||(W.box.vel.fill(0),W.box.spin.fill(0))}function E(y,U){let{box:D}=y;for(let C=0;C<3;C++){let I=y.r||y.half[0]*Math.abs(y.axes[0][C])+y.half[1]*Math.abs(y.axes[1][C])+y.half[2]*Math.abs(y.axes[2][C]);D.pos[C]=y.p[C],D.min[C]=y.p[C]-I,D.max[C]=y.p[C]+I,D.vel[C]=(y.p[C]-y.prevP[C])/U,D.spin[C]=y.w[C]}}function B(y,U){let D=Ye(g.at,y.p).map((X,J)=>ea(X*14,-9,9)+(g.vel?.[J]||0)),C=1-Math.exp(-30*U);for(let X=0;X<3;X++)y.v[X]+=(D[X]-y.v[X])*C;let I=Qr(g.q,to(y.q)),N=I[3]<0?-2:2;for(let X=0;X<3;X++)y.w[X]+=(ea(I[X]*N*10,-8,8)-y.w[X])*C}return{bodies:a,joints:h,step:P,wake:f,get asleep(){return a.every(y=>!y.awake)},push(y,U,D){f(y),$t(y,U,Ye(D,y.p),1)},ease:(y,U,D)=>$i(y,Ye(U,y.p),D),velocity:(y,U)=>si(y,Ye(U,y.p)),ends:y=>[tn(y.a.p,Gn(y.a,y.la),1),tn(y.b.p,Gn(y.b,y.lb),1)],axis:y=>Gn(y.a,y.xa),tangled(){return _(0),[...d.values()].filter(y=>y.points.some(U=>U.s<-.04)).map(y=>[y.a.id,y.b.id])},toggled(y){let U=i.get(y.id);if(U){for(let D of d.values())D.a===U?f(D.b):D.b===U&&f(D.a);for(let D of h)D.a===U?f(D.b):D.b===U&&f(D.a);if(y.off){g?.body===U&&(g=null);return}U.im&&(U.q=U.homeQ,this.put(U,U.home));for(let D of a)D!==U&&[0,1,2].every(C=>D.min[C]<y.max[C]+.1&&D.max[C]>y.min[C]-.1)&&f(D)}},put(y,U){y.p=[...U],y.v.fill(0),y.w.fill(0),y.prevP=[...y.p],y.prevQ=y.q,lc(y),E(y,1),f(y)},hold(y){g=y?{body:y,at:[...y.p],q:y.q,vel:null}:null,y&&f(y)},carry(y,U,D){g&&(g.at=y,g.q=[0,Math.sin(U/2),0,Math.cos(U/2)],g.vel=D)},get held(){return g?.body||null}}}var Hn=(n,e,t)=>Math.min(t,Math.max(e,n)),oi=(n,e)=>n[0]*e[0]+n[1]*e[1]+n[2]*e[2],Lm=Object.freeze({height:1.7,walkSpeed:1.8,runSpeed:4.5,jumpHeight:1.2,gravity:9.81,maxSlope:45,step:.35,airControl:.35}),C1=30,no=.1,R1=.12,P1=.6,I1=.5,L1=.7,D1=.76,Rm=.12,Pm=[[0,0],...Array.from({length:8},(n,e)=>[Math.cos(e*Math.PI/4),Math.sin(e*Math.PI/4)])],hc=(n,e)=>Math.sqrt(2*n*e);var N1=450,U1=40,O1=1.3,Im={id:"land"};function Dm(n){let e=[],t=[],i=new Map,r=null,a=null,s=[],o={version:0};function c(v){n=v,s=[],o.version++,r=n.terrain?gm(n.terrain):null;let M=n.plants?xm(n.plants,(S,x)=>r?Ti(r,S,x):0):[],b=lm(n);i.clear();for(let S of n.objects){let x=l(S);x.mobile=!x.loose&&(!!x.motion||b.has(S.id)),i.set(S.id,x)}e.splice(0,e.length,...n.objects.filter(S=>S.solid).map(S=>i.get(S.id)),...M.map(l)),t.splice(0,t.length,...[...i.values()].filter(S=>S.mobile)),a=e.some(S=>S.loose)?Cm(n,e,{land:r}):null}let l=v=>{let M=_m(v.rot),b=v.size.map(x=>x/2),S=[0,1,2].map(x=>M.reduce((T,L,P)=>T+Math.abs(L[x])*b[P],0));return{id:v.id,base:v.pos,pos:[...v.pos],prev:[...v.pos],vel:[0,0,0],motion:v.motion,clock:0,offset:[0,0,0],off:!1,stopped:!1,dark:!1,loose:v.physics,isSolid:v.solid!==!1,ball:v.type==="ball"?b[0]:0,axes:M,half:b,reach:S,min:v.pos.map((x,T)=>x-S[T]),max:v.pos.map((x,T)=>x+S[T])}};function h(v){let M=!1,b=x=>{let T=Math.min(1,(x.t+v)/x.seconds),L=T*T*(3-2*T);return x.from.map(P=>P.map((E,B)=>E+(x.by[B]-E)*L))},S=new Map;for(let x of s)b(x).forEach((T,L)=>S.set(x.parts[L],T.map((P,E)=>P-x.parts[L].offset[E])));for(let x of[...s]){let T=Math.min(1,(x.t+v)/x.seconds),L=b(x);o.guard&&x.parts.some((P,E)=>!P.off&&P.isSolid&&o.guard(P,L[E].map((B,y)=>B-P.offset[y]),S))||(x.t+=v,x.parts.forEach((P,E)=>{P.offset=L[E]}),T===1&&(s.splice(s.indexOf(x),1),M=!0))}for(let x of t){x.stopped||(x.clock+=v);let T=x.motion?Mm(x.motion,x.clock):0;for(let L=0;L<3;L++)x.prev[L]=x.pos[L],x.pos[L]=x.base[L]+x.offset[L]+(x.motion?x.motion.by[L]*T:0),x.vel[L]=(x.pos[L]-x.prev[L])/v,x.min[L]=x.pos[L]-x.reach[L],x.max[L]=x.pos[L]+x.reach[L]}M&&o.version++,a?.step(v,o.gravity)}function u(v,M,b,S=!1){let x=null,T=[0,1,2].map(E=>v[E]+Math.min(0,M[E]*b)),L=[0,1,2].map(E=>v[E]+Math.max(0,M[E]*b));for(let E of e){if(L[0]<E.min[0]||T[0]>E.max[0]||L[2]<E.min[2]||T[2]>E.max[2]||L[1]<E.min[1]||T[1]>E.max[1]||E.off||E.body&&(S||a.held===E.body))continue;let B=[v[0]-E.pos[0],v[1]-E.pos[1],v[2]-E.pos[2]];if(E.ball){let N=oi(B,M),X=oi(B,B)-E.ball**2,J=N*N-X,W=-N-Math.sqrt(Math.max(0,J));J>=0&&W>=0&&W<=b&&(!x||W<x.t)&&(x={t:W,normal:B.map(($,H)=>($+M[H]*W)/E.ball),id:E.id,box:E});continue}let y=-1/0,U=1/0,D=0,C=1,I=!1;for(let N=0;N<3;N++){let X=oi(B,E.axes[N]),J=oi(M,E.axes[N]),W=E.half[N];if(Math.abs(J)<1e-9){if(Math.abs(X)>W){I=!0;break}continue}let $=(-Math.sign(J)*W-X)/J,H=(Math.sign(J)*W-X)/J;$>y&&(y=$,D=N,C=-Math.sign(J)),U=Math.min(U,H)}I||y>U||y<0||y>b||x&&y>=x.t||(x={t:y,normal:E.axes[D].map(N=>N*C),id:E.id,box:E})}let P=r&&ym(r,v,M,x?x.t:b);return P?{...P,id:Im.id,box:Im}:x}function p(v,M,b,S,x){let T=[];for(let P of e){if(v+x<P.min[0]||v-x>P.max[0]||M+x<P.min[2]||M-x>P.max[2]||S+x<P.min[1]||b-x>P.max[1]||P.off||P.body&&a.held===P.body)continue;if(P.ball){let J=Hn(P.pos[1],b,S),W=[v-P.pos[0],J-P.pos[1],M-P.pos[2]],$=Math.hypot(...W);$<x+P.ball&&T.push({normal:$>1e-6?W.map(H=>H/$):[0,1,0],depth:x+P.ball-$,box:P});continue}let E=J=>P.axes.map(W=>oi([v-P.pos[0],J-P.pos[1],M-P.pos[2]],W)),B=J=>Math.hypot(...E(J).map((W,$)=>W-Hn(W,-P.half[$],P.half[$]))),y=b,U=S;for(let J=0;J<24;J++){let W=y+(U-y)/3,$=U-(U-y)/3;B(W)<=B($)?U=$:y=W}let D=E((y+U)/2),C=D.map((J,W)=>J-Hn(J,-P.half[W],P.half[W])),I=Math.hypot(...C);if(I>=x)continue;let N,X;if(I>1e-6)N=C.map(J=>J/I),X=x-I;else{let J=D.map(($,H)=>P.half[H]-Math.abs($)),W=J.indexOf(Math.min(...J));N=[0,0,0],N[W]=Math.sign(D[W])||1,X=J[W]+x}T.push({normal:[0,1,2].map(J=>N[0]*P.axes[0][J]+N[1]*P.axes[1][J]+N[2]*P.axes[2][J]),depth:X,box:P})}let L=r&&oc(r,v,M,b,S,x);return L&&T.push(L),T}function d(v,M,b,S,x,T=1/0){if(M<v.min[0]-T||M>v.max[0]+T||b<v.min[2]-T||b>v.max[2]+T||x<v.min[1]-T||S>v.max[1]+T)return 1/0;if(v.ball)return Math.max(0,Math.hypot(M-v.pos[0],Hn(v.pos[1],S,x)-v.pos[1],b-v.pos[2])-v.ball);let L=B=>Math.hypot(...v.axes.map((y,U)=>{let D=oi([M-v.pos[0],B-v.pos[1],b-v.pos[2]],y);return D-Hn(D,-v.half[U],v.half[U])})),P=S,E=x;for(let B=0;B<20;B++){let y=P+(E-P)/3,U=E-(E-P)/3;L(y)<=L(U)?E=U:P=y}return L((P+E)/2)}function g(v,M,b,S,x,T,L){let P=d(v,b,S,x,T,L),E=d(v,b-M[0],S-M[2],x-M[1],T-M[1],L);return E<L&&E<P-1e-4&&!(M[1]>0&&v.max[1]<=x)}function f(v,M){let b=i.get(v);!b||b.off===M||(b.off=M,a?.toggled(b),b.isSolid&&!b.loose&&o.version++)}function _(v,M,b){let S=v.map(x=>i.get(x)).filter(x=>x?.mobile);S.length&&(s=s.map(x=>{let T=x.parts.map((L,P)=>P).filter(L=>!S.includes(x.parts[L]));return{...x,parts:T.map(L=>x.parts[L]),from:T.map(L=>x.from[L])}}).filter(x=>x.parts.length),s.push({parts:S,from:S.map(x=>[...x.offset]),by:M,t:0,seconds:b}),o.version++)}let m=(v,M)=>{let{vel:b,spin:S}=v;if(!S)return b;let[x,T,L]=M.map((P,E)=>P-v.pos[E]);return[b[0]+S[1]*L-S[2]*T,b[1]+S[2]*x-S[0]*L,b[2]+S[0]*T-S[1]*x]};return Object.assign(o,{gravity:Lm.gravity,speedOf:m,reset:()=>c(n),load:c,boxes:e,movers:t,step:h,raycast:u,overlaps:p,gap:d,touching:g,setOff:f,slide:_,part:v=>i.get(v),parts:i,guard:null,near:null}),Object.defineProperties(o,Object.getOwnPropertyDescriptors({get physics(){return a},get scene(){return n},get land(){return r},get water(){return n.water?n.water.level:-1/0}})),c(n),o}function Nm(n,e={},{home:t=()=>n.scene.spawn,hands:i=!0}={}){let r={...Lm,...e},a=t(),s={pos:[...a.pos],vel:[0,0,0],yaw:a.yaw*Math.PI/180,grounded:!1,sliding:!1,blocked:!1,crouched:!1,swimming:!1,state:"fall",landings:0,respawns:0,config:r,place:null},o=0,c=0,l=0,h=null,u=null,p=[0,0],d=()=>Hn(r.height*.17,.1,.45),g=()=>r.height*(s.crouched?P1:1),f=()=>Math.min(r.step,r.height*(s.crouched?.2:.3)),_=()=>r.height*.2,m=C=>C[1]>=Math.cos(r.maxSlope*Math.PI/180)-1e-6;function v(C,I){let N=null;for(let X=0;X<Pm.length;X++){let[J,W]=Pm[X],$=d()*.6,H=n.raycast([s.pos[0]+J*$,C,s.pos[2]+W*$],[0,-1,0],I);if(!H)continue;let V={y:C-H.t,normal:H.normal,box:H.box};if(X===0)return V;m(V.normal)&&(!N||V.y>N.y)&&(N=V)}return N}let M=()=>n.speedOf(u,s.pos),b=()=>70*(r.height/1.7)**3;function S(){if(!u)return;let C=M();p=[C[0],C[2]],s.vel[0]+=p[0],s.vel[2]+=p[1],u=null}function x(){let C=d(),I=s.pos[1]+f()+C;return!n.overlaps(s.pos[0],s.pos[2],I,Math.max(I,s.pos[1]+r.height-C),C-.02).length}function T(C,I,N,X,J){let{physics:W}=n,$=C.body,H=Math.min($.p[1],(Math.max(X,C.min[1])+Math.min(J,C.max[1]))/2),V=[s.pos[0]-I[0]*d(),Hn(H,C.min[1],C.max[1]),s.pos[2]-I[2]*d()],Z=s.vel.map((oe,fe)=>oe+(u&&u!==C?M()[fe]:0)),ee=oi(Z,I)-oi(W.velocity($,V),I);return ee<0&&W.push($,I.map(oe=>oe*-Math.min(-ee/(1/b()+W.ease($,V,I)),N1*N+.15*b()*Math.max(0,-ee-1))),V),oi(W.velocity($,V),I)}function L(C){let I=d(),N=s.grounded?f():Rm;for(let X=0;X<4;X++){let J=s.pos[1]+N+I,W=n.overlaps(s.pos[0],s.pos[2],J,Math.max(J,s.pos[1]+g()-I),I);if(n.near)for(let R of n.near(s)){let z=s.pos[0]-R.pos[0],Y=s.pos[2]-R.pos[2],A=Math.hypot(z,Y),j=I+R.radius;A<j&&s.pos[1]<R.pos[1]+R.tall&&s.pos[1]+g()>R.pos[1]&&W.push({normal:A>1e-4?[z/A,0,Y/A]:[1,0,0],depth:j-A,box:null})}if(!W.length)return;let{normal:$,depth:H,box:V}=W.reduce((R,z)=>z.depth>R.depth?z:R),Z=Math.hypot($[0],$[2]);if(m($)){s.pos[1]+=Math.min(H/$[1],I)+1e-5,s.vel[1]=Math.max(0,s.vel[1]);continue}let ee=Z>.05&&($[1]>=0||s.grounded),oe=ee?[$[0]/Z,0,$[2]/Z]:$,fe=(ee?H/Z:H)+1e-5;for(let R=0;R<3;R++)s.pos[R]+=oe[R]*Math.min(fe,I);let re=V?.body?Math.min(6,T(V,oe,C,J-I,s.pos[1]+g())):0,G=oi(s.vel,oe)-re;if(G<0)for(let R=0;R<3;R++)s.vel[R]-=oe[R]*G;ee&&(s.blocked=!0)}}function P(C,I){let N=(n.water-s.pos[1])/r.height,X=s.swimming=N>L1;X&&(s.grounded&&S(),s.grounded=!1);let J=Math.hypot(I.x,I.z),W=J>1?1/J:1,$=s.crouched?r.walkSpeed*I1:I.run?r.runSpeed:r.walkSpeed,H=X?(I.run?1.1:.75)*r.walkSpeed:$*(1-.5*Hn((N-.15)/.5,0,1)),V=[I.x*W*H,I.z*W*H];if(!s.grounded&&!X&&(V[0]+=p[0],V[1]+=p[1]),h){let A=V[0]*h[0]+V[1]*h[2],j=h[0]**2+h[2]**2;A<0&&(V[0]-=h[0]*A/j,V[1]-=h[2]*A/j)}let Z=Math.max(6,H*8)*(s.grounded||X?1:r.airControl)*C,ee=V[0]-s.vel[0],oe=V[1]-s.vel[2],fe=Math.hypot(ee,oe);if(fe>1e-9&&!(h&&J<.01)&&(s.vel[0]+=ee*Math.min(1,Z/fe),s.vel[2]+=oe*Math.min(1,Z/fe)),l>0&&(c<=no||X)){let A=u?Math.max(0,M()[1]):0;S(),s.vel[1]=hc(r.gravity,r.jumpHeight)+A,s.grounded=!1,c=no+1,l=0,h=null}l-=C;let re=s.pos[1],G=s.vel[1],[R,,z]=s.pos;X?s.vel[1]+=(Hn((N-D1)*r.height,-.5,.5)*16-s.vel[1]*5)*C:s.grounded||(s.vel[1]=Math.max(-C1,s.vel[1]-r.gravity*C)),s.pos[0]+=s.vel[0]*C,s.pos[2]+=s.vel[2]*C,s.grounded||(s.pos[1]+=(G+s.vel[1])/2*C);for(let A of[0,2])s.pos[A]=Hn(s.pos[A],-n.scene.bounds,n.scene.bounds);L(C);let Y=s.grounded;if(s.grounded=s.sliding=!1,h=null,s.vel[1]<=1e-6){let A=Math.hypot(s.vel[0],s.vel[2])*C*Math.tan(Math.min(80,r.maxSlope)*Math.PI/180)+.005,j=Y?re+f()+A:Math.max(re,s.pos[1])+Rm,q=j-(Y?re-_():s.pos[1]-.001),O=v(j,q),te=({y:ae,box:se})=>{if(s.pos[1]=ae,s.vel[1]=0,s.grounded=!0,u=se.mobile||se.body?se:null,se.body){let pe=Y?0:Math.max(0,-G+M()[1]),Ee=1/b()+n.physics.ease(se.body,s.pos,[0,1,0]);n.physics.push(se.body,[0,-(b()*r.gravity*C+pe/Ee),0],s.pos)}if(!(Y||X)&&(s.landings++,p=[0,0],u)){let pe=M();s.vel[0]-=pe[0],s.vel[2]-=pe[2]}};if(O&&m(O.normal))te(O);else if(O&&O.y>=s.pos[1]-.02){let[ae,se,pe]=O.normal,Ee=Math.hypot(ae,pe),Te=Math.max(0,O.y-s.pos[1])*se/Ee;s.pos[0]+=ae/Ee*(Te+1e-4),s.pos[2]+=pe/Ee*(Te+1e-4);let xe=oi(s.vel,O.normal);if(xe<0)for(let ue=0;ue<3;ue++)s.vel[ue]-=O.normal[ue]*xe;let Ne=v(j,q);Ne&&m(Ne.normal)?(te(Ne),s.blocked=!0):(h=O.normal,s.sliding=!0)}}n.land&&Ti(n.land,s.pos[0],s.pos[2])>s.pos[1]+.12&&Math.max(Math.abs(s.pos[0]),Math.abs(s.pos[2]))<n.land.half&&(s.pos[0]=R,s.pos[2]=z,s.vel[0]=s.vel[2]=0,s.pos[1]=Math.max(s.pos[1],Ti(n.land,R,z)),s.vel[1]=Math.max(0,s.vel[1]),s.blocked=!0),Y&&!s.grounded&&S(),c=s.grounded?0:c+C}let E=null,B=()=>i&&s.grounded&&u?.loose?.drive&&!u.off?u.body:null;function y(){E&&(E.controls=null),E=null}s.toggleDrive=()=>(E?y():!s.carrying&&!s.crouched&&(E=B()),!!E),Object.defineProperties(s,{rover:{get:B},driving:{get:()=>!!E&&E===B()}}),s.step=(C,I={})=>{E&&(E!==B()||I.jump)&&y(),E&&(E.controls={throttle:Hn(I.throttle||0,-1,1),steer:Hn(I.side||0,-1,1),brake:!!I.crouch},s.yaw=Math.atan2(E.axes[2][0],E.axes[2][2]),I={});let N={x:I.x||0,z:I.z||0,run:!!I.run};I.jump&&(l=R1),s.blocked=!1;let X=[...s.pos];if(n.gravity=r.gravity,s.grounded&&u){let $=M();for(let H=0;H<3;H++)s.pos[H]+=$[H]*C}I.crouch&&!s.swimming?s.crouched=!0:s.crouched&&x()&&(s.crouched=!1);let J=Math.max(1,Math.ceil(Math.max(Math.hypot(...s.vel),r.runSpeed)*C/(d()*.5)));for(let $=0;$<J;$++)P(C/J,N);if(Math.hypot(N.x,N.z)>.05){let $=Math.atan2(N.x,N.z)-s.yaw;s.yaw+=Math.atan2(Math.sin($),Math.cos($))*(1-Math.exp(-12*C))}E&&E!==B()&&y(),D(),s.pos[1]<-15&&(s.respawns++,s.respawn(s.place||t())),o=s.sliding&&Math.hypot(...s.pos.map(($,H)=>$-X[H]))<.004?o+C:0,o>.4&&(c=0);let W=Math.hypot(s.vel[0],s.vel[2]);return s.speed=W,s.state=s.swimming?"swim":s.grounded?W<.15?"idle":W<(r.walkSpeed+r.runSpeed)/2?"walk":"run":s.sliding?"slide":c<.08?s.state:s.vel[1]>0?"jump":"fall",s};let U=()=>{let C=n.physics.held,I=d()+.12+Math.max(...C.half),N=s.pos[1]+Math.max(r.height*.5,C.half[1]+.1);return[s.pos[0]+Math.sin(s.yaw)*I,N,s.pos[2]+Math.cos(s.yaw)*I]},D=()=>{let{physics:C}=n;if(!i||!C?.held)return;let I=U();if(Math.hypot(...I.map((X,J)=>X-C.held.p[J]))>1.6*Math.max(1,r.height/1.7)+Math.max(...C.held.half)){C.hold(null);return}C.carry(I,s.yaw,[s.vel[0],0,s.vel[2]])};return s.grab=()=>{let{physics:C}=n;if(!C)return{ok:!1,why:"none"};if(C.held)return C.hold(null),{ok:!0,held:null};let I=null,N=null;for(let X of C.bodies){if(X.box.off)continue;let J=X.p.map((H,V)=>Math.max(0,Math.abs(H-s.pos[V]-(V===1?r.height*.45:0))-(X.box.max[V]-X.box.min[V])/2)),W=Math.hypot(J[0],J[2]),$=(X.p[0]-s.pos[0])*Math.sin(s.yaw)+(X.p[2]-s.pos[2])*Math.cos(s.yaw);if(!(W>O1*r.height/1.7||J[1]>r.height*.5||$<0||u?.body===X)){if(X.m>U1||C.joints.some(H=>H.b===X||H.a===X)){N=X;continue}(!I||W<I.gap)&&(I={b:X,gap:W})}}return I?(C.hold(I.b),D(),{ok:!0,held:I.b.id}):{ok:!1,why:N?"heavy":"none"}},s.throwIt=()=>{let{physics:C}=n,I=C?.held;if(!I)return!1;C.hold(null);let N=Math.min(9,60/Math.sqrt(I.m));return I.v=[s.vel[0]+Math.sin(s.yaw)*N,N*.45,s.vel[2]+Math.cos(s.yaw)*N],!0},s.respawn=(C=t())=>{y(),s.pos=[...C.pos],s.vel=[0,0,0],s.yaw=C.yaw*Math.PI/180,s.grounded=s.crouched=s.swimming=!1,o=0,i&&n.physics?.hold(null),h=u=null,p=[0,0],c=no+1,l=0},s.moveTo=(C,I)=>{y(),s.pos=[...C],s.vel=[0,0,0],I!==void 0&&(s.yaw=I*Math.PI/180),s.grounded=!1,o=0,h=u=null,p=[0,0],c=no+1,l=0;let{physics:N}=n;if(i&&N?.held){let X=N.held;N.put(X,U()),D()}},s.launch=C=>{y(),S(),s.vel[1]=hc(r.gravity,C),s.grounded=!1,c=no+1,l=0,h=null},Object.defineProperties(s,{radius:{get:d},tall:{get:g},riding:{get:()=>u?.mobile&&(Math.hypot(...u.vel)>1e-6||u.motion&&!u.stopped)?u.id:null},deck:{get:()=>u},carrying:{get:()=>i&&!!n.physics?.held}}),s.speed=0,s.respawn(),s}var ud=256,dd=.75,Um=1.5,Om=24,Fm=2.6,F1=58;function B1(n,e,t,i,r,a){let s=i*.78,o=r-1;return[0,30,60].map((c,l)=>({id:`${n}-${l}`,type:"box",solid:!0,pos:[e,(o+a)/2,t],size:[s*2,a-o,s*2],rot:[0,c,0]}))}function Bm({ground:n,obstacles:e,radius:t,scale:i=1}){let r=ud+1,a=ud*dd/2,s=new Float32Array(r*r);for(let d=0;d<r;d++)for(let g=0;g<r;g++)s[d*r+g]=n(g*dd-a,d*dd-a);let o=e.flatMap((d,g)=>(d.tiers||[[d.r,d.top]]).flatMap(([f,_],m)=>B1(`${g}-${m}`,d.x,d.z,f,n(d.x,d.z),_))),c=Dm({bounds:t+1,spawn:{pos:[0,n(0,0),0],yaw:0},objects:o,terrain:fm({cells:ud,heights:s,paint:new Uint8Array(r*r)})}),l=Nm(c,{height:Fm*i,jumpHeight:Um,gravity:Om,maxSlope:F1},{hands:!1}),h=hc(Om,Um),u=!1,p={x:0,y:0,z:0,vx:0,vz:0,airborne:!1,tookOff:!1,flight:0,floor:0,onLand:!0,edge:!1,jump(){u=!0},place(d,g){l.pos=[d,n(d,g),g],l.vel=[0,0,0],u=!1,p.move(1/60,0,0,1)},move(d,g,f,_,m=i){if(!(d>0))return p;l.config.height=Fm*m,l.config.runSpeed=l.config.walkSpeed=_;let v=l.vel[1];c.step(d),l.step(d,{x:g/_,z:f/_,run:!0,jump:u}),p.tookOff=!l.grounded&&v<=.01&&l.vel[1]>h/2,u=!1;let M=Math.hypot(l.pos[0],l.pos[2]);if(p.edge=M>t,p.edge){let B=l.pos[0]/M,y=l.pos[2]/M,U=Math.max(0,l.vel[0]*B+l.vel[2]*y);l.pos[0]=B*t,l.pos[2]=y*t,l.vel[0]-=B*U,l.vel[2]-=y*U,l.grounded&&(l.pos[1]=n(l.pos[0],l.pos[2]))}if(![...l.pos,...l.vel].every(Number.isFinite))throw new Error("The player left the world.");let[b,S,x]=l.pos,T=Ti(c.land,b,x),L=n(b,x)-T,P=c.raycast([b,S+.3,x],[0,-1,0],40),E=P?S+.3-P.t:T;return Object.assign(p,{x:b,z:x,y:S+L,vx:l.vel[0],vz:l.vel[2],floor:E+L,onLand:E-T<.12,airborne:!l.grounded&&(l.state==="jump"||l.state==="fall"),flight:Math.min(1,Math.max(0,(h-l.vel[1])/(2*h)))}),p}};return p.place(0,0),p}var K=n=>document.querySelector(n),mt=n=>[...document.querySelectorAll(n)],{clamp:st,lerp:Ut,smoothstep:lt}=Jr,ke=Math.PI*2,Pt=[{name:"Verdara",biome:"Lush \xB7 Gentle",danger:1,color:"#68b976",blurb:"Rolling meadows and plenty of fruit. Most locals are curious, not hungry.",sky:10212810,nightSky:1518141,fog:12115408,nightFog:1782080,ground:5019740,accent:14217062,water:8378056,leaf:[6270549,7651426,5151306,8833371],trunk:6966580,rock:7373947,flowers:[16373102,16091805,13215231,16777215],tree:"round",predators:.12,hunger:1,dayLight:1},{name:"Emberune",biome:"Volcanic \xB7 Fierce",danger:3,color:"#e56d43",blurb:"Lava pools scorch the careless and predators hunt in the ash. Fortune favors the bold.",sky:9065033,nightSky:2363410,fog:9065546,nightFog:2757651,ground:7158051,accent:16753216,water:16734751,leaf:[12405049,13657146,10238512,14711356],trunk:3875616,rock:5718074,flowers:[16757575,16740419],tree:"spire",predators:.45,hunger:1.1,dayLight:.9,lava:!0},{name:"Lumora",biome:"Biolume \xB7 Strange",danger:2,color:"#5b70cf",blurb:"Endless twilight. Glowing fungi feed skittish, strange life that startles easily.",sky:2834552,nightSky:725040,fog:3296115,nightFog:1120826,ground:3229807,accent:7337168,water:7337168,leaf:[5494965,8052991,11635967,5494965],trunk:13620991,rock:4938374,flowers:[7337168,11635967,8052991],tree:"mushroom",glow:!0,predators:.28,hunger:1,dayLight:.55},{name:"Aridia",biome:"Desert \xB7 Sparse",danger:2,color:"#dcad5e",blurb:"Blazing dunes where hunger bites fast. The oasis is your lifeline.",sky:15253378,nightSky:2235706,fog:14068331,nightFog:2761792,ground:12158274,accent:14018920,water:6079446,leaf:[5737803,7052882,5210181],trunk:9071173,rock:10188104,flowers:[16748465,16765286],tree:"cactus",predators:.3,hunger:1.45,dayLight:1.05}],Vn={diet:[["Herbivore","\u{1F33F}",0],["Omnivore","\u{1F34E}",12],["Carnivore","\u{1F9B7}",18]],body:[["Cephalized","\u25CF",0],["Fusiform","\u2B2D",10],["Osteoderms","\u2B22",22]],mouth:[["Grinding","\u25E1",0],["Keratin Beak","\u25C7",8],["Carnassial","\u22C0",18]],legs:[["Plantigrade","\u2229",0],["Digitigrade","\u27CB",14],["Saltatorial","\u2301",18]]},Sr={diet:["Herbivores digest plant tissue only, but social species are easier to befriend.","Omnivores eat anything, though each meal is a little less efficient.","Carnivores gain the most from meat and hit harder, but timid prey flee sooner."],body:["Cephalization concentrates sensory structures at the anterior end.","A fusiform profile reduces drag and supports efficient forward locomotion.","Osteoderms are dermal bone plates that trade flexibility and speed for protection."],mouth:["Broad grinding surfaces process fibrous plant tissue.","A keratinized beak shears food without mineralized teeth.","Carnassial-like edges concentrate force for slicing animal tissue."],legs:["Plantigrade feet contact the ground from heel to toe for stability.","Digitigrade posture elevates the heel and lengthens effective stride.","Saltatorial hindlimbs store and release elastic energy for jumping."]},ao=["#d8ef66","#ff8b62","#75ded1","#a993e9","#f2d7a0","#e95d72","#6fb2ff","#f5b84b"],k1=["#d8ef66","#ff8b62","#75ded1","#a993e9","#f2d7a0","#e95d72","#8fd46b","#f5b84b","#6fb2ff","#c77dff","#ffd166","#4ecdc4"],ts=[{id:"fleet",name:"Fleet Feet",icon:"\u26A1",text:"+18% move speed per rank. Longer, springier legs."},{id:"thorn",name:"Thorn Hide",icon:"\u2726",text:"Take 25% less damage per rank. Grows dorsal thorns."},{id:"kindred",name:"Kindred Call",icon:"\u266B",text:"Wider harmony window and +1 pack size per rank. Grows a crest."},{id:"fang",name:"Apex Jaw",icon:"\u2694",text:"+2 bite damage per rank for you and your pack. Grows tusks."},{id:"senses",name:"Keen Senses",icon:"\u25C9",text:"+40% radar range per rank. Grows glowing antennae."},{id:"gut",name:"Iron Gut",icon:"\u2668",text:"Hunger drains 25% slower per rank. Rank 2 digests anything."}],eg=3,so=5,z1=100,wr=84,aa=7,oo=240,Cd="oddkin-wild-worlds-save-v2",as={curious:{label:"CURIOUS",mood:"Curious about you",window:1.35,hostile:!1},timid:{label:"TIMID",mood:"Skittish, ready to bolt",window:1,hostile:!1},territorial:{label:"TERRITORIAL",mood:"Guarding its ground",window:.85,hostile:!0},predator:{label:"PREDATOR",mood:"Sizing you up as prey",window:.62,hostile:!0}},wc=()=>({tail:0,reach:1,stride:1,height:1,eyes:0,coat:0,head:0,diet:0,body:0,mouth:0,legs:0,arms:0,legPairs:1,spine:1,width:1,color:ao[0],faceX:0,faceY:0}),Ec=()=>Object.fromEntries(ts.map(n=>[n.id,0])),w={screen:"planet",planet:0,name:"Pip",genome:wc(),tier:0,adapt:Ec(),bones:0,boneGoal:5,health:100,hunger:100,clock:oo*.08,player:{x:0,z:0},entities:[],species:[],journal:new Set,stats:{friends:0,defeats:0,bones:0,time:0},paused:!1,creatorMode:"new",victory:!1,keepExploring:!1};function Wn(n){return()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}var wn=(n,e)=>e[Math.floor(n()*e.length)],tg=n=>typeof n=="string"?parseInt(n.slice(1),16):n,at=(n,e,t,i)=>Math.hypot(n-t,e-i),Er=(n,e)=>Math.atan2(Math.sin(e-n),Math.cos(e-n)),Dn=[27,-22,9],G1=[Dn,[-38,30,7],[44,34,6],[-20,-52,7]],ss=[Dn],dc=Pt[0];function Tc(n,e){return n*(1+.105*Math.sin(3*e+n)+.065*Math.cos(5*e)+.035*Math.sin(9*e))}function hi(n,e,[t,i,r]){return Math.hypot(n-t,e-i)-Tc(r,Math.atan2(e-i,n-t))}function Oe(n,e){for(let t of ss){let[i,r,a]=t;if(Math.abs(n-i)>a+8||Math.abs(e-r)>a+8)continue;let s=hi(n,e,t);if(s<6){let o=ro(i,r)+.18+st(s*.19,-.48,.32);return Ut(o,ro(n,e),lt(s,1.5,6))}}return ro(n,e)}var li;function H1(){if(li)return li;let n=256,e=new Uint8Array(n*n*4),t=Wn(138),i=[4,12,32,96].map(r=>{let a=Array.from({length:r*r},t),s=(o,c)=>a[c%r*r+o%r];return(o,c)=>{let l=Math.floor(o*r),h=Math.floor(c*r),u=lt(o*r-l,0,1),p=lt(c*r-h,0,1);return Ut(Ut(s(l,h),s(l+1,h),u),Ut(s(l,h+1),s(l+1,h+1),u),p)}});for(let r=0;r<n*n;r++){let a=r%n/n,s=Math.floor(r/n)/n,o=i.reduce((l,h)=>l+h(a,s),0)/4,c=st(110+175*o+t()*38,0,255);e.set([c,Math.min(255,c*(.89+.22*o)),c*.91,255],4*r)}return li=new Qn(e,n,n),li.wrapS=li.wrapT=Fr,li.repeat.set(15,15),li.generateMipmaps=!0,li.magFilter=Ct,li.minFilter=ri,li.needsUpdate=!0,li}function V1(n,e,[t,i,r]){let a=[],s=[],o=[],c=new we(e.water);for(let d=0;d<=10;d++){let g=d/10;for(let f=0;f<96;f++){let _=f*ke/96,m=g*Tc(r,_);a.push(m*Math.cos(_),0,m*Math.sin(_)),o.push(1,1,1,e.lava?1:.86-.63*lt(g,.52,1));let v=d*96+f,M=d*96+(f+1)%96;d&&s.push(v-96,M,v),d>1&&s.push(v-96,M-96,M)}}let l=new pt;l.setAttribute("position",new Le(a,3)),l.setAttribute("color",new Le(o,4)),l.setIndex(s),l.computeVertexNormals();let h=new gr({color:c,vertexColors:!0,transparent:!e.lava,depthWrite:!!e.lava,roughness:e.lava?.65:.22,emissive:e.lava?16728328:e.glow?e.water:0,emissiveIntensity:e.lava?1.35:.32}),u=Ze(l,h,!1);if(u.position.set(t,ro(t,i)+.19,i),u.userData.dispose=u.userData.ownGeometry=u.userData.ownMaterial=!0,n.add(u),e.lava){let d={value:0};return h.onBeforeCompile=g=>{g.uniforms.heatTime=d,g.fragmentShader=`uniform float heatTime;
`+g.fragmentShader.replace("#include <opaque_fragment>",`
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
      #include <opaque_fragment>`)},p}function W1(n,e){let t=Wn(315+w.planet),i=je(16777215),r=Pe("gravel",()=>new qi(1,0)),a=Pe("frond",()=>new ei(1)),s=Pe("wood",()=>new Vt(.65,1,1,6)),o=Oe(0,0);for(let c=0;c<104;c++){let l=c*2.4,h=.84+t()*.7,u=h*Math.cos(l),p=h*Math.sin(l),d=o+.11+(h-.84)*.43+t()*.1;n.add("wicker",s,i,Qe(u,d,p,0,-l+Math.PI/2,Math.PI/2,.048,.54+t()*.52,.05),wn(t,[7619369,10578492,13867864])),c%3===0&&n.add("lining",a,i,Qe(u*.78,d-.05,p*.78,0,-l,.38,.39,.06,.14),e.accent),c<12&&n.add("shell",r,i,Qe(u*1.25,Oe(u*1.25,p*1.25)+.055,p*1.25,t(),l,0,.13,.045,.09),16770748)}for(let c=0;c<70;c++){let l=c*2.4,h=144+t()*36,u=14+t()*25;n.add("ridge",Pe("peak",()=>new Pn(1,1,7)),i,Qe(h*Math.cos(l),-6,h*Math.sin(l),.15,l,.21,u,u*(.9+t()),u*.8),e.rock,!1)}for(let c=0;c<380;c++){let l=t()*ke,h=5+Math.sqrt(t())*80,u=h*Math.cos(l),p=h*Math.sin(l);if(e.glow&&Math.abs(ns(u,p))<2.5||ss.some(g=>hi(u,p,g)<1.8))continue;for(let g=0;g<6;g++){let f=u+t()*2-1,_=p+t()*2-1,m=.04+t()**3*.25;n.add("gravel",r,i,Qe(f,Oe(f,_),_,0,t()*ke,0,m,m*.58,m*.82),e.rock,!1)}if(c%3===0)continue;let d=.32+t()*.68;for(let g=0;g<10;g++){let f=g*2.4+l,_=d*(.5+t()*.5),m=c%2?.48:1.02,v=u+Math.cos(f)*_*Math.cos(m),M=p+Math.sin(f)*_*Math.cos(m);n.add("leaves",a,i,Qe(v,Oe(u,p)+_*Math.sin(m),M,0,-f,m,_,.058,_*(c%2?.29:.12)),new we(e.ground).lerp(new we(e.accent),.18+.52*t()).getHex(),!1),g<3&&c%2&&n.add("buds",r,i,Qe(v,Oe(u,p)+_*.88,M,0,f,0,.1,.18,.1),wn(t,e.flowers),!1)}}}function ns(n,e){return n-27-7*Math.sin((e+22)*.105)-3*Math.sin((e+22)*.26)}function ro(n,e){let t=Math.hypot(n,e);return(dc.tree==="cactus"?1.6*Math.sin(.17*n+.055*e+Math.sin(.14*e)):dc.lava?.58*Math.abs(Math.sin(.28*n)*Math.cos(.24*e)):dc.glow?-.72*Math.exp(-.14*ns(n,e)**2):0)*lt(t,8,22)+Math.sin(n*.045)*2+Math.cos(e*.052)*1.55+Math.sin((n+e)*.025)*1.2+Math.sin(Math.hypot(n,e)*.07)*.65}var fc=new Map;function Pe(n,e){let t=fc.get(n);return t||(t=e(),fc.set(n,t)),t}var km=new Map;function je(n,e=.78,t=0,i={}){let r=[n,e,t,i.flat?1:0,i.opacity??1,i.glow??.6].join("|"),a=km.get(r);return a||(a=new gr({color:n,roughness:e,metalness:0,emissive:t,emissiveIntensity:t?i.glow??.6:0,flatShading:!!i.flat,transparent:(i.opacity??1)<1,opacity:i.opacity??1}),km.set(r,a)),a}function Ze(n,e,t=!0){let i=new Tt(n,e);return i.castShadow=t,i.receiveShadow=!0,i}var Cw=new Be,X1=new on,q1=new Kn,j1=new k,Y1=new k,_d=new we;function Qe(n,e,t,i=0,r=0,a=0,s=1,o=s,c=s){return new Be().compose(j1.set(n,e,t),X1.setFromEuler(q1.set(i,r,a)),Y1.set(s,o,c))}var lo=class{constructor(){this.sets=new Map}add(e,t,i,r,a=16777215,s=!0){let o=this.sets.get(e);o||(o={geometry:t,material:i,cast:s,items:[]},this.sets.set(e,o)),o.items.push({matrix:r,color:a})}build(e){for(let[t,i]of this.sets){let r=new _i(i.geometry,i.material,i.items.length);i.items.forEach((a,s)=>{r.setMatrixAt(s,a.matrix),r.setColorAt(s,_d.set(a.color))}),r.instanceMatrix.needsUpdate=!0,r.instanceColor&&(r.instanceColor.needsUpdate=!0),r.name=t,r.castShadow=i.cast,r.receiveShadow=!0,r.computeBoundingSphere(),r.userData.dispose=!0,e.add(r)}}},Mt={ctx:null,muted:!1};try{Mt.muted=localStorage.getItem("oddkin-muted")==="1"}catch{}function dn(n,e=.12,t="sine",i=.12,r=0,a=0){if(!Mt.muted)try{Mt.ctx||(Mt.ctx=new(window.AudioContext||window.webkitAudioContext));let s=Mt.ctx,o=s.currentTime+r;s.state==="suspended"&&s.resume();let c=s.createOscillator(),l=s.createGain();c.type=t,c.frequency.setValueAtTime(n,o),a&&c.frequency.exponentialRampToValueAtTime(Math.max(40,n+a),o+e),l.gain.setValueAtTime(1e-4,o),l.gain.exponentialRampToValueAtTime(i,o+.012),l.gain.exponentialRampToValueAtTime(1e-4,o+e),c.connect(l).connect(s.destination),c.start(o),c.stop(o+e+.02)}catch{}}var Ii={pickup:()=>{dn(660,.1,"triangle"),dn(990,.14,"triangle",.1,.07)},eat:()=>{dn(320,.08,"square",.05),dn(260,.1,"square",.05,.08)},bite:()=>dn(220,.12,"sawtooth",.07,0,-120),hurt:()=>dn(140,.25,"sawtooth",.09,0,-60),beat:n=>dn([523,659,784][n]||784,.18,"sine",.14),miss:()=>dn(160,.18,"square",.06,0,-40),friend:()=>[523,659,784,1046].forEach((n,e)=>dn(n,.18,"triangle",.1,e*.08)),evolve:()=>[392,494,587,784].forEach((n,e)=>dn(n,.6,"sine",.08,e*.05)),discover:()=>{dn(880,.1,"sine",.07),dn(1320,.18,"sine",.06,.09)}};function os(){return z1+w.tier*10}function co(n=w.genome){return["diet","body","mouth","legs"].reduce((e,t)=>e+Vn[t][n[t]][2],0)+n.arms*10+(n.legPairs-1)*12}function fo(){let n=w.genome,e=w.adapt;return{speed:4+n.legs*2+e.fleet*2-(n.body===2?1:0),social:5+(n.mouth===0?2:0)+(n.diet===0?1:0)+n.arms+e.kindred*2,attack:2+n.mouth*2+n.body+(n.diet===2?1:0)+e.fang*2,health:5+n.body*2+(n.legPairs-1)}}var Ki=()=>60+fo().health*8,Md=()=>3+w.adapt.kindred,$1=()=>34*(1+w.adapt.senses*.4),Tr=()=>.85+w.tier*.07;function Ac(n){let e=w.genome.diet;return e===1||w.adapt.gut>=2||e===0&&n==="plant"||e===2&&n==="meat"}function Cc(n){return{...n}}var pd=new Map;function ng(n,e){if(!e)return je(n,.62);if(!pd.has(e)){let a=new Uint8Array(262144),s=Wn(937+e),o=Array.from({length:128},()=>[s(),s(),.004+.013*s()]);for(let l=0;l<256;l++)for(let h=0;h<256;h++){let u=h/256,p=l/256,d=Math.hypot((u*10+Math.floor(p*6)*.5)%1-.5,p*6%1-.5),g=Math.cos(u*ke*10+1.6*Math.sin(p*12)),_=(e===1?d<.26:e===2?g>.35:e===3?Math.abs(d-.28)<.055:e===4?Math.sin(28*p+2*Math.cos(8*u*ke))>0:p<.48+.06*Math.cos(6*u*ke))?52:255;if(e===6){_=235;for(let[m,v,M]of o){let b=Math.abs(u-m);if(2*Math.min(b,1-b)**2+(p-v)**2<M*M){_=73;break}}}else if(e===7){let m=p*13,v=(u*22+.5*Math.floor(m))%1-.5,M=m%1-.85+1.95*v*v;_=130+95*lt(Math.abs(M),0,.14)+29*v}else if(e===8){let m=u*116+1.3*Math.sin(p*17+Math.sin(u*ke*9));_=st(194+27*Math.sin(ke*m)+23*Math.sin(3*ke*m+p*38)+s()*22,0,255)}a.set([_,_,_,255],4*(h+l*256))}let c=new Qn(a,256,256);c.magFilter=Ct,c.minFilter=ri,c.generateMipmaps=c.needsUpdate=!0,pd.set(e,{map:c,materials:new Map})}let{map:t,materials:i}=pd.get(e);return i.has(n)||i.set(n,new gr({color:n,map:t,roughness:.64})),i.get(n)}function Z1(){let n=new dr,e=new ji(-2,2,1.55,-1.55,.1,30),t=new ni(16774094,3);t.position.set(-3,6,4),n.add(t,new yr(16777215,8943462,2)),ie.renderer.setSize(144,112,!1);for(let i of mt('.trait-btn:not([data-type="diet"]),[data-head],[data-feature]')){let r=i.dataset.type||i.dataset.feature||"head",a={...wc(),color:"#81dec5",[r]:Number(i.dataset.i??i.dataset.head)},s=Qi(a);n.add(s);let[o,c,l]={tail:[1.6,.83,2.05],head:[2.45,1.22,.4],eyes:[1.98,1.9,.18],mouth:[1.46,2,.5],legs:[.6,1.55,1.05],coat:[1.56,1.2,2.22]}[r]||[1.36,.96,.94];s.rotation.y=Math.PI+l,e.position.set(0,o+.9,9),e.lookAt(0,o,0),e.zoom=c,e.updateProjectionMatrix(),ie.renderer.render(n,e);let h=document.createElement("canvas");h.width=144,h.height=112,h.getContext("2d").drawImage(ie.renderer.domElement,0,0,144,112),i.querySelector("span")?.remove(),i.prepend(h),n.remove(s)}}function J1(){for(let[e,t]of Object.entries({tail:["None","Whip","Curl","Plume"],eyes:["Round","Wide","Slit"],coat:["Solid","Spots","Stripes","Rings","Waves","Mantle","Freckles","Scales","Fur"]}))K("#"+e+"-options").innerHTML=t.map((i,r)=>`<button data-feature="${e}" data-i="${r}">${i}</button>`).join("");mt("[data-feature]").forEach(e=>e.onclick=()=>{w.genome[e.dataset.feature]=+e.dataset.i,ci()}),mt("[data-page]").forEach(e=>e.onclick=()=>{mt("[data-page]").forEach(t=>{t.setAttribute("aria-pressed",String(t===e)),K("#"+t.dataset.page).hidden=t!==e}),K(".shelf-scroll").scrollTop=0,zm(!1),mo()}),K("#sculpt").onclick=()=>zm(!ie.sculpt);for(let e of["height","reach","stride"])K("#"+e+"-slider").oninput=t=>{ia||(ia=mc()),w.genome[e]=+t.target.value/100,ci()};let n;mt(".option-grid button,.swatch").forEach(e=>{e.draggable=!0,e.ondragstart=t=>{n=e,t.dataTransfer.setData("text/plain",e.textContent),_t.classList.add("receiving")},e.ondragend=()=>{n=null,_t.classList.remove("receiving")}}),_t.ondragover=e=>{n&&e.preventDefault()},_t.ondrop=e=>{e.preventDefault(),n?.click()}}function zm(n){ie.sculpt=n,K("#sculpt").setAttribute("aria-pressed",String(n)),K(".preview-help").textContent=n?"Drag sideways for width \xB7 Up for height":"Drag to rotate \xB7 Drag the face to move it"}var K1=(()=>{let e=new Uint8Array(16384),t=Wn(504);for(let r=0;r<128;r++)for(let a=0;a<128;a++){let s=a/128*ke,o=r/128*ke,c=Math.cos(16*s+1.8*Math.sin(o*8))*Math.cos(12*o);e[r*128+a]=128+54*c+54*(t()-.5)}let i=new Qn(e,128,128,Xa);return i.wrapS=i.wrapT=Fr,i.repeat.set(3,2),i.magFilter=Ct,i.minFilter=ri,i.generateMipmaps=!0,i.needsUpdate=!0,i})(),fd=new Map;function Gm(n,e,t=!1){let i=n.id+"-"+e+"-"+t;if(!fd.has(i)){let r=n.clone();r.vertexColors=t,e&&(r.bumpMap=n.map||K1,r.bumpScale=n.map?.016:.008),fd.set(i,r)}return fd.get(i)}function Rd(n,e,t){n.computeVertexNormals();let i=n.attributes.normal,r=new k,a=new k;for(let s=0;s<=e;s++){let o=s*(t+1);r.fromBufferAttribute(i,o).add(a.fromBufferAttribute(i,o+t)).normalize(),r.lengthSq()<.01&&r.set(0,s===0?1:-1,0);for(let c of[o,o+t])i.setXYZ(c,r.x,r.y,r.z)}}function Q1(n,e,t){let i=n.attributes.position,r=[],a=[];for(let s of["travel","lift"]){let o=new pt,c=i.clone();o.setIndex(n.index),o.setAttribute("position",c);for(let h=0;h<c.count;h++){let u=i.getY(h),p=lt(-u,-.02,.85),d=Math.exp(-(((u+.35)/.21)**2));s==="travel"?c.setZ(h,c.getZ(h)+.48*p):(c.setY(h,u+.24*p),c.setZ(h,c.getZ(h)-.12*d))}Rd(o,e,t);let l=o.attributes.normal;for(let h=0;h<c.array.length;h++)c.array[h]-=i.array[h],l.array[h]-=n.attributes.normal.array[h];r.push(c),a.push(l)}n.morphTargetsRelative=!0,n.morphAttributes.position=r,n.morphAttributes.normal=a}function Ri(n,e,t=24,i=18){return Pe("organic-"+n,()=>{let r=new Wt(1,t,i),a=r.attributes.position;for(let s=0;s<a.count;s++)a.setXYZ(s,...e(a.getX(s),a.getY(s),a.getZ(s)));if(Rd(r,i,t),n.startsWith("body")){let s=[];for(let o=0;o<a.count;o++){let c=lt(a.getY(o),-.65,.85),l=Math.abs(a.getX(o)),h=1-.33*c-.085*l;s.push(h,h*(.93+.07*c),h*(.8+.2*c))}r.setAttribute("color",new Le(s,3))}return r})}function md(n,e){return Pe("sweep-"+n,()=>{let t=new kr(e.map(([l,h,u])=>new k(l,h,u))),i=(e.length-1)*3,r=10,a=new Vr(t,i,1,r,!1),s=a.attributes.position,o=a.attributes.normal,c=new k;for(let l=0;l<=i;l++){let h=t.getUtoTmapping(l/i);t.getPoint(h,c);let u=h*(e.length-1),p=Math.min(Math.floor(u),e.length-2),d=Ut(e[p][3],e[p+1][3],lt(u-p,0,1));for(let g=l*(r+1);g<(l+1)*(r+1);g++)s.setXYZ(g,c.x+d*o.getX(g),c.y+d*o.getY(g),c.z+d*o.getZ(g))}if(Rd(a,i,r),n.startsWith("leg")&&Q1(a,i,r),n.startsWith("tail")){let l=s.clone();for(let h=0;h<s.count;h++){let u=Math.floor(h/(r+1))/i;l.setXYZ(h,.41*u*u,0,0)}a.morphTargetsRelative=!0,a.morphAttributes.position=[l]}return a})}function Qi(n,{scale:e=1,mut:t=null,cheapShadows:i=!1,juvenile:r=!1}={}){let a=new Lt,s=new Lt,o=new Lt;a.add(o),o.add(s);let c=tg(n.color),l=Gm(je(c,.62),!i),h=je(1522997,.6),u=je(16776688,.3),p=je(531234,.085),d=je(new we(c).offsetHSL(.02,-.08,-.2).getHex(),.7),g=je(15204208,.4,15204208,{glow:1.2}),f=(n.stride||1)+(t?.fleet||0)*.12,_=(f-1)*1.05,m=H=>(H.castShadow=!i,H),v=Ri("body"+n.body,(H,V,Z)=>{let ee=Math.exp(-((V-.44)**2)*7),oe=n.body===1?1-.28*Z:n.body===2?1-.15*V:1-.21*V+.11*ee,fe=n.body===1?-.19*Z:n.body===2?.13*(1-Z*Z):-.09*Z;return[H*oe,V+fe,Z*(1-.08*V)-.14*ee]},32,24),M=[[1.06,1,1.03],[.81,.89,1.32],[1.18,.95,1.08]][n.body],b=M[2]*n.spine,S=m(Ze(v,Gm(ng(c,n.coat),!i,!0)));S.scale.set(M[0]*n.width,M[1]*(.85+.15*n.spine),b),S.position.y=1.55,s.add(S);let x=je(new we(c).lerp(new we(16772026),.52).getHex(),.74),T=Ze(Ri("bib",(H,V,Z)=>[H*(1-.26*V),V,Z+.45*V]),x,!1);T.scale.set(S.scale.x*.69,.67,b*.39),T.position.set(0,1.29,-b*.65),s.add(T);let L=[],P=[],E=[],B=null;if(n.tail){B=new Lt,B.position.set(0,1.39,b*.64);let H=n.tail===2,V=m(Ze(md("tail"+n.tail,[[0,0,0,.23],[0,-.06,.45,.28],[0,-.12,.84,.19],[0,.04,1.2,.14],[0,.34,1.38,.1],[0,.62,H?1.28:1.55,.07],[0,.74,H?.99:1.76,0]]),l));if(B.add(V),B.userData.trunk=V,n.tail===3){let Z=Ze(Ri("plume",(ee,oe,fe)=>[ee*(1-oe*.45),oe,fe]),d);Z.position.set(0,.62,1.63),Z.scale.set(.33,.56,.12),Z.rotation.x=.79,B.add(Z),B.userData.fan=Z}s.add(B)}if(n.head)for(let H of[-1,1]){let V=new Lt,Z=S.scale.x;V.position.set(H*Z*.48,1.55+S.scale.y*.72,-b*.22),V.rotation.z=-H*(n.head===2?1.12:.42);let ee=(oe,fe,re,G,R,z)=>{let Y=Ze(Pe("headOval",()=>new Wt(1,16,12)),oe);return Y.scale.set(fe,R,z),Y.position.set(0,re,G),V.add(Y),Y};if(n.head===1)ee(l,.23,.36,0,.54,.15),ee(d,.145,.42,-.085,.37,.08);else if(n.head===2)for(let oe of[-1,0,1])ee(oe?l:d,.16,.33,oe*.18,oe?.45:.54,.15).rotation.x=oe*.45;else ee(h,.045,.34,0,.56,.045),ee(g,.13,.86,0,.15,.13);V.userData={side:H,base:V.rotation.z},L.push(V),s.add(V)}let y=[];for(let H=0;H<n.legPairs;H++)for(let V of[-1,1]){let Z=new Lt,ee=n.legPairs===1?0:(H/(n.legPairs-1)-.5)*1.15*n.spine;Z.position.set(V*.43*S.scale.x,1.08*f,ee),Z.scale.set(V,f,1);let oe=n.legs===2,fe=n.legs===1,re=m(Ze(md("leg"+n.legs,[[0,.31,0,0],[.025,.08,0,oe?.32:.245],[oe?.26:.13,-.32,oe?-.32:-.13,oe?.255:.18],[.19,-.56,fe?.2:oe?.24:.03,.132],[.18,-.8,fe?.16:.02,.108],[.18,-.99,-.045,.15],[.18,-1.025,-.1,0]]),l)),G=m(Ze(Ri("paw",(R,z,Y)=>{let A=Math.cos(R*8)*Math.max(0,-Y)**2;return[R*(1-.21*Y),z<0?z*.64:z+.13*A,Y-.15*A]},24,12),d));G.scale.set(n.legs===0?.32:.23,.155,oe?.47:.33),G.position.set(.18,-.98,-.14),Z.add(re,G),Z.userData={leg:re,foot:G},Z.userData.phase=n.legs===2?H*.6:(V>0?0:Math.PI)+H*Math.PI,y.push(Z),o.add(Z)}let U=[];for(let H=0;H<n.arms;H++)for(let V of[-1,1]){let Z=new Lt;Z.scale.setScalar(n.reach||1),Z.position.set(V*.78*S.scale.x,1.72+H*.26,(-.24+H*.37)*b),Z.scale.x*=V,Z.rotation.z=V*(.1+.62*Math.max(0,(n.reach||1)-1)+.54*Math.max(0,1-f));let ee=m(Ze(md("forearm",[[-.16,.08,0,0],[.04,0,0,.19],[.32,-.17,.06,.154],[.45,-.35,.07,.106],[.49,-.53,-.1,.13],[.47,-.66,-.21,.09],[.47,-.73,-.24,0]]),l)),oe=m(Ze(Ri("hand",(fe,re,G)=>[fe,re+.12*Math.cos(8*fe)*Math.min(0,re),G]),d));oe.scale.set(.15,.216,.17),oe.position.set(.47,-.74,-.24),Z.add(ee,oe),Z.userData.phase=V>0?Math.PI:0,U.push(Z),s.add(Z)}let D=n.faceX/105,C=n.faceY/100,I=new Lt;I.position.set(D,1.78-C,-b*1.03);let N=st(S.scale.x,.76,1.16);I.scale.set(N,1,1),r&&I.scale.multiplyScalar(1.24),s.add(I);let X=m(Ze(Ri("brow",(H,V,Z)=>[H*(1+.16*V),V,Z]),l));X.scale.set(.78,.59,.43),X.position.set(0,.06,.19),I.add(X);let J=Ze(Ri("muzzle",(H,V,Z)=>[H,V-.13*H*H,Z]),x);J.position.set(0,-.27,-.08),J.scale.set(.52,.31,.32),I.add(J);for(let H of[-1,1]){let V=new Lt;V.position.set(H*.342,.22,-.16);let Z=n.eyes===1?1.17:1;V.scale.setScalar(Z*(r?1.075:1));let ee=Ze(Pe("eye",()=>new Wt(.28,20,14)),u),oe=Ze(Pe("iris",()=>new Wt(.197,16,12)),d);oe.position.set(-H*.033,0,-.191);let fe=Ze(Pe("pupil",()=>new Wt(.144,16,12)),p);fe.position.set(-H*.044,0,-.273),n.eyes===2&&fe.scale.set(.48,1.24,1);let re=Ze(Pe("glint",()=>new Wt(.04,8,6)),u,!1);re.position.set(fe.position.x+.035,.063,-.396),re.material=je(16777215,.1,16777215,{glow:.75});let G=new Lt;G.add(oe,fe,re),V.add(ee,G),V.userData={side:H,gaze:G,dot:fe},P.push(V),I.add(V)}let W;if(n.mouth===1){let H=Ze(Ri("bill",(V,Z,ee)=>[V*(1+.6*ee),Z-.72*ee*ee,ee]),je(16758087));H.position.set(0,-.22,-.39),H.scale.set(.28,.155,.41),W=H,I.add(H)}else{let H=Ze(Ri("smile",(V,Z,ee)=>[V,Z+1.12*V*V,ee+.82*V*V]),h);H.scale.set(.3,n.mouth===2?.115:.045,.067),H.position.set(0,-.345,-.39),W=H,I.add(H);for(let V of[-1,1]){let Z=Ze(Pe("nostril",()=>new Wt(.033,8,6)),d,!1);if(Z.position.set(V*.091,-.174,-.379),I.add(Z),n.mouth===2){let ee=Ze(Pe("tooth",()=>new Pn(.057,.18,10)),u,!1);ee.rotation.x=Math.PI,ee.position.set(V*.154,-.323,-.443),I.add(ee)}}}if(I.traverse(H=>{H.isMesh&&(H.userData.editPart="face")}),n.body===2)for(let H=-2;H<=2;H++){let V=m(Ze(Pe("plate",()=>new Pn(.13,.42,5)),h));V.position.set(0,2.5-Math.abs(H)*.05,H*.32*n.spine),s.add(V)}for(let H=0;H<(t?.gut||0);H++){let V=-.58+H*.26,Z=Ze(Pe("gut-band"+H,()=>{let ee=Math.sqrt(1-V*V),oe=Array.from({length:15},(fe,re)=>{let G=(re/14-.5)*2.45;return new k(ee*Math.sin(G)*(1-.26*V),V,.45*V-ee*Math.cos(G)-.045)});return new Vr(new kr(oe),20,.082,7,!1)}),je(15565605,.42,8730112),!1);Z.userData.trait="gut",T.add(Z)}if(t){for(let H=0;H<t.thorn*3;H++){let V=(H+.5)/(t.thorn*3),Z=Ze(Pe("thorn",()=>new Pn(.1,.55,5)),d),ee=Ut(-1.1,1.1,V);Z.position.set(Math.sin(H*2.4)*.35*n.width,1.55+Math.cos(ee)*.98,Math.sin(ee)*b),Z.rotation.x=ee,Z.userData.trait="thorn",s.add(Z)}if(t.kindred)for(let H=0;H<2+t.kindred;H++){let V=Ze(Pe("feather",()=>new Pn(.07,.8,4)),je(16747473,.5,5903424));V.position.set((H-(1+t.kindred)/2)*.18,2.62,-b*.25),V.rotation.set(-.35,0,(H-(1+t.kindred)/2)*.35),V.scale.y=.8+t.kindred*.2,V.userData.trait="kindred",s.add(V)}if(t.senses)for(let H of[-1,1]){let V=Ze(Pe("sensor",()=>new Vt(.025,.035,.7,6).translate(0,.35,0)),h,!1);V.position.set(H*.18,2.36,-b*.43),V.rotation.set(-.5,0,H*-.4);let Z=Ze(Pe("bulb",()=>new Wt(.1+.02,10,8)),g,!1);Z.position.set(0,.7,0),Z.scale.setScalar(.8+t.senses*.25),V.add(Z),E.push(V),Z.userData.trait="senses",V.userData.trait="senses",s.add(V)}if(t.fang)for(let H of[-1,1]){let V=Ze(Pe("tusk",()=>new Pn(.08,.5,6)),u);V.position.set(H*.33,-.415,-.34),V.rotation.set(-.6,0,H*.3),V.scale.setScalar(.8+t.fang*.25),V.userData.trait="fang",I.add(V)}}let $=n.height||1;return s.scale.y=$,_+=.85*(1-$),s.position.y=_,a.scale.setScalar(e),a.userData={juvenile:r,feelers:E,restX:S.scale.x,pupilY:P[0].userData.dot.scale.y,bank:0,drive:0,focus:0,fear:0,interest:0,look:0,hungry:0,rig:o,height:$,jaw:W,jawY:W.scale.y,jawBase:W.position.y,bill:n.mouth===1,faceZ:I.position.z,cycle:0,torso:s,body:S,limbs:y,arms:U,lift:_,tail:B,eyes:P,ears:L,face:I,restY:S.scale.y,hop:n.legs===2},a}var Pi={eat:1.15,bite:.48,drink:1.65,jump:.94,lay:1.85,fall:1.35,call:.72,hurt:.34};function pn(n,e,t="plant"){let i=n.userData;i.prop?.removeFromParent(),i.prop=null,(e==="eat"||e==="drink")&&(i.prop=e==="eat"?fg(t):Ze(Pe("sip",()=>new Wt(.08,10,8)),je(9170687,.18,2722235),!1),i.prop.visible=!1,i.face.add(i.prop)),i.clip={name:e,elapsed:0}}function ey(n,e,t,i){let{rig:r,torso:a,face:s,jaw:o,clip:c}=n;c&&(c.elapsed=c.flight==null?c.elapsed+e:Pi.jump*(.16+.65*c.flight));let l=c?st(c.elapsed/Pi[c.name],0,1):0,h=(E,B,y)=>lt(l,E,B)*(1-lt(l,B,y)),u=E=>c?.name===E,p=lt(l,0,.18)*(1-lt(l,.78,1)),d=u("eat")?p*(.5-.5*Math.cos(8*Math.PI*l)):0,g=u("drink")?p:0,f=g*(.5-.5*Math.cos(6*Math.PI*l)),_=u("bite")?h(.18,.43,1):0,m=u("bite")?h(0,.17,.39):0,v=u("call")?p:0,M=u("lay")?p:0,b=u("fall")?lt(l,.08,.65):0,S=u("hurt")?h(0,.22,1):0,x=u("jump")?st((l-.16)/.65,0,1):0,T=4*x*(1-x),L=u("jump")?h(0,.12,.24)+h(.72,.84,1):0,P=d*.75+f*.45+v+(u("bite")?h(0,.25,.48):0);if(n.prop){n.prop.visible=l<.94;let E=n.bill?-.83:-.54;if(u("eat")){let B=lt(l,0,.25);n.prop.position.set(0,-.36-.44*(1-B)-.05*d,E-.34*(1-B)),n.prop.scale.setScalar(.61*(1-lt(l,.21,.94)))}else{let B=l*5%1;n.prop.position.set(0,-.34-.48*(1-B),E),n.prop.scale.set(1,1.55,1).multiplyScalar(g*Math.sin(Math.PI*B))}(!c||l>=1)&&(n.prop.removeFromParent(),n.prop=null)}n.air=n.aloft??T,r.position.y=(c?.real?0:T*1.42)+b*.44,r.position.z=.16*m-.46*_+.15*S,r.rotation.z=b*1.39,r.rotation.x=T*(x-.5)*.72,a.position.y-=.24*L+.28*M+.24*g+.12*d+.22*b,a.rotation.x=-.14*t-.32*g-.13*d-.19*_+.14*m+.12*v+.15*M+.24*S,a.scale.y=n.height*(1-.1*L-.09*M-.13*b+.04*T),s.rotation.x+=-.27*g+.11*f-.16*d+.22*v+.12*m,s.position.z=n.faceZ-.21*_-.08*v,o.scale.y=n.jawY*(1+(n.bill?.38:1.05)*P),o.position.y=n.jawBase-.065*P;for(let E of n.eyes)E.scale.y*=1-.96*b-.63*S;n.tail&&(n.tail.rotation.x-=M*.88+T*.3);for(let E of n.arms)E.rotation.x+=.67*T+.63*_+.42*d-.48*t+.45*v;for(let E of n.limbs){let B=.48*T+.33*b;E.rotation.x=B,E.userData.leg.morphTargetInfluences[1]+=.65*B,E.userData.foot.position.y+=.156*B}l>=1&&!u("fall")&&!n.preview&&(n.clip=null)}function ig(n){let e=Ze(Ri("egg",(t,i,r)=>[t*(1-.18*i),i,r*(1-.18*i)]),ng(tg(n.color),1));return e.scale.set(.32,.46,.32),e}var nn=null,Sn=null;function rg(){let{x:n,z:e}=w.player;return!nn&&Math.hypot(n,e)<aa?"lay":!Pt[w.planet].lava&&hi(n,e,Dn)<1.25?"drink":""}function ty(){let n=rg();if(!n){gt("Drink at the pond or lay an egg at an empty nest.");return}n==="drink"&&(Se.rotation.y=Math.atan2(w.player.x-27,w.player.z+22)),pn(Se,n)}function ny(n,e){let t=Se.userData.clip;if(t&&!t.done&&t.elapsed>Pi[t.name]*.6&&(t.done=!0,t.name==="drink"&&(w.health=Math.min(Ki(),w.health+5),ui.burst(w.player.x,Se.position.y+.55,w.player.z,9367551,10,1,2),dn(420,.18,"sine",.04,0,270),gt("Fresh water \xB7 +5 health")),t.name==="lay"&&!nn)){let c=ig(w.genome),l=w.player.x+Math.sin(Se.rotation.y)*1.1,h=w.player.z+Math.cos(Se.rotation.y)*1.1;c.position.set(l,Oe(l,h)+.46,h),ut.add(c),nn={egg:c,age:0,genome:{...w.genome}},gt("Your egg will hatch in 12 seconds.")}if(!nn)return;let{egg:i}=nn;if(nn.age+=n,nn.baby){nn.baby.userData.watch=w.player,Li(nn.baby,e,0,1.6,!0);return}if(i.rotation.z=.25*Math.sin(nn.age*17)*lt(nn.age,8,12),nn.age<12)return;let{x:r,y:a,z:s}=i.position;ut.remove(i);let o=nn.baby=Qi({...nn.genome,stride:.78,spine:nn.genome.spine*.86},{scale:.38,juvenile:!0});o.position.set(r,a-.46,s),ut.add(o),pn(o,"jump"),ui.burst(r,a,s,16773045,20,2,2),gt("Hatched! Your little Oddkin lives at the nest."),dn(660,.22,"sine",.035,0,280)}function iy(n,e,t,i,r){let a=n.userData,s=n.rotation.y,o=1-Math.exp(-9*e),c=e?Er(a.prevYaw??s,s)/e:0;a.prevYaw=s,a.bank=Ut(a.bank,st(c*.14,-1,1)*i,o),a.drive=Ut(a.drive,i,1-Math.exp(-4*e));let l=i-a.drive,h=a.clip?.name==="bite"&&a.clip.elapsed<Pi.bite;a.fear=Ut(a.fear,+(a.mood==="flee"),o),a.focus=Ut(a.focus,Number(a.mood==="chase"||h),o),a.interest=Ut(a.interest,Number(a.mood==="listen"||a.mood==="approach"||a.juvenile),o);let{fear:u,focus:p,interest:d,bank:g}=a,f=.22*Math.sin(1.3*t)+.11*Math.sin(3.7*t);if(a.pointer)f=-a.pointer.x;else if(a.watch){let m=a.watch.x-n.position.x,v=a.watch.z-n.position.z;if(m*m+v*v<144){let M=Er(s,Math.atan2(-m,-v));Math.abs(M)<2.35&&(f=st(M,-1,1))}}a.look=Ut(a.look,f,1-Math.exp(-13*e)),a.face.rotation.y=.24*a.look,a.face.rotation.z+=.16*d*Math.sin(t*1.7)-.065*g,a.face.rotation.x+=.11*d-.14*a.hungry-.09*p,a.torso.rotation.z+=.125*g,a.torso.position.x=-.07*g,a.torso.position.y-=.065*p+.055*a.hungry;let _=Math.min(1,Math.abs((t+1.1)%4.37-.115)/.105);for(let m of a.eyes){let{side:v,gaze:M,dot:b}=m.userData;M.rotation.y=.36*a.look,M.rotation.x=.3*(a.pointer?.y??0)+.09*d-.11*a.hungry+.035*Math.sin(t*2),m.rotation.z=v*.27*p,m.scale.y=m.scale.x*(.07+.93*_)*(1+.13*u-.32*p-.22*a.hungry),b.scale.y=a.pupilY*(1+.12*u+.06*d-.15*p)}for(let m of a.ears){let{side:v,base:M}=m.userData,b=Math.pow(Math.max(0,Math.sin(t*1.8+v)),18)*Math.sin(t*23);m.rotation.z=M-v*(.43*u+.21*p+.14*a.hungry-.13*d)+.12*g,m.rotation.x=.08*Math.sin(t*2.6)+i*.19*Math.sin(r-.5)+.25*b+.28*l}for(let m of a.feelers)m.rotation.x=-.5+.18*Math.sin(t*3+m.position.x)+.24*i*Math.sin(r-.8)+.38*l,m.rotation.z=-Math.sign(m.position.x)*.4+.24*g;return l}function Li(n,e,t,i=0,r=!1){let a=n.userData,s=e+i,o=st(e-(a.lastTime??e),0,.08);a.lastTime=e;let c=lt(t,1,1.6);t=Math.min(t,1.22),a.cycle=(a.cycle+o*(7+t*5+3*c)*(a.hop?.55:1))%ke;let l=a.cycle+i,h=.12*c*Math.sin(l)**2+(a.hop?.28*Math.max(0,Math.sin(l)):.055*Math.sin(l)**2)*t,u=Math.sin(s*(a.juvenile?3.4:2.1));a.torso.position.y=a.lift+h+u*.022,a.torso.rotation.z=Math.sin(l)*.035*t,a.torso.rotation.y=Math.cos(l)*.058*t,a.body.scale.y=a.restY*(1+.017*u),a.face.rotation.z=.026*Math.sin(s*1.7)-a.torso.rotation.z*.6,a.face.rotation.x=.026*Math.sin(l-.4)*t;let p=iy(n,o,s,t,l);if(a.body.scale.x=a.restX*(1+.014*u+.019*t*Math.cos(2*l)+.026*Math.abs(p)),a.tail){a.tail.rotation.y=-.35*a.bank+.24*Math.sin(s*3.1)-.32*t*Math.sin(l-.8),a.tail.rotation.x=.1*Math.sin(s*2.4)+.3*a.fear-.18*a.interest+.26*p;let m=.55*Math.sin(s*3.1-1.35)-.42*t*Math.sin(l-2),{trunk:v,fan:M}=a.tail.userData;v.morphTargetInfluences[0]=m,M&&(M.position.x=.32*m,M.rotation.z=-.32*m+.12*Math.sin(s*4.1-l))}let d=n.rotation.y,g=Math.sin(d),f=Math.cos(d),_=n.scale.x;for(let m of a.limbs){let{phase:v,foot:M,leg:b}=m.userData,S=l+v,x=Math.max(0,Math.sin(S)),T=Math.cos(S)*t*(a.hop?.52:1);M.position.z=-.14+.48*T;let L=0;if(r&&a.floor===void 0){let y=m.position.x+m.scale.x*M.position.x,U=m.position.z+M.position.z,D=n.position.x+_*(f*y+g*U),C=n.position.z+_*(f*U-g*y);L=(Oe(D,C)-n.position.y)/_,a.aloft&&(L=Ut(L,0,lt(a.aloft,0,.15)))}let P=L+(a.hop?h:.205*x*t)-h*.55,E=st(P/m.scale.y,-.23,.29),B=st(P-E*m.scale.y,-.12,.12);m.position.y=1.08*m.scale.y+h*.55+B,b.morphTargetInfluences[0]=T,b.morphTargetInfluences[1]=E/.24,M.position.y=-.98+E,M.rotation.x=-.24*x*t*Math.cos(S)}for(let m of a.arms)m.rotation.x=Math.cos(l+m.userData.phase)*.4*t+Math.sin(s*1.6)*.06;ey(a,o,c,l),a.torso.rotation.x-=.13*p,a.torso.scale.x=1+.075*(a.clip?.name==="jump"?Math.max(0,1-a.torso.scale.y/a.height)*10:0)}var Hm=["Moss","Nib","Brum","Zig","Tuff","Glim","Snor","Plum","Vex","Wob","Quill","Fen"],Vm=["whisk","ble","snout","kin","aroo","hopper","munch","ling","beak","tail","fang","drift"];function ry(n){let e=Pt[n],t=Wn(1300+n*977),i=[];for(let r=0;r<6;r++){let a=r===0?"curious":r===1?"timid":r===5||t()<e.predators?"predator":wn(t,["curious","timid","territorial"]),s=a==="predator"?2:a==="timid"?0:Math.floor(t()*2),o={diet:s,body:a==="territorial"?2:Math.floor(t()*3),mouth:s===2?2:s===0?0:1,legs:a==="timid"?1+Math.floor(t()*2):Math.floor(t()*3),arms:t()<.3?1:0,tail:r%4,head:(r+n)%4,coat:[6,8,1,7,3,2][r],eyes:a==="predator"?2:a==="timid"?1:0,legPairs:t()<.25?2:1,spine:.8+t()*.7,width:.8+t()*.45,color:wn(t,k1),faceX:(t()-.5)*20,faceY:(t()-.5)*16},c=Hm[(r*7+n*3+Math.floor(t()*3))%Hm.length]+Vm[(r*5+n)%Vm.length];i.push({id:r,name:c,genome:o,temper:a,size:a==="predator"?.95+t()*.3:a==="territorial"?.85+t()*.2:.55+t()*.3,hp:{curious:7,timid:6,territorial:13,predator:16}[a],attack:{curious:3,timid:0,territorial:7,predator:10}[a],speed:{curious:3,timid:5.2,territorial:3.6,predator:4.6}[a],herds:a==="predator"?2:3,herdSize:a==="predator"?[1,2]:[2,4]})}return i}function ay(n){let e=n.genome;return`A ${Vn.diet[e.diet][0].toLowerCase()} with ${Vn.body[e.body][0].toLowerCase()} build and ${Vn.legs[e.legs][0].toLowerCase()} legs. ${Sr.legs[e.legs]}`}function sy(){J1(),K("#planet-list").innerHTML=Pt.map((n,e)=>`
    <button class="planet-option" role="radio" aria-checked="${e===0}" data-i="${e}">
      <i class="planet-orb" aria-hidden="true" style="--land:${n.color};--sea:#${n.ground.toString(16).padStart(6,"0")}"></i>
      <span><strong>${n.name.toUpperCase()}</strong><small>${n.biome} \xB7 <span class="danger-pips" aria-label="Danger ${n.danger} of 3">${"\u25B2".repeat(n.danger)}</span></small><span class="blurb">${n.blurb}</span></span>
      <b>0${e+1}</b>
    </button>`).join(""),mt(".planet-option").forEach(n=>n.addEventListener("click",()=>ag(+n.dataset.i)));for(let n of["diet","body","mouth","legs"])K(`#${n}-options`).innerHTML=Vn[n].map((e,t)=>`<button class="trait-btn" data-type="${n}" data-i="${t}"><span aria-hidden="true">${e[1]}</span>${e[0]}<small>${e[2]?`${e[2]} genes`:"FREE"}</small></button>`).join("");K("#color-options").innerHTML=ao.map((n,e)=>`<button class="swatch" data-i="${e}" style="background:${n}" aria-label="Color ${e+1}"></button>`).join(""),mt(".trait-btn").forEach(n=>n.addEventListener("click",()=>oy(n.dataset.type,+n.dataset.i))),mt(".swatch").forEach(n=>n.addEventListener("click",()=>{w.genome.color=ao[+n.dataset.i],ci()})),mt("[data-head]").forEach(n=>n.onclick=()=>{w.genome.head=+n.dataset.head,ci()}),K("#jump-btn").onclick=()=>Ji("jump"),K("#context-btn").onclick=()=>Ji("context"),K("#motion-preview").onchange=n=>vc(n.target.value),K("#walk-test").onclick=()=>vc(ie.action?"":"walk"),K("#reset-view").onclick=Pd,K("#undo-build").onclick=()=>{let n=is.pop();n&&(Object.assign(w.genome,n.genome),K("#creature-name").value=n.name,ci())},K(".creator-panel").addEventListener("click",n=>{n.target.closest(".trait-btn,.swatch,[data-counter],[data-head],[data-feature],#randomize-btn")&&gc()},!0),mt(".sculpt-row input").forEach(n=>n.addEventListener("change",()=>{ia&&gc(ia),ia=null})),K("#spine-slider").addEventListener("input",n=>{ia||(ia=mc()),w.genome.spine=+n.target.value/100,ci()}),K("#width-slider").addEventListener("input",n=>{ia||(ia=mc()),w.genome.width=+n.target.value/100,ci()}),mt("[data-counter]").forEach(n=>n.addEventListener("click",()=>ly(n.dataset.counter,+n.dataset.delta))),K("#randomize-btn").addEventListener("click",cy),K("#choose-planet").addEventListener("click",()=>og("new")),K("#continue-btn").addEventListener("click",Ay),K("#back-planets").addEventListener("click",()=>Rc("planet")),K("#begin-game").addEventListener("click",()=>w.creatorMode==="evolve"?Ty():Ey()),K("#pause-btn").addEventListener("click",()=>xc(!0)),K("#resume-btn").addEventListener("click",()=>xc(!1)),K("#restart-btn").addEventListener("click",jm),K("#evolve-btn").addEventListener("click",Nd),K("#keep-exploring").addEventListener("click",()=>{rs(),K("#victory-growth").replaceChildren(),w.keepExploring=!0,K("#victory-modal").classList.add("hidden"),w.paused=!1,oa()}),K("#victory-new").addEventListener("click",jm),K("#mute-btn").addEventListener("click",Rg),Pg(),Lg(),mo()}function ag(n){w.planet=n,K("#planet-screen").style.setProperty("--world",Pt[n].color),K("#planet-climate").textContent=["Rainforest \xB7 Abundant fruit","Calderas \xB7 Lava hazards","Twilight \xB7 Glowing streams","Dunes \xB7 Scarce water"][n],mt(".planet-option").forEach(e=>e.setAttribute("aria-checked",String(+e.dataset.i===n))),K("#selected-name").textContent=Pt[n].name.toUpperCase(),go(!1)}function oy(n,e){let t=w.genome[n];if(w.genome[n]=e,co()>os()){w.genome[n]=t,gt("That adaptation exceeds your gene budget","bad");return}ci()}function ly(n,e){let[t,i]=n==="arms"?[0,2]:[1,3],r=w.genome[n];if(w.genome[n]=st(r+e,t,i),co()>os()){w.genome[n]=r,gt("Not enough genes left for another limb set","bad");return}ci()}function cy(){let n=Math.random,e=w.genome;for(let i=0;i<40&&(Object.assign(e,{diet:Math.floor(n()*3),body:Math.floor(n()*3),mouth:Math.floor(n()*3),legs:Math.floor(n()*3),arms:Math.floor(n()*3),legPairs:1+Math.floor(n()*3),spine:.7+n(),width:.7+n()*.75,tail:Math.floor(n()*4),eyes:Math.floor(n()*3),coat:Math.floor(n()*9),height:.85+n()*.4,head:Math.floor(n()*4),color:wn(n,ao),faceX:(n()-.5)*30,faceY:(n()-.5)*24}),!(co()<=os()));i++);for(;co()>os();)e.arms?e.arms--:e.legPairs>1?e.legPairs--:e.body=0;let t=["Pip","Ziggle","Mox","Tuft","Bramble","Quibble","Nox","Jinx","Puddle","Snorkel","Wisp","Gumbo"];w.creatorMode==="new"&&(K("#creature-name").value=wn(n,t)),ci()}var is=[],ia=null,mc=()=>({genome:{...w.genome},name:K("#creature-name").value});function gc(n=mc()){is.push(n),is.length>40&&is.shift(),K("#undo-build").disabled=!1}function sg(){ie.fixed=!1,K("#view-angle").value="free"}function Pd(){sg(),Object.assign(ie,Qa,{zoomTarget:Qa.zoom})}function ci(){mo(),ho(),Pc()}function mo(){let n=w.genome,e=os(),t=co();K("#undo-build").disabled=!is.length,mt("[data-head]").forEach(a=>a.setAttribute("aria-pressed",String(+a.dataset.head===n.head)));for(let a of["height","reach","stride"])K("#"+a+"-slider").value=Math.round(n[a]*100);K("#reach-slider").disabled=!n.arms,mt("[data-feature]").forEach(a=>a.setAttribute("aria-pressed",String(n[a.dataset.feature]===+a.dataset.i))),K("#budget-value").textContent=e-t,K("#gene-meter").max=e,K("#gene-meter").value=e-t;for(let a of mt(".shelf-scroll input[type=range]")){let s=a.parentElement.querySelector("output");s||(s=document.createElement("output"),s.setAttribute("for",a.id),a.after(s)),s.textContent=a.value+"%"}K(".budget").classList.toggle("low",e-t<15),mt(".trait-btn").forEach(a=>{let s=a.dataset.type,o=+a.dataset.i,c=t-Vn[s][n[s]][2]+Vn[s][o][2]<=e;a.classList.toggle("selected",o===n[s]),a.setAttribute("aria-pressed",String(o===n[s])),a.disabled=!c,a.title=Sr[s][o]}),mt(".swatch").forEach(a=>a.classList.toggle("selected",ao[+a.dataset.i]===n.color)),mt("[data-counter]").forEach(a=>{let s=a.dataset.counter,o=+a.dataset.delta,[c,l]=s==="arms"?[0,2]:[1,3],h=st(n[s]+o,c,l);a.disabled=h===n[s]||t+(s==="arms"?10:12)*(h-n[s])>e}),K("#arms-count").textContent=n.arms,K("#leg-pairs-count").textContent=n.legPairs,K("#spine-slider").value=Math.round(n.spine*100),K("#width-slider").value=Math.round(n.width*100);let i=fo();K("#stats").innerHTML=Object.entries(i).map(([a,s])=>`<div class="stat"><span>${a.toUpperCase()}</span><div><i style="width:${Math.min(s,12)/12*100}%"></i></div><b>${s}</b></div>`).join("");let r=K('[data-page][aria-pressed="true"]').dataset.page;K("#anatomy-note").textContent={shape:Sr.body[n.body]+" Tap a part or drag it onto the stage.",face:Sr.mouth[n.mouth]+" "+Sr.diet[n.diet],move:Sr.legs[n.legs]+" Try Walk to see the gait.",paint:"Choose a color and a coat. Both travel with you into the wild."}[r]}function og(n){is.length=0,ia=null,Pd(),vc(""),w.creatorMode=n;let e=n==="evolve";K("#creator-heading").textContent=e?"Reshape":"Birth Pool",K('[data-page="shape"]').click(),ie.iconsReady||(Z1(),ie.iconsReady=!0),K("#back-planets").classList.toggle("hidden",e),K("#creature-name").disabled=e,K("#begin-game").innerHTML=e?"RETURN <b>\u2192</b>":"HATCH <b>\u2192</b>",e||(w.tier=0,w.adapt=Ec()),mo(),ho(),Rc("creator")}function Rc(n){w.screen=n,mt(".screen").forEach(e=>e.classList.remove("active")),K(`#${n}-screen`).classList.add("active"),Se&&(Se.visible=n!=="creator"),n==="planet"&&Lg()}var _t=K("#preview"),Qa={yaw:Math.PI+.35,pitch:.08,zoom:7},ie={renderer:null,scene:null,camera:null,creature:null,yaw:Qa.yaw,pitch:Qa.pitch,zoom:Qa.zoom,zoomTarget:Qa.zoom,drag:!1,mode:"rotate",last:{x:0,y:0}},Wm=new Fa,bd=new de;function hy(){ie.renderer=new Qs({antialias:!0,alpha:!0}),ie.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)),ie.renderer.shadowMap.enabled=!0,ie.renderer.outputColorSpace=sn,ie.renderer.toneMapping=Ga,ie.renderer.toneMappingExposure=1.15,_t.appendChild(ie.renderer.domElement),ie.scene=new dr,ie.camera=new Kt(34,1,.1,30),ie.scene.add(new yr(16775135,2376764,3));let n=new ni(16773065,4);n.position.set(-4,7,-4),n.castShadow=!0,n.shadow.radius=2.4,n.shadow.normalBias=.018,ie.scene.add(n);let e=new ni(8650711,2);e.position.set(5,3,4),ie.scene.add(e);let t=Ze(new Vt(2.25,2.5,.28,48),je(2444612,.72));t.position.y=-.15,ie.scene.add(t);let i=Ze(new Vt(2.21,2.24,.06,64),je(9746586));i.position.y=-.015,ie.scene.add(i);let r=new Uint8Array(4096*4);for(let l=0;l<4096;l++){let h=Math.hypot(l%64-31.5,Math.floor(l/64)-31.5)/32;r.set([10,30,26,Math.round(208*Math.max(0,1-h*h)**3)],4*l)}let a=new Qn(r,64,64);a.magFilter=Ct,a.needsUpdate=!0,ie.contact=new Tt(new ti(1,1),new en({map:a,transparent:!0,depthWrite:!1})),ie.contact.rotation.x=-Math.PI/2,ie.contact.position.y=.022,ie.scene.add(ie.contact);for(let l of[1.91,2.13]){let h=Ze(new Hr(l,.022,6,72),je(16310169));h.rotation.x=Math.PI/2,h.position.y=.02,ie.scene.add(h)}ho();let s=()=>Wm.intersectObject(ie.creature,!0).some(l=>l.object.userData.editPart==="face"),o=l=>{let h=_t.getBoundingClientRect();bd.set((l.clientX-h.left)/h.width*2-1,-((l.clientY-h.top)/h.height*2-1)),Wm.setFromCamera(bd,ie.camera)},c=()=>{ie.faceEdited=!1,ie.drag=!1,ie.mode="rotate",delete _t.dataset.mode,_t.classList.remove("dragging")};_t.addEventListener("pointerdown",l=>{o(l),ie.mode=ie.sculpt?"sculpt":s()?"face":"rotate",ie.drag=!0,ie.last={x:l.clientX,y:l.clientY},_t.dataset.mode=ie.mode,_t.classList.add("dragging"),_t.setPointerCapture(l.pointerId)}),_t.addEventListener("pointerleave",()=>{ie.tracking=!1}),_t.addEventListener("pointermove",l=>{if(ie.tracking=l.pointerType==="mouse",!ie.drag){o(l),_t.dataset.hover=s()?"face":"body";return}let h=l.clientX-ie.last.x,u=l.clientY-ie.last.y;if(ie.mode==="sculpt"){ie.faceEdited||(gc(),ie.faceEdited=!0);let p=w.genome;p.width=st(p.width+h*.005,.7,1.45),p.height=st(p.height-u*.005,.8,1.35),ci()}else if(ie.mode==="face"){ie.faceEdited||(gc(),ie.faceEdited=!0);let p=Math.cos(ie.yaw)<0?1:-1;w.genome.faceX=st(w.genome.faceX-h*.55*p,-30,30),w.genome.faceY=st(w.genome.faceY+u*.45,-24,24),ho(),Pc()}else sg(),ie.yaw+=h*.009,ie.pitch=st(ie.pitch+u*.006,-.35,.45);ie.last={x:l.clientX,y:l.clientY}}),_t.addEventListener("pointerleave",()=>delete _t.dataset.hover),_t.addEventListener("pointerup",l=>{c(),_t.hasPointerCapture(l.pointerId)&&_t.releasePointerCapture(l.pointerId)}),_t.addEventListener("pointercancel",c),_t.addEventListener("wheel",l=>{let h=l.deltaMode===1?16:l.deltaMode===2?_t.clientHeight:1;ie.zoomTarget=st(ie.zoomTarget+st(l.deltaY*h,-100,100)*.0035,5.6,9),l.preventDefault()},{passive:!1}),_t.addEventListener("dblclick",Pd)}function vc(n){ie.action=n,K("#motion-preview").value=n,K("#walk-test").setAttribute("aria-pressed",String(!!n)),K("#walk-test").textContent=n?"Stop":"Walk",ie.creature&&(ie.creature.userData.clip=null,Pi[n]&&pn(ie.creature,n),ie.egg&&ie.scene.remove(ie.egg),ie.egg=null,n==="lay"&&(ie.egg=ig(w.genome),ie.egg.visible=!1,ie.scene.add(ie.egg)))}function ho(){if(!ie.scene)return;ie.creature&&ie.scene.remove(ie.creature);let n=1.15*(w.creatorMode==="evolve"?1+w.tier*.03:1);ie.creature=Qi(w.genome,{scale:n,mut:Cc(w.adapt)}),ie.creature.position.y=.05,ie.creature.userData.preview=!0,ie.scene.add(ie.creature),vc(ie.action||"")}function uy(n){if(!ie.renderer||w.screen!=="creator")return;let e=_t.getBoundingClientRect(),t=Math.max(1,e.width),i=Math.max(1,e.height),r=ie.renderer.getPixelRatio();if((ie.renderer.domElement.width!==Math.floor(t*r)||ie.renderer.domElement.height!==Math.floor(i*r))&&(ie.renderer.setSize(t,i,!1),ie.camera.aspect=t/i,ie.camera.updateProjectionMatrix()),ie.zoom=Ut(ie.zoom,ie.zoomTarget,.16),ie.creature){ie.creature.rotation.y=ie.yaw+(ie.drag||ie.fixed?0:Math.sin(n*.35)*.08);let c=ie.creature.userData.torso.position.y-ie.creature.userData.lift;ie.contact.rotation.z=ie.creature.rotation.y,ie.contact.scale.set(Math.min(4.3,2.2+w.genome.width),Math.min(4.3,2+w.genome.spine),1),ie.contact.material.opacity=st(.86-c-(ie.creature.userData.air||0)*.45,.23,.92);let l=ie.creature.userData;l.pointer=ie.tracking&&!ie.drag&&Math.cos(ie.yaw)<-.25?bd:null,Pi[ie.action]&&(!l.clip||l.clip.elapsed>Pi[ie.action]+.55)&&pn(ie.creature,ie.action),Li(ie.creature,n,ie.action==="run"?1.7:ie.action==="walk"?1:0),ie.egg&&(ie.egg.visible=(l.clip?.elapsed||0)>Pi.lay*.6,ie.egg.position.set(1.28,.49,.5))}let a=(ie.action==="jump"?2.32:1.6)+(w.genome.height-1)*1.15+(w.genome.head?.28:0)+w.tier*.08+(w.genome.stride-1)*.55+w.adapt.fleet*.07,s=ie.zoom*Math.max(a*.65,1.12*i/t)*(ie.action==="jump"?1.12:1),o=st(.1+ie.pitch,.05,1.1);ie.camera.position.set(0,a+s*Math.sin(o),s*Math.cos(o)),ie.camera.lookAt(0,a,0),ie.renderer.render(ie.scene,ie.camera)}function lg(){if(!ie.renderer)return;let n={yaw:ie.yaw,pitch:ie.pitch};ho(),ie.renderer.setSize(160,160,!1),ie.camera.aspect=1,ie.camera.updateProjectionMatrix(),ie.creature.rotation.set(0,Math.PI+.45,0),ie.camera.position.set(0,2.2,5.6),ie.camera.lookAt(0,1.5,0),ie.renderer.render(ie.scene,ie.camera);try{K("#portrait").src=ie.renderer.domElement.toDataURL("image/png")}catch{}ie.renderer.domElement.width=0,Object.assign(ie,n)}var vn=K("#game"),Nn;try{Nn=new Qs({canvas:vn,antialias:!0,powerPreference:"high-performance"})}catch{throw K("#webgl-error").classList.remove("hidden"),new Error("WebGL unavailable")}Nn.setPixelRatio(Math.min(devicePixelRatio,1.75));Nn.shadowMap.enabled=!0;Nn.shadowMap.type=Wr;Nn.outputColorSpace=sn;Nn.toneMapping=Ga;Nn.toneMappingExposure=1.05;var En=new dr,Nt=new Kt(58,innerWidth/innerHeight,.1,500),ut=new Lt;En.add(ut);var We={hemi:null,sun:null,day:1,lastDay:1},et=null,Sd=!1,Se=null,er=[],hs=[],br=null,bn={},Me={velocity:new k,yaw:Math.PI,pitch:.38,distance:10.5,dragging:!1,lastX:0,lastY:0,lunge:0,attackCd:0},Xm=(()=>{let n=Wn(42),e=[];for(let a=0;a<700;a++){let s=n()*ke,o=n()*.9+.08,c=260;e.push(Math.cos(s)*Math.cos(o*Math.PI/2)*c,Math.sin(o*Math.PI/2)*c,Math.sin(s)*Math.cos(o*Math.PI/2)*c)}let t=new pt;t.setAttribute("position",new Le(e,3));let i=new Da({color:16777215,size:1.6,sizeAttenuation:!1,transparent:!0,opacity:0,fog:!1,depthWrite:!1}),r=new Is(t,i);return En.add(r),r})(),ui=(()=>{let e=new _i(new qi(.09,0),new en({color:16777215}),220);e.frustumCulled=!1,e.instanceMatrix.setUsage(qa);let t=Array.from({length:220},()=>({life:0,max:1,pos:new k,vel:new k,size:1}));for(let r=0;r<220;r++)e.setMatrixAt(r,Qe(0,-999,0,0,0,0,0)),e.setColorAt(r,_d.set(16777215));En.add(e);let i=0;return{burst(r,a,s,o,c=14,l=3,h=3){for(let u=0;u<c;u++){let p=t[i];p.life=p.max=.6+Math.random()*.5,p.pos.set(r,a,s),p.vel.set((Math.random()-.5)*l,Math.random()*h+1,(Math.random()-.5)*l),p.size=.7+Math.random()*1.1,e.setColorAt(i,_d.set(o)),i=(i+1)%220}e.instanceColor.needsUpdate=!0},update(r){for(let a=0;a<220;a++){let s=t[a];if(s.life<=0)continue;s.life-=r,s.vel.y-=7*r,s.pos.addScaledVector(s.vel,r);let o=Math.max(0,s.life/s.max)*s.size;e.setMatrixAt(a,s.life>0?Qe(s.pos.x,s.pos.y,s.pos.z,0,0,0,o):Qe(0,-999,0,0,0,0,0))}e.instanceMatrix.needsUpdate=!0}}})();function dy(){for(We.sun?.shadow.dispose(),We.drawLighting=null,Ld=null,nn=null,Sn=null,Me.lunge=Me.attackCd=0,ut.traverse(n=>{n.userData.dispose&&(n.dispose?.(),n.userData.ownGeometry&&n.geometry.dispose(),n.userData.ownMaterial&&n.material.dispose())});ut.children.length;)ut.remove(ut.children[0]);er=[],et=null,hs=[],w.entities=[],Se=null}function qm(n,e,t,i,r){let a=.7+t()*1.2,s=t()*ke,o=Oe(i,r),c=Qe(i,o,r,0,s,0,a),l=(u,p,d,g,f,_=!0)=>n.add(u,p,d,c.clone().multiply(g),f,_),h=()=>new we(wn(t,e.leaf)).offsetHSL((t()-.5)*.03,0,(t()-.5)*.08).getHex();if(e.tree==="round"){for(let p=0;p<5;p++){let d=s+p*ke/5,g=Math.cos(d)*a*.65,f=Math.sin(d)*a*.65,_=Oe(i+2*g,r+2*f)-o;n.add("roots",Pe("root",()=>new ei(1)),je(16777215),Qe(i+g,o+.09+_*.5,r+f,0,-d,Math.atan2(_-.24,1.3*a),.91*a,.18*a,.16*a),e.trunk,!1)}l("trunk",Pe("trunk",()=>new Vt(.2,.42,2.8,7)),je(16777215,.9,0,{flat:!0}),Qe(0,1.4,0,0,0,(t()-.5)*.12),e.trunk);let u=3+Math.floor(t()*3);for(let p=0;p<u;p++){let d=p/u*ke+t(),g=.9+t()*.5;l("crown",Pe("crown",()=>new qi(1,0)),je(16777215,.88,0,{flat:!0}),Qe(Math.cos(d)*.65,3+t()*.7,Math.sin(d)*.55,t(),t(),0,g*1.1,g*.9,g),h())}}else if(e.tree==="spire"){l("trunk",Pe("trunk",()=>new Vt(.2,.42,2.8,7)),je(16777215,.9,0,{flat:!0}),Qe(0,1.4,0,0,0,(t()-.5)*.2),e.trunk);for(let u=0;u<2;u++)l("spire",Pe("spire",()=>new Pn(1,2.2,6)),je(16777215,.7,5904384,{flat:!0,glow:.5}),Qe((t()-.5)*.3,2.9+u*1.1,0,0,t(),0,1-u*.3),h())}else if(e.tree==="mushroom")l("stalk",Pe("stalk-m",()=>new Vt(.22,.34,2.4,8)),je(16777215,.6,2241365,{glow:.4}),Qe(0,1.2,0,0,0,(t()-.5)*.2),e.trunk),l("cap",Pe("cap",()=>new Wt(1.4,14,8,0,ke,0,Math.PI/2)),je(16777215,.45,1735270,{flat:!0,glow:.9}),Qe(0,2.3,0,0,0,0,1,.6+t()*.3,1),h());else{let u=h();l("cactus",Pe("cactus",()=>new Xi(.34,2.1,6,10)),je(16777215,.8,0,{flat:!0}),Qe(0,1.4,0),u);for(let p of[-1,1]){if(t()<.3)continue;let d=1.1+t()*.8;l("cactus-arm",Pe("cactus-arm",()=>new Xi(.2,.7,6,8)),je(16777215,.8,0,{flat:!0}),Qe(p*.6,d+.35,0),u),l("cactus-arm",Pe("cactus-arm",()=>new Xi(.2,.7,6,8)),je(16777215,.8,0,{flat:!0}),Qe(p*.35,d,0,0,0,Math.PI/2,.8),u)}}a>.9&&er.push({x:i,z:r,top:o+4.4*a,r:(e.tree==="cactus"?.6:1.1)*a})}function cg(){if(!Mt.muted)try{let n=Mt.ctx||(Mt.ctx=new(window.AudioContext||window.webkitAudioContext));if(n.resume().catch(()=>{}),Mt.wind)return;let e=n.createBuffer(1,n.sampleRate*4,n.sampleRate),t=e.getChannelData(0);for(let s=0;s<t.length;s++)t[s]=Math.random()*2-1;let i=n.createBufferSource(),r=n.createBiquadFilter(),a=n.createGain();i.buffer=e,i.loop=!0,r.type="bandpass",r.Q.value=.65,a.gain.value=0,i.connect(r).connect(a).connect(n.destination),i.start(),Mt.wind={filter:r,gain:a}}catch{}}function Id(){Mt.wind&&Mt.wind.gain.gain.setTargetAtTime(0,Mt.ctx.currentTime,.04)}document.addEventListener("visibilitychange",Id);var hg,Ld,na;function ug(){if(na)return na;let n=64,e=new Uint8Array(n*n*4);for(let t=0;t<n*n;t++){let i=(t%n+.5)/32-1,r=(Math.floor(t/n)+.5)/32-1;e.set([255,255,255,255*Math.max(0,1-i*i-r*r)**3],4*t)}return na=new Qn(e,n,n),na.minFilter=na.magFilter=Ct,na.needsUpdate=!0,na}function py(n){let e=n.attributes.color,t=n.attributes.position,{width:i,widthSegments:r}=n.parameters,a=i/r;for(let{x:s,z:o,r:c}of er){let l=c+1.65,h=Math.round(s/a+r/2),u=Math.round(o/a+r/2),p=Math.ceil(l/a);for(let d=Math.max(0,u-p);d<=Math.min(r,u+p);d++)for(let g=Math.max(0,h-p);g<=Math.min(r,h+p);g++){let f=d*(r+1)+g,_=1-.38*(1-lt(at(t.getX(f),t.getZ(f),s,o),0,l));e.setXYZ(f,e.getX(f)*_,e.getY(f)*_,e.getZ(f)*_)}}e.needsUpdate=!0}function fy(n,e){let t=[];if(e.glow){for(let _ of n.children)if(!(!_.isInstancedMesh||_.name!=="lamp"))for(let m=0;m<_.count;m++){let v=_.instanceMatrix.array,M=m*16;t.push(new k(v[M+12],v[M+13],v[M+14]))}}function i(_,m){let v=new en({map:ug(),transparent:!0,depthWrite:!1,fog:!1,blending:m?qs:Xr,color:m?16777215:1053474,toneMapped:!1,polygonOffset:!m,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),M=new _i(Pe("lightQuad",()=>new ti(1,1)),v,_);return M.frustumCulled=!1,M.userData.dispose=M.userData.ownMaterial=!0,M.instanceMatrix.setUsage(qa),M.renderOrder=m?3:1,M.count=0,n.add(M),M}let r=i(128,!1),a=i(t.length+256,!0),s=new Be,o=new k,c=new k,l=new k(0,0,1),h=new k,u=new on,p=new we,d=new k;function g(_,m,v){if(a.count>=a.instanceMatrix.count)return;let M=_.distanceTo(Nt.position);if(M>46||M<.6)return;let b=m*(1-lt(M,26,46));s.compose(_,Nt.quaternion,c.set(b,b,1)),a.setMatrixAt(a.count,s),a.setColorAt(a.count++,p.setHex(v))}function f(_){if(!_?.visible||_.position.distanceToSquared(Nt.position)>2116)return;let{x:m,z:v}=_.position,M=_.userData.air||0,b=_.scale.x*(1-.43*M);if(r.count<r.instanceMatrix.count){let S=_.userData.floor;S===void 0?h.set(Oe(m-.35,v)-Oe(m+.35,v),.7,Oe(m,v-.35)-Oe(m,v+.35)).normalize():h.copy(l),u.setFromUnitVectors(l,h),o.set(m,(S??Oe(m,v))+.046,v),s.compose(o,u,c.set(3.35*b,3.35*b,1)),r.setMatrixAt(r.count++,s)}for(let S of _.userData.feelers)g(S.children[0].getWorldPosition(d),1.1*b,15204208);for(let S of _.userData.ears){let x=S.children[1];x?.material.emissiveIntensity>1&&g(x.getWorldPosition(d),1.18*b,15204208)}}return()=>{r.count=a.count=0,f(Se),f(nn?.baby);for(let _ of w.entities)_.type==="creature"&&(f(_.mesh),f(_.calf)),_.type==="bone"&&!_.taken&&_.mesh.visible&&g(_.mesh.position,3.1,16767600);for(let _ of t)g(_,2.6,5897447);r.material.opacity=.39+.13*We.day,a.material.opacity=.32-.18*We.day,r.instanceMatrix.needsUpdate=a.instanceMatrix.needsUpdate=!0,a.instanceColor&&(a.instanceColor.needsUpdate=!0)}}var pc=new k,uc=new we(16749914),my=new we(9681663),gy=new we(10668031),dg=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");function vy(n,e,t,i){let r=We.sun,a=We.hemi,s=(1-lt(Math.abs(t),.02,.38))*i,o=s*(1-Math.cos(e*ke))*.5,c=1-st(i,0,1),l=(w.clock+11)%43;We.flash=!dg?.matches&&(n.lava||n.tree==="round")?lt(l,0,.16)*(1-lt(l,.16,.95)):0,We.golden=s,En.fog.color.lerp(uc,s*(n.glow?.15:.48)),En.background.lerp(uc,s*.16),a.color.set(n.glow?10399743:16774623).lerp(my,c),a.intensity=.97+1.11*i+.48*We.flash,r.color.set(16774364).lerp(uc,s).lerp(gy,c),r.intensity=.83+2.45*i+.85*We.flash;let h=w.screen==="play"?w.player.x:0,u=w.screen==="play"?w.player.z:0;pc.set(Math.cos(e*ke),.23+Math.abs(t)*1.27,.58).normalize(),r.target.position.set(h,0,u),r.position.copy(r.target.position).addScaledVector(pc,72),We.fill.position.set(h-pc.x*32,14,u-32),We.fill.intensity=(n.glow?.65:.28)+.28*c,We.fill.color.set(n.glow?6553585:n.lava?16740417:9554943).lerp(uc,o)}function yy(n,e){let t={lightAxis:{value:pc},golden:{value:0},stormFlash:{value:0},elapsed:{value:0},daylight:{value:1},horizon:{value:En.fog.color},zenith:{value:En.background},satellite:{value:new we(e.glow?11705343:e.lava?16741688:e.tree==="cactus"?16770460:14613247)}},i=new gn({side:ln,depthWrite:!1,uniforms:t,defines:{BIOME:Pt.indexOf(e)},vertexShader:`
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
      }`}),r=new Tt(Pe("skyDome",()=>new Wt(1,32,20)),i);return r.frustumCulled=!1,r.renderOrder=100,r.userData.dispose=r.userData.ownMaterial=!0,n.add(r),a=>{t.elapsed.value=a,t.daylight.value=We.day,t.golden.value=We.golden||0,t.stormFlash.value=We.flash||0}}function xy(n,e){let t=new lo,i=Wn(546+w.planet),r=e.tree==="cactus",a=Pe("column",()=>new Vt(.86,1,1,7)),s=Pe("slab",()=>new mr(1)),o=je(16777215,.93,0,{flat:!0}),c=[];for(let p=0;p<7;p++){let d=p*ke/7-.3,g=99*Math.sin(d),f=99*Math.cos(d),_=Qe(g,0,f,0,d,0),m=(v,M,b,S,x)=>t.add(v,M,b,_.clone().multiply(S),x,!1);if(r)for(let v=0;v<=18;v++){let M=v*Math.PI/18;m("sandstone",s,o,Qe(15*Math.cos(M),22*Math.sin(M)-1,0,0,0,M,3.6+4*Math.abs(Math.cos(M)),5.4,6+i()*2),v%3?11952436:14387018)}else if(e.lava){let v=25+i()*24;m("caldera",Pe("caldera",()=>new Vt(.23,1,1,13)),o,Qe(0,v/2-6,0,0,0,0,24,v,24),3679793),m("vent",a,je(16743463,.8,16726789,{glow:2}),Qe(0,v-6,0,0,0,0,5.8,1.4,5.8),16777215);for(let M=0;M<22;M++){let b=6+i()*15;m("basalt",a,o,Qe(M*2-21,b*.5-5,-9+i()*7,0,0,0,2,b,2),e.rock)}}else if(e.glow)for(let v=0;v<6;v++){let M=12+i()*26,b=i()*25-12,S=i()*10;m("gills",a,o,Qe(b,M/2-4,S,0,0,0,1.7,M,1.7),9273534),m("canopy",s,je(16777215,.55,5589452,{glow:.7}),Qe(b,M-4,S,0,0,i()*.28,9,3.6,9),wn(i,e.leaf))}else{let v=18+i()*14;for(let M=-4;M<=4;M++){let b=v+Math.abs(M)*2;m("cliff",a,o,Qe(M*4,b/2-5,0,0,0,0,4,b,5),e.rock),m("moss",s,o,Qe(M*4,b-5,0,0,0,0,5,2,6),wn(i,e.leaf))}c.push({a:d,x:g,z:f,h:v})}}for(let p=0;p<105;p++){let d=i()*ke,g=10+i()*68,f=g*Math.sin(d),_=g*Math.cos(d);if(e.glow&&Math.abs(ns(f,_))<3||ss.some(v=>hi(f,_,v)<2))continue;let m=Oe(f,_);if(e.glow)for(let v=0;v<5;v++){let M=.35+i()*1.3,b=f+i()*1.6,S=_+i()*1.6,x=Oe(b,S);t.add("hypha",a,o,Qe(b,x+M/2,S,0,0,0,.07,M,.07),e.trunk,!1),t.add("lamp",s,je(16777215,.42,2207142,{glow:1.3}),Qe(b,x+M,S,0,0,.18,.41,.2,.41),wn(i,e.leaf),!1)}else if(!e.lava&&!r){let v=wn(i,e.leaf);for(let M=0;M<7;M++){let b=M*2.4,S=Qe(f,m,_,0,b,0),x=.8+i()*.85;for(let T=1;T<=6;T++){let L=T/6;t.add("fern",Pe("pinna",()=>new ei(1)),o,S.clone().multiply(Qe(L*x,Math.sin(L*2.4)*x*.78,0,0,0,1.25-2*L,.24*x,.045,.42*(1.1-L))),v,!1)}}}}t.build(n);let l=new _i(Pe("weather",()=>new ei(1)),new en({color:r?16764546:e.glow?9306111:e.lava?3680050:11859455,transparent:!0,opacity:r?.43:.65,depthWrite:!1}),c.length?c.length*48:288);l.frustumCulled=!1,l.userData.dispose=l.userData.ownMaterial=!0,n.add(l);let h=Array.from({length:l.count},()=>[i(),i(),i()]),u=new Be;return p=>{for(let d=0;d<h.length;d++){let[g,f,_]=h[d];if(c.length){let{a:m,x:v,z:M,h:b}=c[d%c.length],S=(p*.67+f)%1,x=(g-.5)*6,T=5+2*S;u.makeScale(.85,3+_,.78).setPosition(v+x*Math.cos(m)-T*Math.sin(m),b-4-S*S*b,M-x*Math.sin(m)-T*Math.cos(m))}else if(r){let m=d%3*ke/3+p*.043,v=(f+p*.16)%1,M=p*4+g*ke+v*5,b=(.32+v*2.6)*(.6+_*.6),S=43*Math.sin(m)+b*Math.cos(M),x=43*Math.cos(m)+b*Math.sin(M);u.makeScale(.25,.09,.22).setPosition(S,Oe(S,x)+v*9,x)}else{let m=(p*.094+_)%1,v=w.player.x+Jr.euclideanModulo(g*54+p*1.3-w.player.x,54)-27,M=w.player.z+Jr.euclideanModulo(f*54-w.player.z,54)-27,b=Math.sin(m*Math.PI)*(.04+.06*g);u.makeScale(b,b,b).setPosition(v,Oe(v,M)+(e.lava?1-m:m)*14,M)}l.setMatrixAt(d,u)}l.instanceMatrix.needsUpdate=!0}}function _y(n,e,t,i){let r=Wn(173+w.planet),a=e.tree==="cactus",s=new lo;for(let M=0;M<64;M++){let b=M*ke/64,S=135+r()*24;s.add("ridge",Pe("ridge",()=>new mr(1)),je(16777215,1,0,{flat:!0}),Qe(Math.cos(b)*S,-7,Math.sin(b)*S,.2,b,r()*.4,18+r()*14,14+r()*(e.lava?46:a?17:29),18),M%3?e.rock:e.ground,!1)}s.build(n);let o=i.instanceMatrix.array.slice(),c=new Float32Array(i.count*2),l=new Map,h=(M,b)=>M*256+b;for(let M=0;M<i.count;M++){let b=h(Math.floor(o[M*16+12]/3),Math.floor(o[M*16+14]/3));l.has(b)||l.set(b,[]),l.get(b).push(M)}function u(M,b){let S=Math.floor(M/3),x=Math.floor(b/3);for(let T=S-1;T<=S+1;T++)for(let L=x-1;L<=x+1;L++){let P=l.get(h(T,L));if(P)for(let E of P){let B=o[E*16+12]-M,y=o[E*16+14]-b,U=Math.hypot(B,y);if(U>=1.45)continue;let D=(1-U/1.45)*o[E*16+5]/Math.max(.12,U);c[2*E]=B*D,c[2*E+1]=y*D}}}i.instanceMatrix.setUsage(qa);let p=new _i(Pe("mote",()=>new ei(1)),new en({color:e.lava?16755270:a?16768931:e.glow?e.accent:16774828,transparent:!0,opacity:.8,depthWrite:!1}),140);p.userData.dispose=p.userData.ownMaterial=!0,p.frustumCulled=!1;let d=Array.from({length:p.count},()=>[r()*40,r()*40,r(),r()*ke]);n.add(p);let g=[];if(!e.lava)for(let[M,b,S]of t)for(let x=0;x<4;x++){let T=new Tt(Pe("ripple",()=>new Gr(.975,1,48)),new en({color:14942207,transparent:!0,depthWrite:!1}));T.userData.dispose=T.userData.ownMaterial=!0,T.rotation.x=-Math.PI/2,T.position.set(M+Math.cos(x*3)*S*.3,ro(M,b)+.21,b+Math.sin(x*3)*S*.3),n.add(T),g.push(T)}let f=0,_=3,m=0,v=new Be;return M=>{let b=w.screen==="play"&&!w.paused&&!document.hidden,S=b&&!Mt.muted&&Mt.wind;if(!S&&m&&(Id(),m=0),w.paused||document.hidden)return;f+=M;let x=.5+.3*Math.sin(f*.61)+.2*Math.cos(f*1.17);if(S&&f>=m){let B=Mt.ctx.currentTime;if(S.filter.frequency.setTargetAtTime((e.lava?125:a?620:e.glow?340:460)*(.7+x),B,.18),S.gain.gain.setTargetAtTime(.028+x*.046,B,.18),m=f+.12,f>=_&&!e.lava){let y=We.day<.25,U=(y?3200:e.glow?900:1850)*(.85+r()*.3);dn(U,.13,"sine",.012,0,y?120:600),dn(U*1.18,.18,"sine",.009,.19,-350),_=f+(a?12:5)+r()*7}}let T=Math.exp(-5*M);for(let B=0;B<c.length;B++)c[B]*=T;if(b){u(w.player.x,w.player.z);for(let B of w.entities)B.type==="creature"&&!B.dead&&(u(B.x,B.z),B.calf&&u(B.calf.position.x,B.calf.position.z))}let L=i.instanceMatrix.array;for(let B=0;B<o.length;B+=16){let y=c[B/8]+(.09+.22*x)*Math.sin(f*2.3-o[B+12]*.45+o[B+14]*.22)*o[B+5];L[B+6]=o[B+6]+c[B/8+1],L[B+14]=o[B+14]+c[B/8+1]*.5,L[B+4]=o[B+4]+y,L[B+12]=o[B+12]+y*.5}i.instanceMatrix.needsUpdate=!0,g.forEach((B,y)=>{let U=(f*.29+y*.25)%1;B.scale.setScalar(.15+U*2.5),B.material.opacity=.45*Math.sin(Math.PI*U)});let P=b?w.player.x:0,E=b?w.player.z:0;for(let B=0;B<d.length;B++){let[y,U,D,C]=d[B],I=P+Jr.euclideanModulo(y+f*(a?3:.55)+Math.sin(C+f)-P,40)-20,N=E+Jr.euclideanModulo(U+Math.cos(C+f*.7)-E,40)-20,X=(D+f*(e.lava?.24:.1))%1,J=Oe(I,N)+.24+(a?.7*D:e.lava?X*5:D*3+.22*Math.sin(f+C)),$=st((19-Math.hypot(I-P,N-E))/5,0,1)*Math.sin(Math.PI*X)*(e.glow||e.lava?.06:a?.022:.05-.025*We.day);v.makeScale($*(a?4:1),$,$).setPosition(I,J,N),p.setMatrixAt(B,v)}p.instanceMatrix.needsUpdate=!0}}function My(n,e,t,i){let r=new Tt(fc.get("rock"));r.matrixWorld.copy(n);let a=new Fa,s=new k(0,-1,0),o=Oe(e,t),c=(h,u)=>(a.set(new k(e+h,o+20,t+u),s),a.intersectObject(r)[0]?.point.y??o),l=0;for(let h=0;h<8;h++)l+=c(Math.cos(h*ke/8)*i*.68,Math.sin(h*ke/8)*i*.68)/8;return[[i,l],[i*.5,Math.max(l,c(0,0))]]}function by(){try{et=Bm({ground:Oe,obstacles:er,radius:wr-.01,scale:Tr()})}catch(n){console.warn("Oddkin: using simple movement.",n),et=null}}function go(n=!0){dy(),Sd=n;let e=Pt[w.planet],t=Wn(800+w.planet*541);En.background=new we(e.sky),En.fog=new As(e.fog,.0095),We.hemi=new yr(16774358,e.ground,2.2),We.sun=new ni(16773314,3.2),We.sun.castShadow=!0,We.sun.shadow.mapSize.set(We.shadowSize||1024,We.shadowSize||1024),Object.assign(We.sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,far:160}),We.sun.shadow.bias=-28e-5,We.sun.shadow.normalBias=.024,We.sun.shadow.radius=2.65,We.fill=new ni(9620223,.35),We.fill.target=We.sun.target,ut.add(We.fill),ut.add(We.hemi,We.sun,We.sun.target),dc=e;let i=ss=e.lava?G1:[Dn],r=new ti(190,190,220,220);r.rotateX(-Math.PI/2);let a=r.attributes.position,s=[],o=new we(e.ground),c=o.clone().offsetHSL(.025,.03,.09),l=o.clone().offsetHSL(-.015,.02,-.08),h=new we(2758162),u=new we(e.ground).offsetHSL(0,-.05,.12);for(let E=0;E<a.count;E++){let B=a.getX(E),y=a.getZ(E);a.setY(E,Oe(B,y));let U=Math.sin(B*.19)*Math.cos(y*.17)*.5+.5,D=l.clone().lerp(c,U*.7+.15);for(let[C,I,N]of e.lava?i:[]){let X=at(B,y,C,I);X<N+5&&D.lerp(h,(1-lt(X,N,N+5))*.85)}at(B,y,0,0)<9&&D.lerp(u,(1-lt(at(B,y,0,0),4,9))*.6),s.push(D.r,D.g,D.b)}r.setAttribute("color",new Le(s,3)),r.computeVertexNormals();let p=Ze(r,new gr({map:H1(),vertexColors:!0,roughness:.95}),!1);p.userData.dispose=p.userData.ownGeometry=!0,ut.add(p);let d=yy(ut,e),g=xy(ut,e),f={value:0},_={value:1};p.material.onBeforeCompile=E=>{E.uniforms.flowTime=f,E.uniforms.sunWarmth=_,E.fragmentShader=`uniform float flowTime, sunWarmth;
`+E.fragmentShader.replace("#include <opaque_fragment>",`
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
      #include <opaque_fragment>`)},p.material.customProgramCacheKey=()=>e.name;let m=i.map(E=>V1(ut,e,E)).filter(Boolean);if(e.lava)for(let E of i){let[B,y,U]=E;hs.push({x:B,z:y,r:U*1.21,pool:E})}br=new Tt(Pe("nest-ring",()=>new Gr(aa-.25,aa,64)),new en({color:e.accent,transparent:!0,opacity:.35,depthWrite:!1})),br.rotation.x=-Math.PI/2;let v=br.geometry.attributes.position;for(let E=0;E<v.count;E++)v.setZ(E,Oe(v.getX(E),-v.getY(E))+.09);v.needsUpdate=!0,br.userData.dispose=br.userData.ownMaterial=!0,ut.add(br);let M=new lo,b=(E,B)=>(!e.glow||Math.abs(ns(E,B))>2)&&at(E,B,0,0)>8&&!i.some(([y,U,D])=>at(E,B,y,U)<D+2),S=e.tree==="cactus"?70:130;for(let E=0;E<S;E++){let B=t()*ke,y=10+Math.sqrt(t())*78,U=Math.cos(B)*y,D=Math.sin(B)*y;b(U,D)&&qm(M,e,t,U,D)}for(let E=0;E<70;E++){let B=E/70*ke+t()*.05,y=wr+4+t()*5;qm(M,e,t,Math.cos(B)*y,Math.sin(B)*y)}for(let E=0;E<55;E++){let B=t()*ke,y=9+Math.sqrt(t())*80,U=Math.cos(B)*y,D=Math.sin(B)*y;if(!b(U,D))continue;let C=.6+t()*1.6,I=Qe(U,Oe(U,D)+C*.1,D,t(),t()*ke,t()*.3,C*1.15,C*(.45+t()*.45),C*.9);M.add("rock",Pe("rock",()=>new mr(1,0)),je(16777215,.9,0,{flat:!0}),I,new we(e.rock).offsetHSL(0,0,(t()-.5)*.08).getHex()),C>1.1&&er.push({x:U,z:D,top:Oe(U,D)+C,r:C*.95,tiers:My(I,U,D,C*.95)})}let x=je(16777215,.92,e.glow?e.accent:0,{glow:.35}),T=e.tree==="cactus"?1300:4200,L=new we(e.tree==="cactus"?13218666:e.accent);for(let E=0;E<T;E++){let B=t()*ke,y=3+Math.sqrt(t())*84,U=Math.cos(B)*y,D=Math.sin(B)*y;if(e.glow&&Math.abs(ns(U,D))<1.55||i.some(I=>hi(U,D,I)<.35))continue;let C=.3+t()*.72;M.add("grass",Pe("grass",()=>new Pn(.07,1,4)),x,Qe(U,Oe(U,D)+C*.45,D,(t()-.5)*.3,t()*ke,(t()-.5)*.3,.8,C,.5),L.clone().offsetHSL((t()-.5)*.04,0,(t()-.5)*.18).getHex(),!1)}for(let E=0;E<160;E++){let B=t()*ke,y=5+Math.sqrt(t())*80,U=Math.cos(B)*y,D=Math.sin(B)*y,C=Oe(U,D),I=.7+t()*.8;e.glow&&Math.abs(ns(U,D))<1.55||i.some(N=>hi(U,D,N)<.35)||(M.add("stem",Pe("stem",()=>new Vt(.025,.035,.45,5)),je(5216589),Qe(U,C+.22*I,D,0,0,0,I),16777215,!1),M.add("bloom",Pe("bloom",()=>new qi(.16,0)),je(16777215,.6,e.glow||e.lava?4473924:0,{flat:!0,glow:.8}),Qe(U,C+.5*I,D,t(),t(),0,I,I*.7,I),wn(t,e.flowers),!1))}W1(M,e),M.build(ut),py(r),We.drawLighting=fy(ut,e);let P=_y(ut,e,i,ut.children.find(E=>E.geometry===fc.get("grass")));hg=E=>{if(P(E),!(w.paused||document.hidden)){f.value+=E,_.value=We.day,d(f.value),g(f.value);for(let B of m)B.value=f.value}},Ld=n?Wy(ut,e):null,n?(by(),wy()):(Se=Qi(w.genome,{scale:2,mut:Cc(w.adapt)}),Se.position.set(0,Oe(0,0),0),ut.add(Se))}function uo(n,e,t,i=10){for(let r=0;r<30;r++){let a=n()*ke,s=e+Math.sqrt(n())*(t-e),o=Math.cos(a)*s,c=Math.sin(a)*s;if(!(at(o,c,0,0)<i)&&!hs.some(l=>at(o,c,l.x,l.z)<l.r+2)&&!er.some(l=>at(o,c,l.x,l.z)<l.r+1))return{x:o,z:c}}return{x:e,z:0}}function pg(n,e,t,i={}){let r=1+w.tier*.18,a=Qi(n.genome,{scale:n.size,cheapShadows:!0});a.position.set(e,Oe(e,t),t),ut.add(a);let s={type:"creature",sp:n,x:e,z:t,angle:Math.random()*ke,hp:Math.round(n.hp*r),maxHp:Math.round(n.hp*r),nextRest:0,restUntil:0,mode:"wander",mesh:a,homeX:i.homeX??e,homeZ:i.homeZ??t,cd:0,callCd:0,cooldown:0,ally:!1,dead:!1,dying:0,provoked:0,stride:0,offset:Math.random()*10,pop:0};return w.entities.push(s),s}function yc(n,e,t=16){let i=uo(e,n.temper==="predator"?Math.max(28,t):t,78,n.temper==="predator"?24:12),r=n.herdSize[0]+Math.floor(e()*(n.herdSize[1]-n.herdSize[0]+1)),s=n.temper==="curious"||n.temper==="timid"?{leg:0,until:w.clock+5+Math.random()*8,bearing:Math.atan2(i.z,i.x)}:null;for(let o=0;o<r;o++){let c=pg(n,i.x+(e()-.5)*5,i.z+(e()-.5)*5,{homeX:i.x,homeZ:i.z});c.herd=s,c.slot=o-(r-1)/2,s&&o===0&&r>=3&&(c.calf=Qi({...n.genome,stride:.8,spine:n.genome.spine*.85},{scale:n.size*.57,juvenile:!0,cheapShadows:!0}),c.calf.position.copy(c.mesh.position),ut.add(c.calf))}}function Sy(){let n=new Lt,e=je(16773309,.45,5850898),t=Ze(Pe("bone-shaft",()=>new Vt(.14,.14,1.2,10)),e);t.rotation.z=Math.PI/2,n.add(t);for(let a of[-.64,.64])for(let s of[-.13,.13]){let o=Ze(Pe("bone-end",()=>new Wt(.22,12,9)),e);o.position.set(a,0,s),n.add(o)}let i=Ze(Pe("bone-ring",()=>new Hr(.9,.035,8,30)),new en({color:15204208,transparent:!0,opacity:.7}),!1);i.rotation.x=Math.PI/2,i.position.y=-.28,n.add(i);let r=new Tt(Pe("beam",()=>new Vt(.12,.12,14,6,1,!0)),new en({color:15204208,transparent:!0,opacity:.16,depthWrite:!1,fog:!1}));return r.position.y=7,r.visible=!1,n.add(r),n.userData.beam=r,n.scale.setScalar(1.2),n}function fg(n){let e=new Lt,t=Pt[w.planet];if(n==="plant"){let i=Ze(Pe("fruit",()=>new Wt(.32,16,12)),t.glow?je(8052991,.4,1739424,{glow:.9}):je(14965606,.55));i.scale.y=.82;let r=Ze(Pe("fruit-leaf",()=>new Wt(.18,10,7)),je(5217360),!1);r.scale.set(1.5,.25,.75),r.position.set(.12,.32,0),e.add(i,r)}else{let i=Ze(Pe("meat",()=>new Xi(.22,.55,8,12)),je(14252136,.62));i.rotation.z=Math.PI/2;let r=Ze(Pe("meat-bone",()=>new Vt(.07,.07,.95,7)),je(15916983),!1);r.rotation.z=Math.PI/2,e.add(i,r)}return e}function ra(n,e,t,i){let r=n==="bone"?Sy():fg(i);r.position.set(e,Oe(e,t)+.5,t),ut.add(r);let a={type:n,kind:i,x:e,z:t,taken:!1,mesh:r,phase:Math.random()*ke,age:0};return w.entities.push(a),a}function wy(){let n=Wn(4200+w.planet*131+w.tier*17);w.species=ry(w.planet),Me.velocity.set(0,0,0),Se=Qi(w.genome,{scale:Tr(),mut:Cc(w.adapt)}),Se.position.set(w.player.x,Oe(w.player.x,w.player.z),w.player.z),ut.add(Se);for(let t of w.species)for(let i=0;i<t.herds;i++)yc(t,n);for(let t=0;t<Math.min(w.tier,3);t++)yc(w.species[5],n,30);ra("bone",4,0);for(let t=0;t<20;t++){let i=uo(n,8,78,6);ra("bone",i.x,i.z)}let e=Pt[w.planet];for(let t=0;t<44;t++){let i=e.tree==="cactus"&&t<16?{x:27+Math.cos(t)*(10+n()*5),z:-22+Math.sin(t)*(10+n()*5)}:uo(n,5,78,4);ra("food",i.x,i.z,n()>.68?"meat":"plant")}}function Pc(){if(!Se)return;let{x:n,z:e}=Se.position,t=Se.rotation.y;ut.remove(Se),Se=Qi(w.genome,{scale:Sd?Tr():2,mut:Cc(w.adapt)}),Se.position.set(n,Sd&&et?et.y:Oe(n,e),e),Se.rotation.y=t,Se.visible=w.screen!=="creator",ut.add(Se)}function mg(){Object.assign(w,{tier:0,adapt:Ec(),bones:0,boneGoal:5,clock:oo*.08,victory:!1,keepExploring:!1}),w.stats={friends:0,defeats:0,bones:0,time:0},w.journal=new Set,w.lineage=[po()],w.player.x=w.player.z=0}function Ey(){w.name=K("#creature-name").value.trim()||"Pip",mg(),w.health=Ki(),w.hunger=100,go(!0),Dd(),gt(`Welcome to ${Pt[w.planet].name}, ${w.name}! Your first bone glows near the nest.`,"good"),oa()}function Dd(){cg(),w.paused=!1,lg(),Me.yaw=Math.PI,Nt.position.set(w.player.x,Oe(w.player.x,w.player.z)+6,w.player.z-10),Rc("play"),cs()}function Ty(){let n=w.lineage.at(-1);JSON.stringify(n.genome)!==JSON.stringify(w.genome)&&(n.reshaped=!0),n.genome={...w.genome},w.health=Math.min(w.health,Ki()),Pc(),Dd(),gt(`${w.name} returns, reshaped.`,"good"),oa()}function Ay(){let n=Ig();if(n){Object.assign(w,{planet:n.planet,name:n.name,genome:{...wc(),...n.genome},tier:n.tier,adapt:{...Ec(),...n.adapt},bones:n.bones,boneGoal:n.boneGoal,health:n.health,hunger:n.hunger,clock:n.clock,stats:{...w.stats,observations:{},...n.stats},journal:new Set(n.journal),victory:!!n.victory,keepExploring:!!n.keepExploring}),w.player.x=w.player.z=0,w.lineage=Array.isArray(n.lineage)&&n.lineage.length?n.lineage:[po()],K("#creature-name").value=w.name,w.creatorMode="new",go(!0);for(let e of n.allies||[]){let t=w.species[e];if(!t)continue;let i=pg(t,(Math.random()-.5)*6,(Math.random()-.5)*6);Sg(i,!0)}Dd(),gt(`Welcome back, ${w.name}. Day ${Math.floor(w.clock/oo)+1} on ${Pt[w.planet].name}.`,"good")}}function jm(){rs(),By(),w.paused=!1,mt(".modal").forEach(n=>n.classList.add("hidden")),Ar(!1),mg(),w.genome=wc(),K("#creature-name").value="Pip",w.health=100,go(!1),Rc("planet"),mo()}function xc(n){Ot.active||w.screen==="play"&&(!K("#evolve-modal").classList.contains("hidden")||!K("#victory-modal").classList.contains("hidden")||(w.paused=n,vo(),n&&Ar(!1),K("#pause-modal").classList.toggle("hidden",!n),n&&(Iy(),K("#resume-btn").focus({preventScroll:!0}),K(".journal-card").scrollTop=0)))}function po(n=null,e=[]){return{tier:w.tier,genome:{...w.genome},adapt:{...w.adapt},trait:n,alternatives:e}}function gg(){let n=Wn(77+w.tier*13+w.planet);return ts.filter(e=>w.adapt[e.id]<eg).sort(()=>n()-.5).slice(0,3)}function wd(n){let e=Qi(n.genome,{mut:n.adapt}),t=new dr,i=new ji(-1,1,1,-1,.1,35),r=new ni(16772561,3.3),a=new ni(8320988,2.2);r.position.set(-4,6,5),a.position.set(3,4,-3),t.add(e,r,a,new yr(16775650,7706003,1.75));let s=new Mn().setFromObject(e,!0),o=s.getCenter(new k),c=s.getSize(new k),l=Math.max(3.8,c.y*1.23,Math.hypot(c.x,c.z)*1.09);function h(u,p=.65,d=1){let g=u.width,f=u.height,_=g/f;i.left=-_,i.right=_,i.zoom=2*d*Math.min(1,_)/l,i.updateProjectionMatrix(),e.rotation.y=Math.PI+p,i.position.set(0,o.y+1.85,10),i.lookAt(0,o.y,0);let m=ie.renderer,v=m.getPixelRatio();(m.domElement.width!==Math.floor(g*v)||m.domElement.height!==Math.floor(f*v))&&m.setSize(g,f,!1),m.render(t,i);let M=u.getContext("2d");M.clearRect(0,0,g,f),M.drawImage(m.domElement,0,0,g,f)}return{model:e,paint:h}}function es(n,e,t=176,i=176){let r=document.createElement("canvas");return r.width=t,r.height=i,r.setAttribute("role","img"),r.setAttribute("aria-label",e),wd(n).paint(r),r}var Cy={fleet:"Watch the legs lengthen as the hips rise.",thorn:"Look along the back for three new defensive spines.",kindred:"The pink crest fans out above the head.",fang:"Two tusks grow beneath the snout.",senses:"Glowing tips grow on the paired feelers.",gut:"A new amber band forms across the abdomen."};function Ry(n,e,t){let i=n.userData,r=t.userData,a=[],s=[];t.traverse(l=>{l.userData.trait===e&&a.push(l)}),n.traverse(l=>{if(l.userData.trait!==e)return;let h=a[s.length];s.push({o:l,from:h?.scale.clone()||new k(.001,.001,.001),to:l.scale.clone(),anchor:h?.position.clone()||l.position.clone(),end:l.position.clone(),startRotation:h?.quaternion.clone()||l.quaternion.clone(),endRotation:l.quaternion.clone()})});let o=i.limbs.map((l,h)=>[l,r.limbs[h].scale.y,l.scale.y]),c=i.lift;return l=>{let h=lt(l,.12,.83);if(e==="fleet"){i.lift=Ut(r.lift,c,h);for(let[p,d,g]of o)p.scale.y=Ut(d,g,h)}Li(n,1.8*l,0),s.forEach(({o:p,from:d,to:g,anchor:f,end:_,startRotation:m,endRotation:v},M)=>{let b=e==="thorn"?.065*M:0,S=lt(l,b,Math.min(.98,b+.46));p.scale.lerpVectors(d,g,S),p.position.lerpVectors(f,_,h),e!=="senses"&&p.quaternion.slerpQuaternions(m,v,h)});let u=.055*Math.sin(Math.PI*h);i.body.scale.x*=1+u,i.body.scale.y*=1+u}}var _c=0;function rs(){cancelAnimationFrame(_c),_c=0}function Ym(n,e,t,i){rs(),n.replaceChildren();let r=wd(t),a=t.adapt[i.id],s=wd(e),o=Ry(r.model,i.id,s.model),c=i.id==="thorn"?1.18:i.id==="gut"?.22:.63,l=document.createElement("div");l.className="evo-pair",l.innerHTML="<figure><figcaption>BEFORE</figcaption></figure><figure><figcaption>AFTER</figcaption></figure>";let h=document.createElement("canvas");h.width=300,h.height=228,h.setAttribute("role","img"),h.setAttribute("aria-label","Previous form"),s.paint(h,c);let u=h.cloneNode();u.setAttribute("aria-label",i.name+" rank "+a),l.firstElementChild.prepend(h),l.lastElementChild.prepend(u);let p=document.createElement("p"),d=document.createElement("button");d.className="replay-growth",p.textContent=Cy[i.id]+" "+i.text,n.append(l,p,d);function g(m){if(m===0){s.paint(u,c);return}o(m),r.paint(u,c+.6*Math.sin(Math.PI*m),1+.1*Math.sin(Math.PI*m))}function f(){rs(),g(1),d.textContent="Replay growth"}function _(){let m=performance.now();d.textContent="Skip animation";let v=M=>{if(!n.isConnected||n.closest(".hidden")){rs();return}let b=st((M-m)/2200,0,1);if(b>=1){f();return}g(b),_c=requestAnimationFrame(v)};v(m)}d.onclick=()=>_c?f():_(),dg?.matches?f():_()}function Py(){let n=K("#lineage-list"),e=K("#lineage-detail");n.replaceChildren();let t=w.lineage,i=s=>ts.find(o=>o.id===s.trait)?.name||(s.tier?"Saved form":"Hatchling");function r(s){let o=t[s],c=t[s-1];for(let[p,d]of[...n.children].entries())d.setAttribute("aria-pressed",String(p===s));e.replaceChildren();let l=document.createElement("p"),h=ts.find(p=>p.id===o.trait);if(l.textContent=h?h.name+" \xB7 Rank "+o.adapt[h.id]+" \u2014 "+h.text:o.tier?"This expedition started before lineage tracking. Earlier forms are unavailable.":"The original form you designed in the Birth Pool.",o.reshaped&&(l.textContent+=" This form also includes your Birth Pool edits."),e.append(l),c){let p=document.createElement("div");p.className="lineage-compare",p.append(es(c,"Tier "+c.tier),document.createTextNode("\u2192"),es(o,"Tier "+o.tier)),e.prepend(p)}let u=ts.filter(p=>o.alternatives?.includes(p.id));if(u.length&&c){let p=document.createElement("details");p.innerHTML="<summary>Other paths at this stage</summary>";for(let d of u){let g={...c,adapt:{...c.adapt,[d.id]:c.adapt[d.id]+1}},f=document.createElement("div"),_=document.createElement("span");_.textContent=d.name+" \xB7 "+d.text,f.append(es(g,d.name),_),p.append(f)}e.append(p)}}t.forEach((s,o)=>{let c=document.createElement("button");c.textContent="T"+s.tier+" \xB7 "+i(s),c.prepend(es(s,i(s))),c.onclick=()=>r(o),n.append(c)}),r(t.length-1);let a=()=>{n.scrollLeft=n.scrollWidth};K(".lineage").ontoggle=a,a()}function Iy(){let n=w.stats,e=[[`${w.tier}/${so}`,"EVOLUTIONS"],[w.journal.size+"/"+w.species.length,"SPECIES"],[n.friends,"BEFRIENDED"],[n.defeats,"DEFEATED"]];K("#journal-summary").innerHTML=e.map(([t,i])=>`<div><b>${t}</b><small>${i}</small></div>`).join(""),K("#journal-list").innerHTML=w.species.map(t=>w.journal.has(t.id)?`<div class="journal-entry recorded" data-species="${t.id}"><div><strong>${t.name.toUpperCase()}</strong><em class="${t.temper}">${as[t.temper].label}</em><p class="specimen-code">No. 0${t.id+1} \xB7 ${Pt[w.planet].name} \xB7 ${Vn.diet[t.genome.diet][0]}</p><p>${ay(t)}</p><details><summary>Anatomy</summary><p>${Sr.body[t.genome.body]} ${Sr.mouth[t.genome.mouth]}</p></details>${jy(t)}</div></div>`:'<div class="journal-entry unknown"><i style="background:#bbb"></i><div><strong>UNKNOWN SPECIES</strong><p>Explore further to observe it.</p></div></div>').join("");for(let t of mt(".journal-entry.recorded")){let i=w.species[+t.dataset.species];t.prepend(es(i,i.name))}Py()}function Nd(){if(Sn||["jump","lay","drink"].includes(Se?.userData.clip?.name)||w.bones<w.boneGoal||w.screen!=="play"||w.paused)return;Ar(!1),w.paused=!0,vo();let n=gg();if(K("#growth").replaceChildren(),!n.length){w.paused=!1,gt("Every adaptation is maxed out. You are complete.","good");return}K("#evolve-eyebrow").textContent=w.tier>=so?"BONUS EVOLUTION":`EVOLUTION ${w.tier+1} OF ${so}`,K("#evolve-title").textContent="Choose an adaptation",K("#evolve-sub").textContent="Your discoveries have unlocked a permanent trait.",K("#evolution-options").innerHTML=n.map(e=>`<button class="evolution-option" data-id="${e.id}"><span aria-hidden="true">${e.icon}</span><strong>${e.name} \xB7 RANK ${w.adapt[e.id]+1}</strong><small>${e.text}</small></button>`).join(""),mt(".evolution-option").forEach((e,t)=>{let i=n[t],r=po();r.adapt[i.id]++,e.querySelector("span").replaceWith(es(r,i.name)),e.addEventListener("click",()=>vg(i))}),K("#evolve-modal").classList.remove("hidden"),K(".evolution-card").scrollTop=0,K(".evolution-option").focus()}function vg(n){if(!n||w.bones<w.boneGoal||w.adapt[n.id]>=eg)return;let e=po(),t=gg().map(s=>s.id).filter(s=>s!==n.id);w.tier++,w.adapt[n.id]++;let i=po(n.id,t);w.lineage.push(i),lg(),w.bones-=w.boneGoal,w.boneGoal+=2;let r=Ki();w.health=r,Pc(),Ii.evolve();let a=Se.position;if(ui.burst(a.x,a.y+2,a.z,15204208,40,6,5),yc(w.species[5],Math.random,30),oa(),w.tier>=so&&!w.victory){K("#evolve-modal").classList.add("hidden"),Ly(),Ym(K("#victory-growth"),e,i,n),K(".victory-card").scrollTop=0;return}Ym(K("#growth"),e,i,n),K("#evolve-eyebrow").textContent=`EVOLUTION ${w.tier} COMPLETE`,K("#evolve-title").textContent=`${n.name} awakened`,K("#evolve-sub").textContent=`You now have ${os()} genes (+10). Reshape your body in the Birth Pool, or head straight back out.`,K("#evolution-options").innerHTML=`
    <button class="evolution-option" data-next="reshape"><span aria-hidden="true">\u{1F9EC}</span><strong>RESHAPE</strong><small>Spend your new genes on diet, body, and limbs.</small></button>
    <button class="evolution-option wide" data-next="wild"><span aria-hidden="true">\u{1F33F}</span><strong>BACK TO THE WILD</strong><small>Keep your current form. You can reshape at your next evolution.</small></button>`,mt("[data-next]").forEach(s=>s.addEventListener("click",()=>{K("#evolve-modal").classList.add("hidden"),rs(),K("#growth").replaceChildren(),s.dataset.next==="reshape"?og("evolve"):(w.paused=!1,cs(),gt(`Evolution ${w.tier}: ${n.name} rank ${w.adapt[n.id]}!`,"good"))})),K(".evolution-option").focus({preventScroll:!0}),K(".evolution-card").scrollTop=0,cs()}function Ly(){w.victory=!0,w.paused=!0;let n=w.stats,e=Pt[w.planet];K("#victory-title").textContent=`Apex of ${e.name}`;let t=w.entities.filter(i=>i.ally&&!i.dead).length;K("#victory-sub").textContent=`${w.name} has evolved five times and now shapes life on ${e.name}. ${t?`A pack of ${t} runs at your side.`:"You made it alone \u2014 a true solitary apex."}`,K("#victory-stats").innerHTML=[[Math.floor(n.time/60)+"m","EXPEDITION"],[n.friends,"BEFRIENDED"],[n.defeats,"DEFEATED"],[`${w.journal.size}/${w.species.length}`,"SPECIES"]].map(([i,r])=>`<div><b>${i}</b><small>${r}</small></div>`).join(""),K("#victory-modal").classList.remove("hidden"),K("#keep-exploring").focus(),oa()}function Ud(n,e){let t=null,i=e;for(let r of w.entities){if(!n(r))continue;let a=at(r.x,r.z,w.player.x,w.player.z);a<i&&(i=a,t=r)}return t}var sa=n=>n.type==="creature"&&!n.dead&&!n.ally,Dy=n=>(n.type==="bone"||n.type==="food")&&!n.taken&&!n.drop;function Ji(n){if(w.screen!=="play"||w.paused)return;let e=Se.userData.clip?.name;if(!(Sn||["lay","drink"].includes(e))){if(n==="jump"&&et&&!Re.active){et.jump();return}e!=="jump"&&(n==="jump"&&!Re.active?pn(Se,"jump"):n==="context"&&!Re.active?ty():n==="collect"?Ny():n==="friend"?Re.active?bg():_g():n==="attack"&&Uy())}}function Ny(){let n=Ud(Dy,3.8);if(!n){gt("Move closer to food or a glowing bone");return}if(n.type==="bone"){n.taken=!0,n.mesh.visible=!1,Od("Evolution bone collected!"),Ii.pickup(),ui.burst(n.x,n.mesh.position.y,n.z,15204208,18);return}if(!Ac(n.kind)){gt(`Your ${Vn.diet[w.genome.diet][0].toLowerCase()} gut can't digest that`,"bad");return}n.taken=!0,n.mesh.visible=!1;let e=w.genome.diet,t=e===1||w.adapt.gut>=2&&!(e===0&&n.kind==="plant"||e===2&&n.kind==="meat")?24:n.kind==="meat"?36:30;w.hunger=Math.min(100,w.hunger+t),w.health=Math.min(Ki(),w.health+8),Se.rotation.y=Math.atan2(w.player.x-n.x,w.player.z-n.z),pn(Se,"eat",n.kind),Ii.eat(),ui.burst(n.x,n.mesh.position.y,n.z,n.kind==="plant"?10216299:16751226,10,2,2),gt(n.kind==="plant"?`Fruit! +${t} hunger`:`Protein! +${t} hunger`)}function Od(n){w.bones++,w.stats.bones++,n&&gt(w.bones===w.boneGoal?"Your DNA is ready \u2014 press V to evolve!":n,"good"),cs()}function Uy(){if(Me.attackCd>0)return;Me.attackCd=.5,Me.lunge=1;let n=Ud(sa,3.4+Tr());if(n&&(Se.rotation.y=Math.atan2(w.player.x-n.x,w.player.z-n.z)),pn(Se,"bite"),Ii.bite(),!n)return;let e=fo().attack+Math.floor(Math.random()*3);yg(n,e,!0)}function yg(n,e,t){n.hp-=e,n.provoked=12,pn(n.mesh,"hurt"),ui.burst(n.x,n.mesh.position.y+1.5*n.sp.size,n.z,16777215,8,3,2);for(let i of w.entities)i!==n&&sa(i)&&i.sp===n.sp&&at(i.x,i.z,n.x,n.z)<12&&(i.provoked=10);n.hp>0||(n.dead=!0,n.dying=Pi.fall,pn(n.mesh,"fall"),w.stats.defeats++,ra("food",n.x,n.z,"meat"),Od(`${n.sp.name} defeated. DNA gained.`),t&&w.target===n&&(w.target=null))}var Re={active:!1,target:null,angle:0,speed:3.4,zone:0,width:1,hits:0,misses:0,flash:0,flashColor:""},xg=K("#call-canvas"),Oy=xg.getContext("2d");function _g(){let n=Ud(sa,5.5);if(!n){gt("Get closer to a wild creature to call to it");return}if(w.entities.filter(t=>t.ally&&!t.dead).length>=Md()){gt(`Your pack is full (${Md()}). Evolve Kindred Call for more room.`,"bad");return}if(n.callCd>0){gt(`${n.sp.name} is ignoring you for now`);return}if(n.mode==="chase"&&n.provoked>0){gt(`${n.sp.name} is too riled up to listen!`,"bad");return}let e=fo().social;Object.assign(Re,{active:!0,target:n,angle:-Math.PI/2,hits:0,misses:0,flash:0,speed:3.2+(as[n.sp.temper].hostile?.8:0)+w.tier*.1,width:st(as[n.sp.temper].window+e*.045+w.adapt.kindred*.18,.45,2.2)}),Re.zone=Re.angle+1.6+Math.random()*2.4,n.mode="listen",K("#call").classList.remove("hidden"),K("#call-text").innerHTML=`Calling ${n.sp.name}: press <b>F</b> in the green`}function Mg(){let n=Er(Re.zone,Re.angle);return Math.abs(n)<=Re.width/2}function bg(){if(Re.active){if(Mg()){if(pn(Se,"call"),Ii.beat(Re.hits),Re.hits++,Re.flash=1,Re.flashColor="#d5f164",ui.burst(Re.target.x,Re.target.mesh.position.y+2.2,Re.target.z,16747473,6,1.5,2),Re.hits>=3){Sg(Re.target),Ar(!0);return}Re.zone=Re.angle+1.4+Math.random()*2.8}else if(Ii.miss(),Re.misses++,Re.flash=1,Re.flashColor="#ff7058",Re.misses>=2){let n=Re.target;Ar(!1),n.callCd=8,as[n.sp.temper].hostile?(n.provoked=8,gt(`${n.sp.name} took that as a threat!`,"bad")):(n.provoked=5,gt(`${n.sp.name} lost interest.`,"bad"))}}}function Ar(){Re.target&&Re.target.mode==="listen"&&(Re.target.mode="wander"),Re.active=!1,Re.target=null,K("#call").classList.add("hidden")}function Fy(n){if(!Re.active)return;Re.angle+=Re.speed*n,Re.flash=Math.max(0,Re.flash-n*3);let e=Oy,t=xg.width,i=t/2,r=t*.36;e.clearRect(0,0,t,t),e.lineCap="round",e.lineWidth=22,e.strokeStyle="rgba(7,27,25,.6)",e.beginPath(),e.arc(i,i,r,0,ke),e.stroke(),e.strokeStyle="#7fffc4",e.beginPath(),e.arc(i,i,r,Re.zone-Re.width/2,Re.zone+Re.width/2),e.stroke(),e.fillStyle="#fff";let a=i+Math.cos(Re.angle)*r,s=i+Math.sin(Re.angle)*r;e.beginPath(),e.arc(a,s,16,0,ke),e.fill(),Re.flash>0&&(e.globalAlpha=Re.flash,e.fillStyle=Re.flashColor,e.beginPath(),e.arc(i,i,r-26,0,ke),e.fill(),e.globalAlpha=1);for(let c=0;c<3;c++)e.fillStyle=c<Re.hits?"#d5f164":"rgba(255,255,255,.3)",e.beginPath(),e.arc(i+(c-1)*34,i,11,0,ke),e.fill();e.fillStyle="#ff7058";for(let c=0;c<Re.misses;c++)e.beginPath(),e.arc(i+(c-.5)*26,i+40,6,0,ke),e.fill();let o=Re.target;(!o||o.dead||at(o.x,o.z,w.player.x,w.player.z)>8)&&(Ar(),gt("The call faded."))}function Sg(n,e=!1){n.ally=!0,n.mode="follow",n.provoked=0,!e&&(w.stats.friends++,Ii.friend(),ui.burst(n.x,n.mesh.position.y+2,n.z,16747473,22,3,4),Od(`${n.sp.name} joined your pack!`),oa())}var yn={x:0,y:0,id:null,sprint:!1};addEventListener("keydown",n=>{if(Ot.active){(n.code!=="KeyP"||!n.repeat)&&ix(n);return}if(!(n.target instanceof HTMLInputElement||n.target instanceof HTMLSelectElement)){if(n.code==="KeyP"&&!n.repeat&&w.screen==="play"){Sc(!0);return}if(!(n.code==="Space"&&n.target instanceof HTMLButtonElement&&n.target.matches(":focus-visible"))){if(n.code==="Escape"&&w.screen==="play"){n.preventDefault(),xc(!w.paused);return}if(n.code==="KeyM"&&w.screen==="play"){Rg();return}w.screen!=="play"||w.paused||(bn[n.code]=!0,["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(n.code)&&n.preventDefault(),!n.repeat&&(n.code==="KeyJ"&&Ji("jump"),n.code==="KeyR"&&Ji("context"),n.code==="KeyE"&&Ji("collect"),n.code==="KeyF"&&Ji("friend"),n.code==="Space"&&Ji("attack"),n.code==="KeyV"&&Nd()))}}});addEventListener("keyup",n=>{bn[n.code]=!1});addEventListener("blur",vo);document.addEventListener("visibilitychange",()=>{document.hidden&&w.screen==="play"&&!w.paused&&xc(!0)});vn.addEventListener("pointerdown",n=>{w.screen!=="play"||w.paused&&!Ot.active||(Me.dragging=!0,Me.lastX=n.clientX,Me.lastY=n.clientY,vn.setPointerCapture(n.pointerId),vn.classList.add("looking"))});vn.addEventListener("pointermove",n=>{if(!Me.dragging)return;let e=n.clientX-Me.lastX,t=n.clientY-Me.lastY;Me.lastX=n.clientX,Me.lastY=n.clientY,Me.yaw-=e*.006,Me.pitch=st(Me.pitch+t*.004,Ot.active?-.12:.12,Ot.active?1.35:.85)});var wg=n=>{Me.dragging=!1,vn.hasPointerCapture(n.pointerId)&&vn.releasePointerCapture(n.pointerId),vn.classList.remove("looking")};vn.addEventListener("pointerup",wg);vn.addEventListener("pointercancel",wg);vn.addEventListener("wheel",n=>{w.screen==="play"&&(w.paused&&!Ot.active||(Me.distance=st(Me.distance+Math.sign(n.deltaY),Ot.active?3:6.5,Ot.active?25:16),Ot.active&&(K("#photo-distance").value=Me.distance),n.preventDefault()))},{passive:!1});function vo(){for(let n of Object.keys(bn))bn[n]=!1;Me.dragging=!1,yn.x=yn.y=0,vn.classList.remove("looking")}function Eg(){document.body.classList.add("touch-mode")}matchMedia("(pointer: coarse)").matches&&Eg();addEventListener("touchstart",Eg,{once:!0,passive:!0});var ls=K("#stick"),Tg=K("#stick-knob");ls.addEventListener("pointerdown",n=>{yn.id=n.pointerId,ls.setPointerCapture(n.pointerId),Cg(n)});ls.addEventListener("pointermove",n=>{n.pointerId===yn.id&&Cg(n)});var Ag=()=>{yn.id=null,yn.x=yn.y=0,Tg.style.transform=""};ls.addEventListener("pointerup",Ag);ls.addEventListener("pointercancel",Ag);function Cg(n){let e=ls.getBoundingClientRect(),t=e.width/2,i=n.clientX-(e.left+t),r=n.clientY-(e.top+t),a=Math.hypot(i,r);a>t&&(i*=t/a,r*=t/a),yn.x=i/t,yn.y=-r/t,Tg.style.transform=`translate(${i}px, ${r}px)`}mt(".touch-actions button").forEach(n=>n.addEventListener("pointerdown",e=>{e.preventDefault();let t=n.dataset.action;t==="sprint"?(yn.sprint=!yn.sprint,n.classList.toggle("on",yn.sprint)):Ji(t)}));function Rg(){Mt.muted=!Mt.muted,Mt.muted?Id():w.screen==="play"&&cg();try{localStorage.setItem("oddkin-muted",Mt.muted?"1":"0")}catch{}Pg()}function Pg(){let n=K("#mute-btn");n.setAttribute("aria-pressed",String(Mt.muted)),n.setAttribute("aria-label",Mt.muted?"Unmute sound":"Mute sound")}function oa(){if(!Sn&&!(w.screen!=="play"&&w.creatorMode!=="evolve"))try{localStorage.setItem(Cd,JSON.stringify({v:2,lineage:w.lineage,planet:w.planet,name:w.name,genome:w.genome,tier:w.tier,adapt:w.adapt,bones:w.bones,boneGoal:w.boneGoal,health:Math.round(w.health),hunger:Math.round(w.hunger),clock:w.clock,stats:w.stats,journal:[...w.journal],victory:w.victory,keepExploring:w.keepExploring,allies:w.entities.filter(n=>n.ally&&!n.dead).map(n=>n.sp.id)}))}catch{}}function Ig(){try{let n=JSON.parse(localStorage.getItem(Cd));return n&&n.v===2&&Pt[n.planet]?n:null}catch{return null}}function By(){try{localStorage.removeItem(Cd)}catch{}}function Lg(){let n=Ig();K("#continue-btn").classList.toggle("hidden",!n),n&&(K("#continue-label").textContent=`${n.name.toUpperCase()} \xB7 ${Pt[n.planet].name.toUpperCase()} \xB7 TIER ${n.tier}`)}function gt(n,e=""){let t=K("#toast");t.textContent=n,t.className=`toast show ${e}`,clearTimeout(gt.t),gt.t=setTimeout(()=>t.classList.remove("show"),2600)}function cs(){let n=rg();K("#context-btn").hidden=!n,K("#context-btn span").textContent=n==="lay"?"Lay egg":"Drink";let e=Ki();K("#photo-btn").disabled=!!(Re.active||Sn);let t=w.target&&at(w.player.x,w.player.z,w.target.x,w.target.z)<3.8,i=w.hunger<25?"Find food soon":w.health<e*.3?"Return to the nest to heal":n==="drink"?"Fresh water nearby":t&&w.target.type==="bone"?"Collect the glowing bone":t&&w.target.type==="food"&&Ac(w.target.kind)?"Food within reach":"";K("#field-hint").textContent=i,K("#field-hint").hidden=!i,K(".vitals").classList.toggle("critical",w.health<e*.3||w.hunger<25),K("#hud-name").textContent=w.name.toUpperCase(),K("#hud-diet").textContent=Vn.diet[w.genome.diet][0].toUpperCase(),K("#hud-tier").textContent=w.victory?"APEX SPECIES":`EVOLUTION ${w.tier} OF ${so}`,K("#pack-count").textContent=w.entities.filter(s=>s.ally&&!s.dead).length,K("#pack-max").textContent=Md(),K("#bone-count").textContent=w.bones,K("#bone-goal").textContent=w.boneGoal;let r=Math.min(w.bones,w.boneGoal),a=r>=w.boneGoal;K("#objective-progress").style.width=`${r/w.boneGoal*100}%`,K("#objective-text").textContent=a?"Your DNA is ready \u2014 evolve!":w.victory?"Apex reached. The world is yours to explore.":r===0&&w.tier===0?"Find your first bone":`Gather ${w.boneGoal-r} more evolution bone${w.boneGoal-r===1?"":"s"}`,K("#evolve-btn").classList.toggle("hidden",!a),K(".bones").classList.toggle("ready",a),K("#health-bar").style.width=`${w.health/e*100}%`,K("#health-text").textContent=Math.ceil(w.health),K("#hunger-bar").style.width=`${w.hunger}%`,K("#hunger-text").textContent=Math.ceil(w.hunger),K("#hunger-bar").style.background=w.hunger<25?"var(--coral)":""}var gd="";function ky(){let n=w.target,e=K("#target-card");if(!n){e.classList.add("hidden"),gd="";return}e.classList.remove("hidden");let t=n.type==="creature",i=K("#target-hp");i.classList.toggle("hidden",!t),t&&(i.firstElementChild.style.width=`${Math.max(0,n.hp/n.maxHp)*100}%`);let r=t?`${n.sp.id}:${n.mode}:${n.provoked>0}`:`${n.type}:${n.kind}`;if(r!==gd)if(gd=r,n.type==="bone")K("#target-kind").textContent="ANCIENT REMAINS",K("#target-name").textContent="EVOLUTION BONE",K("#target-mood").textContent="Glowing with old DNA",K("#target-actions").innerHTML="<b>E</b> Collect",e.classList.remove("hostile");else if(n.type==="food"){let a=Ac(n.kind);K("#target-kind").textContent="EDIBLE FIND",K("#target-name").textContent=n.kind==="plant"?"WILD FRUIT":"FRESH MEAT",K("#target-mood").textContent=a?"You can digest this":`Your ${Vn.diet[w.genome.diet][0].toLowerCase()} gut can't digest this`,K("#target-actions").innerHTML=a?"<b>E</b> Eat":"",e.classList.toggle("hostile",!a)}else{let a=as[n.sp.temper],s=n.mode==="chase"||a.hostile&&n.provoked>0;K("#target-kind").textContent=`${a.label} \xB7 ${Vn.diet[n.sp.genome.diet][0].toUpperCase()}`,K("#target-name").textContent=n.sp.name.toUpperCase(),K("#target-mood").textContent=s?"Hostile \u2014 it will attack!":n.mode==="flee"?"Fleeing":bc[n.mode]||a.mood,K("#target-actions").innerHTML="<b>F</b> Call <b>SPACE</b> Bite",e.classList.toggle("hostile",s)}}var Dg=K("#radar"),Rt=Dg.getContext("2d");function zy(){let n=Dg.width,e=n/2,t=$1();Rt.clearRect(0,0,n,n),Rt.save(),Rt.beginPath(),Rt.arc(e,e,e-2,0,ke),Rt.clip(),Rt.strokeStyle="rgba(255,255,255,.12)",Rt.lineWidth=2;for(let s of[.33,.66])Rt.beginPath(),Rt.arc(e,e,(e-2)*s,0,ke),Rt.stroke();let i=Math.cos(Me.yaw),r=Math.sin(Me.yaw),a=(s,o,c,l)=>{let h=s-w.player.x,u=o-w.player.z,p=h*i-u*r,d=h*r+u*i,g=p/t*(e-10),f=d/t*(e-10),_=Math.hypot(g,f);if(_>e-10){if(c!=="#e7ff70")return;g*=(e-10)/_,f*=(e-10)/_,l*=.7}Rt.fillStyle=c,Rt.beginPath(),Rt.arc(e+g,e+f,l,0,ke),Rt.fill()};a(0,0,"rgba(213,241,100,.35)",aa/t*(e-10));for(let s of w.entities)s.type==="bone"&&!s.taken?a(s.x,s.z,"#e7ff70",7):s.type==="food"&&!s.taken&&Ac(s.kind)?a(s.x,s.z,"rgba(255,255,255,.55)",3.5):s.type==="creature"&&!s.dead&&a(s.x,s.z,s.ally?"#7fffc4":s.sp.temper==="predator"?"#ff7058":s.sp.temper==="territorial"?"#f1bd54":"#cfe7ff",6);Rt.restore(),Rt.fillStyle="#fff",Rt.beginPath(),Rt.moveTo(e,e-12),Rt.lineTo(e-8,e+8),Rt.lineTo(e+8,e+8),Rt.closePath(),Rt.fill()}function Mc(n,e,t=.5){return er.some(i=>Math.hypot(n-i.x,e-i.z)<i.r+t)}var vd=0,$m=0,io=0,yd=0,xd=0;function Ed(n,e){if(Sn)return;!Se.userData.clip&&n>1&&pn(Se,"hurt");let t=Math.max(1,n*Math.pow(.75,w.adapt.thorn));w.health=Math.max(0,w.health-t),K("#vignette").classList.add("hurt"),clearTimeout($m),$m=setTimeout(()=>K("#vignette").classList.remove("hurt"),220),w.health<=0&&(Sn={message:e,remaining:Pi.fall},pn(Se,"fall"),Ar(),vo())}function Gy(n){Sn=null,Se.userData.clip=null,Se.position.set(0,Oe(0,0),0),Li(Se,Se.userData.lastTime,0);let e=Math.floor(w.bones/2);w.bones-=e,w.health=Ki()*.6,w.hunger=Math.max(w.hunger,55),w.player.x=w.player.z=0,et?.place(0,0),Me.velocity.set(0,0,0),Ar();for(let t of w.entities)t.type==="creature"&&t.mode==="chase"&&(t.mode="wander",t.provoked=0);Ii.hurt(),gt(`${n} You woke at the nest${e?` and dropped ${e} bone${e>1?"s":""}`:""}.`,"bad"),cs()}function Td(n){let e=Pt[w.planet];w.screen==="play"&&!w.paused&&(w.clock+=n);let t=w.clock/oo%1,i=Math.sin(t*ke),r=lt(i+.3,-.1,.4)*e.dayLight;We.day=r;let a=new we(e.nightSky),s=new we(e.sky);En.background.copy(a).lerp(s,Math.min(1,r)),En.fog.color.copy(new we(e.nightFog)).lerp(new we(e.fog),Math.min(1,r)),We.hemi&&vy(e,t,i,r),Xm.position.copy(Nt.position),Xm.material.opacity=st(1-r*1.6,0,1),br&&(br.material.opacity=.2+(1-r)*.3);let o=Math.floor(w.clock/oo)+1,c=r>.8?"DAY":r<.2?"NIGHT":Math.cos(t*ke)>0?"DAWN":"DUSK",l=`DAY ${o} \xB7 ${c}${r<.2?" \xB7 PREDATORS PROWL":""}`;l!==Td.last&&(K("#clock-label").textContent=l,Td.last=l);let h=r<.35||w.adapt.senses>0;for(let u of w.entities)u.type==="bone"&&u.mesh.userData.beam&&(u.mesh.userData.beam.visible=h&&!u.taken)}function Ng(n,e){if(!et)return null;let t=Me.velocity,i=Se.userData;try{et.move(n,t.x,t.z,e,Tr())}catch(r){return console.warn("Oddkin: using simple movement.",r),et=null,i.aloft=i.floor=void 0,i.clip=null,null}return w.player.x=et.x,w.player.z=et.z,t.set(et.vx,0,et.vz),et.tookOff&&pn(Se,"jump"),et.airborne&&!i.clip&&pn(Se,"jump"),i.clip?.name==="jump"&&(i.clip.real=!0,i.clip.flight=et.airborne?et.flight:null),i.aloft=et.airborne?st((et.y-et.floor)/1.6,0,1):0,i.floor=et.onLand?void 0:et.floor,et.edge||Math.hypot(et.x,et.z)>=wr-.5}function Hy(n){let e=.45*Tr(),t=w.player.x+Me.velocity.x*n,i=w.player.z+Me.velocity.z*n;return Math.hypot(t,w.player.z)<wr&&!Mc(t,w.player.z,e)?w.player.x=t:Me.velocity.x=0,Math.hypot(w.player.x,i)<wr&&!Mc(w.player.x,i,e)?w.player.z=i:Me.velocity.z=0,Math.hypot(t,i)>=wr-.5}function Vy(n,e){let t=["lay","drink"].includes(Se.userData.clip?.name);t&&Me.velocity.set(0,0,0);let i=Re.active||t,r=i?0:(bn.KeyD||bn.ArrowRight?1:0)-(bn.KeyA||bn.ArrowLeft?1:0)+yn.x,a=i?0:(bn.KeyW||bn.ArrowUp?1:0)-(bn.KeyS||bn.ArrowDown?1:0)+yn.y,s=Math.min(1,Math.hypot(r,a)),o=new k(-Math.sin(Me.yaw),0,-Math.cos(Me.yaw)),c=new k(-o.z,0,o.x),l=new k().addScaledVector(o,a).addScaledVector(c,r);l.lengthSq()>0&&l.normalize().multiplyScalar(s);let h=(bn.ShiftLeft||bn.ShiftRight||yn.sprint)&&s>.1,u=fo(),p=(h?9.2:5.4)*(1+w.adapt.fleet*.18)*(.84+u.speed*.03);Me.velocity.lerp(l.multiplyScalar(p),1-Math.exp(-(s>0?11:8)*n)),Me.velocity.length()<.035&&Me.velocity.set(0,0,0),(Ng(n,p)??Hy(n))&&s>0&&io<=0&&(gt("The wilds end here \u2014 turn back."),io=3);let g=Me.velocity.length();if(g>.2){let S=Math.atan2(-Me.velocity.x,-Me.velocity.z);Se.rotation.y+=Er(Se.rotation.y,S)*(1-Math.exp(-13*n))}else if(Re.active&&Re.target){let S=Math.atan2(-(Re.target.x-w.player.x),-(Re.target.z-w.player.z));Se.rotation.y+=Er(Se.rotation.y,S)*(1-Math.exp(-8*n))}let f=Math.min(h?1.7:1,g/5.4);Me.lunge=Math.max(0,Me.lunge-n*4),Me.attackCd=Math.max(0,Me.attackCd-n);let _=Math.sin(Me.lunge*Math.PI)*.6;Se.position.set(w.player.x-Math.sin(Se.rotation.y)*_,et?et.y:Oe(w.player.x,w.player.z),w.player.z-Math.cos(Se.rotation.y)*_);let m=Se.userData;m.hungry=1-lt(w.hunger,5,32),m.watch=w.target?.mesh?.position,m.mood=w.target?.mode==="chase"?"flee":w.target?"approach":"",Li(Se,e,f,0,!0);let v=Pt[w.planet],M=(s>0?h?.72:.38:.19)*v.hunger*Math.pow(.75,w.adapt.gut);w.hunger=Math.max(0,w.hunger-n*M),w.hunger===0&&Ed(n*4,"Hunger got the better of you.");let b=Math.hypot(w.player.x,w.player.z)<aa;b?w.health=Math.min(Ki(),w.health+n*8):w.hunger>60&&(w.health=Math.min(Ki(),w.health+n*.6)),io-=n;for(let S of hs)Se.userData.air<.12&&hi(w.player.x,w.player.z,S.pool)<0&&(Ed(n*16,"The lava was too much."),Math.random()<n*20&&ui.burst(w.player.x,Se.position.y+.3,w.player.z,16753216,2,1.5,2),io<=0&&(gt("Too hot! Get out of the lava!","bad"),io=2.5));return{sprinting:h,atNest:b}}function Wy(n,e){let t=Wn(241+w.planet),i=[],r=[];for(let S of n.children){if(!S.isInstancedMesh||!["bloom","trunk","stalk","cactus"].includes(S.name))continue;let x=S.instanceMatrix.array;for(let T=0;T<x.length;T+=16){let L=x[T+12],P=x[T+13],E=x[T+14];S.name==="bloom"?i.push({x:L,y:P,z:E}):Math.hypot(L,E)<78&&r.push({x:L,y:P,z:E})}}function a(S,x,T){let L=new _i(S,x,T);return L.instanceMatrix.setUsage(qa),L.frustumCulled=!1,L.userData.dispose=L.userData.ownMaterial=!0,n.add(L),L}let s=a(Pe("wings",()=>new ei(1)),new en({color:e.glow?9633784:16767602}),Math.min(i.length,42)*2),o=a(Pe("lightQuad",()=>new ti(1,1)),new en({color:2694177,transparent:!0,opacity:.62,depthWrite:!1,map:ug(),polygonOffset:!0,polygonOffsetFactor:-1}),384);o.count=0;let c=[],l=new Be,h=new on,u=new k(0,0,1),p=new k,d=new k,g=new k,f=0,_=3,m=0,v=0;function M(S){if(!S?.visible||S.userData.air>.08)return;let{x,z:T}=S.position;if(at(x,T,w.player.x,w.player.z)>25)return;let L=S.userData,P=S.scale.x;if(!L.print){L.print={x,z:T,side:1};return}let E=L.print,B=at(x,T,E.x,E.z);if(B<Math.max(.38,P*.84)||(E.x=x,E.z=T,B>4||ss.some(C=>hi(x,T,C)<.2)))return;E.side*=-1;let y=S.rotation.y,U=x+Math.cos(y)*P*.39*E.side,D=T-Math.sin(y)*P*.39*E.side;d.set(Oe(U-.2,D)-Oe(U+.2,D),.4,Oe(U,D-.2)-Oe(U,D+.2)).normalize(),h.setFromUnitVectors(u,d),c[f]={x:U,y:Oe(U,D)+.036,z:D,q:h.clone(),a:y,s:P,born:m},f=(f+1)%128}function b(){if(w.entities.filter(B=>B.type==="food"&&!B.taken).length>=50)return;let S=r.filter(B=>at(B.x,B.z,w.player.x,w.player.z)<29);if(!S.length)return;let x=wn(t,S),T=t()*ke,L=x.x+Math.sin(T)*1.9,P=x.z+Math.cos(T)*1.9;if(Mc(L,P,.18)||ss.some(B=>hi(L,P,B)<.4))return;let E=ra("food",L,P,"plant");E.drop={tree:x,t:0,height:Math.max(1.8,x.y-Oe(L,P)+1.2)}}return S=>{m+=S,m>=v&&(Yy(),v=m+.25),m>_&&(b(),_=m+8+t()*7),M(Se);for(let x of w.entities)x.type==="creature"&&!x.dead&&(M(x.mesh),x.calf&&M(x.calf));o.count=0;for(let x of c){let T=1-lt(m-x.born,8,19);if(!T)continue;let L=x.s*T;for(let P=-1;P<=1;P++){let E=P===0?0:-.19;p.set(x.x+L*(P*.12*Math.cos(x.a)+E*Math.sin(x.a)),x.y,x.z+L*(E*Math.cos(x.a)-P*.12*Math.sin(x.a))),g.setScalar(L*(P===0?.64:.33)),o.setMatrixAt(o.count++,l.compose(p,x.q,g))}}o.instanceMatrix.needsUpdate=!0;for(let x=0;x<s.count/2;x++){let T=i[x],L=m+x*7,P=.27+.64*Math.sin(L*.7)**4,E=T.x+P*Math.cos(L*2.3),B=T.z+P*Math.sin(L*2.3),y=T.y+.34+.19*Math.sin(L*3.2);for(let U=0;U<2;U++){let D=U*2-1;l.makeRotationZ(D*(.6+.59*Math.sin(L*29))),l.scale(g.set(.093,.025,.064)).setPosition(E+D*.064,y,B),s.setMatrixAt(2*x+U,l)}}s.instanceMatrix.needsUpdate=!0}}function Xy(n,e){let t=n.drop;t.t+=e;let i=Math.min(1,t.t/.82),r=Oe(n.x,n.z)+.35,a=i<.7?t.height*(1-(i/.7)**2):.34*Math.sin((i-.7)/.3*Math.PI);n.mesh.position.set(Ut(t.tree.x,n.x,.36+.64*i),r+a,Ut(t.tree.z,n.z,.36+.64*i)),i===1&&(n.drop=null)}var bc={travel:"Moving with the herd",graze:"Grazing",drink:"Drinking at the shore",groom:"Grooming",sleep:"Sleeping",stalk:"Stalking prey",escape:"Escaping a predator",guard:"Shielding a calf",retreat:"Backing away from a guarding adult",rest:"Resting"};function qy(n,e){var r;if(e>14||!bc[n.mode])return;let t=(r=w.stats).observations??(r.observations={}),i=n.sp.id;t[i]??(t[i]=[]),t[i].includes(n.mode)||t[i].push(n.mode)}function jy(n){let e=w.stats.observations?.[n.id];if(!Array.isArray(e))return"";let t=Object.keys(bc).filter(i=>e.includes(i)).map(i=>bc[i]);return t.length?"<p>Observed \xB7 "+t.join(" \xB7 ")+"</p>":""}function Yy(){let n=w.clock,e=w.entities.filter(sa),t=e.filter(i=>i.sp.temper==="predator");for(let i of e){i.danger=null,i.prey=null;let r=i.herd;if(!r||r.until>n||We.day<.35)continue;r.leg++;let a=!Pt[w.planet].lava&&r.leg%3===1,s=r.bearing+r.leg*2.4;if(a){let o=Tc(Dn[2],s)+.55;r.x=Dn[0]+Math.cos(s)*o,r.z=Dn[1]+Math.sin(s)*o}else{let o=24+18*Math.sin(s*1.7)**2;r.x=Math.cos(s)*o,r.z=Math.sin(s)*o}r.water=a,r.until=n+12+at(i.x,i.z,r.x,r.z)/(i.sp.speed*.64)}for(let i of t){if(n<i.cooldown||i.mode==="chase"||i.mode==="listen"||i.provoked>0)continue;let r=We.day<.35?24:17;for(let s of e){if(!s.herd||Math.hypot(s.x,s.z)<aa+3||s.mode==="listen")continue;let o=at(s.x,s.z,i.x,i.z);o<r&&(r=o,i.prey=s)}if(!i.prey)continue;let a=e.find(s=>s.herd===i.prey.herd&&s.calf&&s.mode==="guard"&&at(s.x,s.z,i.x,i.z)<5.5);if(a){i.retreatAngle=Math.atan2(i.x-a.x,i.z-a.z),i.cooldown=n+9,i.prey=null;continue}if(r<9)for(let s of e)s.herd===i.prey.herd&&at(s.x,s.z,i.x,i.z)<12&&(s.danger=i)}}function $y(n,e){let t=w.clock,i=n.herd,r=n.sp.speed;n.watch=null;let a=(s,o)=>(n.watch=s,[Math.atan2(s.x-n.x,s.z-n.z),r*o]);if(t<n.cooldown-5)return n.mode="retreat",[n.retreatAngle,.72*r];if(n.danger&&sa(n.danger)){if(n.calf){n.mode="guard";let{x:o,z:c}=n.calf.position,l=Math.atan2(n.danger.x-o,n.danger.z-c),h={x:o+2*Math.sin(l),z:c+2*Math.cos(l)};return at(h.x,h.z,n.x,n.z)>.5?a(h,.88):a(n.danger,0)}n.mode="escape";let[s]=a(n.danger,0);return[s+Math.PI,1.05*r]}if(n.prey&&sa(n.prey)){n.mode="stalk";let s=at(n.x,n.z,n.prey.x,n.prey.z);return a(n.prey,s<3.5?0:s<8?.66:.29)}if(i&&i.leg>0&&!e){let s;if(i.water){let o=i.bearing+i.leg*2.4+n.slot*.27,c=Tc(Dn[2],o)+.6;s={x:Dn[0]+c*Math.cos(o),z:Dn[1]+c*Math.sin(o)}}else s={x:i.x+n.slot*2.1,z:i.z+Math.abs(n.slot)*1.6};if(at(n.x,n.z,s.x,s.z)>.65)return n.mode="travel",a(s,.69);if(i.water&&hi(n.x,n.z,Dn)<1.45)return n.mode="drink",a({x:Dn[0],z:Dn[1]},0)}if(t>=n.nextRest){let s=n.sp.genome.diet!==2;n.restMode=e&&i?"sleep":Math.random()<.33?"groom":s?"graze":"rest",n.nextRest=t+4+Math.random()*5,n.restUntil=t+2.5+Math.random()*2,n.wanderAngle=Math.random()*ke}return t<n.restUntil||e&&i?(n.mode=e&&i?"sleep":n.restMode,[null,0]):[!i&&at(n.x,n.z,n.homeX,n.homeZ)>8?Math.atan2(n.homeX-n.x,n.homeZ-n.z):n.wanderAngle,.27*r]}function Zy(n,e,t){let i=n.mesh.userData,r=n.mode,a=1-Math.exp(-7*t);for(let c of["sleep","groom","graze","stalk","drink"])i[c]=Ut(i[c]||0,+(r===c),a);let s=i.graze+i.drink,o=.5+.5*Math.sin(e*4+n.offset);i.torso.position.y-=.4*i.sleep+.18*i.stalk+.24*s,i.torso.rotation.x-=.22*i.sleep+.12*i.stalk+(.31+.12*o)*s,i.face.rotation.x-=.22*i.sleep+.36*s,i.face.rotation.y+=i.groom*(.75+.27*Math.sin(e*5)),i.face.rotation.z+=i.groom*.43+i.sleep*.28,i.jaw.position.y-=.055*s*o;for(let c of i.eyes)c.scale.y*=1-.97*i.sleep;for(let c of i.arms)c.rotation.x+=i.groom*(1.14+.23*Math.sin(e*5))}function Zm(n,e,t){let i=n.calf;if(!i)return;if(n.dead){let u=w.entities.find(p=>p.herd===n.herd&&sa(p)&&!p.calf);u?u.calf=i:ut.remove(i),n.calf=null;return}if(i.visible=n.mesh.visible,!i.visible)return;let r=i.position,a=n.mode==="guard"&&n.danger?Math.atan2(n.danger.x-n.x,n.danger.z-n.z):n.angle,s=n.x-1.8*Math.sin(a)+.62*Math.cos(a),o=n.z-1.8*Math.cos(a)-.62*Math.sin(a),c=at(r.x,r.z,s,o),l=Math.min(c,e*n.sp.speed*1.3),h=Math.atan2(s-r.x,o-r.z);if(c>.18){i.rotation.y+=Er(i.rotation.y,h+Math.PI)*(1-Math.exp(-9*e));let u=r.x+l*Math.sin(h),p=r.z+l*Math.cos(h);!hs.some(d=>hi(u,p,d.pool)<.3)&&Math.hypot(u,p)<wr&&r.set(u,Oe(u,p),p)}c>7&&r.copy(n.mesh.position),i.userData.watch=n,Li(i,t,Math.min(1.35,c*2),n.offset,!0)}function Jy(n,e,t){let i=w.player.x,r=w.player.z,a=We.day<.35,s=[],o=null,c=5.2,l=null,h=12;for(let u of w.entities){if(u.type==="bone"||u.type==="food"){if(u.taken)continue;if(u.drop){Xy(u,n);continue}u.mesh.rotation.y+=n*(u.type==="bone"?1:.55),u.mesh.position.y=Oe(u.x,u.z)+(u.type==="bone"?.6:.35)+Math.sin(e*2+u.phase)*(u.type==="bone"?.15:.06);let b=at(u.x,u.z,i,r);b<c&&(c=b,o=u);continue}if(u.calf&&u.dead&&Zm(u,n,e),u.dead){u.dying>0&&(u.dying-=n,Li(u.mesh,e,0,u.offset,!0),u.mesh.scale.setScalar(u.sp.size*Math.max(.01,lt(u.dying,0,.42))),u.dying<=0&&(u.mesh.visible=!1,ut.remove(u.mesh)));continue}u.cd=Math.max(0,u.cd-n),u.callCd=Math.max(0,u.callCd-n),u.provoked=Math.max(0,u.provoked-n),u.pop=Math.max(0,u.pop-n*5);let p=i-u.x,d=r-u.z,g=Math.hypot(p,d),f=Math.atan2(p,d),_=u.sp,m=_.temper,v=null,M=0;if(!u.mesh.visible&&g<90&&(u.mesh.visible=!0),g>95){u.mesh.visible=!1,u.calf&&(u.calf.visible=!1);continue}if(u.watch=null,u.ally){s.push(u);let b=u.foe&&!u.foe.dead&&at(u.foe.x,u.foe.z,i,r)<16?u.foe:null;if(b){let S=at(b.x,b.z,u.x,u.z);v=Math.atan2(b.x-u.x,b.z-u.z),M=S>1.8+b.sp.size?_.speed*1.5:0,S<2.2+b.sp.size&&u.cd<=0&&(u.cd=1.1,u.pop=1,pn(u.mesh,"bite"),yg(b,2+w.adapt.fang*2+Math.round(_.attack*.3),!1))}else{let S=s.length*1.3,x=i+Math.sin(Se.rotation.y+2.4+S)*3.2,T=r+Math.cos(Se.rotation.y+2.4+S)*3.2,L=at(x,T,u.x,u.z);L>1&&(v=Math.atan2(x-u.x,T-u.z),M=Math.min(_.speed*1.8,L*1.6)),g>40&&(u.x=i+(Math.random()-.5)*4,u.z=r+(Math.random()-.5)*4)}}else if(u.mode==="listen")v=null,u.angle+=Er(u.angle,f)*(1-Math.exp(-6*n));else{let b="wander";if(m==="predator"){let S=(10+w.tier*1.5)*(a?1.5:1)*(t.sprinting?1.2:1);(g<S||u.provoked>0&&g<30)&&!t.atNest&&(b="chase")}else if(m==="territorial")(at(i,r,u.homeX,u.homeZ)<7||u.provoked>0)&&!t.atNest&&g<20&&(b="chase");else if(m==="timid"){let S=(t.sprinting?10:6)+(w.genome.diet===2?3:0);(g<S||u.provoked>0)&&(b="flee")}else m==="curious"&&(u.provoked>0?b="flee":g<12&&g>3.4?b="approach":g<=3.4&&(b="idle"));b==="chase"&&at(u.x,u.z,0,0)<aa+1.5&&(b="wander"),u.mode=b,b==="chase"?(v=f,M=g>1.8+_.size?_.speed*(1+w.tier*.06)*(a?1.1:1):0,g<2.3+_.size*.8&&u.cd<=0&&(u.cd=1.25,pn(u.mesh,"bite"),Ii.hurt(),Ed(_.attack*(1+w.tier*.12),`${_.name} knocked you out!`),ui.burst(i,Se.position.y+1.4,r,16740440,8,3,2)),(!l||g<h)&&(l=u,h=g)):b==="flee"?(v=f+Math.PI,M=_.speed):b==="approach"?(v=f,M=_.speed*.5):b==="wander"&&([v,M]=$y(u,a),u.detour>0&&M>0&&(u.detour-=n,v=u.avoidAngle))}if(v!=null&&(u.angle+=Er(u.angle,v)*(1-Math.exp(-5*n))),M>0){let b=u.x+Math.sin(u.angle)*M*n,S=u.z+Math.cos(u.angle)*M*n;Mc(b,S,.4*_.size)||Math.hypot(b,S)>wr-1||hs.some(T=>at(b,S,T.x,T.z)<T.r+1)?(u.angle+=1.4,u.avoidAngle=u.angle,u.detour=.68):(u.x=b,u.z=S)}u.stride=Ut(u.stride,Math.min(1.2,M/4),1-Math.exp(-8*n)),u.mesh.position.set(u.x,Oe(u.x,u.z),u.z),u.mesh.rotation.y=u.angle+Math.PI,u.mesh.scale.setScalar(_.size*(1+u.pop*.12)),u.mesh.userData.watch=u.foe||u.watch||w.player,u.mesh.userData.mood=u.foe||u.mode==="stalk"?"chase":u.mode==="escape"?"flee":u.mode,Li(u.mesh,e,u.stride,u.offset,!0),Zy(u,e+u.offset,n),Zm(u,n,e),qy(u,g),!u.ally&&g<c&&(c=g,o=u)}for(let u of s)(!u.foe||u.foe.dead)&&(u.foe=l||(w.target&&w.target.type==="creature"&&w.target.provoked>0&&!w.target.ally?w.target:null));w.target=o}function Ky(){for(let n of w.entities)n.type!=="creature"||n.dead||w.journal.has(n.sp.id)||at(n.x,n.z,w.player.x,w.player.z)<14&&(w.journal.add(n.sp.id),Ii.discover(),gt(`New species logged: ${n.sp.name} (${as[n.sp.temper].label.toLowerCase()})`,n.sp.temper==="predator"?"bad":""))}function Qy(n){if(xd-=n,xd>0)return;xd=15;let e=Math.random;w.entities=w.entities.filter(a=>(a.type==="bone"||a.type==="food")&&a.taken?(ut.remove(a.mesh),!1):!(a.type==="creature"&&a.dead&&a.dying<=0));let t=()=>{for(let a=0;a<20;a++){let s=uo(e,10,78,6);if(at(s.x,s.z,w.player.x,w.player.z)>25)return s}return uo(e,10,78,6)},i=a=>w.entities.filter(s=>s.type===a&&!s.taken).length;for(;i("bone")<8;){let a=t();ra("bone",a.x,a.z)}if(i("food")<30)for(let a=0;a<6;a++){let s=t();ra("food",s.x,s.z,e()>.65?"meat":"plant")}w.entities.filter(a=>a.type==="creature"&&!a.dead&&!a.ally).length<22&&yc(wn(e,w.species),e,30)}function ex(n,e){if(w.screen!=="play"||w.paused||!Se)return;if(Sn){et&&(Me.velocity.multiplyScalar(Math.exp(-8*n)),Ng(n,5.4)!==null&&Se.position.set(et.x,et.y,et.z)),Li(Se,e,0),Sn.remaining-=n,Sn.remaining<=0&&Gy(Sn.message);return}w.stats.time+=n;let t=Vy(n,e);Sn||(ny(n,e),Ld?.(n),Jy(n,e,t),Ky(),Qy(n),Fy(n),ky(),vd-=n,vd<=0&&(vd=.1,zy(),cs()),yd-=n,yd<=0&&(yd=10,oa()))}var Ug=[{label:"Light",ratio:1,shadow:512},{label:"Balanced",ratio:1.35,shadow:1024},{label:"High",ratio:1.75,shadow:2048}],Fd={quality:"auto",level:1,elapsed:0,frames:0,fast:0};function Ad(n){let e=Fd,t=Ug[n];e.level=n,e.frames=e.elapsed=e.fast=0,Nn.setPixelRatio(Math.min(devicePixelRatio,t.ratio)),Nn.setSize(innerWidth,innerHeight,!1),We.shadowSize=t.shadow;let i=We.sun?.shadow;i&&i.mapSize.x!==t.shadow&&(i.map?.dispose(),i.map=null,i.mapSize.set(t.shadow,t.shadow));for(let r of mt("[data-quality-status]"))r.textContent=t.label}function tx(n){let e=Fd;if(e.quality!=="auto"||document.hidden||w.paused||w.screen!=="play"||n<=0||(e.frames++,e.elapsed+=n,e.elapsed<3))return;let t=e.frames/e.elapsed;e.frames=e.elapsed=0,e.fast=t>54?e.fast+1:0,t<32&&e.level>0?Ad(e.level-1):e.fast>=4&&e.level<2&&Ad(e.level+1)}function Jm(n){Fd.quality=n;for(let t of mt("[data-quality]"))t.value=n;let e=innerWidth<800||navigator.hardwareConcurrency<=4?0:1;Ad(n==="auto"?e:Number(n));try{localStorage.setItem("oddkin-display",n)}catch{}}var Ot={active:!1,grid:!0,saved:null};function Sc(n){n===Ot.active||w.screen!=="play"||n&&(w.paused||Sn||Re.active)||(Ot.active=n,w.paused=n,vo(),document.body.classList.toggle("photographing",n),K("#play-screen").inert=n,K("#photo-tools").classList.toggle("hidden",!n),K("#photo-grid").classList.toggle("hidden",!n||!Ot.grid),n?(Ot.saved={yaw:Me.yaw,pitch:Me.pitch,distance:Me.distance},K("#photo-distance").value=Me.distance,K("#photo-status").textContent="Drag to orbit \xB7 Arrows to fine-tune",K("#photo-exit").focus()):(Object.assign(Me,Ot.saved),K("#photo-btn").focus({preventScroll:!0})))}function nx(){if(!Ot.active)return;let n=K("#photo-status");try{Nn.render(En,Nt),vn.toBlob(e=>{if(!e){n.textContent="Capture unavailable. Try again.";return}let t=URL.createObjectURL(e),i=document.createElement("a");i.download="Oddkin-"+Pt[w.planet].name+"-"+Date.now()+".png",i.href=t,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(t),3e4),n.textContent="PNG requested \xB7 "+vn.width+" \xD7 "+vn.height},"image/png")}catch{n.textContent="This browser could not capture the scene."}}function ix(n){if(n.code==="Escape"||n.code==="KeyP"){n.preventDefault(),Sc(!1);return}if(!(n.target instanceof HTMLInputElement)){if(n.code==="ArrowLeft")Me.yaw+=.065;else if(n.code==="ArrowRight")Me.yaw-=.065;else if(n.code==="ArrowUp")Me.pitch=st(Me.pitch+.04,-.12,1.35);else if(n.code==="ArrowDown")Me.pitch=st(Me.pitch-.04,-.12,1.35);else return;n.preventDefault()}}function rx(){for(let e of mt("[data-quality]"))e.innerHTML='<option value="auto">Auto</option>'+Ug.map((t,i)=>'<option value="'+i+'">'+t.label+"</option>").join(""),e.onchange=()=>Jm(e.value);let n;try{n=localStorage.getItem("oddkin-display")}catch{}Jm(["0","1","2"].includes(n)?n:"auto"),K("#photo-btn").onclick=()=>Sc(!0),K("#photo-exit").onclick=()=>Sc(!1),K("#photo-save").onclick=nx,K("#photo-distance").oninput=e=>{Me.distance=Number(e.target.value)},K("#photo-reset").onclick=()=>{Object.assign(Me,Ot.saved),K("#photo-distance").value=Me.distance},K("#photo-thirds").onclick=e=>{Ot.grid=!Ot.grid,e.currentTarget.setAttribute("aria-pressed",String(Ot.grid)),K("#photo-grid").classList.toggle("hidden",!Ot.grid)},K("#view-angle").onchange=e=>{let t=e.target.value;if(t==="free"){ie.fixed=!1;return}ie.fixed=!0,ie.yaw={front:Math.PI,side:Math.PI/2,back:0,above:Math.PI+.45}[t],ie.pitch=t==="above"?.94:.04,ie.zoomTarget=7},K("#planet-list").onkeydown=e=>{let t={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.code];if(!t)return;e.preventDefault();let i=(w.planet+t+Pt.length)%Pt.length;ag(i),mt(".planet-option")[i].focus()}}function Km(n,e){let t=e.x-n.x,i=e.z-n.z,r=e.y-n.y,a=Math.hypot(t,i);if(a<.01)return 1;let s=1;for(let o of er){let c=o.x-n.x,l=o.z-n.z,h=o.r+.36,u=(c*t+l*i)/a;if(u<0||u>a+h)continue;let p=(c*i-l*t)/a;if(Math.abs(p)>h)continue;let d=(u-Math.sqrt(h*h-p*p))/a;d>=s||d<0||n.y+r*d<o.top+.32&&(s=d)}for(let o=1;o<=12;o++){let c=o/12;if(c>s)break;if(n.y+r*c<Oe(n.x+t*c,n.z+i*c)+.38){s=(o-1)/12;break}}return st(s,Math.min(1,2.3/Math.hypot(t,r,i)),1)}var Ci=new k,Mr=new k;function ax(n){let{x:e,z:t}=w.player,i=Oe(e,t);Me.lift=Ut(Me.lift||0,et?et.y-i:0,1-Math.exp(-5*n)),Ci.set(e,i+Me.lift+1.45*Tr()+.2,t),Ot.active||Ci.addScaledVector(Me.velocity,.15);let r=Me.distance*(.9+Tr()*.12),a=Math.cos(Me.pitch)*r;Mr.set(Ci.x+Math.sin(Me.yaw)*a,Ci.y+Math.sin(Me.pitch)*r,Ci.z+Math.cos(Me.yaw)*a),Mr.y=Math.max(Mr.y,Oe(Mr.x,Mr.z)+.55),Mr.lerp(Ci,1-Km(Ci,Mr)),Nt.position.lerp(Mr,1-Math.exp(-10*n)),Nt.position.lerp(Ci,1-Km(Ci,Nt.position)),Nt.position.y=Math.max(Nt.position.y,Oe(Nt.position.x,Nt.position.z)+.45),Nt.lookAt(Ci)}var Qm=performance.now(),Og=0;function Fg(n){requestAnimationFrame(Fg),Og++;let e=Math.min((n-Qm)/1e3,.05);Qm=n,tx(e);let t=n/1e3;Td(e),hg?.(e),ex(e,t),w.paused||ui.update(e),w.screen==="play"&&Se?ax(e):(Se&&w.screen==="planet"&&Li(Se,t,0),w.screen==="creator"?(Nt.position.set(0,3.6,9),Nt.lookAt(0,3.3,-8)):(Nt.position.set(Math.sin(t*.08)*18,10,Math.cos(t*.08)*18),Nt.lookAt(0,1.5,0))),We.drawLighting?.(),Nn.render(En,Nt),uy(t)}addEventListener("resize",()=>{Nt.aspect=innerWidth/innerHeight,Nt.updateProjectionMatrix(),Nn.setSize(innerWidth,innerHeight,!1)});Nn.setSize(innerWidth,innerHeight,!1);location.hash==="#debug"&&(window.oddkin={state:w,call:Re,interact:Ji,openEvolution:Nd,applyEvolution:vg,startCall:_g,callPress:bg,inZone:Mg,ADAPTATIONS:ts,frames:()=>Og,motion:Me,body:()=>et,obstacles:()=>er,player:()=>Se,terrainHeight:Oe,breakBody:()=>{et.move=()=>{throw new Error("test")}}});hy();sy();rx();go(!1);requestAnimationFrame(Fg);})();
/**
 * @license
 * Copyright 2010-2026 Three.js Authors
 * SPDX-License-Identifier: MIT
 */
