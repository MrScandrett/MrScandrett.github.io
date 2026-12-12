(()=>{var md=0,Mc=1,gd=2;var ia=1,Vo=2,Qr=3,es=0,tn=1,jn=2,qn=0,ra=1,Sc=2,bc=3,Tc=4,vd=5;var ts=100,_d=101,yd=102,xd=103,Md=104,Sd=200,bd=201,Td=202,Ed=203,wd=204,Ad=205,Cd=206,Rd=207,Pd=208,Id=209,Ld=210,Dd=211,Nd=212,Ud=213,Fd=214,Ec=0,wc=1,Ac=2,Ho=3,Cc=4,Rc=5,Pc=6,Ic=7,Od=0,Bd=1,zd=2,Dn=0,Lc=1,Dc=2,Nc=3,ns=4,Uc=5,Fc=6,Oc=7;var Bc=300,is=301,lr=302,Wo=303,Xo=304,sa=306,Br=1e3,Ii=1001,ao=1002,_n=1003,kd=1004;var aa=1005;var Rt=1006,jo=1007;var Yn=1008;var fn=1009,zc=1010,kc=1011,rs=1012,qo=1013,vi=1014,Sn=1015,Zn=1016,Yo=1017,Zo=1018,ss=1020,Gc=35902,Vc=35899,Gd=1021,Vd=1022,Nn=1023,zi=1026,cr=1027,as=1028,Jo=1029,hr=1030,Hc=1031;var Wc=1033,Ko=33776,$o=33777,Qo=33778,el=33779,Xc=35840,jc=35841,qc=35842,Yc=35843,Zc=36196,Jc=37492,Kc=37496,$c=37488,Qc=37489,tl=37490,eh=37491,th=37808,nh=37809,ih=37810,rh=37811,sh=37812,ah=37813,oh=37814,lh=37815,ch=37816,hh=37817,uh=37818,dh=37819,ph=37820,fh=37821,mh=36492,gh=36494,vh=36495,_h=36283,yh=36284,nl=36285,xh=36286;var Is=2300,oo=2301,so=2302,ac=2303,oc=2400,lc=2401,cc=2402;var Mh=0,Hd=1,ur="",Xt="srgb",Ls="srgb-linear",Ds="linear",tt="srgb";var $i=7680;var Wd=512,Xd=513,jd=514,il=515,qd=516,Yd=517,rl=518,Zd=519,hc=35044,sl=35048;var Sh="300 es",hi=2e3,zr=2001;function Af(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function Ns(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function Jd(){let n=Ns("canvas");return n.style.display="block",n}var Du={},kr=null;function bh(...n){let e="THREE."+n.shift();kr?kr("log",e,...n):console.log(e,...n)}function Kd(n){let e=n[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=n[1];t&&t.isStackTrace?n[0]+=" "+t.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function Ie(...n){let e="THREE."+(n=Kd(n)).shift();if(kr)kr("warn",e,...n);else{let t=n[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...n)}}function Le(...n){let e="THREE."+(n=Kd(n)).shift();if(kr)kr("error",e,...n);else{let t=n[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...n)}}function Qi(...n){let e=n.join(" ");e in Du||(Du[e]=!0,Ie(...n))}function $d(n,e,t){return new Promise(function(i,r){setTimeout(function s(){switch(n.clientWaitSync(e,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:r();break;case n.TIMEOUT_EXPIRED:setTimeout(s,t);break;default:i()}},t)})}var Qd={[Ec]:1,[Ac]:6,[Cc]:7,[Ho]:5,[wc]:0,[Pc]:2,[Ic]:4,[Rc]:3},Xn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){let i=this._listeners;return i!==void 0&&i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){let i=this._listeners;if(i===void 0)return;let r=i[e];if(r!==void 0){let s=r.indexOf(t);s!==-1&&r.splice(s,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let i=t[e.type];if(i!==void 0){e.target=this;let r=i.slice(0);for(let s=0,a=r.length;s<a;s++)r[s].call(this,e);e.target=null}}},Ht=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Nu=1234567,Fr=Math.PI/180,Gr=180/Math.PI;function dr(){let n=4294967295*Math.random()|0,e=4294967295*Math.random()|0,t=4294967295*Math.random()|0,i=4294967295*Math.random()|0;return(Ht[255&n]+Ht[n>>8&255]+Ht[n>>16&255]+Ht[n>>24&255]+"-"+Ht[255&e]+Ht[e>>8&255]+"-"+Ht[e>>16&15|64]+Ht[e>>24&255]+"-"+Ht[63&t|128]+Ht[t>>8&255]+"-"+Ht[t>>16&255]+Ht[t>>24&255]+Ht[255&i]+Ht[i>>8&255]+Ht[i>>16&255]+Ht[i>>24&255]).toLowerCase()}function He(n,e,t){return Math.max(e,Math.min(t,n))}function uc(n,e){return(n%e+e)%e}function Cs(n,e,t){return(1-t)*n+t*e}function Ur(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("THREE.MathUtils: Invalid component type.")}}function Jt(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return Math.round(4294967295*n);case Uint16Array:return Math.round(65535*n);case Uint8Array:return Math.round(255*n);case Int32Array:return Math.round(2147483647*n);case Int16Array:return Math.round(32767*n);case Int8Array:return Math.round(127*n);default:throw new Error("THREE.MathUtils: Invalid component type.")}}var oa={DEG2RAD:Fr,RAD2DEG:Gr,generateUUID:dr,clamp:He,euclideanModulo:uc,mapLinear:function(n,e,t,i,r){return i+(n-e)*(r-i)/(t-e)},inverseLerp:function(n,e,t){return n!==e?(t-n)/(e-n):0},lerp:Cs,damp:function(n,e,t,i){return Cs(n,e,1-Math.exp(-t*i))},pingpong:function(n,e=1){return e-Math.abs(uc(n,2*e)-e)},smoothstep:function(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e))*n*(3-2*n)},smootherstep:function(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e))*n*n*(n*(6*n-15)+10)},randInt:function(n,e){return n+Math.floor(Math.random()*(e-n+1))},randFloat:function(n,e){return n+Math.random()*(e-n)},randFloatSpread:function(n){return n*(.5-Math.random())},seededRandom:function(n){n!==void 0&&(Nu=n);let e=Nu+=1831565813;return e=Math.imul(e^e>>>15,1|e),e^=e+Math.imul(e^e>>>7,61|e),((e^e>>>14)>>>0)/4294967296},degToRad:function(n){return n*Fr},radToDeg:function(n){return n*Gr},isPowerOfTwo:function(n){return!(n&n-1)&&n!==0},ceilPowerOfTwo:function(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))},floorPowerOfTwo:function(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))},setQuaternionFromProperEuler:function(n,e,t,i,r){let s=Math.cos,a=Math.sin,o=s(t/2),c=a(t/2),l=s((e+i)/2),h=a((e+i)/2),u=s((e-i)/2),p=a((e-i)/2),d=s((i-e)/2),m=a((i-e)/2);switch(r){case"XYX":n.set(o*h,c*u,c*p,o*l);break;case"YZY":n.set(c*p,o*h,c*u,o*l);break;case"ZXZ":n.set(c*u,c*p,o*h,o*l);break;case"XZX":n.set(o*h,c*m,c*d,o*l);break;case"YXY":n.set(c*d,o*h,c*m,o*l);break;case"ZYZ":n.set(c*m,c*d,o*h,o*l);break;default:Ie("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+r)}},normalize:Jt,denormalize:Ur},Ch=class Ch{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6],this.y=r[1]*t+r[4]*i+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=He(this.x,e.x,t.x),this.y=He(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=He(this.x,e,t),this.y=He(this.y,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(He(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(He(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),r=Math.sin(t),s=this.x-e.x,a=this.y-e.y;return this.x=s*i-a*r+e.x,this.y=s*r+a*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};Ch.prototype.isVector2=!0;var he=Ch,en=class{constructor(e=0,t=0,i=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=r}static slerpFlat(e,t,i,r,s,a,o){let c=i[r+0],l=i[r+1],h=i[r+2],u=i[r+3],p=s[a+0],d=s[a+1],m=s[a+2],f=s[a+3];if(u!==f||c!==p||l!==d||h!==m){let _=c*p+l*d+h*m+u*f;_<0&&(p=-p,d=-d,m=-m,f=-f,_=-_);let g=1-o;if(_<.9995){let v=Math.acos(_),x=Math.sin(v);g=Math.sin(g*v)/x,c=c*g+p*(o=Math.sin(o*v)/x),l=l*g+d*o,h=h*g+m*o,u=u*g+f*o}else{c=c*g+p*o,l=l*g+d*o,h=h*g+m*o,u=u*g+f*o;let v=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=v,l*=v,h*=v,u*=v}}e[t]=c,e[t+1]=l,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,i,r,s,a){let o=i[r],c=i[r+1],l=i[r+2],h=i[r+3],u=s[a],p=s[a+1],d=s[a+2],m=s[a+3];return e[t]=o*m+h*u+c*d-l*p,e[t+1]=c*m+h*p+l*u-o*d,e[t+2]=l*m+h*d+o*p-c*u,e[t+3]=h*m-o*u-c*p-l*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,r){return this._x=e,this._y=t,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,r=e._y,s=e._z,a=e._order,o=Math.cos,c=Math.sin,l=o(i/2),h=o(r/2),u=o(s/2),p=c(i/2),d=c(r/2),m=c(s/2);switch(a){case"XYZ":this._x=p*h*u+l*d*m,this._y=l*d*u-p*h*m,this._z=l*h*m+p*d*u,this._w=l*h*u-p*d*m;break;case"YXZ":this._x=p*h*u+l*d*m,this._y=l*d*u-p*h*m,this._z=l*h*m-p*d*u,this._w=l*h*u+p*d*m;break;case"ZXY":this._x=p*h*u-l*d*m,this._y=l*d*u+p*h*m,this._z=l*h*m+p*d*u,this._w=l*h*u-p*d*m;break;case"ZYX":this._x=p*h*u-l*d*m,this._y=l*d*u+p*h*m,this._z=l*h*m-p*d*u,this._w=l*h*u+p*d*m;break;case"YZX":this._x=p*h*u+l*d*m,this._y=l*d*u+p*h*m,this._z=l*h*m-p*d*u,this._w=l*h*u-p*d*m;break;case"XZY":this._x=p*h*u-l*d*m,this._y=l*d*u-p*h*m,this._z=l*h*m+p*d*u,this._w=l*h*u+p*d*m;break;default:Ie("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,r=Math.sin(i);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],r=t[4],s=t[8],a=t[1],o=t[5],c=t[9],l=t[2],h=t[6],u=t[10],p=i+o+u;if(p>0){let d=.5/Math.sqrt(p+1);this._w=.25/d,this._x=(h-c)*d,this._y=(s-l)*d,this._z=(a-r)*d}else if(i>o&&i>u){let d=2*Math.sqrt(1+i-o-u);this._w=(h-c)/d,this._x=.25*d,this._y=(r+a)/d,this._z=(s+l)/d}else if(o>u){let d=2*Math.sqrt(1+o-i-u);this._w=(s-l)/d,this._x=(r+a)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-i-o);this._w=(a-r)/d,this._x=(s+l)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<1e-8?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(He(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let r=Math.min(1,t/i);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,r=e._y,s=e._z,a=e._w,o=t._x,c=t._y,l=t._z,h=t._w;return this._x=i*h+a*o+r*l-s*c,this._y=r*h+a*c+s*o-i*l,this._z=s*h+a*l+i*c-r*o,this._w=a*h-i*o-r*c-s*l,this._onChangeCallback(),this}slerp(e,t){let i=e._x,r=e._y,s=e._z,a=e._w,o=this.dot(e);o<0&&(i=-i,r=-r,s=-s,a=-a,o=-o);let c=1-t;if(o<.9995){let l=Math.acos(o),h=Math.sin(l);c=Math.sin(c*l)/h,t=Math.sin(t*l)/h,this._x=this._x*c+i*t,this._y=this._y*c+r*t,this._z=this._z*c+s*t,this._w=this._w*c+a*t,this._onChangeCallback()}else this._x=this._x*c+i*t,this._y=this._y*c+r*t,this._z=this._z*c+s*t,this._w=this._w*c+a*t,this.normalize();return this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),s=Math.sqrt(i);return this.set(r*Math.sin(e),r*Math.cos(e),s*Math.sin(t),s*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},Rh=class Rh{constructor(e=0,t=0,i=0){this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Uu.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Uu.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,r=this.z,s=e.elements;return this.x=s[0]*t+s[3]*i+s[6]*r,this.y=s[1]*t+s[4]*i+s[7]*r,this.z=s[2]*t+s[5]*i+s[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,s=e.elements,a=1/(s[3]*t+s[7]*i+s[11]*r+s[15]);return this.x=(s[0]*t+s[4]*i+s[8]*r+s[12])*a,this.y=(s[1]*t+s[5]*i+s[9]*r+s[13])*a,this.z=(s[2]*t+s[6]*i+s[10]*r+s[14])*a,this}applyQuaternion(e){let t=this.x,i=this.y,r=this.z,s=e.x,a=e.y,o=e.z,c=e.w,l=2*(a*r-o*i),h=2*(o*t-s*r),u=2*(s*i-a*t);return this.x=t+c*l+a*u-o*h,this.y=i+c*h+o*l-s*u,this.z=r+c*u+s*h-a*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,r=this.z,s=e.elements;return this.x=s[0]*t+s[4]*i+s[8]*r,this.y=s[1]*t+s[5]*i+s[9]*r,this.z=s[2]*t+s[6]*i+s[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=He(this.x,e.x,t.x),this.y=He(this.y,e.y,t.y),this.z=He(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=He(this.x,e,t),this.y=He(this.y,e,t),this.z=He(this.z,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(He(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,r=e.y,s=e.z,a=t.x,o=t.y,c=t.z;return this.x=r*c-s*o,this.y=s*a-i*c,this.z=i*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return Dl.copy(this).projectOnVector(e),this.sub(Dl)}reflect(e){return this.sub(Dl.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(He(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,r=this.z-e.z;return t*t+i*i+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let r=Math.sin(t)*e;return this.x=r*Math.sin(i),this.y=Math.cos(t)*e,this.z=r*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,4*t)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,3*t)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=2*Math.random()-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};Rh.prototype.isVector3=!0;var A=Rh,Dl=new A,Uu=new en,Ph=class Ph{constructor(e,t,i,r,s,a,o,c,l){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,r,s,a,o,c,l)}set(e,t,i,r,s,a,o,c,l){let h=this.elements;return h[0]=e,h[1]=r,h[2]=o,h[3]=t,h[4]=s,h[5]=c,h[6]=i,h[7]=a,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,s=this.elements,a=i[0],o=i[3],c=i[6],l=i[1],h=i[4],u=i[7],p=i[2],d=i[5],m=i[8],f=r[0],_=r[3],g=r[6],v=r[1],x=r[4],M=r[7],b=r[2],y=r[5],C=r[8];return s[0]=a*f+o*v+c*b,s[3]=a*_+o*x+c*y,s[6]=a*g+o*M+c*C,s[1]=l*f+h*v+u*b,s[4]=l*_+h*x+u*y,s[7]=l*g+h*M+u*C,s[2]=p*f+d*v+m*b,s[5]=p*_+d*x+m*y,s[8]=p*g+d*M+m*C,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],r=e[2],s=e[3],a=e[4],o=e[5],c=e[6],l=e[7],h=e[8];return t*a*h-t*o*l-i*s*h+i*o*c+r*s*l-r*a*c}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],s=e[3],a=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=h*a-o*l,p=o*c-h*s,d=l*s-a*c,m=t*u+i*p+r*d;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let f=1/m;return e[0]=u*f,e[1]=(r*l-h*i)*f,e[2]=(o*i-r*a)*f,e[3]=p*f,e[4]=(h*t-r*c)*f,e[5]=(r*s-o*t)*f,e[6]=d*f,e[7]=(i*c-l*t)*f,e[8]=(a*t-i*s)*f,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,r,s,a,o){let c=Math.cos(s),l=Math.sin(s);return this.set(i*c,i*l,-i*(c*a+l*o)+a+e,-r*l,r*c,-r*(-l*a+c*o)+o+t,0,0,1),this}scale(e,t){return Qi("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Nl.makeScale(e,t)),this}rotate(e){return Qi("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Nl.makeRotation(-e)),this}translate(e,t){return Qi("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Nl.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<9;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}};Ph.prototype.isMatrix3=!0;var ke=Ph,Nl=new ke,Fu=new ke().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ou=new ke().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Cf(){let n={enabled:!0,workingColorSpace:Ls,spaces:{},convert:function(r,s,a){return this.enabled!==!1&&s!==a&&s&&a&&(this.spaces[s].transfer===tt&&(r.r=ci(r.r),r.g=ci(r.g),r.b=ci(r.b)),this.spaces[s].primaries!==this.spaces[a].primaries&&(r.applyMatrix3(this.spaces[s].toXYZ),r.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===tt&&(r.r=Or(r.r),r.g=Or(r.g),r.b=Or(r.b))),r},workingToColorSpace:function(r,s){return this.convert(r,this.workingColorSpace,s)},colorSpaceToWorking:function(r,s){return this.convert(r,s,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===""?Ds:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,s=this.workingColorSpace){return r.fromArray(this.spaces[s].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,s,a){return r.copy(this.spaces[s].toXYZ).multiply(this.spaces[a].fromXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(r,s){return Qi("ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),n.workingToColorSpace(r,s)},toWorkingColorSpace:function(r,s){return Qi("ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),n.colorSpaceToWorking(r,s)}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[Ls]:{primaries:e,whitePoint:i,transfer:Ds,toXYZ:Fu,fromXYZ:Ou,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:Xt},outputColorSpaceConfig:{drawingBufferColorSpace:Xt}},[Xt]:{primaries:e,whitePoint:i,transfer:tt,toXYZ:Fu,fromXYZ:Ou,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:Xt}}}),n}var Ze=Cf();function ci(n){return n<.04045?.0773993808*n:Math.pow(.9478672986*n+.0521327014,2.4)}function Or(n){return n<.0031308?12.92*n:1.055*Math.pow(n,.41666)-.055}var br,lo=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let i;if(e instanceof HTMLCanvasElement)i=e;else{br===void 0&&(br=Ns("canvas")),br.width=e.width,br.height=e.height;let r=br.getContext("2d");e instanceof ImageData?r.putImageData(e,0,0):r.drawImage(e,0,0,e.width,e.height),i=br}return i.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Ns("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let r=i.getImageData(0,0,e.width,e.height),s=r.data;for(let a=0;a<s.length;a++)s[a]=255*ci(s[a]/255);return i.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(255*ci(t[i]/255)):t[i]=ci(t[i]);return{data:t,width:e.width,height:e.height}}return Ie("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},Rf=0,Vr=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Rf++}),this.uuid=dr(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width,t.height,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let s;if(Array.isArray(r)){s=[];for(let a=0,o=r.length;a<o;a++)r[a].isDataTexture?s.push(Ul(r[a].image)):s.push(Ul(r[a]))}else s=Ul(r);i.url=s}return t||(e.images[this.uuid]=i),i}};function Ul(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?lo.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(Ie("Texture: Unable to serialize Texture."),{})}var Pf=0,Fl=new A,$t=class n extends Xn{constructor(e=n.DEFAULT_IMAGE,t=n.DEFAULT_MAPPING,i=1001,r=1001,s=1006,a=1008,o=1023,c=1009,l=n.DEFAULT_ANISOTROPY,h=""){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Pf++}),this.uuid=dr(),this.name="",this.source=new Vr(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=s,this.minFilter=a,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new he(0,0),this.repeat=new he(1,1),this.center=new he(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ke,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.normalized=!1}get width(){return this.source.getSize(Fl).x}get height(){return this.source.getSize(Fl).y}get depth(){return this.source.getSize(Fl).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let i=e[t];if(i===void 0){Ie(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r!==void 0?r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[t]=i:Ie(`Texture.setValues(): property '${t}' does not exist.`)}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Bc)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Br:e.x=e.x-Math.floor(e.x);break;case Ii:e.x=e.x<0?0:1;break;case ao:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case Br:e.y=e.y-Math.floor(e.y);break;case Ii:e.y=e.y<0?0:1;break;case ao:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};$t.DEFAULT_IMAGE=null,$t.DEFAULT_MAPPING=Bc,$t.DEFAULT_ANISOTROPY=1;var Ih=class Ih{constructor(e=0,t=0,i=0,r=1){this.x=e,this.y=t,this.z=i,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,r){return this.x=e,this.y=t,this.z=i,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,s=this.w,a=e.elements;return this.x=a[0]*t+a[4]*i+a[8]*r+a[12]*s,this.y=a[1]*t+a[5]*i+a[9]*r+a[13]*s,this.z=a[2]*t+a[6]*i+a[10]*r+a[14]*s,this.w=a[3]*t+a[7]*i+a[11]*r+a[15]*s,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,i,r,s,c=e.elements,l=c[0],h=c[4],u=c[8],p=c[1],d=c[5],m=c[9],f=c[2],_=c[6],g=c[10];if(Math.abs(h-p)<.01&&Math.abs(u-f)<.01&&Math.abs(m-_)<.01){if(Math.abs(h+p)<.1&&Math.abs(u+f)<.1&&Math.abs(m+_)<.1&&Math.abs(l+d+g-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let x=(l+1)/2,M=(d+1)/2,b=(g+1)/2,y=(h+p)/4,C=(u+f)/4,N=(m+_)/4;return x>M&&x>b?x<.01?(i=0,r=.707106781,s=.707106781):(i=Math.sqrt(x),r=y/i,s=C/i):M>b?M<.01?(i=.707106781,r=0,s=.707106781):(r=Math.sqrt(M),i=y/r,s=N/r):b<.01?(i=.707106781,r=.707106781,s=0):(s=Math.sqrt(b),i=C/s,r=N/s),this.set(i,r,s,t),this}let v=Math.sqrt((_-m)*(_-m)+(u-f)*(u-f)+(p-h)*(p-h));return Math.abs(v)<.001&&(v=1),this.x=(_-m)/v,this.y=(u-f)/v,this.z=(p-h)/v,this.w=Math.acos((l+d+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=He(this.x,e.x,t.x),this.y=He(this.y,e.y,t.y),this.z=He(this.z,e.z,t.z),this.w=He(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=He(this.x,e,t),this.y=He(this.y,e,t),this.z=He(this.z,e,t),this.w=He(this.w,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(He(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};Ih.prototype.isVector4=!0;var it=Ih,co=class extends Xn{constructor(e=1,t=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Rt,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},i),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=i.depth,this.scissor=new it(0,0,e,t),this.scissorTest=!1,this.viewport=new it(0,0,e,t),this.textures=[];let r={width:e,height:t,depth:i.depth},s=new $t(r),a=i.count;for(let o=0;o<a;o++)this.textures[o]=s.clone(),this.textures[o].isRenderTargetTexture=!0,this.textures[o].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview,this.useArrayDepthTexture=i.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Rt,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,i=1){if(this.width!==e||this.height!==t||this.depth!==i){this.width=e,this.height=t,this.depth=i;for(let r=0,s=this.textures.length;r<s;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=i,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,i=e.textures.length;t<i;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let r=Object.assign({},e.textures[t].image);this.textures[t].source=new Vr(r)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},hn=class extends co{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}},Us=class extends $t{constructor(e=null,t=1,i=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=_n,this.minFilter=_n,this.wrapR=Ii,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var ho=class extends $t{constructor(e=null,t=1,i=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=_n,this.minFilter=_n,this.wrapR=Ii,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Go=class Go{constructor(e,t,i,r,s,a,o,c,l,h,u,p,d,m,f,_){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,r,s,a,o,c,l,h,u,p,d,m,f,_)}set(e,t,i,r,s,a,o,c,l,h,u,p,d,m,f,_){let g=this.elements;return g[0]=e,g[4]=t,g[8]=i,g[12]=r,g[1]=s,g[5]=a,g[9]=o,g[13]=c,g[2]=l,g[6]=h,g[10]=u,g[14]=p,g[3]=d,g[7]=m,g[11]=f,g[15]=_,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Go().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),i.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,i=e.elements,r=1/Tr.setFromMatrixColumn(e,0).length(),s=1/Tr.setFromMatrixColumn(e,1).length(),a=1/Tr.setFromMatrixColumn(e,2).length();return t[0]=i[0]*r,t[1]=i[1]*r,t[2]=i[2]*r,t[3]=0,t[4]=i[4]*s,t[5]=i[5]*s,t[6]=i[6]*s,t[7]=0,t[8]=i[8]*a,t[9]=i[9]*a,t[10]=i[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,r=e.y,s=e.z,a=Math.cos(i),o=Math.sin(i),c=Math.cos(r),l=Math.sin(r),h=Math.cos(s),u=Math.sin(s);if(e.order==="XYZ"){let p=a*h,d=a*u,m=o*h,f=o*u;t[0]=c*h,t[4]=-c*u,t[8]=l,t[1]=d+m*l,t[5]=p-f*l,t[9]=-o*c,t[2]=f-p*l,t[6]=m+d*l,t[10]=a*c}else if(e.order==="YXZ"){let p=c*h,d=c*u,m=l*h,f=l*u;t[0]=p+f*o,t[4]=m*o-d,t[8]=a*l,t[1]=a*u,t[5]=a*h,t[9]=-o,t[2]=d*o-m,t[6]=f+p*o,t[10]=a*c}else if(e.order==="ZXY"){let p=c*h,d=c*u,m=l*h,f=l*u;t[0]=p-f*o,t[4]=-a*u,t[8]=m+d*o,t[1]=d+m*o,t[5]=a*h,t[9]=f-p*o,t[2]=-a*l,t[6]=o,t[10]=a*c}else if(e.order==="ZYX"){let p=a*h,d=a*u,m=o*h,f=o*u;t[0]=c*h,t[4]=m*l-d,t[8]=p*l+f,t[1]=c*u,t[5]=f*l+p,t[9]=d*l-m,t[2]=-l,t[6]=o*c,t[10]=a*c}else if(e.order==="YZX"){let p=a*c,d=a*l,m=o*c,f=o*l;t[0]=c*h,t[4]=f-p*u,t[8]=m*u+d,t[1]=u,t[5]=a*h,t[9]=-o*h,t[2]=-l*h,t[6]=d*u+m,t[10]=p-f*u}else if(e.order==="XZY"){let p=a*c,d=a*l,m=o*c,f=o*l;t[0]=c*h,t[4]=-u,t[8]=l*h,t[1]=p*u+f,t[5]=a*h,t[9]=d*u-m,t[2]=m*u-d,t[6]=o*h,t[10]=f*u+p}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(If,e,Lf)}lookAt(e,t,i){let r=this.elements;return on.subVectors(e,t),on.lengthSq()===0&&(on.z=1),on.normalize(),bi.crossVectors(i,on),bi.lengthSq()===0&&(Math.abs(i.z)===1?on.x+=1e-4:on.z+=1e-4,on.normalize(),bi.crossVectors(i,on)),bi.normalize(),Ia.crossVectors(on,bi),r[0]=bi.x,r[4]=Ia.x,r[8]=on.x,r[1]=bi.y,r[5]=Ia.y,r[9]=on.y,r[2]=bi.z,r[6]=Ia.z,r[10]=on.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,s=this.elements,a=i[0],o=i[4],c=i[8],l=i[12],h=i[1],u=i[5],p=i[9],d=i[13],m=i[2],f=i[6],_=i[10],g=i[14],v=i[3],x=i[7],M=i[11],b=i[15],y=r[0],C=r[4],N=r[8],L=r[12],D=r[1],z=r[5],B=r[9],Z=r[13],G=r[2],V=r[6],J=r[10],X=r[14],ae=r[3],ve=r[7],te=r[11],$=r[15];return s[0]=a*y+o*D+c*G+l*ae,s[4]=a*C+o*z+c*V+l*ve,s[8]=a*N+o*B+c*J+l*te,s[12]=a*L+o*Z+c*X+l*$,s[1]=h*y+u*D+p*G+d*ae,s[5]=h*C+u*z+p*V+d*ve,s[9]=h*N+u*B+p*J+d*te,s[13]=h*L+u*Z+p*X+d*$,s[2]=m*y+f*D+_*G+g*ae,s[6]=m*C+f*z+_*V+g*ve,s[10]=m*N+f*B+_*J+g*te,s[14]=m*L+f*Z+_*X+g*$,s[3]=v*y+x*D+M*G+b*ae,s[7]=v*C+x*z+M*V+b*ve,s[11]=v*N+x*B+M*J+b*te,s[15]=v*L+x*Z+M*X+b*$,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],r=e[8],s=e[12],a=e[1],o=e[5],c=e[9],l=e[13],h=e[2],u=e[6],p=e[10],d=e[14],m=e[3],f=e[7],_=e[11],g=e[15],v=c*d-l*p,x=o*d-l*u,M=o*p-c*u,b=a*d-l*h,y=a*p-c*h,C=a*u-o*h;return t*(f*v-_*x+g*M)-i*(m*v-_*b+g*y)+r*(m*x-f*b+g*C)-s*(m*M-f*y+_*C)}determinantAffine(){let e=this.elements,t=e[0],i=e[4],r=e[8],s=e[1],a=e[5],o=e[9],c=e[2],l=e[6],h=e[10];return t*(a*h-o*l)-i*(s*h-o*c)+r*(s*l-a*c)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],s=e[3],a=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=e[9],p=e[10],d=e[11],m=e[12],f=e[13],_=e[14],g=e[15],v=t*o-i*a,x=t*c-r*a,M=t*l-s*a,b=i*c-r*o,y=i*l-s*o,C=r*l-s*c,N=h*f-u*m,L=h*_-p*m,D=h*g-d*m,z=u*_-p*f,B=u*g-d*f,Z=p*g-d*_,G=v*Z-x*B+M*z+b*D-y*L+C*N;if(G===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let V=1/G;return e[0]=(o*Z-c*B+l*z)*V,e[1]=(r*B-i*Z-s*z)*V,e[2]=(f*C-_*y+g*b)*V,e[3]=(p*y-u*C-d*b)*V,e[4]=(c*D-a*Z-l*L)*V,e[5]=(t*Z-r*D+s*L)*V,e[6]=(_*M-m*C-g*x)*V,e[7]=(h*C-p*M+d*x)*V,e[8]=(a*B-o*D+l*N)*V,e[9]=(i*D-t*B-s*N)*V,e[10]=(m*y-f*M+g*v)*V,e[11]=(u*M-h*y-d*v)*V,e[12]=(o*L-a*z-c*N)*V,e[13]=(t*z-i*L+r*N)*V,e[14]=(f*x-m*b-_*v)*V,e[15]=(h*b-u*x+p*v)*V,this}scale(e){let t=this.elements,i=e.x,r=e.y,s=e.z;return t[0]*=i,t[4]*=r,t[8]*=s,t[1]*=i,t[5]*=r,t[9]*=s,t[2]*=i,t[6]*=r,t[10]*=s,t[3]*=i,t[7]*=r,t[11]*=s,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,r))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),r=Math.sin(t),s=1-i,a=e.x,o=e.y,c=e.z,l=s*a,h=s*o;return this.set(l*a+i,l*o-r*c,l*c+r*o,0,l*o+r*c,h*o+i,h*c-r*a,0,l*c-r*o,h*c+r*a,s*c*c+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,r,s,a){return this.set(1,i,s,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,i){let r=this.elements,s=t._x,a=t._y,o=t._z,c=t._w,l=s+s,h=a+a,u=o+o,p=s*l,d=s*h,m=s*u,f=a*h,_=a*u,g=o*u,v=c*l,x=c*h,M=c*u,b=i.x,y=i.y,C=i.z;return r[0]=(1-(f+g))*b,r[1]=(d+M)*b,r[2]=(m-x)*b,r[3]=0,r[4]=(d-M)*y,r[5]=(1-(p+g))*y,r[6]=(_+v)*y,r[7]=0,r[8]=(m+x)*C,r[9]=(_-v)*C,r[10]=(1-(p+f))*C,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,i){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let s=this.determinantAffine();if(s===0)return i.set(1,1,1),t.identity(),this;let a=Tr.set(r[0],r[1],r[2]).length(),o=Tr.set(r[4],r[5],r[6]).length(),c=Tr.set(r[8],r[9],r[10]).length();s<0&&(a=-a),Rn.copy(this);let l=1/a,h=1/o,u=1/c;return Rn.elements[0]*=l,Rn.elements[1]*=l,Rn.elements[2]*=l,Rn.elements[4]*=h,Rn.elements[5]*=h,Rn.elements[6]*=h,Rn.elements[8]*=u,Rn.elements[9]*=u,Rn.elements[10]*=u,t.setFromRotationMatrix(Rn),i.x=a,i.y=o,i.z=c,this}makePerspective(e,t,i,r,s,a,o=2e3,c=!1){let l=this.elements,h=2*s/(t-e),u=2*s/(i-r),p=(t+e)/(t-e),d=(i+r)/(i-r),m,f;if(c)m=s/(a-s),f=a*s/(a-s);else if(o===hi)m=-(a+s)/(a-s),f=-2*a*s/(a-s);else{if(o!==zr)throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);m=-a/(a-s),f=-a*s/(a-s)}return l[0]=h,l[4]=0,l[8]=p,l[12]=0,l[1]=0,l[5]=u,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=m,l[14]=f,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,i,r,s,a,o=2e3,c=!1){let l=this.elements,h=2/(t-e),u=2/(i-r),p=-(t+e)/(t-e),d=-(i+r)/(i-r),m,f;if(c)m=1/(a-s),f=a/(a-s);else if(o===hi)m=-2/(a-s),f=-(a+s)/(a-s);else{if(o!==zr)throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);m=-1/(a-s),f=-s/(a-s)}return l[0]=h,l[4]=0,l[8]=0,l[12]=p,l[1]=0,l[5]=u,l[9]=0,l[13]=d,l[2]=0,l[6]=0,l[10]=m,l[14]=f,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<16;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}};Go.prototype.isMatrix4=!0;var Be=Go,Tr=new A,Rn=new Be,If=new A(0,0,0),Lf=new A(1,1,1),bi=new A,Ia=new A,on=new A,Bu=new Be,zu=new en,Ln=class n{constructor(e=0,t=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=r}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,r=this._order){return this._x=e,this._y=t,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let r=e.elements,s=r[0],a=r[4],o=r[8],c=r[1],l=r[5],h=r[9],u=r[2],p=r[6],d=r[10];switch(t){case"XYZ":this._y=Math.asin(He(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-a,s)):(this._x=Math.atan2(p,l),this._z=0);break;case"YXZ":this._x=Math.asin(-He(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,s),this._z=0);break;case"ZXY":this._x=Math.asin(He(p,-1,1)),Math.abs(p)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-a,l)):(this._y=0,this._z=Math.atan2(c,s));break;case"ZYX":this._y=Math.asin(-He(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(p,d),this._z=Math.atan2(c,s)):(this._x=0,this._z=Math.atan2(-a,l));break;case"YZX":this._z=Math.asin(He(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,s)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-He(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(p,l),this._y=Math.atan2(o,s)):(this._x=Math.atan2(-h,d),this._y=0);break;default:Ie("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return Bu.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Bu,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return zu.setFromEuler(this),this.setFromQuaternion(zu,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Ln.DEFAULT_ORDER="XYZ";var Hr=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},Df=0,ku=new A,Er=new en,ii=new Be,La=new A,Ms=new A,Nf=new A,Uf=new en,Gu=new A(1,0,0),Vu=new A(0,1,0),Hu=new A(0,0,1),Wu={type:"added"},Ff={type:"removed"},wr={type:"childadded",child:null},Ol={type:"childremoved",child:null},Gt=class n extends Xn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Df++}),this.uuid=dr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let e=new A,t=new Ln,i=new en,r=new A(1,1,1);t._onChange(function(){i.setFromEuler(t,!1)}),i._onChange(function(){t.setFromQuaternion(i,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new Be},normalMatrix:{value:new ke}}),this.matrix=new Be,this.matrixWorld=new Be,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Hr,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Er.setFromAxisAngle(e,t),this.quaternion.multiply(Er),this}rotateOnWorldAxis(e,t){return Er.setFromAxisAngle(e,t),this.quaternion.premultiply(Er),this}rotateX(e){return this.rotateOnAxis(Gu,e)}rotateY(e){return this.rotateOnAxis(Vu,e)}rotateZ(e){return this.rotateOnAxis(Hu,e)}translateOnAxis(e,t){return ku.copy(e).applyQuaternion(this.quaternion),this.position.add(ku.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Gu,e)}translateY(e){return this.translateOnAxis(Vu,e)}translateZ(e){return this.translateOnAxis(Hu,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ii.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?La.copy(e):La.set(e,t,i);let r=this.parent;this.updateWorldMatrix(!0,!1),Ms.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ii.lookAt(Ms,La,this.up):ii.lookAt(La,Ms,this.up),this.quaternion.setFromRotationMatrix(ii),r&&(ii.extractRotation(r.matrixWorld),Er.setFromRotationMatrix(ii),this.quaternion.premultiply(Er.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Le("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Wu),wr.child=e,this.dispatchEvent(wr),wr.child=null):Le("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Ff),Ol.child=e,this.dispatchEvent(Ol),Ol.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ii.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ii.multiply(e.parent.matrixWorld)),e.applyMatrix4(ii),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Wu),wr.child=e,this.dispatchEvent(wr),wr.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,r=this.children.length;i<r;i++){let s=this.children[i].getObjectByProperty(e,t);if(s!==void 0)return s}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let r=this.children;for(let s=0,a=r.length;s<a;s++)r[s].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ms,e,Nf),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ms,Uf,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,i=e.y,r=e.z,s=this.matrix.elements;s[12]+=t-s[0]*t-s[4]*i-s[8]*r,s[13]+=i-s[1]*t-s[5]*i-s[9]*r,s[14]+=r-s[2]*t-s[6]*i-s[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t,i=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),t===!0){let s=this.children;for(let a=0,o=s.length;a<o;a++)s[a].updateWorldMatrix(!1,!0,i)}}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};function s(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(e)),c.uuid}if(r.uuid=this.uuid,r.type=this.type,this.name!==""&&(r.name=this.name),this.castShadow===!0&&(r.castShadow=!0),this.receiveShadow===!0&&(r.receiveShadow=!0),this.visible===!1&&(r.visible=!1),this.frustumCulled===!1&&(r.frustumCulled=!1),this.renderOrder!==0&&(r.renderOrder=this.renderOrder),this.static!==!1&&(r.static=this.static),Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.matrixAutoUpdate===!1&&(r.matrixAutoUpdate=!1),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(o=>({...o})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON())),this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=s(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];s(e.shapes,u)}else s(e.shapes,c)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(s(e.materials,this.material[c]));r.material=o}else r.material=s(e.materials,this.material);if(this.children.length>0){r.children=[];for(let o=0;o<this.children.length;o++)r.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];r.animations.push(s(e.animations,c))}}if(t){let o=a(e.geometries),c=a(e.materials),l=a(e.textures),h=a(e.images),u=a(e.shapes),p=a(e.skeletons),d=a(e.animations),m=a(e.nodes);o.length>0&&(i.geometries=o),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),h.length>0&&(i.images=h),u.length>0&&(i.shapes=u),p.length>0&&(i.skeletons=p),d.length>0&&(i.animations=d),m.length>0&&(i.nodes=m)}return i.object=r,i;function a(o){let c=[];for(let l in o){let h=o[l];delete h.metadata,c.push(h)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let r=e.children[i];this.add(r.clone())}return this}};Gt.DEFAULT_UP=new A(0,1,0),Gt.DEFAULT_MATRIX_AUTO_UPDATE=!0,Gt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var bt=class extends Gt{constructor(){super(),this.isGroup=!0,this.type="Group"}},Of={type:"move"},Wr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new bt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new bt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new A,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new A),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new bt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new A,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new A,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let r=null,s=null,a=null,o=this._targetRay,c=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){a=!0;for(let f of e.hand.values()){let _=t.getJointPose(f,i),g=this._getHandJoint(l,f);_!==null&&(g.matrix.fromArray(_.transform.matrix),g.matrix.decompose(g.position,g.rotation,g.scale),g.matrixWorldNeedsUpdate=!0,g.jointRadius=_.radius),g.visible=_!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],p=h.position.distanceTo(u.position),d=.02,m=.005;l.inputState.pinching&&p>d+m?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&p<=d-m&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(s=t.getPose(e.gripSpace,i),s!==null&&(c.matrix.fromArray(s.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,s.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(s.linearVelocity)):c.hasLinearVelocity=!1,s.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(s.angularVelocity)):c.hasAngularVelocity=!1,c.eventsEnabled&&c.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,i),r===null&&s!==null&&(r=s),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Of)))}return o!==null&&(o.visible=r!==null),c!==null&&(c.visible=s!==null),l!==null&&(l.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let i=new bt;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}},ep={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ti={h:0,s:0,l:0},Da={h:0,s:0,l:0};function Bl(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+6*(e-n)*t:t<.5?e:t<2/3?n+6*(e-n)*(2/3-t):n}var Me=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let r=e;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Xt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(255&e)/255,Ze.colorSpaceToWorking(this,t),this}setRGB(e,t,i,r=Ze.workingColorSpace){return this.r=e,this.g=t,this.b=i,Ze.colorSpaceToWorking(this,r),this}setHSL(e,t,i,r=Ze.workingColorSpace){if(e=uc(e,1),t=He(t,0,1),i=He(i,0,1),t===0)this.r=this.g=this.b=i;else{let s=i<=.5?i*(1+t):i+t-i*t,a=2*i-s;this.r=Bl(a,s,e+1/3),this.g=Bl(a,s,e),this.b=Bl(a,s,e-1/3)}return Ze.colorSpaceToWorking(this,r),this}setStyle(e,t=Xt){function i(s){s!==void 0&&parseFloat(s)<1&&Ie("Color: Alpha component of "+e+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let s,a=r[1],o=r[2];switch(a){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,t);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,t);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,t);break;default:Ie("Color: Unknown color model "+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let s=r[1],a=s.length;if(a===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(s,16),t);Ie("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Xt){let i=ep[e.toLowerCase()];return i!==void 0?this.setHex(i,t):Ie("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ci(e.r),this.g=ci(e.g),this.b=ci(e.b),this}copyLinearToSRGB(e){return this.r=Or(e.r),this.g=Or(e.g),this.b=Or(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Xt){return Ze.workingToColorSpace(Wt.copy(this),e),65536*Math.round(He(255*Wt.r,0,255))+256*Math.round(He(255*Wt.g,0,255))+Math.round(He(255*Wt.b,0,255))}getHexString(e=Xt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Ze.workingColorSpace){Ze.workingToColorSpace(Wt.copy(this),t);let i=Wt.r,r=Wt.g,s=Wt.b,a=Math.max(i,r,s),o=Math.min(i,r,s),c,l,h=(o+a)/2;if(o===a)c=0,l=0;else{let u=a-o;switch(l=h<=.5?u/(a+o):u/(2-a-o),a){case i:c=(r-s)/u+(r<s?6:0);break;case r:c=(s-i)/u+2;break;case s:c=(i-r)/u+4}c/=6}return e.h=c,e.s=l,e.l=h,e}getRGB(e,t=Ze.workingColorSpace){return Ze.workingToColorSpace(Wt.copy(this),t),e.r=Wt.r,e.g=Wt.g,e.b=Wt.b,e}getStyle(e=Xt){Ze.workingToColorSpace(Wt.copy(this),e);let t=Wt.r,i=Wt.g,r=Wt.b;return e!==Xt?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(255*t)},${Math.round(255*i)},${Math.round(255*r)})`}offsetHSL(e,t,i){return this.getHSL(Ti),this.setHSL(Ti.h+e,Ti.s+t,Ti.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(Ti),e.getHSL(Da);let i=Cs(Ti.h,Da.h,t),r=Cs(Ti.s,Da.s,t),s=Cs(Ti.l,Da.l,t);return this.setHSL(i,r,s),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,r=this.b,s=e.elements;return this.r=s[0]*t+s[3]*i+s[6]*r,this.g=s[1]*t+s[4]*i+s[7]*r,this.b=s[2]*t+s[5]*i+s[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Wt=new Me;Me.NAMES=ep;var Fs=class n{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new Me(e),this.density=t}clone(){return new n(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var er=class extends Gt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Ln,this.environmentIntensity=1,this.environmentRotation=new Ln,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}},Pn=new A,ri=new A,zl=new A,si=new A,Ar=new A,Cr=new A,Xu=new A,kl=new A,Gl=new A,Vl=new A,Hl=new it,Wl=new it,Xl=new it,li=class n{constructor(e=new A,t=new A,i=new A){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,r){r.subVectors(i,t),Pn.subVectors(e,t),r.cross(Pn);let s=r.lengthSq();return s>0?r.multiplyScalar(1/Math.sqrt(s)):r.set(0,0,0)}static getBarycoord(e,t,i,r,s){Pn.subVectors(r,t),ri.subVectors(i,t),zl.subVectors(e,t);let a=Pn.dot(Pn),o=Pn.dot(ri),c=Pn.dot(zl),l=ri.dot(ri),h=ri.dot(zl),u=a*l-o*o;if(u===0)return s.set(0,0,0),null;let p=1/u,d=(l*c-o*h)*p,m=(a*h-o*c)*p;return s.set(1-d-m,m,d)}static containsPoint(e,t,i,r){return this.getBarycoord(e,t,i,r,si)!==null&&si.x>=0&&si.y>=0&&si.x+si.y<=1}static getInterpolation(e,t,i,r,s,a,o,c){return this.getBarycoord(e,t,i,r,si)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(s,si.x),c.addScaledVector(a,si.y),c.addScaledVector(o,si.z),c)}static getInterpolatedAttribute(e,t,i,r,s,a){return Hl.setScalar(0),Wl.setScalar(0),Xl.setScalar(0),Hl.fromBufferAttribute(e,t),Wl.fromBufferAttribute(e,i),Xl.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(Hl,s.x),a.addScaledVector(Wl,s.y),a.addScaledVector(Xl,s.z),a}static isFrontFacing(e,t,i,r){return Pn.subVectors(i,t),ri.subVectors(e,t),Pn.cross(ri).dot(r)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,r){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,i,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Pn.subVectors(this.c,this.b),ri.subVectors(this.a,this.b),.5*Pn.cross(ri).length()}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return n.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return n.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,r,s){return n.getInterpolation(e,this.a,this.b,this.c,t,i,r,s)}containsPoint(e){return n.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return n.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let i=this.a,r=this.b,s=this.c,a,o;Ar.subVectors(r,i),Cr.subVectors(s,i),kl.subVectors(e,i);let c=Ar.dot(kl),l=Cr.dot(kl);if(c<=0&&l<=0)return t.copy(i);Gl.subVectors(e,r);let h=Ar.dot(Gl),u=Cr.dot(Gl);if(h>=0&&u<=h)return t.copy(r);let p=c*u-h*l;if(p<=0&&c>=0&&h<=0)return a=c/(c-h),t.copy(i).addScaledVector(Ar,a);Vl.subVectors(e,s);let d=Ar.dot(Vl),m=Cr.dot(Vl);if(m>=0&&d<=m)return t.copy(s);let f=d*l-c*m;if(f<=0&&l>=0&&m<=0)return o=l/(l-m),t.copy(i).addScaledVector(Cr,o);let _=h*m-d*u;if(_<=0&&u-h>=0&&d-m>=0)return Xu.subVectors(s,r),o=(u-h)/(u-h+(d-m)),t.copy(r).addScaledVector(Xu,o);let g=1/(_+f+p);return a=f*g,o=p*g,t.copy(i).addScaledVector(Ar,a).addScaledVector(Cr,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},yn=class{constructor(e=new A(1/0,1/0,1/0),t=new A(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(In.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(In.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=In.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let s=i.getAttribute("position");if(t===!0&&s!==void 0&&e.isInstancedMesh!==!0)for(let a=0,o=s.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,In):In.fromBufferAttribute(s,a),In.applyMatrix4(e.matrixWorld),this.expandByPoint(In);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Na.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Na.copy(i.boundingBox)),Na.applyMatrix4(e.matrixWorld),this.union(Na)}let r=e.children;for(let s=0,a=r.length;s<a;s++)this.expandByObject(r[s],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,In),In.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Ss),Ua.subVectors(this.max,Ss),Rr.subVectors(e.a,Ss),Pr.subVectors(e.b,Ss),Ir.subVectors(e.c,Ss),Ei.subVectors(Pr,Rr),wi.subVectors(Ir,Pr),Yi.subVectors(Rr,Ir);let t=[0,-Ei.z,Ei.y,0,-wi.z,wi.y,0,-Yi.z,Yi.y,Ei.z,0,-Ei.x,wi.z,0,-wi.x,Yi.z,0,-Yi.x,-Ei.y,Ei.x,0,-wi.y,wi.x,0,-Yi.y,Yi.x,0];return!!jl(t,Rr,Pr,Ir,Ua)&&(t=[1,0,0,0,1,0,0,0,1],!!jl(t,Rr,Pr,Ir,Ua)&&(Fa.crossVectors(Ei,wi),t=[Fa.x,Fa.y,Fa.z],jl(t,Rr,Pr,Ir,Ua)))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,In).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=.5*this.getSize(In).length()),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(ai[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ai[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ai[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ai[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ai[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ai[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ai[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ai[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ai)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ai=[new A,new A,new A,new A,new A,new A,new A,new A],In=new A,Na=new yn,Rr=new A,Pr=new A,Ir=new A,Ei=new A,wi=new A,Yi=new A,Ss=new A,Ua=new A,Fa=new A,Zi=new A;function jl(n,e,t,i,r){for(let s=0,a=n.length-3;s<=a;s+=3){Zi.fromArray(n,s);let o=r.x*Math.abs(Zi.x)+r.y*Math.abs(Zi.y)+r.z*Math.abs(Zi.z),c=e.dot(Zi),l=t.dot(Zi),h=i.dot(Zi);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}var V0=Bf();function Bf(){let n=new ArrayBuffer(4),e=new Float32Array(n),t=new Uint32Array(n),i=new Uint32Array(512),r=new Uint32Array(512);for(let c=0;c<256;++c){let l=c-127;l<-27?(i[c]=0,i[256|c]=32768,r[c]=24,r[256|c]=24):l<-14?(i[c]=1024>>-l-14,i[256|c]=1024>>-l-14|32768,r[c]=-l-1,r[256|c]=-l-1):l<=15?(i[c]=l+15<<10,i[256|c]=l+15<<10|32768,r[c]=13,r[256|c]=13):l<128?(i[c]=31744,i[256|c]=64512,r[c]=24,r[256|c]=24):(i[c]=31744,i[256|c]=64512,r[c]=13,r[256|c]=13)}let s=new Uint32Array(2048),a=new Uint32Array(64),o=new Uint32Array(64);for(let c=1;c<1024;++c){let l=c<<13,h=0;for(;!(8388608&l);)l<<=1,h-=8388608;l&=-8388609,h+=947912704,s[c]=l|h}for(let c=1024;c<2048;++c)s[c]=939524096+(c-1024<<13);for(let c=1;c<31;++c)a[c]=c<<23;a[31]=1199570944,a[32]=2147483648;for(let c=33;c<63;++c)a[c]=2147483648+(c-32<<23);a[63]=3347054592;for(let c=1;c<64;++c)c!==32&&(o[c]=1024);return{floatView:e,uint32View:t,baseTable:i,shiftTable:r,mantissaTable:s,exponentTable:a,offsetTable:o}}var Ct=new A,Oa=new he,zf=0,Qt=class extends Xn{constructor(e,t,i=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:zf++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=hc,this.updateRanges=[],this.gpuType=Sn,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let r=0,s=this.itemSize;r<s;r++)this.array[e+r]=t.array[i+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)Oa.fromBufferAttribute(this,t),Oa.applyMatrix3(e),this.setXY(t,Oa.x,Oa.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)Ct.fromBufferAttribute(this,t),Ct.applyMatrix3(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)Ct.fromBufferAttribute(this,t),Ct.applyMatrix4(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Ct.fromBufferAttribute(this,t),Ct.applyNormalMatrix(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Ct.fromBufferAttribute(this,t),Ct.transformDirection(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=Ur(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=Jt(i,this.array)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=Ur(t,this.array)),t}setX(e,t){return this.normalized&&(t=Jt(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=Ur(t,this.array)),t}setY(e,t){return this.normalized&&(t=Jt(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=Ur(t,this.array)),t}setZ(e,t){return this.normalized&&(t=Jt(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=Ur(t,this.array)),t}setW(e,t){return this.normalized&&(t=Jt(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=Jt(t,this.array),i=Jt(i,this.array)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,r){return e*=this.itemSize,this.normalized&&(t=Jt(t,this.array),i=Jt(i,this.array),r=Jt(r,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this}setXYZW(e,t,i,r,s){return e*=this.itemSize,this.normalized&&(t=Jt(t,this.array),i=Jt(i,this.array),r=Jt(r,this.array),s=Jt(s,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this.array[e+3]=s,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==hc&&(e.usage=this.usage),e}dispose(){this.dispatchEvent({type:"dispose"})}};var Os=class extends Qt{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var Bs=class extends Qt{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var Re=class extends Qt{constructor(e,t,i){super(new Float32Array(e),t,i)}},kf=new yn,bs=new A,ql=new A,xn=class{constructor(e=new A,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):kf.setFromPoints(e).getCenter(i);let r=0;for(let s=0,a=e.length;s<a;s++)r=Math.max(r,i.distanceToSquared(e[s]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;bs.subVectors(e,this.center);let t=bs.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),r=.5*(i-this.radius);this.center.addScaledVector(bs,r/i),this.radius+=r}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(ql.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(bs.copy(e.center).add(ql)),this.expandByPoint(bs.copy(e.center).sub(ql))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},Gf=0,vn=new Be,Yl=new Gt,Lr=new A,ln=new yn,Ts=new yn,Ut=new A,rt=class n extends Xn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Gf++}),this.uuid=dr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new((function(t){for(let i=t.length-1;i>=0;--i)if(t[i]>=65535)return!0;return!1})(e)?Bs:Os)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let s=new ke().getNormalMatrix(e);i.applyNormalMatrix(s),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return vn.makeRotationFromQuaternion(e),this.applyMatrix4(vn),this}rotateX(e){return vn.makeRotationX(e),this.applyMatrix4(vn),this}rotateY(e){return vn.makeRotationY(e),this.applyMatrix4(vn),this}rotateZ(e){return vn.makeRotationZ(e),this.applyMatrix4(vn),this}translate(e,t,i){return vn.makeTranslation(e,t,i),this.applyMatrix4(vn),this}scale(e,t,i){return vn.makeScale(e,t,i),this.applyMatrix4(vn),this}lookAt(e){return Yl.lookAt(e),Yl.updateMatrix(),this.applyMatrix4(Yl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Lr).negate(),this.translate(Lr.x,Lr.y,Lr.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let r=0,s=e.length;r<s;r++){let a=e[r];i.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Re(i,3))}else{let i=Math.min(e.length,t.count);for(let r=0;r<i;r++){let s=e[r];t.setXYZ(r,s.x,s.y,s.z||0)}e.length>t.count&&Ie("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new yn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)return Le("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),void this.boundingBox.set(new A(-1/0,-1/0,-1/0),new A(1/0,1/0,1/0));if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,r=t.length;i<r;i++){let s=t[i];ln.setFromBufferAttribute(s),this.morphTargetsRelative?(Ut.addVectors(this.boundingBox.min,ln.min),this.boundingBox.expandByPoint(Ut),Ut.addVectors(this.boundingBox.max,ln.max),this.boundingBox.expandByPoint(Ut)):(this.boundingBox.expandByPoint(ln.min),this.boundingBox.expandByPoint(ln.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Le('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new xn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)return Le("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),void this.boundingSphere.set(new A,1/0);if(e){let i=this.boundingSphere.center;if(ln.setFromBufferAttribute(e),t)for(let s=0,a=t.length;s<a;s++){let o=t[s];Ts.setFromBufferAttribute(o),this.morphTargetsRelative?(Ut.addVectors(ln.min,Ts.min),ln.expandByPoint(Ut),Ut.addVectors(ln.max,Ts.max),ln.expandByPoint(Ut)):(ln.expandByPoint(Ts.min),ln.expandByPoint(Ts.max))}ln.getCenter(i);let r=0;for(let s=0,a=e.count;s<a;s++)Ut.fromBufferAttribute(e,s),r=Math.max(r,i.distanceToSquared(Ut));if(t)for(let s=0,a=t.length;s<a;s++){let o=t[s],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)Ut.fromBufferAttribute(o,l),c&&(Lr.fromBufferAttribute(e,l),Ut.add(Lr)),r=Math.max(r,i.distanceToSquared(Ut))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Le('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0)return void Le("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");let i=t.position,r=t.normal,s=t.uv,a=this.getAttribute("tangent");a!==void 0&&a.count===i.count||(a=new Qt(new Float32Array(4*i.count),4),this.setAttribute("tangent",a));let o=[],c=[];for(let N=0;N<i.count;N++)o[N]=new A,c[N]=new A;let l=new A,h=new A,u=new A,p=new he,d=new he,m=new he,f=new A,_=new A;function g(N,L,D){l.fromBufferAttribute(i,N),h.fromBufferAttribute(i,L),u.fromBufferAttribute(i,D),p.fromBufferAttribute(s,N),d.fromBufferAttribute(s,L),m.fromBufferAttribute(s,D),h.sub(l),u.sub(l),d.sub(p),m.sub(p);let z=1/(d.x*m.y-m.x*d.y);isFinite(z)&&(f.copy(h).multiplyScalar(m.y).addScaledVector(u,-d.y).multiplyScalar(z),_.copy(u).multiplyScalar(d.x).addScaledVector(h,-m.x).multiplyScalar(z),o[N].add(f),o[L].add(f),o[D].add(f),c[N].add(_),c[L].add(_),c[D].add(_))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let N=0,L=v.length;N<L;++N){let D=v[N],z=D.start;for(let B=z,Z=z+D.count;B<Z;B+=3)g(e.getX(B+0),e.getX(B+1),e.getX(B+2))}let x=new A,M=new A,b=new A,y=new A;function C(N){b.fromBufferAttribute(r,N),y.copy(b);let L=o[N];x.copy(L),x.sub(b.multiplyScalar(b.dot(L))).normalize(),M.crossVectors(y,L);let D=M.dot(c[N])<0?-1:1;a.setXYZW(N,x.x,x.y,x.z,D)}for(let N=0,L=v.length;N<L;++N){let D=v[N],z=D.start;for(let B=z,Z=z+D.count;B<Z;B+=3)C(e.getX(B+0)),C(e.getX(B+1)),C(e.getX(B+2))}this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==t.count)i=new Qt(new Float32Array(3*t.count),3),this.setAttribute("normal",i);else for(let p=0,d=i.count;p<d;p++)i.setXYZ(p,0,0,0);let r=new A,s=new A,a=new A,o=new A,c=new A,l=new A,h=new A,u=new A;if(e)for(let p=0,d=e.count;p<d;p+=3){let m=e.getX(p+0),f=e.getX(p+1),_=e.getX(p+2);r.fromBufferAttribute(t,m),s.fromBufferAttribute(t,f),a.fromBufferAttribute(t,_),h.subVectors(a,s),u.subVectors(r,s),h.cross(u),o.fromBufferAttribute(i,m),c.fromBufferAttribute(i,f),l.fromBufferAttribute(i,_),o.add(h),c.add(h),l.add(h),i.setXYZ(m,o.x,o.y,o.z),i.setXYZ(f,c.x,c.y,c.z),i.setXYZ(_,l.x,l.y,l.z)}else for(let p=0,d=t.count;p<d;p+=3)r.fromBufferAttribute(t,p+0),s.fromBufferAttribute(t,p+1),a.fromBufferAttribute(t,p+2),h.subVectors(a,s),u.subVectors(r,s),h.cross(u),i.setXYZ(p+0,h.x,h.y,h.z),i.setXYZ(p+1,h.x,h.y,h.z),i.setXYZ(p+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)Ut.fromBufferAttribute(e,t),Ut.normalize(),e.setXYZ(t,Ut.x,Ut.y,Ut.z)}toNonIndexed(){function e(o,c){let l=o.array,h=o.itemSize,u=o.normalized,p=new l.constructor(c.length*h),d=0,m=0;for(let f=0,_=c.length;f<_;f++){d=o.isInterleavedBufferAttribute?c[f]*o.data.stride+o.offset:c[f]*h;for(let g=0;g<h;g++)p[m++]=l[d++]}return new Qt(p,h,u)}if(this.index===null)return Ie("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new n,i=this.index.array,r=this.attributes;for(let o in r){let c=e(r[o],i);t.setAttribute(o,c)}let s=this.morphAttributes;for(let o in s){let c=[],l=s[o];for(let h=0,u=l.length;h<u;h++){let p=e(l[h],i);c.push(p)}t.morphAttributes[o]=c}t.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,c=a.length;o<c;o++){let l=a[o];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(e[l]=c[l]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let c in i){let l=i[c];e.data.attributes[c]=l.toJSON(e.data)}let r={},s=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,p=l.length;u<p;u++){let d=l[u];h.push(d.toJSON(e.data))}h.length>0&&(r[c]=h,s=!0)}s&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone());let r=e.attributes;for(let l in r){let h=r[l];this.setAttribute(l,h.clone(t))}let s=e.morphAttributes;for(let l in s){let h=[],u=s[l];for(let p=0,d=u.length;p<d;p++)h.push(u[p].clone(t));this.morphAttributes[l]=h}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let l=0,h=a.length;l<h;l++){let u=a[l];this.addGroup(u.start,u.count,u.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var H0=new A;var Vf=0,ui=class extends Xn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Vf++}),this.uuid=dr(),this.name="",this.type="Material",this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Me(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=$i,this.stencilZFail=$i,this.stencilZPass=$i,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let i=e[t];if(i===void 0){Ie(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r!==void 0?r&&r.isColor?r.set(i):r&&r.isVector2&&i&&i.isVector2||r&&r.isEuler&&i&&i.isEuler||r&&r.isVector3&&i&&i.isVector3?r.copy(i):this[t]=i:Ie(`Material: '${t}' is not a property of THREE.${this.type}.`)}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};function r(s){let a=[];for(let o in s){let c=s[o];delete c.metadata,a.push(c)}return a}if(i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==1&&(i.blending=this.blending),this.side!==0&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==204&&(i.blendSrc=this.blendSrc),this.blendDst!==205&&(i.blendDst=this.blendDst),this.blendEquation!==100&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==3&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==519&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==$i&&(i.stencilFail=this.stencilFail),this.stencilZFail!==$i&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==$i&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.allowOverride===!1&&(i.allowOverride=!1),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData),t){let s=r(e.textures),a=r(e.images);s.length>0&&(i.textures=s),a.length>0&&(i.images=a)}return i}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new Me().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessRange=e.iridescenceThicknessRange),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let i=e.normalScale;Array.isArray(i)===!1&&(i=[i,i]),this.normalScale=new he().fromArray(i)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new he().fromArray(e.clearcoatNormalScale)),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,i=null;if(t!==null){let r=t.length;i=new Array(r);for(let s=0;s!==r;++s)i[s]=t[s].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}};var W0=new A,X0=new A,j0=new A,q0=new he,Y0=new he,Z0=new Be,J0=new A,K0=new A,$0=new A,Q0=new he,ev=new he,tv=new he;var nv=new A,iv=new A;var oi=new A,Zl=new A,Ba=new A,Ai=new A,Jl=new A,za=new A,Kl=new A,Li=class{constructor(e=new A,t=new A(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,oi)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=oi.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(oi.copy(this.origin).addScaledVector(this.direction,t),oi.distanceToSquared(e))}distanceSqToSegment(e,t,i,r){Zl.copy(e).add(t).multiplyScalar(.5),Ba.copy(t).sub(e).normalize(),Ai.copy(this.origin).sub(Zl);let s=.5*e.distanceTo(t),a=-this.direction.dot(Ba),o=Ai.dot(this.direction),c=-Ai.dot(Ba),l=Ai.lengthSq(),h=Math.abs(1-a*a),u,p,d,m;if(h>0)if(u=a*c-o,p=a*o-c,m=s*h,u>=0)if(p>=-m)if(p<=m){let f=1/h;u*=f,p*=f,d=u*(u+a*p+2*o)+p*(a*u+p+2*c)+l}else p=s,u=Math.max(0,-(a*p+o)),d=-u*u+p*(p+2*c)+l;else p=-s,u=Math.max(0,-(a*p+o)),d=-u*u+p*(p+2*c)+l;else p<=-m?(u=Math.max(0,-(-a*s+o)),p=u>0?-s:Math.min(Math.max(-s,-c),s),d=-u*u+p*(p+2*c)+l):p<=m?(u=0,p=Math.min(Math.max(-s,-c),s),d=p*(p+2*c)+l):(u=Math.max(0,-(a*s+o)),p=u>0?s:Math.min(Math.max(-s,-c),s),d=-u*u+p*(p+2*c)+l);else p=a>0?-s:s,u=Math.max(0,-(a*p+o)),d=-u*u+p*(p+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(Zl).addScaledVector(Ba,p),d}intersectSphere(e,t){oi.subVectors(e.center,this.origin);let i=oi.dot(this.direction),r=oi.dot(oi)-i*i,s=e.radius*e.radius;if(r>s)return null;let a=Math.sqrt(s-r),o=i-a,c=i+a;return c<0?null:o<0?this.at(c,t):this.at(o,t)}intersectsSphere(e){return!(e.radius<0)&&this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){let i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0?!0:e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,r,s,a,o,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,p=this.origin;return l>=0?(i=(e.min.x-p.x)*l,r=(e.max.x-p.x)*l):(i=(e.max.x-p.x)*l,r=(e.min.x-p.x)*l),h>=0?(s=(e.min.y-p.y)*h,a=(e.max.y-p.y)*h):(s=(e.max.y-p.y)*h,a=(e.min.y-p.y)*h),i>a||s>r?null:((s>i||isNaN(i))&&(i=s),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-p.z)*u,c=(e.max.z-p.z)*u):(o=(e.max.z-p.z)*u,c=(e.min.z-p.z)*u),i>c||o>r?null:((o>i||i!=i)&&(i=o),(c<r||r!=r)&&(r=c),r<0?null:this.at(i>=0?i:r,t)))}intersectsBox(e){return this.intersectBox(e,oi)!==null}intersectTriangle(e,t,i,r,s){Jl.subVectors(t,e),za.subVectors(i,e),Kl.crossVectors(Jl,za);let a,o=this.direction.dot(Kl);if(o>0){if(r)return null;a=1}else{if(!(o<0))return null;a=-1,o=-o}Ai.subVectors(this.origin,e);let c=a*this.direction.dot(za.crossVectors(Ai,za));if(c<0)return null;let l=a*this.direction.dot(Jl.cross(Ai));if(l<0||c+l>o)return null;let h=-a*Ai.dot(Kl);return h<0?null:this.at(h/o,s)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},un=class extends ui{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Me(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ln,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},ju=new Be,Ji=new Li,ka=new xn,qu=new A,Ga=new A,Va=new A,Ha=new A,$l=new A,Wa=new A,Yu=new A,Xa=new A,Tt=class extends Gt{constructor(e=new rt,t=new un){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let i=e[t[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,s=i.length;r<s;r++){let a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){let i=this.geometry,r=i.attributes.position,s=i.morphAttributes.position,a=i.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(s&&o){Wa.set(0,0,0);for(let c=0,l=s.length;c<l;c++){let h=o[c],u=s[c];h!==0&&($l.fromBufferAttribute(u,e),a?Wa.addScaledVector($l,h):Wa.addScaledVector($l.sub(t),h))}t.add(Wa)}return t}raycast(e,t){let i=this.geometry,r=this.material,s=this.matrixWorld;if(r!==void 0){if(i.boundingSphere===null&&i.computeBoundingSphere(),ka.copy(i.boundingSphere),ka.applyMatrix4(s),Ji.copy(e.ray).recast(e.near),ka.containsPoint(Ji.origin)===!1&&(Ji.intersectSphere(ka,qu)===null||Ji.origin.distanceToSquared(qu)>(e.far-e.near)**2))return;ju.copy(s).invert(),Ji.copy(e.ray).applyMatrix4(ju),i.boundingBox!==null&&Ji.intersectsBox(i.boundingBox)===!1||this._computeIntersections(e,t,Ji)}}_computeIntersections(e,t,i){let r,s=this.geometry,a=this.material,o=s.index,c=s.attributes.position,l=s.attributes.uv,h=s.attributes.uv1,u=s.attributes.normal,p=s.groups,d=s.drawRange;if(o!==null)if(Array.isArray(a))for(let m=0,f=p.length;m<f;m++){let _=p[m],g=a[_.materialIndex];for(let v=Math.max(_.start,d.start),x=Math.min(o.count,Math.min(_.start+_.count,d.start+d.count));v<x;v+=3)r=ja(this,g,e,i,l,h,u,o.getX(v),o.getX(v+1),o.getX(v+2)),r&&(r.faceIndex=Math.floor(v/3),r.face.materialIndex=_.materialIndex,t.push(r))}else for(let m=Math.max(0,d.start),f=Math.min(o.count,d.start+d.count);m<f;m+=3)r=ja(this,a,e,i,l,h,u,o.getX(m),o.getX(m+1),o.getX(m+2)),r&&(r.faceIndex=Math.floor(m/3),t.push(r));else if(c!==void 0)if(Array.isArray(a))for(let m=0,f=p.length;m<f;m++){let _=p[m],g=a[_.materialIndex];for(let v=Math.max(_.start,d.start),x=Math.min(c.count,Math.min(_.start+_.count,d.start+d.count));v<x;v+=3)r=ja(this,g,e,i,l,h,u,v,v+1,v+2),r&&(r.faceIndex=Math.floor(v/3),r.face.materialIndex=_.materialIndex,t.push(r))}else for(let m=Math.max(0,d.start),f=Math.min(c.count,d.start+d.count);m<f;m+=3)r=ja(this,a,e,i,l,h,u,m,m+1,m+2),r&&(r.faceIndex=Math.floor(m/3),t.push(r))}};function ja(n,e,t,i,r,s,a,o,c,l){n.getVertexPosition(o,Ga),n.getVertexPosition(c,Va),n.getVertexPosition(l,Ha);let h=(function(u,p,d,m,f,_,g,v){let x;if(x=p.side===1?m.intersectTriangle(g,_,f,!0,v):m.intersectTriangle(f,_,g,p.side===0,v),x===null)return null;Xa.copy(v),Xa.applyMatrix4(u.matrixWorld);let M=d.ray.origin.distanceTo(Xa);return M<d.near||M>d.far?null:{distance:M,point:Xa.clone(),object:u}})(n,e,t,i,Ga,Va,Ha,Yu);if(h){let u=new A;li.getBarycoord(Yu,Ga,Va,Ha,u),r&&(h.uv=li.getInterpolatedAttribute(r,o,c,l,u,new he)),s&&(h.uv1=li.getInterpolatedAttribute(s,o,c,l,u,new he)),a&&(h.normal=li.getInterpolatedAttribute(a,o,c,l,u,new A),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let p={a:o,b:c,c:l,normal:new A,materialIndex:0};li.getNormal(Ga,Va,Ha,p.normal),h.face=p,h.barycoord=u}return h}var rv=new it,sv=new it,av=new it,ov=new it,lv=new Be,cv=new A,hv=new xn,uv=new Be,dv=new Li;var di=class extends $t{constructor(e=null,t=1,i=1,r,s,a,o,c,l=1003,h=1003,u,p){super(null,a,o,c,l,h,r,s,u,p),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},pv=new Be,fv=new Be;var zs=class extends Qt{constructor(e,t,i,r=1){super(e,t,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Dr=new Be,Zu=new Be,qa=[],Ju=new yn,Hf=new Be,Es=new Tt,ws=new xn,tr=class extends Tt{constructor(e,t,i){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new zs(new Float32Array(16*i),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let r=0;r<i;r++)this.setMatrixAt(r,Hf)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new yn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,Dr),Ju.copy(e.boundingBox).applyMatrix4(Dr),this.boundingBox.union(Ju)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new xn),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,Dr),ws.copy(e.boundingSphere).applyMatrix4(Dr),this.boundingSphere.union(ws)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,3*e)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,16*e)}getMorphAt(e,t){let i=t.morphTargetInfluences,r=this.morphTexture.source.data.data,s=e*(i.length+1)+1;for(let a=0;a<i.length;a++)i[a]=r[s+a]}raycast(e,t){let i=this.matrixWorld,r=this.count;if(Es.geometry=this.geometry,Es.material=this.material,Es.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ws.copy(this.boundingSphere),ws.applyMatrix4(i),e.ray.intersectsSphere(ws)!==!1))for(let s=0;s<r;s++){this.getMatrixAt(s,Dr),Zu.multiplyMatrices(i,Dr),Es.matrixWorld=Zu,Es.raycast(e,qa);for(let a=0,o=qa.length;a<o;a++){let c=qa[a];c.instanceId=s,c.object=this,t.push(c)}qa.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new zs(new Float32Array(3*this.instanceMatrix.count).fill(1),3)),t.toArray(this.instanceColor.array,3*e),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,16*e),this}setMorphAt(e,t){let i=t.morphTargetInfluences,r=i.length+1;this.morphTexture===null&&(this.morphTexture=new di(new Float32Array(r*this.count),r,this.count,as,Sn));let s=this.morphTexture.source.data.data,a=0;for(let l=0;l<i.length;l++)a+=i[l];let o=this.geometry.morphTargetsRelative?1:1-a,c=r*e;return s[c]=o,s.set(i,c+1),this}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},Ql=new A,Wf=new A,Xf=new ke,Hn=class{constructor(e=new A(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,r){return this.normal.set(e,t,i),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){let r=Ql.subVectors(i,t).cross(Wf.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,i=!0){let r=e.delta(Ql),s=this.normal.dot(r);if(s===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/s;return i===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let i=t||Xf.getNormalMatrix(e),r=this.coplanarPoint(Ql).applyMatrix4(e),s=this.normal.applyMatrix3(i).normalize();return this.constant=-r.dot(s),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}},Ki=new xn,jf=new he(.5,.5),Ya=new A,pi=class{constructor(e=new Hn,t=new Hn,i=new Hn,r=new Hn,s=new Hn,a=new Hn){this.planes=[e,t,i,r,s,a]}set(e,t,i,r,s,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(i),o[3].copy(r),o[4].copy(s),o[5].copy(a),this}copy(e){let t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=2e3,i=!1){let r=this.planes,s=e.elements,a=s[0],o=s[1],c=s[2],l=s[3],h=s[4],u=s[5],p=s[6],d=s[7],m=s[8],f=s[9],_=s[10],g=s[11],v=s[12],x=s[13],M=s[14],b=s[15];if(r[0].setComponents(l-a,d-h,g-m,b-v).normalize(),r[1].setComponents(l+a,d+h,g+m,b+v).normalize(),r[2].setComponents(l+o,d+u,g+f,b+x).normalize(),r[3].setComponents(l-o,d-u,g-f,b-x).normalize(),i)r[4].setComponents(c,p,_,M).normalize(),r[5].setComponents(l-c,d-p,g-_,b-M).normalize();else if(r[4].setComponents(l-c,d-p,g-_,b-M).normalize(),t===hi)r[5].setComponents(l+c,d+p,g+_,b+M).normalize();else{if(t!==zr)throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);r[5].setComponents(c,p,_,M).normalize()}return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Ki.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Ki.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Ki)}intersectsSprite(e){Ki.center.set(0,0,0);let t=jf.distanceTo(e.center);return Ki.radius=.7071067811865476+t,Ki.applyMatrix4(e.matrixWorld),this.intersectsSphere(Ki)}intersectsSphere(e){let t=this.planes,i=e.center,r=-e.radius;for(let s=0;s<6;s++)if(t[s].distanceToPoint(i)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let i=0;i<6;i++){let r=t[i];if(Ya.x=r.normal.x>0?e.max.x:e.min.x,Ya.y=r.normal.y>0?e.max.y:e.min.y,Ya.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(Ya)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Ku=new Be,uo=class n{constructor(){this.coordinateSystem=hi,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,i=this._frustums;for(let r=0;r<t.length;r++){let s=t[r];Ku.multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse),i[r]===void 0&&(i[r]=new pi),i[r].setFromProjectionMatrix(Ku,s.coordinateSystem,s.reversedDepth)}return this._count=t.length,this}intersectsObject(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,i=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new pi),t[r].copy(i[r]);return this._count=e._count,this}clone(){return new n().copy(this)}};var dc=class{constructor(){this.index=0,this.pool=[],this.list=[]}push(e,t,i,r){let s=this.pool,a=this.list;this.index>=s.length&&s.push({start:-1,count:-1,z:-1,index:-1});let o=s[this.index];a.push(o),this.index++,o.start=e,o.count=t,o.z=i,o.index=r}reset(){this.list.length=0,this.index=0}},mv=new Be,gv=new Me(1,1,1),vv=new pi,_v=new uo,yv=new yn,xv=new xn,Mv=new A,Sv=new A,bv=new A,Tv=new dc,Ev=new Tt;var wv=new A,Av=new A,Cv=new Be,Rv=new Li,Pv=new xn,Iv=new A,Lv=new A;var Dv=new A,Nv=new A;var Xr=class extends ui{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Me(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},$u=new Be,pc=new Li,Za=new xn,Ja=new A,ks=class extends Gt{constructor(e=new rt,t=new Xr){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}raycast(e,t){let i=this.geometry,r=this.matrixWorld,s=e.params.Points.threshold,a=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),Za.copy(i.boundingSphere),Za.applyMatrix4(r),Za.radius+=s,e.ray.intersectsSphere(Za)===!1)return;$u.copy(r).invert(),pc.copy(e.ray).applyMatrix4($u);let o=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=o*o,l=i.index,h=i.attributes.position;if(l!==null)for(let u=Math.max(0,a.start),p=Math.min(l.count,a.start+a.count);u<p;u++){let d=l.getX(u);Ja.fromBufferAttribute(h,d),Qu(Ja,d,c,r,e,t,this)}else for(let u=Math.max(0,a.start),p=Math.min(h.count,a.start+a.count);u<p;u++)Ja.fromBufferAttribute(h,u),Qu(Ja,u,c,r,e,t,this)}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let i=e[t[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,s=i.length;r<s;r++){let a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function Qu(n,e,t,i,r,s,a){let o=pc.distanceSqToPoint(n);if(o<t){let c=new A;pc.closestPointToPoint(n,c),c.applyMatrix4(i);let l=r.ray.origin.distanceTo(c);if(l<r.near||l>r.far)return;s.push({distance:l,distanceToRay:Math.sqrt(o),point:c,index:e,face:null,faceIndex:null,barycoord:null,object:a})}}var Gs=class extends $t{constructor(e=[],t=301,i,r,s,a,o,c,l,h){super(e,t,i,r,s,a,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}};var fi=class extends $t{constructor(e,t,i=1014,r,s,a,o=1003,c=1003,l,h=1026,u=1){if(h!==zi&&h!==1027)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");super({width:e,height:t,depth:u},r,s,a,o,c,h,i,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Vr(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}},po=class extends fi{constructor(e,t=1014,i=301,r,s,a=1003,o=1003,c,l=1026){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,i,r,s,a,o,c,l),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Vs=class extends $t{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},nr=class n extends rt{constructor(e=1,t=1,i=1,r=1,s=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:r,heightSegments:s,depthSegments:a};let o=this;r=Math.floor(r),s=Math.floor(s),a=Math.floor(a);let c=[],l=[],h=[],u=[],p=0,d=0;function m(f,_,g,v,x,M,b,y,C,N,L){let D=M/C,z=b/N,B=M/2,Z=b/2,G=y/2,V=C+1,J=N+1,X=0,ae=0,ve=new A;for(let te=0;te<J;te++){let $=te*z-Z;for(let ie=0;ie<V;ie++){let Q=ie*D-B;ve[f]=Q*v,ve[_]=$*x,ve[g]=G,l.push(ve.x,ve.y,ve.z),ve[f]=0,ve[_]=0,ve[g]=y>0?1:-1,h.push(ve.x,ve.y,ve.z),u.push(ie/C),u.push(1-te/N),X+=1}}for(let te=0;te<N;te++)for(let $=0;$<C;$++){let ie=p+$+V*te,Q=p+$+V*(te+1),oe=p+($+1)+V*(te+1),le=p+($+1)+V*te;c.push(ie,Q,le),c.push(Q,oe,le),ae+=6}o.addGroup(d,ae,L),d+=ae,p+=X}m("z","y","x",-1,-1,i,t,e,a,s,0),m("z","y","x",1,-1,i,t,-e,a,s,1),m("x","z","y",1,1,e,i,t,r,a,2),m("x","z","y",1,-1,e,i,-t,r,a,3),m("x","y","z",1,-1,e,t,i,r,s,4),m("x","y","z",-1,-1,e,t,-i,r,s,5),this.setIndex(c),this.setAttribute("position",new Re(l,3)),this.setAttribute("normal",new Re(h,3)),this.setAttribute("uv",new Re(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},mi=class n extends rt{constructor(e=1,t=1,i=4,r=8,s=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:i,radialSegments:r,heightSegments:s},t=Math.max(0,t),i=Math.max(1,Math.floor(i)),r=Math.max(3,Math.floor(r)),s=Math.max(1,Math.floor(s));let a=[],o=[],c=[],l=[],h=t/2,u=Math.PI/2*e,p=t,d=2*u+p,m=2*i+s,f=r+1,_=new A,g=new A;for(let v=0;v<=m;v++){let x=0,M=0,b=0,y=0;if(v<=i){let L=v/i,D=L*Math.PI/2;M=-h-e*Math.cos(D),b=e*Math.sin(D),y=-e*Math.cos(D),x=L*u}else if(v<=i+s){let L=(v-i)/s;M=L*t-h,b=e,y=0,x=u+L*p}else{let L=(v-i-s)/i,D=L*Math.PI/2;M=h+e*Math.sin(D),b=e*Math.cos(D),y=e*Math.sin(D),x=u+p+L*u}let C=Math.max(0,Math.min(1,x/d)),N=0;v===0?N=.5/r:v===m&&(N=-.5/r);for(let L=0;L<=r;L++){let D=L/r,z=D*Math.PI*2,B=Math.sin(z),Z=Math.cos(z);g.x=-b*Z,g.y=M,g.z=b*B,o.push(g.x,g.y,g.z),_.set(-b*Z,y,b*B),_.normalize(),c.push(_.x,_.y,_.z),l.push(D+N,C)}if(v>0){let L=(v-1)*f;for(let D=0;D<r;D++){let z=L+D,B=L+D+1,Z=v*f+D,G=v*f+D+1;a.push(z,B,Z),a.push(B,G,Z)}}}this.setIndex(a),this.setAttribute("position",new Re(o,3)),this.setAttribute("normal",new Re(c,3)),this.setAttribute("uv",new Re(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},jr=class n extends rt{constructor(e=1,t=32,i=0,r=2*Math.PI){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:i,thetaLength:r},t=Math.max(3,t);let s=[],a=[],o=[],c=[],l=new A,h=new he;a.push(0,0,0),o.push(0,0,1),c.push(.5,.5);for(let u=0,p=3;u<=t;u++,p+=3){let d=i+u/t*r;l.x=e*Math.cos(d),l.y=e*Math.sin(d),a.push(l.x,l.y,l.z),o.push(0,0,1),h.x=(a[p]/e+1)/2,h.y=(a[p+1]/e+1)/2,c.push(h.x,h.y)}for(let u=1;u<=t;u++)s.push(u,u+1,0);this.setIndex(s),this.setAttribute("position",new Re(a,3)),this.setAttribute("normal",new Re(o,3)),this.setAttribute("uv",new Re(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Vt=class n extends rt{constructor(e=1,t=1,i=1,r=32,s=1,a=!1,o=0,c=2*Math.PI){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:r,heightSegments:s,openEnded:a,thetaStart:o,thetaLength:c};let l=this;r=Math.floor(r),s=Math.floor(s);let h=[],u=[],p=[],d=[],m=0,f=[],_=i/2,g=0;function v(x){let M=m,b=new he,y=new A,C=0,N=x===!0?e:t,L=x===!0?1:-1;for(let z=1;z<=r;z++)u.push(0,_*L,0),p.push(0,L,0),d.push(.5,.5),m++;let D=m;for(let z=0;z<=r;z++){let B=z/r*c+o,Z=Math.cos(B),G=Math.sin(B);y.x=N*G,y.y=_*L,y.z=N*Z,u.push(y.x,y.y,y.z),p.push(0,L,0),b.x=.5*Z+.5,b.y=.5*G*L+.5,d.push(b.x,b.y),m++}for(let z=0;z<r;z++){let B=M+z,Z=D+z;x===!0?h.push(Z,Z+1,B):h.push(Z+1,Z,B),C+=3}l.addGroup(g,C,x===!0?1:2),g+=C}(function(){let x=new A,M=new A,b=0,y=(t-e)/i;for(let C=0;C<=s;C++){let N=[],L=C/s,D=L*(t-e)+e;for(let z=0;z<=r;z++){let B=z/r,Z=B*c+o,G=Math.sin(Z),V=Math.cos(Z);M.x=D*G,M.y=-L*i+_,M.z=D*V,u.push(M.x,M.y,M.z),x.set(G,y,V).normalize(),p.push(x.x,x.y,x.z),d.push(B,1-L),N.push(m++)}f.push(N)}for(let C=0;C<r;C++)for(let N=0;N<s;N++){let L=f[N][C],D=f[N+1][C],z=f[N+1][C+1],B=f[N][C+1];(e>0||N!==0)&&(h.push(L,D,B),b+=3),(t>0||N!==s-1)&&(h.push(D,z,B),b+=3)}l.addGroup(g,b,0),g+=b})(),a===!1&&(e>0&&v(!0),t>0&&v(!1)),this.setIndex(h),this.setAttribute("position",new Re(u,3)),this.setAttribute("normal",new Re(p,3)),this.setAttribute("uv",new Re(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Mn=class n extends Vt{constructor(e=1,t=1,i=32,r=1,s=!1,a=0,o=2*Math.PI){super(0,e,t,i,r,s,a,o),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:i,heightSegments:r,openEnded:s,thetaStart:a,thetaLength:o}}static fromJSON(e){return new n(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Di=class n extends rt{constructor(e=[],t=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:i,detail:r};let s=[],a=[];function o(d,m,f,_){let g=_+1,v=[];for(let x=0;x<=g;x++){v[x]=[];let M=d.clone().lerp(f,x/g),b=m.clone().lerp(f,x/g),y=g-x;for(let C=0;C<=y;C++)v[x][C]=C===0&&x===g?M:M.clone().lerp(b,C/y)}for(let x=0;x<g;x++)for(let M=0;M<2*(g-x)-1;M++){let b=Math.floor(M/2);M%2==0?(c(v[x][b+1]),c(v[x+1][b]),c(v[x][b])):(c(v[x][b+1]),c(v[x+1][b+1]),c(v[x+1][b]))}}function c(d){s.push(d.x,d.y,d.z)}function l(d,m){let f=3*d;m.x=e[f+0],m.y=e[f+1],m.z=e[f+2]}function h(d,m,f,_){_<0&&d.x===1&&(a[m]=d.x-1),f.x===0&&f.z===0&&(a[m]=_/2/Math.PI+.5)}function u(d){return Math.atan2(d.z,-d.x)}function p(d){return Math.atan2(-d.y,Math.sqrt(d.x*d.x+d.z*d.z))}(function(d){let m=new A,f=new A,_=new A;for(let g=0;g<t.length;g+=3)l(t[g+0],m),l(t[g+1],f),l(t[g+2],_),o(m,f,_,d)})(r),(function(d){let m=new A;for(let f=0;f<s.length;f+=3)m.x=s[f+0],m.y=s[f+1],m.z=s[f+2],m.normalize().multiplyScalar(d),s[f+0]=m.x,s[f+1]=m.y,s[f+2]=m.z})(i),(function(){let d=new A;for(let m=0;m<s.length;m+=3){d.x=s[m+0],d.y=s[m+1],d.z=s[m+2];let f=u(d)/2/Math.PI+.5,_=p(d)/Math.PI+.5;a.push(f,1-_)}(function(){let m=new A,f=new A,_=new A,g=new A,v=new he,x=new he,M=new he;for(let b=0,y=0;b<s.length;b+=9,y+=6){m.set(s[b+0],s[b+1],s[b+2]),f.set(s[b+3],s[b+4],s[b+5]),_.set(s[b+6],s[b+7],s[b+8]),v.set(a[y+0],a[y+1]),x.set(a[y+2],a[y+3]),M.set(a[y+4],a[y+5]),g.copy(m).add(f).add(_).divideScalar(3);let C=u(g);h(v,y+0,m,C),h(x,y+2,f,C),h(M,y+4,_,C)}})(),(function(){for(let m=0;m<a.length;m+=6){let f=a[m+0],_=a[m+2],g=a[m+4],v=Math.max(f,_,g),x=Math.min(f,_,g);v>.9&&x<.1&&(f<.2&&(a[m+0]+=1),_<.2&&(a[m+2]+=1),g<.2&&(a[m+4]+=1))}})()})(),this.setAttribute("position",new Re(s,3)),this.setAttribute("normal",new Re(s.slice(),3)),this.setAttribute("uv",new Re(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals()}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.vertices,e.indices,e.radius,e.detail)}},ir=class n extends Di{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2,r=1/i;super([-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-r,-i,0,-r,i,0,r,-i,0,r,i,-r,-i,0,-r,i,0,r,-i,0,r,i,0,-i,0,-r,i,0,-r,-i,0,r,i,0,r],[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9],e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},Ka=new A,$a=new A,ec=new A,Qa=new li,fo=class extends rt{constructor(e=null,t=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:e,thresholdAngle:t},e!==null){let r=Math.pow(10,4),s=Math.cos(Fr*t),a=e.getIndex(),o=e.getAttribute("position"),c=a?a.count:o.count,l=[0,0,0],h=["a","b","c"],u=new Array(3),p={},d=[];for(let m=0;m<c;m+=3){a?(l[0]=a.getX(m),l[1]=a.getX(m+1),l[2]=a.getX(m+2)):(l[0]=m,l[1]=m+1,l[2]=m+2);let{a:f,b:_,c:g}=Qa;if(f.fromBufferAttribute(o,l[0]),_.fromBufferAttribute(o,l[1]),g.fromBufferAttribute(o,l[2]),Qa.getNormal(ec),u[0]=`${Math.round(f.x*r)},${Math.round(f.y*r)},${Math.round(f.z*r)}`,u[1]=`${Math.round(_.x*r)},${Math.round(_.y*r)},${Math.round(_.z*r)}`,u[2]=`${Math.round(g.x*r)},${Math.round(g.y*r)},${Math.round(g.z*r)}`,u[0]!==u[1]&&u[1]!==u[2]&&u[2]!==u[0])for(let v=0;v<3;v++){let x=(v+1)%3,M=u[v],b=u[x],y=Qa[h[v]],C=Qa[h[x]],N=`${M}_${b}`,L=`${b}_${M}`;L in p&&p[L]?(ec.dot(p[L].normal)<=s&&(d.push(y.x,y.y,y.z),d.push(C.x,C.y,C.z)),p[L]=null):N in p||(p[N]={index0:l[v],index1:l[x],normal:ec.clone()})}}for(let m in p)if(p[m]){let{index0:f,index1:_}=p[m];Ka.fromBufferAttribute(o,f),$a.fromBufferAttribute(o,_),d.push(Ka.x,Ka.y,Ka.z),d.push($a.x,$a.y,$a.z)}this.setAttribute("position",new Re(d,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}},dn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Ie("Curve: .getPoint() not implemented.")}getPointAt(e,t){let i=this.getUtoTmapping(e);return this.getPoint(i,t)}getPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return t}getSpacedPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPointAt(i/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],i,r=this.getPoint(0),s=0;t.push(0);for(let a=1;a<=e;a++)i=this.getPoint(a/e),s+=i.distanceTo(r),t.push(s),r=i;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let i=this.getLengths(),r=0,s=i.length,a;a=t||e*i[s-1];let o,c=0,l=s-1;for(;c<=l;)if(r=Math.floor(c+(l-c)/2),o=i[r]-a,o<0)c=r+1;else{if(!(o>0)){l=r;break}l=r-1}if(r=l,i[r]===a)return r/(s-1);let h=i[r];return(r+(a-h)/(i[r+1]-h))/(s-1)}getTangent(e,t){let r=e-1e-4,s=e+1e-4;r<0&&(r=0),s>1&&(s=1);let a=this.getPoint(r),o=this.getPoint(s),c=t||(a.isVector2?new he:new A);return c.copy(o).sub(a).normalize(),c}getTangentAt(e,t){let i=this.getUtoTmapping(e);return this.getTangent(i,t)}computeFrenetFrames(e,t=!1){let i=new A,r=[],s=[],a=[],o=new A,c=new Be;for(let d=0;d<=e;d++){let m=d/e;r[d]=this.getTangentAt(m,new A)}s[0]=new A,a[0]=new A;let l=Number.MAX_VALUE,h=Math.abs(r[0].x),u=Math.abs(r[0].y),p=Math.abs(r[0].z);h<=l&&(l=h,i.set(1,0,0)),u<=l&&(l=u,i.set(0,1,0)),p<=l&&i.set(0,0,1),o.crossVectors(r[0],i).normalize(),s[0].crossVectors(r[0],o),a[0].crossVectors(r[0],s[0]);for(let d=1;d<=e;d++){if(s[d]=s[d-1].clone(),a[d]=a[d-1].clone(),o.crossVectors(r[d-1],r[d]),o.length()>Number.EPSILON){o.normalize();let m=Math.acos(He(r[d-1].dot(r[d]),-1,1));s[d].applyMatrix4(c.makeRotationAxis(o,m))}a[d].crossVectors(r[d],s[d])}if(t===!0){let d=Math.acos(He(s[0].dot(s[e]),-1,1));d/=e,r[0].dot(o.crossVectors(s[0],s[e]))>0&&(d=-d);for(let m=1;m<=e;m++)s[m].applyMatrix4(c.makeRotationAxis(r[m],d*m)),a[m].crossVectors(r[m],s[m])}return{tangents:r,normals:s,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}},qr=class extends dn{constructor(e=0,t=0,i=1,r=1,s=0,a=2*Math.PI,o=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=i,this.yRadius=r,this.aStartAngle=s,this.aEndAngle=a,this.aClockwise=o,this.aRotation=c}getPoint(e,t=new he){let i=t,r=2*Math.PI,s=this.aEndAngle-this.aStartAngle,a=Math.abs(s)<Number.EPSILON;for(;s<0;)s+=r;for(;s>r;)s-=r;s<Number.EPSILON&&(s=a?0:r),this.aClockwise!==!0||a||(s===r?s=-r:s-=r);let o=this.aStartAngle+e*s,c=this.aX+this.xRadius*Math.cos(o),l=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),p=c-this.aX,d=l-this.aY;c=p*h-d*u+this.aX,l=p*u+d*h+this.aY}return i.set(c,l)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},mo=class extends qr{constructor(e,t,i,r,s,a){super(e,t,i,i,r,s,a),this.isArcCurve=!0,this.type="ArcCurve"}};function Th(){let n=0,e=0,t=0,i=0;function r(s,a,o,c){n=s,e=o,t=-3*s+3*a-2*o-c,i=2*s-2*a+o+c}return{initCatmullRom:function(s,a,o,c,l){r(a,o,l*(o-s),l*(c-a))},initNonuniformCatmullRom:function(s,a,o,c,l,h,u){let p=(a-s)/l-(o-s)/(l+h)+(o-a)/h,d=(o-a)/h-(c-a)/(h+u)+(c-o)/u;p*=h,d*=h,r(a,o,p,d)},calc:function(s){let a=s*s;return n+e*s+t*a+i*(a*s)}}}var ed=new A,td=new A,tc=new Th,nc=new Th,ic=new Th,Yr=class extends dn{constructor(e=[],t=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=i,this.tension=r}getPoint(e,t=new A){let i=t,r=this.points,s=r.length,a=(s-(this.closed?0:1))*e,o,c,l=Math.floor(a),h=a-l;this.closed?l+=l>0?0:(Math.floor(Math.abs(l)/s)+1)*s:h===0&&l===s-1&&(l=s-2,h=1),this.closed||l>0?o=r[(l-1)%s]:(td.subVectors(r[0],r[1]).add(r[0]),o=td);let u=r[l%s],p=r[(l+1)%s];if(this.closed||l+2<s?c=r[(l+2)%s]:(ed.subVectors(r[s-1],r[s-2]).add(r[s-1]),c=ed),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,m=Math.pow(o.distanceToSquared(u),d),f=Math.pow(u.distanceToSquared(p),d),_=Math.pow(p.distanceToSquared(c),d);f<1e-4&&(f=1),m<1e-4&&(m=f),_<1e-4&&(_=f),tc.initNonuniformCatmullRom(o.x,u.x,p.x,c.x,m,f,_),nc.initNonuniformCatmullRom(o.y,u.y,p.y,c.y,m,f,_),ic.initNonuniformCatmullRom(o.z,u.z,p.z,c.z,m,f,_)}else this.curveType==="catmullrom"&&(tc.initCatmullRom(o.x,u.x,p.x,c.x,this.tension),nc.initCatmullRom(o.y,u.y,p.y,c.y,this.tension),ic.initCatmullRom(o.z,u.z,p.z,c.z,this.tension));return i.set(tc.calc(h),nc.calc(h),ic.calc(h)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new A().fromArray(r))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function nd(n,e,t,i,r){let s=.5*(i-e),a=.5*(r-t),o=n*n;return(2*t-2*i+s+a)*(n*o)+(-3*t+3*i-2*s-a)*o+s*n+t}function Rs(n,e,t,i){return(function(r,s){let a=1-r;return a*a*s})(n,e)+(function(r,s){return 2*(1-r)*r*s})(n,t)+(function(r,s){return r*r*s})(n,i)}function Ps(n,e,t,i,r){return(function(s,a){let o=1-s;return o*o*o*a})(n,e)+(function(s,a){let o=1-s;return 3*o*o*s*a})(n,t)+(function(s,a){return 3*(1-s)*s*s*a})(n,i)+(function(s,a){return s*s*s*a})(n,r)}var Hs=class extends dn{constructor(e=new he,t=new he,i=new he,r=new he){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=i,this.v3=r}getPoint(e,t=new he){let i=t,r=this.v0,s=this.v1,a=this.v2,o=this.v3;return i.set(Ps(e,r.x,s.x,a.x,o.x),Ps(e,r.y,s.y,a.y,o.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},go=class extends dn{constructor(e=new A,t=new A,i=new A,r=new A){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=i,this.v3=r}getPoint(e,t=new A){let i=t,r=this.v0,s=this.v1,a=this.v2,o=this.v3;return i.set(Ps(e,r.x,s.x,a.x,o.x),Ps(e,r.y,s.y,a.y,o.y),Ps(e,r.z,s.z,a.z,o.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},Ws=class extends dn{constructor(e=new he,t=new he){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new he){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new he){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},vo=class extends dn{constructor(e=new A,t=new A){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new A){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new A){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Xs=class extends dn{constructor(e=new he,t=new he,i=new he){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new he){let i=t,r=this.v0,s=this.v1,a=this.v2;return i.set(Rs(e,r.x,s.x,a.x),Rs(e,r.y,s.y,a.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},js=class extends dn{constructor(e=new A,t=new A,i=new A){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new A){let i=t,r=this.v0,s=this.v1,a=this.v2;return i.set(Rs(e,r.x,s.x,a.x),Rs(e,r.y,s.y,a.y),Rs(e,r.z,s.z,a.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},qs=class extends dn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new he){let i=t,r=this.points,s=(r.length-1)*e,a=Math.floor(s),o=s-a,c=r[a===0?a:a-1],l=r[a],h=r[a>r.length-2?r.length-1:a+1],u=r[a>r.length-3?r.length-1:a+2];return i.set(nd(o,c.x,l.x,h.x,u.x),nd(o,c.y,l.y,h.y,u.y)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new he().fromArray(r))}return this}},_o=Object.freeze({__proto__:null,ArcCurve:mo,CatmullRomCurve3:Yr,CubicBezierCurve:Hs,CubicBezierCurve3:go,EllipseCurve:qr,LineCurve:Ws,LineCurve3:vo,QuadraticBezierCurve:Xs,QuadraticBezierCurve3:js,SplineCurve:qs}),yo=class extends dn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let i=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new _o[i](t,e))}return this}getPoint(e,t){let i=e*this.getLength(),r=this.getCurveLengths(),s=0;for(;s<r.length;){if(r[s]>=i){let a=r[s]-i,o=this.curves[s],c=o.getLength(),l=c===0?0:1-a/c;return o.getPointAt(l,t)}s++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let i=0,r=this.curves.length;i<r;i++)t+=this.curves[i].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],i;for(let r=0,s=this.curves;r<s.length;r++){let a=s[r],o=a.isEllipseCurve?2*e:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,c=a.getPoints(o);for(let l=0;l<c.length;l++){let h=c[l];i&&i.equals(h)||(t.push(h),i=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let r=e.curves[t];this.curves.push(r.clone())}return this.autoClose=e.autoClose,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,i=this.curves.length;t<i;t++){let r=this.curves[t];e.curves.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let r=e.curves[t];this.curves.push(new _o[r.type]().fromJSON(r))}return this}},Ys=class extends yo{constructor(e){super(),this.type="Path",this.currentPoint=new he,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,i=e.length;t<i;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let i=new Ws(this.currentPoint.clone(),new he(e,t));return this.curves.push(i),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,i,r){let s=new Xs(this.currentPoint.clone(),new he(e,t),new he(i,r));return this.curves.push(s),this.currentPoint.set(i,r),this}bezierCurveTo(e,t,i,r,s,a){let o=new Hs(this.currentPoint.clone(),new he(e,t),new he(i,r),new he(s,a));return this.curves.push(o),this.currentPoint.set(s,a),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),i=new qs(t);return this.curves.push(i),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,i,r,s,a){let o=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(e+o,t+c,i,r,s,a),this}absarc(e,t,i,r,s,a){return this.absellipse(e,t,i,i,r,s,a),this}ellipse(e,t,i,r,s,a,o,c){let l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+l,t+h,i,r,s,a,o,c),this}absellipse(e,t,i,r,s,a,o,c){let l=new qr(e,t,i,r,s,a,o,c);if(this.curves.length>0){let u=l.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(l);let h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Zs=class extends Ys{constructor(e){super(e),this.uuid=dr(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let i=0,r=this.holes.length;i<r;i++)t[i]=this.holes[i].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,i=e.holes.length;t<i;t++){let r=e.holes[t];this.holes.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,i=this.holes.length;t<i;t++){let r=this.holes[t];e.holes.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,i=e.holes.length;t<i;t++){let r=e.holes[t];this.holes.push(new Ys().fromJSON(r))}return this}};function qf(n,e,t=2){let i=e&&e.length,r=i?e[0]*t:n.length,s=id(n,0,r,t,!0),a=[];if(!s||s.next===s.prev)return a;let o,c,l;if(i&&(s=(function(h,u,p,d){let m=[];for(let f=0,_=u.length;f<_;f++){let g=id(h,u[f]*d,f<_-1?u[f+1]*d:h.length,d,!1);g===g.next&&(g.steiner=!0),m.push(tm(g))}m.sort($f);for(let f=0;f<m.length;f++)p=Qf(m[f],p);return p})(n,e,s,t)),n.length>80*t){o=n[0],c=n[1];let h=o,u=c;for(let p=t;p<r;p+=t){let d=n[p],m=n[p+1];d<o&&(o=d),m<c&&(c=m),d>h&&(h=d),m>u&&(u=m)}l=Math.max(h-o,u-c),l=l!==0?32767/l:0}return Js(s,a,t,o,c,l,0),a}function id(n,e,t,i,r){let s;if(r===(function(a,o,c,l){let h=0;for(let u=o,p=c-l;u<c;u+=l)h+=(a[p]-a[u])*(a[u+1]+a[p+1]),p=u;return h})(n,e,t,i)>0)for(let a=e;a<t;a+=i)s=rd(a/i|0,n[a],n[a+1],s);else for(let a=t-i;a>=e;a-=i)s=rd(a/i|0,n[a],n[a+1],s);return s&&Zr(s,s.next)&&($s(s),s=s.next),s}function rr(n,e){if(!n)return n;e||(e=n);let t,i=n;do if(t=!1,i.steiner||!Zr(i,i.next)&&mt(i.prev,i,i.next)!==0)i=i.next;else{if($s(i),i=e=i.prev,i===i.next)break;t=!0}while(t||i!==e);return e}function Js(n,e,t,i,r,s,a){if(!n)return;!a&&s&&(function(c,l,h,u){let p=c;do p.z===0&&(p.z=fc(p.x,p.y,l,h,u)),p.prevZ=p.prev,p.nextZ=p.next,p=p.next;while(p!==c);p.prevZ.nextZ=null,p.prevZ=null,(function(d){let m,f=1;do{let _,g=d;d=null;let v=null;for(m=0;g;){m++;let x=g,M=0;for(let y=0;y<f&&(M++,x=x.nextZ,x);y++);let b=f;for(;M>0||b>0&&x;)M!==0&&(b===0||!x||g.z<=x.z)?(_=g,g=g.nextZ,M--):(_=x,x=x.nextZ,b--),v?v.nextZ=_:d=_,_.prevZ=v,v=_;g=x}v.nextZ=null,f*=2}while(m>1)})(p)})(n,i,r,s);let o=n;for(;n.prev!==n.next;){let c=n.prev,l=n.next;if(s?Zf(n,i,r,s):Yf(n))e.push(c.i,n.i,l.i),$s(n),n=l.next,o=l.next;else if((n=l)===o){a?a===1?Js(n=Jf(rr(n),e),e,t,i,r,s,2):a===2&&Kf(n,e,t,i,r,s):Js(rr(n),e,t,i,r,s,1);break}}}function Yf(n){let e=n.prev,t=n,i=n.next;if(mt(e,t,i)>=0)return!1;let r=e.x,s=t.x,a=i.x,o=e.y,c=t.y,l=i.y,h=Math.min(r,s,a),u=Math.min(o,c,l),p=Math.max(r,s,a),d=Math.max(o,c,l),m=i.next;for(;m!==e;){if(m.x>=h&&m.x<=p&&m.y>=u&&m.y<=d&&As(r,o,s,c,a,l,m.x,m.y)&&mt(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function Zf(n,e,t,i){let r=n.prev,s=n,a=n.next;if(mt(r,s,a)>=0)return!1;let o=r.x,c=s.x,l=a.x,h=r.y,u=s.y,p=a.y,d=Math.min(o,c,l),m=Math.min(h,u,p),f=Math.max(o,c,l),_=Math.max(h,u,p),g=fc(d,m,e,t,i),v=fc(f,_,e,t,i),x=n.prevZ,M=n.nextZ;for(;x&&x.z>=g&&M&&M.z<=v;){if(x.x>=d&&x.x<=f&&x.y>=m&&x.y<=_&&x!==r&&x!==a&&As(o,h,c,u,l,p,x.x,x.y)&&mt(x.prev,x,x.next)>=0||(x=x.prevZ,M.x>=d&&M.x<=f&&M.y>=m&&M.y<=_&&M!==r&&M!==a&&As(o,h,c,u,l,p,M.x,M.y)&&mt(M.prev,M,M.next)>=0))return!1;M=M.nextZ}for(;x&&x.z>=g;){if(x.x>=d&&x.x<=f&&x.y>=m&&x.y<=_&&x!==r&&x!==a&&As(o,h,c,u,l,p,x.x,x.y)&&mt(x.prev,x,x.next)>=0)return!1;x=x.prevZ}for(;M&&M.z<=v;){if(M.x>=d&&M.x<=f&&M.y>=m&&M.y<=_&&M!==r&&M!==a&&As(o,h,c,u,l,p,M.x,M.y)&&mt(M.prev,M,M.next)>=0)return!1;M=M.nextZ}return!0}function Jf(n,e){let t=n;do{let i=t.prev,r=t.next.next;!Zr(i,r)&&np(i,t,t.next,r)&&Ks(i,r)&&Ks(r,i)&&(e.push(i.i,t.i,r.i),$s(t),$s(t.next),t=n=r),t=t.next}while(t!==n);return rr(t)}function Kf(n,e,t,i,r,s){let a=n;do{let o=a.next.next;for(;o!==a.prev;){if(a.i!==o.i&&nm(a,o)){let c=ip(a,o);return a=rr(a,a.next),c=rr(c,c.next),Js(a,e,t,i,r,s,0),void Js(c,e,t,i,r,s,0)}o=o.next}a=a.next}while(a!==n)}function $f(n,e){let t=n.x-e.x;return t===0&&(t=n.y-e.y,t===0)&&(t=(n.next.y-n.y)/(n.next.x-n.x)-(e.next.y-e.y)/(e.next.x-e.x)),t}function Qf(n,e){let t=(function(r,s){let a=s,o=r.x,c=r.y,l,h=-1/0;if(Zr(r,a))return a;do{if(Zr(r,a.next))return a.next;if(c<=a.y&&c>=a.next.y&&a.next.y!==a.y){let f=a.x+(c-a.y)*(a.next.x-a.x)/(a.next.y-a.y);if(f<=o&&f>h&&(h=f,l=a.x<a.next.x?a:a.next,f===o))return l}a=a.next}while(a!==s);if(!l)return null;let u=l,p=l.x,d=l.y,m=1/0;a=l;do{if(o>=a.x&&a.x>=p&&o!==a.x&&tp(c<d?o:h,c,p,d,c<d?h:o,c,a.x,a.y)){let f=Math.abs(c-a.y)/(o-a.x);Ks(a,r)&&(f<m||f===m&&(a.x>l.x||a.x===l.x&&em(l,a)))&&(l=a,m=f)}a=a.next}while(a!==u);return l})(n,e);if(!t)return e;let i=ip(t,n);return rr(i,i.next),rr(t,t.next)}function em(n,e){return mt(n.prev,n,e.prev)<0&&mt(e.next,n,n.next)<0}function fc(n,e,t,i,r){return(n=1431655765&((n=858993459&((n=252645135&((n=16711935&((n=(n-t)*r|0)|n<<8))|n<<4))|n<<2))|n<<1))|(e=1431655765&((e=858993459&((e=252645135&((e=16711935&((e=(e-i)*r|0)|e<<8))|e<<4))|e<<2))|e<<1))<<1}function tm(n){let e=n,t=n;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==n);return t}function tp(n,e,t,i,r,s,a,o){return(r-a)*(e-o)>=(n-a)*(s-o)&&(n-a)*(i-o)>=(t-a)*(e-o)&&(t-a)*(s-o)>=(r-a)*(i-o)}function As(n,e,t,i,r,s,a,o){return!(n===a&&e===o)&&tp(n,e,t,i,r,s,a,o)}function nm(n,e){return n.next.i!==e.i&&n.prev.i!==e.i&&!(function(t,i){let r=t;do{if(r.i!==t.i&&r.next.i!==t.i&&r.i!==i.i&&r.next.i!==i.i&&np(r,r.next,t,i))return!0;r=r.next}while(r!==t);return!1})(n,e)&&(Ks(n,e)&&Ks(e,n)&&(function(t,i){let r=t,s=!1,a=(t.x+i.x)/2,o=(t.y+i.y)/2;do r.y>o!=r.next.y>o&&r.next.y!==r.y&&a<(r.next.x-r.x)*(o-r.y)/(r.next.y-r.y)+r.x&&(s=!s),r=r.next;while(r!==t);return s})(n,e)&&(mt(n.prev,n,e.prev)||mt(n,e.prev,e))||Zr(n,e)&&mt(n.prev,n,n.next)>0&&mt(e.prev,e,e.next)>0)}function mt(n,e,t){return(e.y-n.y)*(t.x-e.x)-(e.x-n.x)*(t.y-e.y)}function Zr(n,e){return n.x===e.x&&n.y===e.y}function np(n,e,t,i){let r=to(mt(n,e,t)),s=to(mt(n,e,i)),a=to(mt(t,i,n)),o=to(mt(t,i,e));return r!==s&&a!==o||!(r!==0||!eo(n,t,e))||!(s!==0||!eo(n,i,e))||!(a!==0||!eo(t,n,i))||!(o!==0||!eo(t,e,i))}function eo(n,e,t){return e.x<=Math.max(n.x,t.x)&&e.x>=Math.min(n.x,t.x)&&e.y<=Math.max(n.y,t.y)&&e.y>=Math.min(n.y,t.y)}function to(n){return n>0?1:n<0?-1:0}function Ks(n,e){return mt(n.prev,n,n.next)<0?mt(n,e,n.next)>=0&&mt(n,n.prev,e)>=0:mt(n,e,n.prev)<0||mt(n,n.next,e)<0}function ip(n,e){let t=mc(n.i,n.x,n.y),i=mc(e.i,e.x,e.y),r=n.next,s=e.prev;return n.next=e,e.prev=n,t.next=r,r.prev=t,i.next=t,t.prev=i,s.next=i,i.prev=s,i}function rd(n,e,t,i){let r=mc(n,e,t);return i?(r.next=i.next,r.prev=i,i.next.prev=r,i.next=r):(r.prev=r,r.next=r),r}function $s(n){n.next.prev=n.prev,n.prev.next=n.next,n.prevZ&&(n.prevZ.nextZ=n.nextZ),n.nextZ&&(n.nextZ.prevZ=n.prevZ)}function mc(n,e,t){return{i:n,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}var gc=class{static triangulate(e,t,i=2){return qf(e,t,i)}},Wn=class n{static area(e){let t=e.length,i=0;for(let r=t-1,s=0;s<t;r=s++)i+=e[r].x*e[s].y-e[s].x*e[r].y;return .5*i}static isClockWise(e){return n.area(e)<0}static triangulateShape(e,t){let i=[],r=[],s=[];sd(e),ad(i,e);let a=e.length;t.forEach(sd);for(let c=0;c<t.length;c++)r.push(a),a+=t[c].length,ad(i,t[c]);let o=gc.triangulate(i,r);for(let c=0;c<o.length;c+=3)s.push(o.slice(c,c+3));return s}};function sd(n){let e=n.length;e>2&&n[e-1].equals(n[0])&&n.pop()}function ad(n,e){for(let t=0;t<e.length;t++)n.push(e[t].x),n.push(e[t].y)}var xo=class n extends rt{constructor(e=new Zs([new he(.5,.5),new he(-.5,.5),new he(-.5,-.5),new he(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let i=this,r=[],s=[];for(let o=0,c=e.length;o<c;o++)a(e[o]);function a(o){let c=[],l=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,u=t.depth!==void 0?t.depth:1,p=t.bevelEnabled===void 0||t.bevelEnabled,d=t.bevelThickness!==void 0?t.bevelThickness:.2,m=t.bevelSize!==void 0?t.bevelSize:d-.1,f=t.bevelOffset!==void 0?t.bevelOffset:0,_=t.bevelSegments!==void 0?t.bevelSegments:3,g=t.extrudePath,v=t.UVGenerator!==void 0?t.UVGenerator:im,x,M,b,y,C,N=!1;if(g){x=g.getSpacedPoints(h),N=!0,p=!1;let P=!!g.isCatmullRomCurve3&&g.closed;M=g.computeFrenetFrames(h,P),b=new A,y=new A,C=new A}p||(_=0,d=0,m=0,f=0);let L=o.extractPoints(l),D=L.shape,z=L.holes;if(!Wn.isClockWise(D)){D=D.reverse();for(let P=0,O=z.length;P<O;P++){let S=z[P];Wn.isClockWise(S)&&(z[P]=S.reverse())}}function B(P){let O=10000000000000001e-36,S=P[0];for(let F=1;F<=P.length;F++){let U=F%P.length,R=P[U],W=R.x-S.x,q=R.y-S.y,ee=W*W+q*q,de=Math.max(Math.abs(R.x),Math.abs(R.y),Math.abs(S.x),Math.abs(S.y));ee<=O*de*de?(P.splice(U,1),F--):S=R}}B(D),z.forEach(B);let Z=z.length,G=D;for(let P=0;P<Z;P++){let O=z[P];D=D.concat(O)}function V(P,O,S){return O||Le("ExtrudeGeometry: vec does not exist"),P.clone().addScaledVector(O,S)}let J=D.length;function X(P,O,S){let F,U,R,W=P.x-O.x,q=P.y-O.y,ee=S.x-P.x,de=S.y-P.y,be=W*W+q*q,Te=W*de-q*ee;if(Math.abs(Te)>Number.EPSILON){let _e=Math.sqrt(be),Ue=Math.sqrt(ee*ee+de*de),ce=O.x-q/_e,pe=O.y+W/_e,ue=((S.x-de/Ue-ce)*de-(S.y+ee/Ue-pe)*ee)/(W*de-q*ee);F=ce+W*ue-P.x,U=pe+q*ue-P.y;let xe=F*F+U*U;if(xe<=2)return new he(F,U);R=Math.sqrt(xe/2)}else{let _e=!1;W>Number.EPSILON?ee>Number.EPSILON&&(_e=!0):W<-Number.EPSILON?ee<-Number.EPSILON&&(_e=!0):Math.sign(q)===Math.sign(de)&&(_e=!0),_e?(F=-q,U=W,R=Math.sqrt(be)):(F=W,U=q,R=Math.sqrt(be/2))}return new he(F/R,U/R)}let ae=[];for(let P=0,O=G.length,S=O-1,F=P+1;P<O;P++,S++,F++)S===O&&(S=0),F===O&&(F=0),ae[P]=X(G[P],G[S],G[F]);let ve=[],te,$,ie=ae.concat();for(let P=0,O=Z;P<O;P++){let S=z[P];te=[];for(let F=0,U=S.length,R=U-1,W=F+1;F<U;F++,R++,W++)R===U&&(R=0),W===U&&(W=0),te[F]=X(S[F],S[R],S[W]);ve.push(te),ie=ie.concat(te)}if(_===0)$=Wn.triangulateShape(G,z);else{let P=[],O=[];for(let S=0;S<_;S++){let F=S/_,U=d*Math.cos(F*Math.PI/2),R=m*Math.sin(F*Math.PI/2)+f;for(let W=0,q=G.length;W<q;W++){let ee=V(G[W],ae[W],R);me(ee.x,ee.y,-U),F===0&&P.push(ee)}for(let W=0,q=Z;W<q;W++){let ee=z[W];te=ve[W];let de=[];for(let be=0,Te=ee.length;be<Te;be++){let _e=V(ee[be],te[be],R);me(_e.x,_e.y,-U),F===0&&de.push(_e)}F===0&&O.push(de)}}$=Wn.triangulateShape(P,O)}let Q=$.length,oe=m+f;for(let P=0;P<J;P++){let O=p?V(D[P],ie[P],oe):D[P];N?(y.copy(M.normals[0]).multiplyScalar(O.x),b.copy(M.binormals[0]).multiplyScalar(O.y),C.copy(x[0]).add(y).add(b),me(C.x,C.y,C.z)):me(O.x,O.y,0)}for(let P=1;P<=h;P++)for(let O=0;O<J;O++){let S=p?V(D[O],ie[O],oe):D[O];N?(y.copy(M.normals[P]).multiplyScalar(S.x),b.copy(M.binormals[P]).multiplyScalar(S.y),C.copy(x[P]).add(y).add(b),me(C.x,C.y,C.z)):me(S.x,S.y,u/h*P)}for(let P=_-1;P>=0;P--){let O=P/_,S=d*Math.cos(O*Math.PI/2),F=m*Math.sin(O*Math.PI/2)+f;for(let U=0,R=G.length;U<R;U++){let W=V(G[U],ae[U],F);me(W.x,W.y,u+S)}for(let U=0,R=z.length;U<R;U++){let W=z[U];te=ve[U];for(let q=0,ee=W.length;q<ee;q++){let de=V(W[q],te[q],F);N?me(de.x,de.y+x[h-1].y,x[h-1].x+S):me(de.x,de.y,u+S)}}}function le(P,O){let S=P.length;for(;--S>=0;){let F=S,U=S-1;U<0&&(U=P.length-1);for(let R=0,W=h+2*_;R<W;R++){let q=J*R,ee=J*(R+1);se(O+F+q,O+U+q,O+U+ee,O+F+ee)}}}function me(P,O,S){c.push(P),c.push(O),c.push(S)}function Pe(P,O,S){I(P),I(O),I(S);let F=r.length/3,U=v.generateTopUV(i,r,F-3,F-2,F-1);E(U[0]),E(U[1]),E(U[2])}function se(P,O,S,F){I(P),I(O),I(F),I(O),I(S),I(F);let U=r.length/3,R=v.generateSideWallUV(i,r,U-6,U-3,U-2,U-1);E(R[0]),E(R[1]),E(R[3]),E(R[1]),E(R[2]),E(R[3])}function I(P){r.push(c[3*P+0]),r.push(c[3*P+1]),r.push(c[3*P+2])}function E(P){s.push(P.x),s.push(P.y)}(function(){let P=r.length/3;if(p){let O=0,S=J*O;for(let F=0;F<Q;F++){let U=$[F];Pe(U[2]+S,U[1]+S,U[0]+S)}O=h+2*_,S=J*O;for(let F=0;F<Q;F++){let U=$[F];Pe(U[0]+S,U[1]+S,U[2]+S)}}else{for(let O=0;O<Q;O++){let S=$[O];Pe(S[2],S[1],S[0])}for(let O=0;O<Q;O++){let S=$[O];Pe(S[0]+J*h,S[1]+J*h,S[2]+J*h)}}i.addGroup(P,r.length/3-P,0)})(),(function(){let P=r.length/3,O=0;le(G,O),O+=G.length;for(let S=0,F=z.length;S<F;S++){let U=z[S];le(U,O),O+=U.length}i.addGroup(P,r.length/3-P,1)})()}this.setAttribute("position",new Re(r,3)),this.setAttribute("uv",new Re(s,2)),this.computeVertexNormals()}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return(function(t,i,r){if(r.shapes=[],Array.isArray(t))for(let s=0,a=t.length;s<a;s++){let o=t[s];r.shapes.push(o.uuid)}else r.shapes.push(t.uuid);return r.options=Object.assign({},i),i.extrudePath!==void 0&&(r.options.extrudePath=i.extrudePath.toJSON()),r})(this.parameters.shapes,this.parameters.options,e)}static fromJSON(e,t){let i=[];for(let s=0,a=e.shapes.length;s<a;s++){let o=t[e.shapes[s]];i.push(o)}let r=e.options.extrudePath;return r!==void 0&&(e.options.extrudePath=new _o[r.type]().fromJSON(r)),new n(i,e.options)}},im={generateTopUV:function(n,e,t,i,r){let s=e[3*t],a=e[3*t+1],o=e[3*i],c=e[3*i+1],l=e[3*r],h=e[3*r+1];return[new he(s,a),new he(o,c),new he(l,h)]},generateSideWallUV:function(n,e,t,i,r,s){let a=e[3*t],o=e[3*t+1],c=e[3*t+2],l=e[3*i],h=e[3*i+1],u=e[3*i+2],p=e[3*r],d=e[3*r+1],m=e[3*r+2],f=e[3*s],_=e[3*s+1],g=e[3*s+2];return Math.abs(o-h)<Math.abs(a-l)?[new he(a,1-c),new he(l,1-u),new he(p,1-m),new he(f,1-g)]:[new he(o,1-c),new he(h,1-u),new he(d,1-m),new he(_,1-g)]}},Ni=class n extends Di{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2;super([-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},Mo=class n extends rt{constructor(e=[new he(0,-.5),new he(.5,0),new he(0,.5)],t=12,i=0,r=2*Math.PI){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:i,phiLength:r},t=Math.floor(t),r=He(r,0,2*Math.PI);let s=[],a=[],o=[],c=[],l=[],h=1/t,u=new A,p=new he,d=new A,m=new A,f=new A,_=0,g=0;for(let v=0;v<=e.length-1;v++)switch(v){case 0:_=e[v+1].x-e[v].x,g=e[v+1].y-e[v].y,d.x=1*g,d.y=-_,d.z=0*g,f.copy(d),d.normalize(),c.push(d.x,d.y,d.z);break;case e.length-1:c.push(f.x,f.y,f.z);break;default:_=e[v+1].x-e[v].x,g=e[v+1].y-e[v].y,d.x=1*g,d.y=-_,d.z=0*g,m.copy(d),d.x+=f.x,d.y+=f.y,d.z+=f.z,d.normalize(),c.push(d.x,d.y,d.z),f.copy(m)}for(let v=0;v<=t;v++){let x=i+v*h*r,M=Math.sin(x),b=Math.cos(x);for(let y=0;y<=e.length-1;y++){u.x=e[y].x*M,u.y=e[y].y,u.z=e[y].x*b,a.push(u.x,u.y,u.z),p.x=v/t,p.y=y/(e.length-1),o.push(p.x,p.y);let C=c[3*y+0]*M,N=c[3*y+1],L=c[3*y+0]*b;l.push(C,N,L)}}for(let v=0;v<t;v++)for(let x=0;x<e.length-1;x++){let M=x+v*e.length,b=M,y=M+e.length,C=M+e.length+1,N=M+1;s.push(b,y,N),s.push(C,N,y)}this.setIndex(s),this.setAttribute("position",new Re(a,3)),this.setAttribute("uv",new Re(o,2)),this.setAttribute("normal",new Re(l,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.points,e.segments,e.phiStart,e.phiLength)}},Jr=class n extends Di{constructor(e=1,t=0){super([1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2],e,t),this.type="OctahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},gi=class n extends rt{constructor(e=1,t=1,i=1,r=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:r};let s=e/2,a=t/2,o=Math.floor(i),c=Math.floor(r),l=o+1,h=c+1,u=e/o,p=t/c,d=[],m=[],f=[],_=[];for(let g=0;g<h;g++){let v=g*p-a;for(let x=0;x<l;x++){let M=x*u-s;m.push(M,-v,0),f.push(0,0,1),_.push(x/o),_.push(1-g/c)}}for(let g=0;g<c;g++)for(let v=0;v<o;v++){let x=v+l*g,M=v+l*(g+1),b=v+1+l*(g+1),y=v+1+l*g;d.push(x,M,y),d.push(M,b,y)}this.setIndex(d),this.setAttribute("position",new Re(m,3)),this.setAttribute("normal",new Re(f,3)),this.setAttribute("uv",new Re(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.widthSegments,e.heightSegments)}},sr=class n extends rt{constructor(e=.5,t=1,i=32,r=1,s=0,a=2*Math.PI){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:i,phiSegments:r,thetaStart:s,thetaLength:a},i=Math.max(3,i);let o=[],c=[],l=[],h=[],u=e,p=(t-e)/(r=Math.max(1,r)),d=new A,m=new he;for(let f=0;f<=r;f++){for(let _=0;_<=i;_++){let g=s+_/i*a;d.x=u*Math.cos(g),d.y=u*Math.sin(g),c.push(d.x,d.y,d.z),l.push(0,0,1),m.x=(d.x/t+1)/2,m.y=(d.y/t+1)/2,h.push(m.x,m.y)}u+=p}for(let f=0;f<r;f++){let _=f*(i+1);for(let g=0;g<i;g++){let v=g+_,x=v,M=v+i+1,b=v+i+2,y=v+1;o.push(x,M,y),o.push(M,b,y)}}this.setIndex(o),this.setAttribute("position",new Re(c,3)),this.setAttribute("normal",new Re(l,3)),this.setAttribute("uv",new Re(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}},So=class n extends rt{constructor(e=new Zs([new he(0,.5),new he(-.5,-.5),new he(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};let i=[],r=[],s=[],a=[],o=0,c=0;if(Array.isArray(e)===!1)l(e);else for(let h=0;h<e.length;h++)l(e[h]),this.addGroup(o,c,h),o+=c,c=0;function l(h){let u=r.length/3,p=h.extractPoints(t),d=p.shape,m=p.holes;Wn.isClockWise(d)===!1&&(d=d.reverse());for(let _=0,g=m.length;_<g;_++){let v=m[_];Wn.isClockWise(v)===!0&&(m[_]=v.reverse())}let f=Wn.triangulateShape(d,m);for(let _=0,g=m.length;_<g;_++){let v=m[_];d=d.concat(v)}for(let _=0,g=d.length;_<g;_++){let v=d[_];r.push(v.x,v.y,0),s.push(0,0,1),a.push(v.x,v.y)}for(let _=0,g=f.length;_<g;_++){let v=f[_],x=v[0]+u,M=v[1]+u,b=v[2]+u;i.push(x,M,b),c+=3}}this.setIndex(i),this.setAttribute("position",new Re(r,3)),this.setAttribute("normal",new Re(s,3)),this.setAttribute("uv",new Re(a,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return(function(t,i){if(i.shapes=[],Array.isArray(t))for(let r=0,s=t.length;r<s;r++){let a=t[r];i.shapes.push(a.uuid)}else i.shapes.push(t.uuid);return i})(this.parameters.shapes,e)}static fromJSON(e,t){let i=[];for(let r=0,s=e.shapes.length;r<s;r++){let a=t[e.shapes[r]];i.push(a)}return new n(i,e.curveSegments)}},Ft=class n extends rt{constructor(e=1,t=32,i=16,r=0,s=2*Math.PI,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:r,phiLength:s,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));let c=Math.min(a+o,Math.PI),l=0,h=[],u=new A,p=new A,d=[],m=[],f=[],_=[];for(let g=0;g<=i;g++){let v=[],x=g/i,M=a+x*o,b=e*Math.cos(M),y=Math.sqrt(e*e-b*b),C=0;g===0&&a===0?C=.5/t:g===i&&c===Math.PI&&(C=-.5/t);for(let N=0;N<=t;N++){let L=N/t,D=r+L*s;u.x=-y*Math.cos(D),u.y=b,u.z=y*Math.sin(D),m.push(u.x,u.y,u.z),p.copy(u).normalize(),f.push(p.x,p.y,p.z),_.push(L+C,1-x),v.push(l++)}h.push(v)}for(let g=0;g<i;g++)for(let v=0;v<t;v++){let x=h[g][v+1],M=h[g][v],b=h[g+1][v],y=h[g+1][v+1];(g!==0||a>0)&&d.push(x,M,y),(g!==i-1||c<Math.PI)&&d.push(M,b,y)}this.setIndex(d),this.setAttribute("position",new Re(m,3)),this.setAttribute("normal",new Re(f,3)),this.setAttribute("uv",new Re(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}},bo=class n extends Di{constructor(e=1,t=0){super([1,1,1,-1,-1,1,-1,1,-1,1,-1,-1],[2,1,0,0,3,2,1,3,0,2,3,1],e,t),this.type="TetrahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},ar=class n extends rt{constructor(e=1,t=.4,i=12,r=48,s=2*Math.PI,a=0,o=2*Math.PI){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:i,tubularSegments:r,arc:s,thetaStart:a,thetaLength:o},i=Math.floor(i),r=Math.floor(r);let c=[],l=[],h=[],u=[],p=new A,d=new A,m=new A;for(let f=0;f<=i;f++){let _=a+f/i*o;for(let g=0;g<=r;g++){let v=g/r*s;d.x=(e+t*Math.cos(_))*Math.cos(v),d.y=(e+t*Math.cos(_))*Math.sin(v),d.z=t*Math.sin(_),l.push(d.x,d.y,d.z),p.x=e*Math.cos(v),p.y=e*Math.sin(v),m.subVectors(d,p).normalize(),h.push(m.x,m.y,m.z),u.push(g/r),u.push(f/i)}}for(let f=1;f<=i;f++)for(let _=1;_<=r;_++){let g=(r+1)*f+_-1,v=(r+1)*(f-1)+_-1,x=(r+1)*(f-1)+_,M=(r+1)*f+_;c.push(g,v,M),c.push(v,x,M)}this.setIndex(c),this.setAttribute("position",new Re(l,3)),this.setAttribute("normal",new Re(h,3)),this.setAttribute("uv",new Re(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc)}},To=class n extends rt{constructor(e=1,t=.4,i=64,r=8,s=2,a=3){super(),this.type="TorusKnotGeometry",this.parameters={radius:e,tube:t,tubularSegments:i,radialSegments:r,p:s,q:a},i=Math.floor(i),r=Math.floor(r);let o=[],c=[],l=[],h=[],u=new A,p=new A,d=new A,m=new A,f=new A,_=new A,g=new A;for(let x=0;x<=i;++x){let M=x/i*s*Math.PI*2;v(M,s,a,e,d),v(M+.01,s,a,e,m),_.subVectors(m,d),g.addVectors(m,d),f.crossVectors(_,g),g.crossVectors(f,_),f.normalize(),g.normalize();for(let b=0;b<=r;++b){let y=b/r*Math.PI*2,C=-t*Math.cos(y),N=t*Math.sin(y);u.x=d.x+(C*g.x+N*f.x),u.y=d.y+(C*g.y+N*f.y),u.z=d.z+(C*g.z+N*f.z),c.push(u.x,u.y,u.z),p.subVectors(u,d).normalize(),l.push(p.x,p.y,p.z),h.push(x/i),h.push(b/r)}}for(let x=1;x<=i;x++)for(let M=1;M<=r;M++){let b=(r+1)*(x-1)+(M-1),y=(r+1)*x+(M-1),C=(r+1)*x+M,N=(r+1)*(x-1)+M;o.push(b,y,N),o.push(y,C,N)}function v(x,M,b,y,C){let N=Math.cos(x),L=Math.sin(x),D=b/M*x,z=Math.cos(D);C.x=y*(2+z)*.5*N,C.y=y*(2+z)*L*.5,C.z=y*Math.sin(D)*.5}this.setIndex(o),this.setAttribute("position",new Re(c,3)),this.setAttribute("normal",new Re(l,3)),this.setAttribute("uv",new Re(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.tubularSegments,e.radialSegments,e.p,e.q)}},Kr=class n extends rt{constructor(e=new js(new A(-1,-1,0),new A(-1,1,0),new A(1,1,0)),t=64,i=1,r=8,s=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:i,radialSegments:r,closed:s};let a=e.computeFrenetFrames(t,s);this.tangents=a.tangents,this.normals=a.normals,this.binormals=a.binormals;let o=new A,c=new A,l=new he,h=new A,u=[],p=[],d=[],m=[];function f(_){h=e.getPointAt(_/t,h);let g=a.normals[_],v=a.binormals[_];for(let x=0;x<=r;x++){let M=x/r*Math.PI*2,b=Math.sin(M),y=-Math.cos(M);c.x=y*g.x+b*v.x,c.y=y*g.y+b*v.y,c.z=y*g.z+b*v.z,c.normalize(),p.push(c.x,c.y,c.z),o.x=h.x+i*c.x,o.y=h.y+i*c.y,o.z=h.z+i*c.z,u.push(o.x,o.y,o.z)}}(function(){for(let _=0;_<t;_++)f(_);f(s===!1?t:0),(function(){for(let _=0;_<=t;_++)for(let g=0;g<=r;g++)l.x=_/t,l.y=g/r,d.push(l.x,l.y)})(),(function(){for(let _=1;_<=t;_++)for(let g=1;g<=r;g++){let v=(r+1)*(_-1)+(g-1),x=(r+1)*_+(g-1),M=(r+1)*_+g,b=(r+1)*(_-1)+g;m.push(v,x,b),m.push(x,M,b)}})()})(),this.setIndex(m),this.setAttribute("position",new Re(u,3)),this.setAttribute("normal",new Re(p,3)),this.setAttribute("uv",new Re(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new n(new _o[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}},Eo=class extends rt{constructor(e=null){if(super(),this.type="WireframeGeometry",this.parameters={geometry:e},e!==null){let t=[],i=new Set,r=new A,s=new A;if(e.index!==null){let a=e.attributes.position,o=e.index,c=e.groups;c.length===0&&(c=[{start:0,count:o.count,materialIndex:0}]);for(let l=0,h=c.length;l<h;++l){let u=c[l],p=u.start;for(let d=p,m=p+u.count;d<m;d+=3)for(let f=0;f<3;f++){let _=o.getX(d+f),g=o.getX(d+(f+1)%3);r.fromBufferAttribute(a,_),s.fromBufferAttribute(a,g),od(r,s,i)===!0&&(t.push(r.x,r.y,r.z),t.push(s.x,s.y,s.z))}}}else{let a=e.attributes.position;for(let o=0,c=a.count/3;o<c;o++)for(let l=0;l<3;l++){let h=3*o+l,u=3*o+(l+1)%3;r.fromBufferAttribute(a,h),s.fromBufferAttribute(a,u),od(r,s,i)===!0&&(t.push(r.x,r.y,r.z),t.push(s.x,s.y,s.z))}}this.setAttribute("position",new Re(t,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}};function od(n,e,t){let i=`${n.x},${n.y},${n.z}-${e.x},${e.y},${e.z}`,r=`${e.x},${e.y},${e.z}-${n.x},${n.y},${n.z}`;return t.has(i)!==!0&&t.has(r)!==!0&&(t.add(i),t.add(r),!0)}var Uv=Object.freeze({__proto__:null,BoxGeometry:nr,CapsuleGeometry:mi,CircleGeometry:jr,ConeGeometry:Mn,CylinderGeometry:Vt,DodecahedronGeometry:ir,EdgesGeometry:fo,ExtrudeGeometry:xo,IcosahedronGeometry:Ni,LatheGeometry:Mo,OctahedronGeometry:Jr,PlaneGeometry:gi,PolyhedronGeometry:Di,RingGeometry:sr,ShapeGeometry:So,SphereGeometry:Ft,TetrahedronGeometry:bo,TorusGeometry:ar,TorusKnotGeometry:To,TubeGeometry:Kr,WireframeGeometry:Eo});function pr(n){let e={};for(let t in n){e[t]={};for(let i in n[t]){let r=n[t][i];if(ld(r))r.isRenderTargetTexture?(Ie("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=r.clone();else if(Array.isArray(r))if(ld(r[0])){let s=[];for(let a=0,o=r.length;a<o;a++)s[a]=r[a].clone();e[t][i]=s}else e[t][i]=r.slice();else e[t][i]=r}}return e}function jt(n){let e={};for(let t=0;t<n.length;t++){let i=pr(n[t]);for(let r in i)e[r]=i[r]}return e}function ld(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function Eh(n){let e=n.getRenderTarget();return e===null?n.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:Ze.workingColorSpace}var rp={clone:pr,merge:jt},pn=class extends ui{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,this.fragmentShader=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=pr(e.uniforms),this.uniformsGroups=(function(t){let i=[];for(let r=0;r<t.length;r++)i.push(t[r].clone());return i})(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let r in this.uniforms){let s=this.uniforms[r].value;s&&s.isTexture?t.uniforms[r]={type:"t",value:s.toJSON(e).uuid}:s&&s.isColor?t.uniforms[r]={type:"c",value:s.getHex()}:s&&s.isVector2?t.uniforms[r]={type:"v2",value:s.toArray()}:s&&s.isVector3?t.uniforms[r]={type:"v3",value:s.toArray()}:s&&s.isVector4?t.uniforms[r]={type:"v4",value:s.toArray()}:s&&s.isMatrix3?t.uniforms[r]={type:"m3",value:s.toArray()}:s&&s.isMatrix4?t.uniforms[r]={type:"m4",value:s.toArray()}:t.uniforms[r]={value:s}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let i={};for(let r in this.extensions)this.extensions[r]===!0&&(i[r]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let i in e.uniforms){let r=e.uniforms[i];switch(this.uniforms[i]={},r.type){case"t":this.uniforms[i].value=t[r.value]||null;break;case"c":this.uniforms[i].value=new Me().setHex(r.value);break;case"v2":this.uniforms[i].value=new he().fromArray(r.value);break;case"v3":this.uniforms[i].value=new A().fromArray(r.value);break;case"v4":this.uniforms[i].value=new it().fromArray(r.value);break;case"m3":this.uniforms[i].value=new ke().fromArray(r.value);break;case"m4":this.uniforms[i].value=new Be().fromArray(r.value);break;default:this.uniforms[i].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let i in e.extensions)this.extensions[i]=e.extensions[i];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},wo=class extends pn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},Ui=class extends ui{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Me(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Me(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new he(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ln,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},Qs=class extends Ui{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new he(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return He(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new Me(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new Me(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new Me(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessRange=[...e.iridescenceThicknessRange],this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}};var Ao=class extends ui{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=3200,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Co=class extends ui{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function no(n,e){return n&&n.constructor!==e?typeof e.BYTES_PER_ELEMENT=="number"?new e(n):Array.prototype.slice.call(n):n}var Fi=class{constructor(e,t,i,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,r=t[i],s=t[i-1];n:{e:{let a;t:{i:if(!(e<r)){for(let o=i+2;;){if(r===void 0){if(e<s)break i;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===o)break;if(s=r,r=t[++i],e<r)break e}a=t.length;break t}if(!(e>=s)){let o=t[1];e<o&&(i=2,s=o);for(let c=i-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===c)break;if(r=s,s=t[--i-1],e>=s)break e}a=i,i=0;break t}break n}for(;i<a;){let o=i+a>>>1;e<t[o]?a=o:i=o+1}if(r=t[i],s=t[i-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,s,r)}return this.interpolate_(i,s,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,r=this.valueSize,s=e*r;for(let a=0;a!==r;++a)t[a]=i[s+a];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Ro=class extends Fi{constructor(e,t,i,r){super(e,t,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:oc,endingEnd:oc}}intervalChanged_(e,t,i){let r=this.parameterPositions,s=e-2,a=e+1,o=r[s],c=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case lc:s=e,o=2*t-i;break;case cc:s=r.length-2,o=t+r[s]-r[s+1];break;default:s=e,o=i}if(c===void 0)switch(this.getSettings_().endingEnd){case lc:a=e,c=2*i-t;break;case cc:a=1,c=i+r[1]-r[0];break;default:a=e-1,c=t}let l=.5*(i-t),h=this.valueSize;this._weightPrev=l/(t-o),this._weightNext=l/(c-i),this._offsetPrev=s*h,this._offsetNext=a*h}interpolate_(e,t,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this._offsetPrev,u=this._offsetNext,p=this._weightPrev,d=this._weightNext,m=(i-t)/(r-t),f=m*m,_=f*m,g=-p*_+2*p*f-p*m,v=(1+p)*_+(-1.5-2*p)*f+(-.5+p)*m+1,x=(-1-d)*_+(1.5+d)*f+.5*m,M=d*_-d*f;for(let b=0;b!==o;++b)s[b]=g*a[h+b]+v*a[l+b]+x*a[c+b]+M*a[u+b];return s}},Po=class extends Fi{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=(i-t)/(r-t),u=1-h;for(let p=0;p!==o;++p)s[p]=a[l+p]*u+a[c+p]*h;return s}},Io=class extends Fi{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e){return this.copySampleValue_(e-1)}},Lo=class extends Fi{interpolate_(e,t,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this.inTangents,u=this.outTangents;if(!h||!u){let m=(i-t)/(r-t),f=1-m;for(let _=0;_!==o;++_)s[_]=a[l+_]*f+a[c+_]*m;return s}let p=2*o,d=e-1;for(let m=0;m!==o;++m){let f=a[l+m],_=a[c+m],g=d*p+2*m,v=u[g],x=u[g+1],M=e*p+2*m,b=h[M],y=h[M+1],C,N,L,D,z,B=(i-t)/(r-t);for(let Z=0;Z<8;Z++){C=B*B,N=C*B,L=1-B,D=L*L,z=D*L;let G=z*t+3*D*B*v+3*L*C*b+N*r-i;if(Math.abs(G)<1e-10)break;let V=3*D*(v-t)+6*L*B*(b-v)+3*C*(r-b);if(Math.abs(V)<1e-10)break;B-=G/V,B=Math.max(0,Math.min(1,B))}s[m]=z*f+3*D*B*x+3*L*C*y+N*_}return s}},cn=class{constructor(e,t,i,r){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=no(t,this.TimeBufferType),this.values=no(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:no(e.times,Array),values:no(e.values,Array)};let r=e.getInterpolation();r!==e.DefaultInterpolation&&(i.interpolation=r)}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new Io(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Po(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Ro(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Lo(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Is:t=this.InterpolantFactoryMethodDiscrete;break;case oo:t=this.InterpolantFactoryMethodLinear;break;case so:t=this.InterpolantFactoryMethodSmooth;break;case ac:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0){if(e===this.DefaultInterpolation)throw new Error(i);this.setInterpolation(this.DefaultInterpolation)}return Ie("KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Is;case this.InterpolantFactoryMethodLinear:return oo;case this.InterpolantFactoryMethodSmooth:return so;case this.InterpolantFactoryMethodBezier:return ac}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]*=e}return this}trim(e,t){let i=this.times,r=i.length,s=0,a=r-1;for(;s!==r&&i[s]<e;)++s;for(;a!==-1&&i[a]>t;)--a;if(++a,s!==0||a!==r){s>=a&&(a=Math.max(a,1),s=a-1);let o=this.getValueSize();this.times=i.slice(s,a),this.values=this.values.slice(s*o,a*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Le("KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,r=this.values,s=i.length;s===0&&(Le("KeyframeTrack: Track is empty.",this),e=!1);let a=null;for(let o=0;o!==s;o++){let c=i[o];if(typeof c=="number"&&isNaN(c)){Le("KeyframeTrack: Time is not a valid number.",this,o,c),e=!1;break}if(a!==null&&a>c){Le("KeyframeTrack: Out of order keys.",this,o,c,a),e=!1;break}a=c}if(r!==void 0&&Af(r))for(let o=0,c=r.length;o!==c;++o){let l=r[o];if(isNaN(l)){Le("KeyframeTrack: Value is not a valid number.",this,o,l),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===so,s=e.length-1,a=1;for(let o=1;o<s;++o){let c=!1,l=e[o];if(l!==e[o+1]&&(o!==1||l!==e[0]))if(r)c=!0;else{let h=o*i,u=h-i,p=h+i;for(let d=0;d!==i;++d){let m=t[h+d];if(m!==t[u+d]||m!==t[p+d]){c=!0;break}}}if(c){if(o!==a){e[a]=e[o];let h=o*i,u=a*i;for(let p=0;p!==i;++p)t[u+p]=t[h+p]}++a}}if(s>0){e[a]=e[s];for(let o=s*i,c=a*i,l=0;l!==i;++l)t[c+l]=t[o+l];++a}return a!==e.length?(this.times=e.slice(0,a),this.values=t.slice(0,a*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=new this.constructor(this.name,e,t);return i.createInterpolant=this.createInterpolant,i}};cn.prototype.ValueTypeName="",cn.prototype.TimeBufferType=Float32Array,cn.prototype.ValueBufferType=Float32Array,cn.prototype.DefaultInterpolation=oo;var Ri=class extends cn{constructor(e,t,i){super(e,t,i)}};Ri.prototype.ValueTypeName="bool",Ri.prototype.ValueBufferType=Array,Ri.prototype.DefaultInterpolation=Is,Ri.prototype.InterpolantFactoryMethodLinear=void 0,Ri.prototype.InterpolantFactoryMethodSmooth=void 0;var Do=class extends cn{constructor(e,t,i,r){super(e,t,i,r)}};Do.prototype.ValueTypeName="color";var No=class extends cn{constructor(e,t,i,r){super(e,t,i,r)}};No.prototype.ValueTypeName="number";var Uo=class extends Fi{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=(i-t)/(r-t),l=e*o;for(let h=l+o;l!==h;l+=4)en.slerpFlat(s,0,a,l-o,a,l,c);return s}},ea=class extends cn{constructor(e,t,i,r){super(e,t,i,r)}InterpolantFactoryMethodLinear(e){return new Uo(this.times,this.values,this.getValueSize(),e)}};ea.prototype.ValueTypeName="quaternion",ea.prototype.InterpolantFactoryMethodSmooth=void 0;var Pi=class extends cn{constructor(e,t,i){super(e,t,i)}};Pi.prototype.ValueTypeName="string",Pi.prototype.ValueBufferType=Array,Pi.prototype.DefaultInterpolation=Is,Pi.prototype.InterpolantFactoryMethodLinear=void 0,Pi.prototype.InterpolantFactoryMethodSmooth=void 0;var Fo=class extends cn{constructor(e,t,i,r){super(e,t,i,r)}};Fo.prototype.ValueTypeName="vector";var Oo=class{constructor(e,t,i){let r=this,s,a=!1,o=0,c=0,l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this._abortController=null,this.itemStart=function(h){c++,a===!1&&r.onStart!==void 0&&r.onStart(h,o,c),a=!0},this.itemEnd=function(h){o++,r.onProgress!==void 0&&r.onProgress(h,o,c),o===c&&(a=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(h){r.onError!==void 0&&r.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),s?s(h):h},this.setURLModifier=function(h){return s=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,p=l.length;u<p;u+=2){let d=l[u],m=l[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return m}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},sp=new Oo,Bo=class{constructor(e){this.manager=e!==void 0?e:sp,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let i=this;return new Promise(function(r,s){i.load(e,r,t,s)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}abort(){return this}};Bo.DEFAULT_MATERIAL_NAME="__DEFAULT";var ta=class extends Gt{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Me(e),this.intensity=t}dispose(){this.dispatchEvent({type:"dispose"})}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},or=class extends ta{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Gt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Me(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},rc=new Be,cd=new A,hd=new A,vc=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new he(512,512),this.mapType=fn,this.map=null,this.mapPass=null,this.matrix=new Be,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new pi,this._frameExtents=new he(1,1),this._viewportCount=1,this._viewports=[new it(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera,i=this.matrix;cd.setFromMatrixPosition(e.matrixWorld),t.position.copy(cd),hd.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(hd),t.updateMatrixWorld(),rc.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(rc,t.coordinateSystem,t.reversedDepth),t.coordinateSystem===zr||t.reversedDepth?i.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(rc)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),this.mapSize.x===512&&this.mapSize.y===512||(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},io=new A,ro=new en,Vn=new A,$r=class extends Gt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Be,this.projectionMatrix=new Be,this.projectionMatrixInverse=new Be,this.coordinateSystem=hi,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(io,ro,Vn),Vn.x===1&&Vn.y===1&&Vn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(io,ro,Vn.set(1,1,1)).invert()}updateWorldMatrix(e,t,i=!1){super.updateWorldMatrix(e,t,i),this.matrixWorld.decompose(io,ro,Vn),Vn.x===1&&Vn.y===1&&Vn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(io,ro,Vn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Ci=new A,ud=new he,dd=new he,kt=class extends $r{constructor(e=50,t=1,i=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=2*Gr*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(.5*Fr*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return 2*Gr*Math.atan(Math.tan(.5*Fr*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){Ci.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Ci.x,Ci.y).multiplyScalar(-e/Ci.z),Ci.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(Ci.x,Ci.y).multiplyScalar(-e/Ci.z)}getViewSize(e,t){return this.getViewBounds(e,ud,dd),t.subVectors(dd,ud)}setViewOffset(e,t,i,r,s,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(.5*Fr*this.fov)/this.zoom,i=2*t,r=this.aspect*i,s=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let c=a.fullWidth,l=a.fullHeight;s+=a.offsetX*r/c,t-=a.offsetY*i/l,r*=a.width/c,i*=a.height/l}let o=this.filmOffset;o!==0&&(s+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+r,t,t-i,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var Oi=class extends $r{constructor(e=-1,t=1,i=1,r=-1,s=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=r,this.near=s,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,r,s,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,r=(this.top+this.bottom)/2,s=i-e,a=i+e,o=r+t,c=r-t;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=l*this.view.offsetX,a=s+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(s,a,o,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},_c=class extends vc{constructor(){super(new Oi(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Bi=class extends ta{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Gt.DEFAULT_UP),this.updateMatrix(),this.target=new Gt,this.shadow=new _c}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}};var Fv=new Be,Ov=new Be,Bv=new Be;var Nr=-90,zo=class extends Gt{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new kt(Nr,1,e,t);r.layers=this.layers,this.add(r);let s=new kt(Nr,1,e,t);s.layers=this.layers,this.add(s);let a=new kt(Nr,1,e,t);a.layers=this.layers,this.add(a);let o=new kt(Nr,1,e,t);o.layers=this.layers,this.add(o);let c=new kt(Nr,1,e,t);c.layers=this.layers,this.add(c);let l=new kt(Nr,1,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[i,r,s,a,o,c]=t;for(let l of t)this.remove(l);if(e===hi)i.up.set(0,1,0),i.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else{if(e!==zr)throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);i.up.set(0,-1,0),i.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1)}for(let l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[s,a,o,c,l,h]=this.children,u=e.getRenderTarget(),p=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),m=e.xr.enabled;e.xr.enabled=!1;let f=i.texture.generateMipmaps;i.texture.generateMipmaps=!1;let _=!1;_=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(i,0,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(i,1,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(i,2,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(i,3,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),e.setRenderTarget(i,4,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),i.texture.generateMipmaps=f,e.setRenderTarget(i,5,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,p,d),e.xr.enabled=m,i.texture.needsPMREMUpdate=!0}},ko=class extends kt{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}};var zv=new A,kv=new en,Gv=new A,Vv=new A,Hv=new A;var Wv=new A,Xv=new en,jv=new A,qv=new A;var wh="\\[\\]\\.:\\/",rm=new RegExp("["+wh+"]","g"),sc="[^"+wh+"]",sm="[^"+wh.replace("\\.","")+"]",am=new RegExp("^"+/((?:WC+[\/:])*)/.source.replace("WC",sc)+/(WCOD+)?/.source.replace("WCOD",sm)+/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",sc)+/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",sc)+"$"),om=["material","materials","bones","map"],lt=class n{constructor(e,t,i){this.path=t,this.parsedPath=i||n.parseTrackName(t),this.node=n.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new n.Composite(e,t,i):new n(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(rm,"")}static parseTrackName(e){let t=am.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let s=i.nodeName.substring(r+1);om.indexOf(s)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=s)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(s){for(let a=0;a<s.length;a++){let o=s[a];if(o.name===t||o.uuid===t)return o;let c=i(o.children);if(c)return c}return null},r=i(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)e[t++]=i[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,r=t.propertyName,s=t.propertyIndex;if(e||(e=n.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e)return void Ie("PropertyBinding: No target node found for track: "+this.path+".");if(i){let l=t.objectIndex;switch(i){case"materials":if(!e.material)return void Le("PropertyBinding: Can not bind to material as node does not have a material.",this);if(!e.material.materials)return void Le("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);e=e.material.materials;break;case"bones":if(!e.skeleton)return void Le("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===l){l=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material)return void Le("PropertyBinding: Can not bind to material as node does not have a material.",this);if(!e.material.map)return void Le("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);e=e.material.map;break;default:if(e[i]===void 0)return void Le("PropertyBinding: Can not bind to objectName of node undefined.",this);e=e[i]}if(l!==void 0){if(e[l]===void 0)return void Le("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);e=e[l]}}let a=e[r];if(a===void 0)return void Le("PropertyBinding: Trying to update property for track: "+t.nodeName+"."+r+" but it wasn't found.",e);let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(s!==void 0){if(r==="morphTargetInfluences"){if(!e.geometry)return void Le("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);if(!e.geometry.morphAttributes)return void Le("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);e.morphTargetDictionary[s]!==void 0&&(s=e.morphTargetDictionary[s])}c=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=s}else a.fromArray!==void 0&&a.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(c=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=r;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};lt.Composite=class{constructor(n,e,t){let i=t||lt.parseTrackName(e);this._targetGroup=n,this._bindings=n.subscribe_(e,i)}getValue(n,e){this.bind();let t=this._targetGroup.nCachedObjects_,i=this._bindings[t];i!==void 0&&i.getValue(n,e)}setValue(n,e){let t=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=t.length;i!==r;++i)t[i].setValue(n,e)}bind(){let n=this._bindings;for(let e=this._targetGroup.nCachedObjects_,t=n.length;e!==t;++e)n[e].bind()}unbind(){let n=this._bindings;for(let e=this._targetGroup.nCachedObjects_,t=n.length;e!==t;++e)n[e].unbind()}},lt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},lt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},lt.prototype.GetterByBindingType=[lt.prototype._getValue_direct,lt.prototype._getValue_array,lt.prototype._getValue_arrayElement,lt.prototype._getValue_toArray],lt.prototype.SetterByBindingTypeAndVersioning=[[lt.prototype._setValue_direct,lt.prototype._setValue_direct_setNeedsUpdate,lt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[lt.prototype._setValue_array,lt.prototype._setValue_array_setNeedsUpdate,lt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[lt.prototype._setValue_arrayElement,lt.prototype._setValue_arrayElement_setNeedsUpdate,lt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[lt.prototype._setValue_fromArray,lt.prototype._setValue_fromArray_setNeedsUpdate,lt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Yv=new Float32Array(1);var pd=new Be,na=class{constructor(e,t,i=0,r=1/0){this.ray=new Li(e,t),this.near=i,this.far=r,this.camera=null,this.layers=new Hr,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Le("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return pd.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(pd),this}intersectObject(e,t=!0,i=[]){return yc(e,this,i,t),i.sort(fd),i}intersectObjects(e,t=!0,i=[]){for(let r=0,s=e.length;r<s;r++)yc(e[r],this,i,t);return i.sort(fd),i}};function fd(n,e){return n.distance-e.distance}function yc(n,e,t,i){let r=!0;if(n.layers.test(e.layers)&&n.raycast(e,t)===!1&&(r=!1),r===!0&&i===!0){let s=n.children;for(let a=0,o=s.length;a<o;a++)yc(s[a],e,t,!0)}}var Lh=class Lh{constructor(e,t,i,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let i=0;i<4;i++)this.elements[i]=e[i+t];return this}set(e,t,i,r){let s=this.elements;return s[0]=e,s[2]=t,s[1]=i,s[3]=r,this}};Lh.prototype.isMatrix2=!0;var xc=Lh,Zv=new he;var Jv=new A,Kv=new A,$v=new A,Qv=new A,e_=new A,t_=new A,n_=new A;var i_=new A;var r_=new A,s_=new Be,a_=new Be;var o_=new A,l_=new Me,c_=new Me;var h_=new A,u_=new A,d_=new A;var p_=new A,f_=new $r;var m_=new yn;var g_=new A;function Ah(n,e,t,i){let r=(function(s){switch(s){case fn:case zc:return{byteLength:1,components:1};case rs:case kc:case Zn:return{byteLength:2,components:1};case Yo:case Zo:return{byteLength:2,components:4};case vi:case qo:case Sn:return{byteLength:4,components:1};case Gc:case Vc:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${s}.`)})(i);switch(t){case 1021:return n*e;case as:case Jo:return n*e/r.components*r.byteLength;case 1030:case 1031:return n*e*2/r.components*r.byteLength;case 1022:return n*e*3/r.components*r.byteLength;case Nn:case 1033:return n*e*4/r.components*r.byteLength;case 33776:case 33777:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case 33778:case 33779:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case 35841:case 35843:return Math.max(n,16)*Math.max(e,8)/4;case 35840:case 35842:return Math.max(n,8)*Math.max(e,8)/2;case 36196:case 37492:case 37488:case 37489:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case 37496:case 37490:case 37491:case 37808:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case 37809:return Math.floor((n+4)/5)*Math.floor((e+3)/4)*16;case 37810:return Math.floor((n+4)/5)*Math.floor((e+4)/5)*16;case 37811:return Math.floor((n+5)/6)*Math.floor((e+4)/5)*16;case 37812:return Math.floor((n+5)/6)*Math.floor((e+5)/6)*16;case 37813:return Math.floor((n+7)/8)*Math.floor((e+4)/5)*16;case 37814:return Math.floor((n+7)/8)*Math.floor((e+5)/6)*16;case 37815:return Math.floor((n+7)/8)*Math.floor((e+7)/8)*16;case 37816:return Math.floor((n+9)/10)*Math.floor((e+4)/5)*16;case 37817:return Math.floor((n+9)/10)*Math.floor((e+5)/6)*16;case 37818:return Math.floor((n+9)/10)*Math.floor((e+7)/8)*16;case 37819:return Math.floor((n+9)/10)*Math.floor((e+9)/10)*16;case 37820:return Math.floor((n+11)/12)*Math.floor((e+9)/10)*16;case 37821:return Math.floor((n+11)/12)*Math.floor((e+11)/12)*16;case 36492:case 36494:case 36495:return Math.ceil(n/4)*Math.ceil(e/4)*16;case 36283:case 36284:return Math.ceil(n/4)*Math.ceil(e/4)*8;case 36285:case 36286:return Math.ceil(n/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"185"}})),typeof window<"u"&&(window.__THREE__?Ie("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="185");function Cp(){let n=null,e=!1,t=null,i=null;function r(s,a){t(s,a),i=n.requestAnimationFrame(r)}return{start:function(){e!==!0&&t!==null&&n!==null&&(i=n.requestAnimationFrame(r),e=!0)},stop:function(){n!==null&&n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(s){t=s},setContext:function(s){n=s}}}function cm(n){let e=new WeakMap;return{get:function(t){return t.isInterleavedBufferAttribute&&(t=t.data),e.get(t)},remove:function(t){t.isInterleavedBufferAttribute&&(t=t.data);let i=e.get(t);i&&(n.deleteBuffer(i.buffer),e.delete(t))},update:function(t,i){if(t.isInterleavedBufferAttribute&&(t=t.data),t.isGLBufferAttribute){let s=e.get(t);return void((!s||s.version<t.version)&&e.set(t,{buffer:t.buffer,type:t.type,bytesPerElement:t.elementSize,version:t.version}))}let r=e.get(t);if(r===void 0)e.set(t,(function(s,a){let o=s.array,c=s.usage,l=o.byteLength,h=n.createBuffer(),u;if(n.bindBuffer(a,h),n.bufferData(a,o,c),s.onUploadCallback(),o instanceof Float32Array)u=n.FLOAT;else if(typeof Float16Array<"u"&&o instanceof Float16Array)u=n.HALF_FLOAT;else if(o instanceof Uint16Array)u=s.isFloat16BufferAttribute?n.HALF_FLOAT:n.UNSIGNED_SHORT;else if(o instanceof Int16Array)u=n.SHORT;else if(o instanceof Uint32Array)u=n.UNSIGNED_INT;else if(o instanceof Int32Array)u=n.INT;else if(o instanceof Int8Array)u=n.BYTE;else if(o instanceof Uint8Array)u=n.UNSIGNED_BYTE;else{if(!(o instanceof Uint8ClampedArray))throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+o);u=n.UNSIGNED_BYTE}return{buffer:h,type:u,bytesPerElement:o.BYTES_PER_ELEMENT,version:s.version,size:l}})(t,i));else if(r.version<t.version){if(r.size!==t.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");(function(s,a,o){let c=a.array,l=a.updateRanges;if(n.bindBuffer(o,s),l.length===0)n.bufferSubData(o,0,c);else{l.sort((u,p)=>u.start-p.start);let h=0;for(let u=1;u<l.length;u++){let p=l[h],d=l[u];d.start<=p.start+p.count+1?p.count=Math.max(p.count,d.start+d.count-p.start):(++h,l[h]=d)}l.length=h+1;for(let u=0,p=l.length;u<p;u++){let d=l[u];n.bufferSubData(o,d.start*c.BYTES_PER_ELEMENT,c,d.start,d.count)}a.clearUpdateRanges()}a.onUploadCallback()})(r.buffer,t,i),r.version=t.version}}}}var We={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},ge={common:{diffuse:{value:new Me(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ke},alphaMap:{value:null},alphaMapTransform:{value:new ke},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ke}},envmap:{envMap:{value:null},envMapRotation:{value:new ke},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ke}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ke}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ke},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ke},normalScale:{value:new he(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ke},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ke}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ke}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ke}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Me(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new A},probesMax:{value:new A},probesResolution:{value:new A}},points:{diffuse:{value:new Me(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ke},alphaTest:{value:0},uvTransform:{value:new ke}},sprite:{diffuse:{value:new Me(16777215)},opacity:{value:1},center:{value:new he(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ke},alphaMap:{value:null},alphaMapTransform:{value:new ke},alphaTest:{value:0}}},Kn={basic:{uniforms:jt([ge.common,ge.specularmap,ge.envmap,ge.aomap,ge.lightmap,ge.fog]),vertexShader:We.meshbasic_vert,fragmentShader:We.meshbasic_frag},lambert:{uniforms:jt([ge.common,ge.specularmap,ge.envmap,ge.aomap,ge.lightmap,ge.emissivemap,ge.bumpmap,ge.normalmap,ge.displacementmap,ge.fog,ge.lights,{emissive:{value:new Me(0)},envMapIntensity:{value:1}}]),vertexShader:We.meshlambert_vert,fragmentShader:We.meshlambert_frag},phong:{uniforms:jt([ge.common,ge.specularmap,ge.envmap,ge.aomap,ge.lightmap,ge.emissivemap,ge.bumpmap,ge.normalmap,ge.displacementmap,ge.fog,ge.lights,{emissive:{value:new Me(0)},specular:{value:new Me(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:We.meshphong_vert,fragmentShader:We.meshphong_frag},standard:{uniforms:jt([ge.common,ge.envmap,ge.aomap,ge.lightmap,ge.emissivemap,ge.bumpmap,ge.normalmap,ge.displacementmap,ge.roughnessmap,ge.metalnessmap,ge.fog,ge.lights,{emissive:{value:new Me(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:We.meshphysical_vert,fragmentShader:We.meshphysical_frag},toon:{uniforms:jt([ge.common,ge.aomap,ge.lightmap,ge.emissivemap,ge.bumpmap,ge.normalmap,ge.displacementmap,ge.gradientmap,ge.fog,ge.lights,{emissive:{value:new Me(0)}}]),vertexShader:We.meshtoon_vert,fragmentShader:We.meshtoon_frag},matcap:{uniforms:jt([ge.common,ge.bumpmap,ge.normalmap,ge.displacementmap,ge.fog,{matcap:{value:null}}]),vertexShader:We.meshmatcap_vert,fragmentShader:We.meshmatcap_frag},points:{uniforms:jt([ge.points,ge.fog]),vertexShader:We.points_vert,fragmentShader:We.points_frag},dashed:{uniforms:jt([ge.common,ge.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:We.linedashed_vert,fragmentShader:We.linedashed_frag},depth:{uniforms:jt([ge.common,ge.displacementmap]),vertexShader:We.depth_vert,fragmentShader:We.depth_frag},normal:{uniforms:jt([ge.common,ge.bumpmap,ge.normalmap,ge.displacementmap,{opacity:{value:1}}]),vertexShader:We.meshnormal_vert,fragmentShader:We.meshnormal_frag},sprite:{uniforms:jt([ge.sprite,ge.fog]),vertexShader:We.sprite_vert,fragmentShader:We.sprite_frag},background:{uniforms:{uvTransform:{value:new ke},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:We.background_vert,fragmentShader:We.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ke}},vertexShader:We.backgroundCube_vert,fragmentShader:We.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:We.cube_vert,fragmentShader:We.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:We.equirect_vert,fragmentShader:We.equirect_frag},distance:{uniforms:jt([ge.common,ge.displacementmap,{referencePosition:{value:new A},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:We.distance_vert,fragmentShader:We.distance_frag},shadow:{uniforms:jt([ge.lights,ge.fog,{color:{value:new Me(0)},opacity:{value:1}}]),vertexShader:We.shadow_vert,fragmentShader:We.shadow_frag}};Kn.physical={uniforms:jt([Kn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ke},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ke},clearcoatNormalScale:{value:new he(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ke},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ke},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ke},sheen:{value:0},sheenColor:{value:new Me(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ke},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ke},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ke},transmissionSamplerSize:{value:new he},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ke},attenuationDistance:{value:0},attenuationColor:{value:new Me(0)},specularColor:{value:new Me(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ke},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ke},anisotropyVector:{value:new he},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ke}}]),vertexShader:We.meshphysical_vert,fragmentShader:We.meshphysical_frag};var al={r:0,b:0,g:0},hm=new Be,Rp=new ke;function um(n,e,t,i,r,s){let a=new Me(0),o,c,l=r===!0?0:1,h=null,u=0,p=null;function d(f){let _=f.isScene===!0?f.background:null;if(_&&_.isTexture){let g=f.backgroundBlurriness>0;_=e.get(_,g)}return _}function m(f,_){f.getRGB(al,Eh(n)),t.buffers.color.setClear(al.r,al.g,al.b,_,s)}return{getClearColor:function(){return a},setClearColor:function(f,_=1){a.set(f),l=_,m(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(f){l=f,m(a,l)},render:function(f){let _=!1,g=d(f);g===null?m(a,l):g&&g.isColor&&(m(g,1),_=!0);let v=n.xr.getEnvironmentBlendMode();v==="additive"?t.buffers.color.setClear(0,0,0,1,s):v==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,s),(n.autoClear||_)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))},addToRenderList:function(f,_){let g=d(_);g&&(g.isCubeTexture||g.mapping===sa)?(c===void 0&&(c=new Tt(new nr(1,1,1),new pn({name:"BackgroundCubeMaterial",uniforms:pr(Kn.backgroundCube.uniforms),vertexShader:Kn.backgroundCube.vertexShader,fragmentShader:Kn.backgroundCube.fragmentShader,side:tn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(v,x,M){this.matrixWorld.copyPosition(M.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(c)),c.material.uniforms.envMap.value=g,c.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(hm.makeRotationFromEuler(_.backgroundRotation)).transpose(),g.isCubeTexture&&g.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Rp),c.material.toneMapped=Ze.getTransfer(g.colorSpace)!==tt,h===g&&u===g.version&&p===n.toneMapping||(c.material.needsUpdate=!0,h=g,u=g.version,p=n.toneMapping),c.layers.enableAll(),f.unshift(c,c.geometry,c.material,0,0,null)):g&&g.isTexture&&(o===void 0&&(o=new Tt(new gi(2,2),new pn({name:"BackgroundMaterial",uniforms:pr(Kn.background.uniforms),vertexShader:Kn.background.vertexShader,fragmentShader:Kn.background.fragmentShader,side:es,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),o.geometry.deleteAttribute("normal"),Object.defineProperty(o.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(o)),o.material.uniforms.t2D.value=g,o.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,o.material.toneMapped=Ze.getTransfer(g.colorSpace)!==tt,g.matrixAutoUpdate===!0&&g.updateMatrix(),o.material.uniforms.uvTransform.value.copy(g.matrix),h===g&&u===g.version&&p===n.toneMapping||(o.material.needsUpdate=!0,h=g,u=g.version,p=n.toneMapping),o.layers.enableAll(),f.unshift(o,o.geometry,o.material,0,0,null))},dispose:function(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),o!==void 0&&(o.geometry.dispose(),o.material.dispose(),o=void 0)}}}function dm(n,e){let t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},r=l(null),s=r,a=!1;function o(g){return n.bindVertexArray(g)}function c(g){return n.deleteVertexArray(g)}function l(g){let v=[],x=[],M=[];for(let b=0;b<t;b++)v[b]=0,x[b]=0,M[b]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:v,enabledAttributes:x,attributeDivisors:M,object:g,attributes:{},index:null}}function h(){let g=s.newAttributes;for(let v=0,x=g.length;v<x;v++)g[v]=0}function u(g){p(g,0)}function p(g,v){let x=s.newAttributes,M=s.enabledAttributes,b=s.attributeDivisors;x[g]=1,M[g]===0&&(n.enableVertexAttribArray(g),M[g]=1),b[g]!==v&&(n.vertexAttribDivisor(g,v),b[g]=v)}function d(){let g=s.newAttributes,v=s.enabledAttributes;for(let x=0,M=v.length;x<M;x++)v[x]!==g[x]&&(n.disableVertexAttribArray(x),v[x]=0)}function m(g,v,x,M,b,y,C){C===!0?n.vertexAttribIPointer(g,v,x,b,y):n.vertexAttribPointer(g,v,x,M,b,y)}function f(){_(),a=!0,s!==r&&(s=r,o(s.object))}function _(){r.geometry=null,r.program=null,r.wireframe=!1}return{setup:function(g,v,x,M,b){let y=!1,C=(function(N,L,D,z){let B=z.wireframe===!0,Z=i[L.id];Z===void 0&&(Z={},i[L.id]=Z);let G=N.isInstancedMesh===!0?N.id:0,V=Z[G];V===void 0&&(V={},Z[G]=V);let J=V[D.id];J===void 0&&(J={},V[D.id]=J);let X=J[B];return X===void 0&&(X=l(n.createVertexArray()),J[B]=X),X})(g,M,x,v);s!==C&&(s=C,o(s.object)),y=(function(N,L,D,z){let B=s.attributes,Z=L.attributes,G=0,V=D.getAttributes();for(let J in V)if(V[J].location>=0){let X=B[J],ae=Z[J];if(ae===void 0&&(J==="instanceMatrix"&&N.instanceMatrix&&(ae=N.instanceMatrix),J==="instanceColor"&&N.instanceColor&&(ae=N.instanceColor)),X===void 0||X.attribute!==ae||ae&&X.data!==ae.data)return!0;G++}return s.attributesNum!==G||s.index!==z})(g,M,x,b),y&&(function(N,L,D,z){let B={},Z=L.attributes,G=0,V=D.getAttributes();for(let J in V)if(V[J].location>=0){let X=Z[J];X===void 0&&(J==="instanceMatrix"&&N.instanceMatrix&&(X=N.instanceMatrix),J==="instanceColor"&&N.instanceColor&&(X=N.instanceColor));let ae={};ae.attribute=X,X&&X.data&&(ae.data=X.data),B[J]=ae,G++}s.attributes=B,s.attributesNum=G,s.index=z})(g,M,x,b),b!==null&&e.update(b,n.ELEMENT_ARRAY_BUFFER),(y||a)&&(a=!1,(function(N,L,D,z){h();let B=z.attributes,Z=D.getAttributes(),G=L.defaultAttributeValues;for(let V in Z){let J=Z[V];if(J.location>=0){let X=B[V];if(X===void 0&&(V==="instanceMatrix"&&N.instanceMatrix&&(X=N.instanceMatrix),V==="instanceColor"&&N.instanceColor&&(X=N.instanceColor)),X!==void 0){let ae=X.normalized,ve=X.itemSize,te=e.get(X);if(te===void 0)continue;let $=te.buffer,ie=te.type,Q=te.bytesPerElement,oe=ie===n.INT||ie===n.UNSIGNED_INT||X.gpuType===qo;if(X.isInterleavedBufferAttribute){let le=X.data,me=le.stride,Pe=X.offset;if(le.isInstancedInterleavedBuffer){for(let se=0;se<J.locationSize;se++)p(J.location+se,le.meshPerAttribute);N.isInstancedMesh!==!0&&z._maxInstanceCount===void 0&&(z._maxInstanceCount=le.meshPerAttribute*le.count)}else for(let se=0;se<J.locationSize;se++)u(J.location+se);n.bindBuffer(n.ARRAY_BUFFER,$);for(let se=0;se<J.locationSize;se++)m(J.location+se,ve/J.locationSize,ie,ae,me*Q,(Pe+ve/J.locationSize*se)*Q,oe)}else{if(X.isInstancedBufferAttribute){for(let le=0;le<J.locationSize;le++)p(J.location+le,X.meshPerAttribute);N.isInstancedMesh!==!0&&z._maxInstanceCount===void 0&&(z._maxInstanceCount=X.meshPerAttribute*X.count)}else for(let le=0;le<J.locationSize;le++)u(J.location+le);n.bindBuffer(n.ARRAY_BUFFER,$);for(let le=0;le<J.locationSize;le++)m(J.location+le,ve/J.locationSize,ie,ae,ve*Q,ve/J.locationSize*le*Q,oe)}}else if(G!==void 0){let ae=G[V];if(ae!==void 0)switch(ae.length){case 2:n.vertexAttrib2fv(J.location,ae);break;case 3:n.vertexAttrib3fv(J.location,ae);break;case 4:n.vertexAttrib4fv(J.location,ae);break;default:n.vertexAttrib1fv(J.location,ae)}}}}d()})(g,v,x,M),b!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(b).buffer))},reset:f,resetDefaultState:_,dispose:function(){f();for(let g in i){let v=i[g];for(let x in v){let M=v[x];for(let b in M){let y=M[b];for(let C in y)c(y[C].object),delete y[C];delete M[b]}}delete i[g]}},releaseStatesOfGeometry:function(g){if(i[g.id]===void 0)return;let v=i[g.id];for(let x in v){let M=v[x];for(let b in M){let y=M[b];for(let C in y)c(y[C].object),delete y[C];delete M[b]}}delete i[g.id]},releaseStatesOfObject:function(g){for(let v in i){let x=i[v],M=g.isInstancedMesh===!0?g.id:0,b=x[M];if(b!==void 0){for(let y in b){let C=b[y];for(let N in C)c(C[N].object),delete C[N];delete b[y]}delete x[M],Object.keys(x).length===0&&delete i[v]}}},releaseStatesOfProgram:function(g){for(let v in i){let x=i[v];for(let M in x){let b=x[M];if(b[g.id]===void 0)continue;let y=b[g.id];for(let C in y)c(y[C].object),delete y[C];delete b[g.id]}}},initAttributes:h,enableAttribute:u,disableUnusedAttributes:d}}function pm(n,e,t){let i;this.setMode=function(r){i=r},this.render=function(r,s){n.drawArrays(i,r,s),t.update(s,i,1)},this.renderInstances=function(r,s,a){a!==0&&(n.drawArraysInstanced(i,r,s,a),t.update(s,i,a))},this.renderMultiDraw=function(r,s,a){if(a===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,r,0,s,0,a);let o=0;for(let c=0;c<a;c++)o+=s[c];t.update(o,i,1)}}function fm(n,e,t,i){let r;function s(h){if(h==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";h="mediump"}return h==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let a=t.precision!==void 0?t.precision:"highp",o=s(a);o!==a&&(Ie("WebGLRenderer:",a,"not supported, using",o,"instead."),a=o);let c=t.logarithmicDepthBuffer===!0,l=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control");return t.reversedDepthBuffer===!0&&l===!1&&Ie("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),{isWebGL2:!0,getMaxAnisotropy:function(){if(r!==void 0)return r;if(e.has("EXT_texture_filter_anisotropic")===!0){let h=e.get("EXT_texture_filter_anisotropic");r=n.getParameter(h.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else r=0;return r},getMaxPrecision:s,textureFormatReadable:function(h){return h===Nn||i.convert(h)===n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(h){let u=h===Zn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(h!==fn&&i.convert(h)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&h!==Sn&&!u)},precision:a,logarithmicDepthBuffer:c,reversedDepthBuffer:l,maxTextures:n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),maxVertexTextures:n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),maxTextureSize:n.getParameter(n.MAX_TEXTURE_SIZE),maxCubemapSize:n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),maxAttributes:n.getParameter(n.MAX_VERTEX_ATTRIBS),maxVertexUniforms:n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),maxVaryings:n.getParameter(n.MAX_VARYING_VECTORS),maxFragmentUniforms:n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),maxSamples:n.getParameter(n.MAX_SAMPLES),samples:n.getParameter(n.SAMPLES)}}function mm(n){let e=this,t=null,i=0,r=!1,s=!1,a=new Hn,o=new ke,c={value:null,needsUpdate:!1};function l(h,u,p,d){let m=h!==null?h.length:0,f=null;if(m!==0){if(f=c.value,d!==!0||f===null){let _=p+4*m,g=u.matrixWorldInverse;o.getNormalMatrix(g),(f===null||f.length<_)&&(f=new Float32Array(_));for(let v=0,x=p;v!==m;++v,x+=4)a.copy(h[v]).applyMatrix4(g,o),a.normal.toArray(f,x),f[x+3]=a.constant}c.value=f,c.needsUpdate=!0}return e.numPlanes=m,e.numIntersection=0,f}this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(h,u){let p=h.length!==0||u||i!==0||r;return r=u,i=h.length,p},this.beginShadows=function(){s=!0,l(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(h,u){t=l(h,u,0)},this.setState=function(h,u,p){let d=h.clippingPlanes,m=h.clipIntersection,f=h.clipShadows,_=n.get(h);if(!r||d===null||d.length===0||s&&!f)s?l(null):(function(){c.value!==t&&(c.value=t,c.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0})();else{let g=s?0:i,v=4*g,x=_.clippingState||null;c.value=x,x=l(d,u,v,p);for(let M=0;M!==v;++M)x[M]=t[M];_.clippingState=x,this.numIntersection=m?this.numPlanes:0,this.numPlanes+=g}}}Rp.set(-1,0,0,0,1,0,0,0,1);var ap=[.125,.215,.35,.446,.526,.582],la=20,ca=new Oi,op=new Me,Dh=null,Nh=0,Uh=0,Fh=!1,gm=new A,ll=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._sigmas=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,i=.1,r=100,s={}){let{size:a=256,position:o=gm}=s;Dh=this._renderer.getRenderTarget(),Nh=this._renderer.getActiveCubeFace(),Uh=this._renderer.getActiveMipmapLevel(),Fh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(e,i,r,c,o),t>0&&this._blur(c,0,0,t),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=hp(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=cp(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(Dh,Nh,Uh),this._renderer.xr.enabled=Fh,e.scissorTest=!1,os(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===is||e.mapping===lr?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Dh=this._renderer.getRenderTarget(),Nh=this._renderer.getActiveCubeFace(),Uh=this._renderer.getActiveMipmapLevel(),Fh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=t||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:Rt,minFilter:Rt,generateMipmaps:!1,type:Zn,format:Nn,colorSpace:Ls,depthBuffer:!1},r=lp(e,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=lp(e,t,i);let{_lodMax:s}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods,sigmas:this._sigmas}=(function(a){let o=[],c=[],l=[],h=a,u=a-4+1+ap.length;for(let p=0;p<u;p++){let d=Math.pow(2,h);o.push(d);let m=1/d;p>a-4?m=ap[p-a+4-1]:p===0&&(m=0),c.push(m);let f=1/(d-2),_=-f,g=1+f,v=[_,_,g,_,g,g,_,_,g,g,_,g],x=6,M=6,b=3,y=2,C=1,N=new Float32Array(b*M*x),L=new Float32Array(y*M*x),D=new Float32Array(C*M*x);for(let B=0;B<x;B++){let Z=B%3*2/3-1,G=B>2?0:-1,V=[Z,G,0,Z+2/3,G,0,Z+2/3,G+1,0,Z,G,0,Z+2/3,G+1,0,Z,G+1,0];N.set(V,b*M*B),L.set(v,y*M*B);let J=[B,B,B,B,B,B];D.set(J,C*M*B)}let z=new rt;z.setAttribute("position",new Qt(N,b)),z.setAttribute("uv",new Qt(L,y)),z.setAttribute("faceIndex",new Qt(D,C)),l.push(new Tt(z,null)),h>4&&h--}return{lodMeshes:l,sizeLods:o,sigmas:c}})(s)),this._blurMaterial=(function(a,o,c){let l=new Float32Array(la),h=new A(0,1,0);return new pn({name:"SphericalGaussianBlur",defines:{n:la,CUBEUV_TEXEL_WIDTH:1/o,CUBEUV_TEXEL_HEIGHT:1/c,CUBEUV_MAX_MIP:`${a}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:l},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:h}},vertexShader:cl(),fragmentShader:`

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
		`,blending:qn,depthTest:!1,depthWrite:!1})})(s,e,t),this._ggxMaterial=(function(a,o,c){return new pn({name:"PMREMGGXConvolution",defines:{GGX_SAMPLES:256,CUBEUV_TEXEL_WIDTH:1/o,CUBEUV_TEXEL_HEIGHT:1/c,CUBEUV_MAX_MIP:`${a}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:cl(),fragmentShader:`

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
		`,blending:qn,depthTest:!1,depthWrite:!1})})(s,e,t)}return r}_compileMaterial(e){let t=new Tt(new rt,e);this._renderer.compile(t,ca)}_sceneToCubeUV(e,t,i,r,s){let a=new kt(90,1,t,i),o=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],l=this._renderer,h=l.autoClear,u=l.toneMapping;l.getClearColor(op),l.toneMapping=Dn,l.autoClear=!1,l.state.buffers.depth.getReversed()&&(l.setRenderTarget(r),l.clearDepth(),l.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new Tt(new nr,new un({name:"PMREM.Background",side:tn,depthWrite:!1,depthTest:!1})));let p=this._backgroundBox,d=p.material,m=!1,f=e.background;f?f.isColor&&(d.color.copy(f),e.background=null,m=!0):(d.color.copy(op),m=!0);for(let _=0;_<6;_++){let g=_%3;g===0?(a.up.set(0,o[_],0),a.position.set(s.x,s.y,s.z),a.lookAt(s.x+c[_],s.y,s.z)):g===1?(a.up.set(0,0,o[_]),a.position.set(s.x,s.y,s.z),a.lookAt(s.x,s.y+c[_],s.z)):(a.up.set(0,o[_],0),a.position.set(s.x,s.y,s.z),a.lookAt(s.x,s.y,s.z+c[_]));let v=this._cubeSize;os(r,g*v,_>2?v:0,v,v),l.setRenderTarget(r),m&&l.render(p,a),l.render(e,a)}l.toneMapping=u,l.autoClear=h,e.background=f}_textureToCubeUV(e,t){let i=this._renderer,r=e.mapping===is||e.mapping===lr;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=hp()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=cp());let s=r?this._cubemapMaterial:this._equirectMaterial,a=this._lodMeshes[0];a.material=s,s.uniforms.envMap.value=e;let o=this._cubeSize;os(t,0,0,3*o,2*o),i.setRenderTarget(t),i.render(a,ca)}_applyPMREM(e){let t=this._renderer,i=t.autoClear;t.autoClear=!1;let r=this._lodMeshes.length;for(let s=1;s<r;s++)this._applyGGXFilter(e,s-1,s);t.autoClear=i}_applyGGXFilter(e,t,i){let r=this._renderer,s=this._pingPongRenderTarget,a=this._ggxMaterial,o=this._lodMeshes[i];o.material=a;let c=a.uniforms,l=i/(this._lodMeshes.length-1),h=t/(this._lodMeshes.length-1),u=Math.sqrt(l*l-h*h)*(0+1.25*l),{_lodMax:p}=this,d=this._sizeLods[i],m=3*d*(i>p-4?i-p+4:0),f=4*(this._cubeSize-d);c.envMap.value=e.texture,c.roughness.value=u,c.mipInt.value=p-t,os(s,m,f,3*d,2*d),r.setRenderTarget(s),r.render(o,ca),c.envMap.value=s.texture,c.roughness.value=0,c.mipInt.value=p-i,os(e,m,f,3*d,2*d),r.setRenderTarget(e),r.render(o,ca)}_blur(e,t,i,r,s){let a=this._pingPongRenderTarget;this._halfBlur(e,a,t,i,r,"latitudinal",s),this._halfBlur(a,e,i,i,r,"longitudinal",s)}_halfBlur(e,t,i,r,s,a,o){let c=this._renderer,l=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&Le("blur direction must be either latitudinal or longitudinal!");let h=this._lodMeshes[r];h.material=l;let u=l.uniforms,p=this._sizeLods[i]-1,d=isFinite(s)?Math.PI/(2*p):2*Math.PI/39,m=s/d,f=isFinite(s)?1+Math.floor(3*m):la;f>la&&Ie(`sigmaRadians, ${s}, is too large and will clip, as it requested ${f} samples when the maximum is set to 20`);let _=[],g=0;for(let M=0;M<la;++M){let b=M/m,y=Math.exp(-b*b/2);_.push(y),M===0?g+=y:M<f&&(g+=2*y)}for(let M=0;M<_.length;M++)_[M]=_[M]/g;u.envMap.value=e.texture,u.samples.value=f,u.weights.value=_,u.latitudinal.value=a==="latitudinal",o&&(u.poleAxis.value=o);let{_lodMax:v}=this;u.dTheta.value=d,u.mipInt.value=v-i;let x=this._sizeLods[r];os(t,3*x*(r>v-4?r-v+4:0),4*(this._cubeSize-x),3*x,2*x),c.setRenderTarget(t),c.render(h,ca)}};function lp(n,e,t){let i=new hn(n,e,t);return i.texture.mapping=sa,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function os(n,e,t,i,r){n.viewport.set(e,t,i,r),n.scissor.set(e,t,i,r)}function cp(){return new pn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:cl(),fragmentShader:`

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
		`,blending:qn,depthTest:!1,depthWrite:!1})}function hp(){return new pn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:cl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:qn,depthTest:!1,depthWrite:!1})}function cl(){return`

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
	`}var hl=class extends hn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},r=[i,i,i,i,i,i];this.texture=new Gs(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new nr(5,5,5),s=new pn({name:"CubemapFromEquirect",uniforms:pr(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:tn,blending:qn});s.uniforms.tEquirect.value=t;let a=new Tt(r,s),o=t.minFilter;return t.minFilter===Yn&&(t.minFilter=Rt),new zo(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,i=!0,r=!0){let s=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,i,r);e.setRenderTarget(s)}};function vm(n){let e=new WeakMap,t=new WeakMap,i=null;function r(o,c){return c===Wo?o.mapping=is:c===Xo&&(o.mapping=lr),o}function s(o){let c=o.target;c.removeEventListener("dispose",s);let l=e.get(c);l!==void 0&&(e.delete(c),l.dispose())}function a(o){let c=o.target;c.removeEventListener("dispose",a);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}return{get:function(o,c=!1){return o==null?null:c?(function(l){if(l&&l.isTexture){let h=l.mapping,u=h===Wo||h===Xo,p=h===is||h===lr;if(u||p){let d=t.get(l),m=d!==void 0?d.texture.pmremVersion:0;if(l.isRenderTargetTexture&&l.pmremVersion!==m)return i===null&&(i=new ll(n)),d=u?i.fromEquirectangular(l,d):i.fromCubemap(l,d),d.texture.pmremVersion=l.pmremVersion,t.set(l,d),d.texture;if(d!==void 0)return d.texture;{let f=l.image;return u&&f&&f.height>0||p&&f&&(function(_){let g=0,v=6;for(let x=0;x<v;x++)_[x]!==void 0&&g++;return g===v})(f)?(i===null&&(i=new ll(n)),d=u?i.fromEquirectangular(l):i.fromCubemap(l),d.texture.pmremVersion=l.pmremVersion,t.set(l,d),l.addEventListener("dispose",a),d.texture):null}}}return l})(o):(function(l){if(l&&l.isTexture){let h=l.mapping;if(h===Wo||h===Xo){if(e.has(l))return r(e.get(l).texture,l.mapping);{let u=l.image;if(u&&u.height>0){let p=new hl(u.height);return p.fromEquirectangularTexture(n,l),e.set(l,p),l.addEventListener("dispose",s),r(p.texture,l.mapping)}return null}}}return l})(o)},dispose:function(){e=new WeakMap,t=new WeakMap,i!==null&&(i.dispose(),i=null)}}}function _m(n){let e={};function t(i){if(e[i]!==void 0)return e[i];let r=n.getExtension(i);return e[i]=r,r}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){let r=t(i);return r===null&&Qi("WebGLRenderer: "+i+" extension not supported."),r}}}function ym(n,e,t,i){let r={},s=new WeakMap;function a(c){let l=c.target;l.index!==null&&e.remove(l.index);for(let u in l.attributes)e.remove(l.attributes[u]);l.removeEventListener("dispose",a),delete r[l.id];let h=s.get(l);h&&(e.remove(h),s.delete(l)),i.releaseStatesOfGeometry(l),l.isInstancedBufferGeometry===!0&&delete l._maxInstanceCount,t.memory.geometries--}function o(c){let l=[],h=c.index,u=c.attributes.position,p=0;if(u===void 0)return;if(h!==null){let f=h.array;p=h.version;for(let _=0,g=f.length;_<g;_+=3){let v=f[_+0],x=f[_+1],M=f[_+2];l.push(v,x,x,M,M,v)}}else{let f=u.array;p=u.version;for(let _=0,g=f.length/3-1;_<g;_+=3){let v=_+0,x=_+1,M=_+2;l.push(v,x,x,M,M,v)}}let d=new(u.count>=65535?Bs:Os)(l,1);d.version=p;let m=s.get(c);m&&e.remove(m),s.set(c,d)}return{get:function(c,l){return r[l.id]===!0||(l.addEventListener("dispose",a),r[l.id]=!0,t.memory.geometries++),l},update:function(c){let l=c.attributes;for(let h in l)e.update(l[h],n.ARRAY_BUFFER)},getWireframeAttribute:function(c){let l=s.get(c);if(l){let h=c.index;h!==null&&l.version<h.version&&o(c)}else o(c);return s.get(c)}}}function xm(n,e,t){let i,r,s;this.setMode=function(a){i=a},this.setIndex=function(a){r=a.type,s=a.bytesPerElement},this.render=function(a,o){n.drawElements(i,o,r,a*s),t.update(o,i,1)},this.renderInstances=function(a,o,c){c!==0&&(n.drawElementsInstanced(i,o,r,a*s,c),t.update(o,i,c))},this.renderMultiDraw=function(a,o,c){if(c===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,o,0,r,a,0,c);let l=0;for(let h=0;h<c;h++)l+=o[h];t.update(l,i,1)}}function Mm(n){let e={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:{geometries:0,textures:0},render:e,programs:null,autoReset:!0,reset:function(){e.calls=0,e.triangles=0,e.points=0,e.lines=0},update:function(t,i,r){switch(e.calls++,i){case n.TRIANGLES:e.triangles+=r*(t/3);break;case n.LINES:e.lines+=r*(t/2);break;case n.LINE_STRIP:e.lines+=r*(t-1);break;case n.LINE_LOOP:e.lines+=r*t;break;case n.POINTS:e.points+=r*t;break;default:Le("WebGLInfo: Unknown draw mode:",i)}}}}function Sm(n,e,t){let i=new WeakMap,r=new it;return{update:function(s,a,o){let c=s.morphTargetInfluences,l=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,h=l!==void 0?l.length:0,u=i.get(a);if(u===void 0||u.count!==h){let N=function(){y.dispose(),i.delete(a),a.removeEventListener("dispose",N)};u!==void 0&&u.texture.dispose();let p=a.morphAttributes.position!==void 0,d=a.morphAttributes.normal!==void 0,m=a.morphAttributes.color!==void 0,f=a.morphAttributes.position||[],_=a.morphAttributes.normal||[],g=a.morphAttributes.color||[],v=0;p===!0&&(v=1),d===!0&&(v=2),m===!0&&(v=3);let x=a.attributes.position.count*v,M=1;x>e.maxTextureSize&&(M=Math.ceil(x/e.maxTextureSize),x=e.maxTextureSize);let b=new Float32Array(x*M*4*h),y=new Us(b,x,M,h);y.type=Sn,y.needsUpdate=!0;let C=4*v;for(let L=0;L<h;L++){let D=f[L],z=_[L],B=g[L],Z=x*M*4*L;for(let G=0;G<D.count;G++){let V=G*C;p===!0&&(r.fromBufferAttribute(D,G),b[Z+V+0]=r.x,b[Z+V+1]=r.y,b[Z+V+2]=r.z,b[Z+V+3]=0),d===!0&&(r.fromBufferAttribute(z,G),b[Z+V+4]=r.x,b[Z+V+5]=r.y,b[Z+V+6]=r.z,b[Z+V+7]=0),m===!0&&(r.fromBufferAttribute(B,G),b[Z+V+8]=r.x,b[Z+V+9]=r.y,b[Z+V+10]=r.z,b[Z+V+11]=B.itemSize===4?r.w:1)}}u={count:h,texture:y,size:new he(x,M)},i.set(a,u),a.addEventListener("dispose",N)}if(s.isInstancedMesh===!0&&s.morphTexture!==null)o.getUniforms().setValue(n,"morphTexture",s.morphTexture,t);else{let p=0;for(let m=0;m<c.length;m++)p+=c[m];let d=a.morphTargetsRelative?1:1-p;o.getUniforms().setValue(n,"morphTargetBaseInfluence",d),o.getUniforms().setValue(n,"morphTargetInfluences",c)}o.getUniforms().setValue(n,"morphTargetsTexture",u.texture,t),o.getUniforms().setValue(n,"morphTargetsTextureSize",u.size)}}}function bm(n,e,t,i,r){let s=new WeakMap;function a(o){let c=o.target;c.removeEventListener("dispose",a),i.releaseStatesOfObject(c),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:function(o){let c=r.render.frame,l=o.geometry,h=e.get(o,l);if(s.get(h)!==c&&(e.update(h),s.set(h,c)),o.isInstancedMesh&&(o.hasEventListener("dispose",a)===!1&&o.addEventListener("dispose",a),s.get(o)!==c&&(t.update(o.instanceMatrix,n.ARRAY_BUFFER),o.instanceColor!==null&&t.update(o.instanceColor,n.ARRAY_BUFFER),s.set(o,c))),o.isSkinnedMesh){let u=o.skeleton;s.get(u)!==c&&(u.update(),s.set(u,c))}return h},dispose:function(){s=new WeakMap}}}var Tm={[Lc]:"LINEAR_TONE_MAPPING",[Dc]:"REINHARD_TONE_MAPPING",[Nc]:"CINEON_TONE_MAPPING",[ns]:"ACES_FILMIC_TONE_MAPPING",[Fc]:"AGX_TONE_MAPPING",[Oc]:"NEUTRAL_TONE_MAPPING",[Uc]:"CUSTOM_TONE_MAPPING"};function Em(n,e,t,i,r,s){let a=new hn(e,t,{type:n,depthBuffer:r,stencilBuffer:s,samples:i?4:0,depthTexture:r?new fi(e,t):void 0}),o=new hn(e,t,{type:Zn,depthBuffer:!1,stencilBuffer:!1}),c=new rt;c.setAttribute("position",new Re([-1,3,0,-1,-1,0,3,-1,0],3)),c.setAttribute("uv",new Re([0,2,0,0,2,0],2));let l=new wo({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),h=new Tt(c,l),u=new Oi(-1,1,1,-1,0,1),p,d=null,m=null,f=!1,_=null,g=[],v=!1;this.setSize=function(x,M){a.setSize(x,M),o.setSize(x,M);for(let b=0;b<g.length;b++){let y=g[b];y.setSize&&y.setSize(x,M)}},this.setEffects=function(x){g=x,v=g.length>0&&g[0].isRenderPass===!0;let M=a.width,b=a.height;for(let y=0;y<g.length;y++){let C=g[y];C.setSize&&C.setSize(M,b)}},this.begin=function(x,M){if(f||x.toneMapping===Dn&&g.length===0)return!1;if(_=M,M!==null){let b=M.width,y=M.height;a.width===b&&a.height===y||this.setSize(b,y)}return v===!1&&x.setRenderTarget(a),p=x.toneMapping,x.toneMapping=Dn,!0},this.hasRenderPass=function(){return v},this.end=function(x,M){x.toneMapping=p,f=!0;let b=a,y=o;for(let C=0;C<g.length;C++){let N=g[C];if(N.enabled!==!1&&(N.render(x,y,b,M),N.needsSwap!==!1)){let L=b;b=y,y=L}}if(d!==x.outputColorSpace||m!==x.toneMapping){d=x.outputColorSpace,m=x.toneMapping,l.defines={},Ze.getTransfer(d)===tt&&(l.defines.SRGB_TRANSFER="");let C=Tm[m];C&&(l.defines[C]=""),l.needsUpdate=!0}l.uniforms.tDiffuse.value=b.texture,x.setRenderTarget(_),x.render(h,u),_=null,f=!1},this.isCompositing=function(){return f},this.dispose=function(){a.depthTexture&&a.depthTexture.dispose(),a.dispose(),o.dispose(),c.dispose(),l.dispose()}}var Pp=new $t,zh=new fi(1,1),Ip=new Us,Lp=new ho,Dp=new Gs,up=[],dp=[],pp=new Float32Array(16),fp=new Float32Array(9),mp=new Float32Array(4);function cs(n,e,t){let i=n[0];if(i<=0||i>0)return n;let r=e*t,s=up[r];if(s===void 0&&(s=new Float32Array(r),up[r]=s),e!==0){i.toArray(s,0);for(let a=1,o=0;a!==e;++a)o+=t,n[a].toArray(s,o)}return s}function Lt(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function Dt(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function ul(n,e){let t=dp[e];t===void 0&&(t=new Int32Array(e),dp[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function wm(n,e){let t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function Am(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Lt(t,e))return;n.uniform2fv(this.addr,e),Dt(t,e)}}function Cm(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)t[0]===e.r&&t[1]===e.g&&t[2]===e.b||(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Lt(t,e))return;n.uniform3fv(this.addr,e),Dt(t,e)}}function Rm(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Lt(t,e))return;n.uniform4fv(this.addr,e),Dt(t,e)}}function Pm(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Lt(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),Dt(t,e)}else{if(Lt(t,i))return;mp.set(i),n.uniformMatrix2fv(this.addr,!1,mp),Dt(t,i)}}function Im(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Lt(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),Dt(t,e)}else{if(Lt(t,i))return;fp.set(i),n.uniformMatrix3fv(this.addr,!1,fp),Dt(t,i)}}function Lm(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Lt(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),Dt(t,e)}else{if(Lt(t,i))return;pp.set(i),n.uniformMatrix4fv(this.addr,!1,pp),Dt(t,i)}}function Dm(n,e){let t=this.cache;t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function Nm(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Lt(t,e))return;n.uniform2iv(this.addr,e),Dt(t,e)}}function Um(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Lt(t,e))return;n.uniform3iv(this.addr,e),Dt(t,e)}}function Fm(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Lt(t,e))return;n.uniform4iv(this.addr,e),Dt(t,e)}}function Om(n,e){let t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function Bm(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Lt(t,e))return;n.uniform2uiv(this.addr,e),Dt(t,e)}}function zm(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Lt(t,e))return;n.uniform3uiv(this.addr,e),Dt(t,e)}}function km(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Lt(t,e))return;n.uniform4uiv(this.addr,e),Dt(t,e)}}function Gm(n,e,t){let i=this.cache,r=t.allocateTextureUnit(),s;i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),this.type===n.SAMPLER_2D_SHADOW?(zh.compareFunction=t.isReversedDepthBuffer()?rl:il,s=zh):s=Pp,t.setTexture2D(e||s,r)}function Vm(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture3D(e||Lp,r)}function Hm(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTextureCube(e||Dp,r)}function Wm(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture2DArray(e||Ip,r)}function Xm(n,e){n.uniform1fv(this.addr,e)}function jm(n,e){let t=cs(e,this.size,2);n.uniform2fv(this.addr,t)}function qm(n,e){let t=cs(e,this.size,3);n.uniform3fv(this.addr,t)}function Ym(n,e){let t=cs(e,this.size,4);n.uniform4fv(this.addr,t)}function Zm(n,e){let t=cs(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function Jm(n,e){let t=cs(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function Km(n,e){let t=cs(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function $m(n,e){n.uniform1iv(this.addr,e)}function Qm(n,e){n.uniform2iv(this.addr,e)}function eg(n,e){n.uniform3iv(this.addr,e)}function tg(n,e){n.uniform4iv(this.addr,e)}function ng(n,e){n.uniform1uiv(this.addr,e)}function ig(n,e){n.uniform2uiv(this.addr,e)}function rg(n,e){n.uniform3uiv(this.addr,e)}function sg(n,e){n.uniform4uiv(this.addr,e)}function ag(n,e,t){let i=this.cache,r=e.length,s=ul(t,r),a;Lt(i,s)||(n.uniform1iv(this.addr,s),Dt(i,s)),a=this.type===n.SAMPLER_2D_SHADOW?zh:Pp;for(let o=0;o!==r;++o)t.setTexture2D(e[o]||a,s[o])}function og(n,e,t){let i=this.cache,r=e.length,s=ul(t,r);Lt(i,s)||(n.uniform1iv(this.addr,s),Dt(i,s));for(let a=0;a!==r;++a)t.setTexture3D(e[a]||Lp,s[a])}function lg(n,e,t){let i=this.cache,r=e.length,s=ul(t,r);Lt(i,s)||(n.uniform1iv(this.addr,s),Dt(i,s));for(let a=0;a!==r;++a)t.setTextureCube(e[a]||Dp,s[a])}function cg(n,e,t){let i=this.cache,r=e.length,s=ul(t,r);Lt(i,s)||(n.uniform1iv(this.addr,s),Dt(i,s));for(let a=0;a!==r;++a)t.setTexture2DArray(e[a]||Ip,s[a])}var kh=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=(function(r){switch(r){case 5126:return wm;case 35664:return Am;case 35665:return Cm;case 35666:return Rm;case 35674:return Pm;case 35675:return Im;case 35676:return Lm;case 5124:case 35670:return Dm;case 35667:case 35671:return Nm;case 35668:case 35672:return Um;case 35669:case 35673:return Fm;case 5125:return Om;case 36294:return Bm;case 36295:return zm;case 36296:return km;case 35678:case 36198:case 36298:case 36306:case 35682:return Gm;case 35679:case 36299:case 36307:return Vm;case 35680:case 36300:case 36308:case 36293:return Hm;case 36289:case 36303:case 36311:case 36292:return Wm}})(t.type)}},Gh=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=(function(r){switch(r){case 5126:return Xm;case 35664:return jm;case 35665:return qm;case 35666:return Ym;case 35674:return Zm;case 35675:return Jm;case 35676:return Km;case 5124:case 35670:return $m;case 35667:case 35671:return Qm;case 35668:case 35672:return eg;case 35669:case 35673:return tg;case 5125:return ng;case 36294:return ig;case 36295:return rg;case 36296:return sg;case 35678:case 36198:case 36298:case 36306:case 35682:return ag;case 35679:case 36299:case 36307:return og;case 35680:case 36300:case 36308:case 36293:return lg;case 36289:case 36303:case 36311:case 36292:return cg}})(t.type)}},Vh=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){let r=this.seq;for(let s=0,a=r.length;s!==a;++s){let o=r[s];o.setValue(e,t[o.id],i)}}},Oh=/(\w+)(\])?(\[|\.)?/g;function gp(n,e){n.seq.push(e),n.map[e.id]=e}function hg(n,e,t){let i=n.name,r=i.length;for(Oh.lastIndex=0;;){let s=Oh.exec(i),a=Oh.lastIndex,o=s[1],c=s[2]==="]",l=s[3];if(c&&(o|=0),l===void 0||l==="["&&a+2===r){gp(t,l===void 0?new kh(o,n,e):new Gh(o,n,e));break}{let h=t.map[o];h===void 0&&(h=new Vh(o),gp(t,h)),t=h}}}var ls=class{constructor(e,t){this.seq=[],this.map={};let i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<i;++a){let o=e.getActiveUniform(t,a);hg(o,e.getUniformLocation(t,o.name),this)}let r=[],s=[];for(let a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(a):s.push(a);r.length>0&&(this.seq=r.concat(s))}setValue(e,t,i,r){let s=this.map[t];s!==void 0&&s.setValue(e,i,r)}setOptional(e,t,i){let r=t[i];r!==void 0&&this.setValue(e,i,r)}static upload(e,t,i,r){for(let s=0,a=t.length;s!==a;++s){let o=t[s],c=i[o.id];c.needsUpdate!==!1&&o.setValue(e,c.value,r)}}static seqWithValue(e,t){let i=[];for(let r=0,s=e.length;r!==s;++r){let a=e[r];a.id in t&&i.push(a)}return i}};function vp(n,e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}var ug=0,_p=new ke;function yp(n,e,t){let i=n.getShaderParameter(e,n.COMPILE_STATUS),r=(n.getShaderInfoLog(e)||"").trim();if(i&&r==="")return"";let s=/ERROR: 0:(\d+)/.exec(r);if(s){let a=parseInt(s[1]);return t.toUpperCase()+`

`+r+`

`+(function(o,c){let l=o.split(`
`),h=[],u=Math.max(c-6,0),p=Math.min(c+6,l.length);for(let d=u;d<p;d++){let m=d+1;h.push(`${m===c?">":" "} ${m}: ${l[d]}`)}return h.join(`
`)})(n.getShaderSource(e),a)}return r}function dg(n,e){let t=(function(i){Ze._getMatrix(_p,Ze.workingColorSpace,i);let r=`mat3( ${_p.elements.map(s=>s.toFixed(4))} )`;switch(Ze.getTransfer(i)){case Ds:return[r,"LinearTransferOETF"];case tt:return[r,"sRGBTransferOETF"];default:return Ie("WebGLProgram: Unsupported color space: ",i),[r,"LinearTransferOETF"]}})(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}var pg={[Lc]:"Linear",[Dc]:"Reinhard",[Nc]:"Cineon",[ns]:"ACESFilmic",[Fc]:"AgX",[Oc]:"Neutral",[Uc]:"Custom"};function fg(n,e){let t=pg[e];return t===void 0?(Ie("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+n+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var ol=new A;function mg(){return Ze.getLuminanceCoefficients(ol),["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${ol.x.toFixed(4)}, ${ol.y.toFixed(4)}, ${ol.z.toFixed(4)} );`,"	return dot( weights, rgb );","}"].join(`
`)}function ha(n){return n!==""}function xp(n,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function Mp(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var gg=/^[ \t]*#include +<([\w\d./]+)>/gm;function Hh(n){return n.replace(gg,_g)}var vg=new Map;function _g(n,e){let t=We[e];if(t===void 0){let i=vg.get(e);if(i===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");t=We[i],Ie('WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i)}return Hh(t)}var yg=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Sp(n){return n.replace(yg,xg)}function xg(n,e,t,i){let r="";for(let s=parseInt(e);s<parseInt(t);s++)r+=i.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return r}function bp(n){let e=`precision ${n.precision} float;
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
#define LOW_PRECISION`),e}var Mg={[ia]:"SHADOWMAP_TYPE_PCF",[Qr]:"SHADOWMAP_TYPE_VSM"},Sg={[is]:"ENVMAP_TYPE_CUBE",[lr]:"ENVMAP_TYPE_CUBE",[sa]:"ENVMAP_TYPE_CUBE_UV"},bg={[lr]:"ENVMAP_MODE_REFRACTION"},Tg={[Od]:"ENVMAP_BLENDING_MULTIPLY",[Bd]:"ENVMAP_BLENDING_MIX",[zd]:"ENVMAP_BLENDING_ADD"};function Eg(n,e,t,i){let r=n.getContext(),s=t.defines,a=t.vertexShader,o=t.fragmentShader,c=(function(z){return Mg[z.shadowMapType]||"SHADOWMAP_TYPE_BASIC"})(t),l=(function(z){return z.envMap===!1?"ENVMAP_TYPE_CUBE":Sg[z.envMapMode]||"ENVMAP_TYPE_CUBE"})(t),h=(function(z){return z.envMap===!1?"ENVMAP_MODE_REFLECTION":bg[z.envMapMode]||"ENVMAP_MODE_REFLECTION"})(t),u=(function(z){return z.envMap===!1?"ENVMAP_BLENDING_NONE":Tg[z.combine]||"ENVMAP_BLENDING_NONE"})(t),p=(function(z){let B=z.envMapCubeUVHeight;if(B===null)return null;let Z=Math.log2(B)-2,G=1/B;return{texelWidth:1/(3*Math.max(Math.pow(2,Z),112)),texelHeight:G,maxMip:Z}})(t),d=(function(z){return[z.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",z.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ha).join(`
`)})(t),m=(function(z){let B=[];for(let Z in z){let G=z[Z];G!==!1&&B.push("#define "+Z+" "+G)}return B.join(`
`)})(s),f=r.createProgram(),_,g,v=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(_=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,m].filter(ha).join(`
`),_.length>0&&(_+=`
`),g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,m].filter(ha).join(`
`),g.length>0&&(g+=`
`)):(_=[bp(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,m,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ha).join(`
`),g=[bp(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,m,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",p?"#define CUBEUV_TEXEL_WIDTH "+p.texelWidth:"",p?"#define CUBEUV_TEXEL_HEIGHT "+p.texelHeight:"",p?"#define CUBEUV_MAX_MIP "+p.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.numLightProbeGrids>0?"#define USE_LIGHT_PROBES_GRID":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Dn?"#define TONE_MAPPING":"",t.toneMapping!==Dn?We.tonemapping_pars_fragment:"",t.toneMapping!==Dn?fg("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",We.colorspace_pars_fragment,dg("linearToOutputTexel",t.outputColorSpace),mg(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(ha).join(`
`)),a=Hh(a),a=xp(a,t),a=Mp(a,t),o=Hh(o),o=xp(o,t),o=Mp(o,t),a=Sp(a),o=Sp(o),t.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,_=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,g=["#define varying in",t.glslVersion===Sh?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Sh?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+g);let x=v+_+a,M=v+g+o,b=vp(r,r.VERTEX_SHADER,x),y=vp(r,r.FRAGMENT_SHADER,M);function C(z){if(n.debug.checkShaderErrors){let B=r.getProgramInfoLog(f)||"",Z=r.getShaderInfoLog(b)||"",G=r.getShaderInfoLog(y)||"",V=B.trim(),J=Z.trim(),X=G.trim(),ae=!0,ve=!0;if(r.getProgramParameter(f,r.LINK_STATUS)===!1)if(ae=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(r,f,b,y);else{let te=yp(r,b,"vertex"),$=yp(r,y,"fragment");Le("WebGLProgram: Shader Error "+r.getError()+" - VALIDATE_STATUS "+r.getProgramParameter(f,r.VALIDATE_STATUS)+`

Material Name: `+z.name+`
Material Type: `+z.type+`

Program Info Log: `+V+`
`+te+`
`+$)}else V!==""?Ie("WebGLProgram: Program Info Log:",V):J!==""&&X!==""||(ve=!1);ve&&(z.diagnostics={runnable:ae,programLog:V,vertexShader:{log:J,prefix:_},fragmentShader:{log:X,prefix:g}})}r.deleteShader(b),r.deleteShader(y),N=new ls(r,f),L=(function(B,Z){let G={},V=B.getProgramParameter(Z,B.ACTIVE_ATTRIBUTES);for(let J=0;J<V;J++){let X=B.getActiveAttrib(Z,J),ae=X.name,ve=1;X.type===B.FLOAT_MAT2&&(ve=2),X.type===B.FLOAT_MAT3&&(ve=3),X.type===B.FLOAT_MAT4&&(ve=4),G[ae]={type:X.type,location:B.getAttribLocation(Z,ae),locationSize:ve}}return G})(r,f)}let N,L;r.attachShader(f,b),r.attachShader(f,y),t.index0AttributeName!==void 0?r.bindAttribLocation(f,0,t.index0AttributeName):t.hasPositionAttribute===!0&&r.bindAttribLocation(f,0,"position"),r.linkProgram(f),this.getUniforms=function(){return N===void 0&&C(this),N},this.getAttributes=function(){return L===void 0&&C(this),L};let D=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return D===!1&&(D=r.getProgramParameter(f,37297)),D},this.destroy=function(){i.releaseStatesOfProgram(this),r.deleteProgram(f),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=ug++,this.cacheKey=e,this.usedTimes=1,this.program=f,this.vertexShader=b,this.fragmentShader=y,this}var wg=0,Wh=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,i){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(i)===!1&&(r.add(i),i.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){let t=this.shaderCache,i=t.get(e);return i===void 0&&(i=new Xh(e),t.set(e,i)),i}},Xh=class{constructor(e){this.id=wg++,this.code=e,this.usedTimes=0}};function Ag(n,e,t,i,r,s){let a=new Hr,o=new Wh,c=new Set,l=[],h=new Map,u=i.logarithmicDepthBuffer,p=i.precision,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function m(f){return c.add(f),f===0?"uv":`uv${f}`}return{getParameters:function(f,_,g,v,x,M){let b=v.fog,y=x.geometry,C=f.isMeshStandardMaterial||f.isMeshLambertMaterial||f.isMeshPhongMaterial?v.environment:null,N=f.isMeshStandardMaterial||f.isMeshLambertMaterial&&!f.envMap||f.isMeshPhongMaterial&&!f.envMap,L=e.get(f.envMap||C,N),D=L&&L.mapping===sa?L.image.height:null,z=d[f.type];f.precision!==null&&(p=i.getMaxPrecision(f.precision),p!==f.precision&&Ie("WebGLProgram.getParameters:",f.precision,"not supported, using",p,"instead."));let B=y.morphAttributes.position||y.morphAttributes.normal||y.morphAttributes.color,Z=B!==void 0?B.length:0,G,V,J,X,ae=0;if(y.morphAttributes.position!==void 0&&(ae=1),y.morphAttributes.normal!==void 0&&(ae=2),y.morphAttributes.color!==void 0&&(ae=3),z){let En=Kn[z];G=En.vertexShader,V=En.fragmentShader}else{G=f.vertexShader,V=f.fragmentShader;let En=o.getVertexShaderStage(f),Xi=o.getFragmentShaderStage(f);o.update(f,En,Xi),J=En.id,X=Xi.id}let ve=n.getRenderTarget(),te=n.state.buffers.depth.getReversed(),$=x.isInstancedMesh===!0,ie=x.isBatchedMesh===!0,Q=!!f.map,oe=!!f.matcap,le=!!L,me=!!f.aoMap,Pe=!!f.lightMap,se=!!f.bumpMap&&f.wireframe===!1,I=!!f.normalMap,E=!!f.displacementMap,P=!!f.emissiveMap,O=!!f.metalnessMap,S=!!f.roughnessMap,F=f.anisotropy>0,U=f.clearcoat>0,R=f.dispersion>0,W=f.iridescence>0,q=f.sheen>0,ee=f.transmission>0,de=F&&!!f.anisotropyMap,be=U&&!!f.clearcoatMap,Te=U&&!!f.clearcoatNormalMap,_e=U&&!!f.clearcoatRoughnessMap,Ue=W&&!!f.iridescenceMap,ce=W&&!!f.iridescenceThicknessMap,pe=q&&!!f.sheenColorMap,ue=q&&!!f.sheenRoughnessMap,xe=!!f.specularMap,at=!!f.specularColorMap,et=!!f.specularIntensityMap,St=ee&&!!f.transmissionMap,Zt=ee&&!!f.thicknessMap,Ae=!!f.gradientMap,nt=!!f.alphaMap,je=f.alphaTest>0,Bt=!!f.alphaHash,ot=!!f.extensions,Pt=Dn;f.toneMapped&&(ve!==null&&ve.isXRRenderTarget!==!0||(Pt=n.toneMapping));let vt={shaderID:z,shaderType:f.type,shaderName:f.name,vertexShader:G,fragmentShader:V,defines:f.defines,customVertexShaderID:J,customFragmentShaderID:X,isRawShaderMaterial:f.isRawShaderMaterial===!0,glslVersion:f.glslVersion,precision:p,batching:ie,batchingColor:ie&&x._colorsTexture!==null,instancing:$,instancingColor:$&&x.instanceColor!==null,instancingMorph:$&&x.morphTexture!==null,outputColorSpace:ve===null?n.outputColorSpace:ve.isXRRenderTarget===!0?ve.texture.colorSpace:Ze.workingColorSpace,alphaToCoverage:!!f.alphaToCoverage,map:Q,matcap:oe,envMap:le,envMapMode:le&&L.mapping,envMapCubeUVHeight:D,aoMap:me,lightMap:Pe,bumpMap:se,normalMap:I,displacementMap:E,emissiveMap:P,normalMapObjectSpace:I&&f.normalMapType===Hd,normalMapTangentSpace:I&&f.normalMapType===Mh,packedNormalMap:I&&f.normalMapType===Mh&&(mn=f.normalMap.format,mn===hr||mn===tl||mn===nl),metalnessMap:O,roughnessMap:S,anisotropy:F,anisotropyMap:de,clearcoat:U,clearcoatMap:be,clearcoatNormalMap:Te,clearcoatRoughnessMap:_e,dispersion:R,iridescence:W,iridescenceMap:Ue,iridescenceThicknessMap:ce,sheen:q,sheenColorMap:pe,sheenRoughnessMap:ue,specularMap:xe,specularColorMap:at,specularIntensityMap:et,transmission:ee,transmissionMap:St,thicknessMap:Zt,gradientMap:Ae,opaque:f.transparent===!1&&f.blending===ra&&f.alphaToCoverage===!1,alphaMap:nt,alphaTest:je,alphaHash:Bt,combine:f.combine,mapUv:Q&&m(f.map.channel),aoMapUv:me&&m(f.aoMap.channel),lightMapUv:Pe&&m(f.lightMap.channel),bumpMapUv:se&&m(f.bumpMap.channel),normalMapUv:I&&m(f.normalMap.channel),displacementMapUv:E&&m(f.displacementMap.channel),emissiveMapUv:P&&m(f.emissiveMap.channel),metalnessMapUv:O&&m(f.metalnessMap.channel),roughnessMapUv:S&&m(f.roughnessMap.channel),anisotropyMapUv:de&&m(f.anisotropyMap.channel),clearcoatMapUv:be&&m(f.clearcoatMap.channel),clearcoatNormalMapUv:Te&&m(f.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:_e&&m(f.clearcoatRoughnessMap.channel),iridescenceMapUv:Ue&&m(f.iridescenceMap.channel),iridescenceThicknessMapUv:ce&&m(f.iridescenceThicknessMap.channel),sheenColorMapUv:pe&&m(f.sheenColorMap.channel),sheenRoughnessMapUv:ue&&m(f.sheenRoughnessMap.channel),specularMapUv:xe&&m(f.specularMap.channel),specularColorMapUv:at&&m(f.specularColorMap.channel),specularIntensityMapUv:et&&m(f.specularIntensityMap.channel),transmissionMapUv:St&&m(f.transmissionMap.channel),thicknessMapUv:Zt&&m(f.thicknessMap.channel),alphaMapUv:nt&&m(f.alphaMap.channel),vertexTangents:!!y.attributes.tangent&&(I||F),vertexNormals:!!y.attributes.normal,vertexColors:f.vertexColors,vertexAlphas:f.vertexColors===!0&&!!y.attributes.color&&y.attributes.color.itemSize===4,pointsUvs:x.isPoints===!0&&!!y.attributes.uv&&(Q||nt),fog:!!b,useFog:f.fog===!0,fogExp2:!!b&&b.isFogExp2,flatShading:f.wireframe===!1&&(f.flatShading===!0||y.attributes.normal===void 0&&I===!1&&(f.isMeshLambertMaterial||f.isMeshPhongMaterial||f.isMeshStandardMaterial||f.isMeshPhysicalMaterial)),sizeAttenuation:f.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:te,skinning:x.isSkinnedMesh===!0,hasPositionAttribute:y.attributes.position!==void 0,morphTargets:y.morphAttributes.position!==void 0,morphNormals:y.morphAttributes.normal!==void 0,morphColors:y.morphAttributes.color!==void 0,morphTargetsCount:Z,morphTextureStride:ae,numDirLights:_.directional.length,numPointLights:_.point.length,numSpotLights:_.spot.length,numSpotLightMaps:_.spotLightMap.length,numRectAreaLights:_.rectArea.length,numHemiLights:_.hemi.length,numDirLightShadows:_.directionalShadowMap.length,numPointLightShadows:_.pointShadowMap.length,numSpotLightShadows:_.spotShadowMap.length,numSpotLightShadowsWithMaps:_.numSpotLightShadowsWithMaps,numLightProbes:_.numLightProbes,numLightProbeGrids:M.length,numClippingPlanes:s.numPlanes,numClipIntersection:s.numIntersection,dithering:f.dithering,shadowMapEnabled:n.shadowMap.enabled&&g.length>0,shadowMapType:n.shadowMap.type,toneMapping:Pt,decodeVideoTexture:Q&&f.map.isVideoTexture===!0&&Ze.getTransfer(f.map.colorSpace)===tt,decodeVideoTextureEmissive:P&&f.emissiveMap.isVideoTexture===!0&&Ze.getTransfer(f.emissiveMap.colorSpace)===tt,premultipliedAlpha:f.premultipliedAlpha,doubleSided:f.side===jn,flipSided:f.side===tn,useDepthPacking:f.depthPacking>=0,depthPacking:f.depthPacking||0,index0AttributeName:f.index0AttributeName,extensionClipCullDistance:ot&&f.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(ot&&f.extensions.multiDraw===!0||ie)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:f.customProgramCacheKey()};var mn;return vt.vertexUv1s=c.has(1),vt.vertexUv2s=c.has(2),vt.vertexUv3s=c.has(3),c.clear(),vt},getProgramCacheKey:function(f){let _=[];if(f.shaderID?_.push(f.shaderID):(_.push(f.customVertexShaderID),_.push(f.customFragmentShaderID)),f.defines!==void 0)for(let g in f.defines)_.push(g),_.push(f.defines[g]);return f.isRawShaderMaterial===!1&&((function(g,v){g.push(v.precision),g.push(v.outputColorSpace),g.push(v.envMapMode),g.push(v.envMapCubeUVHeight),g.push(v.mapUv),g.push(v.alphaMapUv),g.push(v.lightMapUv),g.push(v.aoMapUv),g.push(v.bumpMapUv),g.push(v.normalMapUv),g.push(v.displacementMapUv),g.push(v.emissiveMapUv),g.push(v.metalnessMapUv),g.push(v.roughnessMapUv),g.push(v.anisotropyMapUv),g.push(v.clearcoatMapUv),g.push(v.clearcoatNormalMapUv),g.push(v.clearcoatRoughnessMapUv),g.push(v.iridescenceMapUv),g.push(v.iridescenceThicknessMapUv),g.push(v.sheenColorMapUv),g.push(v.sheenRoughnessMapUv),g.push(v.specularMapUv),g.push(v.specularColorMapUv),g.push(v.specularIntensityMapUv),g.push(v.transmissionMapUv),g.push(v.thicknessMapUv),g.push(v.combine),g.push(v.fogExp2),g.push(v.sizeAttenuation),g.push(v.morphTargetsCount),g.push(v.morphAttributeCount),g.push(v.numDirLights),g.push(v.numPointLights),g.push(v.numSpotLights),g.push(v.numSpotLightMaps),g.push(v.numHemiLights),g.push(v.numRectAreaLights),g.push(v.numDirLightShadows),g.push(v.numPointLightShadows),g.push(v.numSpotLightShadows),g.push(v.numSpotLightShadowsWithMaps),g.push(v.numLightProbes),g.push(v.shadowMapType),g.push(v.toneMapping),g.push(v.numClippingPlanes),g.push(v.numClipIntersection),g.push(v.depthPacking)})(_,f),(function(g,v){a.disableAll(),v.instancing&&a.enable(0),v.instancingColor&&a.enable(1),v.instancingMorph&&a.enable(2),v.matcap&&a.enable(3),v.envMap&&a.enable(4),v.normalMapObjectSpace&&a.enable(5),v.normalMapTangentSpace&&a.enable(6),v.clearcoat&&a.enable(7),v.iridescence&&a.enable(8),v.alphaTest&&a.enable(9),v.vertexColors&&a.enable(10),v.vertexAlphas&&a.enable(11),v.vertexUv1s&&a.enable(12),v.vertexUv2s&&a.enable(13),v.vertexUv3s&&a.enable(14),v.vertexTangents&&a.enable(15),v.anisotropy&&a.enable(16),v.alphaHash&&a.enable(17),v.batching&&a.enable(18),v.dispersion&&a.enable(19),v.batchingColor&&a.enable(20),v.gradientMap&&a.enable(21),v.packedNormalMap&&a.enable(22),v.vertexNormals&&a.enable(23),g.push(a.mask),a.disableAll(),v.fog&&a.enable(0),v.useFog&&a.enable(1),v.flatShading&&a.enable(2),v.logarithmicDepthBuffer&&a.enable(3),v.reversedDepthBuffer&&a.enable(4),v.skinning&&a.enable(5),v.morphTargets&&a.enable(6),v.morphNormals&&a.enable(7),v.morphColors&&a.enable(8),v.premultipliedAlpha&&a.enable(9),v.shadowMapEnabled&&a.enable(10),v.doubleSided&&a.enable(11),v.flipSided&&a.enable(12),v.useDepthPacking&&a.enable(13),v.dithering&&a.enable(14),v.transmission&&a.enable(15),v.sheen&&a.enable(16),v.opaque&&a.enable(17),v.pointsUvs&&a.enable(18),v.decodeVideoTexture&&a.enable(19),v.decodeVideoTextureEmissive&&a.enable(20),v.alphaToCoverage&&a.enable(21),v.numLightProbeGrids>0&&a.enable(22),v.hasPositionAttribute&&a.enable(23),g.push(a.mask)})(_,f),_.push(n.outputColorSpace)),_.push(f.customProgramCacheKey),_.join()},getUniforms:function(f){let _=d[f.type],g;if(_){let v=Kn[_];g=rp.clone(v.uniforms)}else g=f.uniforms;return g},acquireProgram:function(f,_){let g=h.get(_);return g!==void 0?++g.usedTimes:(g=new Eg(n,_,f,r),l.push(g),h.set(_,g)),g},releaseProgram:function(f){if(--f.usedTimes===0){let _=l.indexOf(f);l[_]=l[l.length-1],l.pop(),h.delete(f.cacheKey),f.destroy()}},releaseShaderCache:function(f){o.remove(f)},programs:l,dispose:function(){o.dispose()}}}function Cg(){let n=new WeakMap;return{has:function(e){return n.has(e)},get:function(e){let t=n.get(e);return t===void 0&&(t={},n.set(e,t)),t},remove:function(e){n.delete(e)},update:function(e,t,i){n.get(e)[t]=i},dispose:function(){n=new WeakMap}}}function Rg(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.materialVariant!==e.materialVariant?n.materialVariant-e.materialVariant:n.z!==e.z?n.z-e.z:n.id-e.id}function Tp(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function Ep(){let n=[],e=0,t=[],i=[],r=[];function s(o){let c=0;return o.isInstancedMesh&&(c+=2),o.isSkinnedMesh&&(c+=1),c}function a(o,c,l,h,u,p){let d=n[e];return d===void 0?(d={id:o.id,object:o,geometry:c,material:l,materialVariant:s(o),groupOrder:h,renderOrder:o.renderOrder,z:u,group:p},n[e]=d):(d.id=o.id,d.object=o,d.geometry=c,d.material=l,d.materialVariant=s(o),d.groupOrder=h,d.renderOrder=o.renderOrder,d.z=u,d.group=p),e++,d}return{opaque:t,transmissive:i,transparent:r,init:function(){e=0,t.length=0,i.length=0,r.length=0},push:function(o,c,l,h,u,p){let d=a(o,c,l,h,u,p);l.transmission>0?i.push(d):l.transparent===!0?r.push(d):t.push(d)},unshift:function(o,c,l,h,u,p){let d=a(o,c,l,h,u,p);l.transmission>0?i.unshift(d):l.transparent===!0?r.unshift(d):t.unshift(d)},finish:function(){for(let o=e,c=n.length;o<c;o++){let l=n[o];if(l.id===null)break;l.id=null,l.object=null,l.geometry=null,l.material=null,l.group=null}},sort:function(o,c,l){t.length>1&&t.sort(o||Rg),i.length>1&&i.sort(c||Tp),r.length>1&&r.sort(c||Tp),l&&(t.reverse(),i.reverse(),r.reverse())}}}function Pg(){let n=new WeakMap;return{get:function(e,t){let i=n.get(e),r;return i===void 0?(r=new Ep,n.set(e,[r])):t>=i.length?(r=new Ep,i.push(r)):r=i[t],r},dispose:function(){n=new WeakMap}}}function Ig(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new A,color:new Me};break;case"SpotLight":t={position:new A,direction:new A,color:new Me,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new A,color:new Me,distance:0,decay:0};break;case"HemisphereLight":t={direction:new A,skyColor:new Me,groundColor:new Me};break;case"RectAreaLight":t={color:new Me,position:new A,halfWidth:new A,halfHeight:new A}}return n[e.id]=t,t}}}var Lg=0;function Dg(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function Ng(n){let e=new Ig,t=(function(){let o={};return{get:function(c){if(o[c.id]!==void 0)return o[c.id];let l;switch(c.type){case"DirectionalLight":case"SpotLight":l={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new he};break;case"PointLight":l={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new he,shadowCameraNear:1,shadowCameraFar:1e3}}return o[c.id]=l,l}}})(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let o=0;o<9;o++)i.probe.push(new A);let r=new A,s=new Be,a=new Be;return{setup:function(o){let c=0,l=0,h=0;for(let C=0;C<9;C++)i.probe[C].set(0,0,0);let u=0,p=0,d=0,m=0,f=0,_=0,g=0,v=0,x=0,M=0,b=0;o.sort(Dg);for(let C=0,N=o.length;C<N;C++){let L=o[C],D=L.color,z=L.intensity,B=L.distance,Z=null;if(L.shadow&&L.shadow.map&&(Z=L.shadow.map.texture.format===hr?L.shadow.map.texture:L.shadow.map.depthTexture||L.shadow.map.texture),L.isAmbientLight)c+=D.r*z,l+=D.g*z,h+=D.b*z;else if(L.isLightProbe){for(let G=0;G<9;G++)i.probe[G].addScaledVector(L.sh.coefficients[G],z);b++}else if(L.isDirectionalLight){let G=e.get(L);if(G.color.copy(L.color).multiplyScalar(L.intensity),L.castShadow){let V=L.shadow,J=t.get(L);J.shadowIntensity=V.intensity,J.shadowBias=V.bias,J.shadowNormalBias=V.normalBias,J.shadowRadius=V.radius,J.shadowMapSize=V.mapSize,i.directionalShadow[u]=J,i.directionalShadowMap[u]=Z,i.directionalShadowMatrix[u]=L.shadow.matrix,_++}i.directional[u]=G,u++}else if(L.isSpotLight){let G=e.get(L);G.position.setFromMatrixPosition(L.matrixWorld),G.color.copy(D).multiplyScalar(z),G.distance=B,G.coneCos=Math.cos(L.angle),G.penumbraCos=Math.cos(L.angle*(1-L.penumbra)),G.decay=L.decay,i.spot[d]=G;let V=L.shadow;if(L.map&&(i.spotLightMap[x]=L.map,x++,V.updateMatrices(L),L.castShadow&&M++),i.spotLightMatrix[d]=V.matrix,L.castShadow){let J=t.get(L);J.shadowIntensity=V.intensity,J.shadowBias=V.bias,J.shadowNormalBias=V.normalBias,J.shadowRadius=V.radius,J.shadowMapSize=V.mapSize,i.spotShadow[d]=J,i.spotShadowMap[d]=Z,v++}d++}else if(L.isRectAreaLight){let G=e.get(L);G.color.copy(D).multiplyScalar(z),G.halfWidth.set(.5*L.width,0,0),G.halfHeight.set(0,.5*L.height,0),i.rectArea[m]=G,m++}else if(L.isPointLight){let G=e.get(L);if(G.color.copy(L.color).multiplyScalar(L.intensity),G.distance=L.distance,G.decay=L.decay,L.castShadow){let V=L.shadow,J=t.get(L);J.shadowIntensity=V.intensity,J.shadowBias=V.bias,J.shadowNormalBias=V.normalBias,J.shadowRadius=V.radius,J.shadowMapSize=V.mapSize,J.shadowCameraNear=V.camera.near,J.shadowCameraFar=V.camera.far,i.pointShadow[p]=J,i.pointShadowMap[p]=Z,i.pointShadowMatrix[p]=L.shadow.matrix,g++}i.point[p]=G,p++}else if(L.isHemisphereLight){let G=e.get(L);G.skyColor.copy(L.color).multiplyScalar(z),G.groundColor.copy(L.groundColor).multiplyScalar(z),i.hemi[f]=G,f++}}m>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=ge.LTC_FLOAT_1,i.rectAreaLTC2=ge.LTC_FLOAT_2):(i.rectAreaLTC1=ge.LTC_HALF_1,i.rectAreaLTC2=ge.LTC_HALF_2)),i.ambient[0]=c,i.ambient[1]=l,i.ambient[2]=h;let y=i.hash;y.directionalLength===u&&y.pointLength===p&&y.spotLength===d&&y.rectAreaLength===m&&y.hemiLength===f&&y.numDirectionalShadows===_&&y.numPointShadows===g&&y.numSpotShadows===v&&y.numSpotMaps===x&&y.numLightProbes===b||(i.directional.length=u,i.spot.length=d,i.rectArea.length=m,i.point.length=p,i.hemi.length=f,i.directionalShadow.length=_,i.directionalShadowMap.length=_,i.pointShadow.length=g,i.pointShadowMap.length=g,i.spotShadow.length=v,i.spotShadowMap.length=v,i.directionalShadowMatrix.length=_,i.pointShadowMatrix.length=g,i.spotLightMatrix.length=v+x-M,i.spotLightMap.length=x,i.numSpotLightShadowsWithMaps=M,i.numLightProbes=b,y.directionalLength=u,y.pointLength=p,y.spotLength=d,y.rectAreaLength=m,y.hemiLength=f,y.numDirectionalShadows=_,y.numPointShadows=g,y.numSpotShadows=v,y.numSpotMaps=x,y.numLightProbes=b,i.version=Lg++)},setupView:function(o,c){let l=0,h=0,u=0,p=0,d=0,m=c.matrixWorldInverse;for(let f=0,_=o.length;f<_;f++){let g=o[f];if(g.isDirectionalLight){let v=i.directional[l];v.direction.setFromMatrixPosition(g.matrixWorld),r.setFromMatrixPosition(g.target.matrixWorld),v.direction.sub(r),v.direction.transformDirection(m),l++}else if(g.isSpotLight){let v=i.spot[u];v.position.setFromMatrixPosition(g.matrixWorld),v.position.applyMatrix4(m),v.direction.setFromMatrixPosition(g.matrixWorld),r.setFromMatrixPosition(g.target.matrixWorld),v.direction.sub(r),v.direction.transformDirection(m),u++}else if(g.isRectAreaLight){let v=i.rectArea[p];v.position.setFromMatrixPosition(g.matrixWorld),v.position.applyMatrix4(m),a.identity(),s.copy(g.matrixWorld),s.premultiply(m),a.extractRotation(s),v.halfWidth.set(.5*g.width,0,0),v.halfHeight.set(0,.5*g.height,0),v.halfWidth.applyMatrix4(a),v.halfHeight.applyMatrix4(a),p++}else if(g.isPointLight){let v=i.point[h];v.position.setFromMatrixPosition(g.matrixWorld),v.position.applyMatrix4(m),h++}else if(g.isHemisphereLight){let v=i.hemi[d];v.direction.setFromMatrixPosition(g.matrixWorld),v.direction.transformDirection(m),d++}}},state:i}}function wp(n){let e=new Ng(n),t=[],i=[],r=[],s={lightsArray:t,shadowsArray:i,lightProbeGridArray:r,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:function(a){s.camera=a,t.length=0,i.length=0,r.length=0},state:s,setupLights:function(){e.setup(t)},setupLightsView:function(a){e.setupView(t,a)},pushLight:function(a){t.push(a)},pushShadow:function(a){i.push(a)},pushLightProbeGrid:function(a){r.push(a)}}}function Ug(n){let e=new WeakMap;return{get:function(t,i=0){let r=e.get(t),s;return r===void 0?(s=new wp(n),e.set(t,[s])):i>=r.length?(s=new wp(n),r.push(s)):s=r[i],s},dispose:function(){e=new WeakMap}}}var Fg=[new A(1,0,0),new A(-1,0,0),new A(0,1,0),new A(0,-1,0),new A(0,0,1),new A(0,0,-1)],Og=[new A(0,-1,0),new A(0,-1,0),new A(0,0,1),new A(0,0,-1),new A(0,-1,0),new A(0,-1,0)],Ap=new Be,ua=new A,Bh=new A;function Bg(n,e,t){let i=new pi,r=new he,s=new he,a=new it,o=new Ao,c=new Co,l={},h=t.maxTextureSize,u={[es]:tn,[tn]:es,[jn]:jn},p=new pn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new he},radius:{value:4}},vertexShader:`void main() {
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
}`}),d=p.clone();d.defines.HORIZONTAL_PASS=1;let m=new rt;m.setAttribute("position",new Qt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let f=new Tt(m,p),_=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=ia;let g=this.type;function v(y,C){let N=e.update(f);p.defines.VSM_SAMPLES!==y.blurSamples&&(p.defines.VSM_SAMPLES=y.blurSamples,d.defines.VSM_SAMPLES=y.blurSamples,p.needsUpdate=!0,d.needsUpdate=!0),y.mapPass===null&&(y.mapPass=new hn(r.x,r.y,{format:hr,type:Zn})),p.uniforms.shadow_pass.value=y.map.depthTexture,p.uniforms.resolution.value=y.mapSize,p.uniforms.radius.value=y.radius,n.setRenderTarget(y.mapPass),n.clear(),n.renderBufferDirect(C,null,N,p,f,null),d.uniforms.shadow_pass.value=y.mapPass.texture,d.uniforms.resolution.value=y.mapSize,d.uniforms.radius.value=y.radius,n.setRenderTarget(y.map),n.clear(),n.renderBufferDirect(C,null,N,d,f,null)}function x(y,C,N,L){let D=null,z=N.isPointLight===!0?y.customDistanceMaterial:y.customDepthMaterial;if(z!==void 0)D=z;else if(D=N.isPointLight===!0?c:o,n.localClippingEnabled&&C.clipShadows===!0&&Array.isArray(C.clippingPlanes)&&C.clippingPlanes.length!==0||C.displacementMap&&C.displacementScale!==0||C.alphaMap&&C.alphaTest>0||C.map&&C.alphaTest>0||C.alphaToCoverage===!0){let B=D.uuid,Z=C.uuid,G=l[B];G===void 0&&(G={},l[B]=G);let V=G[Z];V===void 0&&(V=D.clone(),G[Z]=V,C.addEventListener("dispose",b)),D=V}return D.visible=C.visible,D.wireframe=C.wireframe,D.side=L===Qr?C.shadowSide!==null?C.shadowSide:C.side:C.shadowSide!==null?C.shadowSide:u[C.side],D.alphaMap=C.alphaMap,D.alphaTest=C.alphaToCoverage===!0?.5:C.alphaTest,D.map=C.map,D.clipShadows=C.clipShadows,D.clippingPlanes=C.clippingPlanes,D.clipIntersection=C.clipIntersection,D.displacementMap=C.displacementMap,D.displacementScale=C.displacementScale,D.displacementBias=C.displacementBias,D.wireframeLinewidth=C.wireframeLinewidth,D.linewidth=C.linewidth,N.isPointLight===!0&&D.isMeshDistanceMaterial===!0&&(n.properties.get(D).light=N),D}function M(y,C,N,L,D){if(y.visible===!1)return;if(y.layers.test(C.layers)&&(y.isMesh||y.isLine||y.isPoints)&&(y.castShadow||y.receiveShadow&&D===Qr)&&(!y.frustumCulled||i.intersectsObject(y))){y.modelViewMatrix.multiplyMatrices(N.matrixWorldInverse,y.matrixWorld);let B=e.update(y),Z=y.material;if(Array.isArray(Z)){let G=B.groups;for(let V=0,J=G.length;V<J;V++){let X=G[V],ae=Z[X.materialIndex];if(ae&&ae.visible){let ve=x(y,ae,L,D);y.onBeforeShadow(n,y,C,N,B,ve,X),n.renderBufferDirect(N,null,B,ve,y,X),y.onAfterShadow(n,y,C,N,B,ve,X)}}}else if(Z.visible){let G=x(y,Z,L,D);y.onBeforeShadow(n,y,C,N,B,G,null),n.renderBufferDirect(N,null,B,G,y,null),y.onAfterShadow(n,y,C,N,B,G,null)}}let z=y.children;for(let B=0,Z=z.length;B<Z;B++)M(z[B],C,N,L,D)}function b(y){y.target.removeEventListener("dispose",b);for(let C in l){let N=l[C],L=y.target.uuid;L in N&&(N[L].dispose(),delete N[L])}}this.render=function(y,C,N){if(_.enabled===!1||_.autoUpdate===!1&&_.needsUpdate===!1||y.length===0)return;this.type===Vo&&(Ie("WebGLShadowMap: PCFSoftShadowMap has been deprecated. Using PCFShadowMap instead."),this.type=ia);let L=n.getRenderTarget(),D=n.getActiveCubeFace(),z=n.getActiveMipmapLevel(),B=n.state;B.setBlending(qn),B.buffers.depth.getReversed()===!0?B.buffers.color.setClear(0,0,0,0):B.buffers.color.setClear(1,1,1,1),B.buffers.depth.setTest(!0),B.setScissorTest(!1);let Z=g!==this.type;Z&&C.traverse(function(G){G.material&&(Array.isArray(G.material)?G.material.forEach(V=>V.needsUpdate=!0):G.material.needsUpdate=!0)});for(let G=0,V=y.length;G<V;G++){let J=y[G],X=J.shadow;if(X===void 0){Ie("WebGLShadowMap:",J,"has no shadow.");continue}if(X.autoUpdate===!1&&X.needsUpdate===!1)continue;r.copy(X.mapSize);let ae=X.getFrameExtents();r.multiply(ae),s.copy(X.mapSize),(r.x>h||r.y>h)&&(r.x>h&&(s.x=Math.floor(h/ae.x),r.x=s.x*ae.x,X.mapSize.x=s.x),r.y>h&&(s.y=Math.floor(h/ae.y),r.y=s.y*ae.y,X.mapSize.y=s.y));let ve=n.state.buffers.depth.getReversed();if(X.camera._reversedDepth=ve,X.map===null||Z===!0){if(X.map!==null&&(X.map.depthTexture!==null&&(X.map.depthTexture.dispose(),X.map.depthTexture=null),X.map.dispose()),this.type===Qr){if(J.isPointLight){Ie("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}X.map=new hn(r.x,r.y,{format:hr,type:Zn,minFilter:Rt,magFilter:Rt,generateMipmaps:!1}),X.map.texture.name=J.name+".shadowMap",X.map.depthTexture=new fi(r.x,r.y,Sn),X.map.depthTexture.name=J.name+".shadowMapDepth",X.map.depthTexture.format=zi,X.map.depthTexture.compareFunction=null,X.map.depthTexture.minFilter=_n,X.map.depthTexture.magFilter=_n}else J.isPointLight?(X.map=new hl(r.x),X.map.depthTexture=new po(r.x,vi)):(X.map=new hn(r.x,r.y),X.map.depthTexture=new fi(r.x,r.y,vi)),X.map.depthTexture.name=J.name+".shadowMap",X.map.depthTexture.format=zi,this.type===ia?(X.map.depthTexture.compareFunction=ve?rl:il,X.map.depthTexture.minFilter=Rt,X.map.depthTexture.magFilter=Rt):(X.map.depthTexture.compareFunction=null,X.map.depthTexture.minFilter=_n,X.map.depthTexture.magFilter=_n);X.camera.updateProjectionMatrix()}let te=X.map.isWebGLCubeRenderTarget?6:1;for(let $=0;$<te;$++){if(X.map.isWebGLCubeRenderTarget)n.setRenderTarget(X.map,$),n.clear();else{$===0&&(n.setRenderTarget(X.map),n.clear());let ie=X.getViewport($);a.set(s.x*ie.x,s.y*ie.y,s.x*ie.z,s.y*ie.w),B.viewport(a)}if(J.isPointLight){let ie=X.camera,Q=X.matrix,oe=J.distance||ie.far;oe!==ie.far&&(ie.far=oe,ie.updateProjectionMatrix()),ua.setFromMatrixPosition(J.matrixWorld),ie.position.copy(ua),Bh.copy(ie.position),Bh.add(Fg[$]),ie.up.copy(Og[$]),ie.lookAt(Bh),ie.updateMatrixWorld(),Q.makeTranslation(-ua.x,-ua.y,-ua.z),Ap.multiplyMatrices(ie.projectionMatrix,ie.matrixWorldInverse),X._frustum.setFromProjectionMatrix(Ap,ie.coordinateSystem,ie.reversedDepth)}else X.updateMatrices(J);i=X.getFrustum(),M(C,N,X.camera,J,this.type)}X.isPointLightShadow!==!0&&this.type===Qr&&v(X,N),X.needsUpdate=!1}g=this.type,_.needsUpdate=!1,n.setRenderTarget(L,D,z)}}function zg(n,e){let t=new function(){let S=!1,F=new it,U=null,R=new it(0,0,0,0);return{setMask:function(W){U===W||S||(n.colorMask(W,W,W,W),U=W)},setLocked:function(W){S=W},setClear:function(W,q,ee,de,be){be===!0&&(W*=de,q*=de,ee*=de),F.set(W,q,ee,de),R.equals(F)===!1&&(n.clearColor(W,q,ee,de),R.copy(F))},reset:function(){S=!1,U=null,R.set(-1,0,0,0)}}},i=new function(){let S=!1,F=!1,U=null,R=null,W=null;return{setReversed:function(q){if(F!==q){let ee=e.get("EXT_clip_control");q?ee.clipControlEXT(ee.LOWER_LEFT_EXT,ee.ZERO_TO_ONE_EXT):ee.clipControlEXT(ee.LOWER_LEFT_EXT,ee.NEGATIVE_ONE_TO_ONE_EXT),F=q;let de=W;W=null,this.setClear(de)}},getReversed:function(){return F},setTest:function(q){q?le(n.DEPTH_TEST):me(n.DEPTH_TEST)},setMask:function(q){U===q||S||(n.depthMask(q),U=q)},setFunc:function(q){if(F&&(q=Qd[q]),R!==q){switch(q){case Ec:n.depthFunc(n.NEVER);break;case wc:n.depthFunc(n.ALWAYS);break;case Ac:n.depthFunc(n.LESS);break;case Ho:n.depthFunc(n.LEQUAL);break;case Cc:n.depthFunc(n.EQUAL);break;case Rc:n.depthFunc(n.GEQUAL);break;case Pc:n.depthFunc(n.GREATER);break;case Ic:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}R=q}},setLocked:function(q){S=q},setClear:function(q){W!==q&&(W=q,F&&(q=1-q),n.clearDepth(q))},reset:function(){S=!1,U=null,R=null,W=null,F=!1}}},r=new function(){let S=!1,F=null,U=null,R=null,W=null,q=null,ee=null,de=null,be=null;return{setTest:function(Te){S||(Te?le(n.STENCIL_TEST):me(n.STENCIL_TEST))},setMask:function(Te){F===Te||S||(n.stencilMask(Te),F=Te)},setFunc:function(Te,_e,Ue){U===Te&&R===_e&&W===Ue||(n.stencilFunc(Te,_e,Ue),U=Te,R=_e,W=Ue)},setOp:function(Te,_e,Ue){q===Te&&ee===_e&&de===Ue||(n.stencilOp(Te,_e,Ue),q=Te,ee=_e,de=Ue)},setLocked:function(Te){S=Te},setClear:function(Te){be!==Te&&(n.clearStencil(Te),be=Te)},reset:function(){S=!1,F=null,U=null,R=null,W=null,q=null,ee=null,de=null,be=null}}},s=new WeakMap,a=new WeakMap,o={},c={},l={},h=new WeakMap,u=[],p=null,d=!1,m=null,f=null,_=null,g=null,v=null,x=null,M=null,b=new Me(0,0,0),y=0,C=!1,N=null,L=null,D=null,z=null,B=null,Z=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),G=!1,V=0,J=n.getParameter(n.VERSION);J.indexOf("WebGL")!==-1?(V=parseFloat(/^WebGL (\d)/.exec(J)[1]),G=V>=1):J.indexOf("OpenGL ES")!==-1&&(V=parseFloat(/^OpenGL ES (\d)/.exec(J)[1]),G=V>=2);let X=null,ae={},ve=n.getParameter(n.SCISSOR_BOX),te=n.getParameter(n.VIEWPORT),$=new it().fromArray(ve),ie=new it().fromArray(te);function Q(S,F,U,R){let W=new Uint8Array(4),q=n.createTexture();n.bindTexture(S,q),n.texParameteri(S,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(S,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let ee=0;ee<U;ee++)S===n.TEXTURE_3D||S===n.TEXTURE_2D_ARRAY?n.texImage3D(F,0,n.RGBA,1,1,R,0,n.RGBA,n.UNSIGNED_BYTE,W):n.texImage2D(F+ee,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,W);return q}let oe={};function le(S){o[S]!==!0&&(n.enable(S),o[S]=!0)}function me(S){o[S]!==!1&&(n.disable(S),o[S]=!1)}oe[n.TEXTURE_2D]=Q(n.TEXTURE_2D,n.TEXTURE_2D,1),oe[n.TEXTURE_CUBE_MAP]=Q(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),oe[n.TEXTURE_2D_ARRAY]=Q(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),oe[n.TEXTURE_3D]=Q(n.TEXTURE_3D,n.TEXTURE_3D,1,1),t.setClear(0,0,0,1),i.setClear(1),r.setClear(0),le(n.DEPTH_TEST),i.setFunc(Ho),E(!1),P(Mc),le(n.CULL_FACE),I(qn);let Pe={[ts]:n.FUNC_ADD,[_d]:n.FUNC_SUBTRACT,[yd]:n.FUNC_REVERSE_SUBTRACT};Pe[xd]=n.MIN,Pe[Md]=n.MAX;let se={[Sd]:n.ZERO,[bd]:n.ONE,[Td]:n.SRC_COLOR,[wd]:n.SRC_ALPHA,[Ld]:n.SRC_ALPHA_SATURATE,[Pd]:n.DST_COLOR,[Cd]:n.DST_ALPHA,[Ed]:n.ONE_MINUS_SRC_COLOR,[Ad]:n.ONE_MINUS_SRC_ALPHA,[Id]:n.ONE_MINUS_DST_COLOR,[Rd]:n.ONE_MINUS_DST_ALPHA,[Dd]:n.CONSTANT_COLOR,[Nd]:n.ONE_MINUS_CONSTANT_COLOR,[Ud]:n.CONSTANT_ALPHA,[Fd]:n.ONE_MINUS_CONSTANT_ALPHA};function I(S,F,U,R,W,q,ee,de,be,Te){if(S!==qn){if(d===!1&&(le(n.BLEND),d=!0),S===vd)W=W||F,q=q||U,ee=ee||R,F===f&&W===v||(n.blendEquationSeparate(Pe[F],Pe[W]),f=F,v=W),U===_&&R===g&&q===x&&ee===M||(n.blendFuncSeparate(se[U],se[R],se[q],se[ee]),_=U,g=R,x=q,M=ee),de.equals(b)!==!1&&be===y||(n.blendColor(de.r,de.g,de.b,be),b.copy(de),y=be),m=S,C=!1;else if(S!==m||Te!==C){if(f===ts&&v===ts||(n.blendEquation(n.FUNC_ADD),f=ts,v=ts),Te)switch(S){case ra:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Sc:n.blendFunc(n.ONE,n.ONE);break;case bc:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Tc:n.blendFuncSeparate(n.DST_COLOR,n.ONE_MINUS_SRC_ALPHA,n.ZERO,n.ONE);break;default:Le("WebGLState: Invalid blending: ",S)}else switch(S){case ra:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Sc:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ONE,n.ONE);break;case bc:Le("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Tc:Le("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Le("WebGLState: Invalid blending: ",S)}_=null,g=null,x=null,M=null,b.set(0,0,0),y=0,m=S,C=Te}}else d===!0&&(me(n.BLEND),d=!1)}function E(S){N!==S&&(S?n.frontFace(n.CW):n.frontFace(n.CCW),N=S)}function P(S){S!==md?(le(n.CULL_FACE),S!==L&&(S===Mc?n.cullFace(n.BACK):S===gd?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):me(n.CULL_FACE),L=S}function O(S,F,U){S?(le(n.POLYGON_OFFSET_FILL),z===F&&B===U||(z=F,B=U,i.getReversed()&&(F=-F),n.polygonOffset(F,U))):me(n.POLYGON_OFFSET_FILL)}return{buffers:{color:t,depth:i,stencil:r},enable:le,disable:me,bindFramebuffer:function(S,F){return l[S]!==F&&(n.bindFramebuffer(S,F),l[S]=F,S===n.DRAW_FRAMEBUFFER&&(l[n.FRAMEBUFFER]=F),S===n.FRAMEBUFFER&&(l[n.DRAW_FRAMEBUFFER]=F),!0)},drawBuffers:function(S,F){let U=u,R=!1;if(S){U=h.get(F),U===void 0&&(U=[],h.set(F,U));let W=S.textures;if(U.length!==W.length||U[0]!==n.COLOR_ATTACHMENT0){for(let q=0,ee=W.length;q<ee;q++)U[q]=n.COLOR_ATTACHMENT0+q;U.length=W.length,R=!0}}else U[0]!==n.BACK&&(U[0]=n.BACK,R=!0);R&&n.drawBuffers(U)},useProgram:function(S){return p!==S&&(n.useProgram(S),p=S,!0)},setBlending:I,setMaterial:function(S,F){S.side===jn?me(n.CULL_FACE):le(n.CULL_FACE);let U=S.side===tn;F&&(U=!U),E(U),S.blending===ra&&S.transparent===!1?I(qn):I(S.blending,S.blendEquation,S.blendSrc,S.blendDst,S.blendEquationAlpha,S.blendSrcAlpha,S.blendDstAlpha,S.blendColor,S.blendAlpha,S.premultipliedAlpha),i.setFunc(S.depthFunc),i.setTest(S.depthTest),i.setMask(S.depthWrite),t.setMask(S.colorWrite);let R=S.stencilWrite;r.setTest(R),R&&(r.setMask(S.stencilWriteMask),r.setFunc(S.stencilFunc,S.stencilRef,S.stencilFuncMask),r.setOp(S.stencilFail,S.stencilZFail,S.stencilZPass)),O(S.polygonOffset,S.polygonOffsetFactor,S.polygonOffsetUnits),S.alphaToCoverage===!0?le(n.SAMPLE_ALPHA_TO_COVERAGE):me(n.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:E,setCullFace:P,setLineWidth:function(S){S!==D&&(G&&n.lineWidth(S),D=S)},setPolygonOffset:O,setScissorTest:function(S){S?le(n.SCISSOR_TEST):me(n.SCISSOR_TEST)},activeTexture:function(S){S===void 0&&(S=n.TEXTURE0+Z-1),X!==S&&(n.activeTexture(S),X=S)},bindTexture:function(S,F,U){U===void 0&&(U=X===null?n.TEXTURE0+Z-1:X);let R=ae[U];R===void 0&&(R={type:void 0,texture:void 0},ae[U]=R),R.type===S&&R.texture===F||(X!==U&&(n.activeTexture(U),X=U),n.bindTexture(S,F||oe[S]),R.type=S,R.texture=F)},unbindTexture:function(){let S=ae[X];S!==void 0&&S.type!==void 0&&(n.bindTexture(S.type,null),S.type=void 0,S.texture=void 0)},compressedTexImage2D:function(){try{n.compressedTexImage2D(...arguments)}catch(S){Le("WebGLState:",S)}},compressedTexImage3D:function(){try{n.compressedTexImage3D(...arguments)}catch(S){Le("WebGLState:",S)}},texImage2D:function(){try{n.texImage2D(...arguments)}catch(S){Le("WebGLState:",S)}},texImage3D:function(){try{n.texImage3D(...arguments)}catch(S){Le("WebGLState:",S)}},pixelStorei:function(S,F){c[S]!==F&&(n.pixelStorei(S,F),c[S]=F)},getParameter:function(S){return c[S]!==void 0?c[S]:n.getParameter(S)},updateUBOMapping:function(S,F){let U=a.get(F);U===void 0&&(U=new WeakMap,a.set(F,U));let R=U.get(S);R===void 0&&(R=n.getUniformBlockIndex(F,S.name),U.set(S,R))},uniformBlockBinding:function(S,F){let U=a.get(F).get(S);s.get(F)!==U&&(n.uniformBlockBinding(F,U,S.__bindingPointIndex),s.set(F,U))},texStorage2D:function(){try{n.texStorage2D(...arguments)}catch(S){Le("WebGLState:",S)}},texStorage3D:function(){try{n.texStorage3D(...arguments)}catch(S){Le("WebGLState:",S)}},texSubImage2D:function(){try{n.texSubImage2D(...arguments)}catch(S){Le("WebGLState:",S)}},texSubImage3D:function(){try{n.texSubImage3D(...arguments)}catch(S){Le("WebGLState:",S)}},compressedTexSubImage2D:function(){try{n.compressedTexSubImage2D(...arguments)}catch(S){Le("WebGLState:",S)}},compressedTexSubImage3D:function(){try{n.compressedTexSubImage3D(...arguments)}catch(S){Le("WebGLState:",S)}},scissor:function(S){$.equals(S)===!1&&(n.scissor(S.x,S.y,S.z,S.w),$.copy(S))},viewport:function(S){ie.equals(S)===!1&&(n.viewport(S.x,S.y,S.z,S.w),ie.copy(S))},reset:function(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),i.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),n.pixelStorei(n.PACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,n.BROWSER_DEFAULT_WEBGL),n.pixelStorei(n.PACK_ROW_LENGTH,0),n.pixelStorei(n.PACK_SKIP_PIXELS,0),n.pixelStorei(n.PACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_ROW_LENGTH,0),n.pixelStorei(n.UNPACK_IMAGE_HEIGHT,0),n.pixelStorei(n.UNPACK_SKIP_PIXELS,0),n.pixelStorei(n.UNPACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_SKIP_IMAGES,0),o={},c={},X=null,ae={},l={},h=new WeakMap,u=[],p=null,d=!1,m=null,f=null,_=null,g=null,v=null,x=null,M=null,b=new Me(0,0,0),y=0,C=!1,N=null,L=null,D=null,z=null,B=null,$.set(0,0,n.canvas.width,n.canvas.height),ie.set(0,0,n.canvas.width,n.canvas.height),t.reset(),i.reset(),r.reset()}}}function kg(n,e,t,i,r,s,a){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator<"u"&&/OculusBrowser/g.test(navigator.userAgent),l=new he,h=new WeakMap,u=new Set,p,d=new WeakMap,m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function f(I,E){return m?new OffscreenCanvas(I,E):Ns("canvas")}function _(I,E,P){let O=1,S=se(I);if((S.width>P||S.height>P)&&(O=P/Math.max(S.width,S.height)),O<1){if(typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&I instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&I instanceof ImageBitmap||typeof VideoFrame<"u"&&I instanceof VideoFrame){let F=Math.floor(O*S.width),U=Math.floor(O*S.height);p===void 0&&(p=f(F,U));let R=E?f(F,U):p;return R.width=F,R.height=U,R.getContext("2d").drawImage(I,0,0,F,U),Ie("WebGLRenderer: Texture has been resized from ("+S.width+"x"+S.height+") to ("+F+"x"+U+")."),R}return"data"in I&&Ie("WebGLRenderer: Image in DataTexture is too big ("+S.width+"x"+S.height+")."),I}return I}function g(I){return I.generateMipmaps}function v(I){n.generateMipmap(I)}function x(I){return I.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:I.isWebGL3DRenderTarget?n.TEXTURE_3D:I.isWebGLArrayRenderTarget||I.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function M(I,E,P,O,S,F=!1){if(I!==null){if(n[I]!==void 0)return n[I];Ie("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+I+"'")}let U;O&&(U=e.get("EXT_texture_norm16"),U||Ie("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let R=E;if(E===n.RED&&(P===n.FLOAT&&(R=n.R32F),P===n.HALF_FLOAT&&(R=n.R16F),P===n.UNSIGNED_BYTE&&(R=n.R8),P===n.UNSIGNED_SHORT&&U&&(R=U.R16_EXT),P===n.SHORT&&U&&(R=U.R16_SNORM_EXT)),E===n.RED_INTEGER&&(P===n.UNSIGNED_BYTE&&(R=n.R8UI),P===n.UNSIGNED_SHORT&&(R=n.R16UI),P===n.UNSIGNED_INT&&(R=n.R32UI),P===n.BYTE&&(R=n.R8I),P===n.SHORT&&(R=n.R16I),P===n.INT&&(R=n.R32I)),E===n.RG&&(P===n.FLOAT&&(R=n.RG32F),P===n.HALF_FLOAT&&(R=n.RG16F),P===n.UNSIGNED_BYTE&&(R=n.RG8),P===n.UNSIGNED_SHORT&&U&&(R=U.RG16_EXT),P===n.SHORT&&U&&(R=U.RG16_SNORM_EXT)),E===n.RG_INTEGER&&(P===n.UNSIGNED_BYTE&&(R=n.RG8UI),P===n.UNSIGNED_SHORT&&(R=n.RG16UI),P===n.UNSIGNED_INT&&(R=n.RG32UI),P===n.BYTE&&(R=n.RG8I),P===n.SHORT&&(R=n.RG16I),P===n.INT&&(R=n.RG32I)),E===n.RGB_INTEGER&&(P===n.UNSIGNED_BYTE&&(R=n.RGB8UI),P===n.UNSIGNED_SHORT&&(R=n.RGB16UI),P===n.UNSIGNED_INT&&(R=n.RGB32UI),P===n.BYTE&&(R=n.RGB8I),P===n.SHORT&&(R=n.RGB16I),P===n.INT&&(R=n.RGB32I)),E===n.RGBA_INTEGER&&(P===n.UNSIGNED_BYTE&&(R=n.RGBA8UI),P===n.UNSIGNED_SHORT&&(R=n.RGBA16UI),P===n.UNSIGNED_INT&&(R=n.RGBA32UI),P===n.BYTE&&(R=n.RGBA8I),P===n.SHORT&&(R=n.RGBA16I),P===n.INT&&(R=n.RGBA32I)),E===n.RGB&&(P===n.UNSIGNED_SHORT&&U&&(R=U.RGB16_EXT),P===n.SHORT&&U&&(R=U.RGB16_SNORM_EXT),P===n.UNSIGNED_INT_5_9_9_9_REV&&(R=n.RGB9_E5),P===n.UNSIGNED_INT_10F_11F_11F_REV&&(R=n.R11F_G11F_B10F)),E===n.RGBA){let W=F?Ds:Ze.getTransfer(S);P===n.FLOAT&&(R=n.RGBA32F),P===n.HALF_FLOAT&&(R=n.RGBA16F),P===n.UNSIGNED_BYTE&&(R=W===tt?n.SRGB8_ALPHA8:n.RGBA8),P===n.UNSIGNED_SHORT&&U&&(R=U.RGBA16_EXT),P===n.SHORT&&U&&(R=U.RGBA16_SNORM_EXT),P===n.UNSIGNED_SHORT_4_4_4_4&&(R=n.RGBA4),P===n.UNSIGNED_SHORT_5_5_5_1&&(R=n.RGB5_A1)}return R!==n.R16F&&R!==n.R32F&&R!==n.RG16F&&R!==n.RG32F&&R!==n.RGBA16F&&R!==n.RGBA32F||e.get("EXT_color_buffer_float"),R}function b(I,E){let P;return I?E===null||E===vi||E===ss?P=n.DEPTH24_STENCIL8:E===Sn?P=n.DEPTH32F_STENCIL8:E===rs&&(P=n.DEPTH24_STENCIL8,Ie("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===vi||E===ss?P=n.DEPTH_COMPONENT24:E===Sn?P=n.DEPTH_COMPONENT32F:E===rs&&(P=n.DEPTH_COMPONENT16),P}function y(I,E){return g(I)===!0||I.isFramebufferTexture&&I.minFilter!==_n&&I.minFilter!==Rt?Math.log2(Math.max(E.width,E.height))+1:I.mipmaps!==void 0&&I.mipmaps.length>0?I.mipmaps.length:I.isCompressedTexture&&Array.isArray(I.image)?E.mipmaps.length:1}function C(I){let E=I.target;E.removeEventListener("dispose",C),(function(P){let O=i.get(P);if(O.__webglInit===void 0)return;let S=P.source,F=d.get(S);if(F){let U=F[O.__cacheKey];U.usedTimes--,U.usedTimes===0&&L(P),Object.keys(F).length===0&&d.delete(S)}i.remove(P)})(E),E.isVideoTexture&&h.delete(E),E.isHTMLTexture&&u.delete(E)}function N(I){let E=I.target;E.removeEventListener("dispose",N),(function(P){let O=i.get(P);if(P.depthTexture&&(P.depthTexture.dispose(),i.remove(P.depthTexture)),P.isWebGLCubeRenderTarget)for(let F=0;F<6;F++){if(Array.isArray(O.__webglFramebuffer[F]))for(let U=0;U<O.__webglFramebuffer[F].length;U++)n.deleteFramebuffer(O.__webglFramebuffer[F][U]);else n.deleteFramebuffer(O.__webglFramebuffer[F]);O.__webglDepthbuffer&&n.deleteRenderbuffer(O.__webglDepthbuffer[F])}else{if(Array.isArray(O.__webglFramebuffer))for(let F=0;F<O.__webglFramebuffer.length;F++)n.deleteFramebuffer(O.__webglFramebuffer[F]);else n.deleteFramebuffer(O.__webglFramebuffer);if(O.__webglDepthbuffer&&n.deleteRenderbuffer(O.__webglDepthbuffer),O.__webglMultisampledFramebuffer&&n.deleteFramebuffer(O.__webglMultisampledFramebuffer),O.__webglColorRenderbuffer)for(let F=0;F<O.__webglColorRenderbuffer.length;F++)O.__webglColorRenderbuffer[F]&&n.deleteRenderbuffer(O.__webglColorRenderbuffer[F]);O.__webglDepthRenderbuffer&&n.deleteRenderbuffer(O.__webglDepthRenderbuffer)}let S=P.textures;for(let F=0,U=S.length;F<U;F++){let R=i.get(S[F]);R.__webglTexture&&(n.deleteTexture(R.__webglTexture),a.memory.textures--),i.remove(S[F])}i.remove(P)})(E)}function L(I){let E=i.get(I);n.deleteTexture(E.__webglTexture);let P=I.source;delete d.get(P)[E.__cacheKey],a.memory.textures--}let D=0;function z(I,E){let P=i.get(I);if(I.isVideoTexture&&(function(O){let S=a.render.frame;h.get(O)!==S&&(h.set(O,S),O.update())})(I),I.isRenderTargetTexture===!1&&I.isExternalTexture!==!0&&I.version>0&&P.__version!==I.version){let O=I.image;if(O===null)Ie("WebGLRenderer: Texture marked for update but no image data found.");else{if(O.complete!==!1)return void ae(P,I,E);Ie("WebGLRenderer: Texture marked for update but image is incomplete")}}else I.isExternalTexture&&(P.__webglTexture=I.sourceTexture?I.sourceTexture:null);t.bindTexture(n.TEXTURE_2D,P.__webglTexture,n.TEXTURE0+E)}let B={[Br]:n.REPEAT,[Ii]:n.CLAMP_TO_EDGE,[ao]:n.MIRRORED_REPEAT},Z={[_n]:n.NEAREST,[kd]:n.NEAREST_MIPMAP_NEAREST,[aa]:n.NEAREST_MIPMAP_LINEAR,[Rt]:n.LINEAR,[jo]:n.LINEAR_MIPMAP_NEAREST,[Yn]:n.LINEAR_MIPMAP_LINEAR},G={[Wd]:n.NEVER,[Zd]:n.ALWAYS,[Xd]:n.LESS,[il]:n.LEQUAL,[jd]:n.EQUAL,[rl]:n.GEQUAL,[qd]:n.GREATER,[Yd]:n.NOTEQUAL};function V(I,E){if(E.type!==Sn||e.has("OES_texture_float_linear")!==!1||E.magFilter!==Rt&&E.magFilter!==jo&&E.magFilter!==aa&&E.magFilter!==Yn&&E.minFilter!==Rt&&E.minFilter!==jo&&E.minFilter!==aa&&E.minFilter!==Yn||Ie("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(I,n.TEXTURE_WRAP_S,B[E.wrapS]),n.texParameteri(I,n.TEXTURE_WRAP_T,B[E.wrapT]),I!==n.TEXTURE_3D&&I!==n.TEXTURE_2D_ARRAY||n.texParameteri(I,n.TEXTURE_WRAP_R,B[E.wrapR]),n.texParameteri(I,n.TEXTURE_MAG_FILTER,Z[E.magFilter]),n.texParameteri(I,n.TEXTURE_MIN_FILTER,Z[E.minFilter]),E.compareFunction&&(n.texParameteri(I,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(I,n.TEXTURE_COMPARE_FUNC,G[E.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===_n||E.minFilter!==aa&&E.minFilter!==Yn||E.type===Sn&&e.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||i.get(E).__currentAnisotropy){let P=e.get("EXT_texture_filter_anisotropic");n.texParameterf(I,P.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,r.getMaxAnisotropy())),i.get(E).__currentAnisotropy=E.anisotropy}}}function J(I,E){let P=!1;I.__webglInit===void 0&&(I.__webglInit=!0,E.addEventListener("dispose",C));let O=E.source,S=d.get(O);S===void 0&&(S={},d.set(O,S));let F=(function(U){let R=[];return R.push(U.wrapS),R.push(U.wrapT),R.push(U.wrapR||0),R.push(U.magFilter),R.push(U.minFilter),R.push(U.anisotropy),R.push(U.internalFormat),R.push(U.format),R.push(U.type),R.push(U.generateMipmaps),R.push(U.premultiplyAlpha),R.push(U.flipY),R.push(U.unpackAlignment),R.push(U.colorSpace),R.join()})(E);if(F!==I.__cacheKey){S[F]===void 0&&(S[F]={texture:n.createTexture(),usedTimes:0},a.memory.textures++,P=!0),S[F].usedTimes++;let U=S[I.__cacheKey];U!==void 0&&(S[I.__cacheKey].usedTimes--,U.usedTimes===0&&L(E)),I.__cacheKey=F,I.__webglTexture=S[F].texture}return P}function X(I,E,P){return Math.floor(Math.floor(I/P)/E)}function ae(I,E,P){let O=n.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(O=n.TEXTURE_2D_ARRAY),E.isData3DTexture&&(O=n.TEXTURE_3D);let S=J(I,E),F=E.source;t.bindTexture(O,I.__webglTexture,n.TEXTURE0+P);let U=i.get(F);if(F.version!==U.__version||S===!0){if(t.activeTexture(n.TEXTURE0+P),!(typeof ImageBitmap<"u"&&E.image instanceof ImageBitmap)){let pe=Ze.getPrimaries(Ze.workingColorSpace),ue=E.colorSpace===ur?null:Ze.getPrimaries(E.colorSpace),xe=E.colorSpace===ur||pe===ue?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,E.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,xe)}t.pixelStorei(n.UNPACK_ALIGNMENT,E.unpackAlignment);let R=_(E.image,!1,r.maxTextureSize);R=Pe(E,R);let W=s.convert(E.format,E.colorSpace),q=s.convert(E.type),ee,de=M(E.internalFormat,W,q,E.normalized,E.colorSpace,E.isVideoTexture);V(O,E);let be=E.mipmaps,Te=E.isVideoTexture!==!0,_e=U.__version===void 0||S===!0,Ue=F.dataReady,ce=y(E,R);if(E.isDepthTexture)de=b(E.format===cr,E.type),_e&&(Te?t.texStorage2D(n.TEXTURE_2D,1,de,R.width,R.height):t.texImage2D(n.TEXTURE_2D,0,de,R.width,R.height,0,W,q,null));else if(E.isDataTexture)if(be.length>0){Te&&_e&&t.texStorage2D(n.TEXTURE_2D,ce,de,be[0].width,be[0].height);for(let pe=0,ue=be.length;pe<ue;pe++)ee=be[pe],Te?Ue&&t.texSubImage2D(n.TEXTURE_2D,pe,0,0,ee.width,ee.height,W,q,ee.data):t.texImage2D(n.TEXTURE_2D,pe,de,ee.width,ee.height,0,W,q,ee.data);E.generateMipmaps=!1}else Te?(_e&&t.texStorage2D(n.TEXTURE_2D,ce,de,R.width,R.height),Ue&&(function(pe,ue,xe,at){let et=pe.updateRanges;if(et.length===0)t.texSubImage2D(n.TEXTURE_2D,0,0,0,ue.width,ue.height,xe,at,ue.data);else{et.sort((je,Bt)=>je.start-Bt.start);let St=0;for(let je=1;je<et.length;je++){let Bt=et[St],ot=et[je],Pt=Bt.start+Bt.count,vt=X(ot.start,ue.width,4),mn=X(Bt.start,ue.width,4);ot.start<=Pt+1&&vt===mn&&X(ot.start+ot.count-1,ue.width,4)===vt?Bt.count=Math.max(Bt.count,ot.start+ot.count-Bt.start):(++St,et[St]=ot)}et.length=St+1;let Zt=t.getParameter(n.UNPACK_ROW_LENGTH),Ae=t.getParameter(n.UNPACK_SKIP_PIXELS),nt=t.getParameter(n.UNPACK_SKIP_ROWS);t.pixelStorei(n.UNPACK_ROW_LENGTH,ue.width);for(let je=0,Bt=et.length;je<Bt;je++){let ot=et[je],Pt=Math.floor(ot.start/4),vt=Math.ceil(ot.count/4),mn=Pt%ue.width,En=Math.floor(Pt/ue.width),Xi=vt;t.pixelStorei(n.UNPACK_SKIP_PIXELS,mn),t.pixelStorei(n.UNPACK_SKIP_ROWS,En),t.texSubImage2D(n.TEXTURE_2D,0,mn,En,Xi,1,xe,at,ue.data)}pe.clearUpdateRanges(),t.pixelStorei(n.UNPACK_ROW_LENGTH,Zt),t.pixelStorei(n.UNPACK_SKIP_PIXELS,Ae),t.pixelStorei(n.UNPACK_SKIP_ROWS,nt)}})(E,R,W,q)):t.texImage2D(n.TEXTURE_2D,0,de,R.width,R.height,0,W,q,R.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){Te&&_e&&t.texStorage3D(n.TEXTURE_2D_ARRAY,ce,de,be[0].width,be[0].height,R.depth);for(let pe=0,ue=be.length;pe<ue;pe++)if(ee=be[pe],E.format!==Nn)if(W!==null)if(Te){if(Ue)if(E.layerUpdates.size>0){let xe=Ah(ee.width,ee.height,E.format,E.type);for(let at of E.layerUpdates){let et=ee.data.subarray(at*xe/ee.data.BYTES_PER_ELEMENT,(at+1)*xe/ee.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,pe,0,0,at,ee.width,ee.height,1,W,et)}E.clearLayerUpdates()}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,pe,0,0,0,ee.width,ee.height,R.depth,W,ee.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,pe,de,ee.width,ee.height,R.depth,0,ee.data,0,0);else Ie("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Te?Ue&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,pe,0,0,0,ee.width,ee.height,R.depth,W,q,ee.data):t.texImage3D(n.TEXTURE_2D_ARRAY,pe,de,ee.width,ee.height,R.depth,0,W,q,ee.data)}else{Te&&_e&&t.texStorage2D(n.TEXTURE_2D,ce,de,be[0].width,be[0].height);for(let pe=0,ue=be.length;pe<ue;pe++)ee=be[pe],E.format!==Nn?W!==null?Te?Ue&&t.compressedTexSubImage2D(n.TEXTURE_2D,pe,0,0,ee.width,ee.height,W,ee.data):t.compressedTexImage2D(n.TEXTURE_2D,pe,de,ee.width,ee.height,0,ee.data):Ie("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Te?Ue&&t.texSubImage2D(n.TEXTURE_2D,pe,0,0,ee.width,ee.height,W,q,ee.data):t.texImage2D(n.TEXTURE_2D,pe,de,ee.width,ee.height,0,W,q,ee.data)}else if(E.isDataArrayTexture)if(Te){if(_e&&t.texStorage3D(n.TEXTURE_2D_ARRAY,ce,de,R.width,R.height,R.depth),Ue)if(E.layerUpdates.size>0){let pe=Ah(R.width,R.height,E.format,E.type);for(let ue of E.layerUpdates){let xe=R.data.subarray(ue*pe/R.data.BYTES_PER_ELEMENT,(ue+1)*pe/R.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,ue,R.width,R.height,1,W,q,xe)}E.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,R.width,R.height,R.depth,W,q,R.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,de,R.width,R.height,R.depth,0,W,q,R.data);else if(E.isData3DTexture)Te?(_e&&t.texStorage3D(n.TEXTURE_3D,ce,de,R.width,R.height,R.depth),Ue&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,R.width,R.height,R.depth,W,q,R.data)):t.texImage3D(n.TEXTURE_3D,0,de,R.width,R.height,R.depth,0,W,q,R.data);else if(E.isFramebufferTexture){if(_e)if(Te)t.texStorage2D(n.TEXTURE_2D,ce,de,R.width,R.height);else{let pe=R.width,ue=R.height;for(let xe=0;xe<ce;xe++)t.texImage2D(n.TEXTURE_2D,xe,de,pe,ue,0,W,q,null),pe>>=1,ue>>=1}}else if(E.isHTMLTexture){if("texElementImage2D"in n){let pe=n.canvas;if(pe.hasAttribute("layoutsubtree")||pe.setAttribute("layoutsubtree","true"),R.parentNode!==pe)return pe.appendChild(R),u.add(E),pe.onpaint=ue=>{let xe=ue.changedElements;for(let at of u)xe.includes(at.image)&&(at.needsUpdate=!0)},void pe.requestPaint();if(n.texElementImage2D.length===3)n.texElementImage2D(n.TEXTURE_2D,n.RGBA8,R);else{let xe=n.RGBA,at=n.RGBA,et=n.UNSIGNED_BYTE;n.texElementImage2D(n.TEXTURE_2D,0,xe,at,et,R)}n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE)}}else if(be.length>0){if(Te&&_e){let pe=se(be[0]);t.texStorage2D(n.TEXTURE_2D,ce,de,pe.width,pe.height)}for(let pe=0,ue=be.length;pe<ue;pe++)ee=be[pe],Te?Ue&&t.texSubImage2D(n.TEXTURE_2D,pe,0,0,W,q,ee):t.texImage2D(n.TEXTURE_2D,pe,de,W,q,ee);E.generateMipmaps=!1}else if(Te){if(_e){let pe=se(R);t.texStorage2D(n.TEXTURE_2D,ce,de,pe.width,pe.height)}Ue&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,W,q,R)}else t.texImage2D(n.TEXTURE_2D,0,de,W,q,R);g(E)&&v(O),U.__version=F.version,E.onUpdate&&E.onUpdate(E)}I.__version=E.version}function ve(I,E,P,O,S,F){let U=s.convert(P.format,P.colorSpace),R=s.convert(P.type),W=M(P.internalFormat,U,R,P.normalized,P.colorSpace),q=i.get(E),ee=i.get(P);if(ee.__renderTarget=E,!q.__hasExternalTextures){let de=Math.max(1,E.width>>F),be=Math.max(1,E.height>>F);S===n.TEXTURE_3D||S===n.TEXTURE_2D_ARRAY?t.texImage3D(S,F,W,de,be,E.depth,0,U,R,null):t.texImage2D(S,F,W,de,be,0,U,R,null)}t.bindFramebuffer(n.FRAMEBUFFER,I),me(E)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,O,S,ee.__webglTexture,0,le(E)):(S===n.TEXTURE_2D||S>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&S<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,O,S,ee.__webglTexture,F),t.bindFramebuffer(n.FRAMEBUFFER,null)}function te(I,E,P){if(n.bindRenderbuffer(n.RENDERBUFFER,I),E.depthBuffer){let O=E.depthTexture,S=O&&O.isDepthTexture?O.type:null,F=b(E.stencilBuffer,S),U=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;me(E)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,le(E),F,E.width,E.height):P?n.renderbufferStorageMultisample(n.RENDERBUFFER,le(E),F,E.width,E.height):n.renderbufferStorage(n.RENDERBUFFER,F,E.width,E.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,U,n.RENDERBUFFER,I)}else{let O=E.textures;for(let S=0;S<O.length;S++){let F=O[S],U=s.convert(F.format,F.colorSpace),R=s.convert(F.type),W=M(F.internalFormat,U,R,F.normalized,F.colorSpace);me(E)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,le(E),W,E.width,E.height):P?n.renderbufferStorageMultisample(n.RENDERBUFFER,le(E),W,E.width,E.height):n.renderbufferStorage(n.RENDERBUFFER,W,E.width,E.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function $(I,E,P){let O=E.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(n.FRAMEBUFFER,I),!E.depthTexture||!E.depthTexture.isDepthTexture)throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let S=i.get(E.depthTexture);if(S.__renderTarget=E,S.__webglTexture&&E.depthTexture.image.width===E.width&&E.depthTexture.image.height===E.height||(E.depthTexture.image.width=E.width,E.depthTexture.image.height=E.height,E.depthTexture.needsUpdate=!0),O){if(S.__webglInit===void 0&&(S.__webglInit=!0,E.depthTexture.addEventListener("dispose",C)),S.__webglTexture===void 0){S.__webglTexture=n.createTexture(),t.bindTexture(n.TEXTURE_CUBE_MAP,S.__webglTexture),V(n.TEXTURE_CUBE_MAP,E.depthTexture);let q=s.convert(E.depthTexture.format),ee=s.convert(E.depthTexture.type),de;E.depthTexture.format===zi?de=n.DEPTH_COMPONENT24:E.depthTexture.format===cr&&(de=n.DEPTH24_STENCIL8);for(let be=0;be<6;be++)n.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+be,0,de,E.width,E.height,0,q,ee,null)}}else z(E.depthTexture,0);let F=S.__webglTexture,U=le(E),R=O?n.TEXTURE_CUBE_MAP_POSITIVE_X+P:n.TEXTURE_2D,W=E.depthTexture.format===cr?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;if(E.depthTexture.format===zi)me(E)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,W,R,F,0,U):n.framebufferTexture2D(n.FRAMEBUFFER,W,R,F,0);else{if(E.depthTexture.format!==cr)throw new Error("THREE.WebGLTextures: Unknown depthTexture format.");me(E)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,W,R,F,0,U):n.framebufferTexture2D(n.FRAMEBUFFER,W,R,F,0)}}function ie(I){let E=i.get(I),P=I.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==I.depthTexture){let O=I.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),O){let S=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,O.removeEventListener("dispose",S)};O.addEventListener("dispose",S),E.__depthDisposeCallback=S}E.__boundDepthTexture=O}if(I.depthTexture&&!E.__autoAllocateDepthBuffer)if(P)for(let O=0;O<6;O++)$(E.__webglFramebuffer[O],I,O);else{let O=I.texture.mipmaps;O&&O.length>0?$(E.__webglFramebuffer[0],I,0):$(E.__webglFramebuffer,I,0)}else if(P){E.__webglDepthbuffer=[];for(let O=0;O<6;O++)if(t.bindFramebuffer(n.FRAMEBUFFER,E.__webglFramebuffer[O]),E.__webglDepthbuffer[O]===void 0)E.__webglDepthbuffer[O]=n.createRenderbuffer(),te(E.__webglDepthbuffer[O],I,!1);else{let S=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,F=E.__webglDepthbuffer[O];n.bindRenderbuffer(n.RENDERBUFFER,F),n.framebufferRenderbuffer(n.FRAMEBUFFER,S,n.RENDERBUFFER,F)}}else{let O=I.texture.mipmaps;if(O&&O.length>0?t.bindFramebuffer(n.FRAMEBUFFER,E.__webglFramebuffer[0]):t.bindFramebuffer(n.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=n.createRenderbuffer(),te(E.__webglDepthbuffer,I,!1);else{let S=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,F=E.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,F),n.framebufferRenderbuffer(n.FRAMEBUFFER,S,n.RENDERBUFFER,F)}}t.bindFramebuffer(n.FRAMEBUFFER,null)}let Q=[],oe=[];function le(I){return Math.min(r.maxSamples,I.samples)}function me(I){let E=i.get(I);return I.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function Pe(I,E){let P=I.colorSpace,O=I.format,S=I.type;return I.isCompressedTexture===!0||I.isVideoTexture===!0||P!==Ls&&P!==ur&&(Ze.getTransfer(P)===tt?O===Nn&&S===fn||Ie("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Le("WebGLTextures: Unsupported texture color space:",P)),E}function se(I){return typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement?(l.width=I.naturalWidth||I.width,l.height=I.naturalHeight||I.height):typeof VideoFrame<"u"&&I instanceof VideoFrame?(l.width=I.displayWidth,l.height=I.displayHeight):(l.width=I.width,l.height=I.height),l}this.allocateTextureUnit=function(){let I=D;return I>=r.maxTextures&&Ie("WebGLTextures: Trying to use "+I+" texture units while this GPU supports only "+r.maxTextures),D+=1,I},this.resetTextureUnits=function(){D=0},this.getTextureUnits=function(){return D},this.setTextureUnits=function(I){D=I},this.setTexture2D=z,this.setTexture2DArray=function(I,E){let P=i.get(I);I.isRenderTargetTexture===!1&&I.version>0&&P.__version!==I.version?ae(P,I,E):(I.isExternalTexture&&(P.__webglTexture=I.sourceTexture?I.sourceTexture:null),t.bindTexture(n.TEXTURE_2D_ARRAY,P.__webglTexture,n.TEXTURE0+E))},this.setTexture3D=function(I,E){let P=i.get(I);I.isRenderTargetTexture===!1&&I.version>0&&P.__version!==I.version?ae(P,I,E):t.bindTexture(n.TEXTURE_3D,P.__webglTexture,n.TEXTURE0+E)},this.setTextureCube=function(I,E){let P=i.get(I);I.isCubeDepthTexture!==!0&&I.version>0&&P.__version!==I.version?(function(O,S,F){if(S.image.length!==6)return;let U=J(O,S),R=S.source;t.bindTexture(n.TEXTURE_CUBE_MAP,O.__webglTexture,n.TEXTURE0+F);let W=i.get(R);if(R.version!==W.__version||U===!0){t.activeTexture(n.TEXTURE0+F);let q=Ze.getPrimaries(Ze.workingColorSpace),ee=S.colorSpace===ur?null:Ze.getPrimaries(S.colorSpace),de=S.colorSpace===ur||q===ee?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,S.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,S.premultiplyAlpha),t.pixelStorei(n.UNPACK_ALIGNMENT,S.unpackAlignment),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,de);let be=S.isCompressedTexture||S.image[0].isCompressedTexture,Te=S.image[0]&&S.image[0].isDataTexture,_e=[];for(let Ae=0;Ae<6;Ae++)_e[Ae]=be||Te?Te?S.image[Ae].image:S.image[Ae]:_(S.image[Ae],!0,r.maxCubemapSize),_e[Ae]=Pe(S,_e[Ae]);let Ue=_e[0],ce=s.convert(S.format,S.colorSpace),pe=s.convert(S.type),ue=M(S.internalFormat,ce,pe,S.normalized,S.colorSpace),xe=S.isVideoTexture!==!0,at=W.__version===void 0||U===!0,et=R.dataReady,St,Zt=y(S,Ue);if(V(n.TEXTURE_CUBE_MAP,S),be){xe&&at&&t.texStorage2D(n.TEXTURE_CUBE_MAP,Zt,ue,Ue.width,Ue.height);for(let Ae=0;Ae<6;Ae++){St=_e[Ae].mipmaps;for(let nt=0;nt<St.length;nt++){let je=St[nt];S.format!==Nn?ce!==null?xe?et&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,nt,0,0,je.width,je.height,ce,je.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,nt,ue,je.width,je.height,0,je.data):Ie("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):xe?et&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,nt,0,0,je.width,je.height,ce,pe,je.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,nt,ue,je.width,je.height,0,ce,pe,je.data)}}}else{if(St=S.mipmaps,xe&&at){St.length>0&&Zt++;let Ae=se(_e[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,Zt,ue,Ae.width,Ae.height)}for(let Ae=0;Ae<6;Ae++)if(Te){xe?et&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,0,0,0,_e[Ae].width,_e[Ae].height,ce,pe,_e[Ae].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,0,ue,_e[Ae].width,_e[Ae].height,0,ce,pe,_e[Ae].data);for(let nt=0;nt<St.length;nt++){let je=St[nt].image[Ae].image;xe?et&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,nt+1,0,0,je.width,je.height,ce,pe,je.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,nt+1,ue,je.width,je.height,0,ce,pe,je.data)}}else{xe?et&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,0,0,0,ce,pe,_e[Ae]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,0,ue,ce,pe,_e[Ae]);for(let nt=0;nt<St.length;nt++){let je=St[nt];xe?et&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,nt+1,0,0,ce,pe,je.image[Ae]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ae,nt+1,ue,ce,pe,je.image[Ae])}}}g(S)&&v(n.TEXTURE_CUBE_MAP),W.__version=R.version,S.onUpdate&&S.onUpdate(S)}O.__version=S.version})(P,I,E):t.bindTexture(n.TEXTURE_CUBE_MAP,P.__webglTexture,n.TEXTURE0+E)},this.rebindTextures=function(I,E,P){let O=i.get(I);E!==void 0&&ve(O.__webglFramebuffer,I,I.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),P!==void 0&&ie(I)},this.setupRenderTarget=function(I){let E=I.texture,P=i.get(I),O=i.get(E);I.addEventListener("dispose",N);let S=I.textures,F=I.isWebGLCubeRenderTarget===!0,U=S.length>1;if(U||(O.__webglTexture===void 0&&(O.__webglTexture=n.createTexture()),O.__version=E.version,a.memory.textures++),F){P.__webglFramebuffer=[];for(let R=0;R<6;R++)if(E.mipmaps&&E.mipmaps.length>0){P.__webglFramebuffer[R]=[];for(let W=0;W<E.mipmaps.length;W++)P.__webglFramebuffer[R][W]=n.createFramebuffer()}else P.__webglFramebuffer[R]=n.createFramebuffer()}else{if(E.mipmaps&&E.mipmaps.length>0){P.__webglFramebuffer=[];for(let R=0;R<E.mipmaps.length;R++)P.__webglFramebuffer[R]=n.createFramebuffer()}else P.__webglFramebuffer=n.createFramebuffer();if(U)for(let R=0,W=S.length;R<W;R++){let q=i.get(S[R]);q.__webglTexture===void 0&&(q.__webglTexture=n.createTexture(),a.memory.textures++)}if(I.samples>0&&me(I)===!1){P.__webglMultisampledFramebuffer=n.createFramebuffer(),P.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,P.__webglMultisampledFramebuffer);for(let R=0;R<S.length;R++){let W=S[R];P.__webglColorRenderbuffer[R]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,P.__webglColorRenderbuffer[R]);let q=s.convert(W.format,W.colorSpace),ee=s.convert(W.type),de=M(W.internalFormat,q,ee,W.normalized,W.colorSpace,I.isXRRenderTarget===!0),be=le(I);n.renderbufferStorageMultisample(n.RENDERBUFFER,be,de,I.width,I.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+R,n.RENDERBUFFER,P.__webglColorRenderbuffer[R])}n.bindRenderbuffer(n.RENDERBUFFER,null),I.depthBuffer&&(P.__webglDepthRenderbuffer=n.createRenderbuffer(),te(P.__webglDepthRenderbuffer,I,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(F){t.bindTexture(n.TEXTURE_CUBE_MAP,O.__webglTexture),V(n.TEXTURE_CUBE_MAP,E);for(let R=0;R<6;R++)if(E.mipmaps&&E.mipmaps.length>0)for(let W=0;W<E.mipmaps.length;W++)ve(P.__webglFramebuffer[R][W],I,E,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+R,W);else ve(P.__webglFramebuffer[R],I,E,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+R,0);g(E)&&v(n.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(U){for(let R=0,W=S.length;R<W;R++){let q=S[R],ee=i.get(q),de=n.TEXTURE_2D;(I.isWebGL3DRenderTarget||I.isWebGLArrayRenderTarget)&&(de=I.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(de,ee.__webglTexture),V(de,q),ve(P.__webglFramebuffer,I,q,n.COLOR_ATTACHMENT0+R,de,0),g(q)&&v(de)}t.unbindTexture()}else{let R=n.TEXTURE_2D;if((I.isWebGL3DRenderTarget||I.isWebGLArrayRenderTarget)&&(R=I.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(R,O.__webglTexture),V(R,E),E.mipmaps&&E.mipmaps.length>0)for(let W=0;W<E.mipmaps.length;W++)ve(P.__webglFramebuffer[W],I,E,n.COLOR_ATTACHMENT0,R,W);else ve(P.__webglFramebuffer,I,E,n.COLOR_ATTACHMENT0,R,0);g(E)&&v(R),t.unbindTexture()}I.depthBuffer&&ie(I)},this.updateRenderTargetMipmap=function(I){let E=I.textures;for(let P=0,O=E.length;P<O;P++){let S=E[P];if(g(S)){let F=x(I),U=i.get(S).__webglTexture;t.bindTexture(F,U),v(F),t.unbindTexture()}}},this.updateMultisampleRenderTarget=function(I){if(I.samples>0){if(me(I)===!1){let E=I.textures,P=I.width,O=I.height,S=n.COLOR_BUFFER_BIT,F=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,U=i.get(I),R=E.length>1;if(R)for(let q=0;q<E.length;q++)t.bindFramebuffer(n.FRAMEBUFFER,U.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+q,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,U.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+q,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,U.__webglMultisampledFramebuffer);let W=I.texture.mipmaps;W&&W.length>0?t.bindFramebuffer(n.DRAW_FRAMEBUFFER,U.__webglFramebuffer[0]):t.bindFramebuffer(n.DRAW_FRAMEBUFFER,U.__webglFramebuffer);for(let q=0;q<E.length;q++){if(I.resolveDepthBuffer&&(I.depthBuffer&&(S|=n.DEPTH_BUFFER_BIT),I.stencilBuffer&&I.resolveStencilBuffer&&(S|=n.STENCIL_BUFFER_BIT)),R){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,U.__webglColorRenderbuffer[q]);let ee=i.get(E[q]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,ee,0)}n.blitFramebuffer(0,0,P,O,0,0,P,O,S,n.NEAREST),c===!0&&(Q.length=0,oe.length=0,Q.push(n.COLOR_ATTACHMENT0+q),I.depthBuffer&&I.resolveDepthBuffer===!1&&(Q.push(F),oe.push(F),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,oe)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,Q))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),R)for(let q=0;q<E.length;q++){t.bindFramebuffer(n.FRAMEBUFFER,U.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+q,n.RENDERBUFFER,U.__webglColorRenderbuffer[q]);let ee=i.get(E[q]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,U.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+q,n.TEXTURE_2D,ee,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,U.__webglMultisampledFramebuffer)}else if(I.depthBuffer&&I.resolveDepthBuffer===!1&&c){let E=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[E])}}},this.setupDepthRenderbuffer=ie,this.setupFrameBufferTexture=ve,this.useMultisampledRTT=me,this.isReversedDepthBuffer=function(){return t.buffers.depth.getReversed()}}function Gg(n,e){return{convert:function(t,i=ur){let r,s=Ze.getTransfer(i);if(t===fn)return n.UNSIGNED_BYTE;if(t===Yo)return n.UNSIGNED_SHORT_4_4_4_4;if(t===Zo)return n.UNSIGNED_SHORT_5_5_5_1;if(t===Gc)return n.UNSIGNED_INT_5_9_9_9_REV;if(t===Vc)return n.UNSIGNED_INT_10F_11F_11F_REV;if(t===zc)return n.BYTE;if(t===kc)return n.SHORT;if(t===rs)return n.UNSIGNED_SHORT;if(t===qo)return n.INT;if(t===vi)return n.UNSIGNED_INT;if(t===Sn)return n.FLOAT;if(t===Zn)return n.HALF_FLOAT;if(t===Gd)return n.ALPHA;if(t===Vd)return n.RGB;if(t===Nn)return n.RGBA;if(t===zi)return n.DEPTH_COMPONENT;if(t===cr)return n.DEPTH_STENCIL;if(t===as)return n.RED;if(t===Jo)return n.RED_INTEGER;if(t===hr)return n.RG;if(t===Hc)return n.RG_INTEGER;if(t===Wc)return n.RGBA_INTEGER;if(t===Ko||t===$o||t===Qo||t===el)if(s===tt){if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r===null)return null;if(t===Ko)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(t===$o)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(t===Qo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(t===el)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else{if(r=e.get("WEBGL_compressed_texture_s3tc"),r===null)return null;if(t===Ko)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(t===$o)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(t===Qo)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(t===el)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}if(t===Xc||t===jc||t===qc||t===Yc){if(r=e.get("WEBGL_compressed_texture_pvrtc"),r===null)return null;if(t===Xc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(t===jc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(t===qc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(t===Yc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}if(t===Zc||t===Jc||t===Kc||t===$c||t===Qc||t===tl||t===eh){if(r=e.get("WEBGL_compressed_texture_etc"),r===null)return null;if(t===Zc||t===Jc)return s===tt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(t===Kc)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(t===$c)return r.COMPRESSED_R11_EAC;if(t===Qc)return r.COMPRESSED_SIGNED_R11_EAC;if(t===tl)return r.COMPRESSED_RG11_EAC;if(t===eh)return r.COMPRESSED_SIGNED_RG11_EAC}if(t===th||t===nh||t===ih||t===rh||t===sh||t===ah||t===oh||t===lh||t===ch||t===hh||t===uh||t===dh||t===ph||t===fh){if(r=e.get("WEBGL_compressed_texture_astc"),r===null)return null;if(t===th)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(t===nh)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(t===ih)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(t===rh)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(t===sh)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(t===ah)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(t===oh)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(t===lh)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(t===ch)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(t===hh)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(t===uh)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(t===dh)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(t===ph)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(t===fh)return s===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}if(t===mh||t===gh||t===vh){if(r=e.get("EXT_texture_compression_bptc"),r===null)return null;if(t===mh)return s===tt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(t===gh)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(t===vh)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}if(t===_h||t===yh||t===nl||t===xh){if(r=e.get("EXT_texture_compression_rgtc"),r===null)return null;if(t===_h)return r.COMPRESSED_RED_RGTC1_EXT;if(t===yh)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(t===nl)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(t===xh)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}return t===ss?n.UNSIGNED_INT_24_8:n[t]!==void 0?n[t]:null}}}var jh=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let i=new Vs(e.texture);e.depthNear===t.depthNear&&e.depthFar===t.depthFar||(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=i}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,i=new pn({vertexShader:`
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

}`,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Tt(new gi(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},qh=class extends Xn{constructor(e,t){super();let i=this,r=null,s=1,a=null,o="local-floor",c=1,l=null,h=null,u=null,p=null,d=null,m=null,f=typeof XRWebGLBinding<"u",_=new jh,g={},v=t.getContextAttributes(),x=null,M=null,b=[],y=[],C=new he,N=null,L=new kt;L.viewport=new it;let D=new kt;D.viewport=new it;let z=[L,D],B=new ko,Z=null,G=null;function V(Q){let oe=y.indexOf(Q.inputSource);if(oe===-1)return;let le=b[oe];le!==void 0&&(le.update(Q.inputSource,Q.frame,l||a),le.dispatchEvent({type:Q.type,data:Q.inputSource}))}function J(){r.removeEventListener("select",V),r.removeEventListener("selectstart",V),r.removeEventListener("selectend",V),r.removeEventListener("squeeze",V),r.removeEventListener("squeezestart",V),r.removeEventListener("squeezeend",V),r.removeEventListener("end",J),r.removeEventListener("inputsourceschange",X);for(let Q=0;Q<b.length;Q++){let oe=y[Q];oe!==null&&(y[Q]=null,b[Q].disconnect(oe))}Z=null,G=null,_.reset();for(let Q in g)delete g[Q];e.setRenderTarget(x),d=null,p=null,u=null,r=null,M=null,ie.stop(),i.isPresenting=!1,e.setPixelRatio(N),e.setSize(C.width,C.height,!1),i.dispatchEvent({type:"sessionend"})}function X(Q){for(let oe=0;oe<Q.removed.length;oe++){let le=Q.removed[oe],me=y.indexOf(le);me>=0&&(y[me]=null,b[me].disconnect(le))}for(let oe=0;oe<Q.added.length;oe++){let le=Q.added[oe],me=y.indexOf(le);if(me===-1){for(let se=0;se<b.length;se++){if(se>=y.length){y.push(le),me=se;break}if(y[se]===null){y[se]=le,me=se;break}}if(me===-1)break}let Pe=b[me];Pe&&Pe.connect(le)}}this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Q){let oe=b[Q];return oe===void 0&&(oe=new Wr,b[Q]=oe),oe.getTargetRaySpace()},this.getControllerGrip=function(Q){let oe=b[Q];return oe===void 0&&(oe=new Wr,b[Q]=oe),oe.getGripSpace()},this.getHand=function(Q){let oe=b[Q];return oe===void 0&&(oe=new Wr,b[Q]=oe),oe.getHandSpace()},this.setFramebufferScaleFactor=function(Q){s=Q,i.isPresenting===!0&&Ie("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Q){o=Q,i.isPresenting===!0&&Ie("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||a},this.setReferenceSpace=function(Q){l=Q},this.getBaseLayer=function(){return p!==null?p:d},this.getBinding=function(){return u===null&&f&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return m},this.getSession=function(){return r},this.setSession=async function(Q){if(r=Q,r!==null){if(x=e.getRenderTarget(),r.addEventListener("select",V),r.addEventListener("selectstart",V),r.addEventListener("selectend",V),r.addEventListener("squeeze",V),r.addEventListener("squeezestart",V),r.addEventListener("squeezeend",V),r.addEventListener("end",J),r.addEventListener("inputsourceschange",X),v.xrCompatible!==!0&&await t.makeXRCompatible(),N=e.getPixelRatio(),e.getSize(C),f&&"createProjectionLayer"in XRWebGLBinding.prototype){let oe=null,le=null,me=null;v.depth&&(me=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,oe=v.stencil?cr:zi,le=v.stencil?ss:vi);let Pe={colorFormat:t.RGBA8,depthFormat:me,scaleFactor:s};u=this.getBinding(),p=u.createProjectionLayer(Pe),r.updateRenderState({layers:[p]}),e.setPixelRatio(1),e.setSize(p.textureWidth,p.textureHeight,!1),M=new hn(p.textureWidth,p.textureHeight,{format:Nn,type:fn,depthTexture:new fi(p.textureWidth,p.textureHeight,le,void 0,void 0,void 0,void 0,void 0,void 0,oe),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1})}else{let oe={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:s};d=new XRWebGLLayer(r,t,oe),r.updateRenderState({baseLayer:d}),e.setPixelRatio(1),e.setSize(d.framebufferWidth,d.framebufferHeight,!1),M=new hn(d.framebufferWidth,d.framebufferHeight,{format:Nn,type:fn,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(c),l=null,a=await r.requestReferenceSpace(o),ie.setContext(r),ie.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};let ae=new A,ve=new A;function te(Q,oe){oe===null?Q.matrixWorld.copy(Q.matrix):Q.matrixWorld.multiplyMatrices(oe.matrixWorld,Q.matrix),Q.matrixWorldInverse.copy(Q.matrixWorld).invert()}this.updateCamera=function(Q){if(r===null)return;let oe=Q.near,le=Q.far;_.texture!==null&&(_.depthNear>0&&(oe=_.depthNear),_.depthFar>0&&(le=_.depthFar)),B.near=D.near=L.near=oe,B.far=D.far=L.far=le,Z===B.near&&G===B.far||(r.updateRenderState({depthNear:B.near,depthFar:B.far}),Z=B.near,G=B.far),B.layers.mask=6|Q.layers.mask,L.layers.mask=-5&B.layers.mask,D.layers.mask=-3&B.layers.mask;let me=Q.parent,Pe=B.cameras;te(B,me);for(let se=0;se<Pe.length;se++)te(Pe[se],me);Pe.length===2?(function(se,I,E){ae.setFromMatrixPosition(I.matrixWorld),ve.setFromMatrixPosition(E.matrixWorld);let P=ae.distanceTo(ve),O=I.projectionMatrix.elements,S=E.projectionMatrix.elements,F=O[14]/(O[10]-1),U=O[14]/(O[10]+1),R=(O[9]+1)/O[5],W=(O[9]-1)/O[5],q=(O[8]-1)/O[0],ee=(S[8]+1)/S[0],de=F*q,be=F*ee,Te=P/(-q+ee),_e=Te*-q;if(I.matrixWorld.decompose(se.position,se.quaternion,se.scale),se.translateX(_e),se.translateZ(Te),se.matrixWorld.compose(se.position,se.quaternion,se.scale),se.matrixWorldInverse.copy(se.matrixWorld).invert(),O[10]===-1)se.projectionMatrix.copy(I.projectionMatrix),se.projectionMatrixInverse.copy(I.projectionMatrixInverse);else{let Ue=F+Te,ce=U+Te,pe=de-_e,ue=be+(P-_e),xe=R*U/ce*Ue,at=W*U/ce*Ue;se.projectionMatrix.makePerspective(pe,ue,xe,at,Ue,ce),se.projectionMatrixInverse.copy(se.projectionMatrix).invert()}})(B,L,D):B.projectionMatrix.copy(L.projectionMatrix),(function(se,I,E){E===null?se.matrix.copy(I.matrixWorld):(se.matrix.copy(E.matrixWorld),se.matrix.invert(),se.matrix.multiply(I.matrixWorld)),se.matrix.decompose(se.position,se.quaternion,se.scale),se.updateMatrixWorld(!0),se.projectionMatrix.copy(I.projectionMatrix),se.projectionMatrixInverse.copy(I.projectionMatrixInverse),se.isPerspectiveCamera&&(se.fov=2*Gr*Math.atan(1/se.projectionMatrix.elements[5]),se.zoom=1)})(Q,B,me)},this.getCamera=function(){return B},this.getFoveation=function(){if(p!==null||d!==null)return c},this.setFoveation=function(Q){c=Q,p!==null&&(p.fixedFoveation=Q),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=Q)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(B)},this.getCameraTexture=function(Q){return g[Q]};let $=null,ie=new Cp;ie.setAnimationLoop(function(Q,oe){if(h=oe.getViewerPose(l||a),m=oe,h!==null){let le=h.views;d!==null&&(e.setRenderTargetFramebuffer(M,d.framebuffer),e.setRenderTarget(M));let me=!1;le.length!==B.cameras.length&&(B.cameras.length=0,me=!0);for(let se=0;se<le.length;se++){let I=le[se],E=null;if(d!==null)E=d.getViewport(I);else{let O=u.getViewSubImage(p,I);E=O.viewport,se===0&&(e.setRenderTargetTextures(M,O.colorTexture,O.depthStencilTexture),e.setRenderTarget(M))}let P=z[se];P===void 0&&(P=new kt,P.layers.enable(se),P.viewport=new it,z[se]=P),P.matrix.fromArray(I.transform.matrix),P.matrix.decompose(P.position,P.quaternion,P.scale),P.projectionMatrix.fromArray(I.projectionMatrix),P.projectionMatrixInverse.copy(P.projectionMatrix).invert(),P.viewport.set(E.x,E.y,E.width,E.height),se===0&&(B.matrix.copy(P.matrix),B.matrix.decompose(B.position,B.quaternion,B.scale)),me===!0&&B.cameras.push(P)}let Pe=r.enabledFeatures;if(Pe&&Pe.includes("depth-sensing")&&r.depthUsage=="gpu-optimized"&&f){u=i.getBinding();let se=u.getDepthInformation(le[0]);se&&se.isValid&&se.texture&&_.init(se,r.renderState)}if(Pe&&Pe.includes("camera-access")&&f){e.state.unbindTexture(),u=i.getBinding();for(let se=0;se<le.length;se++){let I=le[se].camera;if(I){let E=g[I];E||(E=new Vs,g[I]=E);let P=u.getCameraImage(I);E.sourceTexture=P}}}}for(let le=0;le<b.length;le++){let me=y[le],Pe=b[le];me!==null&&Pe!==void 0&&Pe.update(me,oe,l||a)}$&&$(Q,oe),oe.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:oe}),m=null}),this.setAnimationLoop=function(Q){$=Q},this.dispose=function(){}}},Vg=new Be,Np=new ke;function Hg(n,e){function t(r,s){r.matrixAutoUpdate===!0&&r.updateMatrix(),s.value.copy(r.matrix)}function i(r,s){r.opacity.value=s.opacity,s.color&&r.diffuse.value.copy(s.color),s.emissive&&r.emissive.value.copy(s.emissive).multiplyScalar(s.emissiveIntensity),s.map&&(r.map.value=s.map,t(s.map,r.mapTransform)),s.alphaMap&&(r.alphaMap.value=s.alphaMap,t(s.alphaMap,r.alphaMapTransform)),s.bumpMap&&(r.bumpMap.value=s.bumpMap,t(s.bumpMap,r.bumpMapTransform),r.bumpScale.value=s.bumpScale,s.side===tn&&(r.bumpScale.value*=-1)),s.normalMap&&(r.normalMap.value=s.normalMap,t(s.normalMap,r.normalMapTransform),r.normalScale.value.copy(s.normalScale),s.side===tn&&r.normalScale.value.negate()),s.displacementMap&&(r.displacementMap.value=s.displacementMap,t(s.displacementMap,r.displacementMapTransform),r.displacementScale.value=s.displacementScale,r.displacementBias.value=s.displacementBias),s.emissiveMap&&(r.emissiveMap.value=s.emissiveMap,t(s.emissiveMap,r.emissiveMapTransform)),s.specularMap&&(r.specularMap.value=s.specularMap,t(s.specularMap,r.specularMapTransform)),s.alphaTest>0&&(r.alphaTest.value=s.alphaTest);let a=e.get(s),o=a.envMap,c=a.envMapRotation;o&&(r.envMap.value=o,r.envMapRotation.value.setFromMatrix4(Vg.makeRotationFromEuler(c)).transpose(),o.isCubeTexture&&o.isRenderTargetTexture===!1&&r.envMapRotation.value.premultiply(Np),r.reflectivity.value=s.reflectivity,r.ior.value=s.ior,r.refractionRatio.value=s.refractionRatio),s.lightMap&&(r.lightMap.value=s.lightMap,r.lightMapIntensity.value=s.lightMapIntensity,t(s.lightMap,r.lightMapTransform)),s.aoMap&&(r.aoMap.value=s.aoMap,r.aoMapIntensity.value=s.aoMapIntensity,t(s.aoMap,r.aoMapTransform))}return{refreshFogUniforms:function(r,s){s.color.getRGB(r.fogColor.value,Eh(n)),s.isFog?(r.fogNear.value=s.near,r.fogFar.value=s.far):s.isFogExp2&&(r.fogDensity.value=s.density)},refreshMaterialUniforms:function(r,s,a,o,c){s.isNodeMaterial?s.uniformsNeedUpdate=!1:s.isMeshBasicMaterial?i(r,s):s.isMeshLambertMaterial?(i(r,s),s.envMap&&(r.envMapIntensity.value=s.envMapIntensity)):s.isMeshToonMaterial?(i(r,s),(function(l,h){h.gradientMap&&(l.gradientMap.value=h.gradientMap)})(r,s)):s.isMeshPhongMaterial?(i(r,s),(function(l,h){l.specular.value.copy(h.specular),l.shininess.value=Math.max(h.shininess,1e-4)})(r,s),s.envMap&&(r.envMapIntensity.value=s.envMapIntensity)):s.isMeshStandardMaterial?(i(r,s),(function(l,h){l.metalness.value=h.metalness,h.metalnessMap&&(l.metalnessMap.value=h.metalnessMap,t(h.metalnessMap,l.metalnessMapTransform)),l.roughness.value=h.roughness,h.roughnessMap&&(l.roughnessMap.value=h.roughnessMap,t(h.roughnessMap,l.roughnessMapTransform)),h.envMap&&(l.envMapIntensity.value=h.envMapIntensity)})(r,s),s.isMeshPhysicalMaterial&&(function(l,h,u){l.ior.value=h.ior,h.sheen>0&&(l.sheenColor.value.copy(h.sheenColor).multiplyScalar(h.sheen),l.sheenRoughness.value=h.sheenRoughness,h.sheenColorMap&&(l.sheenColorMap.value=h.sheenColorMap,t(h.sheenColorMap,l.sheenColorMapTransform)),h.sheenRoughnessMap&&(l.sheenRoughnessMap.value=h.sheenRoughnessMap,t(h.sheenRoughnessMap,l.sheenRoughnessMapTransform))),h.clearcoat>0&&(l.clearcoat.value=h.clearcoat,l.clearcoatRoughness.value=h.clearcoatRoughness,h.clearcoatMap&&(l.clearcoatMap.value=h.clearcoatMap,t(h.clearcoatMap,l.clearcoatMapTransform)),h.clearcoatRoughnessMap&&(l.clearcoatRoughnessMap.value=h.clearcoatRoughnessMap,t(h.clearcoatRoughnessMap,l.clearcoatRoughnessMapTransform)),h.clearcoatNormalMap&&(l.clearcoatNormalMap.value=h.clearcoatNormalMap,t(h.clearcoatNormalMap,l.clearcoatNormalMapTransform),l.clearcoatNormalScale.value.copy(h.clearcoatNormalScale),h.side===tn&&l.clearcoatNormalScale.value.negate())),h.dispersion>0&&(l.dispersion.value=h.dispersion),h.iridescence>0&&(l.iridescence.value=h.iridescence,l.iridescenceIOR.value=h.iridescenceIOR,l.iridescenceThicknessMinimum.value=h.iridescenceThicknessRange[0],l.iridescenceThicknessMaximum.value=h.iridescenceThicknessRange[1],h.iridescenceMap&&(l.iridescenceMap.value=h.iridescenceMap,t(h.iridescenceMap,l.iridescenceMapTransform)),h.iridescenceThicknessMap&&(l.iridescenceThicknessMap.value=h.iridescenceThicknessMap,t(h.iridescenceThicknessMap,l.iridescenceThicknessMapTransform))),h.transmission>0&&(l.transmission.value=h.transmission,l.transmissionSamplerMap.value=u.texture,l.transmissionSamplerSize.value.set(u.width,u.height),h.transmissionMap&&(l.transmissionMap.value=h.transmissionMap,t(h.transmissionMap,l.transmissionMapTransform)),l.thickness.value=h.thickness,h.thicknessMap&&(l.thicknessMap.value=h.thicknessMap,t(h.thicknessMap,l.thicknessMapTransform)),l.attenuationDistance.value=h.attenuationDistance,l.attenuationColor.value.copy(h.attenuationColor)),h.anisotropy>0&&(l.anisotropyVector.value.set(h.anisotropy*Math.cos(h.anisotropyRotation),h.anisotropy*Math.sin(h.anisotropyRotation)),h.anisotropyMap&&(l.anisotropyMap.value=h.anisotropyMap,t(h.anisotropyMap,l.anisotropyMapTransform))),l.specularIntensity.value=h.specularIntensity,l.specularColor.value.copy(h.specularColor),h.specularColorMap&&(l.specularColorMap.value=h.specularColorMap,t(h.specularColorMap,l.specularColorMapTransform)),h.specularIntensityMap&&(l.specularIntensityMap.value=h.specularIntensityMap,t(h.specularIntensityMap,l.specularIntensityMapTransform))})(r,s,c)):s.isMeshMatcapMaterial?(i(r,s),(function(l,h){h.matcap&&(l.matcap.value=h.matcap)})(r,s)):s.isMeshDepthMaterial?i(r,s):s.isMeshDistanceMaterial?(i(r,s),(function(l,h){let u=e.get(h).light;l.referencePosition.value.setFromMatrixPosition(u.matrixWorld),l.nearDistance.value=u.shadow.camera.near,l.farDistance.value=u.shadow.camera.far})(r,s)):s.isMeshNormalMaterial?i(r,s):s.isLineBasicMaterial?((function(l,h){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,h.map&&(l.map.value=h.map,t(h.map,l.mapTransform))})(r,s),s.isLineDashedMaterial&&(function(l,h){l.dashSize.value=h.dashSize,l.totalSize.value=h.dashSize+h.gapSize,l.scale.value=h.scale})(r,s)):s.isPointsMaterial?(function(l,h,u,p){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,l.size.value=h.size*u,l.scale.value=.5*p,h.map&&(l.map.value=h.map,t(h.map,l.uvTransform)),h.alphaMap&&(l.alphaMap.value=h.alphaMap,t(h.alphaMap,l.alphaMapTransform)),h.alphaTest>0&&(l.alphaTest.value=h.alphaTest)})(r,s,a,o):s.isSpriteMaterial?(function(l,h){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,l.rotation.value=h.rotation,h.map&&(l.map.value=h.map,t(h.map,l.mapTransform)),h.alphaMap&&(l.alphaMap.value=h.alphaMap,t(h.alphaMap,l.alphaMapTransform)),h.alphaTest>0&&(l.alphaTest.value=h.alphaTest)})(r,s):s.isShadowMaterial?(r.color.value.copy(s.color),r.opacity.value=s.opacity):s.isShaderMaterial&&(s.uniformsNeedUpdate=!1)}}}function Wg(n,e,t,i){let r={},s={},a=[],o=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function c(p,d,m,f){if((function(_,g,v,x){let M=_.value,b=g+"_"+v;if(x[b]===void 0)return typeof M=="number"||typeof M=="boolean"?x[b]=M:ArrayBuffer.isView(M)?x[b]=M.slice():x[b]=M.clone(),!0;{let y=x[b];if(typeof M=="number"||typeof M=="boolean"){if(y!==M)return x[b]=M,!0}else{if(ArrayBuffer.isView(M))return!0;if(y.equals(M)===!1)return y.copy(M),!0}}return!1})(p,d,m,f)===!0){let _=p.__offset,g=p.value;if(Array.isArray(g)){let v=0;for(let x=0;x<g.length;x++){let M=g[x],b=h(M);l(M,p.__data,v),typeof M=="number"||typeof M=="boolean"||M.isMatrix3||ArrayBuffer.isView(M)||(v+=b.storage/Float32Array.BYTES_PER_ELEMENT)}}else l(g,p.__data,0);n.bufferSubData(n.UNIFORM_BUFFER,_,p.__data)}}function l(p,d,m){typeof p=="number"||typeof p=="boolean"?d[0]=p:p.isMatrix3?(d[0]=p.elements[0],d[1]=p.elements[1],d[2]=p.elements[2],d[3]=0,d[4]=p.elements[3],d[5]=p.elements[4],d[6]=p.elements[5],d[7]=0,d[8]=p.elements[6],d[9]=p.elements[7],d[10]=p.elements[8],d[11]=0):ArrayBuffer.isView(p)?d.set(new p.constructor(p.buffer,p.byteOffset,d.length)):p.toArray(d,m)}function h(p){let d={boundary:0,storage:0};return typeof p=="number"||typeof p=="boolean"?(d.boundary=4,d.storage=4):p.isVector2?(d.boundary=8,d.storage=8):p.isVector3||p.isColor?(d.boundary=16,d.storage=12):p.isVector4?(d.boundary=16,d.storage=16):p.isMatrix3?(d.boundary=48,d.storage=48):p.isMatrix4?(d.boundary=64,d.storage=64):p.isTexture?Ie("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(p)?(d.boundary=16,d.storage=p.byteLength):Ie("WebGLRenderer: Unsupported uniform value type.",p),d}function u(p){let d=p.target;d.removeEventListener("dispose",u);let m=a.indexOf(d.__bindingPointIndex);a.splice(m,1),n.deleteBuffer(r[d.id]),delete r[d.id],delete s[d.id]}return{bind:function(p,d){let m=d.program;i.uniformBlockBinding(p,m)},update:function(p,d){let m=r[p.id];m===void 0&&((function(g){let v=g.uniforms,x=0,M=16;for(let y=0,C=v.length;y<C;y++){let N=Array.isArray(v[y])?v[y]:[v[y]];for(let L=0,D=N.length;L<D;L++){let z=N[L],B=Array.isArray(z.value)?z.value:[z.value];for(let Z=0,G=B.length;Z<G;Z++){let V=h(B[Z]),J=x%M,X=J%V.boundary,ae=J+X;x+=X,ae!==0&&M-ae<V.storage&&(x+=M-ae),z.__data=new Float32Array(V.storage/Float32Array.BYTES_PER_ELEMENT),z.__offset=x,x+=V.storage}}}let b=x%M;b>0&&(x+=M-b),g.__size=x,g.__cache={}})(p),m=(function(g){let v=(function(){for(let y=0;y<o;y++)if(a.indexOf(y)===-1)return a.push(y),y;return Le("WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0})();g.__bindingPointIndex=v;let x=n.createBuffer(),M=g.__size,b=g.usage;return n.bindBuffer(n.UNIFORM_BUFFER,x),n.bufferData(n.UNIFORM_BUFFER,M,b),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,v,x),x})(p),r[p.id]=m,p.addEventListener("dispose",u));let f=d.program;i.updateUBOMapping(p,f);let _=e.render.frame;s[p.id]!==_&&((function(g){let v=r[g.id],x=g.uniforms,M=g.__cache;n.bindBuffer(n.UNIFORM_BUFFER,v);for(let b=0,y=x.length;b<y;b++){let C=x[b];if(Array.isArray(C))for(let N=0,L=C.length;N<L;N++)c(C[N],b,N,M);else c(C,b,0,M)}n.bindBuffer(n.UNIFORM_BUFFER,null)})(p),s[p.id]=_)},dispose:function(){for(let p in r)n.deleteBuffer(r[p]);a=[],r={},s={}}}}Np.set(-1,0,0,0,1,0,0,0,1);var Xg=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Jn=null,da=class{constructor(e={}){let{canvas:t=Jd(),context:i=null,depth:r=!0,stencil:s=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:p=!1,outputBufferType:d=fn}=e,m;if(this.isWebGLRenderer=!0,i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");m=i.getContextAttributes().alpha}else m=a;let f=d,_=new Set([Wc,Hc,Jo]),g=new Set([fn,vi,rs,ss,Yo,Zo]),v=new Uint32Array(4),x=new Int32Array(4),M=new A,b=null,y=null,C=[],N=[],L=null;this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Dn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let D=this,z=!1,B=null,Z=null,G=null,V=null;this._outputColorSpace=Xt;let J=0,X=0,ae=null,ve=-1,te=null,$=new it,ie=new it,Q=null,oe=new Me(0),le=0,me=t.width,Pe=t.height,se=1,I=null,E=null,P=new it(0,0,me,Pe),O=new it(0,0,me,Pe),S=!1,F=new pi,U=!1,R=!1,W=new Be,q=new A,ee=new it,de={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},be=!1;function Te(){return ae===null?se:1}let _e,Ue,ce,pe,ue,xe,at,et,St,Zt,Ae,nt,je,Bt,ot,Pt,vt,mn,En,Xi,Bn,Mi,Aa,k=i;function gu(w,H){return t.getContext(w,H)}try{let w={alpha:!0,depth:r,stencil:s,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"185"}`),t.addEventListener("webglcontextlost",_u,!1),t.addEventListener("webglcontextrestored",yu,!1),t.addEventListener("webglcontextcreationerror",xu,!1),k===null){let H="webgl2";if(k=gu(H,w),k===null)throw gu(H)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}}catch(w){throw Le("WebGLRenderer: "+w.message),w}function vu(){_e=new _m(k),_e.init(),Bn=new Gg(k,_e),Ue=new fm(k,_e,e,Bn),ce=new zg(k,_e),Ue.reversedDepthBuffer&&p&&ce.buffers.depth.setReversed(!0),Z=k.createFramebuffer(),G=k.createFramebuffer(),V=k.createFramebuffer(),pe=new Mm(k),ue=new Cg,xe=new kg(k,_e,ce,ue,Ue,Bn,pe),at=new vm(D),et=new cm(k),Mi=new dm(k,et),St=new ym(k,et,pe,Mi),Zt=new bm(k,St,et,Mi,pe),mn=new Sm(k,Ue,xe),ot=new mm(ue),Ae=new Ag(D,at,_e,Ue,Mi,ot),nt=new Hg(D,ue),je=new Pg,Bt=new Ug(_e),vt=new um(D,at,ce,Zt,m,c),Pt=new Bg(D,Zt,Ue),Aa=new Wg(k,pe,Ue,ce),En=new pm(k,_e,pe),Xi=new xm(k,_e,pe),pe.programs=Ae.programs,D.capabilities=Ue,D.extensions=_e,D.properties=ue,D.renderLists=je,D.shadowMap=Pt,D.state=ce,D.info=pe}vu(),f!==fn&&(L=new Em(f,t.width,t.height,o,r,s));let Et=new qh(D,k);function _u(w){w.preventDefault(),bh("WebGLRenderer: Context Lost."),z=!0}function yu(){bh("WebGLRenderer: Context Restored."),z=!1;let w=pe.autoReset,H=Pt.enabled,K=Pt.autoUpdate,re=Pt.needsUpdate,ne=Pt.type;vu(),pe.autoReset=w,Pt.enabled=H,Pt.autoUpdate=K,Pt.needsUpdate=re,Pt.type=ne}function xu(w){Le("WebGLRenderer: A WebGL context could not be created. Reason: ",w.statusMessage)}function Mu(w){let H=w.target;H.removeEventListener("dispose",Mu),(function(K){(function(re){let ne=ue.get(re).programs;ne!==void 0&&(ne.forEach(function(fe){Ae.releaseProgram(fe)}),re.isShaderMaterial&&Ae.releaseShaderCache(re))})(K),ue.remove(K)})(H)}function Su(w,H,K){w.transparent===!0&&w.side===jn&&w.forceSinglePass===!1?(w.side=tn,w.needsUpdate=!0,Ra(w,H,K),w.side=es,w.needsUpdate=!0,Ra(w,H,K),w.side=jn):Ra(w,H,K)}this.xr=Et,this.getContext=function(){return k},this.getContextAttributes=function(){return k.getContextAttributes()},this.forceContextLoss=function(){let w=_e.get("WEBGL_lose_context");w&&w.loseContext()},this.forceContextRestore=function(){let w=_e.get("WEBGL_lose_context");w&&w.restoreContext()},this.getPixelRatio=function(){return se},this.setPixelRatio=function(w){w!==void 0&&(se=w,this.setSize(me,Pe,!1))},this.getSize=function(w){return w.set(me,Pe)},this.setSize=function(w,H,K=!0){Et.isPresenting?Ie("WebGLRenderer: Can't change size while VR device is presenting."):(me=w,Pe=H,t.width=Math.floor(w*se),t.height=Math.floor(H*se),K===!0&&(t.style.width=w+"px",t.style.height=H+"px"),L!==null&&L.setSize(t.width,t.height),this.setViewport(0,0,w,H))},this.getDrawingBufferSize=function(w){return w.set(me*se,Pe*se).floor()},this.setDrawingBufferSize=function(w,H,K){me=w,Pe=H,se=K,t.width=Math.floor(w*K),t.height=Math.floor(H*K),this.setViewport(0,0,w,H)},this.setEffects=function(w){if(f!==fn){if(w){for(let H=0;H<w.length;H++)if(w[H].isOutputPass===!0){Ie("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}L.setEffects(w||[])}else Le("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.")},this.getCurrentViewport=function(w){return w.copy($)},this.getViewport=function(w){return w.copy(P)},this.setViewport=function(w,H,K,re){w.isVector4?P.set(w.x,w.y,w.z,w.w):P.set(w,H,K,re),ce.viewport($.copy(P).multiplyScalar(se).round())},this.getScissor=function(w){return w.copy(O)},this.setScissor=function(w,H,K,re){w.isVector4?O.set(w.x,w.y,w.z,w.w):O.set(w,H,K,re),ce.scissor(ie.copy(O).multiplyScalar(se).round())},this.getScissorTest=function(){return S},this.setScissorTest=function(w){ce.setScissorTest(S=w)},this.setOpaqueSort=function(w){I=w},this.setTransparentSort=function(w){E=w},this.getClearColor=function(w){return w.copy(vt.getClearColor())},this.setClearColor=function(){vt.setClearColor(...arguments)},this.getClearAlpha=function(){return vt.getClearAlpha()},this.setClearAlpha=function(){vt.setClearAlpha(...arguments)},this.clear=function(w=!0,H=!0,K=!0){let re=0;if(w){let ne=!1;if(ae!==null){let fe=ae.texture.format;ne=_.has(fe)}if(ne){let fe=ae.texture.type,ye=g.has(fe),Se=vt.getClearColor(),Ee=vt.getClearAlpha(),Fe=Se.r,Ke=Se.g,$e=Se.b;ye?(v[0]=Fe,v[1]=Ke,v[2]=$e,v[3]=Ee,k.clearBufferuiv(k.COLOR,0,v)):(x[0]=Fe,x[1]=Ke,x[2]=$e,x[3]=Ee,k.clearBufferiv(k.COLOR,0,x))}else re|=k.COLOR_BUFFER_BIT}H&&(re|=k.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),K&&(re|=k.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),re!==0&&k.clear(re)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(w){w.setRenderer(this),B=w},this.dispose=function(){t.removeEventListener("webglcontextlost",_u,!1),t.removeEventListener("webglcontextrestored",yu,!1),t.removeEventListener("webglcontextcreationerror",xu,!1),vt.dispose(),je.dispose(),Bt.dispose(),ue.dispose(),at.dispose(),Zt.dispose(),Mi.dispose(),Aa.dispose(),Ae.dispose(),Et.dispose(),Et.removeEventListener("sessionstart",bu),Et.removeEventListener("sessionend",Tu),ji.stop()},this.renderBufferDirect=function(w,H,K,re,ne,fe){H===null&&(H=de);let ye=ne.isMesh&&ne.matrixWorld.determinantAffine()<0,Se=(function(Ye,pt,zt,Oe,Ge){pt.isScene!==!0&&(pt=de),xe.resetTextureUnits();let wn=pt.fog,Al=Oe.isMeshStandardMaterial||Oe.isMeshLambertMaterial||Oe.isMeshPhongMaterial?pt.environment:null,Pa=ae===null?D.outputColorSpace:ae.isXRRenderTarget===!0?ae.texture.colorSpace:Ze.workingColorSpace,xs=Oe.isMeshStandardMaterial||Oe.isMeshLambertMaterial&&!Oe.envMap||Oe.isMeshPhongMaterial&&!Oe.envMap,zn=at.get(Oe.envMap||Al,xs),yr=Oe.vertexColors===!0&&!!zt.attributes.color&&zt.attributes.color.itemSize===4,ni=!!zt.attributes.tangent&&(!!Oe.normalMap||Oe.anisotropy>0),Cl=!!zt.morphAttributes.position,xr=!!zt.morphAttributes.normal,Tf=!!zt.morphAttributes.color,Pu=Dn;Oe.toneMapped&&(ae!==null&&ae.isXRRenderTarget!==!0||(Pu=D.toneMapping));let Iu=zt.morphAttributes.position||zt.morphAttributes.normal||zt.morphAttributes.color,Ef=Iu!==void 0?Iu.length:0,ze=ue.get(Oe),qi=y.state.lights;if(U===!0&&(R===!0||Ye!==te)){let At=Ye===te&&Oe.id===ve;ot.setState(Oe,Ye,At)}let An=!1;Oe.version===ze.__version?ze.needsLights&&ze.lightsStateVersion!==qi.state.version||ze.outputColorSpace!==Pa||Ge.isBatchedMesh&&ze.batching===!1?An=!0:Ge.isBatchedMesh||ze.batching!==!0?Ge.isBatchedMesh&&ze.batchingColor===!0&&Ge.colorTexture===null||Ge.isBatchedMesh&&ze.batchingColor===!1&&Ge.colorTexture!==null||Ge.isInstancedMesh&&ze.instancing===!1?An=!0:Ge.isInstancedMesh||ze.instancing!==!0?Ge.isSkinnedMesh&&ze.skinning===!1?An=!0:Ge.isSkinnedMesh||ze.skinning!==!0?Ge.isInstancedMesh&&ze.instancingColor===!0&&Ge.instanceColor===null||Ge.isInstancedMesh&&ze.instancingColor===!1&&Ge.instanceColor!==null||Ge.isInstancedMesh&&ze.instancingMorph===!0&&Ge.morphTexture===null||Ge.isInstancedMesh&&ze.instancingMorph===!1&&Ge.morphTexture!==null||ze.envMap!==zn||Oe.fog===!0&&ze.fog!==wn?An=!0:ze.numClippingPlanes===void 0||ze.numClippingPlanes===ot.numPlanes&&ze.numIntersection===ot.numIntersection?(ze.vertexAlphas!==yr||ze.vertexTangents!==ni||ze.morphTargets!==Cl||ze.morphNormals!==xr||ze.morphColors!==Tf||ze.toneMapping!==Pu||ze.morphTargetsCount!==Ef||!!ze.lightProbeGrid!=y.state.lightProbeGridArray.length>0)&&(An=!0):An=!0:An=!0:An=!0:An=!0:(An=!0,ze.__version=Oe.version);let Si=ze.currentProgram;An===!0&&(Si=Ra(Oe,pt,Ge),B&&Oe.isNodeMaterial&&B.onUpdateProgram(Oe,Si,ze));let Lu=!1,Mr=!1,Rl=!1,ft=Si.getUniforms(),gn=ze.uniforms;if(ce.useProgram(Si.program)&&(Lu=!0,Mr=!0,Rl=!0),Oe.id!==ve&&(ve=Oe.id,Mr=!0),ze.needsLights){let At=(function(Gn,Il){if(Gn.length===0)return null;if(Gn.length===1)return Gn[0].texture!==null?Gn[0]:null;M.setFromMatrixPosition(Il.matrixWorld);for(let Sr=0,wf=Gn.length;Sr<wf;Sr++){let Ll=Gn[Sr];if(Ll.texture!==null&&Ll.boundingBox.containsPoint(M))return Ll}return null})(y.state.lightProbeGridArray,Ge);ze.lightProbeGrid!==At&&(ze.lightProbeGrid=At,Mr=!0)}if(Lu||te!==Ye){ce.buffers.depth.getReversed()&&Ye.reversedDepth!==!0&&(Ye._reversedDepth=!0,Ye.updateProjectionMatrix()),ft.setValue(k,"projectionMatrix",Ye.projectionMatrix),ft.setValue(k,"viewMatrix",Ye.matrixWorldInverse);let At=ft.map.cameraPosition;At!==void 0&&At.setValue(k,q.setFromMatrixPosition(Ye.matrixWorld)),Ue.logarithmicDepthBuffer&&ft.setValue(k,"logDepthBufFC",2/(Math.log(Ye.far+1)/Math.LN2)),(Oe.isMeshPhongMaterial||Oe.isMeshToonMaterial||Oe.isMeshLambertMaterial||Oe.isMeshBasicMaterial||Oe.isMeshStandardMaterial||Oe.isShaderMaterial)&&ft.setValue(k,"isOrthographic",Ye.isOrthographicCamera===!0),te!==Ye&&(te=Ye,Mr=!0,Rl=!0)}if(ze.needsLights&&(qi.state.directionalShadowMap.length>0&&ft.setValue(k,"directionalShadowMap",qi.state.directionalShadowMap,xe),qi.state.spotShadowMap.length>0&&ft.setValue(k,"spotShadowMap",qi.state.spotShadowMap,xe),qi.state.pointShadowMap.length>0&&ft.setValue(k,"pointShadowMap",qi.state.pointShadowMap,xe)),Ge.isSkinnedMesh){ft.setOptional(k,Ge,"bindMatrix"),ft.setOptional(k,Ge,"bindMatrixInverse");let At=Ge.skeleton;At&&(At.boneTexture===null&&At.computeBoneTexture(),ft.setValue(k,"boneTexture",At.boneTexture,xe))}Ge.isBatchedMesh&&(ft.setOptional(k,Ge,"batchingTexture"),ft.setValue(k,"batchingTexture",Ge._matricesTexture,xe),ft.setOptional(k,Ge,"batchingIdTexture"),ft.setValue(k,"batchingIdTexture",Ge._indirectTexture,xe),ft.setOptional(k,Ge,"batchingColorTexture"),Ge._colorsTexture!==null&&ft.setValue(k,"batchingColorTexture",Ge._colorsTexture,xe));let Pl=zt.morphAttributes;if(Pl.position===void 0&&Pl.normal===void 0&&Pl.color===void 0||mn.update(Ge,zt,Si),(Mr||ze.receiveShadow!==Ge.receiveShadow)&&(ze.receiveShadow=Ge.receiveShadow,ft.setValue(k,"receiveShadow",Ge.receiveShadow)),(Oe.isMeshStandardMaterial||Oe.isMeshLambertMaterial||Oe.isMeshPhongMaterial)&&Oe.envMap===null&&pt.environment!==null&&(gn.envMapIntensity.value=pt.environmentIntensity),gn.dfgLUT!==void 0&&(gn.dfgLUT.value=(Jn===null&&(Jn=new di(Xg,16,16,hr,Zn),Jn.name="DFG_LUT",Jn.minFilter=Rt,Jn.magFilter=Rt,Jn.wrapS=Ii,Jn.wrapT=Ii,Jn.generateMipmaps=!1,Jn.needsUpdate=!0),Jn)),Mr){if(ft.setValue(k,"toneMappingExposure",D.toneMappingExposure),ze.needsLights&&(Cn=Rl,(kn=gn).ambientLightColor.needsUpdate=Cn,kn.lightProbe.needsUpdate=Cn,kn.directionalLights.needsUpdate=Cn,kn.directionalLightShadows.needsUpdate=Cn,kn.pointLights.needsUpdate=Cn,kn.pointLightShadows.needsUpdate=Cn,kn.spotLights.needsUpdate=Cn,kn.spotLightShadows.needsUpdate=Cn,kn.rectAreaLights.needsUpdate=Cn,kn.hemisphereLights.needsUpdate=Cn),wn&&Oe.fog===!0&&nt.refreshFogUniforms(gn,wn),nt.refreshMaterialUniforms(gn,Oe,se,Pe,y.state.transmissionRenderTarget[Ye.id]),ze.needsLights&&ze.lightProbeGrid){let At=ze.lightProbeGrid;gn.probesSH.value=At.texture,gn.probesMin.value.copy(At.boundingBox.min),gn.probesMax.value.copy(At.boundingBox.max),gn.probesResolution.value.copy(At.resolution)}ls.upload(k,Cu(ze),gn,xe)}var kn,Cn;if(Oe.isShaderMaterial&&Oe.uniformsNeedUpdate===!0&&(ls.upload(k,Cu(ze),gn,xe),Oe.uniformsNeedUpdate=!1),Oe.isSpriteMaterial&&ft.setValue(k,"center",Ge.center),ft.setValue(k,"modelViewMatrix",Ge.modelViewMatrix),ft.setValue(k,"normalMatrix",Ge.normalMatrix),ft.setValue(k,"modelMatrix",Ge.matrixWorld),Oe.uniformsGroups!==void 0){let At=Oe.uniformsGroups;for(let Gn=0,Il=At.length;Gn<Il;Gn++){let Sr=At[Gn];Aa.update(Sr,Si),Aa.bind(Sr,Si)}}return Si})(w,H,K,re,ne);ce.setMaterial(re,ye);let Ee=K.index,Fe=1;if(re.wireframe===!0){if(Ee=St.getWireframeAttribute(K),Ee===void 0)return;Fe=2}let Ke=K.drawRange,$e=K.attributes.position,De=Ke.start*Fe,Qe=(Ke.start+Ke.count)*Fe;fe!==null&&(De=Math.max(De,fe.start*Fe),Qe=Math.min(Qe,(fe.start+fe.count)*Fe)),Ee!==null?(De=Math.max(De,0),Qe=Math.min(Qe,Ee.count)):$e!=null&&(De=Math.max(De,0),Qe=Math.min(Qe,$e.count));let It=Qe-De;if(It<0||It===1/0)return;let wt;Mi.setup(ne,re,Se,K,Ee);let dt=En;if(Ee!==null&&(wt=et.get(Ee),dt=Xi,dt.setIndex(wt)),ne.isMesh)re.wireframe===!0?(ce.setLineWidth(re.wireframeLinewidth*Te()),dt.setMode(k.LINES)):dt.setMode(k.TRIANGLES);else if(ne.isLine){let Ye=re.linewidth;Ye===void 0&&(Ye=1),ce.setLineWidth(Ye*Te()),ne.isLineSegments?dt.setMode(k.LINES):ne.isLineLoop?dt.setMode(k.LINE_LOOP):dt.setMode(k.LINE_STRIP)}else ne.isPoints?dt.setMode(k.POINTS):ne.isSprite&&dt.setMode(k.TRIANGLES);if(ne.isBatchedMesh)if(_e.get("WEBGL_multi_draw"))dt.renderMultiDraw(ne._multiDrawStarts,ne._multiDrawCounts,ne._multiDrawCount);else{let Ye=ne._multiDrawStarts,pt=ne._multiDrawCounts,zt=ne._multiDrawCount,Oe=Ee?et.get(Ee).bytesPerElement:1,Ge=ue.get(re).currentProgram.getUniforms();for(let wn=0;wn<zt;wn++)Ge.setValue(k,"_gl_DrawID",wn),dt.render(Ye[wn]/Oe,pt[wn])}else if(ne.isInstancedMesh)dt.renderInstances(De,It,ne.count);else if(K.isInstancedBufferGeometry){let Ye=K._maxInstanceCount!==void 0?K._maxInstanceCount:1/0,pt=Math.min(K.instanceCount,Ye);dt.renderInstances(De,It,pt)}else dt.render(De,It)},this.compile=function(w,H,K=null){K===null&&(K=w),y=Bt.get(K),y.init(H),N.push(y),K.traverseVisible(function(ne){ne.isLight&&ne.layers.test(H.layers)&&(y.pushLight(ne),ne.castShadow&&y.pushShadow(ne))}),w!==K&&w.traverseVisible(function(ne){ne.isLight&&ne.layers.test(H.layers)&&(y.pushLight(ne),ne.castShadow&&y.pushShadow(ne))}),y.setupLights();let re=new Set;return w.traverse(function(ne){if(!(ne.isMesh||ne.isPoints||ne.isLine||ne.isSprite))return;let fe=ne.material;if(fe)if(Array.isArray(fe))for(let ye=0;ye<fe.length;ye++){let Se=fe[ye];Su(Se,K,ne),re.add(Se)}else Su(fe,K,ne),re.add(fe)}),y=N.pop(),re},this.compileAsync=function(w,H,K=null){let re=this.compile(w,H,K);return new Promise(ne=>{function fe(){re.forEach(function(ye){ue.get(ye).currentProgram.isReady()&&re.delete(ye)}),re.size!==0?setTimeout(fe,10):ne(w)}_e.get("KHR_parallel_shader_compile")!==null?fe():setTimeout(fe,10)})};let El=null;function bu(){ji.stop()}function Tu(){ji.start()}let ji=new Cp;function wl(w,H,K,re){if(w.visible===!1)return;if(w.layers.test(H.layers)){if(w.isGroup)K=w.renderOrder;else if(w.isLOD)w.autoUpdate===!0&&w.update(H);else if(w.isLightProbeGrid)y.pushLightProbeGrid(w);else if(w.isLight)y.pushLight(w),w.castShadow&&y.pushShadow(w);else if(w.isSprite){if(!w.frustumCulled||F.intersectsSprite(w)){re&&ee.setFromMatrixPosition(w.matrixWorld).applyMatrix4(W);let fe=Zt.update(w),ye=w.material;ye.visible&&b.push(w,fe,ye,K,ee.z,null)}}else if((w.isMesh||w.isLine||w.isPoints)&&(!w.frustumCulled||F.intersectsObject(w))){let fe=Zt.update(w),ye=w.material;if(re&&(w.boundingSphere!==void 0?(w.boundingSphere===null&&w.computeBoundingSphere(),ee.copy(w.boundingSphere.center)):(fe.boundingSphere===null&&fe.computeBoundingSphere(),ee.copy(fe.boundingSphere.center)),ee.applyMatrix4(w.matrixWorld).applyMatrix4(W)),Array.isArray(ye)){let Se=fe.groups;for(let Ee=0,Fe=Se.length;Ee<Fe;Ee++){let Ke=Se[Ee],$e=ye[Ke.materialIndex];$e&&$e.visible&&b.push(w,fe,$e,K,ee.z,Ke)}}else ye.visible&&b.push(w,fe,ye,K,ee.z,null)}}let ne=w.children;for(let fe=0,ye=ne.length;fe<ye;fe++)wl(ne[fe],H,K,re)}function Eu(w,H,K,re){let{opaque:ne,transmissive:fe,transparent:ye}=w;y.setupLightsView(K),U===!0&&ot.setGlobalState(D.clippingPlanes,K),re&&ce.viewport($.copy(re)),ne.length>0&&Ca(ne,H,K),fe.length>0&&Ca(fe,H,K),ye.length>0&&Ca(ye,H,K),ce.buffers.depth.setTest(!0),ce.buffers.depth.setMask(!0),ce.buffers.color.setMask(!0),ce.setPolygonOffset(!1)}function wu(w,H,K,re){if((K.isScene===!0?K.overrideMaterial:null)!==null)return;if(y.state.transmissionRenderTarget[re.id]===void 0){let $e=_e.has("EXT_color_buffer_half_float")||_e.has("EXT_color_buffer_float");y.state.transmissionRenderTarget[re.id]=new hn(1,1,{generateMipmaps:!0,type:$e?Zn:fn,minFilter:Yn,samples:Math.max(4,Ue.samples),stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Ze.workingColorSpace})}let ne=y.state.transmissionRenderTarget[re.id],fe=re.viewport||$;ne.setSize(fe.z*D.transmissionResolutionScale,fe.w*D.transmissionResolutionScale);let ye=D.getRenderTarget(),Se=D.getActiveCubeFace(),Ee=D.getActiveMipmapLevel();D.setRenderTarget(ne),D.getClearColor(oe),le=D.getClearAlpha(),le<1&&D.setClearColor(16777215,.5),D.clear(),be&&vt.render(K);let Fe=D.toneMapping;D.toneMapping=Dn;let Ke=re.viewport;if(re.viewport!==void 0&&(re.viewport=void 0),y.setupLightsView(re),U===!0&&ot.setGlobalState(D.clippingPlanes,re),Ca(w,K,re),xe.updateMultisampleRenderTarget(ne),xe.updateRenderTargetMipmap(ne),_e.has("WEBGL_multisampled_render_to_texture")===!1){let $e=!1;for(let De=0,Qe=H.length;De<Qe;De++){let It=H[De],{object:wt,geometry:dt,material:Ye,group:pt}=It;if(Ye.side===jn&&wt.layers.test(re.layers)){let zt=Ye.side;Ye.side=tn,Ye.needsUpdate=!0,Au(wt,K,re,dt,Ye,pt),Ye.side=zt,Ye.needsUpdate=!0,$e=!0}}$e===!0&&(xe.updateMultisampleRenderTarget(ne),xe.updateRenderTargetMipmap(ne))}D.setRenderTarget(ye,Se,Ee),D.setClearColor(oe,le),Ke!==void 0&&(re.viewport=Ke),D.toneMapping=Fe}function Ca(w,H,K){let re=H.isScene===!0?H.overrideMaterial:null;for(let ne=0,fe=w.length;ne<fe;ne++){let ye=w[ne],{object:Se,geometry:Ee,group:Fe}=ye,Ke=ye.material;Ke.allowOverride===!0&&re!==null&&(Ke=re),Se.layers.test(K.layers)&&Au(Se,H,K,Ee,Ke,Fe)}}function Au(w,H,K,re,ne,fe){w.onBeforeRender(D,H,K,re,ne,fe),w.modelViewMatrix.multiplyMatrices(K.matrixWorldInverse,w.matrixWorld),w.normalMatrix.getNormalMatrix(w.modelViewMatrix),ne.onBeforeRender(D,H,K,re,w,fe),ne.transparent===!0&&ne.side===jn&&ne.forceSinglePass===!1?(ne.side=tn,ne.needsUpdate=!0,D.renderBufferDirect(K,H,re,ne,w,fe),ne.side=es,ne.needsUpdate=!0,D.renderBufferDirect(K,H,re,ne,w,fe),ne.side=jn):D.renderBufferDirect(K,H,re,ne,w,fe),w.onAfterRender(D,H,K,re,ne,fe)}function Ra(w,H,K){H.isScene!==!0&&(H=de);let re=ue.get(w),ne=y.state.lights,fe=y.state.shadowsArray,ye=ne.state.version,Se=Ae.getParameters(w,ne.state,fe,H,K,y.state.lightProbeGridArray),Ee=Ae.getProgramCacheKey(Se),Fe=re.programs;re.environment=w.isMeshStandardMaterial||w.isMeshLambertMaterial||w.isMeshPhongMaterial?H.environment:null,re.fog=H.fog;let Ke=w.isMeshStandardMaterial||w.isMeshLambertMaterial&&!w.envMap||w.isMeshPhongMaterial&&!w.envMap;re.envMap=at.get(w.envMap||re.environment,Ke),re.envMapRotation=re.environment!==null&&w.envMap===null?H.environmentRotation:w.envMapRotation,Fe===void 0&&(w.addEventListener("dispose",Mu),Fe=new Map,re.programs=Fe);let $e=Fe.get(Ee);if($e!==void 0){if(re.currentProgram===$e&&re.lightsStateVersion===ye)return Ru(w,Se),$e}else Se.uniforms=Ae.getUniforms(w),B!==null&&w.isNodeMaterial&&B.build(w,K,Se),w.onBeforeCompile(Se,D),$e=Ae.acquireProgram(Se,Ee),Fe.set(Ee,$e),re.uniforms=Se.uniforms;let De=re.uniforms;return(w.isShaderMaterial||w.isRawShaderMaterial)&&w.clipping!==!0||(De.clippingPlanes=ot.uniform),Ru(w,Se),re.needsLights=(function(Qe){return Qe.isMeshLambertMaterial||Qe.isMeshToonMaterial||Qe.isMeshPhongMaterial||Qe.isMeshStandardMaterial||Qe.isShadowMaterial||Qe.isShaderMaterial&&Qe.lights===!0})(w),re.lightsStateVersion=ye,re.needsLights&&(De.ambientLightColor.value=ne.state.ambient,De.lightProbe.value=ne.state.probe,De.directionalLights.value=ne.state.directional,De.directionalLightShadows.value=ne.state.directionalShadow,De.spotLights.value=ne.state.spot,De.spotLightShadows.value=ne.state.spotShadow,De.rectAreaLights.value=ne.state.rectArea,De.ltc_1.value=ne.state.rectAreaLTC1,De.ltc_2.value=ne.state.rectAreaLTC2,De.pointLights.value=ne.state.point,De.pointLightShadows.value=ne.state.pointShadow,De.hemisphereLights.value=ne.state.hemi,De.directionalShadowMatrix.value=ne.state.directionalShadowMatrix,De.spotLightMatrix.value=ne.state.spotLightMatrix,De.spotLightMap.value=ne.state.spotLightMap,De.pointShadowMatrix.value=ne.state.pointShadowMatrix),re.lightProbeGrid=y.state.lightProbeGridArray.length>0,re.currentProgram=$e,re.uniformsList=null,$e}function Cu(w){if(w.uniformsList===null){let H=w.currentProgram.getUniforms();w.uniformsList=ls.seqWithValue(H.seq,w.uniforms)}return w.uniformsList}function Ru(w,H){let K=ue.get(w);K.outputColorSpace=H.outputColorSpace,K.batching=H.batching,K.batchingColor=H.batchingColor,K.instancing=H.instancing,K.instancingColor=H.instancingColor,K.instancingMorph=H.instancingMorph,K.skinning=H.skinning,K.morphTargets=H.morphTargets,K.morphNormals=H.morphNormals,K.morphColors=H.morphColors,K.morphTargetsCount=H.morphTargetsCount,K.numClippingPlanes=H.numClippingPlanes,K.numIntersection=H.numClipIntersection,K.vertexAlphas=H.vertexAlphas,K.vertexTangents=H.vertexTangents,K.toneMapping=H.toneMapping}ji.setAnimationLoop(function(w){El&&El(w)}),typeof self<"u"&&ji.setContext(self),this.setAnimationLoop=function(w){El=w,Et.setAnimationLoop(w),w===null?ji.stop():ji.start()},Et.addEventListener("sessionstart",bu),Et.addEventListener("sessionend",Tu),this.render=function(w,H){if(H!==void 0&&H.isCamera!==!0)return void Le("WebGLRenderer.render: camera is not an instance of THREE.Camera.");if(z===!0)return;B!==null&&B.renderStart(w,H);let K=Et.enabled===!0&&Et.isPresenting===!0,re=L!==null&&(ae===null||K)&&L.begin(D,ae);if(w.matrixWorldAutoUpdate===!0&&w.updateMatrixWorld(),H.parent===null&&H.matrixWorldAutoUpdate===!0&&H.updateMatrixWorld(),Et.enabled!==!0||Et.isPresenting!==!0||L!==null&&L.isCompositing()!==!1||(Et.cameraAutoUpdate===!0&&Et.updateCamera(H),H=Et.getCamera()),w.isScene===!0&&w.onBeforeRender(D,w,H,ae),y=Bt.get(w,N.length),y.init(H),y.state.textureUnits=xe.getTextureUnits(),N.push(y),W.multiplyMatrices(H.projectionMatrix,H.matrixWorldInverse),F.setFromProjectionMatrix(W,hi,H.reversedDepth),R=this.localClippingEnabled,U=ot.init(this.clippingPlanes,R),b=je.get(w,C.length),b.init(),C.push(b),Et.enabled===!0&&Et.isPresenting===!0){let fe=D.xr.getDepthSensingMesh();fe!==null&&wl(fe,H,-1/0,D.sortObjects)}wl(w,H,0,D.sortObjects),b.finish(),D.sortObjects===!0&&b.sort(I,E,H.reversedDepth),be=Et.enabled===!1||Et.isPresenting===!1||Et.hasDepthSensing()===!1,be&&vt.addToRenderList(b,w),this.info.render.frame++,this.info.autoReset===!0&&this.info.reset(),U===!0&&ot.beginShadows();let ne=y.state.shadowsArray;if(Pt.render(ne,w,H),U===!0&&ot.endShadows(),(re&&L.hasRenderPass())===!1){let fe=b.opaque,ye=b.transmissive;if(y.setupLights(),H.isArrayCamera){let Se=H.cameras;if(ye.length>0)for(let Ee=0,Fe=Se.length;Ee<Fe;Ee++)wu(fe,ye,w,Se[Ee]);be&&vt.render(w);for(let Ee=0,Fe=Se.length;Ee<Fe;Ee++){let Ke=Se[Ee];Eu(b,w,Ke,Ke.viewport)}}else ye.length>0&&wu(fe,ye,w,H),be&&vt.render(w),Eu(b,w,H)}ae!==null&&X===0&&(xe.updateMultisampleRenderTarget(ae),xe.updateRenderTargetMipmap(ae)),re&&L.end(D),w.isScene===!0&&w.onAfterRender(D,w,H),Mi.resetDefaultState(),ve=-1,te=null,N.pop(),N.length>0?(y=N[N.length-1],xe.setTextureUnits(y.state.textureUnits),U===!0&&ot.setGlobalState(D.clippingPlanes,y.state.camera)):y=null,C.pop(),b=C.length>0?C[C.length-1]:null,B!==null&&B.renderEnd()},this.getActiveCubeFace=function(){return J},this.getActiveMipmapLevel=function(){return X},this.getRenderTarget=function(){return ae},this.setRenderTargetTextures=function(w,H,K){let re=ue.get(w);re.__autoAllocateDepthBuffer=w.resolveDepthBuffer===!1,re.__autoAllocateDepthBuffer===!1&&(re.__useRenderToTexture=!1),ue.get(w.texture).__webglTexture=H,ue.get(w.depthTexture).__webglTexture=re.__autoAllocateDepthBuffer?void 0:K,re.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(w,H){let K=ue.get(w);K.__webglFramebuffer=H,K.__useDefaultFramebuffer=H===void 0},this.setRenderTarget=function(w,H=0,K=0){ae=w,J=H,X=K;let re=null,ne=!1,fe=!1;if(w){let ye=ue.get(w);if(ye.__useDefaultFramebuffer!==void 0)return ce.bindFramebuffer(k.FRAMEBUFFER,ye.__webglFramebuffer),$.copy(w.viewport),ie.copy(w.scissor),Q=w.scissorTest,ce.viewport($),ce.scissor(ie),ce.setScissorTest(Q),void(ve=-1);if(ye.__webglFramebuffer===void 0)xe.setupRenderTarget(w);else if(ye.__hasExternalTextures)xe.rebindTextures(w,ue.get(w.texture).__webglTexture,ue.get(w.depthTexture).__webglTexture);else if(w.depthBuffer){let Fe=w.depthTexture;if(ye.__boundDepthTexture!==Fe){if(Fe!==null&&ue.has(Fe)&&(w.width!==Fe.image.width||w.height!==Fe.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");xe.setupDepthRenderbuffer(w)}}let Se=w.texture;(Se.isData3DTexture||Se.isDataArrayTexture||Se.isCompressedArrayTexture)&&(fe=!0);let Ee=ue.get(w).__webglFramebuffer;w.isWebGLCubeRenderTarget?(re=Array.isArray(Ee[H])?Ee[H][K]:Ee[H],ne=!0):re=w.samples>0&&xe.useMultisampledRTT(w)===!1?ue.get(w).__webglMultisampledFramebuffer:Array.isArray(Ee)?Ee[K]:Ee,$.copy(w.viewport),ie.copy(w.scissor),Q=w.scissorTest}else $.copy(P).multiplyScalar(se).floor(),ie.copy(O).multiplyScalar(se).floor(),Q=S;if(K!==0&&(re=Z),ce.bindFramebuffer(k.FRAMEBUFFER,re)&&ce.drawBuffers(w,re),ce.viewport($),ce.scissor(ie),ce.setScissorTest(Q),ne){let ye=ue.get(w.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_CUBE_MAP_POSITIVE_X+H,ye.__webglTexture,K)}else if(fe){let ye=H;for(let Se=0;Se<w.textures.length;Se++){let Ee=ue.get(w.textures[Se]);k.framebufferTextureLayer(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0+Se,Ee.__webglTexture,K,ye)}}else if(w!==null&&K!==0){let ye=ue.get(w.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,ye.__webglTexture,K)}ve=-1},this.readRenderTargetPixels=function(w,H,K,re,ne,fe,ye,Se=0){if(!w||!w.isWebGLRenderTarget)return void Le("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ee=ue.get(w).__webglFramebuffer;if(w.isWebGLCubeRenderTarget&&ye!==void 0&&(Ee=Ee[ye]),Ee){ce.bindFramebuffer(k.FRAMEBUFFER,Ee);try{let Fe=w.textures[Se],Ke=Fe.format,$e=Fe.type;if(w.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Se),!Ue.textureFormatReadable(Ke))return void Le("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");if(!Ue.textureTypeReadable($e))return void Le("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");H>=0&&H<=w.width-re&&K>=0&&K<=w.height-ne&&k.readPixels(H,K,re,ne,Bn.convert(Ke),Bn.convert($e),fe)}finally{let Fe=ae!==null?ue.get(ae).__webglFramebuffer:null;ce.bindFramebuffer(k.FRAMEBUFFER,Fe)}}},this.readRenderTargetPixelsAsync=async function(w,H,K,re,ne,fe,ye,Se=0){if(!w||!w.isWebGLRenderTarget)throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ee=ue.get(w).__webglFramebuffer;if(w.isWebGLCubeRenderTarget&&ye!==void 0&&(Ee=Ee[ye]),Ee){if(H>=0&&H<=w.width-re&&K>=0&&K<=w.height-ne){ce.bindFramebuffer(k.FRAMEBUFFER,Ee);let Fe=w.textures[Se],Ke=Fe.format,$e=Fe.type;if(w.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Se),!Ue.textureFormatReadable(Ke))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ue.textureTypeReadable($e))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let De=k.createBuffer();k.bindBuffer(k.PIXEL_PACK_BUFFER,De),k.bufferData(k.PIXEL_PACK_BUFFER,fe.byteLength,k.STREAM_READ),k.readPixels(H,K,re,ne,Bn.convert(Ke),Bn.convert($e),0);let Qe=ae!==null?ue.get(ae).__webglFramebuffer:null;ce.bindFramebuffer(k.FRAMEBUFFER,Qe);let It=k.fenceSync(k.SYNC_GPU_COMMANDS_COMPLETE,0);return k.flush(),await $d(k,It,4),k.bindBuffer(k.PIXEL_PACK_BUFFER,De),k.getBufferSubData(k.PIXEL_PACK_BUFFER,0,fe),k.deleteBuffer(De),k.deleteSync(It),fe}throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(w,H=null,K=0){let re=Math.pow(2,-K),ne=Math.floor(w.image.width*re),fe=Math.floor(w.image.height*re),ye=H!==null?H.x:0,Se=H!==null?H.y:0;xe.setTexture2D(w,0),k.copyTexSubImage2D(k.TEXTURE_2D,K,0,0,ye,Se,ne,fe),ce.unbindTexture()},this.copyTextureToTexture=function(w,H,K=null,re=null,ne=0,fe=0){let ye,Se,Ee,Fe,Ke,$e,De,Qe,It,wt=w.isCompressedTexture?w.mipmaps[fe]:w.image;if(K!==null)ye=K.max.x-K.min.x,Se=K.max.y-K.min.y,Ee=K.isBox3?K.max.z-K.min.z:1,Fe=K.min.x,Ke=K.min.y,$e=K.isBox3?K.min.z:0;else{let zn=Math.pow(2,-ne);ye=Math.floor(wt.width*zn),Se=Math.floor(wt.height*zn),Ee=w.isDataArrayTexture?wt.depth:w.isData3DTexture?Math.floor(wt.depth*zn):1,Fe=0,Ke=0,$e=0}re!==null?(De=re.x,Qe=re.y,It=re.z):(De=0,Qe=0,It=0);let dt=Bn.convert(H.format),Ye=Bn.convert(H.type),pt;H.isData3DTexture?(xe.setTexture3D(H,0),pt=k.TEXTURE_3D):H.isDataArrayTexture||H.isCompressedArrayTexture?(xe.setTexture2DArray(H,0),pt=k.TEXTURE_2D_ARRAY):(xe.setTexture2D(H,0),pt=k.TEXTURE_2D),ce.activeTexture(k.TEXTURE0),ce.pixelStorei(k.UNPACK_FLIP_Y_WEBGL,H.flipY),ce.pixelStorei(k.UNPACK_PREMULTIPLY_ALPHA_WEBGL,H.premultiplyAlpha),ce.pixelStorei(k.UNPACK_ALIGNMENT,H.unpackAlignment);let zt=ce.getParameter(k.UNPACK_ROW_LENGTH),Oe=ce.getParameter(k.UNPACK_IMAGE_HEIGHT),Ge=ce.getParameter(k.UNPACK_SKIP_PIXELS),wn=ce.getParameter(k.UNPACK_SKIP_ROWS),Al=ce.getParameter(k.UNPACK_SKIP_IMAGES);ce.pixelStorei(k.UNPACK_ROW_LENGTH,wt.width),ce.pixelStorei(k.UNPACK_IMAGE_HEIGHT,wt.height),ce.pixelStorei(k.UNPACK_SKIP_PIXELS,Fe),ce.pixelStorei(k.UNPACK_SKIP_ROWS,Ke),ce.pixelStorei(k.UNPACK_SKIP_IMAGES,$e);let Pa=w.isDataArrayTexture||w.isData3DTexture,xs=H.isDataArrayTexture||H.isData3DTexture;if(w.isDepthTexture){let zn=ue.get(w),yr=ue.get(H),ni=ue.get(zn.__renderTarget),Cl=ue.get(yr.__renderTarget);ce.bindFramebuffer(k.READ_FRAMEBUFFER,ni.__webglFramebuffer),ce.bindFramebuffer(k.DRAW_FRAMEBUFFER,Cl.__webglFramebuffer);for(let xr=0;xr<Ee;xr++)Pa&&(k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,ue.get(w).__webglTexture,ne,$e+xr),k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,ue.get(H).__webglTexture,fe,It+xr)),k.blitFramebuffer(Fe,Ke,ye,Se,De,Qe,ye,Se,k.DEPTH_BUFFER_BIT,k.NEAREST);ce.bindFramebuffer(k.READ_FRAMEBUFFER,null),ce.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else if(ne!==0||w.isRenderTargetTexture||ue.has(w)){let zn=ue.get(w),yr=ue.get(H);ce.bindFramebuffer(k.READ_FRAMEBUFFER,G),ce.bindFramebuffer(k.DRAW_FRAMEBUFFER,V);for(let ni=0;ni<Ee;ni++)Pa?k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,zn.__webglTexture,ne,$e+ni):k.framebufferTexture2D(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,zn.__webglTexture,ne),xs?k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,yr.__webglTexture,fe,It+ni):k.framebufferTexture2D(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,yr.__webglTexture,fe),ne!==0?k.blitFramebuffer(Fe,Ke,ye,Se,De,Qe,ye,Se,k.COLOR_BUFFER_BIT,k.NEAREST):xs?k.copyTexSubImage3D(pt,fe,De,Qe,It+ni,Fe,Ke,ye,Se):k.copyTexSubImage2D(pt,fe,De,Qe,Fe,Ke,ye,Se);ce.bindFramebuffer(k.READ_FRAMEBUFFER,null),ce.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else xs?w.isDataTexture||w.isData3DTexture?k.texSubImage3D(pt,fe,De,Qe,It,ye,Se,Ee,dt,Ye,wt.data):H.isCompressedArrayTexture?k.compressedTexSubImage3D(pt,fe,De,Qe,It,ye,Se,Ee,dt,wt.data):k.texSubImage3D(pt,fe,De,Qe,It,ye,Se,Ee,dt,Ye,wt):w.isDataTexture?k.texSubImage2D(k.TEXTURE_2D,fe,De,Qe,ye,Se,dt,Ye,wt.data):w.isCompressedTexture?k.compressedTexSubImage2D(k.TEXTURE_2D,fe,De,Qe,wt.width,wt.height,dt,wt.data):k.texSubImage2D(k.TEXTURE_2D,fe,De,Qe,ye,Se,dt,Ye,wt);ce.pixelStorei(k.UNPACK_ROW_LENGTH,zt),ce.pixelStorei(k.UNPACK_IMAGE_HEIGHT,Oe),ce.pixelStorei(k.UNPACK_SKIP_PIXELS,Ge),ce.pixelStorei(k.UNPACK_SKIP_ROWS,wn),ce.pixelStorei(k.UNPACK_SKIP_IMAGES,Al),fe===0&&H.generateMipmaps&&k.generateMipmap(pt),ce.unbindTexture()},this.initRenderTarget=function(w){ue.get(w).__webglFramebuffer===void 0&&xe.setupRenderTarget(w)},this.initTexture=function(w){w.isCubeTexture?xe.setTextureCube(w,0):w.isData3DTexture?xe.setTexture3D(w,0):w.isDataArrayTexture||w.isCompressedArrayTexture?xe.setTexture2DArray(w,0):xe.setTexture2D(w,0),ce.unbindTexture()},this.resetState=function(){J=0,X=0,ae=null,ce.reset(),Mi.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return hi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Ze._getDrawingBufferColorSpace(e),t.unpackColorSpace=Ze._getUnpackColorSpace()}};var Y=n=>document.querySelector(n),Mt=n=>[...document.querySelectorAll(n)],{clamp:xt,lerp:ps,smoothstep:Yt}=oa,qe=Math.PI*2,an=[{name:"Verdara",biome:"Lush \xB7 Gentle",danger:1,color:"#68b976",blurb:"Rolling meadows and plenty of fruit. Most locals are curious, not hungry.",sky:10212810,nightSky:1518141,fog:12115408,nightFog:1782080,ground:5019740,accent:14217062,water:8378056,leaf:[6270549,7651426,5151306,8833371],trunk:6966580,rock:7373947,flowers:[16373102,16091805,13215231,16777215],tree:"round",predators:.12,hunger:1,dayLight:1},{name:"Emberune",biome:"Volcanic \xB7 Fierce",danger:3,color:"#e56d43",blurb:"Lava pools scorch the careless and predators hunt in the ash. Fortune favors the bold.",sky:9065033,nightSky:2363410,fog:9065546,nightFog:2757651,ground:7158051,accent:16753216,water:16734751,leaf:[12405049,13657146,10238512,14711356],trunk:3875616,rock:5718074,flowers:[16757575,16740419],tree:"spire",predators:.45,hunger:1.1,dayLight:.9,lava:!0},{name:"Lumora",biome:"Biolume \xB7 Strange",danger:2,color:"#5b70cf",blurb:"Endless twilight. Glowing fungi feed skittish, strange life that startles easily.",sky:2834552,nightSky:725040,fog:3296115,nightFog:1120826,ground:3229807,accent:7337168,water:7337168,leaf:[5494965,8052991,11635967,5494965],trunk:13620991,rock:4938374,flowers:[7337168,11635967,8052991],tree:"mushroom",glow:!0,predators:.28,hunger:1,dayLight:.55},{name:"Aridia",biome:"Desert \xB7 Sparse",danger:2,color:"#dcad5e",blurb:"Blazing dunes where hunger bites fast. The oasis is your lifeline.",sky:15253378,nightSky:2235706,fog:14068331,nightFog:2761792,ground:12158274,accent:14018920,water:6079446,leaf:[5737803,7052882,5210181],trunk:9071173,rock:10188104,flowers:[16748465,16765286],tree:"cactus",predators:.3,hunger:1.45,dayLight:1.05}],Fn={diet:[["Herbivore","\u{1F33F}",0],["Omnivore","\u{1F34E}",12],["Carnivore","\u{1F9B7}",18]],body:[["Cephalized","\u25CF",0],["Fusiform","\u2B2D",10],["Osteoderms","\u2B22",22]],mouth:[["Grinding","\u25E1",0],["Keratin Beak","\u25C7",8],["Carnassial","\u22C0",18]],legs:[["Plantigrade","\u2229",0],["Digitigrade","\u27CB",14],["Saltatorial","\u2301",18]]},hs={diet:["Herbivores digest plant tissue only, but social species are easier to befriend.","Omnivores eat anything, though each meal is a little less efficient.","Carnivores gain the most from meat and hit harder, but timid prey flee sooner."],body:["Cephalization concentrates sensory structures at the anterior end.","A fusiform profile reduces drag and supports efficient forward locomotion.","Osteoderms are dermal bone plates that trade flexibility and speed for protection."],mouth:["Broad grinding surfaces process fibrous plant tissue.","A keratinized beak shears food without mineralized teeth.","Carnassial-like edges concentrate force for slicing animal tissue."],legs:["Plantigrade feet contact the ground from heel to toe for stability.","Digitigrade posture elevates the heel and lengthens effective stride.","Saltatorial hindlimbs store and release elastic energy for jumping."]},ma=["#d8ef66","#ff8b62","#75ded1","#a993e9","#f2d7a0","#e95d72","#6fb2ff","#f5b84b"],qg=["#d8ef66","#ff8b62","#75ded1","#a993e9","#f2d7a0","#e95d72","#8fd46b","#f5b84b","#6fb2ff","#c77dff","#ffd166","#4ecdc4"],dl=[{id:"fleet",name:"Fleet Feet",icon:"\u26A1",text:"+18% move speed per rank. Longer, springier legs."},{id:"thorn",name:"Thorn Hide",icon:"\u2726",text:"Take 25% less damage per rank. Grows dorsal thorns."},{id:"kindred",name:"Kindred Call",icon:"\u266B",text:"Wider harmony window and +1 pack size per rank. Grows a crest."},{id:"fang",name:"Apex Jaw",icon:"\u2694",text:"+2 bite damage per rank for you and your pack. Grows tusks."},{id:"senses",name:"Keen Senses",icon:"\u25C9",text:"+40% radar range per rank. Grows glowing antennae."},{id:"gut",name:"Iron Gut",icon:"\u2668",text:"Hunger drains 25% slower per rank. Rank 2 digests anything."}],Yg=3,ga=5,Zg=100,fa=84,fs=7,va=240,ou="oddkin-wild-worlds-save-v2",ms={curious:{label:"CURIOUS",mood:"Curious about you",window:1.35,hostile:!1},timid:{label:"TIMID",mood:"Skittish, ready to bolt",window:1,hostile:!1},territorial:{label:"TERRITORIAL",mood:"Guarding its ground",window:.85,hostile:!0},predator:{label:"PREDATOR",mood:"Sizing you up as prey",window:.62,hostile:!0}},yl=()=>({tail:0,reach:1,stride:1,height:1,eyes:0,coat:0,head:0,diet:0,body:0,mouth:0,legs:0,arms:0,legPairs:1,spine:1,width:1,color:ma[0],faceX:0,faceY:0}),xl=()=>Object.fromEntries(dl.map(n=>[n.id,0])),T={screen:"planet",planet:0,name:"Pip",genome:yl(),tier:0,adapt:xl(),bones:0,boneGoal:5,health:100,hunger:100,clock:va*.08,player:{x:0,z:0},entities:[],species:[],journal:new Set,stats:{friends:0,defeats:0,bones:0,time:0},paused:!1,creatorMode:"new",victory:!1,keepExploring:!1};function gr(n){return()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}var mr=(n,e)=>e[Math.floor(n()*e.length)],jp=n=>typeof n=="string"?parseInt(n.slice(1),16):n,yt=(n,e,t,i)=>Math.hypot(n-t,e-i),_a=(n,e)=>Math.atan2(Math.sin(e-n),Math.cos(e-n));function gt(n,e){return Math.sin(n*.045)*2+Math.cos(e*.052)*1.55+Math.sin((n+e)*.025)*1.2+Math.sin(Math.hypot(n,e)*.07)*.65}var tu=new Map;function Ve(n,e){let t=tu.get(n);return t||(t=e(),tu.set(n,t)),t}var Up=new Map;function Je(n,e=.78,t=0,i={}){let r=[n,e,t,i.flat?1:0,i.opacity??1,i.glow??.6].join("|"),s=Up.get(r);return s||(s=new Ui({color:n,roughness:e,metalness:0,emissive:t,emissiveIntensity:t?i.glow??.6:0,flatShading:!!i.flat,transparent:(i.opacity??1)<1,opacity:i.opacity??1}),Up.set(r,s)),s}function Xe(n,e,t=!0){let i=new Tt(n,e);return i.castShadow=t,i.receiveShadow=!0,i}var p1=new Be,Jg=new en,Kg=new Ln,$g=new A,Qg=new A,nu=new Me;function Ot(n,e,t,i=0,r=0,s=0,a=1,o=a,c=a){return new Be().compose($g.set(n,e,t),Jg.setFromEuler(Kg.set(i,r,s)),Qg.set(a,o,c))}var pl=class{constructor(){this.sets=new Map}add(e,t,i,r,s=16777215,a=!0){let o=this.sets.get(e);o||(o={geometry:t,material:i,cast:a,items:[]},this.sets.set(e,o)),o.items.push({matrix:r,color:s})}build(e){for(let t of this.sets.values()){let i=new tr(t.geometry,t.material,t.items.length);t.items.forEach((r,s)=>{i.setMatrixAt(s,r.matrix),i.setColorAt(s,nu.set(r.color))}),i.instanceMatrix.needsUpdate=!0,i.instanceColor&&(i.instanceColor.needsUpdate=!0),i.castShadow=t.cast,i.receiveShadow=!0,i.computeBoundingSphere(),i.userData.dispose=!0,e.add(i)}}},ut={ctx:null,muted:!1};try{ut.muted=localStorage.getItem("oddkin-muted")==="1"}catch{}function qt(n,e=.12,t="sine",i=.12,r=0,s=0){if(!ut.muted)try{ut.ctx||(ut.ctx=new(window.AudioContext||window.webkitAudioContext));let a=ut.ctx,o=a.currentTime+r;a.state==="suspended"&&a.resume();let c=a.createOscillator(),l=a.createGain();c.type=t,c.frequency.setValueAtTime(n,o),s&&c.frequency.exponentialRampToValueAtTime(Math.max(40,n+s),o+e),l.gain.setValueAtTime(1e-4,o),l.gain.exponentialRampToValueAtTime(i,o+.012),l.gain.exponentialRampToValueAtTime(1e-4,o+e),c.connect(l).connect(a.destination),c.start(o),c.stop(o+e+.02)}catch{}}var ei={pickup:()=>{qt(660,.1,"triangle"),qt(990,.14,"triangle",.1,.07)},eat:()=>{qt(320,.08,"square",.05),qt(260,.1,"square",.05,.08)},bite:()=>qt(220,.12,"sawtooth",.07,0,-120),hurt:()=>qt(140,.25,"sawtooth",.09,0,-60),beat:n=>qt([523,659,784][n]||784,.18,"sine",.14),miss:()=>qt(160,.18,"square",.06,0,-40),friend:()=>[523,659,784,1046].forEach((n,e)=>qt(n,.18,"triangle",.1,e*.08)),evolve:()=>[392,494,587,784].forEach((n,e)=>qt(n,.6,"sine",.08,e*.05)),discover:()=>{qt(880,.1,"sine",.07),qt(1320,.18,"sine",.06,.09)}};function gs(){return Zg+T.tier*10}function ya(n=T.genome){return["diet","body","mouth","legs"].reduce((e,t)=>e+Fn[t][n[t]][2],0)+n.arms*10+(n.legPairs-1)*12}function Sa(){let n=T.genome,e=T.adapt;return{speed:4+n.legs*2+e.fleet*2-(n.body===2?1:0),social:5+(n.mouth===0?2:0)+(n.diet===0?1:0)+n.arms+e.kindred*2,attack:2+n.mouth*2+n.body+(n.diet===2?1:0)+e.fang*2,health:5+n.body*2+(n.legPairs-1)}}var xi=()=>60+Sa().health*8,iu=()=>3+T.adapt.kindred,e0=()=>34*(1+T.adapt.senses*.4),vs=()=>.85+T.tier*.07;function lu(n){let e=T.genome.diet;return e===1||T.adapt.gut>=2||e===0&&n==="plant"||e===2&&n==="meat"}function Ml(n){return{...n}}var Yh=new Map;function qp(n,e){if(!e)return Je(n,.62);if(!Yh.has(e)){let s=new Uint8Array(262144);for(let o=0;o<256;o++)for(let c=0;c<256;c++){let l=c/256,h=o/256,u=Math.hypot((l*10+Math.floor(h*6)*.5)%1-.5,h*6%1-.5),p=Math.cos(l*qe*10+1.6*Math.sin(h*12)),m=(e===1?u<.26:e===2?p>.35:e===3?Math.abs(u-.28)<.055:e===4?Math.sin(28*h+2*Math.cos(8*l*qe))>0:h<.48+.06*Math.cos(6*l*qe))?52:255;s.set([m,m,m,255],4*(c+o*256))}let a=new di(s,256,256);a.magFilter=Rt,a.minFilter=Yn,a.generateMipmaps=a.needsUpdate=!0,Yh.set(e,{map:a,materials:new Map})}let{map:t,materials:i}=Yh.get(e);return i.has(n)||i.set(n,new Ui({color:n,map:t,roughness:.64})),i.get(n)}function t0(){let n=new er,e=new Oi(-2,2,1.55,-1.55,.1,30),t=new Bi(16774094,3);t.position.set(-3,6,4),n.add(t,new or(16777215,8943462,2)),j.renderer.setSize(144,112,!1);for(let i of Mt('.trait-btn:not([data-type="diet"]),[data-head],[data-feature]')){let r=i.dataset.type||i.dataset.feature||"head",s={...yl(),color:"#81dec5",[r]:Number(i.dataset.i??i.dataset.head)},a=vr(s);n.add(a);let[o,c,l]={tail:[1.6,.83,2.05],head:[2.45,1.22,.4],eyes:[1.98,1.9,.18],mouth:[1.46,2,.5],legs:[.6,1.55,1.05],coat:[1.56,1.2,2.22]}[r]||[1.36,.96,.94];a.rotation.y=Math.PI+l,e.position.set(0,o+.9,9),e.lookAt(0,o,0),e.zoom=c,e.updateProjectionMatrix(),j.renderer.render(n,e);let h=document.createElement("canvas");h.width=144,h.height=112,h.getContext("2d").drawImage(j.renderer.domElement,0,0,144,112),i.querySelector("span")?.remove(),i.prepend(h),n.remove(a)}}function n0(){for(let[e,t]of Object.entries({tail:["None","Whip","Curl","Plume"],eyes:["Round","Wide","Slit"],coat:["Solid","Spots","Stripes","Rings","Waves","Mantle"]}))Y("#"+e+"-options").innerHTML=t.map((i,r)=>`<button data-feature="${e}" data-i="${r}">${i}</button>`).join("");Mt("[data-feature]").forEach(e=>e.onclick=()=>{T.genome[e.dataset.feature]=+e.dataset.i,Un()}),Mt("[data-page]").forEach(e=>e.onclick=()=>{Mt("[data-page]").forEach(t=>{t.setAttribute("aria-pressed",String(t===e)),Y("#"+t.dataset.page).hidden=t!==e}),Y(".shelf-scroll").scrollTop=0,Fp(!1),ba()}),Y("#sculpt").onclick=()=>Fp(!j.sculpt);for(let e of["height","reach","stride"])Y("#"+e+"-slider").oninput=t=>{fr||(fr=fl()),T.genome[e]=+t.target.value/100,Un()};let n;Mt(".option-grid button,.swatch").forEach(e=>{e.draggable=!0,e.ondragstart=t=>{n=e,t.dataTransfer.setData("text/plain",e.textContent),ct.classList.add("receiving")},e.ondragend=()=>{n=null,ct.classList.remove("receiving")}}),ct.ondragover=e=>{n&&e.preventDefault()},ct.ondrop=e=>{e.preventDefault(),n?.click()}}function Fp(n){j.sculpt=n,Y("#sculpt").setAttribute("aria-pressed",String(n)),Y(".preview-help").textContent=n?"Drag sideways for width \xB7 Up for height":"Drag to rotate \xB7 Drag the face to move it"}var i0=(()=>{let e=new Uint8Array(16384),t=gr(504);for(let r=0;r<128;r++)for(let s=0;s<128;s++){let a=s/128*qe,o=r/128*qe,c=Math.cos(16*a+1.8*Math.sin(o*8))*Math.cos(12*o);e[r*128+s]=128+54*c+54*(t()-.5)}let i=new di(e,128,128,as);return i.wrapS=i.wrapT=Br,i.repeat.set(3,2),i.magFilter=Rt,i.minFilter=Yn,i.generateMipmaps=!0,i.needsUpdate=!0,i})(),Zh=new Map;function Op(n,e,t=!1){let i=n.id+"-"+e+"-"+t;if(!Zh.has(i)){let r=n.clone();r.vertexColors=t,e&&(r.bumpMap=i0,r.bumpScale=.008),Zh.set(i,r)}return Zh.get(i)}function cu(n,e,t){n.computeVertexNormals();let i=n.attributes.normal,r=new A,s=new A;for(let a=0;a<=e;a++){let o=a*(t+1);r.fromBufferAttribute(i,o).add(s.fromBufferAttribute(i,o+t)).normalize(),r.lengthSq()<.01&&r.set(0,a===0?1:-1,0);for(let c of[o,o+t])i.setXYZ(c,r.x,r.y,r.z)}}function r0(n,e,t){let i=n.attributes.position,r=[],s=[];for(let a of["travel","lift"]){let o=new rt,c=i.clone();o.setIndex(n.index),o.setAttribute("position",c);for(let h=0;h<c.count;h++){let u=i.getY(h),p=Yt(-u,-.02,.85),d=Math.exp(-(((u+.35)/.21)**2));a==="travel"?c.setZ(h,c.getZ(h)+.48*p):(c.setY(h,u+.24*p),c.setZ(h,c.getZ(h)-.12*d))}cu(o,e,t);let l=o.attributes.normal;for(let h=0;h<c.array.length;h++)c.array[h]-=i.array[h],l.array[h]-=n.attributes.normal.array[h];r.push(c),s.push(l)}n.morphTargetsRelative=!0,n.morphAttributes.position=r,n.morphAttributes.normal=s}function $n(n,e,t=24,i=18){return Ve("organic-"+n,()=>{let r=new Ft(1,t,i),s=r.attributes.position;for(let a=0;a<s.count;a++)s.setXYZ(a,...e(s.getX(a),s.getY(a),s.getZ(a)));if(cu(r,i,t),n.startsWith("body")){let a=[];for(let o=0;o<s.count;o++){let c=Yt(s.getY(o),-.65,.85),l=Math.abs(s.getX(o)),h=1-.33*c-.085*l;a.push(h,h*(.93+.07*c),h*(.8+.2*c))}r.setAttribute("color",new Re(a,3))}return r})}function Jh(n,e){return Ve("sweep-"+n,()=>{let t=new Yr(e.map(([l,h,u])=>new A(l,h,u))),i=(e.length-1)*3,r=10,s=new Kr(t,i,1,r,!1),a=s.attributes.position,o=s.attributes.normal,c=new A;for(let l=0;l<=i;l++){let h=t.getUtoTmapping(l/i);t.getPoint(h,c);let u=h*(e.length-1),p=Math.min(Math.floor(u),e.length-2),d=ps(e[p][3],e[p+1][3],Yt(u-p,0,1));for(let m=l*(r+1);m<(l+1)*(r+1);m++)a.setXYZ(m,c.x+d*o.getX(m),c.y+d*o.getY(m),c.z+d*o.getZ(m))}if(cu(s,i,r),n.startsWith("leg")&&r0(s,i,r),n.startsWith("tail")){let l=a.clone();for(let h=0;h<a.count;h++){let u=Math.floor(h/(r+1))/i;l.setXYZ(h,.41*u*u,0,0)}s.morphTargetsRelative=!0,s.morphAttributes.position=[l]}return s})}function vr(n,{scale:e=1,mut:t=null,cheapShadows:i=!1}={}){let r=new bt,s=new bt,a=new bt;r.add(a),a.add(s);let o=jp(n.color),c=Op(Je(o,.62),!i),l=Je(1522997,.6),h=Je(16776688,.3),u=Je(1059366,.25),p=Je(new Me(o).offsetHSL(.02,-.08,-.2).getHex(),.7),d=Je(15204208,.4,15204208,{glow:1.2}),m=(n.stride||1)+(t?.fleet||0)*.12,f=(m-1)*1.05,_=te=>(te.castShadow=!i,te),g=$n("body"+n.body,(te,$,ie)=>{let Q=Math.exp(-(($-.44)**2)*7),oe=n.body===1?1-.28*ie:n.body===2?1-.15*$:1-.21*$+.11*Q,le=n.body===1?-.19*ie:n.body===2?.13*(1-ie*ie):-.09*ie;return[te*oe,$+le,ie*(1-.08*$)-.14*Q]},32,24),v=[[1.06,1,1.03],[.81,.89,1.32],[1.18,.95,1.08]][n.body],x=v[2]*n.spine,M=_(Xe(g,Op(qp(o,n.coat),!i,!0)));M.scale.set(v[0]*n.width,v[1]*(.85+.15*n.spine),x),M.position.y=1.55,s.add(M);let b=Je(new Me(o).lerp(new Me(16772026),.52).getHex(),.74),y=Xe($n("bib",(te,$,ie)=>[te*(1-.26*$),$,ie+.45*$]),b,!1);y.scale.set(M.scale.x*.69,.67,x*.39),y.position.set(0,1.29,-x*.65),s.add(y);let C=[],N=[],L=null;if(n.tail){L=new bt,L.position.set(0,1.39,x*.64);let te=n.tail===2,$=_(Xe(Jh("tail"+n.tail,[[0,0,0,.23],[0,-.06,.45,.28],[0,-.12,.84,.19],[0,.04,1.2,.14],[0,.34,1.38,.1],[0,.62,te?1.28:1.55,.07],[0,.74,te?.99:1.76,0]]),c));if(L.add($),L.userData.trunk=$,n.tail===3){let ie=Xe($n("plume",(Q,oe,le)=>[Q*(1-oe*.45),oe,le]),p);ie.position.set(0,.62,1.63),ie.scale.set(.33,.56,.12),ie.rotation.x=.79,L.add(ie),L.userData.fan=ie}s.add(L)}if(n.head)for(let te of[-1,1]){let $=new bt,ie=M.scale.x;$.position.set(te*ie*.48,1.55+M.scale.y*.72,-x*.22),$.rotation.z=-te*(n.head===2?1.12:.42);let Q=(oe,le,me,Pe,se,I)=>{let E=Xe(Ve("headOval",()=>new Ft(1,16,12)),oe);return E.scale.set(le,se,I),E.position.set(0,me,Pe),$.add(E),E};if(n.head===1)Q(c,.23,.36,0,.54,.15),Q(p,.145,.42,-.085,.37,.08);else if(n.head===2)for(let oe of[-1,0,1])Q(oe?c:p,.16,.33,oe*.18,oe?.45:.54,.15).rotation.x=oe*.45;else Q(l,.045,.34,0,.56,.045),Q(d,.13,.86,0,.15,.13);C.push($),s.add($)}let D=[];for(let te=0;te<n.legPairs;te++)for(let $ of[-1,1]){let ie=new bt,Q=n.legPairs===1?0:(te/(n.legPairs-1)-.5)*1.15*n.spine;ie.position.set($*.43*M.scale.x,1.08*m,Q),ie.scale.set($,m,1);let oe=n.legs===2,le=n.legs===1,me=_(Xe(Jh("leg"+n.legs,[[0,.31,0,0],[.025,.08,0,oe?.32:.245],[oe?.26:.13,-.32,oe?-.32:-.13,oe?.255:.18],[.19,-.56,le?.2:oe?.24:.03,.132],[.18,-.8,le?.16:.02,.108],[.18,-.99,-.045,.15],[.18,-1.025,-.1,0]]),c)),Pe=_(Xe($n("paw",(se,I,E)=>{let P=Math.cos(se*8)*Math.max(0,-E)**2;return[se*(1-.21*E),I<0?I*.64:I+.13*P,E-.15*P]},24,12),p));Pe.scale.set(n.legs===0?.32:.23,.155,oe?.47:.33),Pe.position.set(.18,-.98,-.14),ie.add(me,Pe),ie.userData={leg:me,foot:Pe},ie.userData.phase=n.legs===2?te*.6:($>0?0:Math.PI)+te*Math.PI,D.push(ie),a.add(ie)}let z=[];for(let te=0;te<n.arms;te++)for(let $ of[-1,1]){let ie=new bt;ie.scale.setScalar(n.reach||1),ie.position.set($*.78*M.scale.x,1.72+te*.26,(-.24+te*.37)*x),ie.scale.x*=$,ie.rotation.z=$*(.1+.62*Math.max(0,(n.reach||1)-1)+.54*Math.max(0,1-m));let Q=_(Xe(Jh("forearm",[[-.16,.08,0,0],[.04,0,0,.19],[.32,-.17,.06,.154],[.45,-.35,.07,.106],[.49,-.53,-.1,.13],[.47,-.66,-.21,.09],[.47,-.73,-.24,0]]),c)),oe=_(Xe($n("hand",(le,me,Pe)=>[le,me+.12*Math.cos(8*le)*Math.min(0,me),Pe]),p));oe.scale.set(.15,.216,.17),oe.position.set(.47,-.74,-.24),ie.add(Q,oe),ie.userData.phase=$>0?Math.PI:0,z.push(ie),s.add(ie)}let B=n.faceX/105,Z=n.faceY/100,G=new bt;G.position.set(B,1.78-Z,-x*1.03);let V=xt(M.scale.x,.76,1.16);G.scale.set(V,1,1),s.add(G);let J=_(Xe($n("brow",(te,$,ie)=>[te*(1+.16*$),$,ie]),c));J.scale.set(.78,.59,.43),J.position.set(0,.06,.19),G.add(J);let X=Xe($n("muzzle",(te,$,ie)=>[te,$-.13*te*te,ie]),b);X.position.set(0,-.27,-.08),X.scale.set(.52,.31,.32),G.add(X);for(let te of[-1,1]){let $=new bt;$.position.set(te*.342,.22,-.16);let ie=n.eyes===1?1.17:1;$.scale.setScalar(ie);let Q=Xe(Ve("eye",()=>new Ft(.28,20,14)),h),oe=Xe(Ve("iris",()=>new Ft(.197,16,12)),p);oe.position.set(-te*.033,0,-.191);let le=Xe(Ve("pupil",()=>new Ft(.144,16,12)),u);le.position.set(-te*.044,0,-.273),n.eyes===2&&le.scale.set(.48,1.24,1);let me=Xe(Ve("glint",()=>new Ft(.04,8,6)),h,!1);me.position.set(le.position.x+.035,.063,-.396),$.add(Q,oe,le,me),N.push($),G.add($)}let ae;if(n.mouth===1){let te=Xe($n("bill",($,ie,Q)=>[$*(1+.6*Q),ie-.72*Q*Q,Q]),Je(16758087));te.position.set(0,-.22,-.39),te.scale.set(.28,.155,.41),ae=te,G.add(te)}else{let te=Xe($n("smile",($,ie,Q)=>[$,ie+1.12*$*$,Q+.82*$*$]),l);te.scale.set(.3,n.mouth===2?.115:.045,.067),te.position.set(0,-.345,-.39),ae=te,G.add(te);for(let $ of[-1,1]){let ie=Xe(Ve("nostril",()=>new Ft(.033,8,6)),p,!1);if(ie.position.set($*.091,-.174,-.379),G.add(ie),n.mouth===2){let Q=Xe(Ve("tooth",()=>new Mn(.057,.18,10)),h,!1);Q.rotation.x=Math.PI,Q.position.set($*.154,-.323,-.443),G.add(Q)}}}if(G.traverse(te=>{te.isMesh&&(te.userData.editPart="face")}),n.body===2)for(let te=-2;te<=2;te++){let $=_(Xe(Ve("plate",()=>new Mn(.13,.42,5)),l));$.position.set(0,2.5-Math.abs(te)*.05,te*.32*n.spine),s.add($)}if(t){for(let te=0;te<t.thorn*3;te++){let $=(te+.5)/(t.thorn*3),ie=Xe(Ve("thorn",()=>new Mn(.1,.55,5)),p),Q=ps(-1.1,1.1,$);ie.position.set(Math.sin(te*2.4)*.35*n.width,1.55+Math.cos(Q)*.98,Math.sin(Q)*x),ie.rotation.x=Q,s.add(ie)}if(t.kindred)for(let te=0;te<2+t.kindred;te++){let $=Xe(Ve("feather",()=>new Mn(.07,.8,4)),Je(16747473,.5,5903424));$.position.set((te-(1+t.kindred)/2)*.18,2.62,-x*.25),$.rotation.set(-.35,0,(te-(1+t.kindred)/2)*.35),$.scale.y=.8+t.kindred*.2,s.add($)}if(t.senses)for(let te of[-1,1]){let $=Xe(Ve("stalk",()=>new Vt(.025,.035,.7,6)),l,!1);$.position.set(te*.3,2.65,-x*.55),$.rotation.set(-.5,0,te*-.4);let ie=Xe(Ve("bulb",()=>new Ft(.1+.02,10,8)),d,!1);ie.position.set(te*.44,2.95,-x*.72),ie.scale.setScalar(.8+t.senses*.25),s.add($,ie)}if(t.fang)for(let te of[-1,1]){let $=Xe(Ve("tusk",()=>new Mn(.08,.5,6)),h);$.position.set(te*.33,-.415,-.34),$.rotation.set(-.6,0,te*.3),$.scale.setScalar(.8+t.fang*.25),G.add($)}}let ve=n.height||1;return s.scale.y=ve,f+=.85*(1-ve),s.position.y=f,r.scale.setScalar(e),r.userData={rig:a,height:ve,jaw:ae,jawY:ae.scale.y,jawBase:ae.position.y,bill:n.mouth===1,faceZ:G.position.z,cycle:0,torso:s,body:M,limbs:D,arms:z,lift:f,tail:L,eyes:N,ears:C,face:G,restY:M.scale.y,hop:n.legs===2},r}var Gi={eat:1.15,bite:.48,drink:1.65,jump:.94,lay:1.85,fall:1.35,call:.72,hurt:.34};function sn(n,e,t="plant"){let i=n.userData;i.prop?.removeFromParent(),i.prop=null,(e==="eat"||e==="drink")&&(i.prop=e==="eat"?nf(t):Xe(Ve("sip",()=>new Ft(.08,10,8)),Je(9170687,.18,2722235),!1),i.prop.visible=!1,i.face.add(i.prop)),i.clip={name:e,elapsed:0}}function s0(n,e,t,i){let{rig:r,torso:s,face:a,jaw:o,clip:c}=n,l=c?xt((c.elapsed+=e)/Gi[c.name],0,1):0,h=(D,z,B)=>Yt(l,D,z)*(1-Yt(l,z,B)),u=D=>c?.name===D,p=Yt(l,0,.18)*(1-Yt(l,.78,1)),d=u("eat")?p*(.5-.5*Math.cos(8*Math.PI*l)):0,m=u("drink")?p:0,f=m*(.5-.5*Math.cos(6*Math.PI*l)),_=u("bite")?h(.18,.43,1):0,g=u("bite")?h(0,.17,.39):0,v=u("call")?p:0,x=u("lay")?p:0,M=u("fall")?Yt(l,.08,.65):0,b=u("hurt")?h(0,.22,1):0,y=u("jump")?xt((l-.16)/.65,0,1):0,C=4*y*(1-y),N=u("jump")?h(0,.12,.24)+h(.72,.84,1):0,L=d*.75+f*.45+v+(u("bite")?h(0,.25,.48):0);if(n.prop){n.prop.visible=l<.94;let D=n.bill?-.83:-.54;if(u("eat")){let z=Yt(l,0,.25);n.prop.position.set(0,-.36-.44*(1-z)-.05*d,D-.34*(1-z)),n.prop.scale.setScalar(.61*(1-Yt(l,.21,.94)))}else{let z=l*5%1;n.prop.position.set(0,-.34-.48*(1-z),D),n.prop.scale.set(1,1.55,1).multiplyScalar(m*Math.sin(Math.PI*z))}(!c||l>=1)&&(n.prop.removeFromParent(),n.prop=null)}n.air=C,r.position.y=C*1.42+M*.44,r.position.z=.16*g-.46*_+.15*b,r.rotation.z=M*1.39,r.rotation.x=C*(y-.5)*.72,s.position.y-=.24*N+.28*x+.24*m+.12*d+.22*M,s.rotation.x=-.14*t-.32*m-.13*d-.19*_+.14*g+.12*v+.15*x+.24*b,s.scale.y=n.height*(1-.1*N-.09*x-.13*M+.04*C),a.rotation.x+=-.27*m+.11*f-.16*d+.22*v+.12*g,a.position.z=n.faceZ-.21*_-.08*v,o.scale.y=n.jawY*(1+(n.bill?.38:1.05)*L),o.position.y=n.jawBase-.065*L;for(let D of n.eyes)D.scale.y*=1-.96*M-.63*b;n.tail&&(n.tail.rotation.x-=x*.88+C*.3);for(let D of n.arms)D.rotation.x+=.67*C+.63*_+.42*d-.48*t+.45*v;for(let D of n.limbs){let z=.48*C+.33*M;D.rotation.x=z,D.userData.leg.morphTargetInfluences[1]+=.65*z,D.userData.foot.position.y+=.156*z}l>=1&&!u("fall")&&!n.preview&&(n.clip=null)}function Yp(n){let e=Xe($n("egg",(t,i,r)=>[t*(1-.18*i),i,r*(1-.18*i)]),qp(jp(n.color),1));return e.scale.set(.32,.46,.32),e}var nn=null,bn=null;function Zp(){let{x:n,z:e}=T.player;return!nn&&Math.hypot(n,e)<fs?"lay":!an[T.planet].lava&&Math.hypot(n-27,e+22)<10?"drink":""}function a0(){let n=Zp();if(!n){st("Drink at the pond or lay an egg at an empty nest.");return}n==="drink"&&(we.rotation.y=Math.atan2(T.player.x-27,T.player.z+22)),sn(we,n)}function o0(n,e){let t=we.userData.clip;if(t&&!t.done&&t.elapsed>Gi[t.name]*.6&&(t.done=!0,t.name==="drink"&&(T.health=Math.min(xi(),T.health+5),On.burst(T.player.x,we.position.y+.55,T.player.z,9367551,10,1,2),qt(420,.18,"sine",.04,0,270),st("Fresh water \xB7 +5 health")),t.name==="lay"&&!nn)){let c=Yp(T.genome),l=T.player.x+Math.sin(we.rotation.y)*1.1,h=T.player.z+Math.cos(we.rotation.y)*1.1;c.position.set(l,gt(l,h)+.46,h),ht.add(c),nn={egg:c,age:0,genome:{...T.genome}},st("Your egg will hatch in 12 seconds.")}if(!nn)return;let{egg:i}=nn;if(nn.age+=n,nn.baby){Vi(nn.baby,e,0,1.6,!0);return}if(i.rotation.z=.25*Math.sin(nn.age*17)*Yt(nn.age,8,12),nn.age<12)return;let{x:r,y:s,z:a}=i.position;ht.remove(i);let o=nn.baby=vr(nn.genome,{scale:.38});o.position.set(r,s-.46,a),ht.add(o),sn(o,"jump"),On.burst(r,s,a,16773045,20,2,2),st("Hatched! Your little Oddkin lives at the nest."),qt(660,.22,"sine",.035,0,280)}function Vi(n,e,t,i=0,r=!1){let s=n.userData,a=e+i,o=xt(e-(s.lastTime??e),0,.08);s.lastTime=e;let c=Yt(t,1,1.6);t=Math.min(t,1.22),s.cycle=(s.cycle+o*(7+t*5+3*c)*(s.hop?.55:1))%qe;let l=s.cycle+i,h=.12*c*Math.sin(l)**2+(s.hop?.28*Math.max(0,Math.sin(l)):.055*Math.sin(l)**2)*t,u=Math.sin(a*2.1);s.torso.position.y=s.lift+h+u*.022,s.torso.rotation.z=Math.sin(l)*.035*t,s.torso.rotation.y=Math.cos(l)*.058*t,s.body.scale.y=s.restY*(1+.017*u),s.face.rotation.z=.026*Math.sin(a*1.7)-s.torso.rotation.z*.6,s.face.rotation.x=.026*Math.sin(l-.4)*t;let p=Math.min(1,Math.abs((a+1.1)%4.37-.115)/.105);for(let g of s.eyes)g.scale.y=g.scale.x*(.07+.93*p);for(let g of s.ears)g.rotation.x=.08*Math.sin(a*2.6)+t*.19*Math.sin(l-.5);if(s.tail){s.tail.rotation.y=.24*Math.sin(a*3.1)-.32*t*Math.sin(l-.8),s.tail.rotation.x=.1*Math.sin(a*2.4);let g=.55*Math.sin(a*3.1-1.35)-.42*t*Math.sin(l-2),{trunk:v,fan:x}=s.tail.userData;v.morphTargetInfluences[0]=g,x&&(x.position.x=.32*g,x.rotation.z=-.32*g)}let d=n.rotation.y,m=Math.sin(d),f=Math.cos(d),_=n.scale.x;for(let g of s.limbs){let{phase:v,foot:x,leg:M}=g.userData,b=l+v,y=Math.max(0,Math.sin(b)),C=Math.cos(b)*t*(s.hop?.52:1);x.position.z=-.14+.48*C;let N=0;if(r){let B=g.position.x+g.scale.x*x.position.x,Z=g.position.z+x.position.z,G=n.position.x+_*(f*B+m*Z),V=n.position.z+_*(f*Z-m*B);N=(gt(G,V)-n.position.y)/_}let L=N+(s.hop?h:.205*y*t)-h*.55,D=xt(L/g.scale.y,-.23,.29),z=xt(L-D*g.scale.y,-.12,.12);g.position.y=1.08*g.scale.y+h*.55+z,M.morphTargetInfluences[0]=C,M.morphTargetInfluences[1]=D/.24,x.position.y=-.98+D,x.rotation.x=-.24*y*t*Math.cos(b)}for(let g of s.arms)g.rotation.x=Math.cos(l+g.userData.phase)*.4*t+Math.sin(a*1.6)*.06;s0(s,o,c,l)}var Bp=["Moss","Nib","Brum","Zig","Tuff","Glim","Snor","Plum","Vex","Wob","Quill","Fen"],zp=["whisk","ble","snout","kin","aroo","hopper","munch","ling","beak","tail","fang","drift"];function l0(n){let e=an[n],t=gr(1300+n*977),i=[];for(let r=0;r<6;r++){let s=r===0?"curious":r===1?"timid":r===5||t()<e.predators?"predator":mr(t,["curious","timid","territorial"]),a=s==="predator"?2:s==="timid"?0:Math.floor(t()*2),o={diet:a,body:s==="territorial"?2:Math.floor(t()*3),mouth:a===2?2:a===0?0:1,legs:s==="timid"?1+Math.floor(t()*2):Math.floor(t()*3),arms:t()<.3?1:0,tail:r%4,legPairs:t()<.25?2:1,spine:.8+t()*.7,width:.8+t()*.45,color:mr(t,qg),faceX:(t()-.5)*20,faceY:(t()-.5)*16},c=Bp[(r*7+n*3+Math.floor(t()*3))%Bp.length]+zp[(r*5+n)%zp.length];i.push({id:r,name:c,genome:o,temper:s,size:s==="predator"?.95+t()*.3:s==="territorial"?.85+t()*.2:.55+t()*.3,hp:{curious:7,timid:6,territorial:13,predator:16}[s],attack:{curious:3,timid:0,territorial:7,predator:10}[s],speed:{curious:3,timid:5.2,territorial:3.6,predator:4.6}[s],herds:s==="predator"?2:3,herdSize:s==="predator"?[1,2]:[2,4]})}return i}function c0(n){let e=n.genome;return`A ${Fn.diet[e.diet][0].toLowerCase()} with ${Fn.body[e.body][0].toLowerCase()} build and ${Fn.legs[e.legs][0].toLowerCase()} legs. ${hs.legs[e.legs]}`}function h0(){n0(),Y("#planet-list").innerHTML=an.map((n,e)=>`
    <button class="planet-option" role="radio" aria-checked="${e===0}" data-i="${e}">
      <i class="planet-orb" style="background:${n.color}"></i>
      <span><strong>${n.name.toUpperCase()}</strong><small>${n.biome} \xB7 <span class="danger-pips" aria-label="Danger ${n.danger} of 3">${"\u25B2".repeat(n.danger)}</span></small><span class="blurb">${n.blurb}</span></span>
      <b>0${e+1}</b>
    </button>`).join(""),Mt(".planet-option").forEach(n=>n.addEventListener("click",()=>u0(+n.dataset.i)));for(let n of["diet","body","mouth","legs"])Y(`#${n}-options`).innerHTML=Fn[n].map((e,t)=>`<button class="trait-btn" data-type="${n}" data-i="${t}"><span aria-hidden="true">${e[1]}</span>${e[0]}<small>${e[2]?`${e[2]} genes`:"FREE"}</small></button>`).join("");Y("#color-options").innerHTML=ma.map((n,e)=>`<button class="swatch" data-i="${e}" style="background:${n}" aria-label="Color ${e+1}"></button>`).join(""),Mt(".trait-btn").forEach(n=>n.addEventListener("click",()=>d0(n.dataset.type,+n.dataset.i))),Mt(".swatch").forEach(n=>n.addEventListener("click",()=>{T.genome.color=ma[+n.dataset.i],Un()})),Mt("[data-head]").forEach(n=>n.onclick=()=>{T.genome.head=+n.dataset.head,Un()}),Y("#jump-btn").onclick=()=>_i("jump"),Y("#context-btn").onclick=()=>_i("context"),Y("#motion-preview").onchange=n=>gl(n.target.value),Y("#walk-test").onclick=()=>gl(j.action?"":"walk"),Y("#reset-view").onclick=Jp,Y("#undo-build").onclick=()=>{let n=us.pop();n&&(Object.assign(T.genome,n.genome),Y("#creature-name").value=n.name,Un())},Y(".creator-panel").addEventListener("click",n=>{n.target.closest(".trait-btn,.swatch,[data-counter],[data-head],[data-feature],#randomize-btn")&&ml()},!0),Mt(".sculpt-row input").forEach(n=>n.addEventListener("change",()=>{fr&&ml(fr),fr=null})),Y("#spine-slider").addEventListener("input",n=>{fr||(fr=fl()),T.genome.spine=+n.target.value/100,Un()}),Y("#width-slider").addEventListener("input",n=>{fr||(fr=fl()),T.genome.width=+n.target.value/100,Un()}),Mt("[data-counter]").forEach(n=>n.addEventListener("click",()=>p0(n.dataset.counter,+n.dataset.delta))),Y("#randomize-btn").addEventListener("click",f0),Y("#choose-planet").addEventListener("click",()=>Kp("new")),Y("#continue-btn").addEventListener("click",E0),Y("#back-planets").addEventListener("click",()=>Sl("planet")),Y("#begin-game").addEventListener("click",()=>T.creatorMode==="evolve"?T0():b0()),Y("#pause-btn").addEventListener("click",()=>_l(!0)),Y("#resume-btn").addEventListener("click",()=>_l(!1)),Y("#restart-btn").addEventListener("click",Hp),Y("#evolve-btn").addEventListener("click",du),Y("#keep-exploring").addEventListener("click",()=>{T.keepExploring=!0,Y("#victory-modal").classList.add("hidden"),T.paused=!1,_r()}),Y("#victory-new").addEventListener("click",Hp),Y("#mute-btn").addEventListener("click",vf),_f(),xf(),ba()}function u0(n){T.planet=n,Mt(".planet-option").forEach(e=>e.setAttribute("aria-checked",String(+e.dataset.i===n))),Y("#selected-name").textContent=an[n].name.toUpperCase(),wa(!1)}function d0(n,e){let t=T.genome[n];if(T.genome[n]=e,ya()>gs()){T.genome[n]=t,st("That adaptation exceeds your gene budget","bad");return}Un()}function p0(n,e){let[t,i]=n==="arms"?[0,2]:[1,3],r=T.genome[n];if(T.genome[n]=xt(r+e,t,i),ya()>gs()){T.genome[n]=r,st("Not enough genes left for another limb set","bad");return}Un()}function f0(){let n=Math.random,e=T.genome;for(let i=0;i<40&&(Object.assign(e,{diet:Math.floor(n()*3),body:Math.floor(n()*3),mouth:Math.floor(n()*3),legs:Math.floor(n()*3),arms:Math.floor(n()*3),legPairs:1+Math.floor(n()*3),spine:.7+n(),width:.7+n()*.75,tail:Math.floor(n()*4),eyes:Math.floor(n()*3),coat:Math.floor(n()*6),height:.85+n()*.4,head:Math.floor(n()*4),color:mr(n,ma),faceX:(n()-.5)*30,faceY:(n()-.5)*24}),!(ya()<=gs()));i++);for(;ya()>gs();)e.arms?e.arms--:e.legPairs>1?e.legPairs--:e.body=0;let t=["Pip","Ziggle","Mox","Tuft","Bramble","Quibble","Nox","Jinx","Puddle","Snorkel","Wisp","Gumbo"];T.creatorMode==="new"&&(Y("#creature-name").value=mr(n,t)),Un()}var us=[],fr=null,fl=()=>({genome:{...T.genome},name:Y("#creature-name").value});function ml(n=fl()){us.push(n),us.length>40&&us.shift(),Y("#undo-build").disabled=!1}function Jp(){Object.assign(j,yi,{zoomTarget:yi.zoom})}function Un(){ba(),xa(),bl()}function ba(){let n=T.genome,e=gs(),t=ya();Y("#undo-build").disabled=!us.length,Mt("[data-head]").forEach(s=>s.setAttribute("aria-pressed",String(+s.dataset.head===n.head)));for(let s of["height","reach","stride"])Y("#"+s+"-slider").value=Math.round(n[s]*100);Y("#reach-slider").disabled=!n.arms,Mt("[data-feature]").forEach(s=>s.setAttribute("aria-pressed",String(n[s.dataset.feature]===+s.dataset.i))),Y("#budget-value").textContent=e-t,Y(".budget").classList.toggle("low",e-t<15),Mt(".trait-btn").forEach(s=>{let a=s.dataset.type,o=+s.dataset.i,c=t-Fn[a][n[a]][2]+Fn[a][o][2]<=e;s.classList.toggle("selected",o===n[a]),s.setAttribute("aria-pressed",String(o===n[a])),s.disabled=!c,s.title=hs[a][o]}),Mt(".swatch").forEach(s=>s.classList.toggle("selected",ma[+s.dataset.i]===n.color)),Mt("[data-counter]").forEach(s=>{let a=s.dataset.counter,o=+s.dataset.delta,[c,l]=a==="arms"?[0,2]:[1,3],h=xt(n[a]+o,c,l);s.disabled=h===n[a]||t+(a==="arms"?10:12)*(h-n[a])>e}),Y("#arms-count").textContent=n.arms,Y("#leg-pairs-count").textContent=n.legPairs,Y("#spine-slider").value=Math.round(n.spine*100),Y("#width-slider").value=Math.round(n.width*100);let i=Sa();Y("#stats").innerHTML=Object.entries(i).map(([s,a])=>`<div class="stat"><span>${s.toUpperCase()}</span><div><i style="width:${Math.min(a,12)/12*100}%"></i></div><b>${a}</b></div>`).join("");let r=Y('[data-page][aria-pressed="true"]').dataset.page;Y("#anatomy-note").textContent={shape:hs.body[n.body]+" Tap a part or drag it onto the stage.",face:hs.mouth[n.mouth]+" "+hs.diet[n.diet],move:hs.legs[n.legs]+" Try Walk to see the gait.",paint:"Choose a color and a coat. Both travel with you into the wild."}[r]}function Kp(n){us.length=0,fr=null,Jp(),gl(""),T.creatorMode=n;let e=n==="evolve";Y("#creator-heading").textContent=e?"Reshape":"Birth Pool",Y('[data-page="shape"]').click(),j.iconsReady||(t0(),j.iconsReady=!0),Y("#back-planets").classList.toggle("hidden",e),Y("#creature-name").disabled=e,Y("#begin-game").innerHTML=e?"RETURN <b>\u2192</b>":"HATCH <b>\u2192</b>",e||(T.tier=0,T.adapt=xl()),ba(),xa(),Sl("creator")}function Sl(n){T.screen=n,Mt(".screen").forEach(e=>e.classList.remove("active")),Y(`#${n}-screen`).classList.add("active"),we&&(we.visible=n!=="creator"),n==="planet"&&xf()}var ct=Y("#preview"),yi={yaw:Math.PI+.35,pitch:.08,zoom:7},j={renderer:null,scene:null,camera:null,creature:null,yaw:yi.yaw,pitch:yi.pitch,zoom:yi.zoom,zoomTarget:yi.zoom,drag:!1,mode:"rotate",last:{x:0,y:0}},kp=new na,Gp=new he;function m0(){j.renderer=new da({antialias:!0,alpha:!0}),j.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)),j.renderer.shadowMap.enabled=!0,j.renderer.outputColorSpace=Xt,j.renderer.toneMapping=ns,j.renderer.toneMappingExposure=1.15,ct.appendChild(j.renderer.domElement),j.scene=new er,j.camera=new kt(34,1,.1,30),j.scene.add(new or(16775135,2376764,3));let n=new Bi(16773065,4);n.position.set(-4,7,-4),n.castShadow=!0,j.scene.add(n);let e=new Bi(8650711,2);e.position.set(5,3,4),j.scene.add(e);let t=Xe(new Vt(2.25,2.5,.28,48),Je(2444612,.72));t.position.y=-.15,j.scene.add(t);let i=Xe(new Vt(2.21,2.24,.06,64),Je(9746586));i.position.y=-.015,j.scene.add(i);let r=new Uint8Array(4096*4);for(let l=0;l<4096;l++){let h=Math.hypot(l%64-31.5,Math.floor(l/64)-31.5)/32;r.set([10,30,26,Math.round(208*Math.max(0,1-h*h)**3)],4*l)}let s=new di(r,64,64);s.magFilter=Rt,s.needsUpdate=!0,j.contact=new Tt(new gi(1,1),new un({map:s,transparent:!0,depthWrite:!1})),j.contact.rotation.x=-Math.PI/2,j.contact.position.y=.022,j.scene.add(j.contact);for(let l of[1.91,2.13]){let h=Xe(new ar(l,.022,6,72),Je(16310169));h.rotation.x=Math.PI/2,h.position.y=.02,j.scene.add(h)}xa();let a=()=>kp.intersectObject(j.creature,!0).some(l=>l.object.userData.editPart==="face"),o=l=>{let h=ct.getBoundingClientRect();Gp.set((l.clientX-h.left)/h.width*2-1,-((l.clientY-h.top)/h.height*2-1)),kp.setFromCamera(Gp,j.camera)},c=()=>{j.faceEdited=!1,j.drag=!1,j.mode="rotate",delete ct.dataset.mode,ct.classList.remove("dragging")};ct.addEventListener("pointerdown",l=>{o(l),j.mode=j.sculpt?"sculpt":a()?"face":"rotate",j.drag=!0,j.last={x:l.clientX,y:l.clientY},ct.dataset.mode=j.mode,ct.classList.add("dragging"),ct.setPointerCapture(l.pointerId)}),ct.addEventListener("pointermove",l=>{if(!j.drag){o(l),ct.dataset.hover=a()?"face":"body";return}let h=l.clientX-j.last.x,u=l.clientY-j.last.y;if(j.mode==="sculpt"){j.faceEdited||(ml(),j.faceEdited=!0);let p=T.genome;p.width=xt(p.width+h*.005,.7,1.45),p.height=xt(p.height-u*.005,.8,1.35),Un()}else if(j.mode==="face"){j.faceEdited||(ml(),j.faceEdited=!0);let p=Math.cos(j.yaw)<0?1:-1;T.genome.faceX=xt(T.genome.faceX-h*.55*p,-30,30),T.genome.faceY=xt(T.genome.faceY+u*.45,-24,24),xa(),bl()}else j.yaw+=h*.009,j.pitch=xt(j.pitch+u*.006,-.35,.45);j.last={x:l.clientX,y:l.clientY}}),ct.addEventListener("pointerleave",()=>delete ct.dataset.hover),ct.addEventListener("pointerup",l=>{c(),ct.hasPointerCapture(l.pointerId)&&ct.releasePointerCapture(l.pointerId)}),ct.addEventListener("pointercancel",c),ct.addEventListener("wheel",l=>{let h=l.deltaMode===1?16:l.deltaMode===2?ct.clientHeight:1;j.zoomTarget=xt(j.zoomTarget+xt(l.deltaY*h,-100,100)*.0035,5.6,9),l.preventDefault()},{passive:!1}),ct.addEventListener("dblclick",()=>{j.yaw=yi.yaw,j.pitch=yi.pitch,j.zoomTarget=yi.zoom})}function gl(n){j.action=n,Y("#motion-preview").value=n,Y("#walk-test").setAttribute("aria-pressed",String(!!n)),Y("#walk-test").textContent=n?"Stop":"Walk",j.creature&&(j.creature.userData.clip=null,Gi[n]&&sn(j.creature,n),j.egg&&j.scene.remove(j.egg),j.egg=null,n==="lay"&&(j.egg=Yp(T.genome),j.egg.visible=!1,j.scene.add(j.egg)))}function xa(){if(!j.scene)return;j.creature&&j.scene.remove(j.creature);let n=1.15*(T.creatorMode==="evolve"?1+T.tier*.03:1);j.creature=vr(T.genome,{scale:n,mut:Ml(T.adapt)}),j.creature.position.y=.05,j.creature.userData.preview=!0,j.scene.add(j.creature),gl(j.action||"")}function g0(n){if(!j.renderer||T.screen!=="creator")return;let e=ct.getBoundingClientRect(),t=Math.max(1,e.width),i=Math.max(1,e.height),r=j.renderer.getPixelRatio();if((j.renderer.domElement.width!==Math.floor(t*r)||j.renderer.domElement.height!==Math.floor(i*r))&&(j.renderer.setSize(t,i,!1),j.camera.aspect=t/i,j.camera.updateProjectionMatrix()),j.zoom=ps(j.zoom,j.zoomTarget,.16),j.creature){j.creature.rotation.y=j.yaw+(j.drag?0:Math.sin(n*.35)*.08);let c=j.creature.userData.torso.position.y-j.creature.userData.lift;j.contact.rotation.z=j.creature.rotation.y,j.contact.scale.set(Math.min(4.3,2.2+T.genome.width),Math.min(4.3,2+T.genome.spine),1),j.contact.material.opacity=xt(.86-c-(j.creature.userData.air||0)*.45,.23,.92);let l=j.creature.userData;Gi[j.action]&&(!l.clip||l.clip.elapsed>Gi[j.action]+.55)&&sn(j.creature,j.action),Vi(j.creature,n,j.action==="run"?1.7:j.action==="walk"?1:0),j.egg&&(j.egg.visible=(l.clip?.elapsed||0)>Gi.lay*.6,j.egg.position.set(1.28,.49,.5))}let s=(j.action==="jump"?2.32:1.6)+(T.genome.height-1)*1.15+(T.genome.head?.28:0)+T.tier*.08+(T.genome.stride-1)*.55+T.adapt.fleet*.07,a=j.zoom*Math.max(s*.65,1.12*i/t)*(j.action==="jump"?1.12:1),o=xt(.1+j.pitch,.05,.55);j.camera.position.set(0,s+a*Math.sin(o),a*Math.cos(o)),j.camera.lookAt(0,s,0),j.renderer.render(j.scene,j.camera)}function v0(){if(!j.renderer)return;let n={yaw:j.yaw,pitch:j.pitch};xa(),j.renderer.setSize(160,160,!1),j.camera.aspect=1,j.camera.updateProjectionMatrix(),j.creature.rotation.set(0,Math.PI+.45,0),j.camera.position.set(0,2.2,5.6),j.camera.lookAt(0,1.5,0),j.renderer.render(j.scene,j.camera);try{Y("#portrait").src=j.renderer.domElement.toDataURL("image/png")}catch{}j.renderer.domElement.width=0,Object.assign(j,n)}var Tn=Y("#game"),ti;try{ti=new da({canvas:Tn,antialias:!0,powerPreference:"high-performance"})}catch{throw Y("#webgl-error").classList.remove("hidden"),new Error("WebGL unavailable")}ti.setPixelRatio(Math.min(devicePixelRatio,1.75));ti.shadowMap.enabled=!0;ti.shadowMap.type=Vo;ti.outputColorSpace=Xt;ti.toneMapping=ns;ti.toneMappingExposure=1.05;var Hi=new er,Qn=new kt(58,innerWidth/innerHeight,.1,500),ht=new bt;Hi.add(ht);var Nt={hemi:null,sun:null,day:1,lastDay:1},$p=!1,we=null,Ta=[],Ea=[],ki=null,rn={},Ne={velocity:new A,yaw:Math.PI,pitch:.38,distance:10.5,dragging:!1,lastX:0,lastY:0,lunge:0,attackCd:0},_0=(()=>{let n=gr(42),e=[];for(let s=0;s<700;s++){let a=n()*qe,o=n()*.9+.08,c=260;e.push(Math.cos(a)*Math.cos(o*Math.PI/2)*c,Math.sin(o*Math.PI/2)*c,Math.sin(a)*Math.cos(o*Math.PI/2)*c)}let t=new rt;t.setAttribute("position",new Re(e,3));let i=new Xr({color:16777215,size:1.6,sizeAttenuation:!1,transparent:!0,opacity:0,fog:!1,depthWrite:!1}),r=new ks(t,i);return Hi.add(r),r})(),On=(()=>{let e=new tr(new Ni(.09,0),new un({color:16777215}),220);e.frustumCulled=!1,e.instanceMatrix.setUsage(sl);let t=Array.from({length:220},()=>({life:0,max:1,pos:new A,vel:new A,size:1}));for(let r=0;r<220;r++)e.setMatrixAt(r,Ot(0,-999,0,0,0,0,0)),e.setColorAt(r,nu.set(16777215));Hi.add(e);let i=0;return{burst(r,s,a,o,c=14,l=3,h=3){for(let u=0;u<c;u++){let p=t[i];p.life=p.max=.6+Math.random()*.5,p.pos.set(r,s,a),p.vel.set((Math.random()-.5)*l,Math.random()*h+1,(Math.random()-.5)*l),p.size=.7+Math.random()*1.1,e.setColorAt(i,nu.set(o)),i=(i+1)%220}e.instanceColor.needsUpdate=!0},update(r){for(let s=0;s<220;s++){let a=t[s];if(a.life<=0)continue;a.life-=r,a.vel.y-=7*r,a.pos.addScaledVector(a.vel,r);let o=Math.max(0,a.life/a.max)*a.size;e.setMatrixAt(s,a.life>0?Ot(a.pos.x,a.pos.y,a.pos.z,0,0,0,o):Ot(0,-999,0,0,0,0,0))}e.instanceMatrix.needsUpdate=!0}}})();function y0(){for(nn=null,bn=null,Ne.lunge=Ne.attackCd=0,ht.traverse(n=>{n.userData.dispose&&(n.dispose?.(),n.userData.ownGeometry&&n.geometry.dispose(),n.userData.ownMaterial&&n.material.dispose())});ht.children.length;)ht.remove(ht.children[0]);Ta=[],Ea=[],T.entities=[],we=null}function Vp(n,e,t,i,r){let s=.7+t()*1.2,a=t()*qe,o=gt(i,r),c=Ot(i,o,r,0,a,0,s),l=(u,p,d,m,f,_=!0)=>n.add(u,p,d,c.clone().multiply(m),f,_),h=()=>new Me(mr(t,e.leaf)).offsetHSL((t()-.5)*.03,0,(t()-.5)*.08).getHex();if(e.tree==="round"){l("trunk",Ve("trunk",()=>new Vt(.2,.42,2.8,7)),Je(16777215,.9,0,{flat:!0}),Ot(0,1.4,0,0,0,(t()-.5)*.12),e.trunk);let u=3+Math.floor(t()*3);for(let p=0;p<u;p++){let d=p/u*qe+t(),m=.9+t()*.5;l("crown",Ve("crown",()=>new Ni(1,0)),Je(16777215,.88,0,{flat:!0}),Ot(Math.cos(d)*.65,3+t()*.7,Math.sin(d)*.55,t(),t(),0,m*1.1,m*.9,m),h())}}else if(e.tree==="spire"){l("trunk",Ve("trunk",()=>new Vt(.2,.42,2.8,7)),Je(16777215,.9,0,{flat:!0}),Ot(0,1.4,0,0,0,(t()-.5)*.2),e.trunk);for(let u=0;u<2;u++)l("spire",Ve("spire",()=>new Mn(1,2.2,6)),Je(16777215,.7,5904384,{flat:!0,glow:.5}),Ot((t()-.5)*.3,2.9+u*1.1,0,0,t(),0,1-u*.3),h())}else if(e.tree==="mushroom")l("stalk",Ve("stalk-m",()=>new Vt(.22,.34,2.4,8)),Je(16777215,.6,2241365,{glow:.4}),Ot(0,1.2,0,0,0,(t()-.5)*.2),e.trunk),l("cap",Ve("cap",()=>new Ft(1.4,14,8,0,qe,0,Math.PI/2)),Je(16777215,.45,1735270,{flat:!0,glow:.9}),Ot(0,2.3,0,0,0,0,1,.6+t()*.3,1),h());else{let u=h();l("cactus",Ve("cactus",()=>new mi(.34,2.1,6,10)),Je(16777215,.8,0,{flat:!0}),Ot(0,1.4,0),u);for(let p of[-1,1]){if(t()<.3)continue;let d=1.1+t()*.8;l("cactus-arm",Ve("cactus-arm",()=>new mi(.2,.7,6,8)),Je(16777215,.8,0,{flat:!0}),Ot(p*.6,d+.35,0),u),l("cactus-arm",Ve("cactus-arm",()=>new mi(.2,.7,6,8)),Je(16777215,.8,0,{flat:!0}),Ot(p*.35,d,0,0,0,Math.PI/2,.8),u)}}s>.9&&Ta.push({x:i,z:r,r:(e.tree==="cactus"?.6:1.1)*s})}function Qp(){if(!ut.muted)try{let n=ut.ctx||(ut.ctx=new(window.AudioContext||window.webkitAudioContext));if(n.resume().catch(()=>{}),ut.wind)return;let e=n.createBuffer(1,n.sampleRate*4,n.sampleRate),t=e.getChannelData(0);for(let a=0;a<t.length;a++)t[a]=Math.random()*2-1;let i=n.createBufferSource(),r=n.createBiquadFilter(),s=n.createGain();i.buffer=e,i.loop=!0,r.type="bandpass",r.Q.value=.65,s.gain.value=0,i.connect(r).connect(s).connect(n.destination),i.start(),ut.wind={filter:r,gain:s}}catch{}}function hu(){ut.wind&&ut.wind.gain.gain.setTargetAtTime(0,ut.ctx.currentTime,.04)}document.addEventListener("visibilitychange",hu);var ef;function x0(n,e,t,i){let r=gr(173+T.planet),s=e.tree==="cactus",a=new pl;for(let f=0;f<64;f++){let _=f*qe/64,g=116+r()*24;a.add("ridge",Ve("ridge",()=>new ir(1)),Je(16777215,1,0,{flat:!0}),Ot(Math.cos(_)*g,-7,Math.sin(_)*g,.2,_,r()*.4,18+r()*14,14+r()*(e.lava?46:s?17:29),18),f%3?e.rock:e.ground,!1)}a.build(n);let o=i.instanceMatrix.array.slice();i.instanceMatrix.setUsage(sl);let c=new tr(Ve("mote",()=>new Jr(1)),new un({color:e.lava?16755270:s?16768931:e.glow?e.accent:16774828,transparent:!0,opacity:.8,depthWrite:!1}),140);c.userData.dispose=c.userData.ownMaterial=!0,c.frustumCulled=!1;let l=Array.from({length:c.count},()=>[r()*40,r()*40,r(),r()*qe]);n.add(c);let h=[];if(!e.lava)for(let[f,_,g]of t)for(let v=0;v<4;v++){let x=new Tt(Ve("ripple",()=>new sr(.975,1,48)),new un({color:14942207,transparent:!0,depthWrite:!1}));x.userData.dispose=x.userData.ownMaterial=!0,x.rotation.x=-Math.PI/2,x.position.set(f+Math.cos(v*3)*g*.3,gt(f,_)+.2,_+Math.sin(v*3)*g*.3),n.add(x),h.push(x)}let u=0,p=3,d=0,m=new Be;return f=>{let _=T.screen==="play"&&!T.paused&&!document.hidden,g=_&&!ut.muted&&ut.wind;if(!g&&d&&(hu(),d=0),T.paused||document.hidden)return;u+=f;let v=.5+.3*Math.sin(u*.61)+.2*Math.cos(u*1.17);if(g&&u>=d){let y=ut.ctx.currentTime;if(g.filter.frequency.setTargetAtTime((e.lava?125:s?620:e.glow?340:460)*(.7+v),y,.18),g.gain.gain.setTargetAtTime(.028+v*.046,y,.18),d=u+.12,u>=p&&!e.lava){let C=Nt.day<.25,N=(C?3200:e.glow?900:1850)*(.85+r()*.3);qt(N,.13,"sine",.012,0,C?120:600),qt(N*1.18,.18,"sine",.009,.19,-350),p=u+(s?12:5)+r()*7}}let x=i.instanceMatrix.array;for(let y=0;y<o.length;y+=16){let C=(.09+.22*v)*Math.sin(u*2.3-o[y+12]*.45+o[y+14]*.22)*o[y+5];x[y+4]=o[y+4]+C,x[y+12]=o[y+12]+C*.5}i.instanceMatrix.needsUpdate=!0,h.forEach((y,C)=>{let N=(u*.29+C*.25)%1;y.scale.setScalar(.15+N*2.5),y.material.opacity=.45*Math.sin(Math.PI*N)});let M=_?T.player.x:0,b=_?T.player.z:0;for(let y=0;y<l.length;y++){let[C,N,L,D]=l[y],z=M+oa.euclideanModulo(C+u*(s?3:.55)+Math.sin(D+u)-M,40)-20,B=b+oa.euclideanModulo(N+Math.cos(D+u*.7)-b,40)-20,Z=(L+u*(e.lava?.24:.1))%1,G=gt(z,B)+.24+(s?.7*L:e.lava?Z*5:L*3+.22*Math.sin(u+D)),J=xt((19-Math.hypot(z-M,B-b))/5,0,1)*Math.sin(Math.PI*Z)*(e.glow||e.lava?.06:s?.022:.05-.025*Nt.day);m.makeScale(J*(s?4:1),J,J).setPosition(z,G,B),c.setMatrixAt(y,m)}c.instanceMatrix.needsUpdate=!0}}function wa(n=!0){y0(),$p=n;let e=an[T.planet],t=gr(800+T.planet*541);Hi.background=new Me(e.sky),Hi.fog=new Fs(e.fog,.0095),Nt.hemi=new or(16774358,e.ground,2.2),Nt.sun=new Bi(16773314,3.2),Nt.sun.castShadow=!0,Nt.sun.shadow.mapSize.set(2048,2048),Object.assign(Nt.sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,far:160}),Nt.sun.shadow.bias=-6e-4,ht.add(Nt.hemi,Nt.sun,Nt.sun.target);let i=new gi(190,190,110,110);i.rotateX(-Math.PI/2);let r=i.attributes.position,s=[],a=new Me(e.ground),o=a.clone().offsetHSL(.025,.03,.09),c=a.clone().offsetHSL(-.015,.02,-.08),l=new Me(2758162),h=new Me(e.ground).offsetHSL(0,-.05,.12),u=e.lava?[[27,-22,9],[-38,30,7],[44,34,6],[-20,-52,7]]:[];for(let b=0;b<r.count;b++){let y=r.getX(b),C=r.getZ(b);r.setY(b,gt(y,C));let N=Math.sin(y*.19)*Math.cos(C*.17)*.5+.5,L=c.clone().lerp(o,N*.7+.15);for(let[D,z,B]of u){let Z=yt(y,C,D,z);Z<B+5&&L.lerp(l,(1-Yt(Z,B,B+5))*.85)}yt(y,C,0,0)<9&&L.lerp(h,(1-Yt(yt(y,C,0,0),4,9))*.6),s.push(L.r,L.g,L.b)}i.setAttribute("color",new Re(s,3)),i.computeVertexNormals();let p=Xe(i,new Ui({vertexColors:!0,roughness:.95}),!1);p.userData.dispose=p.userData.ownGeometry=!0,ht.add(p);let d=e.lava?u:[[27,-22,9]];for(let[b,y,C]of d){let N=e.lava?Je(16738858,.4,16726528,{glow:1.4}):new Qs({color:e.water,transparent:!0,opacity:.7,roughness:.12,emissive:e.glow?e.water:0,emissiveIntensity:e.glow?.35:0}),L=Xe(Ve(`pool${C}`,()=>new jr(C,40)),N,!1);L.rotation.x=-Math.PI/2,L.position.set(b,gt(b,y)+.18,y),e.lava||(L.userData.dispose=L.userData.ownMaterial=!0),ht.add(L),e.lava&&Ea.push({x:b,z:y,r:C-.6})}let m=new bt;for(let b=0;b<18;b++){let y=Xe(Ve("stick",()=>new Vt(.06,.08,2.3,5)),Je(7622961));y.rotation.set(Math.PI/2,b%3*.2,b/18*qe),y.position.set(Math.cos(b/18*qe)*1.2,.1,Math.sin(b/18*qe)*1.2),m.add(y)}m.position.set(0,gt(0,0)+.1,0),ht.add(m),ki=new Tt(Ve("nest-ring",()=>new sr(fs-.25,fs,64)),new un({color:e.accent,transparent:!0,opacity:.35,depthWrite:!1})),ki.rotation.x=-Math.PI/2,ki.position.set(0,gt(0,0)+.6,0),ht.add(ki);let f=new pl,_=(b,y)=>yt(b,y,0,0)>8&&!d.some(([C,N,L])=>yt(b,y,C,N)<L+2),g=e.tree==="cactus"?70:130;for(let b=0;b<g;b++){let y=t()*qe,C=10+Math.sqrt(t())*78,N=Math.cos(y)*C,L=Math.sin(y)*C;_(N,L)&&Vp(f,e,t,N,L)}for(let b=0;b<70;b++){let y=b/70*qe+t()*.05,C=fa+4+t()*5;Vp(f,e,t,Math.cos(y)*C,Math.sin(y)*C)}for(let b=0;b<55;b++){let y=t()*qe,C=9+Math.sqrt(t())*80,N=Math.cos(y)*C,L=Math.sin(y)*C;if(!_(N,L))continue;let D=.6+t()*1.6;f.add("rock",Ve("rock",()=>new ir(1,0)),Je(16777215,.9,0,{flat:!0}),Ot(N,gt(N,L)+D*.1,L,t(),t()*qe,t()*.3,D*1.15,D*(.45+t()*.45),D*.9),new Me(e.rock).offsetHSL(0,0,(t()-.5)*.08).getHex()),D>1.1&&Ta.push({x:N,z:L,r:D*.95})}let v=Je(16777215,.92,e.glow?e.accent:0,{glow:.35}),x=e.tree==="cactus"?700:1700,M=new Me(e.tree==="cactus"?13218666:e.accent);for(let b=0;b<x;b++){let y=t()*qe,C=3+Math.sqrt(t())*84,N=Math.cos(y)*C,L=Math.sin(y)*C,D=.5+t()*.9;f.add("grass",Ve("grass",()=>new Mn(.07,1,4)),v,Ot(N,gt(N,L)+D*.45,L,(t()-.5)*.3,t()*qe,(t()-.5)*.3,.8,D,.5),M.clone().offsetHSL((t()-.5)*.04,0,(t()-.5)*.18).getHex(),!1)}for(let b=0;b<160;b++){let y=t()*qe,C=5+Math.sqrt(t())*80,N=Math.cos(y)*C,L=Math.sin(y)*C,D=gt(N,L),z=.7+t()*.8;f.add("stem",Ve("stem",()=>new Vt(.025,.035,.45,5)),Je(5216589),Ot(N,D+.22*z,L,0,0,0,z),16777215,!1),f.add("bloom",Ve("bloom",()=>new Ni(.16,0)),Je(16777215,.6,e.glow||e.lava?4473924:0,{flat:!0,glow:.8}),Ot(N,D+.5*z,L,t(),t(),0,z,z*.7,z),mr(t,e.flowers),!1)}f.build(ht),ef=x0(ht,e,d,ht.children.find(b=>b.geometry===tu.get("grass"))),n?S0():(we=vr(T.genome,{scale:2,mut:Ml(T.adapt)}),we.position.set(0,gt(0,0),0),ht.add(we))}function Ma(n,e,t,i=10){for(let r=0;r<30;r++){let s=n()*qe,a=e+Math.sqrt(n())*(t-e),o=Math.cos(s)*a,c=Math.sin(s)*a;if(!(yt(o,c,0,0)<i)&&!Ea.some(l=>yt(o,c,l.x,l.z)<l.r+2)&&!Ta.some(l=>yt(o,c,l.x,l.z)<l.r+1))return{x:o,z:c}}return{x:e,z:0}}function tf(n,e,t,i={}){let r=1+T.tier*.18,s=vr(n.genome,{scale:n.size,cheapShadows:!0});s.position.set(e,gt(e,t),t),ht.add(s);let a={type:"creature",sp:n,x:e,z:t,angle:Math.random()*qe,hp:Math.round(n.hp*r),maxHp:Math.round(n.hp*r),mode:"wander",mesh:s,homeX:i.homeX??e,homeZ:i.homeZ??t,cd:0,callCd:0,turnT:0,ally:!1,dead:!1,dying:0,provoked:0,stride:0,offset:Math.random()*10,pop:0};return T.entities.push(a),a}function vl(n,e,t=16){let i=Ma(e,n.temper==="predator"?Math.max(28,t):t,78,n.temper==="predator"?24:12),r=n.herdSize[0]+Math.floor(e()*(n.herdSize[1]-n.herdSize[0]+1));for(let s=0;s<r;s++)tf(n,i.x+(e()-.5)*5,i.z+(e()-.5)*5,{homeX:i.x,homeZ:i.z})}function M0(){let n=new bt,e=Je(16773309,.45,5850898),t=Xe(Ve("bone-shaft",()=>new Vt(.14,.14,1.2,10)),e);t.rotation.z=Math.PI/2,n.add(t);for(let s of[-.64,.64])for(let a of[-.13,.13]){let o=Xe(Ve("bone-end",()=>new Ft(.22,12,9)),e);o.position.set(s,0,a),n.add(o)}let i=Xe(Ve("bone-ring",()=>new ar(.9,.035,8,30)),new un({color:15204208,transparent:!0,opacity:.7}),!1);i.rotation.x=Math.PI/2,i.position.y=-.28,n.add(i);let r=new Tt(Ve("beam",()=>new Vt(.12,.12,14,6,1,!0)),new un({color:15204208,transparent:!0,opacity:.16,depthWrite:!1,fog:!1}));return r.position.y=7,r.visible=!1,n.add(r),n.userData.beam=r,n.scale.setScalar(1.2),n}function nf(n){let e=new bt,t=an[T.planet];if(n==="plant"){let i=Xe(Ve("fruit",()=>new Ft(.32,16,12)),t.glow?Je(8052991,.4,1739424,{glow:.9}):Je(14965606,.55));i.scale.y=.82;let r=Xe(Ve("fruit-leaf",()=>new Ft(.18,10,7)),Je(5217360),!1);r.scale.set(1.5,.25,.75),r.position.set(.12,.32,0),e.add(i,r)}else{let i=Xe(Ve("meat",()=>new mi(.22,.55,8,12)),Je(14252136,.62));i.rotation.z=Math.PI/2;let r=Xe(Ve("meat-bone",()=>new Vt(.07,.07,.95,7)),Je(15916983),!1);r.rotation.z=Math.PI/2,e.add(i,r)}return e}function ds(n,e,t,i){let r=n==="bone"?M0():nf(i);r.position.set(e,gt(e,t)+.5,t),ht.add(r);let s={type:n,kind:i,x:e,z:t,taken:!1,mesh:r,phase:Math.random()*qe,age:0};return T.entities.push(s),s}function S0(){let n=gr(4200+T.planet*131+T.tier*17);T.species=l0(T.planet),Ne.velocity.set(0,0,0),we=vr(T.genome,{scale:vs(),mut:Ml(T.adapt)}),we.position.set(T.player.x,gt(T.player.x,T.player.z),T.player.z),ht.add(we);for(let t of T.species)for(let i=0;i<t.herds;i++)vl(t,n);for(let t=0;t<Math.min(T.tier,3);t++)vl(T.species[5],n,30);ds("bone",4,0);for(let t=0;t<20;t++){let i=Ma(n,8,78,6);ds("bone",i.x,i.z)}let e=an[T.planet];for(let t=0;t<44;t++){let i=e.tree==="cactus"&&t<16?{x:27+Math.cos(t)*(10+n()*5),z:-22+Math.sin(t)*(10+n()*5)}:Ma(n,5,78,4);ds("food",i.x,i.z,n()>.68?"meat":"plant")}}function bl(){if(!we)return;let{x:n,z:e}=we.position,t=we.rotation.y;ht.remove(we),we=vr(T.genome,{scale:$p?vs():2,mut:Ml(T.adapt)}),we.position.set(n,gt(n,e),e),we.rotation.y=t,we.visible=T.screen!=="creator",ht.add(we)}function rf(){Object.assign(T,{tier:0,adapt:xl(),bones:0,boneGoal:5,clock:va*.08,victory:!1,keepExploring:!1}),T.stats={friends:0,defeats:0,bones:0,time:0},T.journal=new Set,T.player.x=T.player.z=0}function b0(){T.name=Y("#creature-name").value.trim()||"Pip",rf(),T.health=xi(),T.hunger=100,wa(!0),uu(),st(`Welcome to ${an[T.planet].name}, ${T.name}! Your first bone glows near the nest.`,"good"),_r()}function uu(){Qp(),T.paused=!1,v0(),Ne.yaw=Math.PI,Qn.position.set(T.player.x,12,T.player.z+12),Sl("play"),ys()}function T0(){T.health=Math.min(T.health,xi()),bl(),uu(),st(`${T.name} returns, reshaped.`,"good"),_r()}function E0(){let n=yf();if(n){Object.assign(T,{planet:n.planet,name:n.name,genome:{...yl(),...n.genome},tier:n.tier,adapt:{...xl(),...n.adapt},bones:n.bones,boneGoal:n.boneGoal,health:n.health,hunger:n.hunger,clock:n.clock,stats:{...T.stats,...n.stats},journal:new Set(n.journal),victory:!!n.victory,keepExploring:!!n.keepExploring}),T.player.x=T.player.z=0,Y("#creature-name").value=T.name,T.creatorMode="new",wa(!0);for(let e of n.allies||[]){let t=T.species[e];if(!t)continue;let i=tf(t,(Math.random()-.5)*6,(Math.random()-.5)*6);uf(i,!0)}uu(),st(`Welcome back, ${T.name}. Day ${Math.floor(T.clock/va)+1} on ${an[T.planet].name}.`,"good")}}function Hp(){D0(),T.paused=!1,Mt(".modal").forEach(n=>n.classList.add("hidden")),Wi(!1),rf(),T.genome=yl(),Y("#creature-name").value="Pip",T.health=100,wa(!1),Sl("planet"),ba()}function _l(n){T.screen==="play"&&(!Y("#evolve-modal").classList.contains("hidden")||!Y("#victory-modal").classList.contains("hidden")||(T.paused=n,Tl(),n&&(Wi(!1),w0()),Y("#pause-modal").classList.toggle("hidden",!n),n&&Y("#resume-btn").focus()))}function w0(){let n=T.stats,e=[[`${T.tier}/${ga}`,"EVOLUTIONS"],[T.journal.size+"/"+T.species.length,"SPECIES"],[n.friends,"BEFRIENDED"],[n.defeats,"DEFEATED"]];Y("#journal-summary").innerHTML=e.map(([t,i])=>`<div><b>${t}</b><small>${i}</small></div>`).join(""),Y("#journal-list").innerHTML=T.species.map(t=>T.journal.has(t.id)?`<div class="journal-entry"><i style="background:${t.genome.color}"></i><div><strong>${t.name.toUpperCase()}</strong><em class="${t.temper}">${ms[t.temper].label}</em><p>${c0(t)}</p></div></div>`:'<div class="journal-entry unknown"><i style="background:#bbb"></i><div><strong>UNKNOWN SPECIES</strong><p>Explore further to observe it.</p></div></div>').join("")}function du(){if(bn||["jump","lay","drink"].includes(we?.userData.clip?.name)||T.bones<T.boneGoal||T.screen!=="play"||T.paused)return;Wi(!1),T.paused=!0,Tl();let n=gr(77+T.tier*13+T.planet),e=dl.filter(t=>T.adapt[t.id]<Yg).sort(()=>n()-.5).slice(0,3);if(!e.length){T.paused=!1,st("Every adaptation is maxed out. You are complete.","good");return}Y("#evolve-eyebrow").textContent=T.tier>=ga?"BONUS EVOLUTION":`EVOLUTION ${T.tier+1} OF ${ga}`,Y("#evolve-title").textContent="Choose an adaptation",Y("#evolve-sub").textContent="Your discoveries have unlocked a permanent trait.",Y("#evolution-options").innerHTML=e.map(t=>`<button class="evolution-option" data-id="${t.id}"><span aria-hidden="true">${t.icon}</span><strong>${t.name} \xB7 RANK ${T.adapt[t.id]+1}</strong><small>${t.text}</small></button>`).join(""),Mt(".evolution-option").forEach(t=>t.addEventListener("click",()=>sf(dl.find(i=>i.id===t.dataset.id)))),Y("#evolve-modal").classList.remove("hidden"),Y(".evolution-option").focus()}function sf(n){T.tier++,T.adapt[n.id]++,T.bones-=T.boneGoal,T.boneGoal+=2;let e=xi();T.health=e,bl(),ei.evolve();let t=we.position;if(On.burst(t.x,t.y+2,t.z,15204208,40,6,5),vl(T.species[5],Math.random,30),_r(),T.tier>=ga&&!T.victory){Y("#evolve-modal").classList.add("hidden"),A0();return}Y("#evolve-eyebrow").textContent=`EVOLUTION ${T.tier} COMPLETE`,Y("#evolve-title").textContent=`${n.name} awakened`,Y("#evolve-sub").textContent=`You now have ${gs()} genes (+10). Reshape your body in the Birth Pool, or head straight back out.`,Y("#evolution-options").innerHTML=`
    <button class="evolution-option" data-next="reshape"><span aria-hidden="true">\u{1F9EC}</span><strong>RESHAPE</strong><small>Spend your new genes on diet, body, and limbs.</small></button>
    <button class="evolution-option wide" data-next="wild"><span aria-hidden="true">\u{1F33F}</span><strong>BACK TO THE WILD</strong><small>Keep your current form. You can reshape at your next evolution.</small></button>`,Mt("[data-next]").forEach(i=>i.addEventListener("click",()=>{Y("#evolve-modal").classList.add("hidden"),i.dataset.next==="reshape"?Kp("evolve"):(T.paused=!1,ys(),st(`Evolution ${T.tier}: ${n.name} rank ${T.adapt[n.id]}!`,"good"))})),Y(".evolution-option").focus(),ys()}function A0(){T.victory=!0,T.paused=!0;let n=T.stats,e=an[T.planet];Y("#victory-title").textContent=`Apex of ${e.name}`;let t=T.entities.filter(i=>i.ally&&!i.dead).length;Y("#victory-sub").textContent=`${T.name} has evolved five times and now shapes life on ${e.name}. ${t?`A pack of ${t} runs at your side.`:"You made it alone \u2014 a true solitary apex."}`,Y("#victory-stats").innerHTML=[[Math.floor(n.time/60)+"m","EXPEDITION"],[n.friends,"BEFRIENDED"],[n.defeats,"DEFEATED"],[`${T.journal.size}/${T.species.length}`,"SPECIES"]].map(([i,r])=>`<div><b>${i}</b><small>${r}</small></div>`).join(""),Y("#victory-modal").classList.remove("hidden"),Y("#keep-exploring").focus(),_r()}function pu(n,e){let t=null,i=e;for(let r of T.entities){if(!n(r))continue;let s=yt(r.x,r.z,T.player.x,T.player.z);s<i&&(i=s,t=r)}return t}var fu=n=>n.type==="creature"&&!n.dead&&!n.ally,C0=n=>(n.type==="bone"||n.type==="food")&&!n.taken;function _i(n){T.screen!=="play"||T.paused||bn||["jump","lay","drink"].includes(we.userData.clip?.name)||(n==="jump"&&!Ce.active?sn(we,"jump"):n==="context"&&!Ce.active?a0():n==="collect"?R0():n==="friend"?Ce.active?hf():lf():n==="attack"&&P0())}function R0(){let n=pu(C0,3.8);if(!n){st("Move closer to food or a glowing bone");return}if(n.type==="bone"){n.taken=!0,n.mesh.visible=!1,mu("Evolution bone collected!"),ei.pickup(),On.burst(n.x,n.mesh.position.y,n.z,15204208,18);return}if(!lu(n.kind)){st(`Your ${Fn.diet[T.genome.diet][0].toLowerCase()} gut can't digest that`,"bad");return}n.taken=!0,n.mesh.visible=!1;let e=T.genome.diet,t=e===1||T.adapt.gut>=2&&!(e===0&&n.kind==="plant"||e===2&&n.kind==="meat")?24:n.kind==="meat"?36:30;T.hunger=Math.min(100,T.hunger+t),T.health=Math.min(xi(),T.health+8),we.rotation.y=Math.atan2(T.player.x-n.x,T.player.z-n.z),sn(we,"eat",n.kind),ei.eat(),On.burst(n.x,n.mesh.position.y,n.z,n.kind==="plant"?10216299:16751226,10,2,2),st(n.kind==="plant"?`Fruit! +${t} hunger`:`Protein! +${t} hunger`)}function mu(n){T.bones++,T.stats.bones++,n&&st(T.bones===T.boneGoal?"Your DNA is ready \u2014 press V to evolve!":n,"good"),ys()}function P0(){if(Ne.attackCd>0)return;Ne.attackCd=.5,Ne.lunge=1;let n=pu(fu,3.4+vs());if(n&&(we.rotation.y=Math.atan2(T.player.x-n.x,T.player.z-n.z)),sn(we,"bite"),ei.bite(),!n)return;let e=Sa().attack+Math.floor(Math.random()*3);af(n,e,!0)}function af(n,e,t){n.hp-=e,n.provoked=12,sn(n.mesh,"hurt"),On.burst(n.x,n.mesh.position.y+1.5*n.sp.size,n.z,16777215,8,3,2);for(let i of T.entities)i!==n&&fu(i)&&i.sp===n.sp&&yt(i.x,i.z,n.x,n.z)<12&&(i.provoked=10);n.hp>0||(n.dead=!0,n.dying=Gi.fall,sn(n.mesh,"fall"),T.stats.defeats++,ds("food",n.x,n.z,"meat"),mu(`${n.sp.name} defeated. DNA gained.`),t&&T.target===n&&(T.target=null))}var Ce={active:!1,target:null,angle:0,speed:3.4,zone:0,width:1,hits:0,misses:0,flash:0,flashColor:""},of=Y("#call-canvas"),I0=of.getContext("2d");function lf(){let n=pu(fu,5.5);if(!n){st("Get closer to a wild creature to call to it");return}if(T.entities.filter(t=>t.ally&&!t.dead).length>=iu()){st(`Your pack is full (${iu()}). Evolve Kindred Call for more room.`,"bad");return}if(n.callCd>0){st(`${n.sp.name} is ignoring you for now`);return}if(n.mode==="chase"&&n.provoked>0){st(`${n.sp.name} is too riled up to listen!`,"bad");return}let e=Sa().social;Object.assign(Ce,{active:!0,target:n,angle:-Math.PI/2,hits:0,misses:0,flash:0,speed:3.2+(ms[n.sp.temper].hostile?.8:0)+T.tier*.1,width:xt(ms[n.sp.temper].window+e*.045+T.adapt.kindred*.18,.45,2.2)}),Ce.zone=Ce.angle+1.6+Math.random()*2.4,n.mode="listen",Y("#call").classList.remove("hidden"),Y("#call-text").innerHTML=`Calling ${n.sp.name}: press <b>F</b> in the green`}function cf(){let n=_a(Ce.zone,Ce.angle);return Math.abs(n)<=Ce.width/2}function hf(){if(Ce.active){if(cf()){if(sn(we,"call"),ei.beat(Ce.hits),Ce.hits++,Ce.flash=1,Ce.flashColor="#d5f164",On.burst(Ce.target.x,Ce.target.mesh.position.y+2.2,Ce.target.z,16747473,6,1.5,2),Ce.hits>=3){uf(Ce.target),Wi(!0);return}Ce.zone=Ce.angle+1.4+Math.random()*2.8}else if(ei.miss(),Ce.misses++,Ce.flash=1,Ce.flashColor="#ff7058",Ce.misses>=2){let n=Ce.target;Wi(!1),n.callCd=8,ms[n.sp.temper].hostile?(n.provoked=8,st(`${n.sp.name} took that as a threat!`,"bad")):(n.provoked=5,st(`${n.sp.name} lost interest.`,"bad"))}}}function Wi(){Ce.target&&Ce.target.mode==="listen"&&(Ce.target.mode="wander"),Ce.active=!1,Ce.target=null,Y("#call").classList.add("hidden")}function L0(n){if(!Ce.active)return;Ce.angle+=Ce.speed*n,Ce.flash=Math.max(0,Ce.flash-n*3);let e=I0,t=of.width,i=t/2,r=t*.36;e.clearRect(0,0,t,t),e.lineCap="round",e.lineWidth=22,e.strokeStyle="rgba(7,27,25,.6)",e.beginPath(),e.arc(i,i,r,0,qe),e.stroke(),e.strokeStyle="#7fffc4",e.beginPath(),e.arc(i,i,r,Ce.zone-Ce.width/2,Ce.zone+Ce.width/2),e.stroke(),e.fillStyle="#fff";let s=i+Math.cos(Ce.angle)*r,a=i+Math.sin(Ce.angle)*r;e.beginPath(),e.arc(s,a,16,0,qe),e.fill(),Ce.flash>0&&(e.globalAlpha=Ce.flash,e.fillStyle=Ce.flashColor,e.beginPath(),e.arc(i,i,r-26,0,qe),e.fill(),e.globalAlpha=1);for(let c=0;c<3;c++)e.fillStyle=c<Ce.hits?"#d5f164":"rgba(255,255,255,.3)",e.beginPath(),e.arc(i+(c-1)*34,i,11,0,qe),e.fill();e.fillStyle="#ff7058";for(let c=0;c<Ce.misses;c++)e.beginPath(),e.arc(i+(c-.5)*26,i+40,6,0,qe),e.fill();let o=Ce.target;(!o||o.dead||yt(o.x,o.z,T.player.x,T.player.z)>8)&&(Wi(),st("The call faded."))}function uf(n,e=!1){n.ally=!0,n.mode="follow",n.provoked=0,!e&&(T.stats.friends++,ei.friend(),On.burst(n.x,n.mesh.position.y+2,n.z,16747473,22,3,4),mu(`${n.sp.name} joined your pack!`),_r())}var Kt={x:0,y:0,id:null,sprint:!1};addEventListener("keydown",n=>{if(!(n.target instanceof HTMLInputElement)){if(n.code==="Escape"&&T.screen==="play"){n.preventDefault(),_l(!T.paused);return}if(n.code==="KeyM"&&T.screen==="play"){vf();return}T.screen!=="play"||T.paused||(rn[n.code]=!0,["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(n.code)&&n.preventDefault(),!n.repeat&&(n.code==="KeyJ"&&_i("jump"),n.code==="KeyR"&&_i("context"),n.code==="KeyE"&&_i("collect"),n.code==="KeyF"&&_i("friend"),n.code==="Space"&&_i("attack"),n.code==="KeyV"&&du()))}});addEventListener("keyup",n=>{rn[n.code]=!1});addEventListener("blur",Tl);document.addEventListener("visibilitychange",()=>{document.hidden&&T.screen==="play"&&!T.paused&&_l(!0)});Tn.addEventListener("pointerdown",n=>{T.screen==="play"&&(Ne.dragging=!0,Ne.lastX=n.clientX,Ne.lastY=n.clientY,Tn.setPointerCapture(n.pointerId),Tn.classList.add("looking"))});Tn.addEventListener("pointermove",n=>{if(!Ne.dragging)return;let e=n.clientX-Ne.lastX,t=n.clientY-Ne.lastY;Ne.lastX=n.clientX,Ne.lastY=n.clientY,Ne.yaw-=e*.006,Ne.pitch=xt(Ne.pitch+t*.004,.12,.85)});var df=n=>{Ne.dragging=!1,Tn.hasPointerCapture(n.pointerId)&&Tn.releasePointerCapture(n.pointerId),Tn.classList.remove("looking")};Tn.addEventListener("pointerup",df);Tn.addEventListener("pointercancel",df);Tn.addEventListener("wheel",n=>{T.screen==="play"&&(Ne.distance=xt(Ne.distance+Math.sign(n.deltaY),6.5,16),n.preventDefault())},{passive:!1});function Tl(){for(let n of Object.keys(rn))rn[n]=!1;Ne.dragging=!1,Kt.x=Kt.y=0,Tn.classList.remove("looking")}function pf(){document.body.classList.add("touch-mode")}matchMedia("(pointer: coarse)").matches&&pf();addEventListener("touchstart",pf,{once:!0,passive:!0});var _s=Y("#stick"),ff=Y("#stick-knob");_s.addEventListener("pointerdown",n=>{Kt.id=n.pointerId,_s.setPointerCapture(n.pointerId),gf(n)});_s.addEventListener("pointermove",n=>{n.pointerId===Kt.id&&gf(n)});var mf=()=>{Kt.id=null,Kt.x=Kt.y=0,ff.style.transform=""};_s.addEventListener("pointerup",mf);_s.addEventListener("pointercancel",mf);function gf(n){let e=_s.getBoundingClientRect(),t=e.width/2,i=n.clientX-(e.left+t),r=n.clientY-(e.top+t),s=Math.hypot(i,r);s>t&&(i*=t/s,r*=t/s),Kt.x=i/t,Kt.y=-r/t,ff.style.transform=`translate(${i}px, ${r}px)`}Mt(".touch-actions button").forEach(n=>n.addEventListener("pointerdown",e=>{e.preventDefault();let t=n.dataset.action;t==="sprint"?(Kt.sprint=!Kt.sprint,n.classList.toggle("on",Kt.sprint)):_i(t)}));function vf(){ut.muted=!ut.muted,ut.muted?hu():T.screen==="play"&&Qp();try{localStorage.setItem("oddkin-muted",ut.muted?"1":"0")}catch{}_f()}function _f(){let n=Y("#mute-btn");n.setAttribute("aria-pressed",String(ut.muted)),n.setAttribute("aria-label",ut.muted?"Unmute sound":"Mute sound")}function _r(){if(!bn&&!(T.screen!=="play"&&T.creatorMode!=="evolve"))try{localStorage.setItem(ou,JSON.stringify({v:2,planet:T.planet,name:T.name,genome:T.genome,tier:T.tier,adapt:T.adapt,bones:T.bones,boneGoal:T.boneGoal,health:Math.round(T.health),hunger:Math.round(T.hunger),clock:T.clock,stats:T.stats,journal:[...T.journal],victory:T.victory,keepExploring:T.keepExploring,allies:T.entities.filter(n=>n.ally&&!n.dead).map(n=>n.sp.id)}))}catch{}}function yf(){try{let n=JSON.parse(localStorage.getItem(ou));return n&&n.v===2&&an[n.planet]?n:null}catch{return null}}function D0(){try{localStorage.removeItem(ou)}catch{}}function xf(){let n=yf();Y("#continue-btn").classList.toggle("hidden",!n),n&&(Y("#continue-label").textContent=`${n.name.toUpperCase()} \xB7 ${an[n.planet].name.toUpperCase()} \xB7 TIER ${n.tier}`)}function st(n,e=""){let t=Y("#toast");t.textContent=n,t.className=`toast show ${e}`,clearTimeout(st.t),st.t=setTimeout(()=>t.classList.remove("show"),2600)}function ys(){let n=Zp();Y("#context-btn").hidden=!n,Y("#context-btn span").textContent=n==="lay"?"Lay egg":"Drink";let e=xi();Y("#hud-name").textContent=T.name.toUpperCase(),Y("#hud-diet").textContent=Fn.diet[T.genome.diet][0].toUpperCase(),Y("#hud-tier").textContent=T.victory?"APEX SPECIES":`EVOLUTION ${T.tier} OF ${ga}`,Y("#pack-count").textContent=T.entities.filter(r=>r.ally&&!r.dead).length,Y("#pack-max").textContent=iu(),Y("#bone-count").textContent=T.bones,Y("#bone-goal").textContent=T.boneGoal;let t=Math.min(T.bones,T.boneGoal),i=t>=T.boneGoal;Y("#objective-progress").style.width=`${t/T.boneGoal*100}%`,Y("#objective-text").textContent=i?"Your DNA is ready \u2014 evolve!":T.victory?"Apex reached. The world is yours to explore.":t===0&&T.tier===0?"Find your first bone":`Gather ${T.boneGoal-t} more evolution bone${T.boneGoal-t===1?"":"s"}`,Y("#evolve-btn").classList.toggle("hidden",!i),Y(".bones").classList.toggle("ready",i),Y("#health-bar").style.width=`${T.health/e*100}%`,Y("#health-text").textContent=Math.ceil(T.health),Y("#hunger-bar").style.width=`${T.hunger}%`,Y("#hunger-text").textContent=Math.ceil(T.hunger),Y("#hunger-bar").style.background=T.hunger<25?"var(--coral)":""}var Kh="";function N0(){let n=T.target,e=Y("#target-card");if(!n){e.classList.add("hidden"),Kh="";return}e.classList.remove("hidden");let t=n.type==="creature",i=Y("#target-hp");i.classList.toggle("hidden",!t),t&&(i.firstElementChild.style.width=`${Math.max(0,n.hp/n.maxHp)*100}%`);let r=t?`${n.sp.id}:${n.mode}:${n.provoked>0}`:`${n.type}:${n.kind}`;if(r!==Kh)if(Kh=r,n.type==="bone")Y("#target-kind").textContent="ANCIENT REMAINS",Y("#target-name").textContent="EVOLUTION BONE",Y("#target-mood").textContent="Glowing with old DNA",Y("#target-actions").innerHTML="<b>E</b> Collect",e.classList.remove("hostile");else if(n.type==="food"){let s=lu(n.kind);Y("#target-kind").textContent="EDIBLE FIND",Y("#target-name").textContent=n.kind==="plant"?"WILD FRUIT":"FRESH MEAT",Y("#target-mood").textContent=s?"You can digest this":`Your ${Fn.diet[T.genome.diet][0].toLowerCase()} gut can't digest this`,Y("#target-actions").innerHTML=s?"<b>E</b> Eat":"",e.classList.toggle("hostile",!s)}else{let s=ms[n.sp.temper],a=n.mode==="chase"||s.hostile&&n.provoked>0;Y("#target-kind").textContent=`${s.label} \xB7 ${Fn.diet[n.sp.genome.diet][0].toUpperCase()}`,Y("#target-name").textContent=n.sp.name.toUpperCase(),Y("#target-mood").textContent=a?"Hostile \u2014 it will attack!":n.mode==="flee"?"Fleeing":s.mood,Y("#target-actions").innerHTML="<b>F</b> Call <b>SPACE</b> Bite",e.classList.toggle("hostile",a)}}var Mf=Y("#radar"),_t=Mf.getContext("2d");function U0(){let n=Mf.width,e=n/2,t=e0();_t.clearRect(0,0,n,n),_t.save(),_t.beginPath(),_t.arc(e,e,e-2,0,qe),_t.clip(),_t.strokeStyle="rgba(255,255,255,.12)",_t.lineWidth=2;for(let a of[.33,.66])_t.beginPath(),_t.arc(e,e,(e-2)*a,0,qe),_t.stroke();let i=Math.cos(Ne.yaw),r=Math.sin(Ne.yaw),s=(a,o,c,l)=>{let h=a-T.player.x,u=o-T.player.z,p=h*i-u*r,d=h*r+u*i,m=p/t*(e-10),f=d/t*(e-10),_=Math.hypot(m,f);if(_>e-10){if(c!=="#e7ff70")return;m*=(e-10)/_,f*=(e-10)/_,l*=.7}_t.fillStyle=c,_t.beginPath(),_t.arc(e+m,e+f,l,0,qe),_t.fill()};s(0,0,"rgba(213,241,100,.35)",fs/t*(e-10));for(let a of T.entities)a.type==="bone"&&!a.taken?s(a.x,a.z,"#e7ff70",7):a.type==="food"&&!a.taken&&lu(a.kind)?s(a.x,a.z,"rgba(255,255,255,.55)",3.5):a.type==="creature"&&!a.dead&&s(a.x,a.z,a.ally?"#7fffc4":a.sp.temper==="predator"?"#ff7058":a.sp.temper==="territorial"?"#f1bd54":"#cfe7ff",6);_t.restore(),_t.fillStyle="#fff",_t.beginPath(),_t.moveTo(e,e-12),_t.lineTo(e-8,e+8),_t.lineTo(e+8,e+8),_t.closePath(),_t.fill()}function ru(n,e,t=.5){return Ta.some(i=>Math.hypot(n-i.x,e-i.z)<i.r+t)}var $h=0,Wp=0,pa=0,Qh=0,eu=0;function su(n,e){if(bn)return;!we.userData.clip&&n>1&&sn(we,"hurt");let t=Math.max(1,n*Math.pow(.75,T.adapt.thorn));T.health=Math.max(0,T.health-t),Y("#vignette").classList.add("hurt"),clearTimeout(Wp),Wp=setTimeout(()=>Y("#vignette").classList.remove("hurt"),220),T.health<=0&&(bn={message:e,remaining:Gi.fall},sn(we,"fall"),Wi(),Tl())}function F0(n){bn=null,we.userData.clip=null,we.position.set(0,gt(0,0),0),Vi(we,we.userData.lastTime,0);let e=Math.floor(T.bones/2);T.bones-=e,T.health=xi()*.6,T.hunger=Math.max(T.hunger,55),T.player.x=T.player.z=0,Ne.velocity.set(0,0,0),Wi();for(let t of T.entities)t.type==="creature"&&t.mode==="chase"&&(t.mode="wander",t.provoked=0);ei.hurt(),st(`${n} You woke at the nest${e?` and dropped ${e} bone${e>1?"s":""}`:""}.`,"bad"),ys()}function au(n){let e=an[T.planet];T.screen==="play"&&!T.paused&&(T.clock+=n);let t=T.clock/va%1,i=Math.sin(t*qe),r=Yt(i+.3,-.1,.4)*e.dayLight;Nt.day=r;let s=new Me(e.nightSky),a=new Me(e.sky);if(Hi.background.copy(s).lerp(a,Math.min(1,r)),Hi.fog.color.copy(new Me(e.nightFog)).lerp(new Me(e.fog),Math.min(1,r)),Nt.hemi){Nt.hemi.intensity=ps(.75,2.2,Math.min(1,r)),Nt.sun.intensity=ps(.35,3.2,Math.min(1,r)),Nt.sun.color.set(r>.5?16773314:16762784).lerp(new Me(10466559),1-Math.min(1,r*1.6));let u=T.screen==="play"?T.player.x:0,p=T.screen==="play"?T.player.z:0,d=t*qe;Nt.sun.position.set(u+Math.cos(d)*45,Math.max(18,Math.abs(Math.sin(d))*60),p+28),Nt.sun.target.position.set(u,0,p)}_0.material.opacity=xt(1-r*1.6,0,1),ki&&(ki.material.opacity=.2+(1-r)*.3);let o=Math.floor(T.clock/va)+1,c=r>.8?"DAY":r<.2?"NIGHT":Math.cos(t*qe)>0?"DAWN":"DUSK",l=`DAY ${o} \xB7 ${c}${r<.2?" \xB7 PREDATORS PROWL":""}`;l!==au.last&&(Y("#clock-label").textContent=l,au.last=l);let h=r<.35||T.adapt.senses>0;for(let u of T.entities)u.type==="bone"&&u.mesh.userData.beam&&(u.mesh.userData.beam.visible=h&&!u.taken)}function O0(n,e){let t=["lay","drink"].includes(we.userData.clip?.name);t&&Ne.velocity.set(0,0,0);let i=Ce.active||t,r=i?0:(rn.KeyD||rn.ArrowRight?1:0)-(rn.KeyA||rn.ArrowLeft?1:0)+Kt.x,s=i?0:(rn.KeyW||rn.ArrowUp?1:0)-(rn.KeyS||rn.ArrowDown?1:0)+Kt.y,a=Math.min(1,Math.hypot(r,s)),o=new A(-Math.sin(Ne.yaw),0,-Math.cos(Ne.yaw)),c=new A(-o.z,0,o.x),l=new A().addScaledVector(o,s).addScaledVector(c,r);l.lengthSq()>0&&l.normalize().multiplyScalar(a);let h=(rn.ShiftLeft||rn.ShiftRight||Kt.sprint)&&a>.1,u=Sa(),p=(h?9.2:5.4)*(1+T.adapt.fleet*.18)*(.84+u.speed*.03);Ne.velocity.lerp(l.multiplyScalar(p),1-Math.exp(-(a>0?11:8)*n)),Ne.velocity.length()<.035&&Ne.velocity.set(0,0,0);let d=.45*vs(),m=T.player.x+Ne.velocity.x*n,f=T.player.z+Ne.velocity.z*n;Math.hypot(m,T.player.z)<fa&&!ru(m,T.player.z,d)?T.player.x=m:Ne.velocity.x=0,Math.hypot(T.player.x,f)<fa&&!ru(T.player.x,f,d)?T.player.z=f:Ne.velocity.z=0,Math.hypot(m,f)>=fa-.5&&a>0&&pa<=0&&(st("The wilds end here \u2014 turn back."),pa=3);let _=Ne.velocity.length();if(_>.2){let y=Math.atan2(-Ne.velocity.x,-Ne.velocity.z);we.rotation.y+=_a(we.rotation.y,y)*(1-Math.exp(-13*n))}else if(Ce.active&&Ce.target){let y=Math.atan2(-(Ce.target.x-T.player.x),-(Ce.target.z-T.player.z));we.rotation.y+=_a(we.rotation.y,y)*(1-Math.exp(-8*n))}let g=Math.min(h?1.7:1,_/5.4);Ne.lunge=Math.max(0,Ne.lunge-n*4),Ne.attackCd=Math.max(0,Ne.attackCd-n);let v=Math.sin(Ne.lunge*Math.PI)*.6;we.position.set(T.player.x-Math.sin(we.rotation.y)*v,gt(T.player.x,T.player.z),T.player.z-Math.cos(we.rotation.y)*v),Vi(we,e,g,0,!0);let x=an[T.planet],M=(a>0?h?.72:.38:.19)*x.hunger*Math.pow(.75,T.adapt.gut);T.hunger=Math.max(0,T.hunger-n*M),T.hunger===0&&su(n*4,"Hunger got the better of you.");let b=Math.hypot(T.player.x,T.player.z)<fs;b?T.health=Math.min(xi(),T.health+n*8):T.hunger>60&&(T.health=Math.min(xi(),T.health+n*.6)),pa-=n;for(let y of Ea)we.userData.air<.12&&yt(T.player.x,T.player.z,y.x,y.z)<y.r&&(su(n*16,"The lava was too much."),Math.random()<n*20&&On.burst(T.player.x,we.position.y+.3,T.player.z,16753216,2,1.5,2),pa<=0&&(st("Too hot! Get out of the lava!","bad"),pa=2.5));return{sprinting:h,atNest:b}}function B0(n,e,t){let i=T.player.x,r=T.player.z,s=Nt.day<.35,a=[],o=null,c=5.2,l=null,h=12;for(let u of T.entities){if(u.type==="bone"||u.type==="food"){if(u.taken)continue;u.mesh.rotation.y+=n*(u.type==="bone"?1:.55),u.mesh.position.y=gt(u.x,u.z)+(u.type==="bone"?.6:.35)+Math.sin(e*2+u.phase)*(u.type==="bone"?.15:.06);let M=yt(u.x,u.z,i,r);M<c&&(c=M,o=u);continue}if(u.dead){u.dying>0&&(u.dying-=n,Vi(u.mesh,e,0,u.offset,!0),u.mesh.scale.setScalar(u.sp.size*Math.max(.01,Yt(u.dying,0,.42))),u.dying<=0&&(u.mesh.visible=!1,ht.remove(u.mesh)));continue}u.cd=Math.max(0,u.cd-n),u.callCd=Math.max(0,u.callCd-n),u.provoked=Math.max(0,u.provoked-n),u.pop=Math.max(0,u.pop-n*5);let p=i-u.x,d=r-u.z,m=Math.hypot(p,d),f=Math.atan2(p,d),_=u.sp,g=_.temper,v=null,x=0;if(!u.mesh.visible&&m<90&&(u.mesh.visible=!0),m>95){u.mesh.visible=!1;continue}if(u.ally){a.push(u);let M=u.foe&&!u.foe.dead&&yt(u.foe.x,u.foe.z,i,r)<16?u.foe:null;if(M){let b=yt(M.x,M.z,u.x,u.z);v=Math.atan2(M.x-u.x,M.z-u.z),x=b>1.8+M.sp.size?_.speed*1.5:0,b<2.2+M.sp.size&&u.cd<=0&&(u.cd=1.1,u.pop=1,sn(u.mesh,"bite"),af(M,2+T.adapt.fang*2+Math.round(_.attack*.3),!1))}else{let b=a.length*1.3,y=i+Math.sin(we.rotation.y+2.4+b)*3.2,C=r+Math.cos(we.rotation.y+2.4+b)*3.2,N=yt(y,C,u.x,u.z);N>1&&(v=Math.atan2(y-u.x,C-u.z),x=Math.min(_.speed*1.8,N*1.6)),m>40&&(u.x=i+(Math.random()-.5)*4,u.z=r+(Math.random()-.5)*4)}}else if(u.mode==="listen")v=null,u.angle+=_a(u.angle,f)*(1-Math.exp(-6*n));else{let M="wander",b=yt(u.x,u.z,u.homeX,u.homeZ);if(g==="predator"){let y=(10+T.tier*1.5)*(s?1.5:1)*(t.sprinting?1.2:1);(m<y||u.provoked>0&&m<30)&&!t.atNest&&(M="chase")}else if(g==="territorial")(yt(i,r,u.homeX,u.homeZ)<7||u.provoked>0)&&!t.atNest&&m<20&&(M="chase");else if(g==="timid"){let y=(t.sprinting?10:6)+(T.genome.diet===2?3:0);(m<y||u.provoked>0)&&(M="flee")}else g==="curious"&&(u.provoked>0?M="flee":m<12&&m>3.4?M="approach":m<=3.4&&(M="idle"));M==="chase"&&yt(u.x,u.z,0,0)<fs+1.5&&(M="wander"),u.mode=M,M==="chase"?(v=f,x=m>1.8+_.size?_.speed*(1+T.tier*.06)*(s?1.1:1):0,m<2.3+_.size*.8&&u.cd<=0&&(u.cd=1.25,sn(u.mesh,"bite"),ei.hurt(),su(_.attack*(1+T.tier*.12),`${_.name} knocked you out!`),On.burst(i,we.position.y+1.4,r,16740440,8,3,2)),(!l||m<h)&&(l=u,h=m)):M==="flee"?(v=f+Math.PI,x=_.speed):M==="approach"?(v=f,x=_.speed*.5):M==="wander"&&(u.turnT-=n,u.turnT<=0&&(u.turnT=2+Math.random()*4,u.wanderAngle=b>8?Math.atan2(u.homeX-u.x,u.homeZ-u.z):Math.random()*qe,u.resting=Math.random()<.35),v=u.wanderAngle,x=u.resting?0:_.speed*.3)}if(v!=null&&(u.angle+=_a(u.angle,v)*(1-Math.exp(-5*n))),x>0){let M=u.x+Math.sin(u.angle)*x*n,b=u.z+Math.cos(u.angle)*x*n;ru(M,b,.4*_.size)||Math.hypot(M,b)>fa-1||Ea.some(C=>yt(M,b,C.x,C.z)<C.r+1)?(u.angle+=1.4,u.turnT=0):(u.x=M,u.z=b)}u.stride=ps(u.stride,Math.min(1.2,x/4),1-Math.exp(-8*n)),u.mesh.position.set(u.x,gt(u.x,u.z),u.z),u.mesh.rotation.y=u.angle+Math.PI,u.mesh.scale.setScalar(_.size*(1+u.pop*.12)),Vi(u.mesh,e,u.stride,u.offset,!0),!u.ally&&m<c&&(c=m,o=u)}for(let u of a)(!u.foe||u.foe.dead)&&(u.foe=l||(T.target&&T.target.type==="creature"&&T.target.provoked>0&&!T.target.ally?T.target:null));T.target=o}function z0(){for(let n of T.entities)n.type!=="creature"||n.dead||T.journal.has(n.sp.id)||yt(n.x,n.z,T.player.x,T.player.z)<14&&(T.journal.add(n.sp.id),ei.discover(),st(`New species logged: ${n.sp.name} (${ms[n.sp.temper].label.toLowerCase()})`,n.sp.temper==="predator"?"bad":""))}function k0(n){if(eu-=n,eu>0)return;eu=15;let e=Math.random;T.entities=T.entities.filter(s=>(s.type==="bone"||s.type==="food")&&s.taken?(ht.remove(s.mesh),!1):!(s.type==="creature"&&s.dead&&s.dying<=0));let t=()=>{for(let s=0;s<20;s++){let a=Ma(e,10,78,6);if(yt(a.x,a.z,T.player.x,T.player.z)>25)return a}return Ma(e,10,78,6)},i=s=>T.entities.filter(a=>a.type===s&&!a.taken).length;for(;i("bone")<8;){let s=t();ds("bone",s.x,s.z)}if(i("food")<30)for(let s=0;s<6;s++){let a=t();ds("food",a.x,a.z,e()>.65?"meat":"plant")}T.entities.filter(s=>s.type==="creature"&&!s.dead&&!s.ally).length<22&&vl(mr(e,T.species),e,30)}function G0(n,e){if(T.screen!=="play"||T.paused||!we)return;if(bn){Vi(we,e,0),bn.remaining-=n,bn.remaining<=0&&F0(bn.message);return}T.stats.time+=n;let t=O0(n,e);bn||(o0(n,e),B0(n,e,t),z0(),k0(n),L0(n),N0(),$h-=n,$h<=0&&($h=.1,U0(),ys()),Qh-=n,Qh<=0&&(Qh=10,_r()))}var Xp=performance.now(),Sf=0;function bf(n){requestAnimationFrame(bf),Sf++;let e=Math.min((n-Xp)/1e3,.05);Xp=n;let t=n/1e3;if(au(e),ef?.(e),G0(e,t),On.update(e),ki&&(ki.rotation.z+=e*.1),T.screen==="play"&&we){let i=gt(T.player.x,T.player.z)+1.45*vs()+.2,r=new A(T.player.x,i,T.player.z),s=Ne.distance*(.9+vs()*.12),a=Math.cos(Ne.pitch)*s,o=new A(r.x+Math.sin(Ne.yaw)*a,r.y+Math.sin(Ne.pitch)*s,r.z+Math.cos(Ne.yaw)*a);o.y=Math.max(o.y,gt(o.x,o.z)+1.1),Qn.position.lerp(o,1-Math.exp(-7*e)),Qn.lookAt(r.add(Ne.velocity.clone().multiplyScalar(.22)))}else we&&T.screen==="planet"&&Vi(we,t,0),T.screen==="creator"?(Qn.position.set(0,3.6,9),Qn.lookAt(0,3.3,-8)):(Qn.position.set(Math.sin(t*.08)*18,10,Math.cos(t*.08)*18),Qn.lookAt(0,1.5,0));ti.render(Hi,Qn),g0(t)}addEventListener("resize",()=>{Qn.aspect=innerWidth/innerHeight,Qn.updateProjectionMatrix(),ti.setSize(innerWidth,innerHeight,!1)});ti.setSize(innerWidth,innerHeight,!1);location.hash==="#debug"&&(window.oddkin={state:T,call:Ce,interact:_i,openEvolution:du,applyEvolution:sf,startCall:lf,callPress:hf,inZone:cf,ADAPTATIONS:dl,frames:()=>Sf});m0();h0();wa(!1);requestAnimationFrame(bf);})();
/**
 * @license
 * Copyright 2010-2026 Three.js Authors
 * SPDX-License-Identifier: MIT
 */
