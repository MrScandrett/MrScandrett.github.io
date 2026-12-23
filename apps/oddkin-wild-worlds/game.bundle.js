(()=>{var zd=0,Vc=1,kd=2;var Sr=1,Gd=2,fa=3,ma=0,en=1,li=2,ci=0,Tr=1,bs=2,Wc=3,Xc=4,Hd=5;var ga=100,Vd=101,Wd=102,Xd=103,jd=104,qd=200,Yd=201,Zd=202,Jd=203,Kd=204,$d=205,Qd=206,ep=207,tp=208,np=209,ip=210,rp=211,ap=212,sp=213,op=214,jc=0,qc=1,Yc=2,sl=3,Zc=4,Jc=5,Kc=6,$c=7,lp=0,cp=1,hp=2,jn=0,Qc=1,eh=2,th=3,va=4,nh=5,ih=6,rh=7;var ah=300,_a=301,Er=302,ol=303,ll=304,Ss=306,gr=1e3,qi=1001,To=1002,Rn=1003,up=1004;var Ts=1005;var Tt=1006,cl=1007;var qn=1008;var Sn=1009,sh=1010,oh=1011,xa=1012,hl=1013,Li=1014,In=1015,hi=1016,ul=1017,dl=1018,ya=1020,lh=35902,ch=35899,dp=1021,pp=1022,Yn=1023,tr=1026,wr=1027,Ma=1028,pl=1029,Ar=1030,hh=1031;var uh=1033,fl=33776,ml=33777,gl=33778,vl=33779,dh=35840,ph=35841,fh=35842,mh=35843,gh=36196,vh=37492,_h=37496,xh=37488,yh=37489,_l=37490,Mh=37491,bh=37808,Sh=37809,Th=37810,Eh=37811,wh=37812,Ah=37813,Ch=37814,Rh=37815,Ph=37816,Ih=37817,Lh=37818,Dh=37819,Nh=37820,Uh=37821,Fh=36492,Oh=36494,Bh=36495,zh=36283,kh=36284,xl=36285,Gh=36286;var Ka=2300,Eo=2301,So=2302,Cc=2303,Rc=2400,Pc=2401,Ic=2402;var Hh=0,fp=1,Cr="",$t="srgb",$a="srgb-linear",Qa="linear",ot="srgb";var fr=7680;var mp=512,gp=513,vp=514,yl=515,_p=516,xp=517,Ml=518,yp=519,Lc=35044,ba=35048;var Vh="300 es",Ei=2e3,ra=2001;function cm(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function es(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function Mp(){let n=es("canvas");return n.style.display="block",n}var id={},aa=null;function Wh(...n){let e="THREE."+n.shift();aa?aa("log",e,...n):console.log(e,...n)}function bp(n){let e=n[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=n[1];t&&t.isStackTrace?n[0]+=" "+t.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function De(...n){let e="THREE."+(n=bp(n)).shift();if(aa)aa("warn",e,...n);else{let t=n[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...n)}}function Ne(...n){let e="THREE."+(n=bp(n)).shift();if(aa)aa("error",e,...n);else{let t=n[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...n)}}function mr(...n){let e=n.join(" ");e in id||(id[e]=!0,De(...n))}function Sp(n,e,t){return new Promise(function(i,r){setTimeout(function a(){switch(n.clientWaitSync(e,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:r();break;case n.TIMEOUT_EXPIRED:setTimeout(a,t);break;default:i()}},t)})}var Tp={[jc]:1,[Yc]:6,[Zc]:7,[sl]:5,[qc]:0,[Kc]:2,[$c]:4,[Jc]:3},si=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){let i=this._listeners;return i!==void 0&&i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){let i=this._listeners;if(i===void 0)return;let r=i[e];if(r!==void 0){let a=r.indexOf(t);a!==-1&&r.splice(a,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let i=t[e.type];if(i!==void 0){e.target=this;let r=i.slice(0);for(let a=0,s=r.length;a<s;a++)r[a].call(this,e);e.target=null}}},Jt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],rd=1234567,na=Math.PI/180,sa=180/Math.PI;function Rr(){let n=4294967295*Math.random()|0,e=4294967295*Math.random()|0,t=4294967295*Math.random()|0,i=4294967295*Math.random()|0;return(Jt[255&n]+Jt[n>>8&255]+Jt[n>>16&255]+Jt[n>>24&255]+"-"+Jt[255&e]+Jt[e>>8&255]+"-"+Jt[e>>16&15|64]+Jt[e>>24&255]+"-"+Jt[63&t|128]+Jt[t>>8&255]+"-"+Jt[t>>16&255]+Jt[t>>24&255]+Jt[255&i]+Jt[i>>8&255]+Jt[i>>16&255]+Jt[i>>24&255]).toLowerCase()}function Je(n,e,t){return Math.max(e,Math.min(t,n))}function Dc(n,e){return(n%e+e)%e}function Ya(n,e,t){return(1-t)*n+t*e}function ta(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("THREE.MathUtils: Invalid component type.")}}function an(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return Math.round(4294967295*n);case Uint16Array:return Math.round(65535*n);case Uint8Array:return Math.round(255*n);case Int32Array:return Math.round(2147483647*n);case Int16Array:return Math.round(32767*n);case Int8Array:return Math.round(127*n);default:throw new Error("THREE.MathUtils: Invalid component type.")}}var Pr={DEG2RAD:na,RAD2DEG:sa,generateUUID:Rr,clamp:Je,euclideanModulo:Dc,mapLinear:function(n,e,t,i,r){return i+(n-e)*(r-i)/(t-e)},inverseLerp:function(n,e,t){return n!==e?(t-n)/(e-n):0},lerp:Ya,damp:function(n,e,t,i){return Ya(n,e,1-Math.exp(-t*i))},pingpong:function(n,e=1){return e-Math.abs(Dc(n,2*e)-e)},smoothstep:function(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e))*n*(3-2*n)},smootherstep:function(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e))*n*n*(n*(6*n-15)+10)},randInt:function(n,e){return n+Math.floor(Math.random()*(e-n+1))},randFloat:function(n,e){return n+Math.random()*(e-n)},randFloatSpread:function(n){return n*(.5-Math.random())},seededRandom:function(n){n!==void 0&&(rd=n);let e=rd+=1831565813;return e=Math.imul(e^e>>>15,1|e),e^=e+Math.imul(e^e>>>7,61|e),((e^e>>>14)>>>0)/4294967296},degToRad:function(n){return n*na},radToDeg:function(n){return n*sa},isPowerOfTwo:function(n){return!(n&n-1)&&n!==0},ceilPowerOfTwo:function(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))},floorPowerOfTwo:function(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))},setQuaternionFromProperEuler:function(n,e,t,i,r){let a=Math.cos,s=Math.sin,o=a(t/2),c=s(t/2),l=a((e+i)/2),h=s((e+i)/2),u=a((e-i)/2),d=s((e-i)/2),p=a((i-e)/2),g=s((i-e)/2);switch(r){case"XYX":n.set(o*h,c*u,c*d,o*l);break;case"YZY":n.set(c*d,o*h,c*u,o*l);break;case"ZXZ":n.set(c*u,c*d,o*h,o*l);break;case"XZX":n.set(o*h,c*g,c*p,o*l);break;case"YXY":n.set(c*p,o*h,c*g,o*l);break;case"ZYZ":n.set(c*g,c*p,o*h,o*l);break;default:De("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+r)}},normalize:an,denormalize:ta},Zh=class Zh{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6],this.y=r[1]*t+r[4]*i+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Je(this.x,e.x,t.x),this.y=Je(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Je(this.x,e,t),this.y=Je(this.y,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Je(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(Je(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),r=Math.sin(t),a=this.x-e.x,s=this.y-e.y;return this.x=a*i-s*r+e.x,this.y=a*r+s*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};Zh.prototype.isVector2=!0;var le=Zh,Qt=class{constructor(e=0,t=0,i=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=r}static slerpFlat(e,t,i,r,a,s,o){let c=i[r+0],l=i[r+1],h=i[r+2],u=i[r+3],d=a[s+0],p=a[s+1],g=a[s+2],f=a[s+3];if(u!==f||c!==d||l!==p||h!==g){let _=c*d+l*p+h*g+u*f;_<0&&(d=-d,p=-p,g=-g,f=-f,_=-_);let m=1-o;if(_<.9995){let v=Math.acos(_),x=Math.sin(v);m=Math.sin(m*v)/x,c=c*m+d*(o=Math.sin(o*v)/x),l=l*m+p*o,h=h*m+g*o,u=u*m+f*o}else{c=c*m+d*o,l=l*m+p*o,h=h*m+g*o,u=u*m+f*o;let v=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=v,l*=v,h*=v,u*=v}}e[t]=c,e[t+1]=l,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,i,r,a,s){let o=i[r],c=i[r+1],l=i[r+2],h=i[r+3],u=a[s],d=a[s+1],p=a[s+2],g=a[s+3];return e[t]=o*g+h*u+c*p-l*d,e[t+1]=c*g+h*d+l*u-o*p,e[t+2]=l*g+h*p+o*d-c*u,e[t+3]=h*g-o*u-c*d-l*p,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,r){return this._x=e,this._y=t,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,r=e._y,a=e._z,s=e._order,o=Math.cos,c=Math.sin,l=o(i/2),h=o(r/2),u=o(a/2),d=c(i/2),p=c(r/2),g=c(a/2);switch(s){case"XYZ":this._x=d*h*u+l*p*g,this._y=l*p*u-d*h*g,this._z=l*h*g+d*p*u,this._w=l*h*u-d*p*g;break;case"YXZ":this._x=d*h*u+l*p*g,this._y=l*p*u-d*h*g,this._z=l*h*g-d*p*u,this._w=l*h*u+d*p*g;break;case"ZXY":this._x=d*h*u-l*p*g,this._y=l*p*u+d*h*g,this._z=l*h*g+d*p*u,this._w=l*h*u-d*p*g;break;case"ZYX":this._x=d*h*u-l*p*g,this._y=l*p*u+d*h*g,this._z=l*h*g-d*p*u,this._w=l*h*u+d*p*g;break;case"YZX":this._x=d*h*u+l*p*g,this._y=l*p*u+d*h*g,this._z=l*h*g-d*p*u,this._w=l*h*u-d*p*g;break;case"XZY":this._x=d*h*u-l*p*g,this._y=l*p*u-d*h*g,this._z=l*h*g+d*p*u,this._w=l*h*u+d*p*g;break;default:De("Quaternion: .setFromEuler() encountered an unknown order: "+s)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,r=Math.sin(i);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],r=t[4],a=t[8],s=t[1],o=t[5],c=t[9],l=t[2],h=t[6],u=t[10],d=i+o+u;if(d>0){let p=.5/Math.sqrt(d+1);this._w=.25/p,this._x=(h-c)*p,this._y=(a-l)*p,this._z=(s-r)*p}else if(i>o&&i>u){let p=2*Math.sqrt(1+i-o-u);this._w=(h-c)/p,this._x=.25*p,this._y=(r+s)/p,this._z=(a+l)/p}else if(o>u){let p=2*Math.sqrt(1+o-i-u);this._w=(a-l)/p,this._x=(r+s)/p,this._y=.25*p,this._z=(c+h)/p}else{let p=2*Math.sqrt(1+u-i-o);this._w=(s-r)/p,this._x=(a+l)/p,this._y=(c+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<1e-8?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Je(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let r=Math.min(1,t/i);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,r=e._y,a=e._z,s=e._w,o=t._x,c=t._y,l=t._z,h=t._w;return this._x=i*h+s*o+r*l-a*c,this._y=r*h+s*c+a*o-i*l,this._z=a*h+s*l+i*c-r*o,this._w=s*h-i*o-r*c-a*l,this._onChangeCallback(),this}slerp(e,t){let i=e._x,r=e._y,a=e._z,s=e._w,o=this.dot(e);o<0&&(i=-i,r=-r,a=-a,s=-s,o=-o);let c=1-t;if(o<.9995){let l=Math.acos(o),h=Math.sin(l);c=Math.sin(c*l)/h,t=Math.sin(t*l)/h,this._x=this._x*c+i*t,this._y=this._y*c+r*t,this._z=this._z*c+a*t,this._w=this._w*c+s*t,this._onChangeCallback()}else this._x=this._x*c+i*t,this._y=this._y*c+r*t,this._z=this._z*c+a*t,this._w=this._w*c+s*t,this.normalize();return this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),a=Math.sqrt(i);return this.set(r*Math.sin(e),r*Math.cos(e),a*Math.sin(t),a*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},Jh=class Jh{constructor(e=0,t=0,i=0){this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(ad.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(ad.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,r=this.z,a=e.elements;return this.x=a[0]*t+a[3]*i+a[6]*r,this.y=a[1]*t+a[4]*i+a[7]*r,this.z=a[2]*t+a[5]*i+a[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,a=e.elements,s=1/(a[3]*t+a[7]*i+a[11]*r+a[15]);return this.x=(a[0]*t+a[4]*i+a[8]*r+a[12])*s,this.y=(a[1]*t+a[5]*i+a[9]*r+a[13])*s,this.z=(a[2]*t+a[6]*i+a[10]*r+a[14])*s,this}applyQuaternion(e){let t=this.x,i=this.y,r=this.z,a=e.x,s=e.y,o=e.z,c=e.w,l=2*(s*r-o*i),h=2*(o*t-a*r),u=2*(a*i-s*t);return this.x=t+c*l+s*u-o*h,this.y=i+c*h+o*l-a*u,this.z=r+c*u+a*h-s*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,r=this.z,a=e.elements;return this.x=a[0]*t+a[4]*i+a[8]*r,this.y=a[1]*t+a[5]*i+a[9]*r,this.z=a[2]*t+a[6]*i+a[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Je(this.x,e.x,t.x),this.y=Je(this.y,e.y,t.y),this.z=Je(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Je(this.x,e,t),this.y=Je(this.y,e,t),this.z=Je(this.z,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Je(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,r=e.y,a=e.z,s=t.x,o=t.y,c=t.z;return this.x=r*c-a*o,this.y=a*s-i*c,this.z=i*o-r*s,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return tc.copy(this).projectOnVector(e),this.sub(tc)}reflect(e){return this.sub(tc.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(Je(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,r=this.z-e.z;return t*t+i*i+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let r=Math.sin(t)*e;return this.x=r*Math.sin(i),this.y=Math.cos(t)*e,this.z=r*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,4*t)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,3*t)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=2*Math.random()-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};Jh.prototype.isVector3=!0;var R=Jh,tc=new R,ad=new Qt,Kh=class Kh{constructor(e,t,i,r,a,s,o,c,l){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,r,a,s,o,c,l)}set(e,t,i,r,a,s,o,c,l){let h=this.elements;return h[0]=e,h[1]=r,h[2]=o,h[3]=t,h[4]=a,h[5]=c,h[6]=i,h[7]=s,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,a=this.elements,s=i[0],o=i[3],c=i[6],l=i[1],h=i[4],u=i[7],d=i[2],p=i[5],g=i[8],f=r[0],_=r[3],m=r[6],v=r[1],x=r[4],y=r[7],S=r[2],M=r[5],C=r[8];return a[0]=s*f+o*v+c*S,a[3]=s*_+o*x+c*M,a[6]=s*m+o*y+c*C,a[1]=l*f+h*v+u*S,a[4]=l*_+h*x+u*M,a[7]=l*m+h*y+u*C,a[2]=d*f+p*v+g*S,a[5]=d*_+p*x+g*M,a[8]=d*m+p*y+g*C,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],c=e[6],l=e[7],h=e[8];return t*s*h-t*o*l-i*a*h+i*o*c+r*a*l-r*s*c}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=h*s-o*l,d=o*c-h*a,p=l*a-s*c,g=t*u+i*d+r*p;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let f=1/g;return e[0]=u*f,e[1]=(r*l-h*i)*f,e[2]=(o*i-r*s)*f,e[3]=d*f,e[4]=(h*t-r*c)*f,e[5]=(r*a-o*t)*f,e[6]=p*f,e[7]=(i*c-l*t)*f,e[8]=(s*t-i*a)*f,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,r,a,s,o){let c=Math.cos(a),l=Math.sin(a);return this.set(i*c,i*l,-i*(c*s+l*o)+s+e,-r*l,r*c,-r*(-l*s+c*o)+o+t,0,0,1),this}scale(e,t){return mr("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(nc.makeScale(e,t)),this}rotate(e){return mr("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(nc.makeRotation(-e)),this}translate(e,t){return mr("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(nc.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<9;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}};Kh.prototype.isMatrix3=!0;var Ve=Kh,nc=new Ve,sd=new Ve().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),od=new Ve().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function hm(){let n={enabled:!0,workingColorSpace:$a,spaces:{},convert:function(r,a,s){return this.enabled!==!1&&a!==s&&a&&s&&(this.spaces[a].transfer===ot&&(r.r=Ti(r.r),r.g=Ti(r.g),r.b=Ti(r.b)),this.spaces[a].primaries!==this.spaces[s].primaries&&(r.applyMatrix3(this.spaces[a].toXYZ),r.applyMatrix3(this.spaces[s].fromXYZ)),this.spaces[s].transfer===ot&&(r.r=ia(r.r),r.g=ia(r.g),r.b=ia(r.b))),r},workingToColorSpace:function(r,a){return this.convert(r,this.workingColorSpace,a)},colorSpaceToWorking:function(r,a){return this.convert(r,a,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===""?Qa:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,a=this.workingColorSpace){return r.fromArray(this.spaces[a].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,a,s){return r.copy(this.spaces[a].toXYZ).multiply(this.spaces[s].fromXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(r,a){return mr("ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),n.workingToColorSpace(r,a)},toWorkingColorSpace:function(r,a){return mr("ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),n.colorSpaceToWorking(r,a)}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[$a]:{primaries:e,whitePoint:i,transfer:Qa,toXYZ:sd,fromXYZ:od,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:$t},outputColorSpaceConfig:{drawingBufferColorSpace:$t}},[$t]:{primaries:e,whitePoint:i,transfer:ot,toXYZ:sd,fromXYZ:od,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:$t}}}),n}var Qe=hm();function Ti(n){return n<.04045?.0773993808*n:Math.pow(.9478672986*n+.0521327014,2.4)}function ia(n){return n<.0031308?12.92*n:1.055*Math.pow(n,.41666)-.055}var Vr,wo=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let i;if(e instanceof HTMLCanvasElement)i=e;else{Vr===void 0&&(Vr=es("canvas")),Vr.width=e.width,Vr.height=e.height;let r=Vr.getContext("2d");e instanceof ImageData?r.putImageData(e,0,0):r.drawImage(e,0,0,e.width,e.height),i=Vr}return i.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=es("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let r=i.getImageData(0,0,e.width,e.height),a=r.data;for(let s=0;s<a.length;s++)a[s]=255*Ti(a[s]/255);return i.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(255*Ti(t[i]/255)):t[i]=Ti(t[i]);return{data:t,width:e.width,height:e.height}}return De("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},um=0,oa=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:um++}),this.uuid=Rr(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width,t.height,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let a;if(Array.isArray(r)){a=[];for(let s=0,o=r.length;s<o;s++)r[s].isDataTexture?a.push(ic(r[s].image)):a.push(ic(r[s]))}else a=ic(r);i.url=a}return t||(e.images[this.uuid]=i),i}};function ic(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?wo.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(De("Texture: Unable to serialize Texture."),{})}var dm=0,rc=new R,cn=class n extends si{constructor(e=n.DEFAULT_IMAGE,t=n.DEFAULT_MAPPING,i=1001,r=1001,a=1006,s=1008,o=1023,c=1009,l=n.DEFAULT_ANISOTROPY,h=""){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:dm++}),this.uuid=Rr(),this.name="",this.source=new oa(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=a,this.minFilter=s,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new le(0,0),this.repeat=new le(1,1),this.center=new le(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ve,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.normalized=!1}get width(){return this.source.getSize(rc).x}get height(){return this.source.getSize(rc).y}get depth(){return this.source.getSize(rc).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let i=e[t];if(i===void 0){De(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r!==void 0?r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[t]=i:De(`Texture.setValues(): property '${t}' does not exist.`)}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==ah)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case gr:e.x=e.x-Math.floor(e.x);break;case qi:e.x=e.x<0?0:1;break;case To:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case gr:e.y=e.y-Math.floor(e.y);break;case qi:e.y=e.y<0?0:1;break;case To:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};cn.DEFAULT_IMAGE=null,cn.DEFAULT_MAPPING=ah,cn.DEFAULT_ANISOTROPY=1;var $h=class $h{constructor(e=0,t=0,i=0,r=1){this.x=e,this.y=t,this.z=i,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,r){return this.x=e,this.y=t,this.z=i,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,a=this.w,s=e.elements;return this.x=s[0]*t+s[4]*i+s[8]*r+s[12]*a,this.y=s[1]*t+s[5]*i+s[9]*r+s[13]*a,this.z=s[2]*t+s[6]*i+s[10]*r+s[14]*a,this.w=s[3]*t+s[7]*i+s[11]*r+s[15]*a,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,i,r,a,c=e.elements,l=c[0],h=c[4],u=c[8],d=c[1],p=c[5],g=c[9],f=c[2],_=c[6],m=c[10];if(Math.abs(h-d)<.01&&Math.abs(u-f)<.01&&Math.abs(g-_)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+f)<.1&&Math.abs(g+_)<.1&&Math.abs(l+p+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let x=(l+1)/2,y=(p+1)/2,S=(m+1)/2,M=(h+d)/4,C=(u+f)/4,U=(g+_)/4;return x>y&&x>S?x<.01?(i=0,r=.707106781,a=.707106781):(i=Math.sqrt(x),r=M/i,a=C/i):y>S?y<.01?(i=.707106781,r=0,a=.707106781):(r=Math.sqrt(y),i=M/r,a=U/r):S<.01?(i=.707106781,r=.707106781,a=0):(a=Math.sqrt(S),i=C/a,r=U/a),this.set(i,r,a,t),this}let v=Math.sqrt((_-g)*(_-g)+(u-f)*(u-f)+(d-h)*(d-h));return Math.abs(v)<.001&&(v=1),this.x=(_-g)/v,this.y=(u-f)/v,this.z=(d-h)/v,this.w=Math.acos((l+p+m-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Je(this.x,e.x,t.x),this.y=Je(this.y,e.y,t.y),this.z=Je(this.z,e.z,t.z),this.w=Je(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Je(this.x,e,t),this.y=Je(this.y,e,t),this.z=Je(this.z,e,t),this.w=Je(this.w,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Je(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};$h.prototype.isVector4=!0;var ut=$h,Ao=class extends si{constructor(e=1,t=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Tt,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},i),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=i.depth,this.scissor=new ut(0,0,e,t),this.scissorTest=!1,this.viewport=new ut(0,0,e,t),this.textures=[];let r={width:e,height:t,depth:i.depth},a=new cn(r),s=i.count;for(let o=0;o<s;o++)this.textures[o]=a.clone(),this.textures[o].isRenderTargetTexture=!0,this.textures[o].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview,this.useArrayDepthTexture=i.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Tt,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,i=1){if(this.width!==e||this.height!==t||this.depth!==i){this.width=e,this.height=t,this.depth=i;for(let r=0,a=this.textures.length;r<a;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=i,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,i=e.textures.length;t<i;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let r=Object.assign({},e.textures[t].image);this.textures[t].source=new oa(r)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},yn=class extends Ao{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}},ts=class extends cn{constructor(e=null,t=1,i=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Rn,this.minFilter=Rn,this.wrapR=qi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var Co=class extends cn{constructor(e=null,t=1,i=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Rn,this.minFilter=Rn,this.wrapR=qi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var al=class al{constructor(e,t,i,r,a,s,o,c,l,h,u,d,p,g,f,_){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,r,a,s,o,c,l,h,u,d,p,g,f,_)}set(e,t,i,r,a,s,o,c,l,h,u,d,p,g,f,_){let m=this.elements;return m[0]=e,m[4]=t,m[8]=i,m[12]=r,m[1]=a,m[5]=s,m[9]=o,m[13]=c,m[2]=l,m[6]=h,m[10]=u,m[14]=d,m[3]=p,m[7]=g,m[11]=f,m[15]=_,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new al().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),i.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,i=e.elements,r=1/Wr.setFromMatrixColumn(e,0).length(),a=1/Wr.setFromMatrixColumn(e,1).length(),s=1/Wr.setFromMatrixColumn(e,2).length();return t[0]=i[0]*r,t[1]=i[1]*r,t[2]=i[2]*r,t[3]=0,t[4]=i[4]*a,t[5]=i[5]*a,t[6]=i[6]*a,t[7]=0,t[8]=i[8]*s,t[9]=i[9]*s,t[10]=i[10]*s,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,r=e.y,a=e.z,s=Math.cos(i),o=Math.sin(i),c=Math.cos(r),l=Math.sin(r),h=Math.cos(a),u=Math.sin(a);if(e.order==="XYZ"){let d=s*h,p=s*u,g=o*h,f=o*u;t[0]=c*h,t[4]=-c*u,t[8]=l,t[1]=p+g*l,t[5]=d-f*l,t[9]=-o*c,t[2]=f-d*l,t[6]=g+p*l,t[10]=s*c}else if(e.order==="YXZ"){let d=c*h,p=c*u,g=l*h,f=l*u;t[0]=d+f*o,t[4]=g*o-p,t[8]=s*l,t[1]=s*u,t[5]=s*h,t[9]=-o,t[2]=p*o-g,t[6]=f+d*o,t[10]=s*c}else if(e.order==="ZXY"){let d=c*h,p=c*u,g=l*h,f=l*u;t[0]=d-f*o,t[4]=-s*u,t[8]=g+p*o,t[1]=p+g*o,t[5]=s*h,t[9]=f-d*o,t[2]=-s*l,t[6]=o,t[10]=s*c}else if(e.order==="ZYX"){let d=s*h,p=s*u,g=o*h,f=o*u;t[0]=c*h,t[4]=g*l-p,t[8]=d*l+f,t[1]=c*u,t[5]=f*l+d,t[9]=p*l-g,t[2]=-l,t[6]=o*c,t[10]=s*c}else if(e.order==="YZX"){let d=s*c,p=s*l,g=o*c,f=o*l;t[0]=c*h,t[4]=f-d*u,t[8]=g*u+p,t[1]=u,t[5]=s*h,t[9]=-o*h,t[2]=-l*h,t[6]=p*u+g,t[10]=d-f*u}else if(e.order==="XZY"){let d=s*c,p=s*l,g=o*c,f=o*l;t[0]=c*h,t[4]=-u,t[8]=l*h,t[1]=d*u+f,t[5]=s*h,t[9]=p*u-g,t[2]=g*u-p,t[6]=o*h,t[10]=f*u+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(pm,e,fm)}lookAt(e,t,i){let r=this.elements;return vn.subVectors(e,t),vn.lengthSq()===0&&(vn.z=1),vn.normalize(),zi.crossVectors(i,vn),zi.lengthSq()===0&&(Math.abs(i.z)===1?vn.x+=1e-4:vn.z+=1e-4,vn.normalize(),zi.crossVectors(i,vn)),zi.normalize(),Ys.crossVectors(vn,zi),r[0]=zi.x,r[4]=Ys.x,r[8]=vn.x,r[1]=zi.y,r[5]=Ys.y,r[9]=vn.y,r[2]=zi.z,r[6]=Ys.z,r[10]=vn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,a=this.elements,s=i[0],o=i[4],c=i[8],l=i[12],h=i[1],u=i[5],d=i[9],p=i[13],g=i[2],f=i[6],_=i[10],m=i[14],v=i[3],x=i[7],y=i[11],S=i[15],M=r[0],C=r[4],U=r[8],N=r[12],w=r[1],D=r[5],F=r[9],H=r[13],k=r[2],V=r[6],q=r[10],Z=r[14],se=r[3],me=r[7],Ee=r[11],_e=r[15];return a[0]=s*M+o*w+c*k+l*se,a[4]=s*C+o*D+c*V+l*me,a[8]=s*U+o*F+c*q+l*Ee,a[12]=s*N+o*H+c*Z+l*_e,a[1]=h*M+u*w+d*k+p*se,a[5]=h*C+u*D+d*V+p*me,a[9]=h*U+u*F+d*q+p*Ee,a[13]=h*N+u*H+d*Z+p*_e,a[2]=g*M+f*w+_*k+m*se,a[6]=g*C+f*D+_*V+m*me,a[10]=g*U+f*F+_*q+m*Ee,a[14]=g*N+f*H+_*Z+m*_e,a[3]=v*M+x*w+y*k+S*se,a[7]=v*C+x*D+y*V+S*me,a[11]=v*U+x*F+y*q+S*Ee,a[15]=v*N+x*H+y*Z+S*_e,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],r=e[8],a=e[12],s=e[1],o=e[5],c=e[9],l=e[13],h=e[2],u=e[6],d=e[10],p=e[14],g=e[3],f=e[7],_=e[11],m=e[15],v=c*p-l*d,x=o*p-l*u,y=o*d-c*u,S=s*p-l*h,M=s*d-c*h,C=s*u-o*h;return t*(f*v-_*x+m*y)-i*(g*v-_*S+m*M)+r*(g*x-f*S+m*C)-a*(g*y-f*M+_*C)}determinantAffine(){let e=this.elements,t=e[0],i=e[4],r=e[8],a=e[1],s=e[5],o=e[9],c=e[2],l=e[6],h=e[10];return t*(s*h-o*l)-i*(a*h-o*c)+r*(a*l-s*c)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=e[9],d=e[10],p=e[11],g=e[12],f=e[13],_=e[14],m=e[15],v=t*o-i*s,x=t*c-r*s,y=t*l-a*s,S=i*c-r*o,M=i*l-a*o,C=r*l-a*c,U=h*f-u*g,N=h*_-d*g,w=h*m-p*g,D=u*_-d*f,F=u*m-p*f,H=d*m-p*_,k=v*H-x*F+y*D+S*w-M*N+C*U;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let V=1/k;return e[0]=(o*H-c*F+l*D)*V,e[1]=(r*F-i*H-a*D)*V,e[2]=(f*C-_*M+m*S)*V,e[3]=(d*M-u*C-p*S)*V,e[4]=(c*w-s*H-l*N)*V,e[5]=(t*H-r*w+a*N)*V,e[6]=(_*y-g*C-m*x)*V,e[7]=(h*C-d*y+p*x)*V,e[8]=(s*F-o*w+l*U)*V,e[9]=(i*w-t*F-a*U)*V,e[10]=(g*M-f*y+m*v)*V,e[11]=(u*y-h*M-p*v)*V,e[12]=(o*N-s*D-c*U)*V,e[13]=(t*D-i*N+r*U)*V,e[14]=(f*x-g*S-_*v)*V,e[15]=(h*S-u*x+d*v)*V,this}scale(e){let t=this.elements,i=e.x,r=e.y,a=e.z;return t[0]*=i,t[4]*=r,t[8]*=a,t[1]*=i,t[5]*=r,t[9]*=a,t[2]*=i,t[6]*=r,t[10]*=a,t[3]*=i,t[7]*=r,t[11]*=a,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,r))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),r=Math.sin(t),a=1-i,s=e.x,o=e.y,c=e.z,l=a*s,h=a*o;return this.set(l*s+i,l*o-r*c,l*c+r*o,0,l*o+r*c,h*o+i,h*c-r*s,0,l*c-r*o,h*c+r*s,a*c*c+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,r,a,s){return this.set(1,i,a,0,e,1,s,0,t,r,1,0,0,0,0,1),this}compose(e,t,i){let r=this.elements,a=t._x,s=t._y,o=t._z,c=t._w,l=a+a,h=s+s,u=o+o,d=a*l,p=a*h,g=a*u,f=s*h,_=s*u,m=o*u,v=c*l,x=c*h,y=c*u,S=i.x,M=i.y,C=i.z;return r[0]=(1-(f+m))*S,r[1]=(p+y)*S,r[2]=(g-x)*S,r[3]=0,r[4]=(p-y)*M,r[5]=(1-(d+m))*M,r[6]=(_+v)*M,r[7]=0,r[8]=(g+x)*C,r[9]=(_-v)*C,r[10]=(1-(d+f))*C,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,i){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let a=this.determinantAffine();if(a===0)return i.set(1,1,1),t.identity(),this;let s=Wr.set(r[0],r[1],r[2]).length(),o=Wr.set(r[4],r[5],r[6]).length(),c=Wr.set(r[8],r[9],r[10]).length();a<0&&(s=-s),Bn.copy(this);let l=1/s,h=1/o,u=1/c;return Bn.elements[0]*=l,Bn.elements[1]*=l,Bn.elements[2]*=l,Bn.elements[4]*=h,Bn.elements[5]*=h,Bn.elements[6]*=h,Bn.elements[8]*=u,Bn.elements[9]*=u,Bn.elements[10]*=u,t.setFromRotationMatrix(Bn),i.x=s,i.y=o,i.z=c,this}makePerspective(e,t,i,r,a,s,o=2e3,c=!1){let l=this.elements,h=2*a/(t-e),u=2*a/(i-r),d=(t+e)/(t-e),p=(i+r)/(i-r),g,f;if(c)g=a/(s-a),f=s*a/(s-a);else if(o===Ei)g=-(s+a)/(s-a),f=-2*s*a/(s-a);else{if(o!==ra)throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);g=-s/(s-a),f=-s*a/(s-a)}return l[0]=h,l[4]=0,l[8]=d,l[12]=0,l[1]=0,l[5]=u,l[9]=p,l[13]=0,l[2]=0,l[6]=0,l[10]=g,l[14]=f,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,i,r,a,s,o=2e3,c=!1){let l=this.elements,h=2/(t-e),u=2/(i-r),d=-(t+e)/(t-e),p=-(i+r)/(i-r),g,f;if(c)g=1/(s-a),f=s/(s-a);else if(o===Ei)g=-2/(s-a),f=-(s+a)/(s-a);else{if(o!==ra)throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);g=-1/(s-a),f=-a/(s-a)}return l[0]=h,l[4]=0,l[8]=0,l[12]=d,l[1]=0,l[5]=u,l[9]=0,l[13]=p,l[2]=0,l[6]=0,l[10]=g,l[14]=f,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<16;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}};al.prototype.isMatrix4=!0;var Fe=al,Wr=new R,Bn=new Fe,pm=new R(0,0,0),fm=new R(1,1,1),zi=new R,Ys=new R,vn=new R,ld=new Fe,cd=new Qt,Gn=class n{constructor(e=0,t=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=r}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,r=this._order){return this._x=e,this._y=t,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let r=e.elements,a=r[0],s=r[4],o=r[8],c=r[1],l=r[5],h=r[9],u=r[2],d=r[6],p=r[10];switch(t){case"XYZ":this._y=Math.asin(Je(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-s,a)):(this._x=Math.atan2(d,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Je(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,p),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,a),this._z=0);break;case"ZXY":this._x=Math.asin(Je(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-s,l)):(this._y=0,this._z=Math.atan2(c,a));break;case"ZYX":this._y=Math.asin(-Je(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,p),this._z=Math.atan2(c,a)):(this._x=0,this._z=Math.atan2(-s,l));break;case"YZX":this._z=Math.asin(Je(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,a)):(this._x=0,this._y=Math.atan2(o,p));break;case"XZY":this._z=Math.asin(-Je(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(d,l),this._y=Math.atan2(o,a)):(this._x=Math.atan2(-h,p),this._y=0);break;default:De("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return ld.makeRotationFromQuaternion(e),this.setFromRotationMatrix(ld,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return cd.setFromEuler(this),this.setFromQuaternion(cd,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Gn.DEFAULT_ORDER="XYZ";var la=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},mm=0,hd=new R,Xr=new Qt,_i=new Fe,Zs=new R,Ga=new R,gm=new R,vm=new Qt,ud=new R(1,0,0),dd=new R(0,1,0),pd=new R(0,0,1),fd={type:"added"},_m={type:"removed"},jr={type:"childadded",child:null},ac={type:"childremoved",child:null},qt=class n extends si{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:mm++}),this.uuid=Rr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let e=new R,t=new Gn,i=new Qt,r=new R(1,1,1);t._onChange(function(){i.setFromEuler(t,!1)}),i._onChange(function(){t.setFromQuaternion(i,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new Fe},normalMatrix:{value:new Ve}}),this.matrix=new Fe,this.matrixWorld=new Fe,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new la,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Xr.setFromAxisAngle(e,t),this.quaternion.multiply(Xr),this}rotateOnWorldAxis(e,t){return Xr.setFromAxisAngle(e,t),this.quaternion.premultiply(Xr),this}rotateX(e){return this.rotateOnAxis(ud,e)}rotateY(e){return this.rotateOnAxis(dd,e)}rotateZ(e){return this.rotateOnAxis(pd,e)}translateOnAxis(e,t){return hd.copy(e).applyQuaternion(this.quaternion),this.position.add(hd.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ud,e)}translateY(e){return this.translateOnAxis(dd,e)}translateZ(e){return this.translateOnAxis(pd,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(_i.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?Zs.copy(e):Zs.set(e,t,i);let r=this.parent;this.updateWorldMatrix(!0,!1),Ga.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?_i.lookAt(Ga,Zs,this.up):_i.lookAt(Zs,Ga,this.up),this.quaternion.setFromRotationMatrix(_i),r&&(_i.extractRotation(r.matrixWorld),Xr.setFromRotationMatrix(_i),this.quaternion.premultiply(Xr.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Ne("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(fd),jr.child=e,this.dispatchEvent(jr),jr.child=null):Ne("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(_m),ac.child=e,this.dispatchEvent(ac),ac.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),_i.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),_i.multiply(e.parent.matrixWorld)),e.applyMatrix4(_i),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(fd),jr.child=e,this.dispatchEvent(jr),jr.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,r=this.children.length;i<r;i++){let a=this.children[i].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let r=this.children;for(let a=0,s=r.length;a<s;a++)r[a].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ga,e,gm),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ga,vm,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,i=e.y,r=e.z,a=this.matrix.elements;a[12]+=t-a[0]*t-a[4]*i-a[8]*r,a[13]+=i-a[1]*t-a[5]*i-a[9]*r,a[14]+=r-a[2]*t-a[6]*i-a[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t,i=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),t===!0){let a=this.children;for(let s=0,o=a.length;s<o;s++)a[s].updateWorldMatrix(!1,!0,i)}}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};function a(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(e)),c.uuid}if(r.uuid=this.uuid,r.type=this.type,this.name!==""&&(r.name=this.name),this.castShadow===!0&&(r.castShadow=!0),this.receiveShadow===!0&&(r.receiveShadow=!0),this.visible===!1&&(r.visible=!1),this.frustumCulled===!1&&(r.frustumCulled=!1),this.renderOrder!==0&&(r.renderOrder=this.renderOrder),this.static!==!1&&(r.static=this.static),Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.matrixAutoUpdate===!1&&(r.matrixAutoUpdate=!1),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(o=>({...o})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON())),this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=a(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];a(e.shapes,u)}else a(e.shapes,c)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(a(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(a(e.materials,this.material[c]));r.material=o}else r.material=a(e.materials,this.material);if(this.children.length>0){r.children=[];for(let o=0;o<this.children.length;o++)r.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];r.animations.push(a(e.animations,c))}}if(t){let o=s(e.geometries),c=s(e.materials),l=s(e.textures),h=s(e.images),u=s(e.shapes),d=s(e.skeletons),p=s(e.animations),g=s(e.nodes);o.length>0&&(i.geometries=o),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),h.length>0&&(i.images=h),u.length>0&&(i.shapes=u),d.length>0&&(i.skeletons=d),p.length>0&&(i.animations=p),g.length>0&&(i.nodes=g)}return i.object=r,i;function s(o){let c=[];for(let l in o){let h=o[l];delete h.metadata,c.push(h)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let r=e.children[i];this.add(r.clone())}return this}};qt.DEFAULT_UP=new R(0,1,0),qt.DEFAULT_MATRIX_AUTO_UPDATE=!0,qt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Rt=class extends qt{constructor(){super(),this.isGroup=!0,this.type="Group"}},xm={type:"move"},ca=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Rt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Rt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new R,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new R),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Rt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new R,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new R,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let r=null,a=null,s=null,o=this._targetRay,c=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){s=!0;for(let f of e.hand.values()){let _=t.getJointPose(f,i),m=this._getHandJoint(l,f);_!==null&&(m.matrix.fromArray(_.transform.matrix),m.matrix.decompose(m.position,m.rotation,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=_.radius),m.visible=_!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],d=h.position.distanceTo(u.position),p=.02,g=.005;l.inputState.pinching&&d>p+g?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&d<=p-g&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(a=t.getPose(e.gripSpace,i),a!==null&&(c.matrix.fromArray(a.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,a.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(a.linearVelocity)):c.hasLinearVelocity=!1,a.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(a.angularVelocity)):c.hasAngularVelocity=!1,c.eventsEnabled&&c.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,i),r===null&&a!==null&&(r=a),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(xm)))}return o!==null&&(o.visible=r!==null),c!==null&&(c.visible=a!==null),l!==null&&(l.visible=s!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let i=new Rt;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}},Ep={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ki={h:0,s:0,l:0},Js={h:0,s:0,l:0};function sc(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+6*(e-n)*t:t<.5?e:t<2/3?n+6*(e-n)*(2/3-t):n}var ye=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let r=e;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=$t){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(255&e)/255,Qe.colorSpaceToWorking(this,t),this}setRGB(e,t,i,r=Qe.workingColorSpace){return this.r=e,this.g=t,this.b=i,Qe.colorSpaceToWorking(this,r),this}setHSL(e,t,i,r=Qe.workingColorSpace){if(e=Dc(e,1),t=Je(t,0,1),i=Je(i,0,1),t===0)this.r=this.g=this.b=i;else{let a=i<=.5?i*(1+t):i+t-i*t,s=2*i-a;this.r=sc(s,a,e+1/3),this.g=sc(s,a,e),this.b=sc(s,a,e-1/3)}return Qe.colorSpaceToWorking(this,r),this}setStyle(e,t=$t){function i(a){a!==void 0&&parseFloat(a)<1&&De("Color: Alpha component of "+e+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let a,s=r[1],o=r[2];switch(s){case"rgb":case"rgba":if(a=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(a[4]),this.setRGB(Math.min(255,parseInt(a[1],10))/255,Math.min(255,parseInt(a[2],10))/255,Math.min(255,parseInt(a[3],10))/255,t);if(a=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(a[4]),this.setRGB(Math.min(100,parseInt(a[1],10))/100,Math.min(100,parseInt(a[2],10))/100,Math.min(100,parseInt(a[3],10))/100,t);break;case"hsl":case"hsla":if(a=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(a[4]),this.setHSL(parseFloat(a[1])/360,parseFloat(a[2])/100,parseFloat(a[3])/100,t);break;default:De("Color: Unknown color model "+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let a=r[1],s=a.length;if(s===3)return this.setRGB(parseInt(a.charAt(0),16)/15,parseInt(a.charAt(1),16)/15,parseInt(a.charAt(2),16)/15,t);if(s===6)return this.setHex(parseInt(a,16),t);De("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=$t){let i=Ep[e.toLowerCase()];return i!==void 0?this.setHex(i,t):De("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Ti(e.r),this.g=Ti(e.g),this.b=Ti(e.b),this}copyLinearToSRGB(e){return this.r=ia(e.r),this.g=ia(e.g),this.b=ia(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=$t){return Qe.workingToColorSpace(Kt.copy(this),e),65536*Math.round(Je(255*Kt.r,0,255))+256*Math.round(Je(255*Kt.g,0,255))+Math.round(Je(255*Kt.b,0,255))}getHexString(e=$t){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Qe.workingColorSpace){Qe.workingToColorSpace(Kt.copy(this),t);let i=Kt.r,r=Kt.g,a=Kt.b,s=Math.max(i,r,a),o=Math.min(i,r,a),c,l,h=(o+s)/2;if(o===s)c=0,l=0;else{let u=s-o;switch(l=h<=.5?u/(s+o):u/(2-s-o),s){case i:c=(r-a)/u+(r<a?6:0);break;case r:c=(a-i)/u+2;break;case a:c=(i-r)/u+4}c/=6}return e.h=c,e.s=l,e.l=h,e}getRGB(e,t=Qe.workingColorSpace){return Qe.workingToColorSpace(Kt.copy(this),t),e.r=Kt.r,e.g=Kt.g,e.b=Kt.b,e}getStyle(e=$t){Qe.workingToColorSpace(Kt.copy(this),e);let t=Kt.r,i=Kt.g,r=Kt.b;return e!==$t?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(255*t)},${Math.round(255*i)},${Math.round(255*r)})`}offsetHSL(e,t,i){return this.getHSL(ki),this.setHSL(ki.h+e,ki.s+t,ki.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(ki),e.getHSL(Js);let i=Ya(ki.h,Js.h,t),r=Ya(ki.s,Js.s,t),a=Ya(ki.l,Js.l,t);return this.setHSL(i,r,a),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,r=this.b,a=e.elements;return this.r=a[0]*t+a[3]*i+a[6]*r,this.g=a[1]*t+a[4]*i+a[7]*r,this.b=a[2]*t+a[5]*i+a[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Kt=new ye;ye.NAMES=Ep;var ns=class n{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new ye(e),this.density=t}clone(){return new n(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var Yi=class extends qt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Gn,this.environmentIntensity=1,this.environmentRotation=new Gn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}},zn=new R,xi=new R,oc=new R,yi=new R,qr=new R,Yr=new R,md=new R,lc=new R,cc=new R,hc=new R,uc=new ut,dc=new ut,pc=new ut,Si=class n{constructor(e=new R,t=new R,i=new R){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,r){r.subVectors(i,t),zn.subVectors(e,t),r.cross(zn);let a=r.lengthSq();return a>0?r.multiplyScalar(1/Math.sqrt(a)):r.set(0,0,0)}static getBarycoord(e,t,i,r,a){zn.subVectors(r,t),xi.subVectors(i,t),oc.subVectors(e,t);let s=zn.dot(zn),o=zn.dot(xi),c=zn.dot(oc),l=xi.dot(xi),h=xi.dot(oc),u=s*l-o*o;if(u===0)return a.set(0,0,0),null;let d=1/u,p=(l*c-o*h)*d,g=(s*h-o*c)*d;return a.set(1-p-g,g,p)}static containsPoint(e,t,i,r){return this.getBarycoord(e,t,i,r,yi)!==null&&yi.x>=0&&yi.y>=0&&yi.x+yi.y<=1}static getInterpolation(e,t,i,r,a,s,o,c){return this.getBarycoord(e,t,i,r,yi)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(a,yi.x),c.addScaledVector(s,yi.y),c.addScaledVector(o,yi.z),c)}static getInterpolatedAttribute(e,t,i,r,a,s){return uc.setScalar(0),dc.setScalar(0),pc.setScalar(0),uc.fromBufferAttribute(e,t),dc.fromBufferAttribute(e,i),pc.fromBufferAttribute(e,r),s.setScalar(0),s.addScaledVector(uc,a.x),s.addScaledVector(dc,a.y),s.addScaledVector(pc,a.z),s}static isFrontFacing(e,t,i,r){return zn.subVectors(i,t),xi.subVectors(e,t),zn.cross(xi).dot(r)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,r){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,i,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return zn.subVectors(this.c,this.b),xi.subVectors(this.a,this.b),.5*zn.cross(xi).length()}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return n.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return n.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,r,a){return n.getInterpolation(e,this.a,this.b,this.c,t,i,r,a)}containsPoint(e){return n.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return n.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let i=this.a,r=this.b,a=this.c,s,o;qr.subVectors(r,i),Yr.subVectors(a,i),lc.subVectors(e,i);let c=qr.dot(lc),l=Yr.dot(lc);if(c<=0&&l<=0)return t.copy(i);cc.subVectors(e,r);let h=qr.dot(cc),u=Yr.dot(cc);if(h>=0&&u<=h)return t.copy(r);let d=c*u-h*l;if(d<=0&&c>=0&&h<=0)return s=c/(c-h),t.copy(i).addScaledVector(qr,s);hc.subVectors(e,a);let p=qr.dot(hc),g=Yr.dot(hc);if(g>=0&&p<=g)return t.copy(a);let f=p*l-c*g;if(f<=0&&l>=0&&g<=0)return o=l/(l-g),t.copy(i).addScaledVector(Yr,o);let _=h*g-p*u;if(_<=0&&u-h>=0&&p-g>=0)return md.subVectors(a,r),o=(u-h)/(u-h+(p-g)),t.copy(r).addScaledVector(md,o);let m=1/(_+f+d);return s=f*m,o=d*m,t.copy(i).addScaledVector(qr,s).addScaledVector(Yr,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},un=class{constructor(e=new R(1/0,1/0,1/0),t=new R(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(kn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(kn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=kn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let a=i.getAttribute("position");if(t===!0&&a!==void 0&&e.isInstancedMesh!==!0)for(let s=0,o=a.count;s<o;s++)e.isMesh===!0?e.getVertexPosition(s,kn):kn.fromBufferAttribute(a,s),kn.applyMatrix4(e.matrixWorld),this.expandByPoint(kn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Ks.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Ks.copy(i.boundingBox)),Ks.applyMatrix4(e.matrixWorld),this.union(Ks)}let r=e.children;for(let a=0,s=r.length;a<s;a++)this.expandByObject(r[a],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,kn),kn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Ha),$s.subVectors(this.max,Ha),Zr.subVectors(e.a,Ha),Jr.subVectors(e.b,Ha),Kr.subVectors(e.c,Ha),Gi.subVectors(Jr,Zr),Hi.subVectors(Kr,Jr),hr.subVectors(Zr,Kr);let t=[0,-Gi.z,Gi.y,0,-Hi.z,Hi.y,0,-hr.z,hr.y,Gi.z,0,-Gi.x,Hi.z,0,-Hi.x,hr.z,0,-hr.x,-Gi.y,Gi.x,0,-Hi.y,Hi.x,0,-hr.y,hr.x,0];return!!fc(t,Zr,Jr,Kr,$s)&&(t=[1,0,0,0,1,0,0,0,1],!!fc(t,Zr,Jr,Kr,$s)&&(Qs.crossVectors(Gi,Hi),t=[Qs.x,Qs.y,Qs.z],fc(t,Zr,Jr,Kr,$s)))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,kn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=.5*this.getSize(kn).length()),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(Mi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Mi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Mi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Mi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Mi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Mi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Mi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Mi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Mi)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Mi=[new R,new R,new R,new R,new R,new R,new R,new R],kn=new R,Ks=new un,Zr=new R,Jr=new R,Kr=new R,Gi=new R,Hi=new R,hr=new R,Ha=new R,$s=new R,Qs=new R,ur=new R;function fc(n,e,t,i,r){for(let a=0,s=n.length-3;a<=s;a+=3){ur.fromArray(n,a);let o=r.x*Math.abs(ur.x)+r.y*Math.abs(ur.y)+r.z*Math.abs(ur.z),c=e.dot(ur),l=t.dot(ur),h=i.dot(ur);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}var qv=ym();function ym(){let n=new ArrayBuffer(4),e=new Float32Array(n),t=new Uint32Array(n),i=new Uint32Array(512),r=new Uint32Array(512);for(let c=0;c<256;++c){let l=c-127;l<-27?(i[c]=0,i[256|c]=32768,r[c]=24,r[256|c]=24):l<-14?(i[c]=1024>>-l-14,i[256|c]=1024>>-l-14|32768,r[c]=-l-1,r[256|c]=-l-1):l<=15?(i[c]=l+15<<10,i[256|c]=l+15<<10|32768,r[c]=13,r[256|c]=13):l<128?(i[c]=31744,i[256|c]=64512,r[c]=24,r[256|c]=24):(i[c]=31744,i[256|c]=64512,r[c]=13,r[256|c]=13)}let a=new Uint32Array(2048),s=new Uint32Array(64),o=new Uint32Array(64);for(let c=1;c<1024;++c){let l=c<<13,h=0;for(;!(8388608&l);)l<<=1,h-=8388608;l&=-8388609,h+=947912704,a[c]=l|h}for(let c=1024;c<2048;++c)a[c]=939524096+(c-1024<<13);for(let c=1;c<31;++c)s[c]=c<<23;s[31]=1199570944,s[32]=2147483648;for(let c=33;c<63;++c)s[c]=2147483648+(c-32<<23);s[63]=3347054592;for(let c=1;c<64;++c)c!==32&&(o[c]=1024);return{floatView:e,uint32View:t,baseTable:i,shiftTable:r,mantissaTable:a,exponentTable:s,offsetTable:o}}var Ut=new R,eo=new le,Mm=0,hn=class extends si{constructor(e,t,i=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Mm++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=Lc,this.updateRanges=[],this.gpuType=In,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let r=0,a=this.itemSize;r<a;r++)this.array[e+r]=t.array[i+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)eo.fromBufferAttribute(this,t),eo.applyMatrix3(e),this.setXY(t,eo.x,eo.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)Ut.fromBufferAttribute(this,t),Ut.applyMatrix3(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)Ut.fromBufferAttribute(this,t),Ut.applyMatrix4(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Ut.fromBufferAttribute(this,t),Ut.applyNormalMatrix(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Ut.fromBufferAttribute(this,t),Ut.transformDirection(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=ta(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=an(i,this.array)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=ta(t,this.array)),t}setX(e,t){return this.normalized&&(t=an(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=ta(t,this.array)),t}setY(e,t){return this.normalized&&(t=an(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=ta(t,this.array)),t}setZ(e,t){return this.normalized&&(t=an(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=ta(t,this.array)),t}setW(e,t){return this.normalized&&(t=an(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=an(t,this.array),i=an(i,this.array)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,r){return e*=this.itemSize,this.normalized&&(t=an(t,this.array),i=an(i,this.array),r=an(r,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this}setXYZW(e,t,i,r,a){return e*=this.itemSize,this.normalized&&(t=an(t,this.array),i=an(i,this.array),r=an(r,this.array),a=an(a,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this.array[e+3]=a,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==Lc&&(e.usage=this.usage),e}dispose(){this.dispatchEvent({type:"dispose"})}};var is=class extends hn{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var rs=class extends hn{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var Le=class extends hn{constructor(e,t,i){super(new Float32Array(e),t,i)}},bm=new un,Va=new R,mc=new R,Pn=class{constructor(e=new R,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):bm.setFromPoints(e).getCenter(i);let r=0;for(let a=0,s=e.length;a<s;a++)r=Math.max(r,i.distanceToSquared(e[a]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Va.subVectors(e,this.center);let t=Va.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),r=.5*(i-this.radius);this.center.addScaledVector(Va,r/i),this.radius+=r}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(mc.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Va.copy(e.center).add(mc)),this.expandByPoint(Va.copy(e.center).sub(mc))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},Sm=0,Cn=new Fe,gc=new qt,$r=new R,_n=new un,Wa=new un,Vt=new R,ht=class n extends si{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Sm++}),this.uuid=Rr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new((function(t){for(let i=t.length-1;i>=0;--i)if(t[i]>=65535)return!0;return!1})(e)?rs:is)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let a=new Ve().getNormalMatrix(e);i.applyNormalMatrix(a),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Cn.makeRotationFromQuaternion(e),this.applyMatrix4(Cn),this}rotateX(e){return Cn.makeRotationX(e),this.applyMatrix4(Cn),this}rotateY(e){return Cn.makeRotationY(e),this.applyMatrix4(Cn),this}rotateZ(e){return Cn.makeRotationZ(e),this.applyMatrix4(Cn),this}translate(e,t,i){return Cn.makeTranslation(e,t,i),this.applyMatrix4(Cn),this}scale(e,t,i){return Cn.makeScale(e,t,i),this.applyMatrix4(Cn),this}lookAt(e){return gc.lookAt(e),gc.updateMatrix(),this.applyMatrix4(gc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter($r).negate(),this.translate($r.x,$r.y,$r.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let r=0,a=e.length;r<a;r++){let s=e[r];i.push(s.x,s.y,s.z||0)}this.setAttribute("position",new Le(i,3))}else{let i=Math.min(e.length,t.count);for(let r=0;r<i;r++){let a=e[r];t.setXYZ(r,a.x,a.y,a.z||0)}e.length>t.count&&De("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new un);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)return Ne("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),void this.boundingBox.set(new R(-1/0,-1/0,-1/0),new R(1/0,1/0,1/0));if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,r=t.length;i<r;i++){let a=t[i];_n.setFromBufferAttribute(a),this.morphTargetsRelative?(Vt.addVectors(this.boundingBox.min,_n.min),this.boundingBox.expandByPoint(Vt),Vt.addVectors(this.boundingBox.max,_n.max),this.boundingBox.expandByPoint(Vt)):(this.boundingBox.expandByPoint(_n.min),this.boundingBox.expandByPoint(_n.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ne('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Pn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)return Ne("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),void this.boundingSphere.set(new R,1/0);if(e){let i=this.boundingSphere.center;if(_n.setFromBufferAttribute(e),t)for(let a=0,s=t.length;a<s;a++){let o=t[a];Wa.setFromBufferAttribute(o),this.morphTargetsRelative?(Vt.addVectors(_n.min,Wa.min),_n.expandByPoint(Vt),Vt.addVectors(_n.max,Wa.max),_n.expandByPoint(Vt)):(_n.expandByPoint(Wa.min),_n.expandByPoint(Wa.max))}_n.getCenter(i);let r=0;for(let a=0,s=e.count;a<s;a++)Vt.fromBufferAttribute(e,a),r=Math.max(r,i.distanceToSquared(Vt));if(t)for(let a=0,s=t.length;a<s;a++){let o=t[a],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)Vt.fromBufferAttribute(o,l),c&&($r.fromBufferAttribute(e,l),Vt.add($r)),r=Math.max(r,i.distanceToSquared(Vt))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Ne('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0)return void Ne("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");let i=t.position,r=t.normal,a=t.uv,s=this.getAttribute("tangent");s!==void 0&&s.count===i.count||(s=new hn(new Float32Array(4*i.count),4),this.setAttribute("tangent",s));let o=[],c=[];for(let U=0;U<i.count;U++)o[U]=new R,c[U]=new R;let l=new R,h=new R,u=new R,d=new le,p=new le,g=new le,f=new R,_=new R;function m(U,N,w){l.fromBufferAttribute(i,U),h.fromBufferAttribute(i,N),u.fromBufferAttribute(i,w),d.fromBufferAttribute(a,U),p.fromBufferAttribute(a,N),g.fromBufferAttribute(a,w),h.sub(l),u.sub(l),p.sub(d),g.sub(d);let D=1/(p.x*g.y-g.x*p.y);isFinite(D)&&(f.copy(h).multiplyScalar(g.y).addScaledVector(u,-p.y).multiplyScalar(D),_.copy(u).multiplyScalar(p.x).addScaledVector(h,-g.x).multiplyScalar(D),o[U].add(f),o[N].add(f),o[w].add(f),c[U].add(_),c[N].add(_),c[w].add(_))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let U=0,N=v.length;U<N;++U){let w=v[U],D=w.start;for(let F=D,H=D+w.count;F<H;F+=3)m(e.getX(F+0),e.getX(F+1),e.getX(F+2))}let x=new R,y=new R,S=new R,M=new R;function C(U){S.fromBufferAttribute(r,U),M.copy(S);let N=o[U];x.copy(N),x.sub(S.multiplyScalar(S.dot(N))).normalize(),y.crossVectors(M,N);let w=y.dot(c[U])<0?-1:1;s.setXYZW(U,x.x,x.y,x.z,w)}for(let U=0,N=v.length;U<N;++U){let w=v[U],D=w.start;for(let F=D,H=D+w.count;F<H;F+=3)C(e.getX(F+0)),C(e.getX(F+1)),C(e.getX(F+2))}this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==t.count)i=new hn(new Float32Array(3*t.count),3),this.setAttribute("normal",i);else for(let d=0,p=i.count;d<p;d++)i.setXYZ(d,0,0,0);let r=new R,a=new R,s=new R,o=new R,c=new R,l=new R,h=new R,u=new R;if(e)for(let d=0,p=e.count;d<p;d+=3){let g=e.getX(d+0),f=e.getX(d+1),_=e.getX(d+2);r.fromBufferAttribute(t,g),a.fromBufferAttribute(t,f),s.fromBufferAttribute(t,_),h.subVectors(s,a),u.subVectors(r,a),h.cross(u),o.fromBufferAttribute(i,g),c.fromBufferAttribute(i,f),l.fromBufferAttribute(i,_),o.add(h),c.add(h),l.add(h),i.setXYZ(g,o.x,o.y,o.z),i.setXYZ(f,c.x,c.y,c.z),i.setXYZ(_,l.x,l.y,l.z)}else for(let d=0,p=t.count;d<p;d+=3)r.fromBufferAttribute(t,d+0),a.fromBufferAttribute(t,d+1),s.fromBufferAttribute(t,d+2),h.subVectors(s,a),u.subVectors(r,a),h.cross(u),i.setXYZ(d+0,h.x,h.y,h.z),i.setXYZ(d+1,h.x,h.y,h.z),i.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)Vt.fromBufferAttribute(e,t),Vt.normalize(),e.setXYZ(t,Vt.x,Vt.y,Vt.z)}toNonIndexed(){function e(o,c){let l=o.array,h=o.itemSize,u=o.normalized,d=new l.constructor(c.length*h),p=0,g=0;for(let f=0,_=c.length;f<_;f++){p=o.isInterleavedBufferAttribute?c[f]*o.data.stride+o.offset:c[f]*h;for(let m=0;m<h;m++)d[g++]=l[p++]}return new hn(d,h,u)}if(this.index===null)return De("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new n,i=this.index.array,r=this.attributes;for(let o in r){let c=e(r[o],i);t.setAttribute(o,c)}let a=this.morphAttributes;for(let o in a){let c=[],l=a[o];for(let h=0,u=l.length;h<u;h++){let d=e(l[h],i);c.push(d)}t.morphAttributes[o]=c}t.morphTargetsRelative=this.morphTargetsRelative;let s=this.groups;for(let o=0,c=s.length;o<c;o++){let l=s[o];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(e[l]=c[l]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let c in i){let l=i[c];e.data.attributes[c]=l.toJSON(e.data)}let r={},a=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,d=l.length;u<d;u++){let p=l[u];h.push(p.toJSON(e.data))}h.length>0&&(r[c]=h,a=!0)}a&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let s=this.groups;s.length>0&&(e.data.groups=JSON.parse(JSON.stringify(s)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone());let r=e.attributes;for(let l in r){let h=r[l];this.setAttribute(l,h.clone(t))}let a=e.morphAttributes;for(let l in a){let h=[],u=a[l];for(let d=0,p=u.length;d<p;d++)h.push(u[d].clone(t));this.morphAttributes[l]=h}this.morphTargetsRelative=e.morphTargetsRelative;let s=e.groups;for(let l=0,h=s.length;l<h;l++){let u=s[l];this.addGroup(u.start,u.count,u.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Yv=new R;var Tm=0,wi=class extends si{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Tm++}),this.uuid=Rr(),this.name="",this.type="Material",this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new ye(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=fr,this.stencilZFail=fr,this.stencilZPass=fr,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let i=e[t];if(i===void 0){De(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r!==void 0?r&&r.isColor?r.set(i):r&&r.isVector2&&i&&i.isVector2||r&&r.isEuler&&i&&i.isEuler||r&&r.isVector3&&i&&i.isVector3?r.copy(i):this[t]=i:De(`Material: '${t}' is not a property of THREE.${this.type}.`)}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};function r(a){let s=[];for(let o in a){let c=a[o];delete c.metadata,s.push(c)}return s}if(i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==1&&(i.blending=this.blending),this.side!==0&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==204&&(i.blendSrc=this.blendSrc),this.blendDst!==205&&(i.blendDst=this.blendDst),this.blendEquation!==100&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==3&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==519&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==fr&&(i.stencilFail=this.stencilFail),this.stencilZFail!==fr&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==fr&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.allowOverride===!1&&(i.allowOverride=!1),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData),t){let a=r(e.textures),s=r(e.images);a.length>0&&(i.textures=a),s.length>0&&(i.images=s)}return i}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new ye().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessRange=e.iridescenceThicknessRange),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let i=e.normalScale;Array.isArray(i)===!1&&(i=[i,i]),this.normalScale=new le().fromArray(i)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new le().fromArray(e.clearcoatNormalScale)),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,i=null;if(t!==null){let r=t.length;i=new Array(r);for(let a=0;a!==r;++a)i[a]=t[a].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}};var Zv=new R,Jv=new R,Kv=new R,$v=new le,Qv=new le,e_=new Fe,t_=new R,n_=new R,i_=new R,r_=new le,a_=new le,s_=new le;var o_=new R,l_=new R;var bi=new R,vc=new R,to=new R,Vi=new R,_c=new R,no=new R,xc=new R,Zi=class{constructor(e=new R,t=new R(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,bi)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=bi.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(bi.copy(this.origin).addScaledVector(this.direction,t),bi.distanceToSquared(e))}distanceSqToSegment(e,t,i,r){vc.copy(e).add(t).multiplyScalar(.5),to.copy(t).sub(e).normalize(),Vi.copy(this.origin).sub(vc);let a=.5*e.distanceTo(t),s=-this.direction.dot(to),o=Vi.dot(this.direction),c=-Vi.dot(to),l=Vi.lengthSq(),h=Math.abs(1-s*s),u,d,p,g;if(h>0)if(u=s*c-o,d=s*o-c,g=a*h,u>=0)if(d>=-g)if(d<=g){let f=1/h;u*=f,d*=f,p=u*(u+s*d+2*o)+d*(s*u+d+2*c)+l}else d=a,u=Math.max(0,-(s*d+o)),p=-u*u+d*(d+2*c)+l;else d=-a,u=Math.max(0,-(s*d+o)),p=-u*u+d*(d+2*c)+l;else d<=-g?(u=Math.max(0,-(-s*a+o)),d=u>0?-a:Math.min(Math.max(-a,-c),a),p=-u*u+d*(d+2*c)+l):d<=g?(u=0,d=Math.min(Math.max(-a,-c),a),p=d*(d+2*c)+l):(u=Math.max(0,-(s*a+o)),d=u>0?a:Math.min(Math.max(-a,-c),a),p=-u*u+d*(d+2*c)+l);else d=s>0?-a:a,u=Math.max(0,-(s*d+o)),p=-u*u+d*(d+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(vc).addScaledVector(to,d),p}intersectSphere(e,t){bi.subVectors(e.center,this.origin);let i=bi.dot(this.direction),r=bi.dot(bi)-i*i,a=e.radius*e.radius;if(r>a)return null;let s=Math.sqrt(a-r),o=i-s,c=i+s;return c<0?null:o<0?this.at(c,t):this.at(o,t)}intersectsSphere(e){return!(e.radius<0)&&this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){let i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0?!0:e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,r,a,s,o,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return l>=0?(i=(e.min.x-d.x)*l,r=(e.max.x-d.x)*l):(i=(e.max.x-d.x)*l,r=(e.min.x-d.x)*l),h>=0?(a=(e.min.y-d.y)*h,s=(e.max.y-d.y)*h):(a=(e.max.y-d.y)*h,s=(e.min.y-d.y)*h),i>s||a>r?null:((a>i||isNaN(i))&&(i=a),(s<r||isNaN(r))&&(r=s),u>=0?(o=(e.min.z-d.z)*u,c=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,c=(e.min.z-d.z)*u),i>c||o>r?null:((o>i||i!=i)&&(i=o),(c<r||r!=r)&&(r=c),r<0?null:this.at(i>=0?i:r,t)))}intersectsBox(e){return this.intersectBox(e,bi)!==null}intersectTriangle(e,t,i,r,a){_c.subVectors(t,e),no.subVectors(i,e),xc.crossVectors(_c,no);let s,o=this.direction.dot(xc);if(o>0){if(r)return null;s=1}else{if(!(o<0))return null;s=-1,o=-o}Vi.subVectors(this.origin,e);let c=s*this.direction.dot(no.crossVectors(Vi,no));if(c<0)return null;let l=s*this.direction.dot(_c.cross(Vi));if(l<0||c+l>o)return null;let h=-s*Vi.dot(xc);return h<0?null:this.at(h/o,a)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Yt=class extends wi{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new ye(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Gn,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},gd=new Fe,dr=new Zi,io=new Pn,vd=new R,ro=new R,ao=new R,so=new R,yc=new R,oo=new R,_d=new R,lo=new R,Et=class extends qt{constructor(e=new ht,t=new Yt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let i=e[t[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){let s=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[s]=r}}}}getVertexPosition(e,t){let i=this.geometry,r=i.attributes.position,a=i.morphAttributes.position,s=i.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(a&&o){oo.set(0,0,0);for(let c=0,l=a.length;c<l;c++){let h=o[c],u=a[c];h!==0&&(yc.fromBufferAttribute(u,e),s?oo.addScaledVector(yc,h):oo.addScaledVector(yc.sub(t),h))}t.add(oo)}return t}raycast(e,t){let i=this.geometry,r=this.material,a=this.matrixWorld;if(r!==void 0){if(i.boundingSphere===null&&i.computeBoundingSphere(),io.copy(i.boundingSphere),io.applyMatrix4(a),dr.copy(e.ray).recast(e.near),io.containsPoint(dr.origin)===!1&&(dr.intersectSphere(io,vd)===null||dr.origin.distanceToSquared(vd)>(e.far-e.near)**2))return;gd.copy(a).invert(),dr.copy(e.ray).applyMatrix4(gd),i.boundingBox!==null&&dr.intersectsBox(i.boundingBox)===!1||this._computeIntersections(e,t,dr)}}_computeIntersections(e,t,i){let r,a=this.geometry,s=this.material,o=a.index,c=a.attributes.position,l=a.attributes.uv,h=a.attributes.uv1,u=a.attributes.normal,d=a.groups,p=a.drawRange;if(o!==null)if(Array.isArray(s))for(let g=0,f=d.length;g<f;g++){let _=d[g],m=s[_.materialIndex];for(let v=Math.max(_.start,p.start),x=Math.min(o.count,Math.min(_.start+_.count,p.start+p.count));v<x;v+=3)r=co(this,m,e,i,l,h,u,o.getX(v),o.getX(v+1),o.getX(v+2)),r&&(r.faceIndex=Math.floor(v/3),r.face.materialIndex=_.materialIndex,t.push(r))}else for(let g=Math.max(0,p.start),f=Math.min(o.count,p.start+p.count);g<f;g+=3)r=co(this,s,e,i,l,h,u,o.getX(g),o.getX(g+1),o.getX(g+2)),r&&(r.faceIndex=Math.floor(g/3),t.push(r));else if(c!==void 0)if(Array.isArray(s))for(let g=0,f=d.length;g<f;g++){let _=d[g],m=s[_.materialIndex];for(let v=Math.max(_.start,p.start),x=Math.min(c.count,Math.min(_.start+_.count,p.start+p.count));v<x;v+=3)r=co(this,m,e,i,l,h,u,v,v+1,v+2),r&&(r.faceIndex=Math.floor(v/3),r.face.materialIndex=_.materialIndex,t.push(r))}else for(let g=Math.max(0,p.start),f=Math.min(c.count,p.start+p.count);g<f;g+=3)r=co(this,s,e,i,l,h,u,g,g+1,g+2),r&&(r.faceIndex=Math.floor(g/3),t.push(r))}};function co(n,e,t,i,r,a,s,o,c,l){n.getVertexPosition(o,ro),n.getVertexPosition(c,ao),n.getVertexPosition(l,so);let h=(function(u,d,p,g,f,_,m,v){let x;if(x=d.side===1?g.intersectTriangle(m,_,f,!0,v):g.intersectTriangle(f,_,m,d.side===0,v),x===null)return null;lo.copy(v),lo.applyMatrix4(u.matrixWorld);let y=p.ray.origin.distanceTo(lo);return y<p.near||y>p.far?null:{distance:y,point:lo.clone(),object:u}})(n,e,t,i,ro,ao,so,_d);if(h){let u=new R;Si.getBarycoord(_d,ro,ao,so,u),r&&(h.uv=Si.getInterpolatedAttribute(r,o,c,l,u,new le)),a&&(h.uv1=Si.getInterpolatedAttribute(a,o,c,l,u,new le)),s&&(h.normal=Si.getInterpolatedAttribute(s,o,c,l,u,new R),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let d={a:o,b:c,c:l,normal:new R,materialIndex:0};Si.getNormal(ro,ao,so,d.normal),h.face=d,h.barycoord=u}return h}var c_=new ut,h_=new ut,u_=new ut,d_=new ut,p_=new Fe,f_=new R,m_=new Pn,g_=new Fe,v_=new Zi;var Hn=class extends cn{constructor(e=null,t=1,i=1,r,a,s,o,c,l=1003,h=1003,u,d){super(null,s,o,c,l,h,r,a,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},__=new Fe,x_=new Fe;var as=class extends hn{constructor(e,t,i,r=1){super(e,t,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Qr=new Fe,xd=new Fe,ho=[],yd=new un,Em=new Fe,Xa=new Et,ja=new Pn,oi=class extends Et{constructor(e,t,i){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new as(new Float32Array(16*i),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let r=0;r<i;r++)this.setMatrixAt(r,Em)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new un),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,Qr),yd.copy(e.boundingBox).applyMatrix4(Qr),this.boundingBox.union(yd)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new Pn),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,Qr),ja.copy(e.boundingSphere).applyMatrix4(Qr),this.boundingSphere.union(ja)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,3*e)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,16*e)}getMorphAt(e,t){let i=t.morphTargetInfluences,r=this.morphTexture.source.data.data,a=e*(i.length+1)+1;for(let s=0;s<i.length;s++)i[s]=r[a+s]}raycast(e,t){let i=this.matrixWorld,r=this.count;if(Xa.geometry=this.geometry,Xa.material=this.material,Xa.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ja.copy(this.boundingSphere),ja.applyMatrix4(i),e.ray.intersectsSphere(ja)!==!1))for(let a=0;a<r;a++){this.getMatrixAt(a,Qr),xd.multiplyMatrices(i,Qr),Xa.matrixWorld=xd,Xa.raycast(e,ho);for(let s=0,o=ho.length;s<o;s++){let c=ho[s];c.instanceId=a,c.object=this,t.push(c)}ho.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new as(new Float32Array(3*this.instanceMatrix.count).fill(1),3)),t.toArray(this.instanceColor.array,3*e),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,16*e),this}setMorphAt(e,t){let i=t.morphTargetInfluences,r=i.length+1;this.morphTexture===null&&(this.morphTexture=new Hn(new Float32Array(r*this.count),r,this.count,Ma,In));let a=this.morphTexture.source.data.data,s=0;for(let l=0;l<i.length;l++)s+=i[l];let o=this.geometry.morphTargetsRelative?1:1-s,c=r*e;return a[c]=o,a.set(i,c+1),this}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},Mc=new R,wm=new R,Am=new Ve,ri=class{constructor(e=new R(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,r){return this.normal.set(e,t,i),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){let r=Mc.subVectors(i,t).cross(wm.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,i=!0){let r=e.delta(Mc),a=this.normal.dot(r);if(a===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let s=-(e.start.dot(this.normal)+this.constant)/a;return i===!0&&(s<0||s>1)?null:t.copy(e.start).addScaledVector(r,s)}intersectsLine(e){let t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let i=t||Am.getNormalMatrix(e),r=this.coplanarPoint(Mc).applyMatrix4(e),a=this.normal.applyMatrix3(i).normalize();return this.constant=-r.dot(a),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}},pr=new Pn,Cm=new le(.5,.5),uo=new R,Ai=class{constructor(e=new ri,t=new ri,i=new ri,r=new ri,a=new ri,s=new ri){this.planes=[e,t,i,r,a,s]}set(e,t,i,r,a,s){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(i),o[3].copy(r),o[4].copy(a),o[5].copy(s),this}copy(e){let t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=2e3,i=!1){let r=this.planes,a=e.elements,s=a[0],o=a[1],c=a[2],l=a[3],h=a[4],u=a[5],d=a[6],p=a[7],g=a[8],f=a[9],_=a[10],m=a[11],v=a[12],x=a[13],y=a[14],S=a[15];if(r[0].setComponents(l-s,p-h,m-g,S-v).normalize(),r[1].setComponents(l+s,p+h,m+g,S+v).normalize(),r[2].setComponents(l+o,p+u,m+f,S+x).normalize(),r[3].setComponents(l-o,p-u,m-f,S-x).normalize(),i)r[4].setComponents(c,d,_,y).normalize(),r[5].setComponents(l-c,p-d,m-_,S-y).normalize();else if(r[4].setComponents(l-c,p-d,m-_,S-y).normalize(),t===Ei)r[5].setComponents(l+c,p+d,m+_,S+y).normalize();else{if(t!==ra)throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);r[5].setComponents(c,d,_,y).normalize()}return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),pr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),pr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(pr)}intersectsSprite(e){pr.center.set(0,0,0);let t=Cm.distanceTo(e.center);return pr.radius=.7071067811865476+t,pr.applyMatrix4(e.matrixWorld),this.intersectsSphere(pr)}intersectsSphere(e){let t=this.planes,i=e.center,r=-e.radius;for(let a=0;a<6;a++)if(t[a].distanceToPoint(i)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let i=0;i<6;i++){let r=t[i];if(uo.x=r.normal.x>0?e.max.x:e.min.x,uo.y=r.normal.y>0?e.max.y:e.min.y,uo.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(uo)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Md=new Fe,Ro=class n{constructor(){this.coordinateSystem=Ei,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,i=this._frustums;for(let r=0;r<t.length;r++){let a=t[r];Md.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse),i[r]===void 0&&(i[r]=new Ai),i[r].setFromProjectionMatrix(Md,a.coordinateSystem,a.reversedDepth)}return this._count=t.length,this}intersectsObject(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,i=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new Ai),t[r].copy(i[r]);return this._count=e._count,this}clone(){return new n().copy(this)}};var Nc=class{constructor(){this.index=0,this.pool=[],this.list=[]}push(e,t,i,r){let a=this.pool,s=this.list;this.index>=a.length&&a.push({start:-1,count:-1,z:-1,index:-1});let o=a[this.index];s.push(o),this.index++,o.start=e,o.count=t,o.z=i,o.index=r}reset(){this.list.length=0,this.index=0}},y_=new Fe,M_=new ye(1,1,1),b_=new Ai,S_=new Ro,T_=new un,E_=new Pn,w_=new R,A_=new R,C_=new R,R_=new Nc,P_=new Et;var I_=new R,L_=new R,D_=new Fe,N_=new Zi,U_=new Pn,F_=new R,O_=new R;var B_=new R,z_=new R;var ha=class extends wi{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new ye(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},bd=new Fe,Uc=new Zi,po=new Pn,fo=new R,ss=class extends qt{constructor(e=new ht,t=new ha){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}raycast(e,t){let i=this.geometry,r=this.matrixWorld,a=e.params.Points.threshold,s=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),po.copy(i.boundingSphere),po.applyMatrix4(r),po.radius+=a,e.ray.intersectsSphere(po)===!1)return;bd.copy(r).invert(),Uc.copy(e.ray).applyMatrix4(bd);let o=a/((this.scale.x+this.scale.y+this.scale.z)/3),c=o*o,l=i.index,h=i.attributes.position;if(l!==null)for(let u=Math.max(0,s.start),d=Math.min(l.count,s.start+s.count);u<d;u++){let p=l.getX(u);fo.fromBufferAttribute(h,p),Sd(fo,p,c,r,e,t,this)}else for(let u=Math.max(0,s.start),d=Math.min(h.count,s.start+s.count);u<d;u++)fo.fromBufferAttribute(h,u),Sd(fo,u,c,r,e,t,this)}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let i=e[t[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){let s=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[s]=r}}}}};function Sd(n,e,t,i,r,a,s){let o=Uc.distanceSqToPoint(n);if(o<t){let c=new R;Uc.closestPointToPoint(n,c),c.applyMatrix4(i);let l=r.ray.origin.distanceTo(c);if(l<r.near||l>r.far)return;a.push({distance:l,distanceToRay:Math.sqrt(o),point:c,index:e,face:null,faceIndex:null,barycoord:null,object:s})}}var os=class extends cn{constructor(e=[],t=301,i,r,a,s,o,c,l,h){super(e,t,i,r,a,s,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}};var Ci=class extends cn{constructor(e,t,i=1014,r,a,s,o=1003,c=1003,l,h=1026,u=1){if(h!==tr&&h!==1027)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");super({width:e,height:t,depth:u},r,a,s,o,c,h,i,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new oa(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}},Po=class extends Ci{constructor(e,t=1014,i=301,r,a,s=1003,o=1003,c,l=1026){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,i,r,a,s,o,c,l),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},ls=class extends cn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},vr=class n extends ht{constructor(e=1,t=1,i=1,r=1,a=1,s=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:r,heightSegments:a,depthSegments:s};let o=this;r=Math.floor(r),a=Math.floor(a),s=Math.floor(s);let c=[],l=[],h=[],u=[],d=0,p=0;function g(f,_,m,v,x,y,S,M,C,U,N){let w=y/C,D=S/U,F=y/2,H=S/2,k=M/2,V=C+1,q=U+1,Z=0,se=0,me=new R;for(let Ee=0;Ee<q;Ee++){let _e=Ee*D-H;for(let $=0;$<V;$++){let G=$*w-F;me[f]=G*v,me[_]=_e*x,me[m]=k,l.push(me.x,me.y,me.z),me[f]=0,me[_]=0,me[m]=M>0?1:-1,h.push(me.x,me.y,me.z),u.push($/C),u.push(1-Ee/U),Z+=1}}for(let Ee=0;Ee<U;Ee++)for(let _e=0;_e<C;_e++){let $=d+_e+V*Ee,G=d+_e+V*(Ee+1),Q=d+(_e+1)+V*(Ee+1),re=d+(_e+1)+V*Ee;c.push($,G,re),c.push(G,Q,re),se+=6}o.addGroup(p,se,N),p+=se,d+=Z}g("z","y","x",-1,-1,i,t,e,s,a,0),g("z","y","x",1,-1,i,t,-e,s,a,1),g("x","z","y",1,1,e,i,t,r,s,2),g("x","z","y",1,-1,e,i,-t,r,s,3),g("x","y","z",1,-1,e,t,i,r,a,4),g("x","y","z",-1,-1,e,t,-i,r,a,5),this.setIndex(c),this.setAttribute("position",new Le(l,3)),this.setAttribute("normal",new Le(h,3)),this.setAttribute("uv",new Le(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},Ri=class n extends ht{constructor(e=1,t=1,i=4,r=8,a=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:i,radialSegments:r,heightSegments:a},t=Math.max(0,t),i=Math.max(1,Math.floor(i)),r=Math.max(3,Math.floor(r)),a=Math.max(1,Math.floor(a));let s=[],o=[],c=[],l=[],h=t/2,u=Math.PI/2*e,d=t,p=2*u+d,g=2*i+a,f=r+1,_=new R,m=new R;for(let v=0;v<=g;v++){let x=0,y=0,S=0,M=0;if(v<=i){let N=v/i,w=N*Math.PI/2;y=-h-e*Math.cos(w),S=e*Math.sin(w),M=-e*Math.cos(w),x=N*u}else if(v<=i+a){let N=(v-i)/a;y=N*t-h,S=e,M=0,x=u+N*d}else{let N=(v-i-a)/i,w=N*Math.PI/2;y=h+e*Math.sin(w),S=e*Math.cos(w),M=e*Math.sin(w),x=u+d+N*u}let C=Math.max(0,Math.min(1,x/p)),U=0;v===0?U=.5/r:v===g&&(U=-.5/r);for(let N=0;N<=r;N++){let w=N/r,D=w*Math.PI*2,F=Math.sin(D),H=Math.cos(D);m.x=-S*H,m.y=y,m.z=S*F,o.push(m.x,m.y,m.z),_.set(-S*H,M,S*F),_.normalize(),c.push(_.x,_.y,_.z),l.push(w+U,C)}if(v>0){let N=(v-1)*f;for(let w=0;w<r;w++){let D=N+w,F=N+w+1,H=v*f+w,k=v*f+w+1;s.push(D,F,H),s.push(F,k,H)}}}this.setIndex(s),this.setAttribute("position",new Le(o,3)),this.setAttribute("normal",new Le(c,3)),this.setAttribute("uv",new Le(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},Io=class n extends ht{constructor(e=1,t=32,i=0,r=2*Math.PI){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:i,thetaLength:r},t=Math.max(3,t);let a=[],s=[],o=[],c=[],l=new R,h=new le;s.push(0,0,0),o.push(0,0,1),c.push(.5,.5);for(let u=0,d=3;u<=t;u++,d+=3){let p=i+u/t*r;l.x=e*Math.cos(p),l.y=e*Math.sin(p),s.push(l.x,l.y,l.z),o.push(0,0,1),h.x=(s[d]/e+1)/2,h.y=(s[d+1]/e+1)/2,c.push(h.x,h.y)}for(let u=1;u<=t;u++)a.push(u,u+1,0);this.setIndex(a),this.setAttribute("position",new Le(s,3)),this.setAttribute("normal",new Le(o,3)),this.setAttribute("uv",new Le(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Bt=class n extends ht{constructor(e=1,t=1,i=1,r=32,a=1,s=!1,o=0,c=2*Math.PI){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:r,heightSegments:a,openEnded:s,thetaStart:o,thetaLength:c};let l=this;r=Math.floor(r),a=Math.floor(a);let h=[],u=[],d=[],p=[],g=0,f=[],_=i/2,m=0;function v(x){let y=g,S=new le,M=new R,C=0,U=x===!0?e:t,N=x===!0?1:-1;for(let D=1;D<=r;D++)u.push(0,_*N,0),d.push(0,N,0),p.push(.5,.5),g++;let w=g;for(let D=0;D<=r;D++){let F=D/r*c+o,H=Math.cos(F),k=Math.sin(F);M.x=U*k,M.y=_*N,M.z=U*H,u.push(M.x,M.y,M.z),d.push(0,N,0),S.x=.5*H+.5,S.y=.5*k*N+.5,p.push(S.x,S.y),g++}for(let D=0;D<r;D++){let F=y+D,H=w+D;x===!0?h.push(H,H+1,F):h.push(H+1,H,F),C+=3}l.addGroup(m,C,x===!0?1:2),m+=C}(function(){let x=new R,y=new R,S=0,M=(t-e)/i;for(let C=0;C<=a;C++){let U=[],N=C/a,w=N*(t-e)+e;for(let D=0;D<=r;D++){let F=D/r,H=F*c+o,k=Math.sin(H),V=Math.cos(H);y.x=w*k,y.y=-N*i+_,y.z=w*V,u.push(y.x,y.y,y.z),x.set(k,M,V).normalize(),d.push(x.x,x.y,x.z),p.push(F,1-N),U.push(g++)}f.push(U)}for(let C=0;C<r;C++)for(let U=0;U<a;U++){let N=f[U][C],w=f[U+1][C],D=f[U+1][C+1],F=f[U][C+1];(e>0||U!==0)&&(h.push(N,w,F),S+=3),(t>0||U!==a-1)&&(h.push(w,D,F),S+=3)}l.addGroup(m,S,0),m+=S})(),s===!1&&(e>0&&v(!0),t>0&&v(!1)),this.setIndex(h),this.setAttribute("position",new Le(u,3)),this.setAttribute("normal",new Le(d,3)),this.setAttribute("uv",new Le(p,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Mn=class n extends Bt{constructor(e=1,t=1,i=32,r=1,a=!1,s=0,o=2*Math.PI){super(0,e,t,i,r,a,s,o),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:i,heightSegments:r,openEnded:a,thetaStart:s,thetaLength:o}}static fromJSON(e){return new n(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Ji=class n extends ht{constructor(e=[],t=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:i,detail:r};let a=[],s=[];function o(p,g,f,_){let m=_+1,v=[];for(let x=0;x<=m;x++){v[x]=[];let y=p.clone().lerp(f,x/m),S=g.clone().lerp(f,x/m),M=m-x;for(let C=0;C<=M;C++)v[x][C]=C===0&&x===m?y:y.clone().lerp(S,C/M)}for(let x=0;x<m;x++)for(let y=0;y<2*(m-x)-1;y++){let S=Math.floor(y/2);y%2==0?(c(v[x][S+1]),c(v[x+1][S]),c(v[x][S])):(c(v[x][S+1]),c(v[x+1][S+1]),c(v[x+1][S]))}}function c(p){a.push(p.x,p.y,p.z)}function l(p,g){let f=3*p;g.x=e[f+0],g.y=e[f+1],g.z=e[f+2]}function h(p,g,f,_){_<0&&p.x===1&&(s[g]=p.x-1),f.x===0&&f.z===0&&(s[g]=_/2/Math.PI+.5)}function u(p){return Math.atan2(p.z,-p.x)}function d(p){return Math.atan2(-p.y,Math.sqrt(p.x*p.x+p.z*p.z))}(function(p){let g=new R,f=new R,_=new R;for(let m=0;m<t.length;m+=3)l(t[m+0],g),l(t[m+1],f),l(t[m+2],_),o(g,f,_,p)})(r),(function(p){let g=new R;for(let f=0;f<a.length;f+=3)g.x=a[f+0],g.y=a[f+1],g.z=a[f+2],g.normalize().multiplyScalar(p),a[f+0]=g.x,a[f+1]=g.y,a[f+2]=g.z})(i),(function(){let p=new R;for(let g=0;g<a.length;g+=3){p.x=a[g+0],p.y=a[g+1],p.z=a[g+2];let f=u(p)/2/Math.PI+.5,_=d(p)/Math.PI+.5;s.push(f,1-_)}(function(){let g=new R,f=new R,_=new R,m=new R,v=new le,x=new le,y=new le;for(let S=0,M=0;S<a.length;S+=9,M+=6){g.set(a[S+0],a[S+1],a[S+2]),f.set(a[S+3],a[S+4],a[S+5]),_.set(a[S+6],a[S+7],a[S+8]),v.set(s[M+0],s[M+1]),x.set(s[M+2],s[M+3]),y.set(s[M+4],s[M+5]),m.copy(g).add(f).add(_).divideScalar(3);let C=u(m);h(v,M+0,g,C),h(x,M+2,f,C),h(y,M+4,_,C)}})(),(function(){for(let g=0;g<s.length;g+=6){let f=s[g+0],_=s[g+2],m=s[g+4],v=Math.max(f,_,m),x=Math.min(f,_,m);v>.9&&x<.1&&(f<.2&&(s[g+0]+=1),_<.2&&(s[g+2]+=1),m<.2&&(s[g+4]+=1))}})()})(),this.setAttribute("position",new Le(a,3)),this.setAttribute("normal",new Le(a.slice(),3)),this.setAttribute("uv",new Le(s,2)),r===0?this.computeVertexNormals():this.normalizeNormals()}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.vertices,e.indices,e.radius,e.detail)}},Ki=class n extends Ji{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2,r=1/i;super([-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-r,-i,0,-r,i,0,r,-i,0,r,i,-r,-i,0,-r,i,0,r,-i,0,r,i,0,-i,0,-r,i,0,-r,-i,0,r,i,0,r],[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9],e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},mo=new R,go=new R,bc=new R,vo=new Si,Lo=class extends ht{constructor(e=null,t=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:e,thresholdAngle:t},e!==null){let r=Math.pow(10,4),a=Math.cos(na*t),s=e.getIndex(),o=e.getAttribute("position"),c=s?s.count:o.count,l=[0,0,0],h=["a","b","c"],u=new Array(3),d={},p=[];for(let g=0;g<c;g+=3){s?(l[0]=s.getX(g),l[1]=s.getX(g+1),l[2]=s.getX(g+2)):(l[0]=g,l[1]=g+1,l[2]=g+2);let{a:f,b:_,c:m}=vo;if(f.fromBufferAttribute(o,l[0]),_.fromBufferAttribute(o,l[1]),m.fromBufferAttribute(o,l[2]),vo.getNormal(bc),u[0]=`${Math.round(f.x*r)},${Math.round(f.y*r)},${Math.round(f.z*r)}`,u[1]=`${Math.round(_.x*r)},${Math.round(_.y*r)},${Math.round(_.z*r)}`,u[2]=`${Math.round(m.x*r)},${Math.round(m.y*r)},${Math.round(m.z*r)}`,u[0]!==u[1]&&u[1]!==u[2]&&u[2]!==u[0])for(let v=0;v<3;v++){let x=(v+1)%3,y=u[v],S=u[x],M=vo[h[v]],C=vo[h[x]],U=`${y}_${S}`,N=`${S}_${y}`;N in d&&d[N]?(bc.dot(d[N].normal)<=a&&(p.push(M.x,M.y,M.z),p.push(C.x,C.y,C.z)),d[N]=null):U in d||(d[U]={index0:l[v],index1:l[x],normal:bc.clone()})}}for(let g in d)if(d[g]){let{index0:f,index1:_}=d[g];mo.fromBufferAttribute(o,f),go.fromBufferAttribute(o,_),p.push(mo.x,mo.y,mo.z),p.push(go.x,go.y,go.z)}this.setAttribute("position",new Le(p,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}},bn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){De("Curve: .getPoint() not implemented.")}getPointAt(e,t){let i=this.getUtoTmapping(e);return this.getPoint(i,t)}getPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return t}getSpacedPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPointAt(i/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],i,r=this.getPoint(0),a=0;t.push(0);for(let s=1;s<=e;s++)i=this.getPoint(s/e),a+=i.distanceTo(r),t.push(a),r=i;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let i=this.getLengths(),r=0,a=i.length,s;s=t||e*i[a-1];let o,c=0,l=a-1;for(;c<=l;)if(r=Math.floor(c+(l-c)/2),o=i[r]-s,o<0)c=r+1;else{if(!(o>0)){l=r;break}l=r-1}if(r=l,i[r]===s)return r/(a-1);let h=i[r];return(r+(s-h)/(i[r+1]-h))/(a-1)}getTangent(e,t){let r=e-1e-4,a=e+1e-4;r<0&&(r=0),a>1&&(a=1);let s=this.getPoint(r),o=this.getPoint(a),c=t||(s.isVector2?new le:new R);return c.copy(o).sub(s).normalize(),c}getTangentAt(e,t){let i=this.getUtoTmapping(e);return this.getTangent(i,t)}computeFrenetFrames(e,t=!1){let i=new R,r=[],a=[],s=[],o=new R,c=new Fe;for(let p=0;p<=e;p++){let g=p/e;r[p]=this.getTangentAt(g,new R)}a[0]=new R,s[0]=new R;let l=Number.MAX_VALUE,h=Math.abs(r[0].x),u=Math.abs(r[0].y),d=Math.abs(r[0].z);h<=l&&(l=h,i.set(1,0,0)),u<=l&&(l=u,i.set(0,1,0)),d<=l&&i.set(0,0,1),o.crossVectors(r[0],i).normalize(),a[0].crossVectors(r[0],o),s[0].crossVectors(r[0],a[0]);for(let p=1;p<=e;p++){if(a[p]=a[p-1].clone(),s[p]=s[p-1].clone(),o.crossVectors(r[p-1],r[p]),o.length()>Number.EPSILON){o.normalize();let g=Math.acos(Je(r[p-1].dot(r[p]),-1,1));a[p].applyMatrix4(c.makeRotationAxis(o,g))}s[p].crossVectors(r[p],a[p])}if(t===!0){let p=Math.acos(Je(a[0].dot(a[e]),-1,1));p/=e,r[0].dot(o.crossVectors(a[0],a[e]))>0&&(p=-p);for(let g=1;g<=e;g++)a[g].applyMatrix4(c.makeRotationAxis(r[g],p*g)),s[g].crossVectors(r[g],a[g])}return{tangents:r,normals:a,binormals:s}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}},ua=class extends bn{constructor(e=0,t=0,i=1,r=1,a=0,s=2*Math.PI,o=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=i,this.yRadius=r,this.aStartAngle=a,this.aEndAngle=s,this.aClockwise=o,this.aRotation=c}getPoint(e,t=new le){let i=t,r=2*Math.PI,a=this.aEndAngle-this.aStartAngle,s=Math.abs(a)<Number.EPSILON;for(;a<0;)a+=r;for(;a>r;)a-=r;a<Number.EPSILON&&(a=s?0:r),this.aClockwise!==!0||s||(a===r?a=-r:a-=r);let o=this.aStartAngle+e*a,c=this.aX+this.xRadius*Math.cos(o),l=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),d=c-this.aX,p=l-this.aY;c=d*h-p*u+this.aX,l=d*u+p*h+this.aY}return i.set(c,l)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},Do=class extends ua{constructor(e,t,i,r,a,s){super(e,t,i,i,r,a,s),this.isArcCurve=!0,this.type="ArcCurve"}};function Xh(){let n=0,e=0,t=0,i=0;function r(a,s,o,c){n=a,e=o,t=-3*a+3*s-2*o-c,i=2*a-2*s+o+c}return{initCatmullRom:function(a,s,o,c,l){r(s,o,l*(o-a),l*(c-s))},initNonuniformCatmullRom:function(a,s,o,c,l,h,u){let d=(s-a)/l-(o-a)/(l+h)+(o-s)/h,p=(o-s)/h-(c-s)/(h+u)+(c-o)/u;d*=h,p*=h,r(s,o,d,p)},calc:function(a){let s=a*a;return n+e*a+t*s+i*(s*a)}}}var Td=new R,Ed=new R,Sc=new Xh,Tc=new Xh,Ec=new Xh,_r=class extends bn{constructor(e=[],t=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=i,this.tension=r}getPoint(e,t=new R){let i=t,r=this.points,a=r.length,s=(a-(this.closed?0:1))*e,o,c,l=Math.floor(s),h=s-l;this.closed?l+=l>0?0:(Math.floor(Math.abs(l)/a)+1)*a:h===0&&l===a-1&&(l=a-2,h=1),this.closed||l>0?o=r[(l-1)%a]:(Ed.subVectors(r[0],r[1]).add(r[0]),o=Ed);let u=r[l%a],d=r[(l+1)%a];if(this.closed||l+2<a?c=r[(l+2)%a]:(Td.subVectors(r[a-1],r[a-2]).add(r[a-1]),c=Td),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,g=Math.pow(o.distanceToSquared(u),p),f=Math.pow(u.distanceToSquared(d),p),_=Math.pow(d.distanceToSquared(c),p);f<1e-4&&(f=1),g<1e-4&&(g=f),_<1e-4&&(_=f),Sc.initNonuniformCatmullRom(o.x,u.x,d.x,c.x,g,f,_),Tc.initNonuniformCatmullRom(o.y,u.y,d.y,c.y,g,f,_),Ec.initNonuniformCatmullRom(o.z,u.z,d.z,c.z,g,f,_)}else this.curveType==="catmullrom"&&(Sc.initCatmullRom(o.x,u.x,d.x,c.x,this.tension),Tc.initCatmullRom(o.y,u.y,d.y,c.y,this.tension),Ec.initCatmullRom(o.z,u.z,d.z,c.z,this.tension));return i.set(Sc.calc(h),Tc.calc(h),Ec.calc(h)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new R().fromArray(r))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function wd(n,e,t,i,r){let a=.5*(i-e),s=.5*(r-t),o=n*n;return(2*t-2*i+a+s)*(n*o)+(-3*t+3*i-2*a-s)*o+a*n+t}function Za(n,e,t,i){return(function(r,a){let s=1-r;return s*s*a})(n,e)+(function(r,a){return 2*(1-r)*r*a})(n,t)+(function(r,a){return r*r*a})(n,i)}function Ja(n,e,t,i,r){return(function(a,s){let o=1-a;return o*o*o*s})(n,e)+(function(a,s){let o=1-a;return 3*o*o*a*s})(n,t)+(function(a,s){return 3*(1-a)*a*a*s})(n,i)+(function(a,s){return a*a*a*s})(n,r)}var cs=class extends bn{constructor(e=new le,t=new le,i=new le,r=new le){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=i,this.v3=r}getPoint(e,t=new le){let i=t,r=this.v0,a=this.v1,s=this.v2,o=this.v3;return i.set(Ja(e,r.x,a.x,s.x,o.x),Ja(e,r.y,a.y,s.y,o.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},No=class extends bn{constructor(e=new R,t=new R,i=new R,r=new R){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=i,this.v3=r}getPoint(e,t=new R){let i=t,r=this.v0,a=this.v1,s=this.v2,o=this.v3;return i.set(Ja(e,r.x,a.x,s.x,o.x),Ja(e,r.y,a.y,s.y,o.y),Ja(e,r.z,a.z,s.z,o.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},hs=class extends bn{constructor(e=new le,t=new le){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new le){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new le){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Uo=class extends bn{constructor(e=new R,t=new R){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new R){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new R){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},us=class extends bn{constructor(e=new le,t=new le,i=new le){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new le){let i=t,r=this.v0,a=this.v1,s=this.v2;return i.set(Za(e,r.x,a.x,s.x),Za(e,r.y,a.y,s.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ds=class extends bn{constructor(e=new R,t=new R,i=new R){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new R){let i=t,r=this.v0,a=this.v1,s=this.v2;return i.set(Za(e,r.x,a.x,s.x),Za(e,r.y,a.y,s.y),Za(e,r.z,a.z,s.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ps=class extends bn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new le){let i=t,r=this.points,a=(r.length-1)*e,s=Math.floor(a),o=a-s,c=r[s===0?s:s-1],l=r[s],h=r[s>r.length-2?r.length-1:s+1],u=r[s>r.length-3?r.length-1:s+2];return i.set(wd(o,c.x,l.x,h.x,u.x),wd(o,c.y,l.y,h.y,u.y)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new le().fromArray(r))}return this}},Fo=Object.freeze({__proto__:null,ArcCurve:Do,CatmullRomCurve3:_r,CubicBezierCurve:cs,CubicBezierCurve3:No,EllipseCurve:ua,LineCurve:hs,LineCurve3:Uo,QuadraticBezierCurve:us,QuadraticBezierCurve3:ds,SplineCurve:ps}),Oo=class extends bn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let i=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Fo[i](t,e))}return this}getPoint(e,t){let i=e*this.getLength(),r=this.getCurveLengths(),a=0;for(;a<r.length;){if(r[a]>=i){let s=r[a]-i,o=this.curves[a],c=o.getLength(),l=c===0?0:1-s/c;return o.getPointAt(l,t)}a++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let i=0,r=this.curves.length;i<r;i++)t+=this.curves[i].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],i;for(let r=0,a=this.curves;r<a.length;r++){let s=a[r],o=s.isEllipseCurve?2*e:s.isLineCurve||s.isLineCurve3?1:s.isSplineCurve?e*s.points.length:e,c=s.getPoints(o);for(let l=0;l<c.length;l++){let h=c[l];i&&i.equals(h)||(t.push(h),i=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let r=e.curves[t];this.curves.push(r.clone())}return this.autoClose=e.autoClose,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,i=this.curves.length;t<i;t++){let r=this.curves[t];e.curves.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let r=e.curves[t];this.curves.push(new Fo[r.type]().fromJSON(r))}return this}},fs=class extends Oo{constructor(e){super(),this.type="Path",this.currentPoint=new le,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,i=e.length;t<i;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let i=new hs(this.currentPoint.clone(),new le(e,t));return this.curves.push(i),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,i,r){let a=new us(this.currentPoint.clone(),new le(e,t),new le(i,r));return this.curves.push(a),this.currentPoint.set(i,r),this}bezierCurveTo(e,t,i,r,a,s){let o=new cs(this.currentPoint.clone(),new le(e,t),new le(i,r),new le(a,s));return this.curves.push(o),this.currentPoint.set(a,s),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),i=new ps(t);return this.curves.push(i),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,i,r,a,s){let o=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(e+o,t+c,i,r,a,s),this}absarc(e,t,i,r,a,s){return this.absellipse(e,t,i,i,r,a,s),this}ellipse(e,t,i,r,a,s,o,c){let l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+l,t+h,i,r,a,s,o,c),this}absellipse(e,t,i,r,a,s,o,c){let l=new ua(e,t,i,r,a,s,o,c);if(this.curves.length>0){let u=l.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(l);let h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},ms=class extends fs{constructor(e){super(e),this.uuid=Rr(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let i=0,r=this.holes.length;i<r;i++)t[i]=this.holes[i].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,i=e.holes.length;t<i;t++){let r=e.holes[t];this.holes.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,i=this.holes.length;t<i;t++){let r=this.holes[t];e.holes.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,i=e.holes.length;t<i;t++){let r=e.holes[t];this.holes.push(new fs().fromJSON(r))}return this}};function Rm(n,e,t=2){let i=e&&e.length,r=i?e[0]*t:n.length,a=Ad(n,0,r,t,!0),s=[];if(!a||a.next===a.prev)return s;let o,c,l;if(i&&(a=(function(h,u,d,p){let g=[];for(let f=0,_=u.length;f<_;f++){let m=Ad(h,u[f]*p,f<_-1?u[f+1]*p:h.length,p,!1);m===m.next&&(m.steiner=!0),g.push(Om(m))}g.sort(Nm);for(let f=0;f<g.length;f++)d=Um(g[f],d);return d})(n,e,a,t)),n.length>80*t){o=n[0],c=n[1];let h=o,u=c;for(let d=t;d<r;d+=t){let p=n[d],g=n[d+1];p<o&&(o=p),g<c&&(c=g),p>h&&(h=p),g>u&&(u=g)}l=Math.max(h-o,u-c),l=l!==0?32767/l:0}return gs(a,s,t,o,c,l,0),s}function Ad(n,e,t,i,r){let a;if(r===(function(s,o,c,l){let h=0;for(let u=o,d=c-l;u<c;u+=l)h+=(s[d]-s[u])*(s[u+1]+s[d+1]),d=u;return h})(n,e,t,i)>0)for(let s=e;s<t;s+=i)a=Cd(s/i|0,n[s],n[s+1],a);else for(let s=t-i;s>=e;s-=i)a=Cd(s/i|0,n[s],n[s+1],a);return a&&da(a,a.next)&&(_s(a),a=a.next),a}function xr(n,e){if(!n)return n;e||(e=n);let t,i=n;do if(t=!1,i.steiner||!da(i,i.next)&&bt(i.prev,i,i.next)!==0)i=i.next;else{if(_s(i),i=e=i.prev,i===i.next)break;t=!0}while(t||i!==e);return e}function gs(n,e,t,i,r,a,s){if(!n)return;!s&&a&&(function(c,l,h,u){let d=c;do d.z===0&&(d.z=Fc(d.x,d.y,l,h,u)),d.prevZ=d.prev,d.nextZ=d.next,d=d.next;while(d!==c);d.prevZ.nextZ=null,d.prevZ=null,(function(p){let g,f=1;do{let _,m=p;p=null;let v=null;for(g=0;m;){g++;let x=m,y=0;for(let M=0;M<f&&(y++,x=x.nextZ,x);M++);let S=f;for(;y>0||S>0&&x;)y!==0&&(S===0||!x||m.z<=x.z)?(_=m,m=m.nextZ,y--):(_=x,x=x.nextZ,S--),v?v.nextZ=_:p=_,_.prevZ=v,v=_;m=x}v.nextZ=null,f*=2}while(g>1)})(d)})(n,i,r,a);let o=n;for(;n.prev!==n.next;){let c=n.prev,l=n.next;if(a?Im(n,i,r,a):Pm(n))e.push(c.i,n.i,l.i),_s(n),n=l.next,o=l.next;else if((n=l)===o){s?s===1?gs(n=Lm(xr(n),e),e,t,i,r,a,2):s===2&&Dm(n,e,t,i,r,a):gs(xr(n),e,t,i,r,a,1);break}}}function Pm(n){let e=n.prev,t=n,i=n.next;if(bt(e,t,i)>=0)return!1;let r=e.x,a=t.x,s=i.x,o=e.y,c=t.y,l=i.y,h=Math.min(r,a,s),u=Math.min(o,c,l),d=Math.max(r,a,s),p=Math.max(o,c,l),g=i.next;for(;g!==e;){if(g.x>=h&&g.x<=d&&g.y>=u&&g.y<=p&&qa(r,o,a,c,s,l,g.x,g.y)&&bt(g.prev,g,g.next)>=0)return!1;g=g.next}return!0}function Im(n,e,t,i){let r=n.prev,a=n,s=n.next;if(bt(r,a,s)>=0)return!1;let o=r.x,c=a.x,l=s.x,h=r.y,u=a.y,d=s.y,p=Math.min(o,c,l),g=Math.min(h,u,d),f=Math.max(o,c,l),_=Math.max(h,u,d),m=Fc(p,g,e,t,i),v=Fc(f,_,e,t,i),x=n.prevZ,y=n.nextZ;for(;x&&x.z>=m&&y&&y.z<=v;){if(x.x>=p&&x.x<=f&&x.y>=g&&x.y<=_&&x!==r&&x!==s&&qa(o,h,c,u,l,d,x.x,x.y)&&bt(x.prev,x,x.next)>=0||(x=x.prevZ,y.x>=p&&y.x<=f&&y.y>=g&&y.y<=_&&y!==r&&y!==s&&qa(o,h,c,u,l,d,y.x,y.y)&&bt(y.prev,y,y.next)>=0))return!1;y=y.nextZ}for(;x&&x.z>=m;){if(x.x>=p&&x.x<=f&&x.y>=g&&x.y<=_&&x!==r&&x!==s&&qa(o,h,c,u,l,d,x.x,x.y)&&bt(x.prev,x,x.next)>=0)return!1;x=x.prevZ}for(;y&&y.z<=v;){if(y.x>=p&&y.x<=f&&y.y>=g&&y.y<=_&&y!==r&&y!==s&&qa(o,h,c,u,l,d,y.x,y.y)&&bt(y.prev,y,y.next)>=0)return!1;y=y.nextZ}return!0}function Lm(n,e){let t=n;do{let i=t.prev,r=t.next.next;!da(i,r)&&Ap(i,t,t.next,r)&&vs(i,r)&&vs(r,i)&&(e.push(i.i,t.i,r.i),_s(t),_s(t.next),t=n=r),t=t.next}while(t!==n);return xr(t)}function Dm(n,e,t,i,r,a){let s=n;do{let o=s.next.next;for(;o!==s.prev;){if(s.i!==o.i&&Bm(s,o)){let c=Cp(s,o);return s=xr(s,s.next),c=xr(c,c.next),gs(s,e,t,i,r,a,0),void gs(c,e,t,i,r,a,0)}o=o.next}s=s.next}while(s!==n)}function Nm(n,e){let t=n.x-e.x;return t===0&&(t=n.y-e.y,t===0)&&(t=(n.next.y-n.y)/(n.next.x-n.x)-(e.next.y-e.y)/(e.next.x-e.x)),t}function Um(n,e){let t=(function(r,a){let s=a,o=r.x,c=r.y,l,h=-1/0;if(da(r,s))return s;do{if(da(r,s.next))return s.next;if(c<=s.y&&c>=s.next.y&&s.next.y!==s.y){let f=s.x+(c-s.y)*(s.next.x-s.x)/(s.next.y-s.y);if(f<=o&&f>h&&(h=f,l=s.x<s.next.x?s:s.next,f===o))return l}s=s.next}while(s!==a);if(!l)return null;let u=l,d=l.x,p=l.y,g=1/0;s=l;do{if(o>=s.x&&s.x>=d&&o!==s.x&&wp(c<p?o:h,c,d,p,c<p?h:o,c,s.x,s.y)){let f=Math.abs(c-s.y)/(o-s.x);vs(s,r)&&(f<g||f===g&&(s.x>l.x||s.x===l.x&&Fm(l,s)))&&(l=s,g=f)}s=s.next}while(s!==u);return l})(n,e);if(!t)return e;let i=Cp(t,n);return xr(i,i.next),xr(t,t.next)}function Fm(n,e){return bt(n.prev,n,e.prev)<0&&bt(e.next,n,n.next)<0}function Fc(n,e,t,i,r){return(n=1431655765&((n=858993459&((n=252645135&((n=16711935&((n=(n-t)*r|0)|n<<8))|n<<4))|n<<2))|n<<1))|(e=1431655765&((e=858993459&((e=252645135&((e=16711935&((e=(e-i)*r|0)|e<<8))|e<<4))|e<<2))|e<<1))<<1}function Om(n){let e=n,t=n;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==n);return t}function wp(n,e,t,i,r,a,s,o){return(r-s)*(e-o)>=(n-s)*(a-o)&&(n-s)*(i-o)>=(t-s)*(e-o)&&(t-s)*(a-o)>=(r-s)*(i-o)}function qa(n,e,t,i,r,a,s,o){return!(n===s&&e===o)&&wp(n,e,t,i,r,a,s,o)}function Bm(n,e){return n.next.i!==e.i&&n.prev.i!==e.i&&!(function(t,i){let r=t;do{if(r.i!==t.i&&r.next.i!==t.i&&r.i!==i.i&&r.next.i!==i.i&&Ap(r,r.next,t,i))return!0;r=r.next}while(r!==t);return!1})(n,e)&&(vs(n,e)&&vs(e,n)&&(function(t,i){let r=t,a=!1,s=(t.x+i.x)/2,o=(t.y+i.y)/2;do r.y>o!=r.next.y>o&&r.next.y!==r.y&&s<(r.next.x-r.x)*(o-r.y)/(r.next.y-r.y)+r.x&&(a=!a),r=r.next;while(r!==t);return a})(n,e)&&(bt(n.prev,n,e.prev)||bt(n,e.prev,e))||da(n,e)&&bt(n.prev,n,n.next)>0&&bt(e.prev,e,e.next)>0)}function bt(n,e,t){return(e.y-n.y)*(t.x-e.x)-(e.x-n.x)*(t.y-e.y)}function da(n,e){return n.x===e.x&&n.y===e.y}function Ap(n,e,t,i){let r=xo(bt(n,e,t)),a=xo(bt(n,e,i)),s=xo(bt(t,i,n)),o=xo(bt(t,i,e));return r!==a&&s!==o||!(r!==0||!_o(n,t,e))||!(a!==0||!_o(n,i,e))||!(s!==0||!_o(t,n,i))||!(o!==0||!_o(t,e,i))}function _o(n,e,t){return e.x<=Math.max(n.x,t.x)&&e.x>=Math.min(n.x,t.x)&&e.y<=Math.max(n.y,t.y)&&e.y>=Math.min(n.y,t.y)}function xo(n){return n>0?1:n<0?-1:0}function vs(n,e){return bt(n.prev,n,n.next)<0?bt(n,e,n.next)>=0&&bt(n,n.prev,e)>=0:bt(n,e,n.prev)<0||bt(n,n.next,e)<0}function Cp(n,e){let t=Oc(n.i,n.x,n.y),i=Oc(e.i,e.x,e.y),r=n.next,a=e.prev;return n.next=e,e.prev=n,t.next=r,r.prev=t,i.next=t,t.prev=i,a.next=i,i.prev=a,i}function Cd(n,e,t,i){let r=Oc(n,e,t);return i?(r.next=i.next,r.prev=i,i.next.prev=r,i.next=r):(r.prev=r,r.next=r),r}function _s(n){n.next.prev=n.prev,n.prev.next=n.next,n.prevZ&&(n.prevZ.nextZ=n.nextZ),n.nextZ&&(n.nextZ.prevZ=n.prevZ)}function Oc(n,e,t){return{i:n,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}var Bc=class{static triangulate(e,t,i=2){return Rm(e,t,i)}},ai=class n{static area(e){let t=e.length,i=0;for(let r=t-1,a=0;a<t;r=a++)i+=e[r].x*e[a].y-e[a].x*e[r].y;return .5*i}static isClockWise(e){return n.area(e)<0}static triangulateShape(e,t){let i=[],r=[],a=[];Rd(e),Pd(i,e);let s=e.length;t.forEach(Rd);for(let c=0;c<t.length;c++)r.push(s),s+=t[c].length,Pd(i,t[c]);let o=Bc.triangulate(i,r);for(let c=0;c<o.length;c+=3)a.push(o.slice(c,c+3));return a}};function Rd(n){let e=n.length;e>2&&n[e-1].equals(n[0])&&n.pop()}function Pd(n,e){for(let t=0;t<e.length;t++)n.push(e[t].x),n.push(e[t].y)}var Bo=class n extends ht{constructor(e=new ms([new le(.5,.5),new le(-.5,.5),new le(-.5,-.5),new le(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let i=this,r=[],a=[];for(let o=0,c=e.length;o<c;o++)s(e[o]);function s(o){let c=[],l=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,u=t.depth!==void 0?t.depth:1,d=t.bevelEnabled===void 0||t.bevelEnabled,p=t.bevelThickness!==void 0?t.bevelThickness:.2,g=t.bevelSize!==void 0?t.bevelSize:p-.1,f=t.bevelOffset!==void 0?t.bevelOffset:0,_=t.bevelSegments!==void 0?t.bevelSegments:3,m=t.extrudePath,v=t.UVGenerator!==void 0?t.UVGenerator:zm,x,y,S,M,C,U=!1;if(m){x=m.getSpacedPoints(h),U=!0,d=!1;let L=!!m.isCatmullRomCurve3&&m.closed;y=m.computeFrenetFrames(h,L),S=new R,M=new R,C=new R}d||(_=0,p=0,g=0,f=0);let N=o.extractPoints(l),w=N.shape,D=N.holes;if(!ai.isClockWise(w)){w=w.reverse();for(let L=0,z=D.length;L<z;L++){let T=D[L];ai.isClockWise(T)&&(D[L]=T.reverse())}}function F(L){let z=10000000000000001e-36,T=L[0];for(let B=1;B<=L.length;B++){let O=B%L.length,P=L[O],Y=P.x-T.x,K=P.y-T.y,te=Y*Y+K*K,ue=Math.max(Math.abs(P.x),Math.abs(P.y),Math.abs(T.x),Math.abs(T.y));te<=z*ue*ue?(L.splice(O,1),B--):T=P}}F(w),D.forEach(F);let H=D.length,k=w;for(let L=0;L<H;L++){let z=D[L];w=w.concat(z)}function V(L,z,T){return z||Ne("ExtrudeGeometry: vec does not exist"),L.clone().addScaledVector(z,T)}let q=w.length;function Z(L,z,T){let B,O,P,Y=L.x-z.x,K=L.y-z.y,te=T.x-L.x,ue=T.y-L.y,we=Y*Y+K*K,Ae=Y*ue-K*te;if(Math.abs(Ae)>Number.EPSILON){let ge=Math.sqrt(we),Oe=Math.sqrt(te*te+ue*ue),oe=z.x-K/ge,de=z.y+Y/ge,he=((T.x-ue/Oe-oe)*ue-(T.y+te/Oe-de)*te)/(Y*ue-K*te);B=oe+Y*he-L.x,O=de+K*he-L.y;let xe=B*B+O*O;if(xe<=2)return new le(B,O);P=Math.sqrt(xe/2)}else{let ge=!1;Y>Number.EPSILON?te>Number.EPSILON&&(ge=!0):Y<-Number.EPSILON?te<-Number.EPSILON&&(ge=!0):Math.sign(K)===Math.sign(ue)&&(ge=!0),ge?(B=-K,O=Y,P=Math.sqrt(we)):(B=Y,O=K,P=Math.sqrt(we/2))}return new le(B/P,O/P)}let se=[];for(let L=0,z=k.length,T=z-1,B=L+1;L<z;L++,T++,B++)T===z&&(T=0),B===z&&(B=0),se[L]=Z(k[L],k[T],k[B]);let me=[],Ee,_e,$=se.concat();for(let L=0,z=H;L<z;L++){let T=D[L];Ee=[];for(let B=0,O=T.length,P=O-1,Y=B+1;B<O;B++,P++,Y++)P===O&&(P=0),Y===O&&(Y=0),Ee[B]=Z(T[B],T[P],T[Y]);me.push(Ee),$=$.concat(Ee)}if(_===0)_e=ai.triangulateShape(k,D);else{let L=[],z=[];for(let T=0;T<_;T++){let B=T/_,O=p*Math.cos(B*Math.PI/2),P=g*Math.sin(B*Math.PI/2)+f;for(let Y=0,K=k.length;Y<K;Y++){let te=V(k[Y],se[Y],P);ce(te.x,te.y,-O),B===0&&L.push(te)}for(let Y=0,K=H;Y<K;Y++){let te=D[Y];Ee=me[Y];let ue=[];for(let we=0,Ae=te.length;we<Ae;we++){let ge=V(te[we],Ee[we],P);ce(ge.x,ge.y,-O),B===0&&ue.push(ge)}B===0&&z.push(ue)}}_e=ai.triangulateShape(L,z)}let G=_e.length,Q=g+f;for(let L=0;L<q;L++){let z=d?V(w[L],$[L],Q):w[L];U?(M.copy(y.normals[0]).multiplyScalar(z.x),S.copy(y.binormals[0]).multiplyScalar(z.y),C.copy(x[0]).add(M).add(S),ce(C.x,C.y,C.z)):ce(z.x,z.y,0)}for(let L=1;L<=h;L++)for(let z=0;z<q;z++){let T=d?V(w[z],$[z],Q):w[z];U?(M.copy(y.normals[L]).multiplyScalar(T.x),S.copy(y.binormals[L]).multiplyScalar(T.y),C.copy(x[L]).add(M).add(S),ce(C.x,C.y,C.z)):ce(T.x,T.y,u/h*L)}for(let L=_-1;L>=0;L--){let z=L/_,T=p*Math.cos(z*Math.PI/2),B=g*Math.sin(z*Math.PI/2)+f;for(let O=0,P=k.length;O<P;O++){let Y=V(k[O],se[O],B);ce(Y.x,Y.y,u+T)}for(let O=0,P=D.length;O<P;O++){let Y=D[O];Ee=me[O];for(let K=0,te=Y.length;K<te;K++){let ue=V(Y[K],Ee[K],B);U?ce(ue.x,ue.y+x[h-1].y,x[h-1].x+T):ce(ue.x,ue.y,u+T)}}}function re(L,z){let T=L.length;for(;--T>=0;){let B=T,O=T-1;O<0&&(O=L.length-1);for(let P=0,Y=h+2*_;P<Y;P++){let K=q*P,te=q*(P+1);ie(z+B+K,z+O+K,z+O+te,z+B+te)}}}function ce(L,z,T){c.push(L),c.push(z),c.push(T)}function be(L,z,T){I(L),I(z),I(T);let B=r.length/3,O=v.generateTopUV(i,r,B-3,B-2,B-1);E(O[0]),E(O[1]),E(O[2])}function ie(L,z,T,B){I(L),I(z),I(B),I(z),I(T),I(B);let O=r.length/3,P=v.generateSideWallUV(i,r,O-6,O-3,O-2,O-1);E(P[0]),E(P[1]),E(P[3]),E(P[1]),E(P[2]),E(P[3])}function I(L){r.push(c[3*L+0]),r.push(c[3*L+1]),r.push(c[3*L+2])}function E(L){a.push(L.x),a.push(L.y)}(function(){let L=r.length/3;if(d){let z=0,T=q*z;for(let B=0;B<G;B++){let O=_e[B];be(O[2]+T,O[1]+T,O[0]+T)}z=h+2*_,T=q*z;for(let B=0;B<G;B++){let O=_e[B];be(O[0]+T,O[1]+T,O[2]+T)}}else{for(let z=0;z<G;z++){let T=_e[z];be(T[2],T[1],T[0])}for(let z=0;z<G;z++){let T=_e[z];be(T[0]+q*h,T[1]+q*h,T[2]+q*h)}}i.addGroup(L,r.length/3-L,0)})(),(function(){let L=r.length/3,z=0;re(k,z),z+=k.length;for(let T=0,B=D.length;T<B;T++){let O=D[T];re(O,z),z+=O.length}i.addGroup(L,r.length/3-L,1)})()}this.setAttribute("position",new Le(r,3)),this.setAttribute("uv",new Le(a,2)),this.computeVertexNormals()}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return(function(t,i,r){if(r.shapes=[],Array.isArray(t))for(let a=0,s=t.length;a<s;a++){let o=t[a];r.shapes.push(o.uuid)}else r.shapes.push(t.uuid);return r.options=Object.assign({},i),i.extrudePath!==void 0&&(r.options.extrudePath=i.extrudePath.toJSON()),r})(this.parameters.shapes,this.parameters.options,e)}static fromJSON(e,t){let i=[];for(let a=0,s=e.shapes.length;a<s;a++){let o=t[e.shapes[a]];i.push(o)}let r=e.options.extrudePath;return r!==void 0&&(e.options.extrudePath=new Fo[r.type]().fromJSON(r)),new n(i,e.options)}},zm={generateTopUV:function(n,e,t,i,r){let a=e[3*t],s=e[3*t+1],o=e[3*i],c=e[3*i+1],l=e[3*r],h=e[3*r+1];return[new le(a,s),new le(o,c),new le(l,h)]},generateSideWallUV:function(n,e,t,i,r,a){let s=e[3*t],o=e[3*t+1],c=e[3*t+2],l=e[3*i],h=e[3*i+1],u=e[3*i+2],d=e[3*r],p=e[3*r+1],g=e[3*r+2],f=e[3*a],_=e[3*a+1],m=e[3*a+2];return Math.abs(o-h)<Math.abs(s-l)?[new le(s,1-c),new le(l,1-u),new le(d,1-g),new le(f,1-m)]:[new le(o,1-c),new le(h,1-u),new le(p,1-g),new le(_,1-m)]}},Pi=class n extends Ji{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2;super([-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},zo=class n extends ht{constructor(e=[new le(0,-.5),new le(.5,0),new le(0,.5)],t=12,i=0,r=2*Math.PI){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:i,phiLength:r},t=Math.floor(t),r=Je(r,0,2*Math.PI);let a=[],s=[],o=[],c=[],l=[],h=1/t,u=new R,d=new le,p=new R,g=new R,f=new R,_=0,m=0;for(let v=0;v<=e.length-1;v++)switch(v){case 0:_=e[v+1].x-e[v].x,m=e[v+1].y-e[v].y,p.x=1*m,p.y=-_,p.z=0*m,f.copy(p),p.normalize(),c.push(p.x,p.y,p.z);break;case e.length-1:c.push(f.x,f.y,f.z);break;default:_=e[v+1].x-e[v].x,m=e[v+1].y-e[v].y,p.x=1*m,p.y=-_,p.z=0*m,g.copy(p),p.x+=f.x,p.y+=f.y,p.z+=f.z,p.normalize(),c.push(p.x,p.y,p.z),f.copy(g)}for(let v=0;v<=t;v++){let x=i+v*h*r,y=Math.sin(x),S=Math.cos(x);for(let M=0;M<=e.length-1;M++){u.x=e[M].x*y,u.y=e[M].y,u.z=e[M].x*S,s.push(u.x,u.y,u.z),d.x=v/t,d.y=M/(e.length-1),o.push(d.x,d.y);let C=c[3*M+0]*y,U=c[3*M+1],N=c[3*M+0]*S;l.push(C,U,N)}}for(let v=0;v<t;v++)for(let x=0;x<e.length-1;x++){let y=x+v*e.length,S=y,M=y+e.length,C=y+e.length+1,U=y+1;a.push(S,M,U),a.push(C,U,M)}this.setIndex(a),this.setAttribute("position",new Le(s,3)),this.setAttribute("uv",new Le(o,2)),this.setAttribute("normal",new Le(l,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.points,e.segments,e.phiStart,e.phiLength)}},Vn=class n extends Ji{constructor(e=1,t=0){super([1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2],e,t),this.type="OctahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},Wn=class n extends ht{constructor(e=1,t=1,i=1,r=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:r};let a=e/2,s=t/2,o=Math.floor(i),c=Math.floor(r),l=o+1,h=c+1,u=e/o,d=t/c,p=[],g=[],f=[],_=[];for(let m=0;m<h;m++){let v=m*d-s;for(let x=0;x<l;x++){let y=x*u-a;g.push(y,-v,0),f.push(0,0,1),_.push(x/o),_.push(1-m/c)}}for(let m=0;m<c;m++)for(let v=0;v<o;v++){let x=v+l*m,y=v+l*(m+1),S=v+1+l*(m+1),M=v+1+l*m;p.push(x,y,M),p.push(y,S,M)}this.setIndex(p),this.setAttribute("position",new Le(g,3)),this.setAttribute("normal",new Le(f,3)),this.setAttribute("uv",new Le(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.widthSegments,e.heightSegments)}},yr=class n extends ht{constructor(e=.5,t=1,i=32,r=1,a=0,s=2*Math.PI){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:i,phiSegments:r,thetaStart:a,thetaLength:s},i=Math.max(3,i);let o=[],c=[],l=[],h=[],u=e,d=(t-e)/(r=Math.max(1,r)),p=new R,g=new le;for(let f=0;f<=r;f++){for(let _=0;_<=i;_++){let m=a+_/i*s;p.x=u*Math.cos(m),p.y=u*Math.sin(m),c.push(p.x,p.y,p.z),l.push(0,0,1),g.x=(p.x/t+1)/2,g.y=(p.y/t+1)/2,h.push(g.x,g.y)}u+=d}for(let f=0;f<r;f++){let _=f*(i+1);for(let m=0;m<i;m++){let v=m+_,x=v,y=v+i+1,S=v+i+2,M=v+1;o.push(x,y,M),o.push(y,S,M)}}this.setIndex(o),this.setAttribute("position",new Le(c,3)),this.setAttribute("normal",new Le(l,3)),this.setAttribute("uv",new Le(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}},ko=class n extends ht{constructor(e=new ms([new le(0,.5),new le(-.5,-.5),new le(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};let i=[],r=[],a=[],s=[],o=0,c=0;if(Array.isArray(e)===!1)l(e);else for(let h=0;h<e.length;h++)l(e[h]),this.addGroup(o,c,h),o+=c,c=0;function l(h){let u=r.length/3,d=h.extractPoints(t),p=d.shape,g=d.holes;ai.isClockWise(p)===!1&&(p=p.reverse());for(let _=0,m=g.length;_<m;_++){let v=g[_];ai.isClockWise(v)===!0&&(g[_]=v.reverse())}let f=ai.triangulateShape(p,g);for(let _=0,m=g.length;_<m;_++){let v=g[_];p=p.concat(v)}for(let _=0,m=p.length;_<m;_++){let v=p[_];r.push(v.x,v.y,0),a.push(0,0,1),s.push(v.x,v.y)}for(let _=0,m=f.length;_<m;_++){let v=f[_],x=v[0]+u,y=v[1]+u,S=v[2]+u;i.push(x,y,S),c+=3}}this.setIndex(i),this.setAttribute("position",new Le(r,3)),this.setAttribute("normal",new Le(a,3)),this.setAttribute("uv",new Le(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return(function(t,i){if(i.shapes=[],Array.isArray(t))for(let r=0,a=t.length;r<a;r++){let s=t[r];i.shapes.push(s.uuid)}else i.shapes.push(t.uuid);return i})(this.parameters.shapes,e)}static fromJSON(e,t){let i=[];for(let r=0,a=e.shapes.length;r<a;r++){let s=t[e.shapes[r]];i.push(s)}return new n(i,e.curveSegments)}},zt=class n extends ht{constructor(e=1,t=32,i=16,r=0,a=2*Math.PI,s=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:r,phiLength:a,thetaStart:s,thetaLength:o},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));let c=Math.min(s+o,Math.PI),l=0,h=[],u=new R,d=new R,p=[],g=[],f=[],_=[];for(let m=0;m<=i;m++){let v=[],x=m/i,y=s+x*o,S=e*Math.cos(y),M=Math.sqrt(e*e-S*S),C=0;m===0&&s===0?C=.5/t:m===i&&c===Math.PI&&(C=-.5/t);for(let U=0;U<=t;U++){let N=U/t,w=r+N*a;u.x=-M*Math.cos(w),u.y=S,u.z=M*Math.sin(w),g.push(u.x,u.y,u.z),d.copy(u).normalize(),f.push(d.x,d.y,d.z),_.push(N+C,1-x),v.push(l++)}h.push(v)}for(let m=0;m<i;m++)for(let v=0;v<t;v++){let x=h[m][v+1],y=h[m][v],S=h[m+1][v],M=h[m+1][v+1];(m!==0||s>0)&&p.push(x,y,M),(m!==i-1||c<Math.PI)&&p.push(y,S,M)}this.setIndex(p),this.setAttribute("position",new Le(g,3)),this.setAttribute("normal",new Le(f,3)),this.setAttribute("uv",new Le(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}},Go=class n extends Ji{constructor(e=1,t=0){super([1,1,1,-1,-1,1,-1,1,-1,1,-1,-1],[2,1,0,0,3,2,1,3,0,2,3,1],e,t),this.type="TetrahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},Mr=class n extends ht{constructor(e=1,t=.4,i=12,r=48,a=2*Math.PI,s=0,o=2*Math.PI){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:i,tubularSegments:r,arc:a,thetaStart:s,thetaLength:o},i=Math.floor(i),r=Math.floor(r);let c=[],l=[],h=[],u=[],d=new R,p=new R,g=new R;for(let f=0;f<=i;f++){let _=s+f/i*o;for(let m=0;m<=r;m++){let v=m/r*a;p.x=(e+t*Math.cos(_))*Math.cos(v),p.y=(e+t*Math.cos(_))*Math.sin(v),p.z=t*Math.sin(_),l.push(p.x,p.y,p.z),d.x=e*Math.cos(v),d.y=e*Math.sin(v),g.subVectors(p,d).normalize(),h.push(g.x,g.y,g.z),u.push(m/r),u.push(f/i)}}for(let f=1;f<=i;f++)for(let _=1;_<=r;_++){let m=(r+1)*f+_-1,v=(r+1)*(f-1)+_-1,x=(r+1)*(f-1)+_,y=(r+1)*f+_;c.push(m,v,y),c.push(v,x,y)}this.setIndex(c),this.setAttribute("position",new Le(l,3)),this.setAttribute("normal",new Le(h,3)),this.setAttribute("uv",new Le(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc)}},Ho=class n extends ht{constructor(e=1,t=.4,i=64,r=8,a=2,s=3){super(),this.type="TorusKnotGeometry",this.parameters={radius:e,tube:t,tubularSegments:i,radialSegments:r,p:a,q:s},i=Math.floor(i),r=Math.floor(r);let o=[],c=[],l=[],h=[],u=new R,d=new R,p=new R,g=new R,f=new R,_=new R,m=new R;for(let x=0;x<=i;++x){let y=x/i*a*Math.PI*2;v(y,a,s,e,p),v(y+.01,a,s,e,g),_.subVectors(g,p),m.addVectors(g,p),f.crossVectors(_,m),m.crossVectors(f,_),f.normalize(),m.normalize();for(let S=0;S<=r;++S){let M=S/r*Math.PI*2,C=-t*Math.cos(M),U=t*Math.sin(M);u.x=p.x+(C*m.x+U*f.x),u.y=p.y+(C*m.y+U*f.y),u.z=p.z+(C*m.z+U*f.z),c.push(u.x,u.y,u.z),d.subVectors(u,p).normalize(),l.push(d.x,d.y,d.z),h.push(x/i),h.push(S/r)}}for(let x=1;x<=i;x++)for(let y=1;y<=r;y++){let S=(r+1)*(x-1)+(y-1),M=(r+1)*x+(y-1),C=(r+1)*x+y,U=(r+1)*(x-1)+y;o.push(S,M,U),o.push(M,C,U)}function v(x,y,S,M,C){let U=Math.cos(x),N=Math.sin(x),w=S/y*x,D=Math.cos(w);C.x=M*(2+D)*.5*U,C.y=M*(2+D)*N*.5,C.z=M*Math.sin(w)*.5}this.setIndex(o),this.setAttribute("position",new Le(c,3)),this.setAttribute("normal",new Le(l,3)),this.setAttribute("uv",new Le(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.tubularSegments,e.radialSegments,e.p,e.q)}},br=class n extends ht{constructor(e=new ds(new R(-1,-1,0),new R(-1,1,0),new R(1,1,0)),t=64,i=1,r=8,a=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:i,radialSegments:r,closed:a};let s=e.computeFrenetFrames(t,a);this.tangents=s.tangents,this.normals=s.normals,this.binormals=s.binormals;let o=new R,c=new R,l=new le,h=new R,u=[],d=[],p=[],g=[];function f(_){h=e.getPointAt(_/t,h);let m=s.normals[_],v=s.binormals[_];for(let x=0;x<=r;x++){let y=x/r*Math.PI*2,S=Math.sin(y),M=-Math.cos(y);c.x=M*m.x+S*v.x,c.y=M*m.y+S*v.y,c.z=M*m.z+S*v.z,c.normalize(),d.push(c.x,c.y,c.z),o.x=h.x+i*c.x,o.y=h.y+i*c.y,o.z=h.z+i*c.z,u.push(o.x,o.y,o.z)}}(function(){for(let _=0;_<t;_++)f(_);f(a===!1?t:0),(function(){for(let _=0;_<=t;_++)for(let m=0;m<=r;m++)l.x=_/t,l.y=m/r,p.push(l.x,l.y)})(),(function(){for(let _=1;_<=t;_++)for(let m=1;m<=r;m++){let v=(r+1)*(_-1)+(m-1),x=(r+1)*_+(m-1),y=(r+1)*_+m,S=(r+1)*(_-1)+m;g.push(v,x,S),g.push(x,y,S)}})()})(),this.setIndex(g),this.setAttribute("position",new Le(u,3)),this.setAttribute("normal",new Le(d,3)),this.setAttribute("uv",new Le(p,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new n(new Fo[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}},Vo=class extends ht{constructor(e=null){if(super(),this.type="WireframeGeometry",this.parameters={geometry:e},e!==null){let t=[],i=new Set,r=new R,a=new R;if(e.index!==null){let s=e.attributes.position,o=e.index,c=e.groups;c.length===0&&(c=[{start:0,count:o.count,materialIndex:0}]);for(let l=0,h=c.length;l<h;++l){let u=c[l],d=u.start;for(let p=d,g=d+u.count;p<g;p+=3)for(let f=0;f<3;f++){let _=o.getX(p+f),m=o.getX(p+(f+1)%3);r.fromBufferAttribute(s,_),a.fromBufferAttribute(s,m),Id(r,a,i)===!0&&(t.push(r.x,r.y,r.z),t.push(a.x,a.y,a.z))}}}else{let s=e.attributes.position;for(let o=0,c=s.count/3;o<c;o++)for(let l=0;l<3;l++){let h=3*o+l,u=3*o+(l+1)%3;r.fromBufferAttribute(s,h),a.fromBufferAttribute(s,u),Id(r,a,i)===!0&&(t.push(r.x,r.y,r.z),t.push(a.x,a.y,a.z))}}this.setAttribute("position",new Le(t,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}};function Id(n,e,t){let i=`${n.x},${n.y},${n.z}-${e.x},${e.y},${e.z}`,r=`${e.x},${e.y},${e.z}-${n.x},${n.y},${n.z}`;return t.has(i)!==!0&&t.has(r)!==!0&&(t.add(i),t.add(r),!0)}var k_=Object.freeze({__proto__:null,BoxGeometry:vr,CapsuleGeometry:Ri,CircleGeometry:Io,ConeGeometry:Mn,CylinderGeometry:Bt,DodecahedronGeometry:Ki,EdgesGeometry:Lo,ExtrudeGeometry:Bo,IcosahedronGeometry:Pi,LatheGeometry:zo,OctahedronGeometry:Vn,PlaneGeometry:Wn,PolyhedronGeometry:Ji,RingGeometry:yr,ShapeGeometry:ko,SphereGeometry:zt,TetrahedronGeometry:Go,TorusGeometry:Mr,TorusKnotGeometry:Ho,TubeGeometry:br,WireframeGeometry:Vo});function Ir(n){let e={};for(let t in n){e[t]={};for(let i in n[t]){let r=n[t][i];if(Ld(r))r.isRenderTargetTexture?(De("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=r.clone();else if(Array.isArray(r))if(Ld(r[0])){let a=[];for(let s=0,o=r.length;s<o;s++)a[s]=r[s].clone();e[t][i]=a}else e[t][i]=r.slice();else e[t][i]=r}}return e}function tn(n){let e={};for(let t=0;t<n.length;t++){let i=Ir(n[t]);for(let r in i)e[r]=i[r]}return e}function Ld(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function jh(n){let e=n.getRenderTarget();return e===null?n.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:Qe.workingColorSpace}var Rp={clone:Ir,merge:tn},sn=class extends wi{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,this.fragmentShader=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Ir(e.uniforms),this.uniformsGroups=(function(t){let i=[];for(let r=0;r<t.length;r++)i.push(t[r].clone());return i})(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let r in this.uniforms){let a=this.uniforms[r].value;a&&a.isTexture?t.uniforms[r]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[r]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[r]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[r]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[r]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[r]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[r]={type:"m4",value:a.toArray()}:t.uniforms[r]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let i={};for(let r in this.extensions)this.extensions[r]===!0&&(i[r]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let i in e.uniforms){let r=e.uniforms[i];switch(this.uniforms[i]={},r.type){case"t":this.uniforms[i].value=t[r.value]||null;break;case"c":this.uniforms[i].value=new ye().setHex(r.value);break;case"v2":this.uniforms[i].value=new le().fromArray(r.value);break;case"v3":this.uniforms[i].value=new R().fromArray(r.value);break;case"v4":this.uniforms[i].value=new ut().fromArray(r.value);break;case"m3":this.uniforms[i].value=new Ve().fromArray(r.value);break;case"m4":this.uniforms[i].value=new Fe().fromArray(r.value);break;default:this.uniforms[i].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let i in e.extensions)this.extensions[i]=e.extensions[i];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Wo=class extends sn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},$i=class extends wi{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new ye(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new ye(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new le(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Gn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var Xo=class extends wi{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=3200,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},jo=class extends wi{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function yo(n,e){return n&&n.constructor!==e?typeof e.BYTES_PER_ELEMENT=="number"?new e(n):Array.prototype.slice.call(n):n}var Qi=class{constructor(e,t,i,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,r=t[i],a=t[i-1];n:{e:{let s;t:{i:if(!(e<r)){for(let o=i+2;;){if(r===void 0){if(e<a)break i;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===o)break;if(a=r,r=t[++i],e<r)break e}s=t.length;break t}if(!(e>=a)){let o=t[1];e<o&&(i=2,a=o);for(let c=i-2;;){if(a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===c)break;if(r=a,a=t[--i-1],e>=a)break e}s=i,i=0;break t}break n}for(;i<s;){let o=i+s>>>1;e<t[o]?s=o:i=o+1}if(r=t[i],a=t[i-1],a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,a,r)}return this.interpolate_(i,a,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,r=this.valueSize,a=e*r;for(let s=0;s!==r;++s)t[s]=i[a+s];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},qo=class extends Qi{constructor(e,t,i,r){super(e,t,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Rc,endingEnd:Rc}}intervalChanged_(e,t,i){let r=this.parameterPositions,a=e-2,s=e+1,o=r[a],c=r[s];if(o===void 0)switch(this.getSettings_().endingStart){case Pc:a=e,o=2*t-i;break;case Ic:a=r.length-2,o=t+r[a]-r[a+1];break;default:a=e,o=i}if(c===void 0)switch(this.getSettings_().endingEnd){case Pc:s=e,c=2*i-t;break;case Ic:s=1,c=i+r[1]-r[0];break;default:s=e-1,c=t}let l=.5*(i-t),h=this.valueSize;this._weightPrev=l/(t-o),this._weightNext=l/(c-i),this._offsetPrev=a*h,this._offsetNext=s*h}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,p=this._weightNext,g=(i-t)/(r-t),f=g*g,_=f*g,m=-d*_+2*d*f-d*g,v=(1+d)*_+(-1.5-2*d)*f+(-.5+d)*g+1,x=(-1-p)*_+(1.5+p)*f+.5*g,y=p*_-p*f;for(let S=0;S!==o;++S)a[S]=m*s[h+S]+v*s[l+S]+x*s[c+S]+y*s[u+S];return a}},Yo=class extends Qi{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=(i-t)/(r-t),u=1-h;for(let d=0;d!==o;++d)a[d]=s[l+d]*u+s[c+d]*h;return a}},Zo=class extends Qi{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e){return this.copySampleValue_(e-1)}},Jo=class extends Qi{interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this.inTangents,u=this.outTangents;if(!h||!u){let g=(i-t)/(r-t),f=1-g;for(let _=0;_!==o;++_)a[_]=s[l+_]*f+s[c+_]*g;return a}let d=2*o,p=e-1;for(let g=0;g!==o;++g){let f=s[l+g],_=s[c+g],m=p*d+2*g,v=u[m],x=u[m+1],y=e*d+2*g,S=h[y],M=h[y+1],C,U,N,w,D,F=(i-t)/(r-t);for(let H=0;H<8;H++){C=F*F,U=C*F,N=1-F,w=N*N,D=w*N;let k=D*t+3*w*F*v+3*N*C*S+U*r-i;if(Math.abs(k)<1e-10)break;let V=3*w*(v-t)+6*N*F*(S-v)+3*C*(r-S);if(Math.abs(V)<1e-10)break;F-=k/V,F=Math.max(0,Math.min(1,F))}a[g]=D*f+3*w*F*x+3*N*C*M+U*_}return a}},xn=class{constructor(e,t,i,r){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=yo(t,this.TimeBufferType),this.values=yo(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:yo(e.times,Array),values:yo(e.values,Array)};let r=e.getInterpolation();r!==e.DefaultInterpolation&&(i.interpolation=r)}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new Zo(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Yo(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new qo(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Jo(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Ka:t=this.InterpolantFactoryMethodDiscrete;break;case Eo:t=this.InterpolantFactoryMethodLinear;break;case So:t=this.InterpolantFactoryMethodSmooth;break;case Cc:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0){if(e===this.DefaultInterpolation)throw new Error(i);this.setInterpolation(this.DefaultInterpolation)}return De("KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ka;case this.InterpolantFactoryMethodLinear:return Eo;case this.InterpolantFactoryMethodSmooth:return So;case this.InterpolantFactoryMethodBezier:return Cc}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]*=e}return this}trim(e,t){let i=this.times,r=i.length,a=0,s=r-1;for(;a!==r&&i[a]<e;)++a;for(;s!==-1&&i[s]>t;)--s;if(++s,a!==0||s!==r){a>=s&&(s=Math.max(s,1),a=s-1);let o=this.getValueSize();this.times=i.slice(a,s),this.values=this.values.slice(a*o,s*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Ne("KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,r=this.values,a=i.length;a===0&&(Ne("KeyframeTrack: Track is empty.",this),e=!1);let s=null;for(let o=0;o!==a;o++){let c=i[o];if(typeof c=="number"&&isNaN(c)){Ne("KeyframeTrack: Time is not a valid number.",this,o,c),e=!1;break}if(s!==null&&s>c){Ne("KeyframeTrack: Out of order keys.",this,o,c,s),e=!1;break}s=c}if(r!==void 0&&cm(r))for(let o=0,c=r.length;o!==c;++o){let l=r[o];if(isNaN(l)){Ne("KeyframeTrack: Value is not a valid number.",this,o,l),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===So,a=e.length-1,s=1;for(let o=1;o<a;++o){let c=!1,l=e[o];if(l!==e[o+1]&&(o!==1||l!==e[0]))if(r)c=!0;else{let h=o*i,u=h-i,d=h+i;for(let p=0;p!==i;++p){let g=t[h+p];if(g!==t[u+p]||g!==t[d+p]){c=!0;break}}}if(c){if(o!==s){e[s]=e[o];let h=o*i,u=s*i;for(let d=0;d!==i;++d)t[u+d]=t[h+d]}++s}}if(a>0){e[s]=e[a];for(let o=a*i,c=s*i,l=0;l!==i;++l)t[c+l]=t[o+l];++s}return s!==e.length?(this.times=e.slice(0,s),this.values=t.slice(0,s*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=new this.constructor(this.name,e,t);return i.createInterpolant=this.createInterpolant,i}};xn.prototype.ValueTypeName="",xn.prototype.TimeBufferType=Float32Array,xn.prototype.ValueBufferType=Float32Array,xn.prototype.DefaultInterpolation=Eo;var Xi=class extends xn{constructor(e,t,i){super(e,t,i)}};Xi.prototype.ValueTypeName="bool",Xi.prototype.ValueBufferType=Array,Xi.prototype.DefaultInterpolation=Ka,Xi.prototype.InterpolantFactoryMethodLinear=void 0,Xi.prototype.InterpolantFactoryMethodSmooth=void 0;var Ko=class extends xn{constructor(e,t,i,r){super(e,t,i,r)}};Ko.prototype.ValueTypeName="color";var $o=class extends xn{constructor(e,t,i,r){super(e,t,i,r)}};$o.prototype.ValueTypeName="number";var Qo=class extends Qi{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,c=(i-t)/(r-t),l=e*o;for(let h=l+o;l!==h;l+=4)Qt.slerpFlat(a,0,s,l-o,s,l,c);return a}},xs=class extends xn{constructor(e,t,i,r){super(e,t,i,r)}InterpolantFactoryMethodLinear(e){return new Qo(this.times,this.values,this.getValueSize(),e)}};xs.prototype.ValueTypeName="quaternion",xs.prototype.InterpolantFactoryMethodSmooth=void 0;var ji=class extends xn{constructor(e,t,i){super(e,t,i)}};ji.prototype.ValueTypeName="string",ji.prototype.ValueBufferType=Array,ji.prototype.DefaultInterpolation=Ka,ji.prototype.InterpolantFactoryMethodLinear=void 0,ji.prototype.InterpolantFactoryMethodSmooth=void 0;var el=class extends xn{constructor(e,t,i,r){super(e,t,i,r)}};el.prototype.ValueTypeName="vector";var tl=class{constructor(e,t,i){let r=this,a,s=!1,o=0,c=0,l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this._abortController=null,this.itemStart=function(h){c++,s===!1&&r.onStart!==void 0&&r.onStart(h,o,c),s=!0},this.itemEnd=function(h){o++,r.onProgress!==void 0&&r.onProgress(h,o,c),o===c&&(s=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(h){r.onError!==void 0&&r.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),a?a(h):h},this.setURLModifier=function(h){return a=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=l.length;u<d;u+=2){let p=l[u],g=l[u+1];if(p.global&&(p.lastIndex=0),p.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Pp=new tl,nl=class{constructor(e){this.manager=e!==void 0?e:Pp,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let i=this;return new Promise(function(r,a){i.load(e,r,t,a)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}abort(){return this}};nl.DEFAULT_MATERIAL_NAME="__DEFAULT";var ys=class extends qt{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new ye(e),this.intensity=t}dispose(){this.dispatchEvent({type:"dispose"})}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},er=class extends ys{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(qt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new ye(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},wc=new Fe,Dd=new R,Nd=new R,zc=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new le(512,512),this.mapType=Sn,this.map=null,this.mapPass=null,this.matrix=new Fe,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Ai,this._frameExtents=new le(1,1),this._viewportCount=1,this._viewports=[new ut(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera,i=this.matrix;Dd.setFromMatrixPosition(e.matrixWorld),t.position.copy(Dd),Nd.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Nd),t.updateMatrixWorld(),wc.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(wc,t.coordinateSystem,t.reversedDepth),t.coordinateSystem===ra||t.reversedDepth?i.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(wc)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),this.mapSize.x===512&&this.mapSize.y===512||(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Mo=new R,bo=new Qt,ii=new R,pa=class extends qt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Fe,this.projectionMatrix=new Fe,this.projectionMatrixInverse=new Fe,this.coordinateSystem=Ei,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Mo,bo,ii),ii.x===1&&ii.y===1&&ii.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Mo,bo,ii.set(1,1,1)).invert()}updateWorldMatrix(e,t,i=!1){super.updateWorldMatrix(e,t,i),this.matrixWorld.decompose(Mo,bo,ii),ii.x===1&&ii.y===1&&ii.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Mo,bo,ii.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Wi=new R,Ud=new le,Fd=new le,jt=class extends pa{constructor(e=50,t=1,i=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=2*sa*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(.5*na*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return 2*sa*Math.atan(Math.tan(.5*na*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){Wi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Wi.x,Wi.y).multiplyScalar(-e/Wi.z),Wi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(Wi.x,Wi.y).multiplyScalar(-e/Wi.z)}getViewSize(e,t){return this.getViewBounds(e,Ud,Fd),t.subVectors(Fd,Ud)}setViewOffset(e,t,i,r,a,s){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=a,this.view.height=s,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(.5*na*this.fov)/this.zoom,i=2*t,r=this.aspect*i,a=-.5*r,s=this.view;if(this.view!==null&&this.view.enabled){let c=s.fullWidth,l=s.fullHeight;a+=s.offsetX*r/c,t-=s.offsetY*i/l,r*=s.width/c,i*=s.height/l}let o=this.filmOffset;o!==0&&(a+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(a,a+r,t,t-i,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var Ii=class extends pa{constructor(e=-1,t=1,i=1,r=-1,a=.1,s=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=r,this.near=a,this.far=s,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,r,a,s){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=a,this.view.height=s,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,r=(this.top+this.bottom)/2,a=i-e,s=i+e,o=r+t,c=r-t;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;a+=l*this.view.offsetX,s=a+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(a,s,o,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},kc=class extends zc{constructor(){super(new Ii(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Xn=class extends ys{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(qt.DEFAULT_UP),this.updateMatrix(),this.target=new qt,this.shadow=new kc}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}};var G_=new Fe,H_=new Fe,V_=new Fe;var ea=-90,il=class extends qt{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new jt(ea,1,e,t);r.layers=this.layers,this.add(r);let a=new jt(ea,1,e,t);a.layers=this.layers,this.add(a);let s=new jt(ea,1,e,t);s.layers=this.layers,this.add(s);let o=new jt(ea,1,e,t);o.layers=this.layers,this.add(o);let c=new jt(ea,1,e,t);c.layers=this.layers,this.add(c);let l=new jt(ea,1,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[i,r,a,s,o,c]=t;for(let l of t)this.remove(l);if(e===Ei)i.up.set(0,1,0),i.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),a.up.set(0,0,-1),a.lookAt(0,1,0),s.up.set(0,0,1),s.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else{if(e!==ra)throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);i.up.set(0,-1,0),i.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),a.up.set(0,0,1),a.lookAt(0,1,0),s.up.set(0,0,-1),s.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1)}for(let l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[a,s,o,c,l,h]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;let f=i.texture.generateMipmaps;i.texture.generateMipmaps=!1;let _=!1;_=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(i,0,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(i,1,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(i,2,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(i,3,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),e.setRenderTarget(i,4,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),i.texture.generateMipmaps=f,e.setRenderTarget(i,5,r),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,d,p),e.xr.enabled=g,i.texture.needsPMREMUpdate=!0}},rl=class extends jt{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}};var W_=new R,X_=new Qt,j_=new R,q_=new R,Y_=new R;var Z_=new R,J_=new Qt,K_=new R,$_=new R;var qh="\\[\\]\\.:\\/",km=new RegExp("["+qh+"]","g"),Ac="[^"+qh+"]",Gm="[^"+qh.replace("\\.","")+"]",Hm=new RegExp("^"+/((?:WC+[\/:])*)/.source.replace("WC",Ac)+/(WCOD+)?/.source.replace("WCOD",Gm)+/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ac)+/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ac)+"$"),Vm=["material","materials","bones","map"],gt=class n{constructor(e,t,i){this.path=t,this.parsedPath=i||n.parseTrackName(t),this.node=n.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new n.Composite(e,t,i):new n(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(km,"")}static parseTrackName(e){let t=Hm.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let a=i.nodeName.substring(r+1);Vm.indexOf(a)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=a)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(a){for(let s=0;s<a.length;s++){let o=a[s];if(o.name===t||o.uuid===t)return o;let c=i(o.children);if(c)return c}return null},r=i(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)e[t++]=i[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,r=t.propertyName,a=t.propertyIndex;if(e||(e=n.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e)return void De("PropertyBinding: No target node found for track: "+this.path+".");if(i){let l=t.objectIndex;switch(i){case"materials":if(!e.material)return void Ne("PropertyBinding: Can not bind to material as node does not have a material.",this);if(!e.material.materials)return void Ne("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);e=e.material.materials;break;case"bones":if(!e.skeleton)return void Ne("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===l){l=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material)return void Ne("PropertyBinding: Can not bind to material as node does not have a material.",this);if(!e.material.map)return void Ne("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);e=e.material.map;break;default:if(e[i]===void 0)return void Ne("PropertyBinding: Can not bind to objectName of node undefined.",this);e=e[i]}if(l!==void 0){if(e[l]===void 0)return void Ne("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);e=e[l]}}let s=e[r];if(s===void 0)return void Ne("PropertyBinding: Trying to update property for track: "+t.nodeName+"."+r+" but it wasn't found.",e);let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(r==="morphTargetInfluences"){if(!e.geometry)return void Ne("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);if(!e.geometry.morphAttributes)return void Ne("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);e.morphTargetDictionary[a]!==void 0&&(a=e.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=s,this.propertyIndex=a}else s.fromArray!==void 0&&s.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=s):Array.isArray(s)?(c=this.BindingType.EntireArray,this.resolvedProperty=s):this.propertyName=r;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};gt.Composite=class{constructor(n,e,t){let i=t||gt.parseTrackName(e);this._targetGroup=n,this._bindings=n.subscribe_(e,i)}getValue(n,e){this.bind();let t=this._targetGroup.nCachedObjects_,i=this._bindings[t];i!==void 0&&i.getValue(n,e)}setValue(n,e){let t=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=t.length;i!==r;++i)t[i].setValue(n,e)}bind(){let n=this._bindings;for(let e=this._targetGroup.nCachedObjects_,t=n.length;e!==t;++e)n[e].bind()}unbind(){let n=this._bindings;for(let e=this._targetGroup.nCachedObjects_,t=n.length;e!==t;++e)n[e].unbind()}},gt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},gt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},gt.prototype.GetterByBindingType=[gt.prototype._getValue_direct,gt.prototype._getValue_array,gt.prototype._getValue_arrayElement,gt.prototype._getValue_toArray],gt.prototype.SetterByBindingTypeAndVersioning=[[gt.prototype._setValue_direct,gt.prototype._setValue_direct_setNeedsUpdate,gt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[gt.prototype._setValue_array,gt.prototype._setValue_array_setNeedsUpdate,gt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[gt.prototype._setValue_arrayElement,gt.prototype._setValue_arrayElement_setNeedsUpdate,gt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[gt.prototype._setValue_fromArray,gt.prototype._setValue_fromArray_setNeedsUpdate,gt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Q_=new Float32Array(1);var Od=new Fe,Ms=class{constructor(e,t,i=0,r=1/0){this.ray=new Zi(e,t),this.near=i,this.far=r,this.camera=null,this.layers=new la,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Ne("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Od.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Od),this}intersectObject(e,t=!0,i=[]){return Gc(e,this,i,t),i.sort(Bd),i}intersectObjects(e,t=!0,i=[]){for(let r=0,a=e.length;r<a;r++)Gc(e[r],this,i,t);return i.sort(Bd),i}};function Bd(n,e){return n.distance-e.distance}function Gc(n,e,t,i){let r=!0;if(n.layers.test(e.layers)&&n.raycast(e,t)===!1&&(r=!1),r===!0&&i===!0){let a=n.children;for(let s=0,o=a.length;s<o;s++)Gc(a[s],e,t,!0)}}var Qh=class Qh{constructor(e,t,i,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let i=0;i<4;i++)this.elements[i]=e[i+t];return this}set(e,t,i,r){let a=this.elements;return a[0]=e,a[2]=t,a[1]=i,a[3]=r,this}};Qh.prototype.isMatrix2=!0;var Hc=Qh,ex=new le;var tx=new R,nx=new R,ix=new R,rx=new R,ax=new R,sx=new R,ox=new R;var lx=new R;var cx=new R,hx=new Fe,ux=new Fe;var dx=new R,px=new ye,fx=new ye;var mx=new R,gx=new R,vx=new R;var _x=new R,xx=new pa;var yx=new un;var Mx=new R;function Yh(n,e,t,i){let r=(function(a){switch(a){case Sn:case sh:return{byteLength:1,components:1};case xa:case oh:case hi:return{byteLength:2,components:1};case ul:case dl:return{byteLength:2,components:4};case Li:case hl:case In:return{byteLength:4,components:1};case lh:case ch:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${a}.`)})(i);switch(t){case 1021:return n*e;case Ma:case pl:return n*e/r.components*r.byteLength;case 1030:case 1031:return n*e*2/r.components*r.byteLength;case 1022:return n*e*3/r.components*r.byteLength;case Yn:case 1033:return n*e*4/r.components*r.byteLength;case 33776:case 33777:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case 33778:case 33779:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case 35841:case 35843:return Math.max(n,16)*Math.max(e,8)/4;case 35840:case 35842:return Math.max(n,8)*Math.max(e,8)/2;case 36196:case 37492:case 37488:case 37489:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case 37496:case 37490:case 37491:case 37808:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case 37809:return Math.floor((n+4)/5)*Math.floor((e+3)/4)*16;case 37810:return Math.floor((n+4)/5)*Math.floor((e+4)/5)*16;case 37811:return Math.floor((n+5)/6)*Math.floor((e+4)/5)*16;case 37812:return Math.floor((n+5)/6)*Math.floor((e+5)/6)*16;case 37813:return Math.floor((n+7)/8)*Math.floor((e+4)/5)*16;case 37814:return Math.floor((n+7)/8)*Math.floor((e+5)/6)*16;case 37815:return Math.floor((n+7)/8)*Math.floor((e+7)/8)*16;case 37816:return Math.floor((n+9)/10)*Math.floor((e+4)/5)*16;case 37817:return Math.floor((n+9)/10)*Math.floor((e+5)/6)*16;case 37818:return Math.floor((n+9)/10)*Math.floor((e+7)/8)*16;case 37819:return Math.floor((n+9)/10)*Math.floor((e+9)/10)*16;case 37820:return Math.floor((n+11)/12)*Math.floor((e+9)/10)*16;case 37821:return Math.floor((n+11)/12)*Math.floor((e+11)/12)*16;case 36492:case 36494:case 36495:return Math.ceil(n/4)*Math.ceil(e/4)*16;case 36283:case 36284:return Math.ceil(n/4)*Math.ceil(e/4)*8;case 36285:case 36286:return Math.ceil(n/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"185"}})),typeof window<"u"&&(window.__THREE__?De("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="185");function Qp(){let n=null,e=!1,t=null,i=null;function r(a,s){t(a,s),i=n.requestAnimationFrame(r)}return{start:function(){e!==!0&&t!==null&&n!==null&&(i=n.requestAnimationFrame(r),e=!0)},stop:function(){n!==null&&n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(a){t=a},setContext:function(a){n=a}}}function Xm(n){let e=new WeakMap;return{get:function(t){return t.isInterleavedBufferAttribute&&(t=t.data),e.get(t)},remove:function(t){t.isInterleavedBufferAttribute&&(t=t.data);let i=e.get(t);i&&(n.deleteBuffer(i.buffer),e.delete(t))},update:function(t,i){if(t.isInterleavedBufferAttribute&&(t=t.data),t.isGLBufferAttribute){let a=e.get(t);return void((!a||a.version<t.version)&&e.set(t,{buffer:t.buffer,type:t.type,bytesPerElement:t.elementSize,version:t.version}))}let r=e.get(t);if(r===void 0)e.set(t,(function(a,s){let o=a.array,c=a.usage,l=o.byteLength,h=n.createBuffer(),u;if(n.bindBuffer(s,h),n.bufferData(s,o,c),a.onUploadCallback(),o instanceof Float32Array)u=n.FLOAT;else if(typeof Float16Array<"u"&&o instanceof Float16Array)u=n.HALF_FLOAT;else if(o instanceof Uint16Array)u=a.isFloat16BufferAttribute?n.HALF_FLOAT:n.UNSIGNED_SHORT;else if(o instanceof Int16Array)u=n.SHORT;else if(o instanceof Uint32Array)u=n.UNSIGNED_INT;else if(o instanceof Int32Array)u=n.INT;else if(o instanceof Int8Array)u=n.BYTE;else if(o instanceof Uint8Array)u=n.UNSIGNED_BYTE;else{if(!(o instanceof Uint8ClampedArray))throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+o);u=n.UNSIGNED_BYTE}return{buffer:h,type:u,bytesPerElement:o.BYTES_PER_ELEMENT,version:a.version,size:l}})(t,i));else if(r.version<t.version){if(r.size!==t.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");(function(a,s,o){let c=s.array,l=s.updateRanges;if(n.bindBuffer(o,a),l.length===0)n.bufferSubData(o,0,c);else{l.sort((u,d)=>u.start-d.start);let h=0;for(let u=1;u<l.length;u++){let d=l[h],p=l[u];p.start<=d.start+d.count+1?d.count=Math.max(d.count,p.start+p.count-d.start):(++h,l[h]=p)}l.length=h+1;for(let u=0,d=l.length;u<d;u++){let p=l[u];n.bufferSubData(o,p.start*c.BYTES_PER_ELEMENT,c,p.start,p.count)}s.clearUpdateRanges()}s.onUploadCallback()})(r.buffer,t,i),r.version=t.version}}}}var qe={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},fe={common:{diffuse:{value:new ye(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ve},alphaMap:{value:null},alphaMapTransform:{value:new Ve},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ve}},envmap:{envMap:{value:null},envMapRotation:{value:new Ve},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ve}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ve}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ve},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ve},normalScale:{value:new le(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ve},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ve}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ve}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ve}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new ye(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new R},probesMax:{value:new R},probesResolution:{value:new R}},points:{diffuse:{value:new ye(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ve},alphaTest:{value:0},uvTransform:{value:new Ve}},sprite:{diffuse:{value:new ye(16777215)},opacity:{value:1},center:{value:new le(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ve},alphaMap:{value:null},alphaMapTransform:{value:new Ve},alphaTest:{value:0}}},di={basic:{uniforms:tn([fe.common,fe.specularmap,fe.envmap,fe.aomap,fe.lightmap,fe.fog]),vertexShader:qe.meshbasic_vert,fragmentShader:qe.meshbasic_frag},lambert:{uniforms:tn([fe.common,fe.specularmap,fe.envmap,fe.aomap,fe.lightmap,fe.emissivemap,fe.bumpmap,fe.normalmap,fe.displacementmap,fe.fog,fe.lights,{emissive:{value:new ye(0)},envMapIntensity:{value:1}}]),vertexShader:qe.meshlambert_vert,fragmentShader:qe.meshlambert_frag},phong:{uniforms:tn([fe.common,fe.specularmap,fe.envmap,fe.aomap,fe.lightmap,fe.emissivemap,fe.bumpmap,fe.normalmap,fe.displacementmap,fe.fog,fe.lights,{emissive:{value:new ye(0)},specular:{value:new ye(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:qe.meshphong_vert,fragmentShader:qe.meshphong_frag},standard:{uniforms:tn([fe.common,fe.envmap,fe.aomap,fe.lightmap,fe.emissivemap,fe.bumpmap,fe.normalmap,fe.displacementmap,fe.roughnessmap,fe.metalnessmap,fe.fog,fe.lights,{emissive:{value:new ye(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:qe.meshphysical_vert,fragmentShader:qe.meshphysical_frag},toon:{uniforms:tn([fe.common,fe.aomap,fe.lightmap,fe.emissivemap,fe.bumpmap,fe.normalmap,fe.displacementmap,fe.gradientmap,fe.fog,fe.lights,{emissive:{value:new ye(0)}}]),vertexShader:qe.meshtoon_vert,fragmentShader:qe.meshtoon_frag},matcap:{uniforms:tn([fe.common,fe.bumpmap,fe.normalmap,fe.displacementmap,fe.fog,{matcap:{value:null}}]),vertexShader:qe.meshmatcap_vert,fragmentShader:qe.meshmatcap_frag},points:{uniforms:tn([fe.points,fe.fog]),vertexShader:qe.points_vert,fragmentShader:qe.points_frag},dashed:{uniforms:tn([fe.common,fe.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:qe.linedashed_vert,fragmentShader:qe.linedashed_frag},depth:{uniforms:tn([fe.common,fe.displacementmap]),vertexShader:qe.depth_vert,fragmentShader:qe.depth_frag},normal:{uniforms:tn([fe.common,fe.bumpmap,fe.normalmap,fe.displacementmap,{opacity:{value:1}}]),vertexShader:qe.meshnormal_vert,fragmentShader:qe.meshnormal_frag},sprite:{uniforms:tn([fe.sprite,fe.fog]),vertexShader:qe.sprite_vert,fragmentShader:qe.sprite_frag},background:{uniforms:{uvTransform:{value:new Ve},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:qe.background_vert,fragmentShader:qe.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ve}},vertexShader:qe.backgroundCube_vert,fragmentShader:qe.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:qe.cube_vert,fragmentShader:qe.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:qe.equirect_vert,fragmentShader:qe.equirect_frag},distance:{uniforms:tn([fe.common,fe.displacementmap,{referencePosition:{value:new R},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:qe.distance_vert,fragmentShader:qe.distance_frag},shadow:{uniforms:tn([fe.lights,fe.fog,{color:{value:new ye(0)},opacity:{value:1}}]),vertexShader:qe.shadow_vert,fragmentShader:qe.shadow_frag}};di.physical={uniforms:tn([di.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ve},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ve},clearcoatNormalScale:{value:new le(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ve},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ve},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ve},sheen:{value:0},sheenColor:{value:new ye(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ve},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ve},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ve},transmissionSamplerSize:{value:new le},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ve},attenuationDistance:{value:0},attenuationColor:{value:new ye(0)},specularColor:{value:new ye(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ve},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ve},anisotropyVector:{value:new le},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ve}}]),vertexShader:qe.meshphysical_vert,fragmentShader:qe.meshphysical_frag};var bl={r:0,b:0,g:0},jm=new Fe,ef=new Ve;function qm(n,e,t,i,r,a){let s=new ye(0),o,c,l=r===!0?0:1,h=null,u=0,d=null;function p(f){let _=f.isScene===!0?f.background:null;if(_&&_.isTexture){let m=f.backgroundBlurriness>0;_=e.get(_,m)}return _}function g(f,_){f.getRGB(bl,jh(n)),t.buffers.color.setClear(bl.r,bl.g,bl.b,_,a)}return{getClearColor:function(){return s},setClearColor:function(f,_=1){s.set(f),l=_,g(s,l)},getClearAlpha:function(){return l},setClearAlpha:function(f){l=f,g(s,l)},render:function(f){let _=!1,m=p(f);m===null?g(s,l):m&&m.isColor&&(g(m,1),_=!0);let v=n.xr.getEnvironmentBlendMode();v==="additive"?t.buffers.color.setClear(0,0,0,1,a):v==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,a),(n.autoClear||_)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))},addToRenderList:function(f,_){let m=p(_);m&&(m.isCubeTexture||m.mapping===Ss)?(c===void 0&&(c=new Et(new vr(1,1,1),new sn({name:"BackgroundCubeMaterial",uniforms:Ir(di.backgroundCube.uniforms),vertexShader:di.backgroundCube.vertexShader,fragmentShader:di.backgroundCube.fragmentShader,side:en,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(v,x,y){this.matrixWorld.copyPosition(y.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(c)),c.material.uniforms.envMap.value=m,c.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(jm.makeRotationFromEuler(_.backgroundRotation)).transpose(),m.isCubeTexture&&m.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(ef),c.material.toneMapped=Qe.getTransfer(m.colorSpace)!==ot,h===m&&u===m.version&&d===n.toneMapping||(c.material.needsUpdate=!0,h=m,u=m.version,d=n.toneMapping),c.layers.enableAll(),f.unshift(c,c.geometry,c.material,0,0,null)):m&&m.isTexture&&(o===void 0&&(o=new Et(new Wn(2,2),new sn({name:"BackgroundMaterial",uniforms:Ir(di.background.uniforms),vertexShader:di.background.vertexShader,fragmentShader:di.background.fragmentShader,side:ma,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),o.geometry.deleteAttribute("normal"),Object.defineProperty(o.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(o)),o.material.uniforms.t2D.value=m,o.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,o.material.toneMapped=Qe.getTransfer(m.colorSpace)!==ot,m.matrixAutoUpdate===!0&&m.updateMatrix(),o.material.uniforms.uvTransform.value.copy(m.matrix),h===m&&u===m.version&&d===n.toneMapping||(o.material.needsUpdate=!0,h=m,u=m.version,d=n.toneMapping),o.layers.enableAll(),f.unshift(o,o.geometry,o.material,0,0,null))},dispose:function(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),o!==void 0&&(o.geometry.dispose(),o.material.dispose(),o=void 0)}}}function Ym(n,e){let t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},r=l(null),a=r,s=!1;function o(m){return n.bindVertexArray(m)}function c(m){return n.deleteVertexArray(m)}function l(m){let v=[],x=[],y=[];for(let S=0;S<t;S++)v[S]=0,x[S]=0,y[S]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:v,enabledAttributes:x,attributeDivisors:y,object:m,attributes:{},index:null}}function h(){let m=a.newAttributes;for(let v=0,x=m.length;v<x;v++)m[v]=0}function u(m){d(m,0)}function d(m,v){let x=a.newAttributes,y=a.enabledAttributes,S=a.attributeDivisors;x[m]=1,y[m]===0&&(n.enableVertexAttribArray(m),y[m]=1),S[m]!==v&&(n.vertexAttribDivisor(m,v),S[m]=v)}function p(){let m=a.newAttributes,v=a.enabledAttributes;for(let x=0,y=v.length;x<y;x++)v[x]!==m[x]&&(n.disableVertexAttribArray(x),v[x]=0)}function g(m,v,x,y,S,M,C){C===!0?n.vertexAttribIPointer(m,v,x,S,M):n.vertexAttribPointer(m,v,x,y,S,M)}function f(){_(),s=!0,a!==r&&(a=r,o(a.object))}function _(){r.geometry=null,r.program=null,r.wireframe=!1}return{setup:function(m,v,x,y,S){let M=!1,C=(function(U,N,w,D){let F=D.wireframe===!0,H=i[N.id];H===void 0&&(H={},i[N.id]=H);let k=U.isInstancedMesh===!0?U.id:0,V=H[k];V===void 0&&(V={},H[k]=V);let q=V[w.id];q===void 0&&(q={},V[w.id]=q);let Z=q[F];return Z===void 0&&(Z=l(n.createVertexArray()),q[F]=Z),Z})(m,y,x,v);a!==C&&(a=C,o(a.object)),M=(function(U,N,w,D){let F=a.attributes,H=N.attributes,k=0,V=w.getAttributes();for(let q in V)if(V[q].location>=0){let Z=F[q],se=H[q];if(se===void 0&&(q==="instanceMatrix"&&U.instanceMatrix&&(se=U.instanceMatrix),q==="instanceColor"&&U.instanceColor&&(se=U.instanceColor)),Z===void 0||Z.attribute!==se||se&&Z.data!==se.data)return!0;k++}return a.attributesNum!==k||a.index!==D})(m,y,x,S),M&&(function(U,N,w,D){let F={},H=N.attributes,k=0,V=w.getAttributes();for(let q in V)if(V[q].location>=0){let Z=H[q];Z===void 0&&(q==="instanceMatrix"&&U.instanceMatrix&&(Z=U.instanceMatrix),q==="instanceColor"&&U.instanceColor&&(Z=U.instanceColor));let se={};se.attribute=Z,Z&&Z.data&&(se.data=Z.data),F[q]=se,k++}a.attributes=F,a.attributesNum=k,a.index=D})(m,y,x,S),S!==null&&e.update(S,n.ELEMENT_ARRAY_BUFFER),(M||s)&&(s=!1,(function(U,N,w,D){h();let F=D.attributes,H=w.getAttributes(),k=N.defaultAttributeValues;for(let V in H){let q=H[V];if(q.location>=0){let Z=F[V];if(Z===void 0&&(V==="instanceMatrix"&&U.instanceMatrix&&(Z=U.instanceMatrix),V==="instanceColor"&&U.instanceColor&&(Z=U.instanceColor)),Z!==void 0){let se=Z.normalized,me=Z.itemSize,Ee=e.get(Z);if(Ee===void 0)continue;let _e=Ee.buffer,$=Ee.type,G=Ee.bytesPerElement,Q=$===n.INT||$===n.UNSIGNED_INT||Z.gpuType===hl;if(Z.isInterleavedBufferAttribute){let re=Z.data,ce=re.stride,be=Z.offset;if(re.isInstancedInterleavedBuffer){for(let ie=0;ie<q.locationSize;ie++)d(q.location+ie,re.meshPerAttribute);U.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=re.meshPerAttribute*re.count)}else for(let ie=0;ie<q.locationSize;ie++)u(q.location+ie);n.bindBuffer(n.ARRAY_BUFFER,_e);for(let ie=0;ie<q.locationSize;ie++)g(q.location+ie,me/q.locationSize,$,se,ce*G,(be+me/q.locationSize*ie)*G,Q)}else{if(Z.isInstancedBufferAttribute){for(let re=0;re<q.locationSize;re++)d(q.location+re,Z.meshPerAttribute);U.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=Z.meshPerAttribute*Z.count)}else for(let re=0;re<q.locationSize;re++)u(q.location+re);n.bindBuffer(n.ARRAY_BUFFER,_e);for(let re=0;re<q.locationSize;re++)g(q.location+re,me/q.locationSize,$,se,me*G,me/q.locationSize*re*G,Q)}}else if(k!==void 0){let se=k[V];if(se!==void 0)switch(se.length){case 2:n.vertexAttrib2fv(q.location,se);break;case 3:n.vertexAttrib3fv(q.location,se);break;case 4:n.vertexAttrib4fv(q.location,se);break;default:n.vertexAttrib1fv(q.location,se)}}}}p()})(m,v,x,y),S!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(S).buffer))},reset:f,resetDefaultState:_,dispose:function(){f();for(let m in i){let v=i[m];for(let x in v){let y=v[x];for(let S in y){let M=y[S];for(let C in M)c(M[C].object),delete M[C];delete y[S]}}delete i[m]}},releaseStatesOfGeometry:function(m){if(i[m.id]===void 0)return;let v=i[m.id];for(let x in v){let y=v[x];for(let S in y){let M=y[S];for(let C in M)c(M[C].object),delete M[C];delete y[S]}}delete i[m.id]},releaseStatesOfObject:function(m){for(let v in i){let x=i[v],y=m.isInstancedMesh===!0?m.id:0,S=x[y];if(S!==void 0){for(let M in S){let C=S[M];for(let U in C)c(C[U].object),delete C[U];delete S[M]}delete x[y],Object.keys(x).length===0&&delete i[v]}}},releaseStatesOfProgram:function(m){for(let v in i){let x=i[v];for(let y in x){let S=x[y];if(S[m.id]===void 0)continue;let M=S[m.id];for(let C in M)c(M[C].object),delete M[C];delete S[m.id]}}},initAttributes:h,enableAttribute:u,disableUnusedAttributes:p}}function Zm(n,e,t){let i;this.setMode=function(r){i=r},this.render=function(r,a){n.drawArrays(i,r,a),t.update(a,i,1)},this.renderInstances=function(r,a,s){s!==0&&(n.drawArraysInstanced(i,r,a,s),t.update(a,i,s))},this.renderMultiDraw=function(r,a,s){if(s===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,r,0,a,0,s);let o=0;for(let c=0;c<s;c++)o+=a[c];t.update(o,i,1)}}function Jm(n,e,t,i){let r;function a(h){if(h==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";h="mediump"}return h==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let s=t.precision!==void 0?t.precision:"highp",o=a(s);o!==s&&(De("WebGLRenderer:",s,"not supported, using",o,"instead."),s=o);let c=t.logarithmicDepthBuffer===!0,l=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control");return t.reversedDepthBuffer===!0&&l===!1&&De("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),{isWebGL2:!0,getMaxAnisotropy:function(){if(r!==void 0)return r;if(e.has("EXT_texture_filter_anisotropic")===!0){let h=e.get("EXT_texture_filter_anisotropic");r=n.getParameter(h.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else r=0;return r},getMaxPrecision:a,textureFormatReadable:function(h){return h===Yn||i.convert(h)===n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(h){let u=h===hi&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(h!==Sn&&i.convert(h)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&h!==In&&!u)},precision:s,logarithmicDepthBuffer:c,reversedDepthBuffer:l,maxTextures:n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),maxVertexTextures:n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),maxTextureSize:n.getParameter(n.MAX_TEXTURE_SIZE),maxCubemapSize:n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),maxAttributes:n.getParameter(n.MAX_VERTEX_ATTRIBS),maxVertexUniforms:n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),maxVaryings:n.getParameter(n.MAX_VARYING_VECTORS),maxFragmentUniforms:n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),maxSamples:n.getParameter(n.MAX_SAMPLES),samples:n.getParameter(n.SAMPLES)}}function Km(n){let e=this,t=null,i=0,r=!1,a=!1,s=new ri,o=new Ve,c={value:null,needsUpdate:!1};function l(h,u,d,p){let g=h!==null?h.length:0,f=null;if(g!==0){if(f=c.value,p!==!0||f===null){let _=d+4*g,m=u.matrixWorldInverse;o.getNormalMatrix(m),(f===null||f.length<_)&&(f=new Float32Array(_));for(let v=0,x=d;v!==g;++v,x+=4)s.copy(h[v]).applyMatrix4(m,o),s.normal.toArray(f,x),f[x+3]=s.constant}c.value=f,c.needsUpdate=!0}return e.numPlanes=g,e.numIntersection=0,f}this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(h,u){let d=h.length!==0||u||i!==0||r;return r=u,i=h.length,d},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(h,u){t=l(h,u,0)},this.setState=function(h,u,d){let p=h.clippingPlanes,g=h.clipIntersection,f=h.clipShadows,_=n.get(h);if(!r||p===null||p.length===0||a&&!f)a?l(null):(function(){c.value!==t&&(c.value=t,c.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0})();else{let m=a?0:i,v=4*m,x=_.clippingState||null;c.value=x,x=l(p,u,v,d);for(let y=0;y!==v;++y)x[y]=t[y];_.clippingState=x,this.numIntersection=g?this.numPlanes:0,this.numPlanes+=m}}}ef.set(-1,0,0,0,1,0,0,0,1);var Ip=[.125,.215,.35,.446,.526,.582],Es=20,ws=new Ii,Lp=new ye,eu=null,tu=0,nu=0,iu=!1,$m=new R,Tl=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._sigmas=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,i=.1,r=100,a={}){let{size:s=256,position:o=$m}=a;eu=this._renderer.getRenderTarget(),tu=this._renderer.getActiveCubeFace(),nu=this._renderer.getActiveMipmapLevel(),iu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(s);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(e,i,r,c,o),t>0&&this._blur(c,0,0,t),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Up(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Np(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(eu,tu,nu),this._renderer.xr.enabled=iu,e.scissorTest=!1,Sa(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===_a||e.mapping===Er?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),eu=this._renderer.getRenderTarget(),tu=this._renderer.getActiveCubeFace(),nu=this._renderer.getActiveMipmapLevel(),iu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=t||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:Tt,minFilter:Tt,generateMipmaps:!1,type:hi,format:Yn,colorSpace:$a,depthBuffer:!1},r=Dp(e,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Dp(e,t,i);let{_lodMax:a}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods,sigmas:this._sigmas}=(function(s){let o=[],c=[],l=[],h=s,u=s-4+1+Ip.length;for(let d=0;d<u;d++){let p=Math.pow(2,h);o.push(p);let g=1/p;d>s-4?g=Ip[d-s+4-1]:d===0&&(g=0),c.push(g);let f=1/(p-2),_=-f,m=1+f,v=[_,_,m,_,m,m,_,_,m,m,_,m],x=6,y=6,S=3,M=2,C=1,U=new Float32Array(S*y*x),N=new Float32Array(M*y*x),w=new Float32Array(C*y*x);for(let F=0;F<x;F++){let H=F%3*2/3-1,k=F>2?0:-1,V=[H,k,0,H+2/3,k,0,H+2/3,k+1,0,H,k,0,H+2/3,k+1,0,H,k+1,0];U.set(V,S*y*F),N.set(v,M*y*F);let q=[F,F,F,F,F,F];w.set(q,C*y*F)}let D=new ht;D.setAttribute("position",new hn(U,S)),D.setAttribute("uv",new hn(N,M)),D.setAttribute("faceIndex",new hn(w,C)),l.push(new Et(D,null)),h>4&&h--}return{lodMeshes:l,sizeLods:o,sigmas:c}})(a)),this._blurMaterial=(function(s,o,c){let l=new Float32Array(Es),h=new R(0,1,0);return new sn({name:"SphericalGaussianBlur",defines:{n:Es,CUBEUV_TEXEL_WIDTH:1/o,CUBEUV_TEXEL_HEIGHT:1/c,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:l},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:h}},vertexShader:El(),fragmentShader:`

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
		`,blending:ci,depthTest:!1,depthWrite:!1})})(a,e,t),this._ggxMaterial=(function(s,o,c){return new sn({name:"PMREMGGXConvolution",defines:{GGX_SAMPLES:256,CUBEUV_TEXEL_WIDTH:1/o,CUBEUV_TEXEL_HEIGHT:1/c,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:El(),fragmentShader:`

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
		`,blending:ci,depthTest:!1,depthWrite:!1})})(a,e,t)}return r}_compileMaterial(e){let t=new Et(new ht,e);this._renderer.compile(t,ws)}_sceneToCubeUV(e,t,i,r,a){let s=new jt(90,1,t,i),o=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],l=this._renderer,h=l.autoClear,u=l.toneMapping;l.getClearColor(Lp),l.toneMapping=jn,l.autoClear=!1,l.state.buffers.depth.getReversed()&&(l.setRenderTarget(r),l.clearDepth(),l.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new Et(new vr,new Yt({name:"PMREM.Background",side:en,depthWrite:!1,depthTest:!1})));let d=this._backgroundBox,p=d.material,g=!1,f=e.background;f?f.isColor&&(p.color.copy(f),e.background=null,g=!0):(p.color.copy(Lp),g=!0);for(let _=0;_<6;_++){let m=_%3;m===0?(s.up.set(0,o[_],0),s.position.set(a.x,a.y,a.z),s.lookAt(a.x+c[_],a.y,a.z)):m===1?(s.up.set(0,0,o[_]),s.position.set(a.x,a.y,a.z),s.lookAt(a.x,a.y+c[_],a.z)):(s.up.set(0,o[_],0),s.position.set(a.x,a.y,a.z),s.lookAt(a.x,a.y,a.z+c[_]));let v=this._cubeSize;Sa(r,m*v,_>2?v:0,v,v),l.setRenderTarget(r),g&&l.render(d,s),l.render(e,s)}l.toneMapping=u,l.autoClear=h,e.background=f}_textureToCubeUV(e,t){let i=this._renderer,r=e.mapping===_a||e.mapping===Er;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=Up()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Np());let a=r?this._cubemapMaterial:this._equirectMaterial,s=this._lodMeshes[0];s.material=a,a.uniforms.envMap.value=e;let o=this._cubeSize;Sa(t,0,0,3*o,2*o),i.setRenderTarget(t),i.render(s,ws)}_applyPMREM(e){let t=this._renderer,i=t.autoClear;t.autoClear=!1;let r=this._lodMeshes.length;for(let a=1;a<r;a++)this._applyGGXFilter(e,a-1,a);t.autoClear=i}_applyGGXFilter(e,t,i){let r=this._renderer,a=this._pingPongRenderTarget,s=this._ggxMaterial,o=this._lodMeshes[i];o.material=s;let c=s.uniforms,l=i/(this._lodMeshes.length-1),h=t/(this._lodMeshes.length-1),u=Math.sqrt(l*l-h*h)*(0+1.25*l),{_lodMax:d}=this,p=this._sizeLods[i],g=3*p*(i>d-4?i-d+4:0),f=4*(this._cubeSize-p);c.envMap.value=e.texture,c.roughness.value=u,c.mipInt.value=d-t,Sa(a,g,f,3*p,2*p),r.setRenderTarget(a),r.render(o,ws),c.envMap.value=a.texture,c.roughness.value=0,c.mipInt.value=d-i,Sa(e,g,f,3*p,2*p),r.setRenderTarget(e),r.render(o,ws)}_blur(e,t,i,r,a){let s=this._pingPongRenderTarget;this._halfBlur(e,s,t,i,r,"latitudinal",a),this._halfBlur(s,e,i,i,r,"longitudinal",a)}_halfBlur(e,t,i,r,a,s,o){let c=this._renderer,l=this._blurMaterial;s!=="latitudinal"&&s!=="longitudinal"&&Ne("blur direction must be either latitudinal or longitudinal!");let h=this._lodMeshes[r];h.material=l;let u=l.uniforms,d=this._sizeLods[i]-1,p=isFinite(a)?Math.PI/(2*d):2*Math.PI/39,g=a/p,f=isFinite(a)?1+Math.floor(3*g):Es;f>Es&&De(`sigmaRadians, ${a}, is too large and will clip, as it requested ${f} samples when the maximum is set to 20`);let _=[],m=0;for(let y=0;y<Es;++y){let S=y/g,M=Math.exp(-S*S/2);_.push(M),y===0?m+=M:y<f&&(m+=2*M)}for(let y=0;y<_.length;y++)_[y]=_[y]/m;u.envMap.value=e.texture,u.samples.value=f,u.weights.value=_,u.latitudinal.value=s==="latitudinal",o&&(u.poleAxis.value=o);let{_lodMax:v}=this;u.dTheta.value=p,u.mipInt.value=v-i;let x=this._sizeLods[r];Sa(t,3*x*(r>v-4?r-v+4:0),4*(this._cubeSize-x),3*x,2*x),c.setRenderTarget(t),c.render(h,ws)}};function Dp(n,e,t){let i=new yn(n,e,t);return i.texture.mapping=Ss,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Sa(n,e,t,i,r){n.viewport.set(e,t,i,r),n.scissor.set(e,t,i,r)}function Np(){return new sn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:El(),fragmentShader:`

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
		`,blending:ci,depthTest:!1,depthWrite:!1})}function Up(){return new sn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:El(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:ci,depthTest:!1,depthWrite:!1})}function El(){return`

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
	`}var wl=class extends yn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},r=[i,i,i,i,i,i];this.texture=new os(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new vr(5,5,5),a=new sn({name:"CubemapFromEquirect",uniforms:Ir(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:en,blending:ci});a.uniforms.tEquirect.value=t;let s=new Et(r,a),o=t.minFilter;return t.minFilter===qn&&(t.minFilter=Tt),new il(1,10,this).update(e,s),t.minFilter=o,s.geometry.dispose(),s.material.dispose(),this}clear(e,t=!0,i=!0,r=!0){let a=e.getRenderTarget();for(let s=0;s<6;s++)e.setRenderTarget(this,s),e.clear(t,i,r);e.setRenderTarget(a)}};function Qm(n){let e=new WeakMap,t=new WeakMap,i=null;function r(o,c){return c===ol?o.mapping=_a:c===ll&&(o.mapping=Er),o}function a(o){let c=o.target;c.removeEventListener("dispose",a);let l=e.get(c);l!==void 0&&(e.delete(c),l.dispose())}function s(o){let c=o.target;c.removeEventListener("dispose",s);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}return{get:function(o,c=!1){return o==null?null:c?(function(l){if(l&&l.isTexture){let h=l.mapping,u=h===ol||h===ll,d=h===_a||h===Er;if(u||d){let p=t.get(l),g=p!==void 0?p.texture.pmremVersion:0;if(l.isRenderTargetTexture&&l.pmremVersion!==g)return i===null&&(i=new Tl(n)),p=u?i.fromEquirectangular(l,p):i.fromCubemap(l,p),p.texture.pmremVersion=l.pmremVersion,t.set(l,p),p.texture;if(p!==void 0)return p.texture;{let f=l.image;return u&&f&&f.height>0||d&&f&&(function(_){let m=0,v=6;for(let x=0;x<v;x++)_[x]!==void 0&&m++;return m===v})(f)?(i===null&&(i=new Tl(n)),p=u?i.fromEquirectangular(l):i.fromCubemap(l),p.texture.pmremVersion=l.pmremVersion,t.set(l,p),l.addEventListener("dispose",s),p.texture):null}}}return l})(o):(function(l){if(l&&l.isTexture){let h=l.mapping;if(h===ol||h===ll){if(e.has(l))return r(e.get(l).texture,l.mapping);{let u=l.image;if(u&&u.height>0){let d=new wl(u.height);return d.fromEquirectangularTexture(n,l),e.set(l,d),l.addEventListener("dispose",a),r(d.texture,l.mapping)}return null}}}return l})(o)},dispose:function(){e=new WeakMap,t=new WeakMap,i!==null&&(i.dispose(),i=null)}}}function eg(n){let e={};function t(i){if(e[i]!==void 0)return e[i];let r=n.getExtension(i);return e[i]=r,r}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){let r=t(i);return r===null&&mr("WebGLRenderer: "+i+" extension not supported."),r}}}function tg(n,e,t,i){let r={},a=new WeakMap;function s(c){let l=c.target;l.index!==null&&e.remove(l.index);for(let u in l.attributes)e.remove(l.attributes[u]);l.removeEventListener("dispose",s),delete r[l.id];let h=a.get(l);h&&(e.remove(h),a.delete(l)),i.releaseStatesOfGeometry(l),l.isInstancedBufferGeometry===!0&&delete l._maxInstanceCount,t.memory.geometries--}function o(c){let l=[],h=c.index,u=c.attributes.position,d=0;if(u===void 0)return;if(h!==null){let f=h.array;d=h.version;for(let _=0,m=f.length;_<m;_+=3){let v=f[_+0],x=f[_+1],y=f[_+2];l.push(v,x,x,y,y,v)}}else{let f=u.array;d=u.version;for(let _=0,m=f.length/3-1;_<m;_+=3){let v=_+0,x=_+1,y=_+2;l.push(v,x,x,y,y,v)}}let p=new(u.count>=65535?rs:is)(l,1);p.version=d;let g=a.get(c);g&&e.remove(g),a.set(c,p)}return{get:function(c,l){return r[l.id]===!0||(l.addEventListener("dispose",s),r[l.id]=!0,t.memory.geometries++),l},update:function(c){let l=c.attributes;for(let h in l)e.update(l[h],n.ARRAY_BUFFER)},getWireframeAttribute:function(c){let l=a.get(c);if(l){let h=c.index;h!==null&&l.version<h.version&&o(c)}else o(c);return a.get(c)}}}function ng(n,e,t){let i,r,a;this.setMode=function(s){i=s},this.setIndex=function(s){r=s.type,a=s.bytesPerElement},this.render=function(s,o){n.drawElements(i,o,r,s*a),t.update(o,i,1)},this.renderInstances=function(s,o,c){c!==0&&(n.drawElementsInstanced(i,o,r,s*a,c),t.update(o,i,c))},this.renderMultiDraw=function(s,o,c){if(c===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,o,0,r,s,0,c);let l=0;for(let h=0;h<c;h++)l+=o[h];t.update(l,i,1)}}function ig(n){let e={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:{geometries:0,textures:0},render:e,programs:null,autoReset:!0,reset:function(){e.calls=0,e.triangles=0,e.points=0,e.lines=0},update:function(t,i,r){switch(e.calls++,i){case n.TRIANGLES:e.triangles+=r*(t/3);break;case n.LINES:e.lines+=r*(t/2);break;case n.LINE_STRIP:e.lines+=r*(t-1);break;case n.LINE_LOOP:e.lines+=r*t;break;case n.POINTS:e.points+=r*t;break;default:Ne("WebGLInfo: Unknown draw mode:",i)}}}}function rg(n,e,t){let i=new WeakMap,r=new ut;return{update:function(a,s,o){let c=a.morphTargetInfluences,l=s.morphAttributes.position||s.morphAttributes.normal||s.morphAttributes.color,h=l!==void 0?l.length:0,u=i.get(s);if(u===void 0||u.count!==h){let U=function(){M.dispose(),i.delete(s),s.removeEventListener("dispose",U)};u!==void 0&&u.texture.dispose();let d=s.morphAttributes.position!==void 0,p=s.morphAttributes.normal!==void 0,g=s.morphAttributes.color!==void 0,f=s.morphAttributes.position||[],_=s.morphAttributes.normal||[],m=s.morphAttributes.color||[],v=0;d===!0&&(v=1),p===!0&&(v=2),g===!0&&(v=3);let x=s.attributes.position.count*v,y=1;x>e.maxTextureSize&&(y=Math.ceil(x/e.maxTextureSize),x=e.maxTextureSize);let S=new Float32Array(x*y*4*h),M=new ts(S,x,y,h);M.type=In,M.needsUpdate=!0;let C=4*v;for(let N=0;N<h;N++){let w=f[N],D=_[N],F=m[N],H=x*y*4*N;for(let k=0;k<w.count;k++){let V=k*C;d===!0&&(r.fromBufferAttribute(w,k),S[H+V+0]=r.x,S[H+V+1]=r.y,S[H+V+2]=r.z,S[H+V+3]=0),p===!0&&(r.fromBufferAttribute(D,k),S[H+V+4]=r.x,S[H+V+5]=r.y,S[H+V+6]=r.z,S[H+V+7]=0),g===!0&&(r.fromBufferAttribute(F,k),S[H+V+8]=r.x,S[H+V+9]=r.y,S[H+V+10]=r.z,S[H+V+11]=F.itemSize===4?r.w:1)}}u={count:h,texture:M,size:new le(x,y)},i.set(s,u),s.addEventListener("dispose",U)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)o.getUniforms().setValue(n,"morphTexture",a.morphTexture,t);else{let d=0;for(let g=0;g<c.length;g++)d+=c[g];let p=s.morphTargetsRelative?1:1-d;o.getUniforms().setValue(n,"morphTargetBaseInfluence",p),o.getUniforms().setValue(n,"morphTargetInfluences",c)}o.getUniforms().setValue(n,"morphTargetsTexture",u.texture,t),o.getUniforms().setValue(n,"morphTargetsTextureSize",u.size)}}}function ag(n,e,t,i,r){let a=new WeakMap;function s(o){let c=o.target;c.removeEventListener("dispose",s),i.releaseStatesOfObject(c),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:function(o){let c=r.render.frame,l=o.geometry,h=e.get(o,l);if(a.get(h)!==c&&(e.update(h),a.set(h,c)),o.isInstancedMesh&&(o.hasEventListener("dispose",s)===!1&&o.addEventListener("dispose",s),a.get(o)!==c&&(t.update(o.instanceMatrix,n.ARRAY_BUFFER),o.instanceColor!==null&&t.update(o.instanceColor,n.ARRAY_BUFFER),a.set(o,c))),o.isSkinnedMesh){let u=o.skeleton;a.get(u)!==c&&(u.update(),a.set(u,c))}return h},dispose:function(){a=new WeakMap}}}var sg={[Qc]:"LINEAR_TONE_MAPPING",[eh]:"REINHARD_TONE_MAPPING",[th]:"CINEON_TONE_MAPPING",[va]:"ACES_FILMIC_TONE_MAPPING",[ih]:"AGX_TONE_MAPPING",[rh]:"NEUTRAL_TONE_MAPPING",[nh]:"CUSTOM_TONE_MAPPING"};function og(n,e,t,i,r,a){let s=new yn(e,t,{type:n,depthBuffer:r,stencilBuffer:a,samples:i?4:0,depthTexture:r?new Ci(e,t):void 0}),o=new yn(e,t,{type:hi,depthBuffer:!1,stencilBuffer:!1}),c=new ht;c.setAttribute("position",new Le([-1,3,0,-1,-1,0,3,-1,0],3)),c.setAttribute("uv",new Le([0,2,0,0,2,0],2));let l=new Wo({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),h=new Et(c,l),u=new Ii(-1,1,1,-1,0,1),d,p=null,g=null,f=!1,_=null,m=[],v=!1;this.setSize=function(x,y){s.setSize(x,y),o.setSize(x,y);for(let S=0;S<m.length;S++){let M=m[S];M.setSize&&M.setSize(x,y)}},this.setEffects=function(x){m=x,v=m.length>0&&m[0].isRenderPass===!0;let y=s.width,S=s.height;for(let M=0;M<m.length;M++){let C=m[M];C.setSize&&C.setSize(y,S)}},this.begin=function(x,y){if(f||x.toneMapping===jn&&m.length===0)return!1;if(_=y,y!==null){let S=y.width,M=y.height;s.width===S&&s.height===M||this.setSize(S,M)}return v===!1&&x.setRenderTarget(s),d=x.toneMapping,x.toneMapping=jn,!0},this.hasRenderPass=function(){return v},this.end=function(x,y){x.toneMapping=d,f=!0;let S=s,M=o;for(let C=0;C<m.length;C++){let U=m[C];if(U.enabled!==!1&&(U.render(x,M,S,y),U.needsSwap!==!1)){let N=S;S=M,M=N}}if(p!==x.outputColorSpace||g!==x.toneMapping){p=x.outputColorSpace,g=x.toneMapping,l.defines={},Qe.getTransfer(p)===ot&&(l.defines.SRGB_TRANSFER="");let C=sg[g];C&&(l.defines[C]=""),l.needsUpdate=!0}l.uniforms.tDiffuse.value=S.texture,x.setRenderTarget(_),x.render(h,u),_=null,f=!1},this.isCompositing=function(){return f},this.dispose=function(){s.depthTexture&&s.depthTexture.dispose(),s.dispose(),o.dispose(),c.dispose(),l.dispose()}}var tf=new cn,su=new Ci(1,1),nf=new ts,rf=new Co,af=new os,Fp=[],Op=[],Bp=new Float32Array(16),zp=new Float32Array(9),kp=new Float32Array(4);function Ea(n,e,t){let i=n[0];if(i<=0||i>0)return n;let r=e*t,a=Fp[r];if(a===void 0&&(a=new Float32Array(r),Fp[r]=a),e!==0){i.toArray(a,0);for(let s=1,o=0;s!==e;++s)o+=t,n[s].toArray(a,o)}return a}function kt(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function Gt(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function Al(n,e){let t=Op[e];t===void 0&&(t=new Int32Array(e),Op[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function lg(n,e){let t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function cg(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(kt(t,e))return;n.uniform2fv(this.addr,e),Gt(t,e)}}function hg(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)t[0]===e.r&&t[1]===e.g&&t[2]===e.b||(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(kt(t,e))return;n.uniform3fv(this.addr,e),Gt(t,e)}}function ug(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(kt(t,e))return;n.uniform4fv(this.addr,e),Gt(t,e)}}function dg(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(kt(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),Gt(t,e)}else{if(kt(t,i))return;kp.set(i),n.uniformMatrix2fv(this.addr,!1,kp),Gt(t,i)}}function pg(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(kt(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),Gt(t,e)}else{if(kt(t,i))return;zp.set(i),n.uniformMatrix3fv(this.addr,!1,zp),Gt(t,i)}}function fg(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(kt(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),Gt(t,e)}else{if(kt(t,i))return;Bp.set(i),n.uniformMatrix4fv(this.addr,!1,Bp),Gt(t,i)}}function mg(n,e){let t=this.cache;t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function gg(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(kt(t,e))return;n.uniform2iv(this.addr,e),Gt(t,e)}}function vg(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(kt(t,e))return;n.uniform3iv(this.addr,e),Gt(t,e)}}function _g(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(kt(t,e))return;n.uniform4iv(this.addr,e),Gt(t,e)}}function xg(n,e){let t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function yg(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y||(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(kt(t,e))return;n.uniform2uiv(this.addr,e),Gt(t,e)}}function Mg(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z||(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(kt(t,e))return;n.uniform3uiv(this.addr,e),Gt(t,e)}}function bg(n,e){let t=this.cache;if(e.x!==void 0)t[0]===e.x&&t[1]===e.y&&t[2]===e.z&&t[3]===e.w||(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(kt(t,e))return;n.uniform4uiv(this.addr,e),Gt(t,e)}}function Sg(n,e,t){let i=this.cache,r=t.allocateTextureUnit(),a;i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),this.type===n.SAMPLER_2D_SHADOW?(su.compareFunction=t.isReversedDepthBuffer()?Ml:yl,a=su):a=tf,t.setTexture2D(e||a,r)}function Tg(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture3D(e||rf,r)}function Eg(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTextureCube(e||af,r)}function wg(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture2DArray(e||nf,r)}function Ag(n,e){n.uniform1fv(this.addr,e)}function Cg(n,e){let t=Ea(e,this.size,2);n.uniform2fv(this.addr,t)}function Rg(n,e){let t=Ea(e,this.size,3);n.uniform3fv(this.addr,t)}function Pg(n,e){let t=Ea(e,this.size,4);n.uniform4fv(this.addr,t)}function Ig(n,e){let t=Ea(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function Lg(n,e){let t=Ea(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function Dg(n,e){let t=Ea(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function Ng(n,e){n.uniform1iv(this.addr,e)}function Ug(n,e){n.uniform2iv(this.addr,e)}function Fg(n,e){n.uniform3iv(this.addr,e)}function Og(n,e){n.uniform4iv(this.addr,e)}function Bg(n,e){n.uniform1uiv(this.addr,e)}function zg(n,e){n.uniform2uiv(this.addr,e)}function kg(n,e){n.uniform3uiv(this.addr,e)}function Gg(n,e){n.uniform4uiv(this.addr,e)}function Hg(n,e,t){let i=this.cache,r=e.length,a=Al(t,r),s;kt(i,a)||(n.uniform1iv(this.addr,a),Gt(i,a)),s=this.type===n.SAMPLER_2D_SHADOW?su:tf;for(let o=0;o!==r;++o)t.setTexture2D(e[o]||s,a[o])}function Vg(n,e,t){let i=this.cache,r=e.length,a=Al(t,r);kt(i,a)||(n.uniform1iv(this.addr,a),Gt(i,a));for(let s=0;s!==r;++s)t.setTexture3D(e[s]||rf,a[s])}function Wg(n,e,t){let i=this.cache,r=e.length,a=Al(t,r);kt(i,a)||(n.uniform1iv(this.addr,a),Gt(i,a));for(let s=0;s!==r;++s)t.setTextureCube(e[s]||af,a[s])}function Xg(n,e,t){let i=this.cache,r=e.length,a=Al(t,r);kt(i,a)||(n.uniform1iv(this.addr,a),Gt(i,a));for(let s=0;s!==r;++s)t.setTexture2DArray(e[s]||nf,a[s])}var ou=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=(function(r){switch(r){case 5126:return lg;case 35664:return cg;case 35665:return hg;case 35666:return ug;case 35674:return dg;case 35675:return pg;case 35676:return fg;case 5124:case 35670:return mg;case 35667:case 35671:return gg;case 35668:case 35672:return vg;case 35669:case 35673:return _g;case 5125:return xg;case 36294:return yg;case 36295:return Mg;case 36296:return bg;case 35678:case 36198:case 36298:case 36306:case 35682:return Sg;case 35679:case 36299:case 36307:return Tg;case 35680:case 36300:case 36308:case 36293:return Eg;case 36289:case 36303:case 36311:case 36292:return wg}})(t.type)}},lu=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=(function(r){switch(r){case 5126:return Ag;case 35664:return Cg;case 35665:return Rg;case 35666:return Pg;case 35674:return Ig;case 35675:return Lg;case 35676:return Dg;case 5124:case 35670:return Ng;case 35667:case 35671:return Ug;case 35668:case 35672:return Fg;case 35669:case 35673:return Og;case 5125:return Bg;case 36294:return zg;case 36295:return kg;case 36296:return Gg;case 35678:case 36198:case 36298:case 36306:case 35682:return Hg;case 35679:case 36299:case 36307:return Vg;case 35680:case 36300:case 36308:case 36293:return Wg;case 36289:case 36303:case 36311:case 36292:return Xg}})(t.type)}},cu=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){let r=this.seq;for(let a=0,s=r.length;a!==s;++a){let o=r[a];o.setValue(e,t[o.id],i)}}},ru=/(\w+)(\])?(\[|\.)?/g;function Gp(n,e){n.seq.push(e),n.map[e.id]=e}function jg(n,e,t){let i=n.name,r=i.length;for(ru.lastIndex=0;;){let a=ru.exec(i),s=ru.lastIndex,o=a[1],c=a[2]==="]",l=a[3];if(c&&(o|=0),l===void 0||l==="["&&s+2===r){Gp(t,l===void 0?new ou(o,n,e):new lu(o,n,e));break}{let h=t.map[o];h===void 0&&(h=new cu(o),Gp(t,h)),t=h}}}var Ta=class{constructor(e,t){this.seq=[],this.map={};let i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let o=e.getActiveUniform(t,s);jg(o,e.getUniformLocation(t,o.name),this)}let r=[],a=[];for(let s of this.seq)s.type===e.SAMPLER_2D_SHADOW||s.type===e.SAMPLER_CUBE_SHADOW||s.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(s):a.push(s);r.length>0&&(this.seq=r.concat(a))}setValue(e,t,i,r){let a=this.map[t];a!==void 0&&a.setValue(e,i,r)}setOptional(e,t,i){let r=t[i];r!==void 0&&this.setValue(e,i,r)}static upload(e,t,i,r){for(let a=0,s=t.length;a!==s;++a){let o=t[a],c=i[o.id];c.needsUpdate!==!1&&o.setValue(e,c.value,r)}}static seqWithValue(e,t){let i=[];for(let r=0,a=e.length;r!==a;++r){let s=e[r];s.id in t&&i.push(s)}return i}};function Hp(n,e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}var qg=0,Vp=new Ve;function Wp(n,e,t){let i=n.getShaderParameter(e,n.COMPILE_STATUS),r=(n.getShaderInfoLog(e)||"").trim();if(i&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let s=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+(function(o,c){let l=o.split(`
`),h=[],u=Math.max(c-6,0),d=Math.min(c+6,l.length);for(let p=u;p<d;p++){let g=p+1;h.push(`${g===c?">":" "} ${g}: ${l[p]}`)}return h.join(`
`)})(n.getShaderSource(e),s)}return r}function Yg(n,e){let t=(function(i){Qe._getMatrix(Vp,Qe.workingColorSpace,i);let r=`mat3( ${Vp.elements.map(a=>a.toFixed(4))} )`;switch(Qe.getTransfer(i)){case Qa:return[r,"LinearTransferOETF"];case ot:return[r,"sRGBTransferOETF"];default:return De("WebGLProgram: Unsupported color space: ",i),[r,"LinearTransferOETF"]}})(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}var Zg={[Qc]:"Linear",[eh]:"Reinhard",[th]:"Cineon",[va]:"ACESFilmic",[ih]:"AgX",[rh]:"Neutral",[nh]:"Custom"};function Jg(n,e){let t=Zg[e];return t===void 0?(De("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+n+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var Sl=new R;function Kg(){return Qe.getLuminanceCoefficients(Sl),["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${Sl.x.toFixed(4)}, ${Sl.y.toFixed(4)}, ${Sl.z.toFixed(4)} );`,"	return dot( weights, rgb );","}"].join(`
`)}function As(n){return n!==""}function Xp(n,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function jp(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var $g=/^[ \t]*#include +<([\w\d./]+)>/gm;function hu(n){return n.replace($g,e0)}var Qg=new Map;function e0(n,e){let t=qe[e];if(t===void 0){let i=Qg.get(e);if(i===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");t=qe[i],De('WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i)}return hu(t)}var t0=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function qp(n){return n.replace(t0,n0)}function n0(n,e,t,i){let r="";for(let a=parseInt(e);a<parseInt(t);a++)r+=i.replace(/\[\s*i\s*\]/g,"[ "+a+" ]").replace(/UNROLLED_LOOP_INDEX/g,a);return r}function Yp(n){let e=`precision ${n.precision} float;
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
#define LOW_PRECISION`),e}var i0={[Sr]:"SHADOWMAP_TYPE_PCF",[fa]:"SHADOWMAP_TYPE_VSM"},r0={[_a]:"ENVMAP_TYPE_CUBE",[Er]:"ENVMAP_TYPE_CUBE",[Ss]:"ENVMAP_TYPE_CUBE_UV"},a0={[Er]:"ENVMAP_MODE_REFRACTION"},s0={[lp]:"ENVMAP_BLENDING_MULTIPLY",[cp]:"ENVMAP_BLENDING_MIX",[hp]:"ENVMAP_BLENDING_ADD"};function o0(n,e,t,i){let r=n.getContext(),a=t.defines,s=t.vertexShader,o=t.fragmentShader,c=(function(D){return i0[D.shadowMapType]||"SHADOWMAP_TYPE_BASIC"})(t),l=(function(D){return D.envMap===!1?"ENVMAP_TYPE_CUBE":r0[D.envMapMode]||"ENVMAP_TYPE_CUBE"})(t),h=(function(D){return D.envMap===!1?"ENVMAP_MODE_REFLECTION":a0[D.envMapMode]||"ENVMAP_MODE_REFLECTION"})(t),u=(function(D){return D.envMap===!1?"ENVMAP_BLENDING_NONE":s0[D.combine]||"ENVMAP_BLENDING_NONE"})(t),d=(function(D){let F=D.envMapCubeUVHeight;if(F===null)return null;let H=Math.log2(F)-2,k=1/F;return{texelWidth:1/(3*Math.max(Math.pow(2,H),112)),texelHeight:k,maxMip:H}})(t),p=(function(D){return[D.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",D.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(As).join(`
`)})(t),g=(function(D){let F=[];for(let H in D){let k=D[H];k!==!1&&F.push("#define "+H+" "+k)}return F.join(`
`)})(a),f=r.createProgram(),_,m,v=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(_=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(As).join(`
`),_.length>0&&(_+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(As).join(`
`),m.length>0&&(m+=`
`)):(_=[Yp(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(As).join(`
`),m=[Yp(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.numLightProbeGrids>0?"#define USE_LIGHT_PROBES_GRID":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==jn?"#define TONE_MAPPING":"",t.toneMapping!==jn?qe.tonemapping_pars_fragment:"",t.toneMapping!==jn?Jg("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",qe.colorspace_pars_fragment,Yg("linearToOutputTexel",t.outputColorSpace),Kg(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(As).join(`
`)),s=hu(s),s=Xp(s,t),s=jp(s,t),o=hu(o),o=Xp(o,t),o=jp(o,t),s=qp(s),o=qp(o),t.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,_=[p,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,m=["#define varying in",t.glslVersion===Vh?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Vh?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let x=v+_+s,y=v+m+o,S=Hp(r,r.VERTEX_SHADER,x),M=Hp(r,r.FRAGMENT_SHADER,y);function C(D){if(n.debug.checkShaderErrors){let F=r.getProgramInfoLog(f)||"",H=r.getShaderInfoLog(S)||"",k=r.getShaderInfoLog(M)||"",V=F.trim(),q=H.trim(),Z=k.trim(),se=!0,me=!0;if(r.getProgramParameter(f,r.LINK_STATUS)===!1)if(se=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(r,f,S,M);else{let Ee=Wp(r,S,"vertex"),_e=Wp(r,M,"fragment");Ne("WebGLProgram: Shader Error "+r.getError()+" - VALIDATE_STATUS "+r.getProgramParameter(f,r.VALIDATE_STATUS)+`

Material Name: `+D.name+`
Material Type: `+D.type+`

Program Info Log: `+V+`
`+Ee+`
`+_e)}else V!==""?De("WebGLProgram: Program Info Log:",V):q!==""&&Z!==""||(me=!1);me&&(D.diagnostics={runnable:se,programLog:V,vertexShader:{log:q,prefix:_},fragmentShader:{log:Z,prefix:m}})}r.deleteShader(S),r.deleteShader(M),U=new Ta(r,f),N=(function(F,H){let k={},V=F.getProgramParameter(H,F.ACTIVE_ATTRIBUTES);for(let q=0;q<V;q++){let Z=F.getActiveAttrib(H,q),se=Z.name,me=1;Z.type===F.FLOAT_MAT2&&(me=2),Z.type===F.FLOAT_MAT3&&(me=3),Z.type===F.FLOAT_MAT4&&(me=4),k[se]={type:Z.type,location:F.getAttribLocation(H,se),locationSize:me}}return k})(r,f)}let U,N;r.attachShader(f,S),r.attachShader(f,M),t.index0AttributeName!==void 0?r.bindAttribLocation(f,0,t.index0AttributeName):t.hasPositionAttribute===!0&&r.bindAttribLocation(f,0,"position"),r.linkProgram(f),this.getUniforms=function(){return U===void 0&&C(this),U},this.getAttributes=function(){return N===void 0&&C(this),N};let w=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return w===!1&&(w=r.getProgramParameter(f,37297)),w},this.destroy=function(){i.releaseStatesOfProgram(this),r.deleteProgram(f),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=qg++,this.cacheKey=e,this.usedTimes=1,this.program=f,this.vertexShader=S,this.fragmentShader=M,this}var l0=0,uu=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,i){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(i)===!1&&(r.add(i),i.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){let t=this.shaderCache,i=t.get(e);return i===void 0&&(i=new du(e),t.set(e,i)),i}},du=class{constructor(e){this.id=l0++,this.code=e,this.usedTimes=0}};function c0(n,e,t,i,r,a){let s=new la,o=new uu,c=new Set,l=[],h=new Map,u=i.logarithmicDepthBuffer,d=i.precision,p={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function g(f){return c.add(f),f===0?"uv":`uv${f}`}return{getParameters:function(f,_,m,v,x,y){let S=v.fog,M=x.geometry,C=f.isMeshStandardMaterial||f.isMeshLambertMaterial||f.isMeshPhongMaterial?v.environment:null,U=f.isMeshStandardMaterial||f.isMeshLambertMaterial&&!f.envMap||f.isMeshPhongMaterial&&!f.envMap,N=e.get(f.envMap||C,U),w=N&&N.mapping===Ss?N.image.height:null,D=p[f.type];f.precision!==null&&(d=i.getMaxPrecision(f.precision),d!==f.precision&&De("WebGLProgram.getParameters:",f.precision,"not supported, using",d,"instead."));let F=M.morphAttributes.position||M.morphAttributes.normal||M.morphAttributes.color,H=F!==void 0?F.length:0,k,V,q,Z,se=0;if(M.morphAttributes.position!==void 0&&(se=1),M.morphAttributes.normal!==void 0&&(se=2),M.morphAttributes.color!==void 0&&(se=3),D){let Nn=di[D];k=Nn.vertexShader,V=Nn.fragmentShader}else{k=f.vertexShader,V=f.fragmentShader;let Nn=o.getVertexShaderStage(f),or=o.getFragmentShaderStage(f);o.update(f,Nn,or),q=Nn.id,Z=or.id}let me=n.getRenderTarget(),Ee=n.state.buffers.depth.getReversed(),_e=x.isInstancedMesh===!0,$=x.isBatchedMesh===!0,G=!!f.map,Q=!!f.matcap,re=!!N,ce=!!f.aoMap,be=!!f.lightMap,ie=!!f.bumpMap&&f.wireframe===!1,I=!!f.normalMap,E=!!f.displacementMap,L=!!f.emissiveMap,z=!!f.metalnessMap,T=!!f.roughnessMap,B=f.anisotropy>0,O=f.clearcoat>0,P=f.dispersion>0,Y=f.iridescence>0,K=f.sheen>0,te=f.transmission>0,ue=B&&!!f.anisotropyMap,we=O&&!!f.clearcoatMap,Ae=O&&!!f.clearcoatNormalMap,ge=O&&!!f.clearcoatRoughnessMap,Oe=Y&&!!f.iridescenceMap,oe=Y&&!!f.iridescenceThicknessMap,de=K&&!!f.sheenColorMap,he=K&&!!f.sheenRoughnessMap,xe=!!f.specularMap,ft=!!f.specularColorMap,st=!!f.specularIntensityMap,Ct=te&&!!f.transmissionMap,rn=te&&!!f.thicknessMap,Ie=!!f.gradientMap,ct=!!f.alphaMap,Ze=f.alphaTest>0,Wt=!!f.alphaHash,mt=!!f.extensions,Ft=jn;f.toneMapped&&(me!==null&&me.isXRRenderTarget!==!0||(Ft=n.toneMapping));let St={shaderID:D,shaderType:f.type,shaderName:f.name,vertexShader:k,fragmentShader:V,defines:f.defines,customVertexShaderID:q,customFragmentShaderID:Z,isRawShaderMaterial:f.isRawShaderMaterial===!0,glslVersion:f.glslVersion,precision:d,batching:$,batchingColor:$&&x._colorsTexture!==null,instancing:_e,instancingColor:_e&&x.instanceColor!==null,instancingMorph:_e&&x.morphTexture!==null,outputColorSpace:me===null?n.outputColorSpace:me.isXRRenderTarget===!0?me.texture.colorSpace:Qe.workingColorSpace,alphaToCoverage:!!f.alphaToCoverage,map:G,matcap:Q,envMap:re,envMapMode:re&&N.mapping,envMapCubeUVHeight:w,aoMap:ce,lightMap:be,bumpMap:ie,normalMap:I,displacementMap:E,emissiveMap:L,normalMapObjectSpace:I&&f.normalMapType===fp,normalMapTangentSpace:I&&f.normalMapType===Hh,packedNormalMap:I&&f.normalMapType===Hh&&(wn=f.normalMap.format,wn===Ar||wn===_l||wn===xl),metalnessMap:z,roughnessMap:T,anisotropy:B,anisotropyMap:ue,clearcoat:O,clearcoatMap:we,clearcoatNormalMap:Ae,clearcoatRoughnessMap:ge,dispersion:P,iridescence:Y,iridescenceMap:Oe,iridescenceThicknessMap:oe,sheen:K,sheenColorMap:de,sheenRoughnessMap:he,specularMap:xe,specularColorMap:ft,specularIntensityMap:st,transmission:te,transmissionMap:Ct,thicknessMap:rn,gradientMap:Ie,opaque:f.transparent===!1&&f.blending===Tr&&f.alphaToCoverage===!1,alphaMap:ct,alphaTest:Ze,alphaHash:Wt,combine:f.combine,mapUv:G&&g(f.map.channel),aoMapUv:ce&&g(f.aoMap.channel),lightMapUv:be&&g(f.lightMap.channel),bumpMapUv:ie&&g(f.bumpMap.channel),normalMapUv:I&&g(f.normalMap.channel),displacementMapUv:E&&g(f.displacementMap.channel),emissiveMapUv:L&&g(f.emissiveMap.channel),metalnessMapUv:z&&g(f.metalnessMap.channel),roughnessMapUv:T&&g(f.roughnessMap.channel),anisotropyMapUv:ue&&g(f.anisotropyMap.channel),clearcoatMapUv:we&&g(f.clearcoatMap.channel),clearcoatNormalMapUv:Ae&&g(f.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ge&&g(f.clearcoatRoughnessMap.channel),iridescenceMapUv:Oe&&g(f.iridescenceMap.channel),iridescenceThicknessMapUv:oe&&g(f.iridescenceThicknessMap.channel),sheenColorMapUv:de&&g(f.sheenColorMap.channel),sheenRoughnessMapUv:he&&g(f.sheenRoughnessMap.channel),specularMapUv:xe&&g(f.specularMap.channel),specularColorMapUv:ft&&g(f.specularColorMap.channel),specularIntensityMapUv:st&&g(f.specularIntensityMap.channel),transmissionMapUv:Ct&&g(f.transmissionMap.channel),thicknessMapUv:rn&&g(f.thicknessMap.channel),alphaMapUv:ct&&g(f.alphaMap.channel),vertexTangents:!!M.attributes.tangent&&(I||B),vertexNormals:!!M.attributes.normal,vertexColors:f.vertexColors,vertexAlphas:f.vertexColors===!0&&!!M.attributes.color&&M.attributes.color.itemSize===4,pointsUvs:x.isPoints===!0&&!!M.attributes.uv&&(G||ct),fog:!!S,useFog:f.fog===!0,fogExp2:!!S&&S.isFogExp2,flatShading:f.wireframe===!1&&(f.flatShading===!0||M.attributes.normal===void 0&&I===!1&&(f.isMeshLambertMaterial||f.isMeshPhongMaterial||f.isMeshStandardMaterial||f.isMeshPhysicalMaterial)),sizeAttenuation:f.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:Ee,skinning:x.isSkinnedMesh===!0,hasPositionAttribute:M.attributes.position!==void 0,morphTargets:M.morphAttributes.position!==void 0,morphNormals:M.morphAttributes.normal!==void 0,morphColors:M.morphAttributes.color!==void 0,morphTargetsCount:H,morphTextureStride:se,numDirLights:_.directional.length,numPointLights:_.point.length,numSpotLights:_.spot.length,numSpotLightMaps:_.spotLightMap.length,numRectAreaLights:_.rectArea.length,numHemiLights:_.hemi.length,numDirLightShadows:_.directionalShadowMap.length,numPointLightShadows:_.pointShadowMap.length,numSpotLightShadows:_.spotShadowMap.length,numSpotLightShadowsWithMaps:_.numSpotLightShadowsWithMaps,numLightProbes:_.numLightProbes,numLightProbeGrids:y.length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:f.dithering,shadowMapEnabled:n.shadowMap.enabled&&m.length>0,shadowMapType:n.shadowMap.type,toneMapping:Ft,decodeVideoTexture:G&&f.map.isVideoTexture===!0&&Qe.getTransfer(f.map.colorSpace)===ot,decodeVideoTextureEmissive:L&&f.emissiveMap.isVideoTexture===!0&&Qe.getTransfer(f.emissiveMap.colorSpace)===ot,premultipliedAlpha:f.premultipliedAlpha,doubleSided:f.side===li,flipSided:f.side===en,useDepthPacking:f.depthPacking>=0,depthPacking:f.depthPacking||0,index0AttributeName:f.index0AttributeName,extensionClipCullDistance:mt&&f.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(mt&&f.extensions.multiDraw===!0||$)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:f.customProgramCacheKey()};var wn;return St.vertexUv1s=c.has(1),St.vertexUv2s=c.has(2),St.vertexUv3s=c.has(3),c.clear(),St},getProgramCacheKey:function(f){let _=[];if(f.shaderID?_.push(f.shaderID):(_.push(f.customVertexShaderID),_.push(f.customFragmentShaderID)),f.defines!==void 0)for(let m in f.defines)_.push(m),_.push(f.defines[m]);return f.isRawShaderMaterial===!1&&((function(m,v){m.push(v.precision),m.push(v.outputColorSpace),m.push(v.envMapMode),m.push(v.envMapCubeUVHeight),m.push(v.mapUv),m.push(v.alphaMapUv),m.push(v.lightMapUv),m.push(v.aoMapUv),m.push(v.bumpMapUv),m.push(v.normalMapUv),m.push(v.displacementMapUv),m.push(v.emissiveMapUv),m.push(v.metalnessMapUv),m.push(v.roughnessMapUv),m.push(v.anisotropyMapUv),m.push(v.clearcoatMapUv),m.push(v.clearcoatNormalMapUv),m.push(v.clearcoatRoughnessMapUv),m.push(v.iridescenceMapUv),m.push(v.iridescenceThicknessMapUv),m.push(v.sheenColorMapUv),m.push(v.sheenRoughnessMapUv),m.push(v.specularMapUv),m.push(v.specularColorMapUv),m.push(v.specularIntensityMapUv),m.push(v.transmissionMapUv),m.push(v.thicknessMapUv),m.push(v.combine),m.push(v.fogExp2),m.push(v.sizeAttenuation),m.push(v.morphTargetsCount),m.push(v.morphAttributeCount),m.push(v.numDirLights),m.push(v.numPointLights),m.push(v.numSpotLights),m.push(v.numSpotLightMaps),m.push(v.numHemiLights),m.push(v.numRectAreaLights),m.push(v.numDirLightShadows),m.push(v.numPointLightShadows),m.push(v.numSpotLightShadows),m.push(v.numSpotLightShadowsWithMaps),m.push(v.numLightProbes),m.push(v.shadowMapType),m.push(v.toneMapping),m.push(v.numClippingPlanes),m.push(v.numClipIntersection),m.push(v.depthPacking)})(_,f),(function(m,v){s.disableAll(),v.instancing&&s.enable(0),v.instancingColor&&s.enable(1),v.instancingMorph&&s.enable(2),v.matcap&&s.enable(3),v.envMap&&s.enable(4),v.normalMapObjectSpace&&s.enable(5),v.normalMapTangentSpace&&s.enable(6),v.clearcoat&&s.enable(7),v.iridescence&&s.enable(8),v.alphaTest&&s.enable(9),v.vertexColors&&s.enable(10),v.vertexAlphas&&s.enable(11),v.vertexUv1s&&s.enable(12),v.vertexUv2s&&s.enable(13),v.vertexUv3s&&s.enable(14),v.vertexTangents&&s.enable(15),v.anisotropy&&s.enable(16),v.alphaHash&&s.enable(17),v.batching&&s.enable(18),v.dispersion&&s.enable(19),v.batchingColor&&s.enable(20),v.gradientMap&&s.enable(21),v.packedNormalMap&&s.enable(22),v.vertexNormals&&s.enable(23),m.push(s.mask),s.disableAll(),v.fog&&s.enable(0),v.useFog&&s.enable(1),v.flatShading&&s.enable(2),v.logarithmicDepthBuffer&&s.enable(3),v.reversedDepthBuffer&&s.enable(4),v.skinning&&s.enable(5),v.morphTargets&&s.enable(6),v.morphNormals&&s.enable(7),v.morphColors&&s.enable(8),v.premultipliedAlpha&&s.enable(9),v.shadowMapEnabled&&s.enable(10),v.doubleSided&&s.enable(11),v.flipSided&&s.enable(12),v.useDepthPacking&&s.enable(13),v.dithering&&s.enable(14),v.transmission&&s.enable(15),v.sheen&&s.enable(16),v.opaque&&s.enable(17),v.pointsUvs&&s.enable(18),v.decodeVideoTexture&&s.enable(19),v.decodeVideoTextureEmissive&&s.enable(20),v.alphaToCoverage&&s.enable(21),v.numLightProbeGrids>0&&s.enable(22),v.hasPositionAttribute&&s.enable(23),m.push(s.mask)})(_,f),_.push(n.outputColorSpace)),_.push(f.customProgramCacheKey),_.join()},getUniforms:function(f){let _=p[f.type],m;if(_){let v=di[_];m=Rp.clone(v.uniforms)}else m=f.uniforms;return m},acquireProgram:function(f,_){let m=h.get(_);return m!==void 0?++m.usedTimes:(m=new o0(n,_,f,r),l.push(m),h.set(_,m)),m},releaseProgram:function(f){if(--f.usedTimes===0){let _=l.indexOf(f);l[_]=l[l.length-1],l.pop(),h.delete(f.cacheKey),f.destroy()}},releaseShaderCache:function(f){o.remove(f)},programs:l,dispose:function(){o.dispose()}}}function h0(){let n=new WeakMap;return{has:function(e){return n.has(e)},get:function(e){let t=n.get(e);return t===void 0&&(t={},n.set(e,t)),t},remove:function(e){n.delete(e)},update:function(e,t,i){n.get(e)[t]=i},dispose:function(){n=new WeakMap}}}function u0(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.materialVariant!==e.materialVariant?n.materialVariant-e.materialVariant:n.z!==e.z?n.z-e.z:n.id-e.id}function Zp(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function Jp(){let n=[],e=0,t=[],i=[],r=[];function a(o){let c=0;return o.isInstancedMesh&&(c+=2),o.isSkinnedMesh&&(c+=1),c}function s(o,c,l,h,u,d){let p=n[e];return p===void 0?(p={id:o.id,object:o,geometry:c,material:l,materialVariant:a(o),groupOrder:h,renderOrder:o.renderOrder,z:u,group:d},n[e]=p):(p.id=o.id,p.object=o,p.geometry=c,p.material=l,p.materialVariant=a(o),p.groupOrder=h,p.renderOrder=o.renderOrder,p.z=u,p.group=d),e++,p}return{opaque:t,transmissive:i,transparent:r,init:function(){e=0,t.length=0,i.length=0,r.length=0},push:function(o,c,l,h,u,d){let p=s(o,c,l,h,u,d);l.transmission>0?i.push(p):l.transparent===!0?r.push(p):t.push(p)},unshift:function(o,c,l,h,u,d){let p=s(o,c,l,h,u,d);l.transmission>0?i.unshift(p):l.transparent===!0?r.unshift(p):t.unshift(p)},finish:function(){for(let o=e,c=n.length;o<c;o++){let l=n[o];if(l.id===null)break;l.id=null,l.object=null,l.geometry=null,l.material=null,l.group=null}},sort:function(o,c,l){t.length>1&&t.sort(o||u0),i.length>1&&i.sort(c||Zp),r.length>1&&r.sort(c||Zp),l&&(t.reverse(),i.reverse(),r.reverse())}}}function d0(){let n=new WeakMap;return{get:function(e,t){let i=n.get(e),r;return i===void 0?(r=new Jp,n.set(e,[r])):t>=i.length?(r=new Jp,i.push(r)):r=i[t],r},dispose:function(){n=new WeakMap}}}function p0(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new R,color:new ye};break;case"SpotLight":t={position:new R,direction:new R,color:new ye,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new R,color:new ye,distance:0,decay:0};break;case"HemisphereLight":t={direction:new R,skyColor:new ye,groundColor:new ye};break;case"RectAreaLight":t={color:new ye,position:new R,halfWidth:new R,halfHeight:new R}}return n[e.id]=t,t}}}var f0=0;function m0(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function g0(n){let e=new p0,t=(function(){let o={};return{get:function(c){if(o[c.id]!==void 0)return o[c.id];let l;switch(c.type){case"DirectionalLight":case"SpotLight":l={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new le};break;case"PointLight":l={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new le,shadowCameraNear:1,shadowCameraFar:1e3}}return o[c.id]=l,l}}})(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let o=0;o<9;o++)i.probe.push(new R);let r=new R,a=new Fe,s=new Fe;return{setup:function(o){let c=0,l=0,h=0;for(let C=0;C<9;C++)i.probe[C].set(0,0,0);let u=0,d=0,p=0,g=0,f=0,_=0,m=0,v=0,x=0,y=0,S=0;o.sort(m0);for(let C=0,U=o.length;C<U;C++){let N=o[C],w=N.color,D=N.intensity,F=N.distance,H=null;if(N.shadow&&N.shadow.map&&(H=N.shadow.map.texture.format===Ar?N.shadow.map.texture:N.shadow.map.depthTexture||N.shadow.map.texture),N.isAmbientLight)c+=w.r*D,l+=w.g*D,h+=w.b*D;else if(N.isLightProbe){for(let k=0;k<9;k++)i.probe[k].addScaledVector(N.sh.coefficients[k],D);S++}else if(N.isDirectionalLight){let k=e.get(N);if(k.color.copy(N.color).multiplyScalar(N.intensity),N.castShadow){let V=N.shadow,q=t.get(N);q.shadowIntensity=V.intensity,q.shadowBias=V.bias,q.shadowNormalBias=V.normalBias,q.shadowRadius=V.radius,q.shadowMapSize=V.mapSize,i.directionalShadow[u]=q,i.directionalShadowMap[u]=H,i.directionalShadowMatrix[u]=N.shadow.matrix,_++}i.directional[u]=k,u++}else if(N.isSpotLight){let k=e.get(N);k.position.setFromMatrixPosition(N.matrixWorld),k.color.copy(w).multiplyScalar(D),k.distance=F,k.coneCos=Math.cos(N.angle),k.penumbraCos=Math.cos(N.angle*(1-N.penumbra)),k.decay=N.decay,i.spot[p]=k;let V=N.shadow;if(N.map&&(i.spotLightMap[x]=N.map,x++,V.updateMatrices(N),N.castShadow&&y++),i.spotLightMatrix[p]=V.matrix,N.castShadow){let q=t.get(N);q.shadowIntensity=V.intensity,q.shadowBias=V.bias,q.shadowNormalBias=V.normalBias,q.shadowRadius=V.radius,q.shadowMapSize=V.mapSize,i.spotShadow[p]=q,i.spotShadowMap[p]=H,v++}p++}else if(N.isRectAreaLight){let k=e.get(N);k.color.copy(w).multiplyScalar(D),k.halfWidth.set(.5*N.width,0,0),k.halfHeight.set(0,.5*N.height,0),i.rectArea[g]=k,g++}else if(N.isPointLight){let k=e.get(N);if(k.color.copy(N.color).multiplyScalar(N.intensity),k.distance=N.distance,k.decay=N.decay,N.castShadow){let V=N.shadow,q=t.get(N);q.shadowIntensity=V.intensity,q.shadowBias=V.bias,q.shadowNormalBias=V.normalBias,q.shadowRadius=V.radius,q.shadowMapSize=V.mapSize,q.shadowCameraNear=V.camera.near,q.shadowCameraFar=V.camera.far,i.pointShadow[d]=q,i.pointShadowMap[d]=H,i.pointShadowMatrix[d]=N.shadow.matrix,m++}i.point[d]=k,d++}else if(N.isHemisphereLight){let k=e.get(N);k.skyColor.copy(N.color).multiplyScalar(D),k.groundColor.copy(N.groundColor).multiplyScalar(D),i.hemi[f]=k,f++}}g>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=fe.LTC_FLOAT_1,i.rectAreaLTC2=fe.LTC_FLOAT_2):(i.rectAreaLTC1=fe.LTC_HALF_1,i.rectAreaLTC2=fe.LTC_HALF_2)),i.ambient[0]=c,i.ambient[1]=l,i.ambient[2]=h;let M=i.hash;M.directionalLength===u&&M.pointLength===d&&M.spotLength===p&&M.rectAreaLength===g&&M.hemiLength===f&&M.numDirectionalShadows===_&&M.numPointShadows===m&&M.numSpotShadows===v&&M.numSpotMaps===x&&M.numLightProbes===S||(i.directional.length=u,i.spot.length=p,i.rectArea.length=g,i.point.length=d,i.hemi.length=f,i.directionalShadow.length=_,i.directionalShadowMap.length=_,i.pointShadow.length=m,i.pointShadowMap.length=m,i.spotShadow.length=v,i.spotShadowMap.length=v,i.directionalShadowMatrix.length=_,i.pointShadowMatrix.length=m,i.spotLightMatrix.length=v+x-y,i.spotLightMap.length=x,i.numSpotLightShadowsWithMaps=y,i.numLightProbes=S,M.directionalLength=u,M.pointLength=d,M.spotLength=p,M.rectAreaLength=g,M.hemiLength=f,M.numDirectionalShadows=_,M.numPointShadows=m,M.numSpotShadows=v,M.numSpotMaps=x,M.numLightProbes=S,i.version=f0++)},setupView:function(o,c){let l=0,h=0,u=0,d=0,p=0,g=c.matrixWorldInverse;for(let f=0,_=o.length;f<_;f++){let m=o[f];if(m.isDirectionalLight){let v=i.directional[l];v.direction.setFromMatrixPosition(m.matrixWorld),r.setFromMatrixPosition(m.target.matrixWorld),v.direction.sub(r),v.direction.transformDirection(g),l++}else if(m.isSpotLight){let v=i.spot[u];v.position.setFromMatrixPosition(m.matrixWorld),v.position.applyMatrix4(g),v.direction.setFromMatrixPosition(m.matrixWorld),r.setFromMatrixPosition(m.target.matrixWorld),v.direction.sub(r),v.direction.transformDirection(g),u++}else if(m.isRectAreaLight){let v=i.rectArea[d];v.position.setFromMatrixPosition(m.matrixWorld),v.position.applyMatrix4(g),s.identity(),a.copy(m.matrixWorld),a.premultiply(g),s.extractRotation(a),v.halfWidth.set(.5*m.width,0,0),v.halfHeight.set(0,.5*m.height,0),v.halfWidth.applyMatrix4(s),v.halfHeight.applyMatrix4(s),d++}else if(m.isPointLight){let v=i.point[h];v.position.setFromMatrixPosition(m.matrixWorld),v.position.applyMatrix4(g),h++}else if(m.isHemisphereLight){let v=i.hemi[p];v.direction.setFromMatrixPosition(m.matrixWorld),v.direction.transformDirection(g),p++}}},state:i}}function Kp(n){let e=new g0(n),t=[],i=[],r=[],a={lightsArray:t,shadowsArray:i,lightProbeGridArray:r,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:function(s){a.camera=s,t.length=0,i.length=0,r.length=0},state:a,setupLights:function(){e.setup(t)},setupLightsView:function(s){e.setupView(t,s)},pushLight:function(s){t.push(s)},pushShadow:function(s){i.push(s)},pushLightProbeGrid:function(s){r.push(s)}}}function v0(n){let e=new WeakMap;return{get:function(t,i=0){let r=e.get(t),a;return r===void 0?(a=new Kp(n),e.set(t,[a])):i>=r.length?(a=new Kp(n),r.push(a)):a=r[i],a},dispose:function(){e=new WeakMap}}}var _0=[new R(1,0,0),new R(-1,0,0),new R(0,1,0),new R(0,-1,0),new R(0,0,1),new R(0,0,-1)],x0=[new R(0,-1,0),new R(0,-1,0),new R(0,0,1),new R(0,0,-1),new R(0,-1,0),new R(0,-1,0)],$p=new Fe,Cs=new R,au=new R;function y0(n,e,t){let i=new Ai,r=new le,a=new le,s=new ut,o=new Xo,c=new jo,l={},h=t.maxTextureSize,u={[ma]:en,[en]:ma,[li]:li},d=new sn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new le},radius:{value:4}},vertexShader:`void main() {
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
}`}),p=d.clone();p.defines.HORIZONTAL_PASS=1;let g=new ht;g.setAttribute("position",new hn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let f=new Et(g,d),_=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Sr;let m=this.type;function v(M,C){let U=e.update(f);d.defines.VSM_SAMPLES!==M.blurSamples&&(d.defines.VSM_SAMPLES=M.blurSamples,p.defines.VSM_SAMPLES=M.blurSamples,d.needsUpdate=!0,p.needsUpdate=!0),M.mapPass===null&&(M.mapPass=new yn(r.x,r.y,{format:Ar,type:hi})),d.uniforms.shadow_pass.value=M.map.depthTexture,d.uniforms.resolution.value=M.mapSize,d.uniforms.radius.value=M.radius,n.setRenderTarget(M.mapPass),n.clear(),n.renderBufferDirect(C,null,U,d,f,null),p.uniforms.shadow_pass.value=M.mapPass.texture,p.uniforms.resolution.value=M.mapSize,p.uniforms.radius.value=M.radius,n.setRenderTarget(M.map),n.clear(),n.renderBufferDirect(C,null,U,p,f,null)}function x(M,C,U,N){let w=null,D=U.isPointLight===!0?M.customDistanceMaterial:M.customDepthMaterial;if(D!==void 0)w=D;else if(w=U.isPointLight===!0?c:o,n.localClippingEnabled&&C.clipShadows===!0&&Array.isArray(C.clippingPlanes)&&C.clippingPlanes.length!==0||C.displacementMap&&C.displacementScale!==0||C.alphaMap&&C.alphaTest>0||C.map&&C.alphaTest>0||C.alphaToCoverage===!0){let F=w.uuid,H=C.uuid,k=l[F];k===void 0&&(k={},l[F]=k);let V=k[H];V===void 0&&(V=w.clone(),k[H]=V,C.addEventListener("dispose",S)),w=V}return w.visible=C.visible,w.wireframe=C.wireframe,w.side=N===fa?C.shadowSide!==null?C.shadowSide:C.side:C.shadowSide!==null?C.shadowSide:u[C.side],w.alphaMap=C.alphaMap,w.alphaTest=C.alphaToCoverage===!0?.5:C.alphaTest,w.map=C.map,w.clipShadows=C.clipShadows,w.clippingPlanes=C.clippingPlanes,w.clipIntersection=C.clipIntersection,w.displacementMap=C.displacementMap,w.displacementScale=C.displacementScale,w.displacementBias=C.displacementBias,w.wireframeLinewidth=C.wireframeLinewidth,w.linewidth=C.linewidth,U.isPointLight===!0&&w.isMeshDistanceMaterial===!0&&(n.properties.get(w).light=U),w}function y(M,C,U,N,w){if(M.visible===!1)return;if(M.layers.test(C.layers)&&(M.isMesh||M.isLine||M.isPoints)&&(M.castShadow||M.receiveShadow&&w===fa)&&(!M.frustumCulled||i.intersectsObject(M))){M.modelViewMatrix.multiplyMatrices(U.matrixWorldInverse,M.matrixWorld);let F=e.update(M),H=M.material;if(Array.isArray(H)){let k=F.groups;for(let V=0,q=k.length;V<q;V++){let Z=k[V],se=H[Z.materialIndex];if(se&&se.visible){let me=x(M,se,N,w);M.onBeforeShadow(n,M,C,U,F,me,Z),n.renderBufferDirect(U,null,F,me,M,Z),M.onAfterShadow(n,M,C,U,F,me,Z)}}}else if(H.visible){let k=x(M,H,N,w);M.onBeforeShadow(n,M,C,U,F,k,null),n.renderBufferDirect(U,null,F,k,M,null),M.onAfterShadow(n,M,C,U,F,k,null)}}let D=M.children;for(let F=0,H=D.length;F<H;F++)y(D[F],C,U,N,w)}function S(M){M.target.removeEventListener("dispose",S);for(let C in l){let U=l[C],N=M.target.uuid;N in U&&(U[N].dispose(),delete U[N])}}this.render=function(M,C,U){if(_.enabled===!1||_.autoUpdate===!1&&_.needsUpdate===!1||M.length===0)return;this.type===Gd&&(De("WebGLShadowMap: PCFSoftShadowMap has been deprecated. Using PCFShadowMap instead."),this.type=Sr);let N=n.getRenderTarget(),w=n.getActiveCubeFace(),D=n.getActiveMipmapLevel(),F=n.state;F.setBlending(ci),F.buffers.depth.getReversed()===!0?F.buffers.color.setClear(0,0,0,0):F.buffers.color.setClear(1,1,1,1),F.buffers.depth.setTest(!0),F.setScissorTest(!1);let H=m!==this.type;H&&C.traverse(function(k){k.material&&(Array.isArray(k.material)?k.material.forEach(V=>V.needsUpdate=!0):k.material.needsUpdate=!0)});for(let k=0,V=M.length;k<V;k++){let q=M[k],Z=q.shadow;if(Z===void 0){De("WebGLShadowMap:",q,"has no shadow.");continue}if(Z.autoUpdate===!1&&Z.needsUpdate===!1)continue;r.copy(Z.mapSize);let se=Z.getFrameExtents();r.multiply(se),a.copy(Z.mapSize),(r.x>h||r.y>h)&&(r.x>h&&(a.x=Math.floor(h/se.x),r.x=a.x*se.x,Z.mapSize.x=a.x),r.y>h&&(a.y=Math.floor(h/se.y),r.y=a.y*se.y,Z.mapSize.y=a.y));let me=n.state.buffers.depth.getReversed();if(Z.camera._reversedDepth=me,Z.map===null||H===!0){if(Z.map!==null&&(Z.map.depthTexture!==null&&(Z.map.depthTexture.dispose(),Z.map.depthTexture=null),Z.map.dispose()),this.type===fa){if(q.isPointLight){De("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}Z.map=new yn(r.x,r.y,{format:Ar,type:hi,minFilter:Tt,magFilter:Tt,generateMipmaps:!1}),Z.map.texture.name=q.name+".shadowMap",Z.map.depthTexture=new Ci(r.x,r.y,In),Z.map.depthTexture.name=q.name+".shadowMapDepth",Z.map.depthTexture.format=tr,Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=Rn,Z.map.depthTexture.magFilter=Rn}else q.isPointLight?(Z.map=new wl(r.x),Z.map.depthTexture=new Po(r.x,Li)):(Z.map=new yn(r.x,r.y),Z.map.depthTexture=new Ci(r.x,r.y,Li)),Z.map.depthTexture.name=q.name+".shadowMap",Z.map.depthTexture.format=tr,this.type===Sr?(Z.map.depthTexture.compareFunction=me?Ml:yl,Z.map.depthTexture.minFilter=Tt,Z.map.depthTexture.magFilter=Tt):(Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=Rn,Z.map.depthTexture.magFilter=Rn);Z.camera.updateProjectionMatrix()}let Ee=Z.map.isWebGLCubeRenderTarget?6:1;for(let _e=0;_e<Ee;_e++){if(Z.map.isWebGLCubeRenderTarget)n.setRenderTarget(Z.map,_e),n.clear();else{_e===0&&(n.setRenderTarget(Z.map),n.clear());let $=Z.getViewport(_e);s.set(a.x*$.x,a.y*$.y,a.x*$.z,a.y*$.w),F.viewport(s)}if(q.isPointLight){let $=Z.camera,G=Z.matrix,Q=q.distance||$.far;Q!==$.far&&($.far=Q,$.updateProjectionMatrix()),Cs.setFromMatrixPosition(q.matrixWorld),$.position.copy(Cs),au.copy($.position),au.add(_0[_e]),$.up.copy(x0[_e]),$.lookAt(au),$.updateMatrixWorld(),G.makeTranslation(-Cs.x,-Cs.y,-Cs.z),$p.multiplyMatrices($.projectionMatrix,$.matrixWorldInverse),Z._frustum.setFromProjectionMatrix($p,$.coordinateSystem,$.reversedDepth)}else Z.updateMatrices(q);i=Z.getFrustum(),y(C,U,Z.camera,q,this.type)}Z.isPointLightShadow!==!0&&this.type===fa&&v(Z,U),Z.needsUpdate=!1}m=this.type,_.needsUpdate=!1,n.setRenderTarget(N,w,D)}}function M0(n,e){let t=new function(){let T=!1,B=new ut,O=null,P=new ut(0,0,0,0);return{setMask:function(Y){O===Y||T||(n.colorMask(Y,Y,Y,Y),O=Y)},setLocked:function(Y){T=Y},setClear:function(Y,K,te,ue,we){we===!0&&(Y*=ue,K*=ue,te*=ue),B.set(Y,K,te,ue),P.equals(B)===!1&&(n.clearColor(Y,K,te,ue),P.copy(B))},reset:function(){T=!1,O=null,P.set(-1,0,0,0)}}},i=new function(){let T=!1,B=!1,O=null,P=null,Y=null;return{setReversed:function(K){if(B!==K){let te=e.get("EXT_clip_control");K?te.clipControlEXT(te.LOWER_LEFT_EXT,te.ZERO_TO_ONE_EXT):te.clipControlEXT(te.LOWER_LEFT_EXT,te.NEGATIVE_ONE_TO_ONE_EXT),B=K;let ue=Y;Y=null,this.setClear(ue)}},getReversed:function(){return B},setTest:function(K){K?re(n.DEPTH_TEST):ce(n.DEPTH_TEST)},setMask:function(K){O===K||T||(n.depthMask(K),O=K)},setFunc:function(K){if(B&&(K=Tp[K]),P!==K){switch(K){case jc:n.depthFunc(n.NEVER);break;case qc:n.depthFunc(n.ALWAYS);break;case Yc:n.depthFunc(n.LESS);break;case sl:n.depthFunc(n.LEQUAL);break;case Zc:n.depthFunc(n.EQUAL);break;case Jc:n.depthFunc(n.GEQUAL);break;case Kc:n.depthFunc(n.GREATER);break;case $c:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}P=K}},setLocked:function(K){T=K},setClear:function(K){Y!==K&&(Y=K,B&&(K=1-K),n.clearDepth(K))},reset:function(){T=!1,O=null,P=null,Y=null,B=!1}}},r=new function(){let T=!1,B=null,O=null,P=null,Y=null,K=null,te=null,ue=null,we=null;return{setTest:function(Ae){T||(Ae?re(n.STENCIL_TEST):ce(n.STENCIL_TEST))},setMask:function(Ae){B===Ae||T||(n.stencilMask(Ae),B=Ae)},setFunc:function(Ae,ge,Oe){O===Ae&&P===ge&&Y===Oe||(n.stencilFunc(Ae,ge,Oe),O=Ae,P=ge,Y=Oe)},setOp:function(Ae,ge,Oe){K===Ae&&te===ge&&ue===Oe||(n.stencilOp(Ae,ge,Oe),K=Ae,te=ge,ue=Oe)},setLocked:function(Ae){T=Ae},setClear:function(Ae){we!==Ae&&(n.clearStencil(Ae),we=Ae)},reset:function(){T=!1,B=null,O=null,P=null,Y=null,K=null,te=null,ue=null,we=null}}},a=new WeakMap,s=new WeakMap,o={},c={},l={},h=new WeakMap,u=[],d=null,p=!1,g=null,f=null,_=null,m=null,v=null,x=null,y=null,S=new ye(0,0,0),M=0,C=!1,U=null,N=null,w=null,D=null,F=null,H=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),k=!1,V=0,q=n.getParameter(n.VERSION);q.indexOf("WebGL")!==-1?(V=parseFloat(/^WebGL (\d)/.exec(q)[1]),k=V>=1):q.indexOf("OpenGL ES")!==-1&&(V=parseFloat(/^OpenGL ES (\d)/.exec(q)[1]),k=V>=2);let Z=null,se={},me=n.getParameter(n.SCISSOR_BOX),Ee=n.getParameter(n.VIEWPORT),_e=new ut().fromArray(me),$=new ut().fromArray(Ee);function G(T,B,O,P){let Y=new Uint8Array(4),K=n.createTexture();n.bindTexture(T,K),n.texParameteri(T,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(T,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let te=0;te<O;te++)T===n.TEXTURE_3D||T===n.TEXTURE_2D_ARRAY?n.texImage3D(B,0,n.RGBA,1,1,P,0,n.RGBA,n.UNSIGNED_BYTE,Y):n.texImage2D(B+te,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,Y);return K}let Q={};function re(T){o[T]!==!0&&(n.enable(T),o[T]=!0)}function ce(T){o[T]!==!1&&(n.disable(T),o[T]=!1)}Q[n.TEXTURE_2D]=G(n.TEXTURE_2D,n.TEXTURE_2D,1),Q[n.TEXTURE_CUBE_MAP]=G(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),Q[n.TEXTURE_2D_ARRAY]=G(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),Q[n.TEXTURE_3D]=G(n.TEXTURE_3D,n.TEXTURE_3D,1,1),t.setClear(0,0,0,1),i.setClear(1),r.setClear(0),re(n.DEPTH_TEST),i.setFunc(sl),E(!1),L(Vc),re(n.CULL_FACE),I(ci);let be={[ga]:n.FUNC_ADD,[Vd]:n.FUNC_SUBTRACT,[Wd]:n.FUNC_REVERSE_SUBTRACT};be[Xd]=n.MIN,be[jd]=n.MAX;let ie={[qd]:n.ZERO,[Yd]:n.ONE,[Zd]:n.SRC_COLOR,[Kd]:n.SRC_ALPHA,[ip]:n.SRC_ALPHA_SATURATE,[tp]:n.DST_COLOR,[Qd]:n.DST_ALPHA,[Jd]:n.ONE_MINUS_SRC_COLOR,[$d]:n.ONE_MINUS_SRC_ALPHA,[np]:n.ONE_MINUS_DST_COLOR,[ep]:n.ONE_MINUS_DST_ALPHA,[rp]:n.CONSTANT_COLOR,[ap]:n.ONE_MINUS_CONSTANT_COLOR,[sp]:n.CONSTANT_ALPHA,[op]:n.ONE_MINUS_CONSTANT_ALPHA};function I(T,B,O,P,Y,K,te,ue,we,Ae){if(T!==ci){if(p===!1&&(re(n.BLEND),p=!0),T===Hd)Y=Y||B,K=K||O,te=te||P,B===f&&Y===v||(n.blendEquationSeparate(be[B],be[Y]),f=B,v=Y),O===_&&P===m&&K===x&&te===y||(n.blendFuncSeparate(ie[O],ie[P],ie[K],ie[te]),_=O,m=P,x=K,y=te),ue.equals(S)!==!1&&we===M||(n.blendColor(ue.r,ue.g,ue.b,we),S.copy(ue),M=we),g=T,C=!1;else if(T!==g||Ae!==C){if(f===ga&&v===ga||(n.blendEquation(n.FUNC_ADD),f=ga,v=ga),Ae)switch(T){case Tr:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case bs:n.blendFunc(n.ONE,n.ONE);break;case Wc:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Xc:n.blendFuncSeparate(n.DST_COLOR,n.ONE_MINUS_SRC_ALPHA,n.ZERO,n.ONE);break;default:Ne("WebGLState: Invalid blending: ",T)}else switch(T){case Tr:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case bs:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ONE,n.ONE);break;case Wc:Ne("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Xc:Ne("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Ne("WebGLState: Invalid blending: ",T)}_=null,m=null,x=null,y=null,S.set(0,0,0),M=0,g=T,C=Ae}}else p===!0&&(ce(n.BLEND),p=!1)}function E(T){U!==T&&(T?n.frontFace(n.CW):n.frontFace(n.CCW),U=T)}function L(T){T!==zd?(re(n.CULL_FACE),T!==N&&(T===Vc?n.cullFace(n.BACK):T===kd?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):ce(n.CULL_FACE),N=T}function z(T,B,O){T?(re(n.POLYGON_OFFSET_FILL),D===B&&F===O||(D=B,F=O,i.getReversed()&&(B=-B),n.polygonOffset(B,O))):ce(n.POLYGON_OFFSET_FILL)}return{buffers:{color:t,depth:i,stencil:r},enable:re,disable:ce,bindFramebuffer:function(T,B){return l[T]!==B&&(n.bindFramebuffer(T,B),l[T]=B,T===n.DRAW_FRAMEBUFFER&&(l[n.FRAMEBUFFER]=B),T===n.FRAMEBUFFER&&(l[n.DRAW_FRAMEBUFFER]=B),!0)},drawBuffers:function(T,B){let O=u,P=!1;if(T){O=h.get(B),O===void 0&&(O=[],h.set(B,O));let Y=T.textures;if(O.length!==Y.length||O[0]!==n.COLOR_ATTACHMENT0){for(let K=0,te=Y.length;K<te;K++)O[K]=n.COLOR_ATTACHMENT0+K;O.length=Y.length,P=!0}}else O[0]!==n.BACK&&(O[0]=n.BACK,P=!0);P&&n.drawBuffers(O)},useProgram:function(T){return d!==T&&(n.useProgram(T),d=T,!0)},setBlending:I,setMaterial:function(T,B){T.side===li?ce(n.CULL_FACE):re(n.CULL_FACE);let O=T.side===en;B&&(O=!O),E(O),T.blending===Tr&&T.transparent===!1?I(ci):I(T.blending,T.blendEquation,T.blendSrc,T.blendDst,T.blendEquationAlpha,T.blendSrcAlpha,T.blendDstAlpha,T.blendColor,T.blendAlpha,T.premultipliedAlpha),i.setFunc(T.depthFunc),i.setTest(T.depthTest),i.setMask(T.depthWrite),t.setMask(T.colorWrite);let P=T.stencilWrite;r.setTest(P),P&&(r.setMask(T.stencilWriteMask),r.setFunc(T.stencilFunc,T.stencilRef,T.stencilFuncMask),r.setOp(T.stencilFail,T.stencilZFail,T.stencilZPass)),z(T.polygonOffset,T.polygonOffsetFactor,T.polygonOffsetUnits),T.alphaToCoverage===!0?re(n.SAMPLE_ALPHA_TO_COVERAGE):ce(n.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:E,setCullFace:L,setLineWidth:function(T){T!==w&&(k&&n.lineWidth(T),w=T)},setPolygonOffset:z,setScissorTest:function(T){T?re(n.SCISSOR_TEST):ce(n.SCISSOR_TEST)},activeTexture:function(T){T===void 0&&(T=n.TEXTURE0+H-1),Z!==T&&(n.activeTexture(T),Z=T)},bindTexture:function(T,B,O){O===void 0&&(O=Z===null?n.TEXTURE0+H-1:Z);let P=se[O];P===void 0&&(P={type:void 0,texture:void 0},se[O]=P),P.type===T&&P.texture===B||(Z!==O&&(n.activeTexture(O),Z=O),n.bindTexture(T,B||Q[T]),P.type=T,P.texture=B)},unbindTexture:function(){let T=se[Z];T!==void 0&&T.type!==void 0&&(n.bindTexture(T.type,null),T.type=void 0,T.texture=void 0)},compressedTexImage2D:function(){try{n.compressedTexImage2D(...arguments)}catch(T){Ne("WebGLState:",T)}},compressedTexImage3D:function(){try{n.compressedTexImage3D(...arguments)}catch(T){Ne("WebGLState:",T)}},texImage2D:function(){try{n.texImage2D(...arguments)}catch(T){Ne("WebGLState:",T)}},texImage3D:function(){try{n.texImage3D(...arguments)}catch(T){Ne("WebGLState:",T)}},pixelStorei:function(T,B){c[T]!==B&&(n.pixelStorei(T,B),c[T]=B)},getParameter:function(T){return c[T]!==void 0?c[T]:n.getParameter(T)},updateUBOMapping:function(T,B){let O=s.get(B);O===void 0&&(O=new WeakMap,s.set(B,O));let P=O.get(T);P===void 0&&(P=n.getUniformBlockIndex(B,T.name),O.set(T,P))},uniformBlockBinding:function(T,B){let O=s.get(B).get(T);a.get(B)!==O&&(n.uniformBlockBinding(B,O,T.__bindingPointIndex),a.set(B,O))},texStorage2D:function(){try{n.texStorage2D(...arguments)}catch(T){Ne("WebGLState:",T)}},texStorage3D:function(){try{n.texStorage3D(...arguments)}catch(T){Ne("WebGLState:",T)}},texSubImage2D:function(){try{n.texSubImage2D(...arguments)}catch(T){Ne("WebGLState:",T)}},texSubImage3D:function(){try{n.texSubImage3D(...arguments)}catch(T){Ne("WebGLState:",T)}},compressedTexSubImage2D:function(){try{n.compressedTexSubImage2D(...arguments)}catch(T){Ne("WebGLState:",T)}},compressedTexSubImage3D:function(){try{n.compressedTexSubImage3D(...arguments)}catch(T){Ne("WebGLState:",T)}},scissor:function(T){_e.equals(T)===!1&&(n.scissor(T.x,T.y,T.z,T.w),_e.copy(T))},viewport:function(T){$.equals(T)===!1&&(n.viewport(T.x,T.y,T.z,T.w),$.copy(T))},reset:function(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),i.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),n.pixelStorei(n.PACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,n.BROWSER_DEFAULT_WEBGL),n.pixelStorei(n.PACK_ROW_LENGTH,0),n.pixelStorei(n.PACK_SKIP_PIXELS,0),n.pixelStorei(n.PACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_ROW_LENGTH,0),n.pixelStorei(n.UNPACK_IMAGE_HEIGHT,0),n.pixelStorei(n.UNPACK_SKIP_PIXELS,0),n.pixelStorei(n.UNPACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_SKIP_IMAGES,0),o={},c={},Z=null,se={},l={},h=new WeakMap,u=[],d=null,p=!1,g=null,f=null,_=null,m=null,v=null,x=null,y=null,S=new ye(0,0,0),M=0,C=!1,U=null,N=null,w=null,D=null,F=null,_e.set(0,0,n.canvas.width,n.canvas.height),$.set(0,0,n.canvas.width,n.canvas.height),t.reset(),i.reset(),r.reset()}}}function b0(n,e,t,i,r,a,s){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator<"u"&&/OculusBrowser/g.test(navigator.userAgent),l=new le,h=new WeakMap,u=new Set,d,p=new WeakMap,g=!1;try{g=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function f(I,E){return g?new OffscreenCanvas(I,E):es("canvas")}function _(I,E,L){let z=1,T=ie(I);if((T.width>L||T.height>L)&&(z=L/Math.max(T.width,T.height)),z<1){if(typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&I instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&I instanceof ImageBitmap||typeof VideoFrame<"u"&&I instanceof VideoFrame){let B=Math.floor(z*T.width),O=Math.floor(z*T.height);d===void 0&&(d=f(B,O));let P=E?f(B,O):d;return P.width=B,P.height=O,P.getContext("2d").drawImage(I,0,0,B,O),De("WebGLRenderer: Texture has been resized from ("+T.width+"x"+T.height+") to ("+B+"x"+O+")."),P}return"data"in I&&De("WebGLRenderer: Image in DataTexture is too big ("+T.width+"x"+T.height+")."),I}return I}function m(I){return I.generateMipmaps}function v(I){n.generateMipmap(I)}function x(I){return I.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:I.isWebGL3DRenderTarget?n.TEXTURE_3D:I.isWebGLArrayRenderTarget||I.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function y(I,E,L,z,T,B=!1){if(I!==null){if(n[I]!==void 0)return n[I];De("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+I+"'")}let O;z&&(O=e.get("EXT_texture_norm16"),O||De("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let P=E;if(E===n.RED&&(L===n.FLOAT&&(P=n.R32F),L===n.HALF_FLOAT&&(P=n.R16F),L===n.UNSIGNED_BYTE&&(P=n.R8),L===n.UNSIGNED_SHORT&&O&&(P=O.R16_EXT),L===n.SHORT&&O&&(P=O.R16_SNORM_EXT)),E===n.RED_INTEGER&&(L===n.UNSIGNED_BYTE&&(P=n.R8UI),L===n.UNSIGNED_SHORT&&(P=n.R16UI),L===n.UNSIGNED_INT&&(P=n.R32UI),L===n.BYTE&&(P=n.R8I),L===n.SHORT&&(P=n.R16I),L===n.INT&&(P=n.R32I)),E===n.RG&&(L===n.FLOAT&&(P=n.RG32F),L===n.HALF_FLOAT&&(P=n.RG16F),L===n.UNSIGNED_BYTE&&(P=n.RG8),L===n.UNSIGNED_SHORT&&O&&(P=O.RG16_EXT),L===n.SHORT&&O&&(P=O.RG16_SNORM_EXT)),E===n.RG_INTEGER&&(L===n.UNSIGNED_BYTE&&(P=n.RG8UI),L===n.UNSIGNED_SHORT&&(P=n.RG16UI),L===n.UNSIGNED_INT&&(P=n.RG32UI),L===n.BYTE&&(P=n.RG8I),L===n.SHORT&&(P=n.RG16I),L===n.INT&&(P=n.RG32I)),E===n.RGB_INTEGER&&(L===n.UNSIGNED_BYTE&&(P=n.RGB8UI),L===n.UNSIGNED_SHORT&&(P=n.RGB16UI),L===n.UNSIGNED_INT&&(P=n.RGB32UI),L===n.BYTE&&(P=n.RGB8I),L===n.SHORT&&(P=n.RGB16I),L===n.INT&&(P=n.RGB32I)),E===n.RGBA_INTEGER&&(L===n.UNSIGNED_BYTE&&(P=n.RGBA8UI),L===n.UNSIGNED_SHORT&&(P=n.RGBA16UI),L===n.UNSIGNED_INT&&(P=n.RGBA32UI),L===n.BYTE&&(P=n.RGBA8I),L===n.SHORT&&(P=n.RGBA16I),L===n.INT&&(P=n.RGBA32I)),E===n.RGB&&(L===n.UNSIGNED_SHORT&&O&&(P=O.RGB16_EXT),L===n.SHORT&&O&&(P=O.RGB16_SNORM_EXT),L===n.UNSIGNED_INT_5_9_9_9_REV&&(P=n.RGB9_E5),L===n.UNSIGNED_INT_10F_11F_11F_REV&&(P=n.R11F_G11F_B10F)),E===n.RGBA){let Y=B?Qa:Qe.getTransfer(T);L===n.FLOAT&&(P=n.RGBA32F),L===n.HALF_FLOAT&&(P=n.RGBA16F),L===n.UNSIGNED_BYTE&&(P=Y===ot?n.SRGB8_ALPHA8:n.RGBA8),L===n.UNSIGNED_SHORT&&O&&(P=O.RGBA16_EXT),L===n.SHORT&&O&&(P=O.RGBA16_SNORM_EXT),L===n.UNSIGNED_SHORT_4_4_4_4&&(P=n.RGBA4),L===n.UNSIGNED_SHORT_5_5_5_1&&(P=n.RGB5_A1)}return P!==n.R16F&&P!==n.R32F&&P!==n.RG16F&&P!==n.RG32F&&P!==n.RGBA16F&&P!==n.RGBA32F||e.get("EXT_color_buffer_float"),P}function S(I,E){let L;return I?E===null||E===Li||E===ya?L=n.DEPTH24_STENCIL8:E===In?L=n.DEPTH32F_STENCIL8:E===xa&&(L=n.DEPTH24_STENCIL8,De("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===Li||E===ya?L=n.DEPTH_COMPONENT24:E===In?L=n.DEPTH_COMPONENT32F:E===xa&&(L=n.DEPTH_COMPONENT16),L}function M(I,E){return m(I)===!0||I.isFramebufferTexture&&I.minFilter!==Rn&&I.minFilter!==Tt?Math.log2(Math.max(E.width,E.height))+1:I.mipmaps!==void 0&&I.mipmaps.length>0?I.mipmaps.length:I.isCompressedTexture&&Array.isArray(I.image)?E.mipmaps.length:1}function C(I){let E=I.target;E.removeEventListener("dispose",C),(function(L){let z=i.get(L);if(z.__webglInit===void 0)return;let T=L.source,B=p.get(T);if(B){let O=B[z.__cacheKey];O.usedTimes--,O.usedTimes===0&&N(L),Object.keys(B).length===0&&p.delete(T)}i.remove(L)})(E),E.isVideoTexture&&h.delete(E),E.isHTMLTexture&&u.delete(E)}function U(I){let E=I.target;E.removeEventListener("dispose",U),(function(L){let z=i.get(L);if(L.depthTexture&&(L.depthTexture.dispose(),i.remove(L.depthTexture)),L.isWebGLCubeRenderTarget)for(let B=0;B<6;B++){if(Array.isArray(z.__webglFramebuffer[B]))for(let O=0;O<z.__webglFramebuffer[B].length;O++)n.deleteFramebuffer(z.__webglFramebuffer[B][O]);else n.deleteFramebuffer(z.__webglFramebuffer[B]);z.__webglDepthbuffer&&n.deleteRenderbuffer(z.__webglDepthbuffer[B])}else{if(Array.isArray(z.__webglFramebuffer))for(let B=0;B<z.__webglFramebuffer.length;B++)n.deleteFramebuffer(z.__webglFramebuffer[B]);else n.deleteFramebuffer(z.__webglFramebuffer);if(z.__webglDepthbuffer&&n.deleteRenderbuffer(z.__webglDepthbuffer),z.__webglMultisampledFramebuffer&&n.deleteFramebuffer(z.__webglMultisampledFramebuffer),z.__webglColorRenderbuffer)for(let B=0;B<z.__webglColorRenderbuffer.length;B++)z.__webglColorRenderbuffer[B]&&n.deleteRenderbuffer(z.__webglColorRenderbuffer[B]);z.__webglDepthRenderbuffer&&n.deleteRenderbuffer(z.__webglDepthRenderbuffer)}let T=L.textures;for(let B=0,O=T.length;B<O;B++){let P=i.get(T[B]);P.__webglTexture&&(n.deleteTexture(P.__webglTexture),s.memory.textures--),i.remove(T[B])}i.remove(L)})(E)}function N(I){let E=i.get(I);n.deleteTexture(E.__webglTexture);let L=I.source;delete p.get(L)[E.__cacheKey],s.memory.textures--}let w=0;function D(I,E){let L=i.get(I);if(I.isVideoTexture&&(function(z){let T=s.render.frame;h.get(z)!==T&&(h.set(z,T),z.update())})(I),I.isRenderTargetTexture===!1&&I.isExternalTexture!==!0&&I.version>0&&L.__version!==I.version){let z=I.image;if(z===null)De("WebGLRenderer: Texture marked for update but no image data found.");else{if(z.complete!==!1)return void se(L,I,E);De("WebGLRenderer: Texture marked for update but image is incomplete")}}else I.isExternalTexture&&(L.__webglTexture=I.sourceTexture?I.sourceTexture:null);t.bindTexture(n.TEXTURE_2D,L.__webglTexture,n.TEXTURE0+E)}let F={[gr]:n.REPEAT,[qi]:n.CLAMP_TO_EDGE,[To]:n.MIRRORED_REPEAT},H={[Rn]:n.NEAREST,[up]:n.NEAREST_MIPMAP_NEAREST,[Ts]:n.NEAREST_MIPMAP_LINEAR,[Tt]:n.LINEAR,[cl]:n.LINEAR_MIPMAP_NEAREST,[qn]:n.LINEAR_MIPMAP_LINEAR},k={[mp]:n.NEVER,[yp]:n.ALWAYS,[gp]:n.LESS,[yl]:n.LEQUAL,[vp]:n.EQUAL,[Ml]:n.GEQUAL,[_p]:n.GREATER,[xp]:n.NOTEQUAL};function V(I,E){if(E.type!==In||e.has("OES_texture_float_linear")!==!1||E.magFilter!==Tt&&E.magFilter!==cl&&E.magFilter!==Ts&&E.magFilter!==qn&&E.minFilter!==Tt&&E.minFilter!==cl&&E.minFilter!==Ts&&E.minFilter!==qn||De("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(I,n.TEXTURE_WRAP_S,F[E.wrapS]),n.texParameteri(I,n.TEXTURE_WRAP_T,F[E.wrapT]),I!==n.TEXTURE_3D&&I!==n.TEXTURE_2D_ARRAY||n.texParameteri(I,n.TEXTURE_WRAP_R,F[E.wrapR]),n.texParameteri(I,n.TEXTURE_MAG_FILTER,H[E.magFilter]),n.texParameteri(I,n.TEXTURE_MIN_FILTER,H[E.minFilter]),E.compareFunction&&(n.texParameteri(I,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(I,n.TEXTURE_COMPARE_FUNC,k[E.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===Rn||E.minFilter!==Ts&&E.minFilter!==qn||E.type===In&&e.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||i.get(E).__currentAnisotropy){let L=e.get("EXT_texture_filter_anisotropic");n.texParameterf(I,L.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,r.getMaxAnisotropy())),i.get(E).__currentAnisotropy=E.anisotropy}}}function q(I,E){let L=!1;I.__webglInit===void 0&&(I.__webglInit=!0,E.addEventListener("dispose",C));let z=E.source,T=p.get(z);T===void 0&&(T={},p.set(z,T));let B=(function(O){let P=[];return P.push(O.wrapS),P.push(O.wrapT),P.push(O.wrapR||0),P.push(O.magFilter),P.push(O.minFilter),P.push(O.anisotropy),P.push(O.internalFormat),P.push(O.format),P.push(O.type),P.push(O.generateMipmaps),P.push(O.premultiplyAlpha),P.push(O.flipY),P.push(O.unpackAlignment),P.push(O.colorSpace),P.join()})(E);if(B!==I.__cacheKey){T[B]===void 0&&(T[B]={texture:n.createTexture(),usedTimes:0},s.memory.textures++,L=!0),T[B].usedTimes++;let O=T[I.__cacheKey];O!==void 0&&(T[I.__cacheKey].usedTimes--,O.usedTimes===0&&N(E)),I.__cacheKey=B,I.__webglTexture=T[B].texture}return L}function Z(I,E,L){return Math.floor(Math.floor(I/L)/E)}function se(I,E,L){let z=n.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(z=n.TEXTURE_2D_ARRAY),E.isData3DTexture&&(z=n.TEXTURE_3D);let T=q(I,E),B=E.source;t.bindTexture(z,I.__webglTexture,n.TEXTURE0+L);let O=i.get(B);if(B.version!==O.__version||T===!0){if(t.activeTexture(n.TEXTURE0+L),!(typeof ImageBitmap<"u"&&E.image instanceof ImageBitmap)){let de=Qe.getPrimaries(Qe.workingColorSpace),he=E.colorSpace===Cr?null:Qe.getPrimaries(E.colorSpace),xe=E.colorSpace===Cr||de===he?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,E.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,xe)}t.pixelStorei(n.UNPACK_ALIGNMENT,E.unpackAlignment);let P=_(E.image,!1,r.maxTextureSize);P=be(E,P);let Y=a.convert(E.format,E.colorSpace),K=a.convert(E.type),te,ue=y(E.internalFormat,Y,K,E.normalized,E.colorSpace,E.isVideoTexture);V(z,E);let we=E.mipmaps,Ae=E.isVideoTexture!==!0,ge=O.__version===void 0||T===!0,Oe=B.dataReady,oe=M(E,P);if(E.isDepthTexture)ue=S(E.format===wr,E.type),ge&&(Ae?t.texStorage2D(n.TEXTURE_2D,1,ue,P.width,P.height):t.texImage2D(n.TEXTURE_2D,0,ue,P.width,P.height,0,Y,K,null));else if(E.isDataTexture)if(we.length>0){Ae&&ge&&t.texStorage2D(n.TEXTURE_2D,oe,ue,we[0].width,we[0].height);for(let de=0,he=we.length;de<he;de++)te=we[de],Ae?Oe&&t.texSubImage2D(n.TEXTURE_2D,de,0,0,te.width,te.height,Y,K,te.data):t.texImage2D(n.TEXTURE_2D,de,ue,te.width,te.height,0,Y,K,te.data);E.generateMipmaps=!1}else Ae?(ge&&t.texStorage2D(n.TEXTURE_2D,oe,ue,P.width,P.height),Oe&&(function(de,he,xe,ft){let st=de.updateRanges;if(st.length===0)t.texSubImage2D(n.TEXTURE_2D,0,0,0,he.width,he.height,xe,ft,he.data);else{st.sort((Ze,Wt)=>Ze.start-Wt.start);let Ct=0;for(let Ze=1;Ze<st.length;Ze++){let Wt=st[Ct],mt=st[Ze],Ft=Wt.start+Wt.count,St=Z(mt.start,he.width,4),wn=Z(Wt.start,he.width,4);mt.start<=Ft+1&&St===wn&&Z(mt.start+mt.count-1,he.width,4)===St?Wt.count=Math.max(Wt.count,mt.start+mt.count-Wt.start):(++Ct,st[Ct]=mt)}st.length=Ct+1;let rn=t.getParameter(n.UNPACK_ROW_LENGTH),Ie=t.getParameter(n.UNPACK_SKIP_PIXELS),ct=t.getParameter(n.UNPACK_SKIP_ROWS);t.pixelStorei(n.UNPACK_ROW_LENGTH,he.width);for(let Ze=0,Wt=st.length;Ze<Wt;Ze++){let mt=st[Ze],Ft=Math.floor(mt.start/4),St=Math.ceil(mt.count/4),wn=Ft%he.width,Nn=Math.floor(Ft/he.width),or=St;t.pixelStorei(n.UNPACK_SKIP_PIXELS,wn),t.pixelStorei(n.UNPACK_SKIP_ROWS,Nn),t.texSubImage2D(n.TEXTURE_2D,0,wn,Nn,or,1,xe,ft,he.data)}de.clearUpdateRanges(),t.pixelStorei(n.UNPACK_ROW_LENGTH,rn),t.pixelStorei(n.UNPACK_SKIP_PIXELS,Ie),t.pixelStorei(n.UNPACK_SKIP_ROWS,ct)}})(E,P,Y,K)):t.texImage2D(n.TEXTURE_2D,0,ue,P.width,P.height,0,Y,K,P.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){Ae&&ge&&t.texStorage3D(n.TEXTURE_2D_ARRAY,oe,ue,we[0].width,we[0].height,P.depth);for(let de=0,he=we.length;de<he;de++)if(te=we[de],E.format!==Yn)if(Y!==null)if(Ae){if(Oe)if(E.layerUpdates.size>0){let xe=Yh(te.width,te.height,E.format,E.type);for(let ft of E.layerUpdates){let st=te.data.subarray(ft*xe/te.data.BYTES_PER_ELEMENT,(ft+1)*xe/te.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,de,0,0,ft,te.width,te.height,1,Y,st)}E.clearLayerUpdates()}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,de,0,0,0,te.width,te.height,P.depth,Y,te.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,de,ue,te.width,te.height,P.depth,0,te.data,0,0);else De("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Ae?Oe&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,de,0,0,0,te.width,te.height,P.depth,Y,K,te.data):t.texImage3D(n.TEXTURE_2D_ARRAY,de,ue,te.width,te.height,P.depth,0,Y,K,te.data)}else{Ae&&ge&&t.texStorage2D(n.TEXTURE_2D,oe,ue,we[0].width,we[0].height);for(let de=0,he=we.length;de<he;de++)te=we[de],E.format!==Yn?Y!==null?Ae?Oe&&t.compressedTexSubImage2D(n.TEXTURE_2D,de,0,0,te.width,te.height,Y,te.data):t.compressedTexImage2D(n.TEXTURE_2D,de,ue,te.width,te.height,0,te.data):De("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Ae?Oe&&t.texSubImage2D(n.TEXTURE_2D,de,0,0,te.width,te.height,Y,K,te.data):t.texImage2D(n.TEXTURE_2D,de,ue,te.width,te.height,0,Y,K,te.data)}else if(E.isDataArrayTexture)if(Ae){if(ge&&t.texStorage3D(n.TEXTURE_2D_ARRAY,oe,ue,P.width,P.height,P.depth),Oe)if(E.layerUpdates.size>0){let de=Yh(P.width,P.height,E.format,E.type);for(let he of E.layerUpdates){let xe=P.data.subarray(he*de/P.data.BYTES_PER_ELEMENT,(he+1)*de/P.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,he,P.width,P.height,1,Y,K,xe)}E.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,P.width,P.height,P.depth,Y,K,P.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,ue,P.width,P.height,P.depth,0,Y,K,P.data);else if(E.isData3DTexture)Ae?(ge&&t.texStorage3D(n.TEXTURE_3D,oe,ue,P.width,P.height,P.depth),Oe&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,P.width,P.height,P.depth,Y,K,P.data)):t.texImage3D(n.TEXTURE_3D,0,ue,P.width,P.height,P.depth,0,Y,K,P.data);else if(E.isFramebufferTexture){if(ge)if(Ae)t.texStorage2D(n.TEXTURE_2D,oe,ue,P.width,P.height);else{let de=P.width,he=P.height;for(let xe=0;xe<oe;xe++)t.texImage2D(n.TEXTURE_2D,xe,ue,de,he,0,Y,K,null),de>>=1,he>>=1}}else if(E.isHTMLTexture){if("texElementImage2D"in n){let de=n.canvas;if(de.hasAttribute("layoutsubtree")||de.setAttribute("layoutsubtree","true"),P.parentNode!==de)return de.appendChild(P),u.add(E),de.onpaint=he=>{let xe=he.changedElements;for(let ft of u)xe.includes(ft.image)&&(ft.needsUpdate=!0)},void de.requestPaint();if(n.texElementImage2D.length===3)n.texElementImage2D(n.TEXTURE_2D,n.RGBA8,P);else{let xe=n.RGBA,ft=n.RGBA,st=n.UNSIGNED_BYTE;n.texElementImage2D(n.TEXTURE_2D,0,xe,ft,st,P)}n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE)}}else if(we.length>0){if(Ae&&ge){let de=ie(we[0]);t.texStorage2D(n.TEXTURE_2D,oe,ue,de.width,de.height)}for(let de=0,he=we.length;de<he;de++)te=we[de],Ae?Oe&&t.texSubImage2D(n.TEXTURE_2D,de,0,0,Y,K,te):t.texImage2D(n.TEXTURE_2D,de,ue,Y,K,te);E.generateMipmaps=!1}else if(Ae){if(ge){let de=ie(P);t.texStorage2D(n.TEXTURE_2D,oe,ue,de.width,de.height)}Oe&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,Y,K,P)}else t.texImage2D(n.TEXTURE_2D,0,ue,Y,K,P);m(E)&&v(z),O.__version=B.version,E.onUpdate&&E.onUpdate(E)}I.__version=E.version}function me(I,E,L,z,T,B){let O=a.convert(L.format,L.colorSpace),P=a.convert(L.type),Y=y(L.internalFormat,O,P,L.normalized,L.colorSpace),K=i.get(E),te=i.get(L);if(te.__renderTarget=E,!K.__hasExternalTextures){let ue=Math.max(1,E.width>>B),we=Math.max(1,E.height>>B);T===n.TEXTURE_3D||T===n.TEXTURE_2D_ARRAY?t.texImage3D(T,B,Y,ue,we,E.depth,0,O,P,null):t.texImage2D(T,B,Y,ue,we,0,O,P,null)}t.bindFramebuffer(n.FRAMEBUFFER,I),ce(E)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,z,T,te.__webglTexture,0,re(E)):(T===n.TEXTURE_2D||T>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&T<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,z,T,te.__webglTexture,B),t.bindFramebuffer(n.FRAMEBUFFER,null)}function Ee(I,E,L){if(n.bindRenderbuffer(n.RENDERBUFFER,I),E.depthBuffer){let z=E.depthTexture,T=z&&z.isDepthTexture?z.type:null,B=S(E.stencilBuffer,T),O=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;ce(E)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,re(E),B,E.width,E.height):L?n.renderbufferStorageMultisample(n.RENDERBUFFER,re(E),B,E.width,E.height):n.renderbufferStorage(n.RENDERBUFFER,B,E.width,E.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,O,n.RENDERBUFFER,I)}else{let z=E.textures;for(let T=0;T<z.length;T++){let B=z[T],O=a.convert(B.format,B.colorSpace),P=a.convert(B.type),Y=y(B.internalFormat,O,P,B.normalized,B.colorSpace);ce(E)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,re(E),Y,E.width,E.height):L?n.renderbufferStorageMultisample(n.RENDERBUFFER,re(E),Y,E.width,E.height):n.renderbufferStorage(n.RENDERBUFFER,Y,E.width,E.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function _e(I,E,L){let z=E.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(n.FRAMEBUFFER,I),!E.depthTexture||!E.depthTexture.isDepthTexture)throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let T=i.get(E.depthTexture);if(T.__renderTarget=E,T.__webglTexture&&E.depthTexture.image.width===E.width&&E.depthTexture.image.height===E.height||(E.depthTexture.image.width=E.width,E.depthTexture.image.height=E.height,E.depthTexture.needsUpdate=!0),z){if(T.__webglInit===void 0&&(T.__webglInit=!0,E.depthTexture.addEventListener("dispose",C)),T.__webglTexture===void 0){T.__webglTexture=n.createTexture(),t.bindTexture(n.TEXTURE_CUBE_MAP,T.__webglTexture),V(n.TEXTURE_CUBE_MAP,E.depthTexture);let K=a.convert(E.depthTexture.format),te=a.convert(E.depthTexture.type),ue;E.depthTexture.format===tr?ue=n.DEPTH_COMPONENT24:E.depthTexture.format===wr&&(ue=n.DEPTH24_STENCIL8);for(let we=0;we<6;we++)n.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+we,0,ue,E.width,E.height,0,K,te,null)}}else D(E.depthTexture,0);let B=T.__webglTexture,O=re(E),P=z?n.TEXTURE_CUBE_MAP_POSITIVE_X+L:n.TEXTURE_2D,Y=E.depthTexture.format===wr?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;if(E.depthTexture.format===tr)ce(E)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,Y,P,B,0,O):n.framebufferTexture2D(n.FRAMEBUFFER,Y,P,B,0);else{if(E.depthTexture.format!==wr)throw new Error("THREE.WebGLTextures: Unknown depthTexture format.");ce(E)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,Y,P,B,0,O):n.framebufferTexture2D(n.FRAMEBUFFER,Y,P,B,0)}}function $(I){let E=i.get(I),L=I.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==I.depthTexture){let z=I.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),z){let T=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,z.removeEventListener("dispose",T)};z.addEventListener("dispose",T),E.__depthDisposeCallback=T}E.__boundDepthTexture=z}if(I.depthTexture&&!E.__autoAllocateDepthBuffer)if(L)for(let z=0;z<6;z++)_e(E.__webglFramebuffer[z],I,z);else{let z=I.texture.mipmaps;z&&z.length>0?_e(E.__webglFramebuffer[0],I,0):_e(E.__webglFramebuffer,I,0)}else if(L){E.__webglDepthbuffer=[];for(let z=0;z<6;z++)if(t.bindFramebuffer(n.FRAMEBUFFER,E.__webglFramebuffer[z]),E.__webglDepthbuffer[z]===void 0)E.__webglDepthbuffer[z]=n.createRenderbuffer(),Ee(E.__webglDepthbuffer[z],I,!1);else{let T=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,B=E.__webglDepthbuffer[z];n.bindRenderbuffer(n.RENDERBUFFER,B),n.framebufferRenderbuffer(n.FRAMEBUFFER,T,n.RENDERBUFFER,B)}}else{let z=I.texture.mipmaps;if(z&&z.length>0?t.bindFramebuffer(n.FRAMEBUFFER,E.__webglFramebuffer[0]):t.bindFramebuffer(n.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=n.createRenderbuffer(),Ee(E.__webglDepthbuffer,I,!1);else{let T=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,B=E.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,B),n.framebufferRenderbuffer(n.FRAMEBUFFER,T,n.RENDERBUFFER,B)}}t.bindFramebuffer(n.FRAMEBUFFER,null)}let G=[],Q=[];function re(I){return Math.min(r.maxSamples,I.samples)}function ce(I){let E=i.get(I);return I.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function be(I,E){let L=I.colorSpace,z=I.format,T=I.type;return I.isCompressedTexture===!0||I.isVideoTexture===!0||L!==$a&&L!==Cr&&(Qe.getTransfer(L)===ot?z===Yn&&T===Sn||De("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Ne("WebGLTextures: Unsupported texture color space:",L)),E}function ie(I){return typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement?(l.width=I.naturalWidth||I.width,l.height=I.naturalHeight||I.height):typeof VideoFrame<"u"&&I instanceof VideoFrame?(l.width=I.displayWidth,l.height=I.displayHeight):(l.width=I.width,l.height=I.height),l}this.allocateTextureUnit=function(){let I=w;return I>=r.maxTextures&&De("WebGLTextures: Trying to use "+I+" texture units while this GPU supports only "+r.maxTextures),w+=1,I},this.resetTextureUnits=function(){w=0},this.getTextureUnits=function(){return w},this.setTextureUnits=function(I){w=I},this.setTexture2D=D,this.setTexture2DArray=function(I,E){let L=i.get(I);I.isRenderTargetTexture===!1&&I.version>0&&L.__version!==I.version?se(L,I,E):(I.isExternalTexture&&(L.__webglTexture=I.sourceTexture?I.sourceTexture:null),t.bindTexture(n.TEXTURE_2D_ARRAY,L.__webglTexture,n.TEXTURE0+E))},this.setTexture3D=function(I,E){let L=i.get(I);I.isRenderTargetTexture===!1&&I.version>0&&L.__version!==I.version?se(L,I,E):t.bindTexture(n.TEXTURE_3D,L.__webglTexture,n.TEXTURE0+E)},this.setTextureCube=function(I,E){let L=i.get(I);I.isCubeDepthTexture!==!0&&I.version>0&&L.__version!==I.version?(function(z,T,B){if(T.image.length!==6)return;let O=q(z,T),P=T.source;t.bindTexture(n.TEXTURE_CUBE_MAP,z.__webglTexture,n.TEXTURE0+B);let Y=i.get(P);if(P.version!==Y.__version||O===!0){t.activeTexture(n.TEXTURE0+B);let K=Qe.getPrimaries(Qe.workingColorSpace),te=T.colorSpace===Cr?null:Qe.getPrimaries(T.colorSpace),ue=T.colorSpace===Cr||K===te?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,T.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,T.premultiplyAlpha),t.pixelStorei(n.UNPACK_ALIGNMENT,T.unpackAlignment),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,ue);let we=T.isCompressedTexture||T.image[0].isCompressedTexture,Ae=T.image[0]&&T.image[0].isDataTexture,ge=[];for(let Ie=0;Ie<6;Ie++)ge[Ie]=we||Ae?Ae?T.image[Ie].image:T.image[Ie]:_(T.image[Ie],!0,r.maxCubemapSize),ge[Ie]=be(T,ge[Ie]);let Oe=ge[0],oe=a.convert(T.format,T.colorSpace),de=a.convert(T.type),he=y(T.internalFormat,oe,de,T.normalized,T.colorSpace),xe=T.isVideoTexture!==!0,ft=Y.__version===void 0||O===!0,st=P.dataReady,Ct,rn=M(T,Oe);if(V(n.TEXTURE_CUBE_MAP,T),we){xe&&ft&&t.texStorage2D(n.TEXTURE_CUBE_MAP,rn,he,Oe.width,Oe.height);for(let Ie=0;Ie<6;Ie++){Ct=ge[Ie].mipmaps;for(let ct=0;ct<Ct.length;ct++){let Ze=Ct[ct];T.format!==Yn?oe!==null?xe?st&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,ct,0,0,Ze.width,Ze.height,oe,Ze.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,ct,he,Ze.width,Ze.height,0,Ze.data):De("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):xe?st&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,ct,0,0,Ze.width,Ze.height,oe,de,Ze.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,ct,he,Ze.width,Ze.height,0,oe,de,Ze.data)}}}else{if(Ct=T.mipmaps,xe&&ft){Ct.length>0&&rn++;let Ie=ie(ge[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,rn,he,Ie.width,Ie.height)}for(let Ie=0;Ie<6;Ie++)if(Ae){xe?st&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,0,0,0,ge[Ie].width,ge[Ie].height,oe,de,ge[Ie].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,0,he,ge[Ie].width,ge[Ie].height,0,oe,de,ge[Ie].data);for(let ct=0;ct<Ct.length;ct++){let Ze=Ct[ct].image[Ie].image;xe?st&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,ct+1,0,0,Ze.width,Ze.height,oe,de,Ze.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,ct+1,he,Ze.width,Ze.height,0,oe,de,Ze.data)}}else{xe?st&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,0,0,0,oe,de,ge[Ie]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,0,he,oe,de,ge[Ie]);for(let ct=0;ct<Ct.length;ct++){let Ze=Ct[ct];xe?st&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,ct+1,0,0,oe,de,Ze.image[Ie]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Ie,ct+1,he,oe,de,Ze.image[Ie])}}}m(T)&&v(n.TEXTURE_CUBE_MAP),Y.__version=P.version,T.onUpdate&&T.onUpdate(T)}z.__version=T.version})(L,I,E):t.bindTexture(n.TEXTURE_CUBE_MAP,L.__webglTexture,n.TEXTURE0+E)},this.rebindTextures=function(I,E,L){let z=i.get(I);E!==void 0&&me(z.__webglFramebuffer,I,I.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),L!==void 0&&$(I)},this.setupRenderTarget=function(I){let E=I.texture,L=i.get(I),z=i.get(E);I.addEventListener("dispose",U);let T=I.textures,B=I.isWebGLCubeRenderTarget===!0,O=T.length>1;if(O||(z.__webglTexture===void 0&&(z.__webglTexture=n.createTexture()),z.__version=E.version,s.memory.textures++),B){L.__webglFramebuffer=[];for(let P=0;P<6;P++)if(E.mipmaps&&E.mipmaps.length>0){L.__webglFramebuffer[P]=[];for(let Y=0;Y<E.mipmaps.length;Y++)L.__webglFramebuffer[P][Y]=n.createFramebuffer()}else L.__webglFramebuffer[P]=n.createFramebuffer()}else{if(E.mipmaps&&E.mipmaps.length>0){L.__webglFramebuffer=[];for(let P=0;P<E.mipmaps.length;P++)L.__webglFramebuffer[P]=n.createFramebuffer()}else L.__webglFramebuffer=n.createFramebuffer();if(O)for(let P=0,Y=T.length;P<Y;P++){let K=i.get(T[P]);K.__webglTexture===void 0&&(K.__webglTexture=n.createTexture(),s.memory.textures++)}if(I.samples>0&&ce(I)===!1){L.__webglMultisampledFramebuffer=n.createFramebuffer(),L.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,L.__webglMultisampledFramebuffer);for(let P=0;P<T.length;P++){let Y=T[P];L.__webglColorRenderbuffer[P]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,L.__webglColorRenderbuffer[P]);let K=a.convert(Y.format,Y.colorSpace),te=a.convert(Y.type),ue=y(Y.internalFormat,K,te,Y.normalized,Y.colorSpace,I.isXRRenderTarget===!0),we=re(I);n.renderbufferStorageMultisample(n.RENDERBUFFER,we,ue,I.width,I.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+P,n.RENDERBUFFER,L.__webglColorRenderbuffer[P])}n.bindRenderbuffer(n.RENDERBUFFER,null),I.depthBuffer&&(L.__webglDepthRenderbuffer=n.createRenderbuffer(),Ee(L.__webglDepthRenderbuffer,I,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(B){t.bindTexture(n.TEXTURE_CUBE_MAP,z.__webglTexture),V(n.TEXTURE_CUBE_MAP,E);for(let P=0;P<6;P++)if(E.mipmaps&&E.mipmaps.length>0)for(let Y=0;Y<E.mipmaps.length;Y++)me(L.__webglFramebuffer[P][Y],I,E,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+P,Y);else me(L.__webglFramebuffer[P],I,E,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+P,0);m(E)&&v(n.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(O){for(let P=0,Y=T.length;P<Y;P++){let K=T[P],te=i.get(K),ue=n.TEXTURE_2D;(I.isWebGL3DRenderTarget||I.isWebGLArrayRenderTarget)&&(ue=I.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(ue,te.__webglTexture),V(ue,K),me(L.__webglFramebuffer,I,K,n.COLOR_ATTACHMENT0+P,ue,0),m(K)&&v(ue)}t.unbindTexture()}else{let P=n.TEXTURE_2D;if((I.isWebGL3DRenderTarget||I.isWebGLArrayRenderTarget)&&(P=I.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(P,z.__webglTexture),V(P,E),E.mipmaps&&E.mipmaps.length>0)for(let Y=0;Y<E.mipmaps.length;Y++)me(L.__webglFramebuffer[Y],I,E,n.COLOR_ATTACHMENT0,P,Y);else me(L.__webglFramebuffer,I,E,n.COLOR_ATTACHMENT0,P,0);m(E)&&v(P),t.unbindTexture()}I.depthBuffer&&$(I)},this.updateRenderTargetMipmap=function(I){let E=I.textures;for(let L=0,z=E.length;L<z;L++){let T=E[L];if(m(T)){let B=x(I),O=i.get(T).__webglTexture;t.bindTexture(B,O),v(B),t.unbindTexture()}}},this.updateMultisampleRenderTarget=function(I){if(I.samples>0){if(ce(I)===!1){let E=I.textures,L=I.width,z=I.height,T=n.COLOR_BUFFER_BIT,B=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,O=i.get(I),P=E.length>1;if(P)for(let K=0;K<E.length;K++)t.bindFramebuffer(n.FRAMEBUFFER,O.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+K,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,O.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+K,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,O.__webglMultisampledFramebuffer);let Y=I.texture.mipmaps;Y&&Y.length>0?t.bindFramebuffer(n.DRAW_FRAMEBUFFER,O.__webglFramebuffer[0]):t.bindFramebuffer(n.DRAW_FRAMEBUFFER,O.__webglFramebuffer);for(let K=0;K<E.length;K++){if(I.resolveDepthBuffer&&(I.depthBuffer&&(T|=n.DEPTH_BUFFER_BIT),I.stencilBuffer&&I.resolveStencilBuffer&&(T|=n.STENCIL_BUFFER_BIT)),P){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,O.__webglColorRenderbuffer[K]);let te=i.get(E[K]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,te,0)}n.blitFramebuffer(0,0,L,z,0,0,L,z,T,n.NEAREST),c===!0&&(G.length=0,Q.length=0,G.push(n.COLOR_ATTACHMENT0+K),I.depthBuffer&&I.resolveDepthBuffer===!1&&(G.push(B),Q.push(B),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,Q)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,G))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),P)for(let K=0;K<E.length;K++){t.bindFramebuffer(n.FRAMEBUFFER,O.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+K,n.RENDERBUFFER,O.__webglColorRenderbuffer[K]);let te=i.get(E[K]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,O.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+K,n.TEXTURE_2D,te,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,O.__webglMultisampledFramebuffer)}else if(I.depthBuffer&&I.resolveDepthBuffer===!1&&c){let E=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[E])}}},this.setupDepthRenderbuffer=$,this.setupFrameBufferTexture=me,this.useMultisampledRTT=ce,this.isReversedDepthBuffer=function(){return t.buffers.depth.getReversed()}}function S0(n,e){return{convert:function(t,i=Cr){let r,a=Qe.getTransfer(i);if(t===Sn)return n.UNSIGNED_BYTE;if(t===ul)return n.UNSIGNED_SHORT_4_4_4_4;if(t===dl)return n.UNSIGNED_SHORT_5_5_5_1;if(t===lh)return n.UNSIGNED_INT_5_9_9_9_REV;if(t===ch)return n.UNSIGNED_INT_10F_11F_11F_REV;if(t===sh)return n.BYTE;if(t===oh)return n.SHORT;if(t===xa)return n.UNSIGNED_SHORT;if(t===hl)return n.INT;if(t===Li)return n.UNSIGNED_INT;if(t===In)return n.FLOAT;if(t===hi)return n.HALF_FLOAT;if(t===dp)return n.ALPHA;if(t===pp)return n.RGB;if(t===Yn)return n.RGBA;if(t===tr)return n.DEPTH_COMPONENT;if(t===wr)return n.DEPTH_STENCIL;if(t===Ma)return n.RED;if(t===pl)return n.RED_INTEGER;if(t===Ar)return n.RG;if(t===hh)return n.RG_INTEGER;if(t===uh)return n.RGBA_INTEGER;if(t===fl||t===ml||t===gl||t===vl)if(a===ot){if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r===null)return null;if(t===fl)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(t===ml)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(t===gl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(t===vl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else{if(r=e.get("WEBGL_compressed_texture_s3tc"),r===null)return null;if(t===fl)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(t===ml)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(t===gl)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(t===vl)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}if(t===dh||t===ph||t===fh||t===mh){if(r=e.get("WEBGL_compressed_texture_pvrtc"),r===null)return null;if(t===dh)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(t===ph)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(t===fh)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(t===mh)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}if(t===gh||t===vh||t===_h||t===xh||t===yh||t===_l||t===Mh){if(r=e.get("WEBGL_compressed_texture_etc"),r===null)return null;if(t===gh||t===vh)return a===ot?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(t===_h)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(t===xh)return r.COMPRESSED_R11_EAC;if(t===yh)return r.COMPRESSED_SIGNED_R11_EAC;if(t===_l)return r.COMPRESSED_RG11_EAC;if(t===Mh)return r.COMPRESSED_SIGNED_RG11_EAC}if(t===bh||t===Sh||t===Th||t===Eh||t===wh||t===Ah||t===Ch||t===Rh||t===Ph||t===Ih||t===Lh||t===Dh||t===Nh||t===Uh){if(r=e.get("WEBGL_compressed_texture_astc"),r===null)return null;if(t===bh)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(t===Sh)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(t===Th)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(t===Eh)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(t===wh)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(t===Ah)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(t===Ch)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(t===Rh)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(t===Ph)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(t===Ih)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(t===Lh)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(t===Dh)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(t===Nh)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(t===Uh)return a===ot?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}if(t===Fh||t===Oh||t===Bh){if(r=e.get("EXT_texture_compression_bptc"),r===null)return null;if(t===Fh)return a===ot?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(t===Oh)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(t===Bh)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}if(t===zh||t===kh||t===xl||t===Gh){if(r=e.get("EXT_texture_compression_rgtc"),r===null)return null;if(t===zh)return r.COMPRESSED_RED_RGTC1_EXT;if(t===kh)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(t===xl)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(t===Gh)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}return t===ya?n.UNSIGNED_INT_24_8:n[t]!==void 0?n[t]:null}}}var pu=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let i=new ls(e.texture);e.depthNear===t.depthNear&&e.depthFar===t.depthFar||(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=i}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,i=new sn({vertexShader:`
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

}`,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Et(new Wn(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},fu=class extends si{constructor(e,t){super();let i=this,r=null,a=1,s=null,o="local-floor",c=1,l=null,h=null,u=null,d=null,p=null,g=null,f=typeof XRWebGLBinding<"u",_=new pu,m={},v=t.getContextAttributes(),x=null,y=null,S=[],M=[],C=new le,U=null,N=new jt;N.viewport=new ut;let w=new jt;w.viewport=new ut;let D=[N,w],F=new rl,H=null,k=null;function V(G){let Q=M.indexOf(G.inputSource);if(Q===-1)return;let re=S[Q];re!==void 0&&(re.update(G.inputSource,G.frame,l||s),re.dispatchEvent({type:G.type,data:G.inputSource}))}function q(){r.removeEventListener("select",V),r.removeEventListener("selectstart",V),r.removeEventListener("selectend",V),r.removeEventListener("squeeze",V),r.removeEventListener("squeezestart",V),r.removeEventListener("squeezeend",V),r.removeEventListener("end",q),r.removeEventListener("inputsourceschange",Z);for(let G=0;G<S.length;G++){let Q=M[G];Q!==null&&(M[G]=null,S[G].disconnect(Q))}H=null,k=null,_.reset();for(let G in m)delete m[G];e.setRenderTarget(x),p=null,d=null,u=null,r=null,y=null,$.stop(),i.isPresenting=!1,e.setPixelRatio(U),e.setSize(C.width,C.height,!1),i.dispatchEvent({type:"sessionend"})}function Z(G){for(let Q=0;Q<G.removed.length;Q++){let re=G.removed[Q],ce=M.indexOf(re);ce>=0&&(M[ce]=null,S[ce].disconnect(re))}for(let Q=0;Q<G.added.length;Q++){let re=G.added[Q],ce=M.indexOf(re);if(ce===-1){for(let ie=0;ie<S.length;ie++){if(ie>=M.length){M.push(re),ce=ie;break}if(M[ie]===null){M[ie]=re,ce=ie;break}}if(ce===-1)break}let be=S[ce];be&&be.connect(re)}}this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(G){let Q=S[G];return Q===void 0&&(Q=new ca,S[G]=Q),Q.getTargetRaySpace()},this.getControllerGrip=function(G){let Q=S[G];return Q===void 0&&(Q=new ca,S[G]=Q),Q.getGripSpace()},this.getHand=function(G){let Q=S[G];return Q===void 0&&(Q=new ca,S[G]=Q),Q.getHandSpace()},this.setFramebufferScaleFactor=function(G){a=G,i.isPresenting===!0&&De("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(G){o=G,i.isPresenting===!0&&De("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||s},this.setReferenceSpace=function(G){l=G},this.getBaseLayer=function(){return d!==null?d:p},this.getBinding=function(){return u===null&&f&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return g},this.getSession=function(){return r},this.setSession=async function(G){if(r=G,r!==null){if(x=e.getRenderTarget(),r.addEventListener("select",V),r.addEventListener("selectstart",V),r.addEventListener("selectend",V),r.addEventListener("squeeze",V),r.addEventListener("squeezestart",V),r.addEventListener("squeezeend",V),r.addEventListener("end",q),r.addEventListener("inputsourceschange",Z),v.xrCompatible!==!0&&await t.makeXRCompatible(),U=e.getPixelRatio(),e.getSize(C),f&&"createProjectionLayer"in XRWebGLBinding.prototype){let Q=null,re=null,ce=null;v.depth&&(ce=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Q=v.stencil?wr:tr,re=v.stencil?ya:Li);let be={colorFormat:t.RGBA8,depthFormat:ce,scaleFactor:a};u=this.getBinding(),d=u.createProjectionLayer(be),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new yn(d.textureWidth,d.textureHeight,{format:Yn,type:Sn,depthTexture:new Ci(d.textureWidth,d.textureHeight,re,void 0,void 0,void 0,void 0,void 0,void 0,Q),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}else{let Q={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:a};p=new XRWebGLLayer(r,t,Q),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),y=new yn(p.framebufferWidth,p.framebufferHeight,{format:Yn,type:Sn,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(c),l=null,s=await r.requestReferenceSpace(o),$.setContext(r),$.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};let se=new R,me=new R;function Ee(G,Q){Q===null?G.matrixWorld.copy(G.matrix):G.matrixWorld.multiplyMatrices(Q.matrixWorld,G.matrix),G.matrixWorldInverse.copy(G.matrixWorld).invert()}this.updateCamera=function(G){if(r===null)return;let Q=G.near,re=G.far;_.texture!==null&&(_.depthNear>0&&(Q=_.depthNear),_.depthFar>0&&(re=_.depthFar)),F.near=w.near=N.near=Q,F.far=w.far=N.far=re,H===F.near&&k===F.far||(r.updateRenderState({depthNear:F.near,depthFar:F.far}),H=F.near,k=F.far),F.layers.mask=6|G.layers.mask,N.layers.mask=-5&F.layers.mask,w.layers.mask=-3&F.layers.mask;let ce=G.parent,be=F.cameras;Ee(F,ce);for(let ie=0;ie<be.length;ie++)Ee(be[ie],ce);be.length===2?(function(ie,I,E){se.setFromMatrixPosition(I.matrixWorld),me.setFromMatrixPosition(E.matrixWorld);let L=se.distanceTo(me),z=I.projectionMatrix.elements,T=E.projectionMatrix.elements,B=z[14]/(z[10]-1),O=z[14]/(z[10]+1),P=(z[9]+1)/z[5],Y=(z[9]-1)/z[5],K=(z[8]-1)/z[0],te=(T[8]+1)/T[0],ue=B*K,we=B*te,Ae=L/(-K+te),ge=Ae*-K;if(I.matrixWorld.decompose(ie.position,ie.quaternion,ie.scale),ie.translateX(ge),ie.translateZ(Ae),ie.matrixWorld.compose(ie.position,ie.quaternion,ie.scale),ie.matrixWorldInverse.copy(ie.matrixWorld).invert(),z[10]===-1)ie.projectionMatrix.copy(I.projectionMatrix),ie.projectionMatrixInverse.copy(I.projectionMatrixInverse);else{let Oe=B+Ae,oe=O+Ae,de=ue-ge,he=we+(L-ge),xe=P*O/oe*Oe,ft=Y*O/oe*Oe;ie.projectionMatrix.makePerspective(de,he,xe,ft,Oe,oe),ie.projectionMatrixInverse.copy(ie.projectionMatrix).invert()}})(F,N,w):F.projectionMatrix.copy(N.projectionMatrix),(function(ie,I,E){E===null?ie.matrix.copy(I.matrixWorld):(ie.matrix.copy(E.matrixWorld),ie.matrix.invert(),ie.matrix.multiply(I.matrixWorld)),ie.matrix.decompose(ie.position,ie.quaternion,ie.scale),ie.updateMatrixWorld(!0),ie.projectionMatrix.copy(I.projectionMatrix),ie.projectionMatrixInverse.copy(I.projectionMatrixInverse),ie.isPerspectiveCamera&&(ie.fov=2*sa*Math.atan(1/ie.projectionMatrix.elements[5]),ie.zoom=1)})(G,F,ce)},this.getCamera=function(){return F},this.getFoveation=function(){if(d!==null||p!==null)return c},this.setFoveation=function(G){c=G,d!==null&&(d.fixedFoveation=G),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=G)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(F)},this.getCameraTexture=function(G){return m[G]};let _e=null,$=new Qp;$.setAnimationLoop(function(G,Q){if(h=Q.getViewerPose(l||s),g=Q,h!==null){let re=h.views;p!==null&&(e.setRenderTargetFramebuffer(y,p.framebuffer),e.setRenderTarget(y));let ce=!1;re.length!==F.cameras.length&&(F.cameras.length=0,ce=!0);for(let ie=0;ie<re.length;ie++){let I=re[ie],E=null;if(p!==null)E=p.getViewport(I);else{let z=u.getViewSubImage(d,I);E=z.viewport,ie===0&&(e.setRenderTargetTextures(y,z.colorTexture,z.depthStencilTexture),e.setRenderTarget(y))}let L=D[ie];L===void 0&&(L=new jt,L.layers.enable(ie),L.viewport=new ut,D[ie]=L),L.matrix.fromArray(I.transform.matrix),L.matrix.decompose(L.position,L.quaternion,L.scale),L.projectionMatrix.fromArray(I.projectionMatrix),L.projectionMatrixInverse.copy(L.projectionMatrix).invert(),L.viewport.set(E.x,E.y,E.width,E.height),ie===0&&(F.matrix.copy(L.matrix),F.matrix.decompose(F.position,F.quaternion,F.scale)),ce===!0&&F.cameras.push(L)}let be=r.enabledFeatures;if(be&&be.includes("depth-sensing")&&r.depthUsage=="gpu-optimized"&&f){u=i.getBinding();let ie=u.getDepthInformation(re[0]);ie&&ie.isValid&&ie.texture&&_.init(ie,r.renderState)}if(be&&be.includes("camera-access")&&f){e.state.unbindTexture(),u=i.getBinding();for(let ie=0;ie<re.length;ie++){let I=re[ie].camera;if(I){let E=m[I];E||(E=new ls,m[I]=E);let L=u.getCameraImage(I);E.sourceTexture=L}}}}for(let re=0;re<S.length;re++){let ce=M[re],be=S[re];ce!==null&&be!==void 0&&be.update(ce,Q,l||s)}_e&&_e(G,Q),Q.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:Q}),g=null}),this.setAnimationLoop=function(G){_e=G},this.dispose=function(){}}},T0=new Fe,sf=new Ve;function E0(n,e){function t(r,a){r.matrixAutoUpdate===!0&&r.updateMatrix(),a.value.copy(r.matrix)}function i(r,a){r.opacity.value=a.opacity,a.color&&r.diffuse.value.copy(a.color),a.emissive&&r.emissive.value.copy(a.emissive).multiplyScalar(a.emissiveIntensity),a.map&&(r.map.value=a.map,t(a.map,r.mapTransform)),a.alphaMap&&(r.alphaMap.value=a.alphaMap,t(a.alphaMap,r.alphaMapTransform)),a.bumpMap&&(r.bumpMap.value=a.bumpMap,t(a.bumpMap,r.bumpMapTransform),r.bumpScale.value=a.bumpScale,a.side===en&&(r.bumpScale.value*=-1)),a.normalMap&&(r.normalMap.value=a.normalMap,t(a.normalMap,r.normalMapTransform),r.normalScale.value.copy(a.normalScale),a.side===en&&r.normalScale.value.negate()),a.displacementMap&&(r.displacementMap.value=a.displacementMap,t(a.displacementMap,r.displacementMapTransform),r.displacementScale.value=a.displacementScale,r.displacementBias.value=a.displacementBias),a.emissiveMap&&(r.emissiveMap.value=a.emissiveMap,t(a.emissiveMap,r.emissiveMapTransform)),a.specularMap&&(r.specularMap.value=a.specularMap,t(a.specularMap,r.specularMapTransform)),a.alphaTest>0&&(r.alphaTest.value=a.alphaTest);let s=e.get(a),o=s.envMap,c=s.envMapRotation;o&&(r.envMap.value=o,r.envMapRotation.value.setFromMatrix4(T0.makeRotationFromEuler(c)).transpose(),o.isCubeTexture&&o.isRenderTargetTexture===!1&&r.envMapRotation.value.premultiply(sf),r.reflectivity.value=a.reflectivity,r.ior.value=a.ior,r.refractionRatio.value=a.refractionRatio),a.lightMap&&(r.lightMap.value=a.lightMap,r.lightMapIntensity.value=a.lightMapIntensity,t(a.lightMap,r.lightMapTransform)),a.aoMap&&(r.aoMap.value=a.aoMap,r.aoMapIntensity.value=a.aoMapIntensity,t(a.aoMap,r.aoMapTransform))}return{refreshFogUniforms:function(r,a){a.color.getRGB(r.fogColor.value,jh(n)),a.isFog?(r.fogNear.value=a.near,r.fogFar.value=a.far):a.isFogExp2&&(r.fogDensity.value=a.density)},refreshMaterialUniforms:function(r,a,s,o,c){a.isNodeMaterial?a.uniformsNeedUpdate=!1:a.isMeshBasicMaterial?i(r,a):a.isMeshLambertMaterial?(i(r,a),a.envMap&&(r.envMapIntensity.value=a.envMapIntensity)):a.isMeshToonMaterial?(i(r,a),(function(l,h){h.gradientMap&&(l.gradientMap.value=h.gradientMap)})(r,a)):a.isMeshPhongMaterial?(i(r,a),(function(l,h){l.specular.value.copy(h.specular),l.shininess.value=Math.max(h.shininess,1e-4)})(r,a),a.envMap&&(r.envMapIntensity.value=a.envMapIntensity)):a.isMeshStandardMaterial?(i(r,a),(function(l,h){l.metalness.value=h.metalness,h.metalnessMap&&(l.metalnessMap.value=h.metalnessMap,t(h.metalnessMap,l.metalnessMapTransform)),l.roughness.value=h.roughness,h.roughnessMap&&(l.roughnessMap.value=h.roughnessMap,t(h.roughnessMap,l.roughnessMapTransform)),h.envMap&&(l.envMapIntensity.value=h.envMapIntensity)})(r,a),a.isMeshPhysicalMaterial&&(function(l,h,u){l.ior.value=h.ior,h.sheen>0&&(l.sheenColor.value.copy(h.sheenColor).multiplyScalar(h.sheen),l.sheenRoughness.value=h.sheenRoughness,h.sheenColorMap&&(l.sheenColorMap.value=h.sheenColorMap,t(h.sheenColorMap,l.sheenColorMapTransform)),h.sheenRoughnessMap&&(l.sheenRoughnessMap.value=h.sheenRoughnessMap,t(h.sheenRoughnessMap,l.sheenRoughnessMapTransform))),h.clearcoat>0&&(l.clearcoat.value=h.clearcoat,l.clearcoatRoughness.value=h.clearcoatRoughness,h.clearcoatMap&&(l.clearcoatMap.value=h.clearcoatMap,t(h.clearcoatMap,l.clearcoatMapTransform)),h.clearcoatRoughnessMap&&(l.clearcoatRoughnessMap.value=h.clearcoatRoughnessMap,t(h.clearcoatRoughnessMap,l.clearcoatRoughnessMapTransform)),h.clearcoatNormalMap&&(l.clearcoatNormalMap.value=h.clearcoatNormalMap,t(h.clearcoatNormalMap,l.clearcoatNormalMapTransform),l.clearcoatNormalScale.value.copy(h.clearcoatNormalScale),h.side===en&&l.clearcoatNormalScale.value.negate())),h.dispersion>0&&(l.dispersion.value=h.dispersion),h.iridescence>0&&(l.iridescence.value=h.iridescence,l.iridescenceIOR.value=h.iridescenceIOR,l.iridescenceThicknessMinimum.value=h.iridescenceThicknessRange[0],l.iridescenceThicknessMaximum.value=h.iridescenceThicknessRange[1],h.iridescenceMap&&(l.iridescenceMap.value=h.iridescenceMap,t(h.iridescenceMap,l.iridescenceMapTransform)),h.iridescenceThicknessMap&&(l.iridescenceThicknessMap.value=h.iridescenceThicknessMap,t(h.iridescenceThicknessMap,l.iridescenceThicknessMapTransform))),h.transmission>0&&(l.transmission.value=h.transmission,l.transmissionSamplerMap.value=u.texture,l.transmissionSamplerSize.value.set(u.width,u.height),h.transmissionMap&&(l.transmissionMap.value=h.transmissionMap,t(h.transmissionMap,l.transmissionMapTransform)),l.thickness.value=h.thickness,h.thicknessMap&&(l.thicknessMap.value=h.thicknessMap,t(h.thicknessMap,l.thicknessMapTransform)),l.attenuationDistance.value=h.attenuationDistance,l.attenuationColor.value.copy(h.attenuationColor)),h.anisotropy>0&&(l.anisotropyVector.value.set(h.anisotropy*Math.cos(h.anisotropyRotation),h.anisotropy*Math.sin(h.anisotropyRotation)),h.anisotropyMap&&(l.anisotropyMap.value=h.anisotropyMap,t(h.anisotropyMap,l.anisotropyMapTransform))),l.specularIntensity.value=h.specularIntensity,l.specularColor.value.copy(h.specularColor),h.specularColorMap&&(l.specularColorMap.value=h.specularColorMap,t(h.specularColorMap,l.specularColorMapTransform)),h.specularIntensityMap&&(l.specularIntensityMap.value=h.specularIntensityMap,t(h.specularIntensityMap,l.specularIntensityMapTransform))})(r,a,c)):a.isMeshMatcapMaterial?(i(r,a),(function(l,h){h.matcap&&(l.matcap.value=h.matcap)})(r,a)):a.isMeshDepthMaterial?i(r,a):a.isMeshDistanceMaterial?(i(r,a),(function(l,h){let u=e.get(h).light;l.referencePosition.value.setFromMatrixPosition(u.matrixWorld),l.nearDistance.value=u.shadow.camera.near,l.farDistance.value=u.shadow.camera.far})(r,a)):a.isMeshNormalMaterial?i(r,a):a.isLineBasicMaterial?((function(l,h){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,h.map&&(l.map.value=h.map,t(h.map,l.mapTransform))})(r,a),a.isLineDashedMaterial&&(function(l,h){l.dashSize.value=h.dashSize,l.totalSize.value=h.dashSize+h.gapSize,l.scale.value=h.scale})(r,a)):a.isPointsMaterial?(function(l,h,u,d){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,l.size.value=h.size*u,l.scale.value=.5*d,h.map&&(l.map.value=h.map,t(h.map,l.uvTransform)),h.alphaMap&&(l.alphaMap.value=h.alphaMap,t(h.alphaMap,l.alphaMapTransform)),h.alphaTest>0&&(l.alphaTest.value=h.alphaTest)})(r,a,s,o):a.isSpriteMaterial?(function(l,h){l.diffuse.value.copy(h.color),l.opacity.value=h.opacity,l.rotation.value=h.rotation,h.map&&(l.map.value=h.map,t(h.map,l.mapTransform)),h.alphaMap&&(l.alphaMap.value=h.alphaMap,t(h.alphaMap,l.alphaMapTransform)),h.alphaTest>0&&(l.alphaTest.value=h.alphaTest)})(r,a):a.isShadowMaterial?(r.color.value.copy(a.color),r.opacity.value=a.opacity):a.isShaderMaterial&&(a.uniformsNeedUpdate=!1)}}}function w0(n,e,t,i){let r={},a={},s=[],o=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function c(d,p,g,f){if((function(_,m,v,x){let y=_.value,S=m+"_"+v;if(x[S]===void 0)return typeof y=="number"||typeof y=="boolean"?x[S]=y:ArrayBuffer.isView(y)?x[S]=y.slice():x[S]=y.clone(),!0;{let M=x[S];if(typeof y=="number"||typeof y=="boolean"){if(M!==y)return x[S]=y,!0}else{if(ArrayBuffer.isView(y))return!0;if(M.equals(y)===!1)return M.copy(y),!0}}return!1})(d,p,g,f)===!0){let _=d.__offset,m=d.value;if(Array.isArray(m)){let v=0;for(let x=0;x<m.length;x++){let y=m[x],S=h(y);l(y,d.__data,v),typeof y=="number"||typeof y=="boolean"||y.isMatrix3||ArrayBuffer.isView(y)||(v+=S.storage/Float32Array.BYTES_PER_ELEMENT)}}else l(m,d.__data,0);n.bufferSubData(n.UNIFORM_BUFFER,_,d.__data)}}function l(d,p,g){typeof d=="number"||typeof d=="boolean"?p[0]=d:d.isMatrix3?(p[0]=d.elements[0],p[1]=d.elements[1],p[2]=d.elements[2],p[3]=0,p[4]=d.elements[3],p[5]=d.elements[4],p[6]=d.elements[5],p[7]=0,p[8]=d.elements[6],p[9]=d.elements[7],p[10]=d.elements[8],p[11]=0):ArrayBuffer.isView(d)?p.set(new d.constructor(d.buffer,d.byteOffset,p.length)):d.toArray(p,g)}function h(d){let p={boundary:0,storage:0};return typeof d=="number"||typeof d=="boolean"?(p.boundary=4,p.storage=4):d.isVector2?(p.boundary=8,p.storage=8):d.isVector3||d.isColor?(p.boundary=16,p.storage=12):d.isVector4?(p.boundary=16,p.storage=16):d.isMatrix3?(p.boundary=48,p.storage=48):d.isMatrix4?(p.boundary=64,p.storage=64):d.isTexture?De("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(d)?(p.boundary=16,p.storage=d.byteLength):De("WebGLRenderer: Unsupported uniform value type.",d),p}function u(d){let p=d.target;p.removeEventListener("dispose",u);let g=s.indexOf(p.__bindingPointIndex);s.splice(g,1),n.deleteBuffer(r[p.id]),delete r[p.id],delete a[p.id]}return{bind:function(d,p){let g=p.program;i.uniformBlockBinding(d,g)},update:function(d,p){let g=r[d.id];g===void 0&&((function(m){let v=m.uniforms,x=0,y=16;for(let M=0,C=v.length;M<C;M++){let U=Array.isArray(v[M])?v[M]:[v[M]];for(let N=0,w=U.length;N<w;N++){let D=U[N],F=Array.isArray(D.value)?D.value:[D.value];for(let H=0,k=F.length;H<k;H++){let V=h(F[H]),q=x%y,Z=q%V.boundary,se=q+Z;x+=Z,se!==0&&y-se<V.storage&&(x+=y-se),D.__data=new Float32Array(V.storage/Float32Array.BYTES_PER_ELEMENT),D.__offset=x,x+=V.storage}}}let S=x%y;S>0&&(x+=y-S),m.__size=x,m.__cache={}})(d),g=(function(m){let v=(function(){for(let M=0;M<o;M++)if(s.indexOf(M)===-1)return s.push(M),M;return Ne("WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0})();m.__bindingPointIndex=v;let x=n.createBuffer(),y=m.__size,S=m.usage;return n.bindBuffer(n.UNIFORM_BUFFER,x),n.bufferData(n.UNIFORM_BUFFER,y,S),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,v,x),x})(d),r[d.id]=g,d.addEventListener("dispose",u));let f=p.program;i.updateUBOMapping(d,f);let _=e.render.frame;a[d.id]!==_&&((function(m){let v=r[m.id],x=m.uniforms,y=m.__cache;n.bindBuffer(n.UNIFORM_BUFFER,v);for(let S=0,M=x.length;S<M;S++){let C=x[S];if(Array.isArray(C))for(let U=0,N=C.length;U<N;U++)c(C[U],S,U,y);else c(C,S,0,y)}n.bindBuffer(n.UNIFORM_BUFFER,null)})(d),a[d.id]=_)},dispose:function(){for(let d in r)n.deleteBuffer(r[d]);s=[],r={},a={}}}}sf.set(-1,0,0,0,1,0,0,0,1);var A0=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),ui=null,Rs=class{constructor(e={}){let{canvas:t=Mp(),context:i=null,depth:r=!0,stencil:a=!1,alpha:s=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:p=Sn}=e,g;if(this.isWebGLRenderer=!0,i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=i.getContextAttributes().alpha}else g=s;let f=p,_=new Set([uh,hh,pl]),m=new Set([Sn,Li,xa,ya,ul,dl]),v=new Uint32Array(4),x=new Int32Array(4),y=new R,S=null,M=null,C=[],U=[],N=null;this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=jn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let w=this,D=!1,F=null,H=null,k=null,V=null;this._outputColorSpace=$t;let q=0,Z=0,se=null,me=-1,Ee=null,_e=new ut,$=new ut,G=null,Q=new ye(0),re=0,ce=t.width,be=t.height,ie=1,I=null,E=null,L=new ut(0,0,ce,be),z=new ut(0,0,ce,be),T=!1,B=new Ai,O=!1,P=!1,Y=new Fe,K=new R,te=new ut,ue={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},we=!1;function Ae(){return se===null?ie:1}let ge,Oe,oe,de,he,xe,ft,st,Ct,rn,Ie,ct,Ze,Wt,mt,Ft,St,wn,Nn,or,Qn,Oi,Ws,X=i;function ku(A,j){return t.getContext(A,j)}try{let A={alpha:!0,depth:r,stencil:a,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"185"}`),t.addEventListener("webglcontextlost",Hu,!1),t.addEventListener("webglcontextrestored",Vu,!1),t.addEventListener("webglcontextcreationerror",Wu,!1),X===null){let j="webgl2";if(X=ku(j,A),X===null)throw ku(j)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}}catch(A){throw Ne("WebGLRenderer: "+A.message),A}function Gu(){ge=new eg(X),ge.init(),Qn=new S0(X,ge),Oe=new Jm(X,ge,e,Qn),oe=new M0(X,ge),Oe.reversedDepthBuffer&&d&&oe.buffers.depth.setReversed(!0),H=X.createFramebuffer(),k=X.createFramebuffer(),V=X.createFramebuffer(),de=new ig(X),he=new h0,xe=new b0(X,ge,oe,he,Oe,Qn,de),ft=new Qm(w),st=new Xm(X),Oi=new Ym(X,st),Ct=new tg(X,st,de,Oi),rn=new ag(X,Ct,st,Oi,de),wn=new rg(X,Oe,xe),mt=new Km(he),Ie=new c0(w,ft,ge,Oe,Oi,mt),ct=new E0(w,he),Ze=new d0,Wt=new v0(ge),St=new qm(w,ft,oe,rn,g,c),Ft=new y0(w,rn,Oe),Ws=new w0(X,de,Oe,oe),Nn=new Zm(X,ge,de),or=new ng(X,ge,de),de.programs=Ie.programs,w.capabilities=Oe,w.extensions=ge,w.properties=he,w.renderLists=Ze,w.shadowMap=Ft,w.state=oe,w.info=de}Gu(),f!==Sn&&(N=new og(f,t.width,t.height,o,r,a));let Lt=new fu(w,X);function Hu(A){A.preventDefault(),Wh("WebGLRenderer: Context Lost."),D=!0}function Vu(){Wh("WebGLRenderer: Context Restored."),D=!1;let A=de.autoReset,j=Ft.enabled,ee=Ft.autoUpdate,ae=Ft.needsUpdate,ne=Ft.type;Gu(),de.autoReset=A,Ft.enabled=j,Ft.autoUpdate=ee,Ft.needsUpdate=ae,Ft.type=ne}function Wu(A){Ne("WebGLRenderer: A WebGL context could not be created. Reason: ",A.statusMessage)}function Xu(A){let j=A.target;j.removeEventListener("dispose",Xu),(function(ee){(function(ae){let ne=he.get(ae).programs;ne!==void 0&&(ne.forEach(function(pe){Ie.releaseProgram(pe)}),ae.isShaderMaterial&&Ie.releaseShaderCache(ae))})(ee),he.remove(ee)})(j)}function ju(A,j,ee){A.transparent===!0&&A.side===li&&A.forceSinglePass===!1?(A.side=en,A.needsUpdate=!0,js(A,j,ee),A.side=ma,A.needsUpdate=!0,js(A,j,ee),A.side=li):js(A,j,ee)}this.xr=Lt,this.getContext=function(){return X},this.getContextAttributes=function(){return X.getContextAttributes()},this.forceContextLoss=function(){let A=ge.get("WEBGL_lose_context");A&&A.loseContext()},this.forceContextRestore=function(){let A=ge.get("WEBGL_lose_context");A&&A.restoreContext()},this.getPixelRatio=function(){return ie},this.setPixelRatio=function(A){A!==void 0&&(ie=A,this.setSize(ce,be,!1))},this.getSize=function(A){return A.set(ce,be)},this.setSize=function(A,j,ee=!0){Lt.isPresenting?De("WebGLRenderer: Can't change size while VR device is presenting."):(ce=A,be=j,t.width=Math.floor(A*ie),t.height=Math.floor(j*ie),ee===!0&&(t.style.width=A+"px",t.style.height=j+"px"),N!==null&&N.setSize(t.width,t.height),this.setViewport(0,0,A,j))},this.getDrawingBufferSize=function(A){return A.set(ce*ie,be*ie).floor()},this.setDrawingBufferSize=function(A,j,ee){ce=A,be=j,ie=ee,t.width=Math.floor(A*ee),t.height=Math.floor(j*ee),this.setViewport(0,0,A,j)},this.setEffects=function(A){if(f!==Sn){if(A){for(let j=0;j<A.length;j++)if(A[j].isOutputPass===!0){De("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}N.setEffects(A||[])}else Ne("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.")},this.getCurrentViewport=function(A){return A.copy(_e)},this.getViewport=function(A){return A.copy(L)},this.setViewport=function(A,j,ee,ae){A.isVector4?L.set(A.x,A.y,A.z,A.w):L.set(A,j,ee,ae),oe.viewport(_e.copy(L).multiplyScalar(ie).round())},this.getScissor=function(A){return A.copy(z)},this.setScissor=function(A,j,ee,ae){A.isVector4?z.set(A.x,A.y,A.z,A.w):z.set(A,j,ee,ae),oe.scissor($.copy(z).multiplyScalar(ie).round())},this.getScissorTest=function(){return T},this.setScissorTest=function(A){oe.setScissorTest(T=A)},this.setOpaqueSort=function(A){I=A},this.setTransparentSort=function(A){E=A},this.getClearColor=function(A){return A.copy(St.getClearColor())},this.setClearColor=function(){St.setClearColor(...arguments)},this.getClearAlpha=function(){return St.getClearAlpha()},this.setClearAlpha=function(){St.setClearAlpha(...arguments)},this.clear=function(A=!0,j=!0,ee=!0){let ae=0;if(A){let ne=!1;if(se!==null){let pe=se.texture.format;ne=_.has(pe)}if(ne){let pe=se.texture.type,ve=m.has(pe),Te=St.getClearColor(),Ce=St.getClearAlpha(),ke=Te.r,et=Te.g,tt=Te.b;ve?(v[0]=ke,v[1]=et,v[2]=tt,v[3]=Ce,X.clearBufferuiv(X.COLOR,0,v)):(x[0]=ke,x[1]=et,x[2]=tt,x[3]=Ce,X.clearBufferiv(X.COLOR,0,x))}else ae|=X.COLOR_BUFFER_BIT}j&&(ae|=X.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),ee&&(ae|=X.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),ae!==0&&X.clear(ae)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(A){A.setRenderer(this),F=A},this.dispose=function(){t.removeEventListener("webglcontextlost",Hu,!1),t.removeEventListener("webglcontextrestored",Vu,!1),t.removeEventListener("webglcontextcreationerror",Wu,!1),St.dispose(),Ze.dispose(),Wt.dispose(),he.dispose(),ft.dispose(),rn.dispose(),Oi.dispose(),Ws.dispose(),Ie.dispose(),Lt.dispose(),Lt.removeEventListener("sessionstart",qu),Lt.removeEventListener("sessionend",Yu),lr.stop()},this.renderBufferDirect=function(A,j,ee,ae,ne,pe){j===null&&(j=ue);let ve=ne.isMesh&&ne.matrixWorld.determinantAffine()<0,Te=(function($e,yt,Xt,Ge,Xe){yt.isScene!==!0&&(yt=ue),xe.resetTextureUnits();let Un=yt.fog,Zl=Ge.isMeshStandardMaterial||Ge.isMeshLambertMaterial||Ge.isMeshPhongMaterial?yt.environment:null,qs=se===null?w.outputColorSpace:se.isXRRenderTarget===!0?se.texture.colorSpace:Qe.workingColorSpace,ka=Ge.isMeshStandardMaterial||Ge.isMeshLambertMaterial&&!Ge.envMap||Ge.isMeshPhongMaterial&&!Ge.envMap,ei=ft.get(Ge.envMap||Zl,ka),zr=Ge.vertexColors===!0&&!!Xt.attributes.color&&Xt.attributes.color.itemSize===4,vi=!!Xt.attributes.tangent&&(!!Ge.normalMap||Ge.anisotropy>0),Jl=!!Xt.morphAttributes.position,kr=!!Xt.morphAttributes.normal,sm=!!Xt.morphAttributes.color,ed=jn;Ge.toneMapped&&(se!==null&&se.isXRRenderTarget!==!0||(ed=w.toneMapping));let td=Xt.morphAttributes.position||Xt.morphAttributes.normal||Xt.morphAttributes.color,om=td!==void 0?td.length:0,He=he.get(Ge),cr=M.state.lights;if(O===!0&&(P===!0||$e!==Ee)){let Nt=$e===Ee&&Ge.id===me;mt.setState(Ge,$e,Nt)}let Fn=!1;Ge.version===He.__version?He.needsLights&&He.lightsStateVersion!==cr.state.version||He.outputColorSpace!==qs||Xe.isBatchedMesh&&He.batching===!1?Fn=!0:Xe.isBatchedMesh||He.batching!==!0?Xe.isBatchedMesh&&He.batchingColor===!0&&Xe.colorTexture===null||Xe.isBatchedMesh&&He.batchingColor===!1&&Xe.colorTexture!==null||Xe.isInstancedMesh&&He.instancing===!1?Fn=!0:Xe.isInstancedMesh||He.instancing!==!0?Xe.isSkinnedMesh&&He.skinning===!1?Fn=!0:Xe.isSkinnedMesh||He.skinning!==!0?Xe.isInstancedMesh&&He.instancingColor===!0&&Xe.instanceColor===null||Xe.isInstancedMesh&&He.instancingColor===!1&&Xe.instanceColor!==null||Xe.isInstancedMesh&&He.instancingMorph===!0&&Xe.morphTexture===null||Xe.isInstancedMesh&&He.instancingMorph===!1&&Xe.morphTexture!==null||He.envMap!==ei||Ge.fog===!0&&He.fog!==Un?Fn=!0:He.numClippingPlanes===void 0||He.numClippingPlanes===mt.numPlanes&&He.numIntersection===mt.numIntersection?(He.vertexAlphas!==zr||He.vertexTangents!==vi||He.morphTargets!==Jl||He.morphNormals!==kr||He.morphColors!==sm||He.toneMapping!==ed||He.morphTargetsCount!==om||!!He.lightProbeGrid!=M.state.lightProbeGridArray.length>0)&&(Fn=!0):Fn=!0:Fn=!0:Fn=!0:Fn=!0:(Fn=!0,He.__version=Ge.version);let Bi=He.currentProgram;Fn===!0&&(Bi=js(Ge,yt,Xe),F&&Ge.isNodeMaterial&&F.onUpdateProgram(Ge,Bi,He));let nd=!1,Gr=!1,Kl=!1,Mt=Bi.getUniforms(),An=He.uniforms;if(oe.useProgram(Bi.program)&&(nd=!0,Gr=!0,Kl=!0),Ge.id!==me&&(me=Ge.id,Gr=!0),He.needsLights){let Nt=(function(ni,Ql){if(ni.length===0)return null;if(ni.length===1)return ni[0].texture!==null?ni[0]:null;y.setFromMatrixPosition(Ql.matrixWorld);for(let Hr=0,lm=ni.length;Hr<lm;Hr++){let ec=ni[Hr];if(ec.texture!==null&&ec.boundingBox.containsPoint(y))return ec}return null})(M.state.lightProbeGridArray,Xe);He.lightProbeGrid!==Nt&&(He.lightProbeGrid=Nt,Gr=!0)}if(nd||Ee!==$e){oe.buffers.depth.getReversed()&&$e.reversedDepth!==!0&&($e._reversedDepth=!0,$e.updateProjectionMatrix()),Mt.setValue(X,"projectionMatrix",$e.projectionMatrix),Mt.setValue(X,"viewMatrix",$e.matrixWorldInverse);let Nt=Mt.map.cameraPosition;Nt!==void 0&&Nt.setValue(X,K.setFromMatrixPosition($e.matrixWorld)),Oe.logarithmicDepthBuffer&&Mt.setValue(X,"logDepthBufFC",2/(Math.log($e.far+1)/Math.LN2)),(Ge.isMeshPhongMaterial||Ge.isMeshToonMaterial||Ge.isMeshLambertMaterial||Ge.isMeshBasicMaterial||Ge.isMeshStandardMaterial||Ge.isShaderMaterial)&&Mt.setValue(X,"isOrthographic",$e.isOrthographicCamera===!0),Ee!==$e&&(Ee=$e,Gr=!0,Kl=!0)}if(He.needsLights&&(cr.state.directionalShadowMap.length>0&&Mt.setValue(X,"directionalShadowMap",cr.state.directionalShadowMap,xe),cr.state.spotShadowMap.length>0&&Mt.setValue(X,"spotShadowMap",cr.state.spotShadowMap,xe),cr.state.pointShadowMap.length>0&&Mt.setValue(X,"pointShadowMap",cr.state.pointShadowMap,xe)),Xe.isSkinnedMesh){Mt.setOptional(X,Xe,"bindMatrix"),Mt.setOptional(X,Xe,"bindMatrixInverse");let Nt=Xe.skeleton;Nt&&(Nt.boneTexture===null&&Nt.computeBoneTexture(),Mt.setValue(X,"boneTexture",Nt.boneTexture,xe))}Xe.isBatchedMesh&&(Mt.setOptional(X,Xe,"batchingTexture"),Mt.setValue(X,"batchingTexture",Xe._matricesTexture,xe),Mt.setOptional(X,Xe,"batchingIdTexture"),Mt.setValue(X,"batchingIdTexture",Xe._indirectTexture,xe),Mt.setOptional(X,Xe,"batchingColorTexture"),Xe._colorsTexture!==null&&Mt.setValue(X,"batchingColorTexture",Xe._colorsTexture,xe));let $l=Xt.morphAttributes;if($l.position===void 0&&$l.normal===void 0&&$l.color===void 0||wn.update(Xe,Xt,Bi),(Gr||He.receiveShadow!==Xe.receiveShadow)&&(He.receiveShadow=Xe.receiveShadow,Mt.setValue(X,"receiveShadow",Xe.receiveShadow)),(Ge.isMeshStandardMaterial||Ge.isMeshLambertMaterial||Ge.isMeshPhongMaterial)&&Ge.envMap===null&&yt.environment!==null&&(An.envMapIntensity.value=yt.environmentIntensity),An.dfgLUT!==void 0&&(An.dfgLUT.value=(ui===null&&(ui=new Hn(A0,16,16,Ar,hi),ui.name="DFG_LUT",ui.minFilter=Tt,ui.magFilter=Tt,ui.wrapS=qi,ui.wrapT=qi,ui.generateMipmaps=!1,ui.needsUpdate=!0),ui)),Gr){if(Mt.setValue(X,"toneMappingExposure",w.toneMappingExposure),He.needsLights&&(On=Kl,(ti=An).ambientLightColor.needsUpdate=On,ti.lightProbe.needsUpdate=On,ti.directionalLights.needsUpdate=On,ti.directionalLightShadows.needsUpdate=On,ti.pointLights.needsUpdate=On,ti.pointLightShadows.needsUpdate=On,ti.spotLights.needsUpdate=On,ti.spotLightShadows.needsUpdate=On,ti.rectAreaLights.needsUpdate=On,ti.hemisphereLights.needsUpdate=On),Un&&Ge.fog===!0&&ct.refreshFogUniforms(An,Un),ct.refreshMaterialUniforms(An,Ge,ie,be,M.state.transmissionRenderTarget[$e.id]),He.needsLights&&He.lightProbeGrid){let Nt=He.lightProbeGrid;An.probesSH.value=Nt.texture,An.probesMin.value.copy(Nt.boundingBox.min),An.probesMax.value.copy(Nt.boundingBox.max),An.probesResolution.value.copy(Nt.resolution)}Ta.upload(X,$u(He),An,xe)}var ti,On;if(Ge.isShaderMaterial&&Ge.uniformsNeedUpdate===!0&&(Ta.upload(X,$u(He),An,xe),Ge.uniformsNeedUpdate=!1),Ge.isSpriteMaterial&&Mt.setValue(X,"center",Xe.center),Mt.setValue(X,"modelViewMatrix",Xe.modelViewMatrix),Mt.setValue(X,"normalMatrix",Xe.normalMatrix),Mt.setValue(X,"modelMatrix",Xe.matrixWorld),Ge.uniformsGroups!==void 0){let Nt=Ge.uniformsGroups;for(let ni=0,Ql=Nt.length;ni<Ql;ni++){let Hr=Nt[ni];Ws.update(Hr,Bi),Ws.bind(Hr,Bi)}}return Bi})(A,j,ee,ae,ne);oe.setMaterial(ae,ve);let Ce=ee.index,ke=1;if(ae.wireframe===!0){if(Ce=Ct.getWireframeAttribute(ee),Ce===void 0)return;ke=2}let et=ee.drawRange,tt=ee.attributes.position,Ue=et.start*ke,it=(et.start+et.count)*ke;pe!==null&&(Ue=Math.max(Ue,pe.start*ke),it=Math.min(it,(pe.start+pe.count)*ke)),Ce!==null?(Ue=Math.max(Ue,0),it=Math.min(it,Ce.count)):tt!=null&&(Ue=Math.max(Ue,0),it=Math.min(it,tt.count));let Ot=it-Ue;if(Ot<0||Ot===1/0)return;let Dt;Oi.setup(ne,ae,Te,ee,Ce);let xt=Nn;if(Ce!==null&&(Dt=st.get(Ce),xt=or,xt.setIndex(Dt)),ne.isMesh)ae.wireframe===!0?(oe.setLineWidth(ae.wireframeLinewidth*Ae()),xt.setMode(X.LINES)):xt.setMode(X.TRIANGLES);else if(ne.isLine){let $e=ae.linewidth;$e===void 0&&($e=1),oe.setLineWidth($e*Ae()),ne.isLineSegments?xt.setMode(X.LINES):ne.isLineLoop?xt.setMode(X.LINE_LOOP):xt.setMode(X.LINE_STRIP)}else ne.isPoints?xt.setMode(X.POINTS):ne.isSprite&&xt.setMode(X.TRIANGLES);if(ne.isBatchedMesh)if(ge.get("WEBGL_multi_draw"))xt.renderMultiDraw(ne._multiDrawStarts,ne._multiDrawCounts,ne._multiDrawCount);else{let $e=ne._multiDrawStarts,yt=ne._multiDrawCounts,Xt=ne._multiDrawCount,Ge=Ce?st.get(Ce).bytesPerElement:1,Xe=he.get(ae).currentProgram.getUniforms();for(let Un=0;Un<Xt;Un++)Xe.setValue(X,"_gl_DrawID",Un),xt.render($e[Un]/Ge,yt[Un])}else if(ne.isInstancedMesh)xt.renderInstances(Ue,Ot,ne.count);else if(ee.isInstancedBufferGeometry){let $e=ee._maxInstanceCount!==void 0?ee._maxInstanceCount:1/0,yt=Math.min(ee.instanceCount,$e);xt.renderInstances(Ue,Ot,yt)}else xt.render(Ue,Ot)},this.compile=function(A,j,ee=null){ee===null&&(ee=A),M=Wt.get(ee),M.init(j),U.push(M),ee.traverseVisible(function(ne){ne.isLight&&ne.layers.test(j.layers)&&(M.pushLight(ne),ne.castShadow&&M.pushShadow(ne))}),A!==ee&&A.traverseVisible(function(ne){ne.isLight&&ne.layers.test(j.layers)&&(M.pushLight(ne),ne.castShadow&&M.pushShadow(ne))}),M.setupLights();let ae=new Set;return A.traverse(function(ne){if(!(ne.isMesh||ne.isPoints||ne.isLine||ne.isSprite))return;let pe=ne.material;if(pe)if(Array.isArray(pe))for(let ve=0;ve<pe.length;ve++){let Te=pe[ve];ju(Te,ee,ne),ae.add(Te)}else ju(pe,ee,ne),ae.add(pe)}),M=U.pop(),ae},this.compileAsync=function(A,j,ee=null){let ae=this.compile(A,j,ee);return new Promise(ne=>{function pe(){ae.forEach(function(ve){he.get(ve).currentProgram.isReady()&&ae.delete(ve)}),ae.size!==0?setTimeout(pe,10):ne(A)}ge.get("KHR_parallel_shader_compile")!==null?pe():setTimeout(pe,10)})};let ql=null;function qu(){lr.stop()}function Yu(){lr.start()}let lr=new Qp;function Yl(A,j,ee,ae){if(A.visible===!1)return;if(A.layers.test(j.layers)){if(A.isGroup)ee=A.renderOrder;else if(A.isLOD)A.autoUpdate===!0&&A.update(j);else if(A.isLightProbeGrid)M.pushLightProbeGrid(A);else if(A.isLight)M.pushLight(A),A.castShadow&&M.pushShadow(A);else if(A.isSprite){if(!A.frustumCulled||B.intersectsSprite(A)){ae&&te.setFromMatrixPosition(A.matrixWorld).applyMatrix4(Y);let pe=rn.update(A),ve=A.material;ve.visible&&S.push(A,pe,ve,ee,te.z,null)}}else if((A.isMesh||A.isLine||A.isPoints)&&(!A.frustumCulled||B.intersectsObject(A))){let pe=rn.update(A),ve=A.material;if(ae&&(A.boundingSphere!==void 0?(A.boundingSphere===null&&A.computeBoundingSphere(),te.copy(A.boundingSphere.center)):(pe.boundingSphere===null&&pe.computeBoundingSphere(),te.copy(pe.boundingSphere.center)),te.applyMatrix4(A.matrixWorld).applyMatrix4(Y)),Array.isArray(ve)){let Te=pe.groups;for(let Ce=0,ke=Te.length;Ce<ke;Ce++){let et=Te[Ce],tt=ve[et.materialIndex];tt&&tt.visible&&S.push(A,pe,tt,ee,te.z,et)}}else ve.visible&&S.push(A,pe,ve,ee,te.z,null)}}let ne=A.children;for(let pe=0,ve=ne.length;pe<ve;pe++)Yl(ne[pe],j,ee,ae)}function Zu(A,j,ee,ae){let{opaque:ne,transmissive:pe,transparent:ve}=A;M.setupLightsView(ee),O===!0&&mt.setGlobalState(w.clippingPlanes,ee),ae&&oe.viewport(_e.copy(ae)),ne.length>0&&Xs(ne,j,ee),pe.length>0&&Xs(pe,j,ee),ve.length>0&&Xs(ve,j,ee),oe.buffers.depth.setTest(!0),oe.buffers.depth.setMask(!0),oe.buffers.color.setMask(!0),oe.setPolygonOffset(!1)}function Ju(A,j,ee,ae){if((ee.isScene===!0?ee.overrideMaterial:null)!==null)return;if(M.state.transmissionRenderTarget[ae.id]===void 0){let tt=ge.has("EXT_color_buffer_half_float")||ge.has("EXT_color_buffer_float");M.state.transmissionRenderTarget[ae.id]=new yn(1,1,{generateMipmaps:!0,type:tt?hi:Sn,minFilter:qn,samples:Math.max(4,Oe.samples),stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Qe.workingColorSpace})}let ne=M.state.transmissionRenderTarget[ae.id],pe=ae.viewport||_e;ne.setSize(pe.z*w.transmissionResolutionScale,pe.w*w.transmissionResolutionScale);let ve=w.getRenderTarget(),Te=w.getActiveCubeFace(),Ce=w.getActiveMipmapLevel();w.setRenderTarget(ne),w.getClearColor(Q),re=w.getClearAlpha(),re<1&&w.setClearColor(16777215,.5),w.clear(),we&&St.render(ee);let ke=w.toneMapping;w.toneMapping=jn;let et=ae.viewport;if(ae.viewport!==void 0&&(ae.viewport=void 0),M.setupLightsView(ae),O===!0&&mt.setGlobalState(w.clippingPlanes,ae),Xs(A,ee,ae),xe.updateMultisampleRenderTarget(ne),xe.updateRenderTargetMipmap(ne),ge.has("WEBGL_multisampled_render_to_texture")===!1){let tt=!1;for(let Ue=0,it=j.length;Ue<it;Ue++){let Ot=j[Ue],{object:Dt,geometry:xt,material:$e,group:yt}=Ot;if($e.side===li&&Dt.layers.test(ae.layers)){let Xt=$e.side;$e.side=en,$e.needsUpdate=!0,Ku(Dt,ee,ae,xt,$e,yt),$e.side=Xt,$e.needsUpdate=!0,tt=!0}}tt===!0&&(xe.updateMultisampleRenderTarget(ne),xe.updateRenderTargetMipmap(ne))}w.setRenderTarget(ve,Te,Ce),w.setClearColor(Q,re),et!==void 0&&(ae.viewport=et),w.toneMapping=ke}function Xs(A,j,ee){let ae=j.isScene===!0?j.overrideMaterial:null;for(let ne=0,pe=A.length;ne<pe;ne++){let ve=A[ne],{object:Te,geometry:Ce,group:ke}=ve,et=ve.material;et.allowOverride===!0&&ae!==null&&(et=ae),Te.layers.test(ee.layers)&&Ku(Te,j,ee,Ce,et,ke)}}function Ku(A,j,ee,ae,ne,pe){A.onBeforeRender(w,j,ee,ae,ne,pe),A.modelViewMatrix.multiplyMatrices(ee.matrixWorldInverse,A.matrixWorld),A.normalMatrix.getNormalMatrix(A.modelViewMatrix),ne.onBeforeRender(w,j,ee,ae,A,pe),ne.transparent===!0&&ne.side===li&&ne.forceSinglePass===!1?(ne.side=en,ne.needsUpdate=!0,w.renderBufferDirect(ee,j,ae,ne,A,pe),ne.side=ma,ne.needsUpdate=!0,w.renderBufferDirect(ee,j,ae,ne,A,pe),ne.side=li):w.renderBufferDirect(ee,j,ae,ne,A,pe),A.onAfterRender(w,j,ee,ae,ne,pe)}function js(A,j,ee){j.isScene!==!0&&(j=ue);let ae=he.get(A),ne=M.state.lights,pe=M.state.shadowsArray,ve=ne.state.version,Te=Ie.getParameters(A,ne.state,pe,j,ee,M.state.lightProbeGridArray),Ce=Ie.getProgramCacheKey(Te),ke=ae.programs;ae.environment=A.isMeshStandardMaterial||A.isMeshLambertMaterial||A.isMeshPhongMaterial?j.environment:null,ae.fog=j.fog;let et=A.isMeshStandardMaterial||A.isMeshLambertMaterial&&!A.envMap||A.isMeshPhongMaterial&&!A.envMap;ae.envMap=ft.get(A.envMap||ae.environment,et),ae.envMapRotation=ae.environment!==null&&A.envMap===null?j.environmentRotation:A.envMapRotation,ke===void 0&&(A.addEventListener("dispose",Xu),ke=new Map,ae.programs=ke);let tt=ke.get(Ce);if(tt!==void 0){if(ae.currentProgram===tt&&ae.lightsStateVersion===ve)return Qu(A,Te),tt}else Te.uniforms=Ie.getUniforms(A),F!==null&&A.isNodeMaterial&&F.build(A,ee,Te),A.onBeforeCompile(Te,w),tt=Ie.acquireProgram(Te,Ce),ke.set(Ce,tt),ae.uniforms=Te.uniforms;let Ue=ae.uniforms;return(A.isShaderMaterial||A.isRawShaderMaterial)&&A.clipping!==!0||(Ue.clippingPlanes=mt.uniform),Qu(A,Te),ae.needsLights=(function(it){return it.isMeshLambertMaterial||it.isMeshToonMaterial||it.isMeshPhongMaterial||it.isMeshStandardMaterial||it.isShadowMaterial||it.isShaderMaterial&&it.lights===!0})(A),ae.lightsStateVersion=ve,ae.needsLights&&(Ue.ambientLightColor.value=ne.state.ambient,Ue.lightProbe.value=ne.state.probe,Ue.directionalLights.value=ne.state.directional,Ue.directionalLightShadows.value=ne.state.directionalShadow,Ue.spotLights.value=ne.state.spot,Ue.spotLightShadows.value=ne.state.spotShadow,Ue.rectAreaLights.value=ne.state.rectArea,Ue.ltc_1.value=ne.state.rectAreaLTC1,Ue.ltc_2.value=ne.state.rectAreaLTC2,Ue.pointLights.value=ne.state.point,Ue.pointLightShadows.value=ne.state.pointShadow,Ue.hemisphereLights.value=ne.state.hemi,Ue.directionalShadowMatrix.value=ne.state.directionalShadowMatrix,Ue.spotLightMatrix.value=ne.state.spotLightMatrix,Ue.spotLightMap.value=ne.state.spotLightMap,Ue.pointShadowMatrix.value=ne.state.pointShadowMatrix),ae.lightProbeGrid=M.state.lightProbeGridArray.length>0,ae.currentProgram=tt,ae.uniformsList=null,tt}function $u(A){if(A.uniformsList===null){let j=A.currentProgram.getUniforms();A.uniformsList=Ta.seqWithValue(j.seq,A.uniforms)}return A.uniformsList}function Qu(A,j){let ee=he.get(A);ee.outputColorSpace=j.outputColorSpace,ee.batching=j.batching,ee.batchingColor=j.batchingColor,ee.instancing=j.instancing,ee.instancingColor=j.instancingColor,ee.instancingMorph=j.instancingMorph,ee.skinning=j.skinning,ee.morphTargets=j.morphTargets,ee.morphNormals=j.morphNormals,ee.morphColors=j.morphColors,ee.morphTargetsCount=j.morphTargetsCount,ee.numClippingPlanes=j.numClippingPlanes,ee.numIntersection=j.numClipIntersection,ee.vertexAlphas=j.vertexAlphas,ee.vertexTangents=j.vertexTangents,ee.toneMapping=j.toneMapping}lr.setAnimationLoop(function(A){ql&&ql(A)}),typeof self<"u"&&lr.setContext(self),this.setAnimationLoop=function(A){ql=A,Lt.setAnimationLoop(A),A===null?lr.stop():lr.start()},Lt.addEventListener("sessionstart",qu),Lt.addEventListener("sessionend",Yu),this.render=function(A,j){if(j!==void 0&&j.isCamera!==!0)return void Ne("WebGLRenderer.render: camera is not an instance of THREE.Camera.");if(D===!0)return;F!==null&&F.renderStart(A,j);let ee=Lt.enabled===!0&&Lt.isPresenting===!0,ae=N!==null&&(se===null||ee)&&N.begin(w,se);if(A.matrixWorldAutoUpdate===!0&&A.updateMatrixWorld(),j.parent===null&&j.matrixWorldAutoUpdate===!0&&j.updateMatrixWorld(),Lt.enabled!==!0||Lt.isPresenting!==!0||N!==null&&N.isCompositing()!==!1||(Lt.cameraAutoUpdate===!0&&Lt.updateCamera(j),j=Lt.getCamera()),A.isScene===!0&&A.onBeforeRender(w,A,j,se),M=Wt.get(A,U.length),M.init(j),M.state.textureUnits=xe.getTextureUnits(),U.push(M),Y.multiplyMatrices(j.projectionMatrix,j.matrixWorldInverse),B.setFromProjectionMatrix(Y,Ei,j.reversedDepth),P=this.localClippingEnabled,O=mt.init(this.clippingPlanes,P),S=Ze.get(A,C.length),S.init(),C.push(S),Lt.enabled===!0&&Lt.isPresenting===!0){let pe=w.xr.getDepthSensingMesh();pe!==null&&Yl(pe,j,-1/0,w.sortObjects)}Yl(A,j,0,w.sortObjects),S.finish(),w.sortObjects===!0&&S.sort(I,E,j.reversedDepth),we=Lt.enabled===!1||Lt.isPresenting===!1||Lt.hasDepthSensing()===!1,we&&St.addToRenderList(S,A),this.info.render.frame++,this.info.autoReset===!0&&this.info.reset(),O===!0&&mt.beginShadows();let ne=M.state.shadowsArray;if(Ft.render(ne,A,j),O===!0&&mt.endShadows(),(ae&&N.hasRenderPass())===!1){let pe=S.opaque,ve=S.transmissive;if(M.setupLights(),j.isArrayCamera){let Te=j.cameras;if(ve.length>0)for(let Ce=0,ke=Te.length;Ce<ke;Ce++)Ju(pe,ve,A,Te[Ce]);we&&St.render(A);for(let Ce=0,ke=Te.length;Ce<ke;Ce++){let et=Te[Ce];Zu(S,A,et,et.viewport)}}else ve.length>0&&Ju(pe,ve,A,j),we&&St.render(A),Zu(S,A,j)}se!==null&&Z===0&&(xe.updateMultisampleRenderTarget(se),xe.updateRenderTargetMipmap(se)),ae&&N.end(w),A.isScene===!0&&A.onAfterRender(w,A,j),Oi.resetDefaultState(),me=-1,Ee=null,U.pop(),U.length>0?(M=U[U.length-1],xe.setTextureUnits(M.state.textureUnits),O===!0&&mt.setGlobalState(w.clippingPlanes,M.state.camera)):M=null,C.pop(),S=C.length>0?C[C.length-1]:null,F!==null&&F.renderEnd()},this.getActiveCubeFace=function(){return q},this.getActiveMipmapLevel=function(){return Z},this.getRenderTarget=function(){return se},this.setRenderTargetTextures=function(A,j,ee){let ae=he.get(A);ae.__autoAllocateDepthBuffer=A.resolveDepthBuffer===!1,ae.__autoAllocateDepthBuffer===!1&&(ae.__useRenderToTexture=!1),he.get(A.texture).__webglTexture=j,he.get(A.depthTexture).__webglTexture=ae.__autoAllocateDepthBuffer?void 0:ee,ae.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(A,j){let ee=he.get(A);ee.__webglFramebuffer=j,ee.__useDefaultFramebuffer=j===void 0},this.setRenderTarget=function(A,j=0,ee=0){se=A,q=j,Z=ee;let ae=null,ne=!1,pe=!1;if(A){let ve=he.get(A);if(ve.__useDefaultFramebuffer!==void 0)return oe.bindFramebuffer(X.FRAMEBUFFER,ve.__webglFramebuffer),_e.copy(A.viewport),$.copy(A.scissor),G=A.scissorTest,oe.viewport(_e),oe.scissor($),oe.setScissorTest(G),void(me=-1);if(ve.__webglFramebuffer===void 0)xe.setupRenderTarget(A);else if(ve.__hasExternalTextures)xe.rebindTextures(A,he.get(A.texture).__webglTexture,he.get(A.depthTexture).__webglTexture);else if(A.depthBuffer){let ke=A.depthTexture;if(ve.__boundDepthTexture!==ke){if(ke!==null&&he.has(ke)&&(A.width!==ke.image.width||A.height!==ke.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");xe.setupDepthRenderbuffer(A)}}let Te=A.texture;(Te.isData3DTexture||Te.isDataArrayTexture||Te.isCompressedArrayTexture)&&(pe=!0);let Ce=he.get(A).__webglFramebuffer;A.isWebGLCubeRenderTarget?(ae=Array.isArray(Ce[j])?Ce[j][ee]:Ce[j],ne=!0):ae=A.samples>0&&xe.useMultisampledRTT(A)===!1?he.get(A).__webglMultisampledFramebuffer:Array.isArray(Ce)?Ce[ee]:Ce,_e.copy(A.viewport),$.copy(A.scissor),G=A.scissorTest}else _e.copy(L).multiplyScalar(ie).floor(),$.copy(z).multiplyScalar(ie).floor(),G=T;if(ee!==0&&(ae=H),oe.bindFramebuffer(X.FRAMEBUFFER,ae)&&oe.drawBuffers(A,ae),oe.viewport(_e),oe.scissor($),oe.setScissorTest(G),ne){let ve=he.get(A.texture);X.framebufferTexture2D(X.FRAMEBUFFER,X.COLOR_ATTACHMENT0,X.TEXTURE_CUBE_MAP_POSITIVE_X+j,ve.__webglTexture,ee)}else if(pe){let ve=j;for(let Te=0;Te<A.textures.length;Te++){let Ce=he.get(A.textures[Te]);X.framebufferTextureLayer(X.FRAMEBUFFER,X.COLOR_ATTACHMENT0+Te,Ce.__webglTexture,ee,ve)}}else if(A!==null&&ee!==0){let ve=he.get(A.texture);X.framebufferTexture2D(X.FRAMEBUFFER,X.COLOR_ATTACHMENT0,X.TEXTURE_2D,ve.__webglTexture,ee)}me=-1},this.readRenderTargetPixels=function(A,j,ee,ae,ne,pe,ve,Te=0){if(!A||!A.isWebGLRenderTarget)return void Ne("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ce=he.get(A).__webglFramebuffer;if(A.isWebGLCubeRenderTarget&&ve!==void 0&&(Ce=Ce[ve]),Ce){oe.bindFramebuffer(X.FRAMEBUFFER,Ce);try{let ke=A.textures[Te],et=ke.format,tt=ke.type;if(A.textures.length>1&&X.readBuffer(X.COLOR_ATTACHMENT0+Te),!Oe.textureFormatReadable(et))return void Ne("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");if(!Oe.textureTypeReadable(tt))return void Ne("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");j>=0&&j<=A.width-ae&&ee>=0&&ee<=A.height-ne&&X.readPixels(j,ee,ae,ne,Qn.convert(et),Qn.convert(tt),pe)}finally{let ke=se!==null?he.get(se).__webglFramebuffer:null;oe.bindFramebuffer(X.FRAMEBUFFER,ke)}}},this.readRenderTargetPixelsAsync=async function(A,j,ee,ae,ne,pe,ve,Te=0){if(!A||!A.isWebGLRenderTarget)throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ce=he.get(A).__webglFramebuffer;if(A.isWebGLCubeRenderTarget&&ve!==void 0&&(Ce=Ce[ve]),Ce){if(j>=0&&j<=A.width-ae&&ee>=0&&ee<=A.height-ne){oe.bindFramebuffer(X.FRAMEBUFFER,Ce);let ke=A.textures[Te],et=ke.format,tt=ke.type;if(A.textures.length>1&&X.readBuffer(X.COLOR_ATTACHMENT0+Te),!Oe.textureFormatReadable(et))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Oe.textureTypeReadable(tt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Ue=X.createBuffer();X.bindBuffer(X.PIXEL_PACK_BUFFER,Ue),X.bufferData(X.PIXEL_PACK_BUFFER,pe.byteLength,X.STREAM_READ),X.readPixels(j,ee,ae,ne,Qn.convert(et),Qn.convert(tt),0);let it=se!==null?he.get(se).__webglFramebuffer:null;oe.bindFramebuffer(X.FRAMEBUFFER,it);let Ot=X.fenceSync(X.SYNC_GPU_COMMANDS_COMPLETE,0);return X.flush(),await Sp(X,Ot,4),X.bindBuffer(X.PIXEL_PACK_BUFFER,Ue),X.getBufferSubData(X.PIXEL_PACK_BUFFER,0,pe),X.deleteBuffer(Ue),X.deleteSync(Ot),pe}throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(A,j=null,ee=0){let ae=Math.pow(2,-ee),ne=Math.floor(A.image.width*ae),pe=Math.floor(A.image.height*ae),ve=j!==null?j.x:0,Te=j!==null?j.y:0;xe.setTexture2D(A,0),X.copyTexSubImage2D(X.TEXTURE_2D,ee,0,0,ve,Te,ne,pe),oe.unbindTexture()},this.copyTextureToTexture=function(A,j,ee=null,ae=null,ne=0,pe=0){let ve,Te,Ce,ke,et,tt,Ue,it,Ot,Dt=A.isCompressedTexture?A.mipmaps[pe]:A.image;if(ee!==null)ve=ee.max.x-ee.min.x,Te=ee.max.y-ee.min.y,Ce=ee.isBox3?ee.max.z-ee.min.z:1,ke=ee.min.x,et=ee.min.y,tt=ee.isBox3?ee.min.z:0;else{let ei=Math.pow(2,-ne);ve=Math.floor(Dt.width*ei),Te=Math.floor(Dt.height*ei),Ce=A.isDataArrayTexture?Dt.depth:A.isData3DTexture?Math.floor(Dt.depth*ei):1,ke=0,et=0,tt=0}ae!==null?(Ue=ae.x,it=ae.y,Ot=ae.z):(Ue=0,it=0,Ot=0);let xt=Qn.convert(j.format),$e=Qn.convert(j.type),yt;j.isData3DTexture?(xe.setTexture3D(j,0),yt=X.TEXTURE_3D):j.isDataArrayTexture||j.isCompressedArrayTexture?(xe.setTexture2DArray(j,0),yt=X.TEXTURE_2D_ARRAY):(xe.setTexture2D(j,0),yt=X.TEXTURE_2D),oe.activeTexture(X.TEXTURE0),oe.pixelStorei(X.UNPACK_FLIP_Y_WEBGL,j.flipY),oe.pixelStorei(X.UNPACK_PREMULTIPLY_ALPHA_WEBGL,j.premultiplyAlpha),oe.pixelStorei(X.UNPACK_ALIGNMENT,j.unpackAlignment);let Xt=oe.getParameter(X.UNPACK_ROW_LENGTH),Ge=oe.getParameter(X.UNPACK_IMAGE_HEIGHT),Xe=oe.getParameter(X.UNPACK_SKIP_PIXELS),Un=oe.getParameter(X.UNPACK_SKIP_ROWS),Zl=oe.getParameter(X.UNPACK_SKIP_IMAGES);oe.pixelStorei(X.UNPACK_ROW_LENGTH,Dt.width),oe.pixelStorei(X.UNPACK_IMAGE_HEIGHT,Dt.height),oe.pixelStorei(X.UNPACK_SKIP_PIXELS,ke),oe.pixelStorei(X.UNPACK_SKIP_ROWS,et),oe.pixelStorei(X.UNPACK_SKIP_IMAGES,tt);let qs=A.isDataArrayTexture||A.isData3DTexture,ka=j.isDataArrayTexture||j.isData3DTexture;if(A.isDepthTexture){let ei=he.get(A),zr=he.get(j),vi=he.get(ei.__renderTarget),Jl=he.get(zr.__renderTarget);oe.bindFramebuffer(X.READ_FRAMEBUFFER,vi.__webglFramebuffer),oe.bindFramebuffer(X.DRAW_FRAMEBUFFER,Jl.__webglFramebuffer);for(let kr=0;kr<Ce;kr++)qs&&(X.framebufferTextureLayer(X.READ_FRAMEBUFFER,X.COLOR_ATTACHMENT0,he.get(A).__webglTexture,ne,tt+kr),X.framebufferTextureLayer(X.DRAW_FRAMEBUFFER,X.COLOR_ATTACHMENT0,he.get(j).__webglTexture,pe,Ot+kr)),X.blitFramebuffer(ke,et,ve,Te,Ue,it,ve,Te,X.DEPTH_BUFFER_BIT,X.NEAREST);oe.bindFramebuffer(X.READ_FRAMEBUFFER,null),oe.bindFramebuffer(X.DRAW_FRAMEBUFFER,null)}else if(ne!==0||A.isRenderTargetTexture||he.has(A)){let ei=he.get(A),zr=he.get(j);oe.bindFramebuffer(X.READ_FRAMEBUFFER,k),oe.bindFramebuffer(X.DRAW_FRAMEBUFFER,V);for(let vi=0;vi<Ce;vi++)qs?X.framebufferTextureLayer(X.READ_FRAMEBUFFER,X.COLOR_ATTACHMENT0,ei.__webglTexture,ne,tt+vi):X.framebufferTexture2D(X.READ_FRAMEBUFFER,X.COLOR_ATTACHMENT0,X.TEXTURE_2D,ei.__webglTexture,ne),ka?X.framebufferTextureLayer(X.DRAW_FRAMEBUFFER,X.COLOR_ATTACHMENT0,zr.__webglTexture,pe,Ot+vi):X.framebufferTexture2D(X.DRAW_FRAMEBUFFER,X.COLOR_ATTACHMENT0,X.TEXTURE_2D,zr.__webglTexture,pe),ne!==0?X.blitFramebuffer(ke,et,ve,Te,Ue,it,ve,Te,X.COLOR_BUFFER_BIT,X.NEAREST):ka?X.copyTexSubImage3D(yt,pe,Ue,it,Ot+vi,ke,et,ve,Te):X.copyTexSubImage2D(yt,pe,Ue,it,ke,et,ve,Te);oe.bindFramebuffer(X.READ_FRAMEBUFFER,null),oe.bindFramebuffer(X.DRAW_FRAMEBUFFER,null)}else ka?A.isDataTexture||A.isData3DTexture?X.texSubImage3D(yt,pe,Ue,it,Ot,ve,Te,Ce,xt,$e,Dt.data):j.isCompressedArrayTexture?X.compressedTexSubImage3D(yt,pe,Ue,it,Ot,ve,Te,Ce,xt,Dt.data):X.texSubImage3D(yt,pe,Ue,it,Ot,ve,Te,Ce,xt,$e,Dt):A.isDataTexture?X.texSubImage2D(X.TEXTURE_2D,pe,Ue,it,ve,Te,xt,$e,Dt.data):A.isCompressedTexture?X.compressedTexSubImage2D(X.TEXTURE_2D,pe,Ue,it,Dt.width,Dt.height,xt,Dt.data):X.texSubImage2D(X.TEXTURE_2D,pe,Ue,it,ve,Te,xt,$e,Dt);oe.pixelStorei(X.UNPACK_ROW_LENGTH,Xt),oe.pixelStorei(X.UNPACK_IMAGE_HEIGHT,Ge),oe.pixelStorei(X.UNPACK_SKIP_PIXELS,Xe),oe.pixelStorei(X.UNPACK_SKIP_ROWS,Un),oe.pixelStorei(X.UNPACK_SKIP_IMAGES,Zl),pe===0&&j.generateMipmaps&&X.generateMipmap(yt),oe.unbindTexture()},this.initRenderTarget=function(A){he.get(A).__webglFramebuffer===void 0&&xe.setupRenderTarget(A)},this.initTexture=function(A){A.isCubeTexture?xe.setTextureCube(A,0):A.isData3DTexture?xe.setTexture3D(A,0):A.isDataArrayTexture||A.isCompressedArrayTexture?xe.setTexture2DArray(A,0):xe.setTexture2D(A,0),oe.unbindTexture()},this.resetState=function(){q=0,Z=0,se=null,oe.reset(),Oi.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ei}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Qe._getDrawingBufferColorSpace(e),t.unpackColorSpace=Qe._getUnpackColorSpace()}};var W=n=>document.querySelector(n),dt=n=>[...document.querySelectorAll(n)],{clamp:rt,lerp:Ht,smoothstep:at}=Pr,Be=Math.PI*2,At=[{name:"Verdara",biome:"Lush \xB7 Gentle",danger:1,color:"#68b976",blurb:"Rolling meadows and plenty of fruit. Most locals are curious, not hungry.",sky:10212810,nightSky:1518141,fog:12115408,nightFog:1782080,ground:5019740,accent:14217062,water:8378056,leaf:[6270549,7651426,5151306,8833371],trunk:6966580,rock:7373947,flowers:[16373102,16091805,13215231,16777215],tree:"round",predators:.12,hunger:1,dayLight:1},{name:"Emberune",biome:"Volcanic \xB7 Fierce",danger:3,color:"#e56d43",blurb:"Lava pools scorch the careless and predators hunt in the ash. Fortune favors the bold.",sky:9065033,nightSky:2363410,fog:9065546,nightFog:2757651,ground:7158051,accent:16753216,water:16734751,leaf:[12405049,13657146,10238512,14711356],trunk:3875616,rock:5718074,flowers:[16757575,16740419],tree:"spire",predators:.45,hunger:1.1,dayLight:.9,lava:!0},{name:"Lumora",biome:"Biolume \xB7 Strange",danger:2,color:"#5b70cf",blurb:"Endless twilight. Glowing fungi feed skittish, strange life that startles easily.",sky:2834552,nightSky:725040,fog:3296115,nightFog:1120826,ground:3229807,accent:7337168,water:7337168,leaf:[5494965,8052991,11635967,5494965],trunk:13620991,rock:4938374,flowers:[7337168,11635967,8052991],tree:"mushroom",glow:!0,predators:.28,hunger:1,dayLight:.55},{name:"Aridia",biome:"Desert \xB7 Sparse",danger:2,color:"#dcad5e",blurb:"Blazing dunes where hunger bites fast. The oasis is your lifeline.",sky:15253378,nightSky:2235706,fog:14068331,nightFog:2761792,ground:12158274,accent:14018920,water:6079446,leaf:[5737803,7052882,5210181],trunk:9071173,rock:10188104,flowers:[16748465,16765286],tree:"cactus",predators:.3,hunger:1.45,dayLight:1.05}],Ln={diet:[["Herbivore","\u{1F33F}",0],["Omnivore","\u{1F34E}",12],["Carnivore","\u{1F9B7}",18]],body:[["Cephalized","\u25CF",0],["Fusiform","\u2B2D",10],["Osteoderms","\u2B22",22]],mouth:[["Grinding","\u25E1",0],["Keratin Beak","\u25C7",8],["Carnassial","\u22C0",18]],legs:[["Plantigrade","\u2229",0],["Digitigrade","\u27CB",14],["Saltatorial","\u2301",18]]},rr={diet:["Herbivores digest plant tissue only, but social species are easier to befriend.","Omnivores eat anything, though each meal is a little less efficient.","Carnivores gain the most from meat and hit harder, but timid prey flee sooner."],body:["Cephalization concentrates sensory structures at the anterior end.","A fusiform profile reduces drag and supports efficient forward locomotion.","Osteoderms are dermal bone plates that trade flexibility and speed for protection."],mouth:["Broad grinding surfaces process fibrous plant tissue.","A keratinized beak shears food without mineralized teeth.","Carnassial-like edges concentrate force for slicing animal tissue."],legs:["Plantigrade feet contact the ground from heel to toe for stability.","Digitigrade posture elevates the heel and lengthens effective stride.","Saltatorial hindlimbs store and release elastic energy for jumping."]},Ls=["#d8ef66","#ff8b62","#75ded1","#a993e9","#f2d7a0","#e95d72","#6fb2ff","#f5b84b"],R0=["#d8ef66","#ff8b62","#75ded1","#a993e9","#f2d7a0","#e95d72","#8fd46b","#f5b84b","#6fb2ff","#c77dff","#ffd166","#4ecdc4"],Ca=[{id:"fleet",name:"Fleet Feet",icon:"\u26A1",text:"+18% move speed per rank. Longer, springier legs."},{id:"thorn",name:"Thorn Hide",icon:"\u2726",text:"Take 25% less damage per rank. Grows dorsal thorns."},{id:"kindred",name:"Kindred Call",icon:"\u266B",text:"Wider harmony window and +1 pack size per rank. Grows a crest."},{id:"fang",name:"Apex Jaw",icon:"\u2694",text:"+2 bite damage per rank for you and your pack. Grows tusks."},{id:"senses",name:"Keen Senses",icon:"\u25C9",text:"+40% radar range per rank. Grows glowing antennae."},{id:"gut",name:"Iron Gut",icon:"\u2668",text:"Hunger drains 25% slower per rank. Rank 2 digests anything."}],bf=3,Ds=5,P0=100,Ra=84,Ur=7,Ns=240,Pu="oddkin-wild-worlds-save-v2",Da={curious:{label:"CURIOUS",mood:"Curious about you",window:1.35,hostile:!1},timid:{label:"TIMID",mood:"Skittish, ready to bolt",window:1,hostile:!1},territorial:{label:"TERRITORIAL",mood:"Guarding its ground",window:.85,hostile:!0},predator:{label:"PREDATOR",mood:"Sizing you up as prey",window:.62,hostile:!0}},kl=()=>({tail:0,reach:1,stride:1,height:1,eyes:0,coat:0,head:0,diet:0,body:0,mouth:0,legs:0,arms:0,legPairs:1,spine:1,width:1,color:Ls[0],faceX:0,faceY:0}),Gl=()=>Object.fromEntries(Ca.map(n=>[n.id,0])),b={screen:"planet",planet:0,name:"Pip",genome:kl(),tier:0,adapt:Gl(),bones:0,boneGoal:5,health:100,hunger:100,clock:Ns*.08,player:{x:0,z:0},entities:[],species:[],journal:new Set,stats:{friends:0,defeats:0,bones:0,time:0},paused:!1,creatorMode:"new",victory:!1,keepExploring:!1};function Dn(n){return()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}var fn=(n,e)=>e[Math.floor(n()*e.length)],Sf=n=>typeof n=="string"?parseInt(n.slice(1),16):n,nt=(n,e,t,i)=>Math.hypot(n-t,e-i),ar=(n,e)=>Math.atan2(Math.sin(e-n),Math.cos(e-n)),Tn=[27,-22,9],I0=[Tn,[-38,30,7],[44,34,6],[-20,-52,7]],Na=[Tn],Rl=At[0];function Hl(n,e){return n*(1+.105*Math.sin(3*e+n)+.065*Math.cos(5*e)+.035*Math.sin(9*e))}function Kn(n,e,[t,i,r]){return Math.hypot(n-t,e-i)-Hl(r,Math.atan2(e-i,n-t))}function ze(n,e){for(let t of Na){let[i,r,a]=t;if(Math.abs(n-i)>a+8||Math.abs(e-r)>a+8)continue;let s=Kn(n,e,t);if(s<6){let o=Is(i,r)+.18+rt(s*.19,-.48,.32);return Ht(o,Is(n,e),at(s,1.5,6))}}return Is(n,e)}var Zn;function L0(){if(Zn)return Zn;let n=256,e=new Uint8Array(n*n*4),t=Dn(138),i=[4,12,32,96].map(r=>{let a=Array.from({length:r*r},t),s=(o,c)=>a[c%r*r+o%r];return(o,c)=>{let l=Math.floor(o*r),h=Math.floor(c*r),u=at(o*r-l,0,1),d=at(c*r-h,0,1);return Ht(Ht(s(l,h),s(l+1,h),u),Ht(s(l,h+1),s(l+1,h+1),u),d)}});for(let r=0;r<n*n;r++){let a=r%n/n,s=Math.floor(r/n)/n,o=i.reduce((l,h)=>l+h(a,s),0)/4,c=rt(110+175*o+t()*38,0,255);e.set([c,Math.min(255,c*(.89+.22*o)),c*.91,255],4*r)}return Zn=new Hn(e,n,n),Zn.wrapS=Zn.wrapT=gr,Zn.repeat.set(15,15),Zn.generateMipmaps=!0,Zn.magFilter=Tt,Zn.minFilter=qn,Zn.needsUpdate=!0,Zn}function D0(n,e,[t,i,r]){let a=[],s=[],o=[],c=new ye(e.water);for(let p=0;p<=10;p++){let g=p/10;for(let f=0;f<96;f++){let _=f*Be/96,m=g*Hl(r,_);a.push(m*Math.cos(_),0,m*Math.sin(_)),o.push(1,1,1,e.lava?1:.86-.63*at(g,.52,1));let v=p*96+f,x=p*96+(f+1)%96;p&&s.push(v-96,x,v),p>1&&s.push(v-96,x-96,x)}}let l=new ht;l.setAttribute("position",new Le(a,3)),l.setAttribute("color",new Le(o,4)),l.setIndex(s),l.computeVertexNormals();let h=new $i({color:c,vertexColors:!0,transparent:!e.lava,depthWrite:!!e.lava,roughness:e.lava?.65:.22,emissive:e.lava?16728328:e.glow?e.water:0,emissiveIntensity:e.lava?1.35:.32}),u=Ye(l,h,!1);if(u.position.set(t,Is(t,i)+.19,i),u.userData.dispose=u.userData.ownGeometry=u.userData.ownMaterial=!0,n.add(u),e.lava){let p={value:0};return h.onBeforeCompile=g=>{g.uniforms.heatTime=p,g.fragmentShader=`uniform float heatTime;
`+g.fragmentShader.replace("#include <opaque_fragment>",`
        vec2 rockUV=cameraPosition.xz+(vec4(-vViewPosition,0.)*viewMatrix).xz;
        float drift=heatTime*.42;
        float crust=sin(rockUV.x*2.7+cos(rockUV.y*3.+drift))+cos(rockUV.y*2.3+sin(rockUV.x*4.-drift));
        outgoingLight=mix(outgoingLight*vec3(1.6,2.4,1.),vec3(.115,.017,.012),smoothstep(.15,.51,abs(crust)));
        #include <opaque_fragment>`)},p}let d={value:0};return h.onBeforeCompile=p=>{p.uniforms.waveTime=d,p.uniforms.skyTint={value:gn.background},p.fragmentShader=`uniform float waveTime; uniform vec3 skyTint;
`+p.fragmentShader.replace("#include <opaque_fragment>",`
      vec2 lake=cameraPosition.xz+(vec4(-vViewPosition,0.0)*viewMatrix).xz;
      float wave=sin(lake.x*3.2+lake.y*1.7+waveTime)+cos(lake.y*5.1-waveTime*1.3);
      float edge=1.0-abs(dot(normalize(vViewPosition),normal));
      outgoingLight=mix(outgoingLight,skyTint,clamp(.12+.62*edge*edge+.08*wave,0.,.82));
      outgoingLight+=skyTint*.32*smoothstep(1.72,2.,wave);
      #include <opaque_fragment>`)},d}function N0(n,e){let t=Dn(315+b.planet),i=je(16777215),r=Pe("gravel",()=>new Pi(1,0)),a=Pe("frond",()=>new Vn(1)),s=Pe("wood",()=>new Bt(.65,1,1,6)),o=ze(0,0);for(let c=0;c<104;c++){let l=c*2.4,h=.84+t()*.7,u=h*Math.cos(l),d=h*Math.sin(l),p=o+.11+(h-.84)*.43+t()*.1;n.add("wicker",s,i,Ke(u,p,d,0,-l+Math.PI/2,Math.PI/2,.048,.54+t()*.52,.05),fn(t,[7619369,10578492,13867864])),c%3===0&&n.add("lining",a,i,Ke(u*.78,p-.05,d*.78,0,-l,.38,.39,.06,.14),e.accent),c<12&&n.add("shell",r,i,Ke(u*1.25,ze(u*1.25,d*1.25)+.055,d*1.25,t(),l,0,.13,.045,.09),16770748)}for(let c=0;c<70;c++){let l=c*2.4,h=144+t()*36,u=14+t()*25;n.add("ridge",Pe("peak",()=>new Mn(1,1,7)),i,Ke(h*Math.cos(l),-6,h*Math.sin(l),.15,l,.21,u,u*(.9+t()),u*.8),e.rock,!1)}for(let c=0;c<380;c++){let l=t()*Be,h=5+Math.sqrt(t())*80,u=h*Math.cos(l),d=h*Math.sin(l);if(e.glow&&Math.abs(Pa(u,d))<2.5||Na.some(g=>Kn(u,d,g)<1.8))continue;for(let g=0;g<6;g++){let f=u+t()*2-1,_=d+t()*2-1,m=.04+t()**3*.25;n.add("gravel",r,i,Ke(f,ze(f,_),_,0,t()*Be,0,m,m*.58,m*.82),e.rock,!1)}if(c%3===0)continue;let p=.32+t()*.68;for(let g=0;g<10;g++){let f=g*2.4+l,_=p*(.5+t()*.5),m=c%2?.48:1.02,v=u+Math.cos(f)*_*Math.cos(m),x=d+Math.sin(f)*_*Math.cos(m);n.add("leaves",a,i,Ke(v,ze(u,d)+_*Math.sin(m),x,0,-f,m,_,.058,_*(c%2?.29:.12)),new ye(e.ground).lerp(new ye(e.accent),.18+.52*t()).getHex(),!1),g<3&&c%2&&n.add("buds",r,i,Ke(v,ze(u,d)+_*.88,x,0,f,0,.1,.18,.1),fn(t,e.flowers),!1)}}}function Pa(n,e){return n-27-7*Math.sin((e+22)*.105)-3*Math.sin((e+22)*.26)}function Is(n,e){let t=Math.hypot(n,e);return(Rl.tree==="cactus"?1.6*Math.sin(.17*n+.055*e+Math.sin(.14*e)):Rl.lava?.58*Math.abs(Math.sin(.28*n)*Math.cos(.24*e)):Rl.glow?-.72*Math.exp(-.14*Pa(n,e)**2):0)*at(t,8,22)+Math.sin(n*.045)*2+Math.cos(e*.052)*1.55+Math.sin((n+e)*.025)*1.2+Math.sin(Math.hypot(n,e)*.07)*.65}var bu=new Map;function Pe(n,e){let t=bu.get(n);return t||(t=e(),bu.set(n,t)),t}var of=new Map;function je(n,e=.78,t=0,i={}){let r=[n,e,t,i.flat?1:0,i.opacity??1,i.glow??.6].join("|"),a=of.get(r);return a||(a=new $i({color:n,roughness:e,metalness:0,emissive:t,emissiveIntensity:t?i.glow??.6:0,flatShading:!!i.flat,transparent:(i.opacity??1)<1,opacity:i.opacity??1}),of.set(r,a)),a}function Ye(n,e,t=!0){let i=new Et(n,e);return i.castShadow=t,i.receiveShadow=!0,i}var xM=new Fe,U0=new Qt,F0=new Gn,O0=new R,B0=new R,Su=new ye;function Ke(n,e,t,i=0,r=0,a=0,s=1,o=s,c=s){return new Fe().compose(O0.set(n,e,t),U0.setFromEuler(F0.set(i,r,a)),B0.set(s,o,c))}var Us=class{constructor(){this.sets=new Map}add(e,t,i,r,a=16777215,s=!0){let o=this.sets.get(e);o||(o={geometry:t,material:i,cast:s,items:[]},this.sets.set(e,o)),o.items.push({matrix:r,color:a})}build(e){for(let[t,i]of this.sets){let r=new oi(i.geometry,i.material,i.items.length);i.items.forEach((a,s)=>{r.setMatrixAt(s,a.matrix),r.setColorAt(s,Su.set(a.color))}),r.instanceMatrix.needsUpdate=!0,r.instanceColor&&(r.instanceColor.needsUpdate=!0),r.name=t,r.castShadow=i.cast,r.receiveShadow=!0,r.computeBoundingSphere(),r.userData.dispose=!0,e.add(r)}}},_t={ctx:null,muted:!1};try{_t.muted=localStorage.getItem("oddkin-muted")==="1"}catch{}function nn(n,e=.12,t="sine",i=.12,r=0,a=0){if(!_t.muted)try{_t.ctx||(_t.ctx=new(window.AudioContext||window.webkitAudioContext));let s=_t.ctx,o=s.currentTime+r;s.state==="suspended"&&s.resume();let c=s.createOscillator(),l=s.createGain();c.type=t,c.frequency.setValueAtTime(n,o),a&&c.frequency.exponentialRampToValueAtTime(Math.max(40,n+a),o+e),l.gain.setValueAtTime(1e-4,o),l.gain.exponentialRampToValueAtTime(i,o+.012),l.gain.exponentialRampToValueAtTime(1e-4,o+e),c.connect(l).connect(s.destination),c.start(o),c.stop(o+e+.02)}catch{}}var mi={pickup:()=>{nn(660,.1,"triangle"),nn(990,.14,"triangle",.1,.07)},eat:()=>{nn(320,.08,"square",.05),nn(260,.1,"square",.05,.08)},bite:()=>nn(220,.12,"sawtooth",.07,0,-120),hurt:()=>nn(140,.25,"sawtooth",.09,0,-60),beat:n=>nn([523,659,784][n]||784,.18,"sine",.14),miss:()=>nn(160,.18,"square",.06,0,-40),friend:()=>[523,659,784,1046].forEach((n,e)=>nn(n,.18,"triangle",.1,e*.08)),evolve:()=>[392,494,587,784].forEach((n,e)=>nn(n,.6,"sine",.08,e*.05)),discover:()=>{nn(880,.1,"sine",.07),nn(1320,.18,"sine",.06,.09)}};function Ua(){return P0+b.tier*10}function Fs(n=b.genome){return["diet","body","mouth","legs"].reduce((e,t)=>e+Ln[t][n[t]][2],0)+n.arms*10+(n.legPairs-1)*12}function ks(){let n=b.genome,e=b.adapt;return{speed:4+n.legs*2+e.fleet*2-(n.body===2?1:0),social:5+(n.mouth===0?2:0)+(n.diet===0?1:0)+n.arms+e.kindred*2,attack:2+n.mouth*2+n.body+(n.diet===2?1:0)+e.fang*2,health:5+n.body*2+(n.legPairs-1)}}var Ui=()=>60+ks().health*8,Tu=()=>3+b.adapt.kindred,z0=()=>34*(1+b.adapt.senses*.4),Fa=()=>.85+b.tier*.07;function Vl(n){let e=b.genome.diet;return e===1||b.adapt.gut>=2||e===0&&n==="plant"||e===2&&n==="meat"}function Wl(n){return{...n}}var mu=new Map;function Tf(n,e){if(!e)return je(n,.62);if(!mu.has(e)){let a=new Uint8Array(262144),s=Dn(937+e),o=Array.from({length:128},()=>[s(),s(),.004+.013*s()]);for(let l=0;l<256;l++)for(let h=0;h<256;h++){let u=h/256,d=l/256,p=Math.hypot((u*10+Math.floor(d*6)*.5)%1-.5,d*6%1-.5),g=Math.cos(u*Be*10+1.6*Math.sin(d*12)),_=(e===1?p<.26:e===2?g>.35:e===3?Math.abs(p-.28)<.055:e===4?Math.sin(28*d+2*Math.cos(8*u*Be))>0:d<.48+.06*Math.cos(6*u*Be))?52:255;if(e===6){_=235;for(let[m,v,x]of o){let y=Math.abs(u-m);if(2*Math.min(y,1-y)**2+(d-v)**2<x*x){_=73;break}}}else if(e===7){let m=d*13,v=(u*22+.5*Math.floor(m))%1-.5,x=m%1-.85+1.95*v*v;_=130+95*at(Math.abs(x),0,.14)+29*v}else if(e===8){let m=u*116+1.3*Math.sin(d*17+Math.sin(u*Be*9));_=rt(194+27*Math.sin(Be*m)+23*Math.sin(3*Be*m+d*38)+s()*22,0,255)}a.set([_,_,_,255],4*(h+l*256))}let c=new Hn(a,256,256);c.magFilter=Tt,c.minFilter=qn,c.generateMipmaps=c.needsUpdate=!0,mu.set(e,{map:c,materials:new Map})}let{map:t,materials:i}=mu.get(e);return i.has(n)||i.set(n,new $i({color:n,map:t,roughness:.64})),i.get(n)}function k0(){let n=new Yi,e=new Ii(-2,2,1.55,-1.55,.1,30),t=new Xn(16774094,3);t.position.set(-3,6,4),n.add(t,new er(16777215,8943462,2)),J.renderer.setSize(144,112,!1);for(let i of dt('.trait-btn:not([data-type="diet"]),[data-head],[data-feature]')){let r=i.dataset.type||i.dataset.feature||"head",a={...kl(),color:"#81dec5",[r]:Number(i.dataset.i??i.dataset.head)},s=Fi(a);n.add(s);let[o,c,l]={tail:[1.6,.83,2.05],head:[2.45,1.22,.4],eyes:[1.98,1.9,.18],mouth:[1.46,2,.5],legs:[.6,1.55,1.05],coat:[1.56,1.2,2.22]}[r]||[1.36,.96,.94];s.rotation.y=Math.PI+l,e.position.set(0,o+.9,9),e.lookAt(0,o,0),e.zoom=c,e.updateProjectionMatrix(),J.renderer.render(n,e);let h=document.createElement("canvas");h.width=144,h.height=112,h.getContext("2d").drawImage(J.renderer.domElement,0,0,144,112),i.querySelector("span")?.remove(),i.prepend(h),n.remove(s)}}function G0(){for(let[e,t]of Object.entries({tail:["None","Whip","Curl","Plume"],eyes:["Round","Wide","Slit"],coat:["Solid","Spots","Stripes","Rings","Waves","Mantle","Freckles","Scales","Fur"]}))W("#"+e+"-options").innerHTML=t.map((i,r)=>`<button data-feature="${e}" data-i="${r}">${i}</button>`).join("");dt("[data-feature]").forEach(e=>e.onclick=()=>{b.genome[e.dataset.feature]=+e.dataset.i,Jn()}),dt("[data-page]").forEach(e=>e.onclick=()=>{dt("[data-page]").forEach(t=>{t.setAttribute("aria-pressed",String(t===e)),W("#"+t.dataset.page).hidden=t!==e}),W(".shelf-scroll").scrollTop=0,lf(!1),Gs()}),W("#sculpt").onclick=()=>lf(!J.sculpt);for(let e of["height","reach","stride"])W("#"+e+"-slider").oninput=t=>{Dr||(Dr=Il()),b.genome[e]=+t.target.value/100,Jn()};let n;dt(".option-grid button,.swatch").forEach(e=>{e.draggable=!0,e.ondragstart=t=>{n=e,t.dataTransfer.setData("text/plain",e.textContent),vt.classList.add("receiving")},e.ondragend=()=>{n=null,vt.classList.remove("receiving")}}),vt.ondragover=e=>{n&&e.preventDefault()},vt.ondrop=e=>{e.preventDefault(),n?.click()}}function lf(n){J.sculpt=n,W("#sculpt").setAttribute("aria-pressed",String(n)),W(".preview-help").textContent=n?"Drag sideways for width \xB7 Up for height":"Drag to rotate \xB7 Drag the face to move it"}var H0=(()=>{let e=new Uint8Array(16384),t=Dn(504);for(let r=0;r<128;r++)for(let a=0;a<128;a++){let s=a/128*Be,o=r/128*Be,c=Math.cos(16*s+1.8*Math.sin(o*8))*Math.cos(12*o);e[r*128+a]=128+54*c+54*(t()-.5)}let i=new Hn(e,128,128,Ma);return i.wrapS=i.wrapT=gr,i.repeat.set(3,2),i.magFilter=Tt,i.minFilter=qn,i.generateMipmaps=!0,i.needsUpdate=!0,i})(),gu=new Map;function cf(n,e,t=!1){let i=n.id+"-"+e+"-"+t;if(!gu.has(i)){let r=n.clone();r.vertexColors=t,e&&(r.bumpMap=n.map||H0,r.bumpScale=n.map?.016:.008),gu.set(i,r)}return gu.get(i)}function Iu(n,e,t){n.computeVertexNormals();let i=n.attributes.normal,r=new R,a=new R;for(let s=0;s<=e;s++){let o=s*(t+1);r.fromBufferAttribute(i,o).add(a.fromBufferAttribute(i,o+t)).normalize(),r.lengthSq()<.01&&r.set(0,s===0?1:-1,0);for(let c of[o,o+t])i.setXYZ(c,r.x,r.y,r.z)}}function V0(n,e,t){let i=n.attributes.position,r=[],a=[];for(let s of["travel","lift"]){let o=new ht,c=i.clone();o.setIndex(n.index),o.setAttribute("position",c);for(let h=0;h<c.count;h++){let u=i.getY(h),d=at(-u,-.02,.85),p=Math.exp(-(((u+.35)/.21)**2));s==="travel"?c.setZ(h,c.getZ(h)+.48*d):(c.setY(h,u+.24*d),c.setZ(h,c.getZ(h)-.12*p))}Iu(o,e,t);let l=o.attributes.normal;for(let h=0;h<c.array.length;h++)c.array[h]-=i.array[h],l.array[h]-=n.attributes.normal.array[h];r.push(c),a.push(l)}n.morphTargetsRelative=!0,n.morphAttributes.position=r,n.morphAttributes.normal=a}function fi(n,e,t=24,i=18){return Pe("organic-"+n,()=>{let r=new zt(1,t,i),a=r.attributes.position;for(let s=0;s<a.count;s++)a.setXYZ(s,...e(a.getX(s),a.getY(s),a.getZ(s)));if(Iu(r,i,t),n.startsWith("body")){let s=[];for(let o=0;o<a.count;o++){let c=at(a.getY(o),-.65,.85),l=Math.abs(a.getX(o)),h=1-.33*c-.085*l;s.push(h,h*(.93+.07*c),h*(.8+.2*c))}r.setAttribute("color",new Le(s,3))}return r})}function vu(n,e){return Pe("sweep-"+n,()=>{let t=new _r(e.map(([l,h,u])=>new R(l,h,u))),i=(e.length-1)*3,r=10,a=new br(t,i,1,r,!1),s=a.attributes.position,o=a.attributes.normal,c=new R;for(let l=0;l<=i;l++){let h=t.getUtoTmapping(l/i);t.getPoint(h,c);let u=h*(e.length-1),d=Math.min(Math.floor(u),e.length-2),p=Ht(e[d][3],e[d+1][3],at(u-d,0,1));for(let g=l*(r+1);g<(l+1)*(r+1);g++)s.setXYZ(g,c.x+p*o.getX(g),c.y+p*o.getY(g),c.z+p*o.getZ(g))}if(Iu(a,i,r),n.startsWith("leg")&&V0(a,i,r),n.startsWith("tail")){let l=s.clone();for(let h=0;h<s.count;h++){let u=Math.floor(h/(r+1))/i;l.setXYZ(h,.41*u*u,0,0)}a.morphTargetsRelative=!0,a.morphAttributes.position=[l]}return a})}function Fi(n,{scale:e=1,mut:t=null,cheapShadows:i=!1,juvenile:r=!1}={}){let a=new Rt,s=new Rt,o=new Rt;a.add(o),o.add(s);let c=Sf(n.color),l=cf(je(c,.62),!i),h=je(1522997,.6),u=je(16776688,.3),d=je(531234,.085),p=je(new ye(c).offsetHSL(.02,-.08,-.2).getHex(),.7),g=je(15204208,.4,15204208,{glow:1.2}),f=(n.stride||1)+(t?.fleet||0)*.12,_=(f-1)*1.05,m=$=>($.castShadow=!i,$),v=fi("body"+n.body,($,G,Q)=>{let re=Math.exp(-((G-.44)**2)*7),ce=n.body===1?1-.28*Q:n.body===2?1-.15*G:1-.21*G+.11*re,be=n.body===1?-.19*Q:n.body===2?.13*(1-Q*Q):-.09*Q;return[$*ce,G+be,Q*(1-.08*G)-.14*re]},32,24),x=[[1.06,1,1.03],[.81,.89,1.32],[1.18,.95,1.08]][n.body],y=x[2]*n.spine,S=m(Ye(v,cf(Tf(c,n.coat),!i,!0)));S.scale.set(x[0]*n.width,x[1]*(.85+.15*n.spine),y),S.position.y=1.55,s.add(S);let M=je(new ye(c).lerp(new ye(16772026),.52).getHex(),.74),C=Ye(fi("bib",($,G,Q)=>[$*(1-.26*G),G,Q+.45*G]),M,!1);C.scale.set(S.scale.x*.69,.67,y*.39),C.position.set(0,1.29,-y*.65),s.add(C);let U=[],N=[],w=[],D=null;if(n.tail){D=new Rt,D.position.set(0,1.39,y*.64);let $=n.tail===2,G=m(Ye(vu("tail"+n.tail,[[0,0,0,.23],[0,-.06,.45,.28],[0,-.12,.84,.19],[0,.04,1.2,.14],[0,.34,1.38,.1],[0,.62,$?1.28:1.55,.07],[0,.74,$?.99:1.76,0]]),l));if(D.add(G),D.userData.trunk=G,n.tail===3){let Q=Ye(fi("plume",(re,ce,be)=>[re*(1-ce*.45),ce,be]),p);Q.position.set(0,.62,1.63),Q.scale.set(.33,.56,.12),Q.rotation.x=.79,D.add(Q),D.userData.fan=Q}s.add(D)}if(n.head)for(let $ of[-1,1]){let G=new Rt,Q=S.scale.x;G.position.set($*Q*.48,1.55+S.scale.y*.72,-y*.22),G.rotation.z=-$*(n.head===2?1.12:.42);let re=(ce,be,ie,I,E,L)=>{let z=Ye(Pe("headOval",()=>new zt(1,16,12)),ce);return z.scale.set(be,E,L),z.position.set(0,ie,I),G.add(z),z};if(n.head===1)re(l,.23,.36,0,.54,.15),re(p,.145,.42,-.085,.37,.08);else if(n.head===2)for(let ce of[-1,0,1])re(ce?l:p,.16,.33,ce*.18,ce?.45:.54,.15).rotation.x=ce*.45;else re(h,.045,.34,0,.56,.045),re(g,.13,.86,0,.15,.13);G.userData={side:$,base:G.rotation.z},U.push(G),s.add(G)}let F=[];for(let $=0;$<n.legPairs;$++)for(let G of[-1,1]){let Q=new Rt,re=n.legPairs===1?0:($/(n.legPairs-1)-.5)*1.15*n.spine;Q.position.set(G*.43*S.scale.x,1.08*f,re),Q.scale.set(G,f,1);let ce=n.legs===2,be=n.legs===1,ie=m(Ye(vu("leg"+n.legs,[[0,.31,0,0],[.025,.08,0,ce?.32:.245],[ce?.26:.13,-.32,ce?-.32:-.13,ce?.255:.18],[.19,-.56,be?.2:ce?.24:.03,.132],[.18,-.8,be?.16:.02,.108],[.18,-.99,-.045,.15],[.18,-1.025,-.1,0]]),l)),I=m(Ye(fi("paw",(E,L,z)=>{let T=Math.cos(E*8)*Math.max(0,-z)**2;return[E*(1-.21*z),L<0?L*.64:L+.13*T,z-.15*T]},24,12),p));I.scale.set(n.legs===0?.32:.23,.155,ce?.47:.33),I.position.set(.18,-.98,-.14),Q.add(ie,I),Q.userData={leg:ie,foot:I},Q.userData.phase=n.legs===2?$*.6:(G>0?0:Math.PI)+$*Math.PI,F.push(Q),o.add(Q)}let H=[];for(let $=0;$<n.arms;$++)for(let G of[-1,1]){let Q=new Rt;Q.scale.setScalar(n.reach||1),Q.position.set(G*.78*S.scale.x,1.72+$*.26,(-.24+$*.37)*y),Q.scale.x*=G,Q.rotation.z=G*(.1+.62*Math.max(0,(n.reach||1)-1)+.54*Math.max(0,1-f));let re=m(Ye(vu("forearm",[[-.16,.08,0,0],[.04,0,0,.19],[.32,-.17,.06,.154],[.45,-.35,.07,.106],[.49,-.53,-.1,.13],[.47,-.66,-.21,.09],[.47,-.73,-.24,0]]),l)),ce=m(Ye(fi("hand",(be,ie,I)=>[be,ie+.12*Math.cos(8*be)*Math.min(0,ie),I]),p));ce.scale.set(.15,.216,.17),ce.position.set(.47,-.74,-.24),Q.add(re,ce),Q.userData.phase=G>0?Math.PI:0,H.push(Q),s.add(Q)}let k=n.faceX/105,V=n.faceY/100,q=new Rt;q.position.set(k,1.78-V,-y*1.03);let Z=rt(S.scale.x,.76,1.16);q.scale.set(Z,1,1),r&&q.scale.multiplyScalar(1.24),s.add(q);let se=m(Ye(fi("brow",($,G,Q)=>[$*(1+.16*G),G,Q]),l));se.scale.set(.78,.59,.43),se.position.set(0,.06,.19),q.add(se);let me=Ye(fi("muzzle",($,G,Q)=>[$,G-.13*$*$,Q]),M);me.position.set(0,-.27,-.08),me.scale.set(.52,.31,.32),q.add(me);for(let $ of[-1,1]){let G=new Rt;G.position.set($*.342,.22,-.16);let Q=n.eyes===1?1.17:1;G.scale.setScalar(Q*(r?1.075:1));let re=Ye(Pe("eye",()=>new zt(.28,20,14)),u),ce=Ye(Pe("iris",()=>new zt(.197,16,12)),p);ce.position.set(-$*.033,0,-.191);let be=Ye(Pe("pupil",()=>new zt(.144,16,12)),d);be.position.set(-$*.044,0,-.273),n.eyes===2&&be.scale.set(.48,1.24,1);let ie=Ye(Pe("glint",()=>new zt(.04,8,6)),u,!1);ie.position.set(be.position.x+.035,.063,-.396),ie.material=je(16777215,.1,16777215,{glow:.75});let I=new Rt;I.add(ce,be,ie),G.add(re,I),G.userData={side:$,gaze:I,dot:be},N.push(G),q.add(G)}let Ee;if(n.mouth===1){let $=Ye(fi("bill",(G,Q,re)=>[G*(1+.6*re),Q-.72*re*re,re]),je(16758087));$.position.set(0,-.22,-.39),$.scale.set(.28,.155,.41),Ee=$,q.add($)}else{let $=Ye(fi("smile",(G,Q,re)=>[G,Q+1.12*G*G,re+.82*G*G]),h);$.scale.set(.3,n.mouth===2?.115:.045,.067),$.position.set(0,-.345,-.39),Ee=$,q.add($);for(let G of[-1,1]){let Q=Ye(Pe("nostril",()=>new zt(.033,8,6)),p,!1);if(Q.position.set(G*.091,-.174,-.379),q.add(Q),n.mouth===2){let re=Ye(Pe("tooth",()=>new Mn(.057,.18,10)),u,!1);re.rotation.x=Math.PI,re.position.set(G*.154,-.323,-.443),q.add(re)}}}if(q.traverse($=>{$.isMesh&&($.userData.editPart="face")}),n.body===2)for(let $=-2;$<=2;$++){let G=m(Ye(Pe("plate",()=>new Mn(.13,.42,5)),h));G.position.set(0,2.5-Math.abs($)*.05,$*.32*n.spine),s.add(G)}for(let $=0;$<(t?.gut||0);$++){let G=-.58+$*.26,Q=Ye(Pe("gut-band"+$,()=>{let re=Math.sqrt(1-G*G),ce=Array.from({length:15},(be,ie)=>{let I=(ie/14-.5)*2.45;return new R(re*Math.sin(I)*(1-.26*G),G,.45*G-re*Math.cos(I)-.045)});return new br(new _r(ce),20,.082,7,!1)}),je(15565605,.42,8730112),!1);Q.userData.trait="gut",C.add(Q)}if(t){for(let $=0;$<t.thorn*3;$++){let G=($+.5)/(t.thorn*3),Q=Ye(Pe("thorn",()=>new Mn(.1,.55,5)),p),re=Ht(-1.1,1.1,G);Q.position.set(Math.sin($*2.4)*.35*n.width,1.55+Math.cos(re)*.98,Math.sin(re)*y),Q.rotation.x=re,Q.userData.trait="thorn",s.add(Q)}if(t.kindred)for(let $=0;$<2+t.kindred;$++){let G=Ye(Pe("feather",()=>new Mn(.07,.8,4)),je(16747473,.5,5903424));G.position.set(($-(1+t.kindred)/2)*.18,2.62,-y*.25),G.rotation.set(-.35,0,($-(1+t.kindred)/2)*.35),G.scale.y=.8+t.kindred*.2,G.userData.trait="kindred",s.add(G)}if(t.senses)for(let $ of[-1,1]){let G=Ye(Pe("sensor",()=>new Bt(.025,.035,.7,6).translate(0,.35,0)),h,!1);G.position.set($*.18,2.36,-y*.43),G.rotation.set(-.5,0,$*-.4);let Q=Ye(Pe("bulb",()=>new zt(.1+.02,10,8)),g,!1);Q.position.set(0,.7,0),Q.scale.setScalar(.8+t.senses*.25),G.add(Q),w.push(G),Q.userData.trait="senses",G.userData.trait="senses",s.add(G)}if(t.fang)for(let $ of[-1,1]){let G=Ye(Pe("tusk",()=>new Mn(.08,.5,6)),u);G.position.set($*.33,-.415,-.34),G.rotation.set(-.6,0,$*.3),G.scale.setScalar(.8+t.fang*.25),G.userData.trait="fang",q.add(G)}}let _e=n.height||1;return s.scale.y=_e,_+=.85*(1-_e),s.position.y=_,a.scale.setScalar(e),a.userData={juvenile:r,feelers:w,restX:S.scale.x,pupilY:N[0].userData.dot.scale.y,bank:0,drive:0,focus:0,fear:0,interest:0,look:0,hungry:0,rig:o,height:_e,jaw:Ee,jawY:Ee.scale.y,jawBase:Ee.position.y,bill:n.mouth===1,faceZ:q.position.z,cycle:0,torso:s,body:S,limbs:F,arms:H,lift:_,tail:D,eyes:N,ears:U,face:q,restY:S.scale.y,hop:n.legs===2},a}var Ni={eat:1.15,bite:.48,drink:1.65,jump:.94,lay:1.85,fall:1.35,call:.72,hurt:.34};function mn(n,e,t="plant"){let i=n.userData;i.prop?.removeFromParent(),i.prop=null,(e==="eat"||e==="drink")&&(i.prop=e==="eat"?Of(t):Ye(Pe("sip",()=>new zt(.08,10,8)),je(9170687,.18,2722235),!1),i.prop.visible=!1,i.face.add(i.prop)),i.clip={name:e,elapsed:0}}function W0(n,e,t,i){let{rig:r,torso:a,face:s,jaw:o,clip:c}=n,l=c?rt((c.elapsed+=e)/Ni[c.name],0,1):0,h=(w,D,F)=>at(l,w,D)*(1-at(l,D,F)),u=w=>c?.name===w,d=at(l,0,.18)*(1-at(l,.78,1)),p=u("eat")?d*(.5-.5*Math.cos(8*Math.PI*l)):0,g=u("drink")?d:0,f=g*(.5-.5*Math.cos(6*Math.PI*l)),_=u("bite")?h(.18,.43,1):0,m=u("bite")?h(0,.17,.39):0,v=u("call")?d:0,x=u("lay")?d:0,y=u("fall")?at(l,.08,.65):0,S=u("hurt")?h(0,.22,1):0,M=u("jump")?rt((l-.16)/.65,0,1):0,C=4*M*(1-M),U=u("jump")?h(0,.12,.24)+h(.72,.84,1):0,N=p*.75+f*.45+v+(u("bite")?h(0,.25,.48):0);if(n.prop){n.prop.visible=l<.94;let w=n.bill?-.83:-.54;if(u("eat")){let D=at(l,0,.25);n.prop.position.set(0,-.36-.44*(1-D)-.05*p,w-.34*(1-D)),n.prop.scale.setScalar(.61*(1-at(l,.21,.94)))}else{let D=l*5%1;n.prop.position.set(0,-.34-.48*(1-D),w),n.prop.scale.set(1,1.55,1).multiplyScalar(g*Math.sin(Math.PI*D))}(!c||l>=1)&&(n.prop.removeFromParent(),n.prop=null)}n.air=C,r.position.y=C*1.42+y*.44,r.position.z=.16*m-.46*_+.15*S,r.rotation.z=y*1.39,r.rotation.x=C*(M-.5)*.72,a.position.y-=.24*U+.28*x+.24*g+.12*p+.22*y,a.rotation.x=-.14*t-.32*g-.13*p-.19*_+.14*m+.12*v+.15*x+.24*S,a.scale.y=n.height*(1-.1*U-.09*x-.13*y+.04*C),s.rotation.x+=-.27*g+.11*f-.16*p+.22*v+.12*m,s.position.z=n.faceZ-.21*_-.08*v,o.scale.y=n.jawY*(1+(n.bill?.38:1.05)*N),o.position.y=n.jawBase-.065*N;for(let w of n.eyes)w.scale.y*=1-.96*y-.63*S;n.tail&&(n.tail.rotation.x-=x*.88+C*.3);for(let w of n.arms)w.rotation.x+=.67*C+.63*_+.42*p-.48*t+.45*v;for(let w of n.limbs){let D=.48*C+.33*y;w.rotation.x=D,w.userData.leg.morphTargetInfluences[1]+=.65*D,w.userData.foot.position.y+=.156*D}l>=1&&!u("fall")&&!n.preview&&(n.clip=null)}function Ef(n){let e=Ye(fi("egg",(t,i,r)=>[t*(1-.18*i),i,r*(1-.18*i)]),Tf(Sf(n.color),1));return e.scale.set(.32,.46,.32),e}var Zt=null,pn=null;function wf(){let{x:n,z:e}=b.player;return!Zt&&Math.hypot(n,e)<Ur?"lay":!At[b.planet].lava&&Kn(n,e,Tn)<1.25?"drink":""}function X0(){let n=wf();if(!n){pt("Drink at the pond or lay an egg at an empty nest.");return}n==="drink"&&(Se.rotation.y=Math.atan2(b.player.x-27,b.player.z+22)),mn(Se,n)}function j0(n,e){let t=Se.userData.clip;if(t&&!t.done&&t.elapsed>Ni[t.name]*.6&&(t.done=!0,t.name==="drink"&&(b.health=Math.min(Ui(),b.health+5),$n.burst(b.player.x,Se.position.y+.55,b.player.z,9367551,10,1,2),nn(420,.18,"sine",.04,0,270),pt("Fresh water \xB7 +5 health")),t.name==="lay"&&!Zt)){let c=Ef(b.genome),l=b.player.x+Math.sin(Se.rotation.y)*1.1,h=b.player.z+Math.cos(Se.rotation.y)*1.1;c.position.set(l,ze(l,h)+.46,h),lt.add(c),Zt={egg:c,age:0,genome:{...b.genome}},pt("Your egg will hatch in 12 seconds.")}if(!Zt)return;let{egg:i}=Zt;if(Zt.age+=n,Zt.baby){Zt.baby.userData.watch=b.player,gi(Zt.baby,e,0,1.6,!0);return}if(i.rotation.z=.25*Math.sin(Zt.age*17)*at(Zt.age,8,12),Zt.age<12)return;let{x:r,y:a,z:s}=i.position;lt.remove(i);let o=Zt.baby=Fi({...Zt.genome,stride:.78,spine:Zt.genome.spine*.86},{scale:.38,juvenile:!0});o.position.set(r,a-.46,s),lt.add(o),mn(o,"jump"),$n.burst(r,a,s,16773045,20,2,2),pt("Hatched! Your little Oddkin lives at the nest."),nn(660,.22,"sine",.035,0,280)}function q0(n,e,t,i,r){let a=n.userData,s=n.rotation.y,o=1-Math.exp(-9*e),c=e?ar(a.prevYaw??s,s)/e:0;a.prevYaw=s,a.bank=Ht(a.bank,rt(c*.14,-1,1)*i,o),a.drive=Ht(a.drive,i,1-Math.exp(-4*e));let l=i-a.drive,h=a.clip?.name==="bite"&&a.clip.elapsed<Ni.bite;a.fear=Ht(a.fear,+(a.mood==="flee"),o),a.focus=Ht(a.focus,Number(a.mood==="chase"||h),o),a.interest=Ht(a.interest,Number(a.mood==="listen"||a.mood==="approach"||a.juvenile),o);let{fear:u,focus:d,interest:p,bank:g}=a,f=.22*Math.sin(1.3*t)+.11*Math.sin(3.7*t);if(a.pointer)f=-a.pointer.x;else if(a.watch){let m=a.watch.x-n.position.x,v=a.watch.z-n.position.z;if(m*m+v*v<144){let x=ar(s,Math.atan2(-m,-v));Math.abs(x)<2.35&&(f=rt(x,-1,1))}}a.look=Ht(a.look,f,1-Math.exp(-13*e)),a.face.rotation.y=.24*a.look,a.face.rotation.z+=.16*p*Math.sin(t*1.7)-.065*g,a.face.rotation.x+=.11*p-.14*a.hungry-.09*d,a.torso.rotation.z+=.125*g,a.torso.position.x=-.07*g,a.torso.position.y-=.065*d+.055*a.hungry;let _=Math.min(1,Math.abs((t+1.1)%4.37-.115)/.105);for(let m of a.eyes){let{side:v,gaze:x,dot:y}=m.userData;x.rotation.y=.36*a.look,x.rotation.x=.3*(a.pointer?.y??0)+.09*p-.11*a.hungry+.035*Math.sin(t*2),m.rotation.z=v*.27*d,m.scale.y=m.scale.x*(.07+.93*_)*(1+.13*u-.32*d-.22*a.hungry),y.scale.y=a.pupilY*(1+.12*u+.06*p-.15*d)}for(let m of a.ears){let{side:v,base:x}=m.userData,y=Math.pow(Math.max(0,Math.sin(t*1.8+v)),18)*Math.sin(t*23);m.rotation.z=x-v*(.43*u+.21*d+.14*a.hungry-.13*p)+.12*g,m.rotation.x=.08*Math.sin(t*2.6)+i*.19*Math.sin(r-.5)+.25*y+.28*l}for(let m of a.feelers)m.rotation.x=-.5+.18*Math.sin(t*3+m.position.x)+.24*i*Math.sin(r-.8)+.38*l,m.rotation.z=-Math.sign(m.position.x)*.4+.24*g;return l}function gi(n,e,t,i=0,r=!1){let a=n.userData,s=e+i,o=rt(e-(a.lastTime??e),0,.08);a.lastTime=e;let c=at(t,1,1.6);t=Math.min(t,1.22),a.cycle=(a.cycle+o*(7+t*5+3*c)*(a.hop?.55:1))%Be;let l=a.cycle+i,h=.12*c*Math.sin(l)**2+(a.hop?.28*Math.max(0,Math.sin(l)):.055*Math.sin(l)**2)*t,u=Math.sin(s*(a.juvenile?3.4:2.1));a.torso.position.y=a.lift+h+u*.022,a.torso.rotation.z=Math.sin(l)*.035*t,a.torso.rotation.y=Math.cos(l)*.058*t,a.body.scale.y=a.restY*(1+.017*u),a.face.rotation.z=.026*Math.sin(s*1.7)-a.torso.rotation.z*.6,a.face.rotation.x=.026*Math.sin(l-.4)*t;let d=q0(n,o,s,t,l);if(a.body.scale.x=a.restX*(1+.014*u+.019*t*Math.cos(2*l)+.026*Math.abs(d)),a.tail){a.tail.rotation.y=-.35*a.bank+.24*Math.sin(s*3.1)-.32*t*Math.sin(l-.8),a.tail.rotation.x=.1*Math.sin(s*2.4)+.3*a.fear-.18*a.interest+.26*d;let m=.55*Math.sin(s*3.1-1.35)-.42*t*Math.sin(l-2),{trunk:v,fan:x}=a.tail.userData;v.morphTargetInfluences[0]=m,x&&(x.position.x=.32*m,x.rotation.z=-.32*m+.12*Math.sin(s*4.1-l))}let p=n.rotation.y,g=Math.sin(p),f=Math.cos(p),_=n.scale.x;for(let m of a.limbs){let{phase:v,foot:x,leg:y}=m.userData,S=l+v,M=Math.max(0,Math.sin(S)),C=Math.cos(S)*t*(a.hop?.52:1);x.position.z=-.14+.48*C;let U=0;if(r){let F=m.position.x+m.scale.x*x.position.x,H=m.position.z+x.position.z,k=n.position.x+_*(f*F+g*H),V=n.position.z+_*(f*H-g*F);U=(ze(k,V)-n.position.y)/_}let N=U+(a.hop?h:.205*M*t)-h*.55,w=rt(N/m.scale.y,-.23,.29),D=rt(N-w*m.scale.y,-.12,.12);m.position.y=1.08*m.scale.y+h*.55+D,y.morphTargetInfluences[0]=C,y.morphTargetInfluences[1]=w/.24,x.position.y=-.98+w,x.rotation.x=-.24*M*t*Math.cos(S)}for(let m of a.arms)m.rotation.x=Math.cos(l+m.userData.phase)*.4*t+Math.sin(s*1.6)*.06;W0(a,o,c,l),a.torso.rotation.x-=.13*d,a.torso.scale.x=1+.075*(a.clip?.name==="jump"?Math.max(0,1-a.torso.scale.y/a.height)*10:0)}var hf=["Moss","Nib","Brum","Zig","Tuff","Glim","Snor","Plum","Vex","Wob","Quill","Fen"],uf=["whisk","ble","snout","kin","aroo","hopper","munch","ling","beak","tail","fang","drift"];function Y0(n){let e=At[n],t=Dn(1300+n*977),i=[];for(let r=0;r<6;r++){let a=r===0?"curious":r===1?"timid":r===5||t()<e.predators?"predator":fn(t,["curious","timid","territorial"]),s=a==="predator"?2:a==="timid"?0:Math.floor(t()*2),o={diet:s,body:a==="territorial"?2:Math.floor(t()*3),mouth:s===2?2:s===0?0:1,legs:a==="timid"?1+Math.floor(t()*2):Math.floor(t()*3),arms:t()<.3?1:0,tail:r%4,head:(r+n)%4,coat:[6,8,1,7,3,2][r],eyes:a==="predator"?2:a==="timid"?1:0,legPairs:t()<.25?2:1,spine:.8+t()*.7,width:.8+t()*.45,color:fn(t,R0),faceX:(t()-.5)*20,faceY:(t()-.5)*16},c=hf[(r*7+n*3+Math.floor(t()*3))%hf.length]+uf[(r*5+n)%uf.length];i.push({id:r,name:c,genome:o,temper:a,size:a==="predator"?.95+t()*.3:a==="territorial"?.85+t()*.2:.55+t()*.3,hp:{curious:7,timid:6,territorial:13,predator:16}[a],attack:{curious:3,timid:0,territorial:7,predator:10}[a],speed:{curious:3,timid:5.2,territorial:3.6,predator:4.6}[a],herds:a==="predator"?2:3,herdSize:a==="predator"?[1,2]:[2,4]})}return i}function Z0(n){let e=n.genome;return`A ${Ln.diet[e.diet][0].toLowerCase()} with ${Ln.body[e.body][0].toLowerCase()} build and ${Ln.legs[e.legs][0].toLowerCase()} legs. ${rr.legs[e.legs]}`}function J0(){G0(),W("#planet-list").innerHTML=At.map((n,e)=>`
    <button class="planet-option" role="radio" aria-checked="${e===0}" data-i="${e}">
      <i class="planet-orb" aria-hidden="true" style="--land:${n.color};--sea:#${n.ground.toString(16).padStart(6,"0")}"></i>
      <span><strong>${n.name.toUpperCase()}</strong><small>${n.biome} \xB7 <span class="danger-pips" aria-label="Danger ${n.danger} of 3">${"\u25B2".repeat(n.danger)}</span></small><span class="blurb">${n.blurb}</span></span>
      <b>0${e+1}</b>
    </button>`).join(""),dt(".planet-option").forEach(n=>n.addEventListener("click",()=>Af(+n.dataset.i)));for(let n of["diet","body","mouth","legs"])W(`#${n}-options`).innerHTML=Ln[n].map((e,t)=>`<button class="trait-btn" data-type="${n}" data-i="${t}"><span aria-hidden="true">${e[1]}</span>${e[0]}<small>${e[2]?`${e[2]} genes`:"FREE"}</small></button>`).join("");W("#color-options").innerHTML=Ls.map((n,e)=>`<button class="swatch" data-i="${e}" style="background:${n}" aria-label="Color ${e+1}"></button>`).join(""),dt(".trait-btn").forEach(n=>n.addEventListener("click",()=>K0(n.dataset.type,+n.dataset.i))),dt(".swatch").forEach(n=>n.addEventListener("click",()=>{b.genome.color=Ls[+n.dataset.i],Jn()})),dt("[data-head]").forEach(n=>n.onclick=()=>{b.genome.head=+n.dataset.head,Jn()}),W("#jump-btn").onclick=()=>Di("jump"),W("#context-btn").onclick=()=>Di("context"),W("#motion-preview").onchange=n=>Dl(n.target.value),W("#walk-test").onclick=()=>Dl(J.action?"":"walk"),W("#reset-view").onclick=Lu,W("#undo-build").onclick=()=>{let n=Ia.pop();n&&(Object.assign(b.genome,n.genome),W("#creature-name").value=n.name,Jn())},W(".creator-panel").addEventListener("click",n=>{n.target.closest(".trait-btn,.swatch,[data-counter],[data-head],[data-feature],#randomize-btn")&&Ll()},!0),dt(".sculpt-row input").forEach(n=>n.addEventListener("change",()=>{Dr&&Ll(Dr),Dr=null})),W("#spine-slider").addEventListener("input",n=>{Dr||(Dr=Il()),b.genome.spine=+n.target.value/100,Jn()}),W("#width-slider").addEventListener("input",n=>{Dr||(Dr=Il()),b.genome.width=+n.target.value/100,Jn()}),dt("[data-counter]").forEach(n=>n.addEventListener("click",()=>$0(n.dataset.counter,+n.dataset.delta))),W("#randomize-btn").addEventListener("click",Q0),W("#choose-planet").addEventListener("click",()=>Rf("new")),W("#continue-btn").addEventListener("click",mv),W("#back-planets").addEventListener("click",()=>Xl("planet")),W("#begin-game").addEventListener("click",()=>b.creatorMode==="evolve"?fv():pv()),W("#pause-btn").addEventListener("click",()=>Ul(!0)),W("#resume-btn").addEventListener("click",()=>Ul(!1)),W("#restart-btn").addEventListener("click",mf),W("#evolve-btn").addEventListener("click",Fu),W("#keep-exploring").addEventListener("click",()=>{La(),W("#victory-growth").replaceChildren(),b.keepExploring=!0,W("#victory-modal").classList.add("hidden"),b.paused=!1,Br()}),W("#victory-new").addEventListener("click",mf),W("#mute-btn").addEventListener("click",$f),Qf(),tm(),Gs()}function Af(n){b.planet=n,W("#planet-screen").style.setProperty("--world",At[n].color),W("#planet-climate").textContent=["Rainforest \xB7 Abundant fruit","Calderas \xB7 Lava hazards","Twilight \xB7 Glowing streams","Dunes \xB7 Scarce water"][n],dt(".planet-option").forEach(e=>e.setAttribute("aria-checked",String(+e.dataset.i===n))),W("#selected-name").textContent=At[n].name.toUpperCase(),Hs(!1)}function K0(n,e){let t=b.genome[n];if(b.genome[n]=e,Fs()>Ua()){b.genome[n]=t,pt("That adaptation exceeds your gene budget","bad");return}Jn()}function $0(n,e){let[t,i]=n==="arms"?[0,2]:[1,3],r=b.genome[n];if(b.genome[n]=rt(r+e,t,i),Fs()>Ua()){b.genome[n]=r,pt("Not enough genes left for another limb set","bad");return}Jn()}function Q0(){let n=Math.random,e=b.genome;for(let i=0;i<40&&(Object.assign(e,{diet:Math.floor(n()*3),body:Math.floor(n()*3),mouth:Math.floor(n()*3),legs:Math.floor(n()*3),arms:Math.floor(n()*3),legPairs:1+Math.floor(n()*3),spine:.7+n(),width:.7+n()*.75,tail:Math.floor(n()*4),eyes:Math.floor(n()*3),coat:Math.floor(n()*9),height:.85+n()*.4,head:Math.floor(n()*4),color:fn(n,Ls),faceX:(n()-.5)*30,faceY:(n()-.5)*24}),!(Fs()<=Ua()));i++);for(;Fs()>Ua();)e.arms?e.arms--:e.legPairs>1?e.legPairs--:e.body=0;let t=["Pip","Ziggle","Mox","Tuft","Bramble","Quibble","Nox","Jinx","Puddle","Snorkel","Wisp","Gumbo"];b.creatorMode==="new"&&(W("#creature-name").value=fn(n,t)),Jn()}var Ia=[],Dr=null,Il=()=>({genome:{...b.genome},name:W("#creature-name").value});function Ll(n=Il()){Ia.push(n),Ia.length>40&&Ia.shift(),W("#undo-build").disabled=!1}function Cf(){J.fixed=!1,W("#view-angle").value="free"}function Lu(){Cf(),Object.assign(J,wa,{zoomTarget:wa.zoom})}function Jn(){Gs(),Os(),jl()}function Gs(){let n=b.genome,e=Ua(),t=Fs();W("#undo-build").disabled=!Ia.length,dt("[data-head]").forEach(a=>a.setAttribute("aria-pressed",String(+a.dataset.head===n.head)));for(let a of["height","reach","stride"])W("#"+a+"-slider").value=Math.round(n[a]*100);W("#reach-slider").disabled=!n.arms,dt("[data-feature]").forEach(a=>a.setAttribute("aria-pressed",String(n[a.dataset.feature]===+a.dataset.i))),W("#budget-value").textContent=e-t,W("#gene-meter").max=e,W("#gene-meter").value=e-t;for(let a of dt(".shelf-scroll input[type=range]")){let s=a.parentElement.querySelector("output");s||(s=document.createElement("output"),s.setAttribute("for",a.id),a.after(s)),s.textContent=a.value+"%"}W(".budget").classList.toggle("low",e-t<15),dt(".trait-btn").forEach(a=>{let s=a.dataset.type,o=+a.dataset.i,c=t-Ln[s][n[s]][2]+Ln[s][o][2]<=e;a.classList.toggle("selected",o===n[s]),a.setAttribute("aria-pressed",String(o===n[s])),a.disabled=!c,a.title=rr[s][o]}),dt(".swatch").forEach(a=>a.classList.toggle("selected",Ls[+a.dataset.i]===n.color)),dt("[data-counter]").forEach(a=>{let s=a.dataset.counter,o=+a.dataset.delta,[c,l]=s==="arms"?[0,2]:[1,3],h=rt(n[s]+o,c,l);a.disabled=h===n[s]||t+(s==="arms"?10:12)*(h-n[s])>e}),W("#arms-count").textContent=n.arms,W("#leg-pairs-count").textContent=n.legPairs,W("#spine-slider").value=Math.round(n.spine*100),W("#width-slider").value=Math.round(n.width*100);let i=ks();W("#stats").innerHTML=Object.entries(i).map(([a,s])=>`<div class="stat"><span>${a.toUpperCase()}</span><div><i style="width:${Math.min(s,12)/12*100}%"></i></div><b>${s}</b></div>`).join("");let r=W('[data-page][aria-pressed="true"]').dataset.page;W("#anatomy-note").textContent={shape:rr.body[n.body]+" Tap a part or drag it onto the stage.",face:rr.mouth[n.mouth]+" "+rr.diet[n.diet],move:rr.legs[n.legs]+" Try Walk to see the gait.",paint:"Choose a color and a coat. Both travel with you into the wild."}[r]}function Rf(n){Ia.length=0,Dr=null,Lu(),Dl(""),b.creatorMode=n;let e=n==="evolve";W("#creator-heading").textContent=e?"Reshape":"Birth Pool",W('[data-page="shape"]').click(),J.iconsReady||(k0(),J.iconsReady=!0),W("#back-planets").classList.toggle("hidden",e),W("#creature-name").disabled=e,W("#begin-game").innerHTML=e?"RETURN <b>\u2192</b>":"HATCH <b>\u2192</b>",e||(b.tier=0,b.adapt=Gl()),Gs(),Os(),Xl("creator")}function Xl(n){b.screen=n,dt(".screen").forEach(e=>e.classList.remove("active")),W(`#${n}-screen`).classList.add("active"),Se&&(Se.visible=n!=="creator"),n==="planet"&&tm()}var vt=W("#preview"),wa={yaw:Math.PI+.35,pitch:.08,zoom:7},J={renderer:null,scene:null,camera:null,creature:null,yaw:wa.yaw,pitch:wa.pitch,zoom:wa.zoom,zoomTarget:wa.zoom,drag:!1,mode:"rotate",last:{x:0,y:0}},df=new Ms,Eu=new le;function ev(){J.renderer=new Rs({antialias:!0,alpha:!0}),J.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)),J.renderer.shadowMap.enabled=!0,J.renderer.outputColorSpace=$t,J.renderer.toneMapping=va,J.renderer.toneMappingExposure=1.15,vt.appendChild(J.renderer.domElement),J.scene=new Yi,J.camera=new jt(34,1,.1,30),J.scene.add(new er(16775135,2376764,3));let n=new Xn(16773065,4);n.position.set(-4,7,-4),n.castShadow=!0,n.shadow.radius=2.4,n.shadow.normalBias=.018,J.scene.add(n);let e=new Xn(8650711,2);e.position.set(5,3,4),J.scene.add(e);let t=Ye(new Bt(2.25,2.5,.28,48),je(2444612,.72));t.position.y=-.15,J.scene.add(t);let i=Ye(new Bt(2.21,2.24,.06,64),je(9746586));i.position.y=-.015,J.scene.add(i);let r=new Uint8Array(4096*4);for(let l=0;l<4096;l++){let h=Math.hypot(l%64-31.5,Math.floor(l/64)-31.5)/32;r.set([10,30,26,Math.round(208*Math.max(0,1-h*h)**3)],4*l)}let a=new Hn(r,64,64);a.magFilter=Tt,a.needsUpdate=!0,J.contact=new Et(new Wn(1,1),new Yt({map:a,transparent:!0,depthWrite:!1})),J.contact.rotation.x=-Math.PI/2,J.contact.position.y=.022,J.scene.add(J.contact);for(let l of[1.91,2.13]){let h=Ye(new Mr(l,.022,6,72),je(16310169));h.rotation.x=Math.PI/2,h.position.y=.02,J.scene.add(h)}Os();let s=()=>df.intersectObject(J.creature,!0).some(l=>l.object.userData.editPart==="face"),o=l=>{let h=vt.getBoundingClientRect();Eu.set((l.clientX-h.left)/h.width*2-1,-((l.clientY-h.top)/h.height*2-1)),df.setFromCamera(Eu,J.camera)},c=()=>{J.faceEdited=!1,J.drag=!1,J.mode="rotate",delete vt.dataset.mode,vt.classList.remove("dragging")};vt.addEventListener("pointerdown",l=>{o(l),J.mode=J.sculpt?"sculpt":s()?"face":"rotate",J.drag=!0,J.last={x:l.clientX,y:l.clientY},vt.dataset.mode=J.mode,vt.classList.add("dragging"),vt.setPointerCapture(l.pointerId)}),vt.addEventListener("pointerleave",()=>{J.tracking=!1}),vt.addEventListener("pointermove",l=>{if(J.tracking=l.pointerType==="mouse",!J.drag){o(l),vt.dataset.hover=s()?"face":"body";return}let h=l.clientX-J.last.x,u=l.clientY-J.last.y;if(J.mode==="sculpt"){J.faceEdited||(Ll(),J.faceEdited=!0);let d=b.genome;d.width=rt(d.width+h*.005,.7,1.45),d.height=rt(d.height-u*.005,.8,1.35),Jn()}else if(J.mode==="face"){J.faceEdited||(Ll(),J.faceEdited=!0);let d=Math.cos(J.yaw)<0?1:-1;b.genome.faceX=rt(b.genome.faceX-h*.55*d,-30,30),b.genome.faceY=rt(b.genome.faceY+u*.45,-24,24),Os(),jl()}else Cf(),J.yaw+=h*.009,J.pitch=rt(J.pitch+u*.006,-.35,.45);J.last={x:l.clientX,y:l.clientY}}),vt.addEventListener("pointerleave",()=>delete vt.dataset.hover),vt.addEventListener("pointerup",l=>{c(),vt.hasPointerCapture(l.pointerId)&&vt.releasePointerCapture(l.pointerId)}),vt.addEventListener("pointercancel",c),vt.addEventListener("wheel",l=>{let h=l.deltaMode===1?16:l.deltaMode===2?vt.clientHeight:1;J.zoomTarget=rt(J.zoomTarget+rt(l.deltaY*h,-100,100)*.0035,5.6,9),l.preventDefault()},{passive:!1}),vt.addEventListener("dblclick",Lu)}function Dl(n){J.action=n,W("#motion-preview").value=n,W("#walk-test").setAttribute("aria-pressed",String(!!n)),W("#walk-test").textContent=n?"Stop":"Walk",J.creature&&(J.creature.userData.clip=null,Ni[n]&&mn(J.creature,n),J.egg&&J.scene.remove(J.egg),J.egg=null,n==="lay"&&(J.egg=Ef(b.genome),J.egg.visible=!1,J.scene.add(J.egg)))}function Os(){if(!J.scene)return;J.creature&&J.scene.remove(J.creature);let n=1.15*(b.creatorMode==="evolve"?1+b.tier*.03:1);J.creature=Fi(b.genome,{scale:n,mut:Wl(b.adapt)}),J.creature.position.y=.05,J.creature.userData.preview=!0,J.scene.add(J.creature),Dl(J.action||"")}function tv(n){if(!J.renderer||b.screen!=="creator")return;let e=vt.getBoundingClientRect(),t=Math.max(1,e.width),i=Math.max(1,e.height),r=J.renderer.getPixelRatio();if((J.renderer.domElement.width!==Math.floor(t*r)||J.renderer.domElement.height!==Math.floor(i*r))&&(J.renderer.setSize(t,i,!1),J.camera.aspect=t/i,J.camera.updateProjectionMatrix()),J.zoom=Ht(J.zoom,J.zoomTarget,.16),J.creature){J.creature.rotation.y=J.yaw+(J.drag||J.fixed?0:Math.sin(n*.35)*.08);let c=J.creature.userData.torso.position.y-J.creature.userData.lift;J.contact.rotation.z=J.creature.rotation.y,J.contact.scale.set(Math.min(4.3,2.2+b.genome.width),Math.min(4.3,2+b.genome.spine),1),J.contact.material.opacity=rt(.86-c-(J.creature.userData.air||0)*.45,.23,.92);let l=J.creature.userData;l.pointer=J.tracking&&!J.drag&&Math.cos(J.yaw)<-.25?Eu:null,Ni[J.action]&&(!l.clip||l.clip.elapsed>Ni[J.action]+.55)&&mn(J.creature,J.action),gi(J.creature,n,J.action==="run"?1.7:J.action==="walk"?1:0),J.egg&&(J.egg.visible=(l.clip?.elapsed||0)>Ni.lay*.6,J.egg.position.set(1.28,.49,.5))}let a=(J.action==="jump"?2.32:1.6)+(b.genome.height-1)*1.15+(b.genome.head?.28:0)+b.tier*.08+(b.genome.stride-1)*.55+b.adapt.fleet*.07,s=J.zoom*Math.max(a*.65,1.12*i/t)*(J.action==="jump"?1.12:1),o=rt(.1+J.pitch,.05,1.1);J.camera.position.set(0,a+s*Math.sin(o),s*Math.cos(o)),J.camera.lookAt(0,a,0),J.renderer.render(J.scene,J.camera)}function Pf(){if(!J.renderer)return;let n={yaw:J.yaw,pitch:J.pitch};Os(),J.renderer.setSize(160,160,!1),J.camera.aspect=1,J.camera.updateProjectionMatrix(),J.creature.rotation.set(0,Math.PI+.45,0),J.camera.position.set(0,2.2,5.6),J.camera.lookAt(0,1.5,0),J.renderer.render(J.scene,J.camera);try{W("#portrait").src=J.renderer.domElement.toDataURL("image/png")}catch{}J.renderer.domElement.width=0,Object.assign(J,n)}var on=W("#game"),En;try{En=new Rs({canvas:on,antialias:!0,powerPreference:"high-performance"})}catch{throw W("#webgl-error").classList.remove("hidden"),new Error("WebGL unavailable")}En.setPixelRatio(Math.min(devicePixelRatio,1.75));En.shadowMap.enabled=!0;En.shadowMap.type=Sr;En.outputColorSpace=$t;En.toneMapping=va;En.toneMappingExposure=1.05;var gn=new Yi,Pt=new jt(58,innerWidth/innerHeight,.1,500),lt=new Rt;gn.add(lt);var We={hemi:null,sun:null,day:1,lastDay:1},If=!1,Se=null,Or=[],za=[],ir=null,dn={},Me={velocity:new R,yaw:Math.PI,pitch:.38,distance:10.5,dragging:!1,lastX:0,lastY:0,lunge:0,attackCd:0},pf=(()=>{let n=Dn(42),e=[];for(let a=0;a<700;a++){let s=n()*Be,o=n()*.9+.08,c=260;e.push(Math.cos(s)*Math.cos(o*Math.PI/2)*c,Math.sin(o*Math.PI/2)*c,Math.sin(s)*Math.cos(o*Math.PI/2)*c)}let t=new ht;t.setAttribute("position",new Le(e,3));let i=new ha({color:16777215,size:1.6,sizeAttenuation:!1,transparent:!0,opacity:0,fog:!1,depthWrite:!1}),r=new ss(t,i);return gn.add(r),r})(),$n=(()=>{let e=new oi(new Pi(.09,0),new Yt({color:16777215}),220);e.frustumCulled=!1,e.instanceMatrix.setUsage(ba);let t=Array.from({length:220},()=>({life:0,max:1,pos:new R,vel:new R,size:1}));for(let r=0;r<220;r++)e.setMatrixAt(r,Ke(0,-999,0,0,0,0,0)),e.setColorAt(r,Su.set(16777215));gn.add(e);let i=0;return{burst(r,a,s,o,c=14,l=3,h=3){for(let u=0;u<c;u++){let d=t[i];d.life=d.max=.6+Math.random()*.5,d.pos.set(r,a,s),d.vel.set((Math.random()-.5)*l,Math.random()*h+1,(Math.random()-.5)*l),d.size=.7+Math.random()*1.1,e.setColorAt(i,Su.set(o)),i=(i+1)%220}e.instanceColor.needsUpdate=!0},update(r){for(let a=0;a<220;a++){let s=t[a];if(s.life<=0)continue;s.life-=r,s.vel.y-=7*r,s.pos.addScaledVector(s.vel,r);let o=Math.max(0,s.life/s.max)*s.size;e.setMatrixAt(a,s.life>0?Ke(s.pos.x,s.pos.y,s.pos.z,0,0,0,o):Ke(0,-999,0,0,0,0,0))}e.instanceMatrix.needsUpdate=!0}}})();function nv(){for(We.sun?.shadow.dispose(),We.drawLighting=null,Nu=null,Zt=null,pn=null,Me.lunge=Me.attackCd=0,lt.traverse(n=>{n.userData.dispose&&(n.dispose?.(),n.userData.ownGeometry&&n.geometry.dispose(),n.userData.ownMaterial&&n.material.dispose())});lt.children.length;)lt.remove(lt.children[0]);Or=[],za=[],b.entities=[],Se=null}function ff(n,e,t,i,r){let a=.7+t()*1.2,s=t()*Be,o=ze(i,r),c=Ke(i,o,r,0,s,0,a),l=(u,d,p,g,f,_=!0)=>n.add(u,d,p,c.clone().multiply(g),f,_),h=()=>new ye(fn(t,e.leaf)).offsetHSL((t()-.5)*.03,0,(t()-.5)*.08).getHex();if(e.tree==="round"){for(let d=0;d<5;d++){let p=s+d*Be/5,g=Math.cos(p)*a*.65,f=Math.sin(p)*a*.65,_=ze(i+2*g,r+2*f)-o;n.add("roots",Pe("root",()=>new Vn(1)),je(16777215),Ke(i+g,o+.09+_*.5,r+f,0,-p,Math.atan2(_-.24,1.3*a),.91*a,.18*a,.16*a),e.trunk,!1)}l("trunk",Pe("trunk",()=>new Bt(.2,.42,2.8,7)),je(16777215,.9,0,{flat:!0}),Ke(0,1.4,0,0,0,(t()-.5)*.12),e.trunk);let u=3+Math.floor(t()*3);for(let d=0;d<u;d++){let p=d/u*Be+t(),g=.9+t()*.5;l("crown",Pe("crown",()=>new Pi(1,0)),je(16777215,.88,0,{flat:!0}),Ke(Math.cos(p)*.65,3+t()*.7,Math.sin(p)*.55,t(),t(),0,g*1.1,g*.9,g),h())}}else if(e.tree==="spire"){l("trunk",Pe("trunk",()=>new Bt(.2,.42,2.8,7)),je(16777215,.9,0,{flat:!0}),Ke(0,1.4,0,0,0,(t()-.5)*.2),e.trunk);for(let u=0;u<2;u++)l("spire",Pe("spire",()=>new Mn(1,2.2,6)),je(16777215,.7,5904384,{flat:!0,glow:.5}),Ke((t()-.5)*.3,2.9+u*1.1,0,0,t(),0,1-u*.3),h())}else if(e.tree==="mushroom")l("stalk",Pe("stalk-m",()=>new Bt(.22,.34,2.4,8)),je(16777215,.6,2241365,{glow:.4}),Ke(0,1.2,0,0,0,(t()-.5)*.2),e.trunk),l("cap",Pe("cap",()=>new zt(1.4,14,8,0,Be,0,Math.PI/2)),je(16777215,.45,1735270,{flat:!0,glow:.9}),Ke(0,2.3,0,0,0,0,1,.6+t()*.3,1),h());else{let u=h();l("cactus",Pe("cactus",()=>new Ri(.34,2.1,6,10)),je(16777215,.8,0,{flat:!0}),Ke(0,1.4,0),u);for(let d of[-1,1]){if(t()<.3)continue;let p=1.1+t()*.8;l("cactus-arm",Pe("cactus-arm",()=>new Ri(.2,.7,6,8)),je(16777215,.8,0,{flat:!0}),Ke(d*.6,p+.35,0),u),l("cactus-arm",Pe("cactus-arm",()=>new Ri(.2,.7,6,8)),je(16777215,.8,0,{flat:!0}),Ke(d*.35,p,0,0,0,Math.PI/2,.8),u)}}a>.9&&Or.push({x:i,z:r,top:o+4.4*a,r:(e.tree==="cactus"?.6:1.1)*a})}function Lf(){if(!_t.muted)try{let n=_t.ctx||(_t.ctx=new(window.AudioContext||window.webkitAudioContext));if(n.resume().catch(()=>{}),_t.wind)return;let e=n.createBuffer(1,n.sampleRate*4,n.sampleRate),t=e.getChannelData(0);for(let s=0;s<t.length;s++)t[s]=Math.random()*2-1;let i=n.createBufferSource(),r=n.createBiquadFilter(),a=n.createGain();i.buffer=e,i.loop=!0,r.type="bandpass",r.Q.value=.65,a.gain.value=0,i.connect(r).connect(a).connect(n.destination),i.start(),_t.wind={filter:r,gain:a}}catch{}}function Du(){_t.wind&&_t.wind.gain.gain.setTargetAtTime(0,_t.ctx.currentTime,.04)}document.addEventListener("visibilitychange",Du);var Df,Nu,Lr;function Nf(){if(Lr)return Lr;let n=64,e=new Uint8Array(n*n*4);for(let t=0;t<n*n;t++){let i=(t%n+.5)/32-1,r=(Math.floor(t/n)+.5)/32-1;e.set([255,255,255,255*Math.max(0,1-i*i-r*r)**3],4*t)}return Lr=new Hn(e,n,n),Lr.minFilter=Lr.magFilter=Tt,Lr.needsUpdate=!0,Lr}function iv(n){let e=n.attributes.color,t=n.attributes.position,{width:i,widthSegments:r}=n.parameters,a=i/r;for(let{x:s,z:o,r:c}of Or){let l=c+1.65,h=Math.round(s/a+r/2),u=Math.round(o/a+r/2),d=Math.ceil(l/a);for(let p=Math.max(0,u-d);p<=Math.min(r,u+d);p++)for(let g=Math.max(0,h-d);g<=Math.min(r,h+d);g++){let f=p*(r+1)+g,_=1-.38*(1-at(nt(t.getX(f),t.getZ(f),s,o),0,l));e.setXYZ(f,e.getX(f)*_,e.getY(f)*_,e.getZ(f)*_)}}e.needsUpdate=!0}function rv(n,e){let t=[];if(e.glow){for(let _ of n.children)if(!(!_.isInstancedMesh||_.name!=="lamp"))for(let m=0;m<_.count;m++){let v=_.instanceMatrix.array,x=m*16;t.push(new R(v[x+12],v[x+13],v[x+14]))}}function i(_,m){let v=new Yt({map:Nf(),transparent:!0,depthWrite:!1,fog:!1,blending:m?bs:Tr,color:m?16777215:1053474,toneMapped:!1,polygonOffset:!m,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),x=new oi(Pe("lightQuad",()=>new Wn(1,1)),v,_);return x.frustumCulled=!1,x.userData.dispose=x.userData.ownMaterial=!0,x.instanceMatrix.setUsage(ba),x.renderOrder=m?3:1,x.count=0,n.add(x),x}let r=i(128,!1),a=i(t.length+256,!0),s=new Fe,o=new R,c=new R,l=new R(0,0,1),h=new R,u=new Qt,d=new ye,p=new R;function g(_,m,v){if(a.count>=a.instanceMatrix.count)return;let x=_.distanceTo(Pt.position);if(x>46||x<.6)return;let y=m*(1-at(x,26,46));s.compose(_,Pt.quaternion,c.set(y,y,1)),a.setMatrixAt(a.count,s),a.setColorAt(a.count++,d.setHex(v))}function f(_){if(!_?.visible||_.position.distanceToSquared(Pt.position)>2116)return;let{x:m,z:v}=_.position,x=_.userData.air||0,y=_.scale.x*(1-.43*x);r.count<r.instanceMatrix.count&&(h.set(ze(m-.35,v)-ze(m+.35,v),.7,ze(m,v-.35)-ze(m,v+.35)).normalize(),u.setFromUnitVectors(l,h),o.set(m,ze(m,v)+.046,v),s.compose(o,u,c.set(3.35*y,3.35*y,1)),r.setMatrixAt(r.count++,s));for(let S of _.userData.feelers)g(S.children[0].getWorldPosition(p),1.1*y,15204208);for(let S of _.userData.ears){let M=S.children[1];M?.material.emissiveIntensity>1&&g(M.getWorldPosition(p),1.18*y,15204208)}}return()=>{r.count=a.count=0,f(Se),f(Zt?.baby);for(let _ of b.entities)_.type==="creature"&&(f(_.mesh),f(_.calf)),_.type==="bone"&&!_.taken&&_.mesh.visible&&g(_.mesh.position,3.1,16767600);for(let _ of t)g(_,2.6,5897447);r.material.opacity=.39+.13*We.day,a.material.opacity=.32-.18*We.day,r.instanceMatrix.needsUpdate=a.instanceMatrix.needsUpdate=!0,a.instanceColor&&(a.instanceColor.needsUpdate=!0)}}var Pl=new R,Cl=new ye(16749914),av=new ye(9681663),sv=new ye(10668031),Uf=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");function ov(n,e,t,i){let r=We.sun,a=We.hemi,s=(1-at(Math.abs(t),.02,.38))*i,o=s*(1-Math.cos(e*Be))*.5,c=1-rt(i,0,1),l=(b.clock+11)%43;We.flash=!Uf?.matches&&(n.lava||n.tree==="round")?at(l,0,.16)*(1-at(l,.16,.95)):0,We.golden=s,gn.fog.color.lerp(Cl,s*(n.glow?.15:.48)),gn.background.lerp(Cl,s*.16),a.color.set(n.glow?10399743:16774623).lerp(av,c),a.intensity=.97+1.11*i+.48*We.flash,r.color.set(16774364).lerp(Cl,s).lerp(sv,c),r.intensity=.83+2.45*i+.85*We.flash;let h=b.screen==="play"?b.player.x:0,u=b.screen==="play"?b.player.z:0;Pl.set(Math.cos(e*Be),.23+Math.abs(t)*1.27,.58).normalize(),r.target.position.set(h,0,u),r.position.copy(r.target.position).addScaledVector(Pl,72),We.fill.position.set(h-Pl.x*32,14,u-32),We.fill.intensity=(n.glow?.65:.28)+.28*c,We.fill.color.set(n.glow?6553585:n.lava?16740417:9554943).lerp(Cl,o)}function lv(n,e){let t={lightAxis:{value:Pl},golden:{value:0},stormFlash:{value:0},elapsed:{value:0},daylight:{value:1},horizon:{value:gn.fog.color},zenith:{value:gn.background},satellite:{value:new ye(e.glow?11705343:e.lava?16741688:e.tree==="cactus"?16770460:14613247)}},i=new sn({side:en,depthWrite:!1,uniforms:t,defines:{BIOME:At.indexOf(e)},vertexShader:`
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
      }`}),r=new Et(Pe("skyDome",()=>new zt(1,32,20)),i);return r.frustumCulled=!1,r.renderOrder=100,r.userData.dispose=r.userData.ownMaterial=!0,n.add(r),a=>{t.elapsed.value=a,t.daylight.value=We.day,t.golden.value=We.golden||0,t.stormFlash.value=We.flash||0}}function cv(n,e){let t=new Us,i=Dn(546+b.planet),r=e.tree==="cactus",a=Pe("column",()=>new Bt(.86,1,1,7)),s=Pe("slab",()=>new Ki(1)),o=je(16777215,.93,0,{flat:!0}),c=[];for(let d=0;d<7;d++){let p=d*Be/7-.3,g=99*Math.sin(p),f=99*Math.cos(p),_=Ke(g,0,f,0,p,0),m=(v,x,y,S,M)=>t.add(v,x,y,_.clone().multiply(S),M,!1);if(r)for(let v=0;v<=18;v++){let x=v*Math.PI/18;m("sandstone",s,o,Ke(15*Math.cos(x),22*Math.sin(x)-1,0,0,0,x,3.6+4*Math.abs(Math.cos(x)),5.4,6+i()*2),v%3?11952436:14387018)}else if(e.lava){let v=25+i()*24;m("caldera",Pe("caldera",()=>new Bt(.23,1,1,13)),o,Ke(0,v/2-6,0,0,0,0,24,v,24),3679793),m("vent",a,je(16743463,.8,16726789,{glow:2}),Ke(0,v-6,0,0,0,0,5.8,1.4,5.8),16777215);for(let x=0;x<22;x++){let y=6+i()*15;m("basalt",a,o,Ke(x*2-21,y*.5-5,-9+i()*7,0,0,0,2,y,2),e.rock)}}else if(e.glow)for(let v=0;v<6;v++){let x=12+i()*26,y=i()*25-12,S=i()*10;m("gills",a,o,Ke(y,x/2-4,S,0,0,0,1.7,x,1.7),9273534),m("canopy",s,je(16777215,.55,5589452,{glow:.7}),Ke(y,x-4,S,0,0,i()*.28,9,3.6,9),fn(i,e.leaf))}else{let v=18+i()*14;for(let x=-4;x<=4;x++){let y=v+Math.abs(x)*2;m("cliff",a,o,Ke(x*4,y/2-5,0,0,0,0,4,y,5),e.rock),m("moss",s,o,Ke(x*4,y-5,0,0,0,0,5,2,6),fn(i,e.leaf))}c.push({a:p,x:g,z:f,h:v})}}for(let d=0;d<105;d++){let p=i()*Be,g=10+i()*68,f=g*Math.sin(p),_=g*Math.cos(p);if(e.glow&&Math.abs(Pa(f,_))<3||Na.some(v=>Kn(f,_,v)<2))continue;let m=ze(f,_);if(e.glow)for(let v=0;v<5;v++){let x=.35+i()*1.3,y=f+i()*1.6,S=_+i()*1.6,M=ze(y,S);t.add("hypha",a,o,Ke(y,M+x/2,S,0,0,0,.07,x,.07),e.trunk,!1),t.add("lamp",s,je(16777215,.42,2207142,{glow:1.3}),Ke(y,M+x,S,0,0,.18,.41,.2,.41),fn(i,e.leaf),!1)}else if(!e.lava&&!r){let v=fn(i,e.leaf);for(let x=0;x<7;x++){let y=x*2.4,S=Ke(f,m,_,0,y,0),M=.8+i()*.85;for(let C=1;C<=6;C++){let U=C/6;t.add("fern",Pe("pinna",()=>new Vn(1)),o,S.clone().multiply(Ke(U*M,Math.sin(U*2.4)*M*.78,0,0,0,1.25-2*U,.24*M,.045,.42*(1.1-U))),v,!1)}}}}t.build(n);let l=new oi(Pe("weather",()=>new Vn(1)),new Yt({color:r?16764546:e.glow?9306111:e.lava?3680050:11859455,transparent:!0,opacity:r?.43:.65,depthWrite:!1}),c.length?c.length*48:288);l.frustumCulled=!1,l.userData.dispose=l.userData.ownMaterial=!0,n.add(l);let h=Array.from({length:l.count},()=>[i(),i(),i()]),u=new Fe;return d=>{for(let p=0;p<h.length;p++){let[g,f,_]=h[p];if(c.length){let{a:m,x:v,z:x,h:y}=c[p%c.length],S=(d*.67+f)%1,M=(g-.5)*6,C=5+2*S;u.makeScale(.85,3+_,.78).setPosition(v+M*Math.cos(m)-C*Math.sin(m),y-4-S*S*y,x-M*Math.sin(m)-C*Math.cos(m))}else if(r){let m=p%3*Be/3+d*.043,v=(f+d*.16)%1,x=d*4+g*Be+v*5,y=(.32+v*2.6)*(.6+_*.6),S=43*Math.sin(m)+y*Math.cos(x),M=43*Math.cos(m)+y*Math.sin(x);u.makeScale(.25,.09,.22).setPosition(S,ze(S,M)+v*9,M)}else{let m=(d*.094+_)%1,v=b.player.x+Pr.euclideanModulo(g*54+d*1.3-b.player.x,54)-27,x=b.player.z+Pr.euclideanModulo(f*54-b.player.z,54)-27,y=Math.sin(m*Math.PI)*(.04+.06*g);u.makeScale(y,y,y).setPosition(v,ze(v,x)+(e.lava?1-m:m)*14,x)}l.setMatrixAt(p,u)}l.instanceMatrix.needsUpdate=!0}}function hv(n,e,t,i){let r=Dn(173+b.planet),a=e.tree==="cactus",s=new Us;for(let x=0;x<64;x++){let y=x*Be/64,S=135+r()*24;s.add("ridge",Pe("ridge",()=>new Ki(1)),je(16777215,1,0,{flat:!0}),Ke(Math.cos(y)*S,-7,Math.sin(y)*S,.2,y,r()*.4,18+r()*14,14+r()*(e.lava?46:a?17:29),18),x%3?e.rock:e.ground,!1)}s.build(n);let o=i.instanceMatrix.array.slice(),c=new Float32Array(i.count*2),l=new Map,h=(x,y)=>x*256+y;for(let x=0;x<i.count;x++){let y=h(Math.floor(o[x*16+12]/3),Math.floor(o[x*16+14]/3));l.has(y)||l.set(y,[]),l.get(y).push(x)}function u(x,y){let S=Math.floor(x/3),M=Math.floor(y/3);for(let C=S-1;C<=S+1;C++)for(let U=M-1;U<=M+1;U++){let N=l.get(h(C,U));if(N)for(let w of N){let D=o[w*16+12]-x,F=o[w*16+14]-y,H=Math.hypot(D,F);if(H>=1.45)continue;let k=(1-H/1.45)*o[w*16+5]/Math.max(.12,H);c[2*w]=D*k,c[2*w+1]=F*k}}}i.instanceMatrix.setUsage(ba);let d=new oi(Pe("mote",()=>new Vn(1)),new Yt({color:e.lava?16755270:a?16768931:e.glow?e.accent:16774828,transparent:!0,opacity:.8,depthWrite:!1}),140);d.userData.dispose=d.userData.ownMaterial=!0,d.frustumCulled=!1;let p=Array.from({length:d.count},()=>[r()*40,r()*40,r(),r()*Be]);n.add(d);let g=[];if(!e.lava)for(let[x,y,S]of t)for(let M=0;M<4;M++){let C=new Et(Pe("ripple",()=>new yr(.975,1,48)),new Yt({color:14942207,transparent:!0,depthWrite:!1}));C.userData.dispose=C.userData.ownMaterial=!0,C.rotation.x=-Math.PI/2,C.position.set(x+Math.cos(M*3)*S*.3,Is(x,y)+.21,y+Math.sin(M*3)*S*.3),n.add(C),g.push(C)}let f=0,_=3,m=0,v=new Fe;return x=>{let y=b.screen==="play"&&!b.paused&&!document.hidden,S=y&&!_t.muted&&_t.wind;if(!S&&m&&(Du(),m=0),b.paused||document.hidden)return;f+=x;let M=.5+.3*Math.sin(f*.61)+.2*Math.cos(f*1.17);if(S&&f>=m){let D=_t.ctx.currentTime;if(S.filter.frequency.setTargetAtTime((e.lava?125:a?620:e.glow?340:460)*(.7+M),D,.18),S.gain.gain.setTargetAtTime(.028+M*.046,D,.18),m=f+.12,f>=_&&!e.lava){let F=We.day<.25,H=(F?3200:e.glow?900:1850)*(.85+r()*.3);nn(H,.13,"sine",.012,0,F?120:600),nn(H*1.18,.18,"sine",.009,.19,-350),_=f+(a?12:5)+r()*7}}let C=Math.exp(-5*x);for(let D=0;D<c.length;D++)c[D]*=C;if(y){u(b.player.x,b.player.z);for(let D of b.entities)D.type==="creature"&&!D.dead&&(u(D.x,D.z),D.calf&&u(D.calf.position.x,D.calf.position.z))}let U=i.instanceMatrix.array;for(let D=0;D<o.length;D+=16){let F=c[D/8]+(.09+.22*M)*Math.sin(f*2.3-o[D+12]*.45+o[D+14]*.22)*o[D+5];U[D+6]=o[D+6]+c[D/8+1],U[D+14]=o[D+14]+c[D/8+1]*.5,U[D+4]=o[D+4]+F,U[D+12]=o[D+12]+F*.5}i.instanceMatrix.needsUpdate=!0,g.forEach((D,F)=>{let H=(f*.29+F*.25)%1;D.scale.setScalar(.15+H*2.5),D.material.opacity=.45*Math.sin(Math.PI*H)});let N=y?b.player.x:0,w=y?b.player.z:0;for(let D=0;D<p.length;D++){let[F,H,k,V]=p[D],q=N+Pr.euclideanModulo(F+f*(a?3:.55)+Math.sin(V+f)-N,40)-20,Z=w+Pr.euclideanModulo(H+Math.cos(V+f*.7)-w,40)-20,se=(k+f*(e.lava?.24:.1))%1,me=ze(q,Z)+.24+(a?.7*k:e.lava?se*5:k*3+.22*Math.sin(f+V)),_e=rt((19-Math.hypot(q-N,Z-w))/5,0,1)*Math.sin(Math.PI*se)*(e.glow||e.lava?.06:a?.022:.05-.025*We.day);v.makeScale(_e*(a?4:1),_e,_e).setPosition(q,me,Z),d.setMatrixAt(D,v)}d.instanceMatrix.needsUpdate=!0}}function Hs(n=!0){nv(),If=n;let e=At[b.planet],t=Dn(800+b.planet*541);gn.background=new ye(e.sky),gn.fog=new ns(e.fog,.0095),We.hemi=new er(16774358,e.ground,2.2),We.sun=new Xn(16773314,3.2),We.sun.castShadow=!0,We.sun.shadow.mapSize.set(We.shadowSize||1024,We.shadowSize||1024),Object.assign(We.sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,far:160}),We.sun.shadow.bias=-28e-5,We.sun.shadow.normalBias=.024,We.sun.shadow.radius=2.65,We.fill=new Xn(9620223,.35),We.fill.target=We.sun.target,lt.add(We.fill),lt.add(We.hemi,We.sun,We.sun.target),Rl=e;let i=Na=e.lava?I0:[Tn],r=new Wn(190,190,220,220);r.rotateX(-Math.PI/2);let a=r.attributes.position,s=[],o=new ye(e.ground),c=o.clone().offsetHSL(.025,.03,.09),l=o.clone().offsetHSL(-.015,.02,-.08),h=new ye(2758162),u=new ye(e.ground).offsetHSL(0,-.05,.12);for(let w=0;w<a.count;w++){let D=a.getX(w),F=a.getZ(w);a.setY(w,ze(D,F));let H=Math.sin(D*.19)*Math.cos(F*.17)*.5+.5,k=l.clone().lerp(c,H*.7+.15);for(let[V,q,Z]of e.lava?i:[]){let se=nt(D,F,V,q);se<Z+5&&k.lerp(h,(1-at(se,Z,Z+5))*.85)}nt(D,F,0,0)<9&&k.lerp(u,(1-at(nt(D,F,0,0),4,9))*.6),s.push(k.r,k.g,k.b)}r.setAttribute("color",new Le(s,3)),r.computeVertexNormals();let d=Ye(r,new $i({map:L0(),vertexColors:!0,roughness:.95}),!1);d.userData.dispose=d.userData.ownGeometry=!0,lt.add(d);let p=lv(lt,e),g=cv(lt,e),f={value:0},_={value:1};d.material.onBeforeCompile=w=>{w.uniforms.flowTime=f,w.uniforms.sunWarmth=_,w.fragmentShader=`uniform float flowTime, sunWarmth;
`+w.fragmentShader.replace("#include <opaque_fragment>",`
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
      #include <opaque_fragment>`)},d.material.customProgramCacheKey=()=>e.name;let m=i.map(w=>D0(lt,e,w)).filter(Boolean);if(e.lava)for(let w of i){let[D,F,H]=w;za.push({x:D,z:F,r:H*1.21,pool:w})}ir=new Et(Pe("nest-ring",()=>new yr(Ur-.25,Ur,64)),new Yt({color:e.accent,transparent:!0,opacity:.35,depthWrite:!1})),ir.rotation.x=-Math.PI/2;let v=ir.geometry.attributes.position;for(let w=0;w<v.count;w++)v.setZ(w,ze(v.getX(w),-v.getY(w))+.09);v.needsUpdate=!0,ir.userData.dispose=ir.userData.ownMaterial=!0,lt.add(ir);let x=new Us,y=(w,D)=>(!e.glow||Math.abs(Pa(w,D))>2)&&nt(w,D,0,0)>8&&!i.some(([F,H,k])=>nt(w,D,F,H)<k+2),S=e.tree==="cactus"?70:130;for(let w=0;w<S;w++){let D=t()*Be,F=10+Math.sqrt(t())*78,H=Math.cos(D)*F,k=Math.sin(D)*F;y(H,k)&&ff(x,e,t,H,k)}for(let w=0;w<70;w++){let D=w/70*Be+t()*.05,F=Ra+4+t()*5;ff(x,e,t,Math.cos(D)*F,Math.sin(D)*F)}for(let w=0;w<55;w++){let D=t()*Be,F=9+Math.sqrt(t())*80,H=Math.cos(D)*F,k=Math.sin(D)*F;if(!y(H,k))continue;let V=.6+t()*1.6;x.add("rock",Pe("rock",()=>new Ki(1,0)),je(16777215,.9,0,{flat:!0}),Ke(H,ze(H,k)+V*.1,k,t(),t()*Be,t()*.3,V*1.15,V*(.45+t()*.45),V*.9),new ye(e.rock).offsetHSL(0,0,(t()-.5)*.08).getHex()),V>1.1&&Or.push({x:H,z:k,top:ze(H,k)+V,r:V*.95})}let M=je(16777215,.92,e.glow?e.accent:0,{glow:.35}),C=e.tree==="cactus"?1300:4200,U=new ye(e.tree==="cactus"?13218666:e.accent);for(let w=0;w<C;w++){let D=t()*Be,F=3+Math.sqrt(t())*84,H=Math.cos(D)*F,k=Math.sin(D)*F;if(e.glow&&Math.abs(Pa(H,k))<1.55||i.some(q=>Kn(H,k,q)<.35))continue;let V=.3+t()*.72;x.add("grass",Pe("grass",()=>new Mn(.07,1,4)),M,Ke(H,ze(H,k)+V*.45,k,(t()-.5)*.3,t()*Be,(t()-.5)*.3,.8,V,.5),U.clone().offsetHSL((t()-.5)*.04,0,(t()-.5)*.18).getHex(),!1)}for(let w=0;w<160;w++){let D=t()*Be,F=5+Math.sqrt(t())*80,H=Math.cos(D)*F,k=Math.sin(D)*F,V=ze(H,k),q=.7+t()*.8;e.glow&&Math.abs(Pa(H,k))<1.55||i.some(Z=>Kn(H,k,Z)<.35)||(x.add("stem",Pe("stem",()=>new Bt(.025,.035,.45,5)),je(5216589),Ke(H,V+.22*q,k,0,0,0,q),16777215,!1),x.add("bloom",Pe("bloom",()=>new Pi(.16,0)),je(16777215,.6,e.glow||e.lava?4473924:0,{flat:!0,glow:.8}),Ke(H,V+.5*q,k,t(),t(),0,q,q*.7,q),fn(t,e.flowers),!1))}N0(x,e),x.build(lt),iv(r),We.drawLighting=rv(lt,e);let N=hv(lt,e,i,lt.children.find(w=>w.geometry===bu.get("grass")));Df=w=>{if(N(w),!(b.paused||document.hidden)){f.value+=w,_.value=We.day,p(f.value),g(f.value);for(let D of m)D.value=f.value}},Nu=n?Iv(lt,e):null,n?dv():(Se=Fi(b.genome,{scale:2,mut:Wl(b.adapt)}),Se.position.set(0,ze(0,0),0),lt.add(Se))}function Bs(n,e,t,i=10){for(let r=0;r<30;r++){let a=n()*Be,s=e+Math.sqrt(n())*(t-e),o=Math.cos(a)*s,c=Math.sin(a)*s;if(!(nt(o,c,0,0)<i)&&!za.some(l=>nt(o,c,l.x,l.z)<l.r+2)&&!Or.some(l=>nt(o,c,l.x,l.z)<l.r+1))return{x:o,z:c}}return{x:e,z:0}}function Ff(n,e,t,i={}){let r=1+b.tier*.18,a=Fi(n.genome,{scale:n.size,cheapShadows:!0});a.position.set(e,ze(e,t),t),lt.add(a);let s={type:"creature",sp:n,x:e,z:t,angle:Math.random()*Be,hp:Math.round(n.hp*r),maxHp:Math.round(n.hp*r),nextRest:0,restUntil:0,mode:"wander",mesh:a,homeX:i.homeX??e,homeZ:i.homeZ??t,cd:0,callCd:0,cooldown:0,ally:!1,dead:!1,dying:0,provoked:0,stride:0,offset:Math.random()*10,pop:0};return b.entities.push(s),s}function Nl(n,e,t=16){let i=Bs(e,n.temper==="predator"?Math.max(28,t):t,78,n.temper==="predator"?24:12),r=n.herdSize[0]+Math.floor(e()*(n.herdSize[1]-n.herdSize[0]+1)),s=n.temper==="curious"||n.temper==="timid"?{leg:0,until:b.clock+5+Math.random()*8,bearing:Math.atan2(i.z,i.x)}:null;for(let o=0;o<r;o++){let c=Ff(n,i.x+(e()-.5)*5,i.z+(e()-.5)*5,{homeX:i.x,homeZ:i.z});c.herd=s,c.slot=o-(r-1)/2,s&&o===0&&r>=3&&(c.calf=Fi({...n.genome,stride:.8,spine:n.genome.spine*.85},{scale:n.size*.57,juvenile:!0,cheapShadows:!0}),c.calf.position.copy(c.mesh.position),lt.add(c.calf))}}function uv(){let n=new Rt,e=je(16773309,.45,5850898),t=Ye(Pe("bone-shaft",()=>new Bt(.14,.14,1.2,10)),e);t.rotation.z=Math.PI/2,n.add(t);for(let a of[-.64,.64])for(let s of[-.13,.13]){let o=Ye(Pe("bone-end",()=>new zt(.22,12,9)),e);o.position.set(a,0,s),n.add(o)}let i=Ye(Pe("bone-ring",()=>new Mr(.9,.035,8,30)),new Yt({color:15204208,transparent:!0,opacity:.7}),!1);i.rotation.x=Math.PI/2,i.position.y=-.28,n.add(i);let r=new Et(Pe("beam",()=>new Bt(.12,.12,14,6,1,!0)),new Yt({color:15204208,transparent:!0,opacity:.16,depthWrite:!1,fog:!1}));return r.position.y=7,r.visible=!1,n.add(r),n.userData.beam=r,n.scale.setScalar(1.2),n}function Of(n){let e=new Rt,t=At[b.planet];if(n==="plant"){let i=Ye(Pe("fruit",()=>new zt(.32,16,12)),t.glow?je(8052991,.4,1739424,{glow:.9}):je(14965606,.55));i.scale.y=.82;let r=Ye(Pe("fruit-leaf",()=>new zt(.18,10,7)),je(5217360),!1);r.scale.set(1.5,.25,.75),r.position.set(.12,.32,0),e.add(i,r)}else{let i=Ye(Pe("meat",()=>new Ri(.22,.55,8,12)),je(14252136,.62));i.rotation.z=Math.PI/2;let r=Ye(Pe("meat-bone",()=>new Bt(.07,.07,.95,7)),je(15916983),!1);r.rotation.z=Math.PI/2,e.add(i,r)}return e}function Nr(n,e,t,i){let r=n==="bone"?uv():Of(i);r.position.set(e,ze(e,t)+.5,t),lt.add(r);let a={type:n,kind:i,x:e,z:t,taken:!1,mesh:r,phase:Math.random()*Be,age:0};return b.entities.push(a),a}function dv(){let n=Dn(4200+b.planet*131+b.tier*17);b.species=Y0(b.planet),Me.velocity.set(0,0,0),Se=Fi(b.genome,{scale:Fa(),mut:Wl(b.adapt)}),Se.position.set(b.player.x,ze(b.player.x,b.player.z),b.player.z),lt.add(Se);for(let t of b.species)for(let i=0;i<t.herds;i++)Nl(t,n);for(let t=0;t<Math.min(b.tier,3);t++)Nl(b.species[5],n,30);Nr("bone",4,0);for(let t=0;t<20;t++){let i=Bs(n,8,78,6);Nr("bone",i.x,i.z)}let e=At[b.planet];for(let t=0;t<44;t++){let i=e.tree==="cactus"&&t<16?{x:27+Math.cos(t)*(10+n()*5),z:-22+Math.sin(t)*(10+n()*5)}:Bs(n,5,78,4);Nr("food",i.x,i.z,n()>.68?"meat":"plant")}}function jl(){if(!Se)return;let{x:n,z:e}=Se.position,t=Se.rotation.y;lt.remove(Se),Se=Fi(b.genome,{scale:If?Fa():2,mut:Wl(b.adapt)}),Se.position.set(n,ze(n,e),e),Se.rotation.y=t,Se.visible=b.screen!=="creator",lt.add(Se)}function Bf(){Object.assign(b,{tier:0,adapt:Gl(),bones:0,boneGoal:5,clock:Ns*.08,victory:!1,keepExploring:!1}),b.stats={friends:0,defeats:0,bones:0,time:0},b.journal=new Set,b.lineage=[zs()],b.player.x=b.player.z=0}function pv(){b.name=W("#creature-name").value.trim()||"Pip",Bf(),b.health=Ui(),b.hunger=100,Hs(!0),Uu(),pt(`Welcome to ${At[b.planet].name}, ${b.name}! Your first bone glows near the nest.`,"good"),Br()}function Uu(){Lf(),b.paused=!1,Pf(),Me.yaw=Math.PI,Pt.position.set(b.player.x,ze(b.player.x,b.player.z)+6,b.player.z-10),Xl("play"),Ba()}function fv(){let n=b.lineage.at(-1);JSON.stringify(n.genome)!==JSON.stringify(b.genome)&&(n.reshaped=!0),n.genome={...b.genome},b.health=Math.min(b.health,Ui()),jl(),Uu(),pt(`${b.name} returns, reshaped.`,"good"),Br()}function mv(){let n=em();if(n){Object.assign(b,{planet:n.planet,name:n.name,genome:{...kl(),...n.genome},tier:n.tier,adapt:{...Gl(),...n.adapt},bones:n.bones,boneGoal:n.boneGoal,health:n.health,hunger:n.hunger,clock:n.clock,stats:{...b.stats,observations:{},...n.stats},journal:new Set(n.journal),victory:!!n.victory,keepExploring:!!n.keepExploring}),b.player.x=b.player.z=0,b.lineage=Array.isArray(n.lineage)&&n.lineage.length?n.lineage:[zs()],W("#creature-name").value=b.name,b.creatorMode="new",Hs(!0);for(let e of n.allies||[]){let t=b.species[e];if(!t)continue;let i=Ff(t,(Math.random()-.5)*6,(Math.random()-.5)*6);jf(i,!0)}Uu(),pt(`Welcome back, ${b.name}. Day ${Math.floor(b.clock/Ns)+1} on ${At[b.planet].name}.`,"good")}}function mf(){La(),wv(),b.paused=!1,dt(".modal").forEach(n=>n.classList.add("hidden")),sr(!1),Bf(),b.genome=kl(),W("#creature-name").value="Pip",b.health=100,Hs(!1),Xl("planet"),Gs()}function Ul(n){It.active||b.screen==="play"&&(!W("#evolve-modal").classList.contains("hidden")||!W("#victory-modal").classList.contains("hidden")||(b.paused=n,Vs(),n&&sr(!1),W("#pause-modal").classList.toggle("hidden",!n),n&&(xv(),W("#resume-btn").focus({preventScroll:!0}),W(".journal-card").scrollTop=0)))}function zs(n=null,e=[]){return{tier:b.tier,genome:{...b.genome},adapt:{...b.adapt},trait:n,alternatives:e}}function zf(){let n=Dn(77+b.tier*13+b.planet);return Ca.filter(e=>b.adapt[e.id]<bf).sort(()=>n()-.5).slice(0,3)}function wu(n){let e=Fi(n.genome,{mut:n.adapt}),t=new Yi,i=new Ii(-1,1,1,-1,.1,35),r=new Xn(16772561,3.3),a=new Xn(8320988,2.2);r.position.set(-4,6,5),a.position.set(3,4,-3),t.add(e,r,a,new er(16775650,7706003,1.75));let s=new un().setFromObject(e,!0),o=s.getCenter(new R),c=s.getSize(new R),l=Math.max(3.8,c.y*1.23,Math.hypot(c.x,c.z)*1.09);function h(u,d=.65,p=1){let g=u.width,f=u.height,_=g/f;i.left=-_,i.right=_,i.zoom=2*p*Math.min(1,_)/l,i.updateProjectionMatrix(),e.rotation.y=Math.PI+d,i.position.set(0,o.y+1.85,10),i.lookAt(0,o.y,0);let m=J.renderer,v=m.getPixelRatio();(m.domElement.width!==Math.floor(g*v)||m.domElement.height!==Math.floor(f*v))&&m.setSize(g,f,!1),m.render(t,i);let x=u.getContext("2d");x.clearRect(0,0,g,f),x.drawImage(m.domElement,0,0,g,f)}return{model:e,paint:h}}function Aa(n,e,t=176,i=176){let r=document.createElement("canvas");return r.width=t,r.height=i,r.setAttribute("role","img"),r.setAttribute("aria-label",e),wu(n).paint(r),r}var gv={fleet:"Watch the legs lengthen as the hips rise.",thorn:"Look along the back for three new defensive spines.",kindred:"The pink crest fans out above the head.",fang:"Two tusks grow beneath the snout.",senses:"Glowing tips grow on the paired feelers.",gut:"A new amber band forms across the abdomen."};function vv(n,e,t){let i=n.userData,r=t.userData,a=[],s=[];t.traverse(l=>{l.userData.trait===e&&a.push(l)}),n.traverse(l=>{if(l.userData.trait!==e)return;let h=a[s.length];s.push({o:l,from:h?.scale.clone()||new R(.001,.001,.001),to:l.scale.clone(),anchor:h?.position.clone()||l.position.clone(),end:l.position.clone(),startRotation:h?.quaternion.clone()||l.quaternion.clone(),endRotation:l.quaternion.clone()})});let o=i.limbs.map((l,h)=>[l,r.limbs[h].scale.y,l.scale.y]),c=i.lift;return l=>{let h=at(l,.12,.83);if(e==="fleet"){i.lift=Ht(r.lift,c,h);for(let[d,p,g]of o)d.scale.y=Ht(p,g,h)}gi(n,1.8*l,0),s.forEach(({o:d,from:p,to:g,anchor:f,end:_,startRotation:m,endRotation:v},x)=>{let y=e==="thorn"?.065*x:0,S=at(l,y,Math.min(.98,y+.46));d.scale.lerpVectors(p,g,S),d.position.lerpVectors(f,_,h),e!=="senses"&&d.quaternion.slerpQuaternions(m,v,h)});let u=.055*Math.sin(Math.PI*h);i.body.scale.x*=1+u,i.body.scale.y*=1+u}}var Fl=0;function La(){cancelAnimationFrame(Fl),Fl=0}function gf(n,e,t,i){La(),n.replaceChildren();let r=wu(t),a=t.adapt[i.id],s=wu(e),o=vv(r.model,i.id,s.model),c=i.id==="thorn"?1.18:i.id==="gut"?.22:.63,l=document.createElement("div");l.className="evo-pair",l.innerHTML="<figure><figcaption>BEFORE</figcaption></figure><figure><figcaption>AFTER</figcaption></figure>";let h=document.createElement("canvas");h.width=300,h.height=228,h.setAttribute("role","img"),h.setAttribute("aria-label","Previous form"),s.paint(h,c);let u=h.cloneNode();u.setAttribute("aria-label",i.name+" rank "+a),l.firstElementChild.prepend(h),l.lastElementChild.prepend(u);let d=document.createElement("p"),p=document.createElement("button");p.className="replay-growth",d.textContent=gv[i.id]+" "+i.text,n.append(l,d,p);function g(m){if(m===0){s.paint(u,c);return}o(m),r.paint(u,c+.6*Math.sin(Math.PI*m),1+.1*Math.sin(Math.PI*m))}function f(){La(),g(1),p.textContent="Replay growth"}function _(){let m=performance.now();p.textContent="Skip animation";let v=x=>{if(!n.isConnected||n.closest(".hidden")){La();return}let y=rt((x-m)/2200,0,1);if(y>=1){f();return}g(y),Fl=requestAnimationFrame(v)};v(m)}p.onclick=()=>Fl?f():_(),Uf?.matches?f():_()}function _v(){let n=W("#lineage-list"),e=W("#lineage-detail");n.replaceChildren();let t=b.lineage,i=s=>Ca.find(o=>o.id===s.trait)?.name||(s.tier?"Saved form":"Hatchling");function r(s){let o=t[s],c=t[s-1];for(let[d,p]of[...n.children].entries())p.setAttribute("aria-pressed",String(d===s));e.replaceChildren();let l=document.createElement("p"),h=Ca.find(d=>d.id===o.trait);if(l.textContent=h?h.name+" \xB7 Rank "+o.adapt[h.id]+" \u2014 "+h.text:o.tier?"This expedition started before lineage tracking. Earlier forms are unavailable.":"The original form you designed in the Birth Pool.",o.reshaped&&(l.textContent+=" This form also includes your Birth Pool edits."),e.append(l),c){let d=document.createElement("div");d.className="lineage-compare",d.append(Aa(c,"Tier "+c.tier),document.createTextNode("\u2192"),Aa(o,"Tier "+o.tier)),e.prepend(d)}let u=Ca.filter(d=>o.alternatives?.includes(d.id));if(u.length&&c){let d=document.createElement("details");d.innerHTML="<summary>Other paths at this stage</summary>";for(let p of u){let g={...c,adapt:{...c.adapt,[p.id]:c.adapt[p.id]+1}},f=document.createElement("div"),_=document.createElement("span");_.textContent=p.name+" \xB7 "+p.text,f.append(Aa(g,p.name),_),d.append(f)}e.append(d)}}t.forEach((s,o)=>{let c=document.createElement("button");c.textContent="T"+s.tier+" \xB7 "+i(s),c.prepend(Aa(s,i(s))),c.onclick=()=>r(o),n.append(c)}),r(t.length-1);let a=()=>{n.scrollLeft=n.scrollWidth};W(".lineage").ontoggle=a,a()}function xv(){let n=b.stats,e=[[`${b.tier}/${Ds}`,"EVOLUTIONS"],[b.journal.size+"/"+b.species.length,"SPECIES"],[n.friends,"BEFRIENDED"],[n.defeats,"DEFEATED"]];W("#journal-summary").innerHTML=e.map(([t,i])=>`<div><b>${t}</b><small>${i}</small></div>`).join(""),W("#journal-list").innerHTML=b.species.map(t=>b.journal.has(t.id)?`<div class="journal-entry recorded" data-species="${t.id}"><div><strong>${t.name.toUpperCase()}</strong><em class="${t.temper}">${Da[t.temper].label}</em><p class="specimen-code">No. 0${t.id+1} \xB7 ${At[b.planet].name} \xB7 ${Ln.diet[t.genome.diet][0]}</p><p>${Z0(t)}</p><details><summary>Anatomy</summary><p>${rr.body[t.genome.body]} ${rr.mouth[t.genome.mouth]}</p></details>${Nv(t)}</div></div>`:'<div class="journal-entry unknown"><i style="background:#bbb"></i><div><strong>UNKNOWN SPECIES</strong><p>Explore further to observe it.</p></div></div>').join("");for(let t of dt(".journal-entry.recorded")){let i=b.species[+t.dataset.species];t.prepend(Aa(i,i.name))}_v()}function Fu(){if(pn||["jump","lay","drink"].includes(Se?.userData.clip?.name)||b.bones<b.boneGoal||b.screen!=="play"||b.paused)return;sr(!1),b.paused=!0,Vs();let n=zf();if(W("#growth").replaceChildren(),!n.length){b.paused=!1,pt("Every adaptation is maxed out. You are complete.","good");return}W("#evolve-eyebrow").textContent=b.tier>=Ds?"BONUS EVOLUTION":`EVOLUTION ${b.tier+1} OF ${Ds}`,W("#evolve-title").textContent="Choose an adaptation",W("#evolve-sub").textContent="Your discoveries have unlocked a permanent trait.",W("#evolution-options").innerHTML=n.map(e=>`<button class="evolution-option" data-id="${e.id}"><span aria-hidden="true">${e.icon}</span><strong>${e.name} \xB7 RANK ${b.adapt[e.id]+1}</strong><small>${e.text}</small></button>`).join(""),dt(".evolution-option").forEach((e,t)=>{let i=n[t],r=zs();r.adapt[i.id]++,e.querySelector("span").replaceWith(Aa(r,i.name)),e.addEventListener("click",()=>kf(i))}),W("#evolve-modal").classList.remove("hidden"),W(".evolution-card").scrollTop=0,W(".evolution-option").focus()}function kf(n){if(!n||b.bones<b.boneGoal||b.adapt[n.id]>=bf)return;let e=zs(),t=zf().map(s=>s.id).filter(s=>s!==n.id);b.tier++,b.adapt[n.id]++;let i=zs(n.id,t);b.lineage.push(i),Pf(),b.bones-=b.boneGoal,b.boneGoal+=2;let r=Ui();b.health=r,jl(),mi.evolve();let a=Se.position;if($n.burst(a.x,a.y+2,a.z,15204208,40,6,5),Nl(b.species[5],Math.random,30),Br(),b.tier>=Ds&&!b.victory){W("#evolve-modal").classList.add("hidden"),yv(),gf(W("#victory-growth"),e,i,n),W(".victory-card").scrollTop=0;return}gf(W("#growth"),e,i,n),W("#evolve-eyebrow").textContent=`EVOLUTION ${b.tier} COMPLETE`,W("#evolve-title").textContent=`${n.name} awakened`,W("#evolve-sub").textContent=`You now have ${Ua()} genes (+10). Reshape your body in the Birth Pool, or head straight back out.`,W("#evolution-options").innerHTML=`
    <button class="evolution-option" data-next="reshape"><span aria-hidden="true">\u{1F9EC}</span><strong>RESHAPE</strong><small>Spend your new genes on diet, body, and limbs.</small></button>
    <button class="evolution-option wide" data-next="wild"><span aria-hidden="true">\u{1F33F}</span><strong>BACK TO THE WILD</strong><small>Keep your current form. You can reshape at your next evolution.</small></button>`,dt("[data-next]").forEach(s=>s.addEventListener("click",()=>{W("#evolve-modal").classList.add("hidden"),La(),W("#growth").replaceChildren(),s.dataset.next==="reshape"?Rf("evolve"):(b.paused=!1,Ba(),pt(`Evolution ${b.tier}: ${n.name} rank ${b.adapt[n.id]}!`,"good"))})),W(".evolution-option").focus({preventScroll:!0}),W(".evolution-card").scrollTop=0,Ba()}function yv(){b.victory=!0,b.paused=!0;let n=b.stats,e=At[b.planet];W("#victory-title").textContent=`Apex of ${e.name}`;let t=b.entities.filter(i=>i.ally&&!i.dead).length;W("#victory-sub").textContent=`${b.name} has evolved five times and now shapes life on ${e.name}. ${t?`A pack of ${t} runs at your side.`:"You made it alone \u2014 a true solitary apex."}`,W("#victory-stats").innerHTML=[[Math.floor(n.time/60)+"m","EXPEDITION"],[n.friends,"BEFRIENDED"],[n.defeats,"DEFEATED"],[`${b.journal.size}/${b.species.length}`,"SPECIES"]].map(([i,r])=>`<div><b>${i}</b><small>${r}</small></div>`).join(""),W("#victory-modal").classList.remove("hidden"),W("#keep-exploring").focus(),Br()}function Ou(n,e){let t=null,i=e;for(let r of b.entities){if(!n(r))continue;let a=nt(r.x,r.z,b.player.x,b.player.z);a<i&&(i=a,t=r)}return t}var Fr=n=>n.type==="creature"&&!n.dead&&!n.ally,Mv=n=>(n.type==="bone"||n.type==="food")&&!n.taken&&!n.drop;function Di(n){b.screen!=="play"||b.paused||pn||["jump","lay","drink"].includes(Se.userData.clip?.name)||(n==="jump"&&!Re.active?mn(Se,"jump"):n==="context"&&!Re.active?X0():n==="collect"?bv():n==="friend"?Re.active?Xf():Vf():n==="attack"&&Sv())}function bv(){let n=Ou(Mv,3.8);if(!n){pt("Move closer to food or a glowing bone");return}if(n.type==="bone"){n.taken=!0,n.mesh.visible=!1,Bu("Evolution bone collected!"),mi.pickup(),$n.burst(n.x,n.mesh.position.y,n.z,15204208,18);return}if(!Vl(n.kind)){pt(`Your ${Ln.diet[b.genome.diet][0].toLowerCase()} gut can't digest that`,"bad");return}n.taken=!0,n.mesh.visible=!1;let e=b.genome.diet,t=e===1||b.adapt.gut>=2&&!(e===0&&n.kind==="plant"||e===2&&n.kind==="meat")?24:n.kind==="meat"?36:30;b.hunger=Math.min(100,b.hunger+t),b.health=Math.min(Ui(),b.health+8),Se.rotation.y=Math.atan2(b.player.x-n.x,b.player.z-n.z),mn(Se,"eat",n.kind),mi.eat(),$n.burst(n.x,n.mesh.position.y,n.z,n.kind==="plant"?10216299:16751226,10,2,2),pt(n.kind==="plant"?`Fruit! +${t} hunger`:`Protein! +${t} hunger`)}function Bu(n){b.bones++,b.stats.bones++,n&&pt(b.bones===b.boneGoal?"Your DNA is ready \u2014 press V to evolve!":n,"good"),Ba()}function Sv(){if(Me.attackCd>0)return;Me.attackCd=.5,Me.lunge=1;let n=Ou(Fr,3.4+Fa());if(n&&(Se.rotation.y=Math.atan2(b.player.x-n.x,b.player.z-n.z)),mn(Se,"bite"),mi.bite(),!n)return;let e=ks().attack+Math.floor(Math.random()*3);Gf(n,e,!0)}function Gf(n,e,t){n.hp-=e,n.provoked=12,mn(n.mesh,"hurt"),$n.burst(n.x,n.mesh.position.y+1.5*n.sp.size,n.z,16777215,8,3,2);for(let i of b.entities)i!==n&&Fr(i)&&i.sp===n.sp&&nt(i.x,i.z,n.x,n.z)<12&&(i.provoked=10);n.hp>0||(n.dead=!0,n.dying=Ni.fall,mn(n.mesh,"fall"),b.stats.defeats++,Nr("food",n.x,n.z,"meat"),Bu(`${n.sp.name} defeated. DNA gained.`),t&&b.target===n&&(b.target=null))}var Re={active:!1,target:null,angle:0,speed:3.4,zone:0,width:1,hits:0,misses:0,flash:0,flashColor:""},Hf=W("#call-canvas"),Tv=Hf.getContext("2d");function Vf(){let n=Ou(Fr,5.5);if(!n){pt("Get closer to a wild creature to call to it");return}if(b.entities.filter(t=>t.ally&&!t.dead).length>=Tu()){pt(`Your pack is full (${Tu()}). Evolve Kindred Call for more room.`,"bad");return}if(n.callCd>0){pt(`${n.sp.name} is ignoring you for now`);return}if(n.mode==="chase"&&n.provoked>0){pt(`${n.sp.name} is too riled up to listen!`,"bad");return}let e=ks().social;Object.assign(Re,{active:!0,target:n,angle:-Math.PI/2,hits:0,misses:0,flash:0,speed:3.2+(Da[n.sp.temper].hostile?.8:0)+b.tier*.1,width:rt(Da[n.sp.temper].window+e*.045+b.adapt.kindred*.18,.45,2.2)}),Re.zone=Re.angle+1.6+Math.random()*2.4,n.mode="listen",W("#call").classList.remove("hidden"),W("#call-text").innerHTML=`Calling ${n.sp.name}: press <b>F</b> in the green`}function Wf(){let n=ar(Re.zone,Re.angle);return Math.abs(n)<=Re.width/2}function Xf(){if(Re.active){if(Wf()){if(mn(Se,"call"),mi.beat(Re.hits),Re.hits++,Re.flash=1,Re.flashColor="#d5f164",$n.burst(Re.target.x,Re.target.mesh.position.y+2.2,Re.target.z,16747473,6,1.5,2),Re.hits>=3){jf(Re.target),sr(!0);return}Re.zone=Re.angle+1.4+Math.random()*2.8}else if(mi.miss(),Re.misses++,Re.flash=1,Re.flashColor="#ff7058",Re.misses>=2){let n=Re.target;sr(!1),n.callCd=8,Da[n.sp.temper].hostile?(n.provoked=8,pt(`${n.sp.name} took that as a threat!`,"bad")):(n.provoked=5,pt(`${n.sp.name} lost interest.`,"bad"))}}}function sr(){Re.target&&Re.target.mode==="listen"&&(Re.target.mode="wander"),Re.active=!1,Re.target=null,W("#call").classList.add("hidden")}function Ev(n){if(!Re.active)return;Re.angle+=Re.speed*n,Re.flash=Math.max(0,Re.flash-n*3);let e=Tv,t=Hf.width,i=t/2,r=t*.36;e.clearRect(0,0,t,t),e.lineCap="round",e.lineWidth=22,e.strokeStyle="rgba(7,27,25,.6)",e.beginPath(),e.arc(i,i,r,0,Be),e.stroke(),e.strokeStyle="#7fffc4",e.beginPath(),e.arc(i,i,r,Re.zone-Re.width/2,Re.zone+Re.width/2),e.stroke(),e.fillStyle="#fff";let a=i+Math.cos(Re.angle)*r,s=i+Math.sin(Re.angle)*r;e.beginPath(),e.arc(a,s,16,0,Be),e.fill(),Re.flash>0&&(e.globalAlpha=Re.flash,e.fillStyle=Re.flashColor,e.beginPath(),e.arc(i,i,r-26,0,Be),e.fill(),e.globalAlpha=1);for(let c=0;c<3;c++)e.fillStyle=c<Re.hits?"#d5f164":"rgba(255,255,255,.3)",e.beginPath(),e.arc(i+(c-1)*34,i,11,0,Be),e.fill();e.fillStyle="#ff7058";for(let c=0;c<Re.misses;c++)e.beginPath(),e.arc(i+(c-.5)*26,i+40,6,0,Be),e.fill();let o=Re.target;(!o||o.dead||nt(o.x,o.z,b.player.x,b.player.z)>8)&&(sr(),pt("The call faded."))}function jf(n,e=!1){n.ally=!0,n.mode="follow",n.provoked=0,!e&&(b.stats.friends++,mi.friend(),$n.burst(n.x,n.mesh.position.y+2,n.z,16747473,22,3,4),Bu(`${n.sp.name} joined your pack!`),Br())}var ln={x:0,y:0,id:null,sprint:!1};addEventListener("keydown",n=>{if(It.active){(n.code!=="KeyP"||!n.repeat)&&Wv(n);return}if(!(n.target instanceof HTMLInputElement||n.target instanceof HTMLSelectElement)){if(n.code==="KeyP"&&!n.repeat&&b.screen==="play"){zl(!0);return}if(!(n.code==="Space"&&n.target instanceof HTMLButtonElement&&n.target.matches(":focus-visible"))){if(n.code==="Escape"&&b.screen==="play"){n.preventDefault(),Ul(!b.paused);return}if(n.code==="KeyM"&&b.screen==="play"){$f();return}b.screen!=="play"||b.paused||(dn[n.code]=!0,["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(n.code)&&n.preventDefault(),!n.repeat&&(n.code==="KeyJ"&&Di("jump"),n.code==="KeyR"&&Di("context"),n.code==="KeyE"&&Di("collect"),n.code==="KeyF"&&Di("friend"),n.code==="Space"&&Di("attack"),n.code==="KeyV"&&Fu()))}}});addEventListener("keyup",n=>{dn[n.code]=!1});addEventListener("blur",Vs);document.addEventListener("visibilitychange",()=>{document.hidden&&b.screen==="play"&&!b.paused&&Ul(!0)});on.addEventListener("pointerdown",n=>{b.screen!=="play"||b.paused&&!It.active||(Me.dragging=!0,Me.lastX=n.clientX,Me.lastY=n.clientY,on.setPointerCapture(n.pointerId),on.classList.add("looking"))});on.addEventListener("pointermove",n=>{if(!Me.dragging)return;let e=n.clientX-Me.lastX,t=n.clientY-Me.lastY;Me.lastX=n.clientX,Me.lastY=n.clientY,Me.yaw-=e*.006,Me.pitch=rt(Me.pitch+t*.004,It.active?-.12:.12,It.active?1.35:.85)});var qf=n=>{Me.dragging=!1,on.hasPointerCapture(n.pointerId)&&on.releasePointerCapture(n.pointerId),on.classList.remove("looking")};on.addEventListener("pointerup",qf);on.addEventListener("pointercancel",qf);on.addEventListener("wheel",n=>{b.screen==="play"&&(b.paused&&!It.active||(Me.distance=rt(Me.distance+Math.sign(n.deltaY),It.active?3:6.5,It.active?25:16),It.active&&(W("#photo-distance").value=Me.distance),n.preventDefault()))},{passive:!1});function Vs(){for(let n of Object.keys(dn))dn[n]=!1;Me.dragging=!1,ln.x=ln.y=0,on.classList.remove("looking")}function Yf(){document.body.classList.add("touch-mode")}matchMedia("(pointer: coarse)").matches&&Yf();addEventListener("touchstart",Yf,{once:!0,passive:!0});var Oa=W("#stick"),Zf=W("#stick-knob");Oa.addEventListener("pointerdown",n=>{ln.id=n.pointerId,Oa.setPointerCapture(n.pointerId),Kf(n)});Oa.addEventListener("pointermove",n=>{n.pointerId===ln.id&&Kf(n)});var Jf=()=>{ln.id=null,ln.x=ln.y=0,Zf.style.transform=""};Oa.addEventListener("pointerup",Jf);Oa.addEventListener("pointercancel",Jf);function Kf(n){let e=Oa.getBoundingClientRect(),t=e.width/2,i=n.clientX-(e.left+t),r=n.clientY-(e.top+t),a=Math.hypot(i,r);a>t&&(i*=t/a,r*=t/a),ln.x=i/t,ln.y=-r/t,Zf.style.transform=`translate(${i}px, ${r}px)`}dt(".touch-actions button").forEach(n=>n.addEventListener("pointerdown",e=>{e.preventDefault();let t=n.dataset.action;t==="sprint"?(ln.sprint=!ln.sprint,n.classList.toggle("on",ln.sprint)):Di(t)}));function $f(){_t.muted=!_t.muted,_t.muted?Du():b.screen==="play"&&Lf();try{localStorage.setItem("oddkin-muted",_t.muted?"1":"0")}catch{}Qf()}function Qf(){let n=W("#mute-btn");n.setAttribute("aria-pressed",String(_t.muted)),n.setAttribute("aria-label",_t.muted?"Unmute sound":"Mute sound")}function Br(){if(!pn&&!(b.screen!=="play"&&b.creatorMode!=="evolve"))try{localStorage.setItem(Pu,JSON.stringify({v:2,lineage:b.lineage,planet:b.planet,name:b.name,genome:b.genome,tier:b.tier,adapt:b.adapt,bones:b.bones,boneGoal:b.boneGoal,health:Math.round(b.health),hunger:Math.round(b.hunger),clock:b.clock,stats:b.stats,journal:[...b.journal],victory:b.victory,keepExploring:b.keepExploring,allies:b.entities.filter(n=>n.ally&&!n.dead).map(n=>n.sp.id)}))}catch{}}function em(){try{let n=JSON.parse(localStorage.getItem(Pu));return n&&n.v===2&&At[n.planet]?n:null}catch{return null}}function wv(){try{localStorage.removeItem(Pu)}catch{}}function tm(){let n=em();W("#continue-btn").classList.toggle("hidden",!n),n&&(W("#continue-label").textContent=`${n.name.toUpperCase()} \xB7 ${At[n.planet].name.toUpperCase()} \xB7 TIER ${n.tier}`)}function pt(n,e=""){let t=W("#toast");t.textContent=n,t.className=`toast show ${e}`,clearTimeout(pt.t),pt.t=setTimeout(()=>t.classList.remove("show"),2600)}function Ba(){let n=wf();W("#context-btn").hidden=!n,W("#context-btn span").textContent=n==="lay"?"Lay egg":"Drink";let e=Ui();W("#photo-btn").disabled=!!(Re.active||pn);let t=b.target&&nt(b.player.x,b.player.z,b.target.x,b.target.z)<3.8,i=b.hunger<25?"Find food soon":b.health<e*.3?"Return to the nest to heal":n==="drink"?"Fresh water nearby":t&&b.target.type==="bone"?"Collect the glowing bone":t&&b.target.type==="food"&&Vl(b.target.kind)?"Food within reach":"";W("#field-hint").textContent=i,W("#field-hint").hidden=!i,W(".vitals").classList.toggle("critical",b.health<e*.3||b.hunger<25),W("#hud-name").textContent=b.name.toUpperCase(),W("#hud-diet").textContent=Ln.diet[b.genome.diet][0].toUpperCase(),W("#hud-tier").textContent=b.victory?"APEX SPECIES":`EVOLUTION ${b.tier} OF ${Ds}`,W("#pack-count").textContent=b.entities.filter(s=>s.ally&&!s.dead).length,W("#pack-max").textContent=Tu(),W("#bone-count").textContent=b.bones,W("#bone-goal").textContent=b.boneGoal;let r=Math.min(b.bones,b.boneGoal),a=r>=b.boneGoal;W("#objective-progress").style.width=`${r/b.boneGoal*100}%`,W("#objective-text").textContent=a?"Your DNA is ready \u2014 evolve!":b.victory?"Apex reached. The world is yours to explore.":r===0&&b.tier===0?"Find your first bone":`Gather ${b.boneGoal-r} more evolution bone${b.boneGoal-r===1?"":"s"}`,W("#evolve-btn").classList.toggle("hidden",!a),W(".bones").classList.toggle("ready",a),W("#health-bar").style.width=`${b.health/e*100}%`,W("#health-text").textContent=Math.ceil(b.health),W("#hunger-bar").style.width=`${b.hunger}%`,W("#hunger-text").textContent=Math.ceil(b.hunger),W("#hunger-bar").style.background=b.hunger<25?"var(--coral)":""}var _u="";function Av(){let n=b.target,e=W("#target-card");if(!n){e.classList.add("hidden"),_u="";return}e.classList.remove("hidden");let t=n.type==="creature",i=W("#target-hp");i.classList.toggle("hidden",!t),t&&(i.firstElementChild.style.width=`${Math.max(0,n.hp/n.maxHp)*100}%`);let r=t?`${n.sp.id}:${n.mode}:${n.provoked>0}`:`${n.type}:${n.kind}`;if(r!==_u)if(_u=r,n.type==="bone")W("#target-kind").textContent="ANCIENT REMAINS",W("#target-name").textContent="EVOLUTION BONE",W("#target-mood").textContent="Glowing with old DNA",W("#target-actions").innerHTML="<b>E</b> Collect",e.classList.remove("hostile");else if(n.type==="food"){let a=Vl(n.kind);W("#target-kind").textContent="EDIBLE FIND",W("#target-name").textContent=n.kind==="plant"?"WILD FRUIT":"FRESH MEAT",W("#target-mood").textContent=a?"You can digest this":`Your ${Ln.diet[b.genome.diet][0].toLowerCase()} gut can't digest this`,W("#target-actions").innerHTML=a?"<b>E</b> Eat":"",e.classList.toggle("hostile",!a)}else{let a=Da[n.sp.temper],s=n.mode==="chase"||a.hostile&&n.provoked>0;W("#target-kind").textContent=`${a.label} \xB7 ${Ln.diet[n.sp.genome.diet][0].toUpperCase()}`,W("#target-name").textContent=n.sp.name.toUpperCase(),W("#target-mood").textContent=s?"Hostile \u2014 it will attack!":n.mode==="flee"?"Fleeing":Bl[n.mode]||a.mood,W("#target-actions").innerHTML="<b>F</b> Call <b>SPACE</b> Bite",e.classList.toggle("hostile",s)}}var nm=W("#radar"),wt=nm.getContext("2d");function Cv(){let n=nm.width,e=n/2,t=z0();wt.clearRect(0,0,n,n),wt.save(),wt.beginPath(),wt.arc(e,e,e-2,0,Be),wt.clip(),wt.strokeStyle="rgba(255,255,255,.12)",wt.lineWidth=2;for(let s of[.33,.66])wt.beginPath(),wt.arc(e,e,(e-2)*s,0,Be),wt.stroke();let i=Math.cos(Me.yaw),r=Math.sin(Me.yaw),a=(s,o,c,l)=>{let h=s-b.player.x,u=o-b.player.z,d=h*i-u*r,p=h*r+u*i,g=d/t*(e-10),f=p/t*(e-10),_=Math.hypot(g,f);if(_>e-10){if(c!=="#e7ff70")return;g*=(e-10)/_,f*=(e-10)/_,l*=.7}wt.fillStyle=c,wt.beginPath(),wt.arc(e+g,e+f,l,0,Be),wt.fill()};a(0,0,"rgba(213,241,100,.35)",Ur/t*(e-10));for(let s of b.entities)s.type==="bone"&&!s.taken?a(s.x,s.z,"#e7ff70",7):s.type==="food"&&!s.taken&&Vl(s.kind)?a(s.x,s.z,"rgba(255,255,255,.55)",3.5):s.type==="creature"&&!s.dead&&a(s.x,s.z,s.ally?"#7fffc4":s.sp.temper==="predator"?"#ff7058":s.sp.temper==="territorial"?"#f1bd54":"#cfe7ff",6);wt.restore(),wt.fillStyle="#fff",wt.beginPath(),wt.moveTo(e,e-12),wt.lineTo(e-8,e+8),wt.lineTo(e+8,e+8),wt.closePath(),wt.fill()}function Ol(n,e,t=.5){return Or.some(i=>Math.hypot(n-i.x,e-i.z)<i.r+t)}var xu=0,vf=0,Ps=0,yu=0,Mu=0;function Au(n,e){if(pn)return;!Se.userData.clip&&n>1&&mn(Se,"hurt");let t=Math.max(1,n*Math.pow(.75,b.adapt.thorn));b.health=Math.max(0,b.health-t),W("#vignette").classList.add("hurt"),clearTimeout(vf),vf=setTimeout(()=>W("#vignette").classList.remove("hurt"),220),b.health<=0&&(pn={message:e,remaining:Ni.fall},mn(Se,"fall"),sr(),Vs())}function Rv(n){pn=null,Se.userData.clip=null,Se.position.set(0,ze(0,0),0),gi(Se,Se.userData.lastTime,0);let e=Math.floor(b.bones/2);b.bones-=e,b.health=Ui()*.6,b.hunger=Math.max(b.hunger,55),b.player.x=b.player.z=0,Me.velocity.set(0,0,0),sr();for(let t of b.entities)t.type==="creature"&&t.mode==="chase"&&(t.mode="wander",t.provoked=0);mi.hurt(),pt(`${n} You woke at the nest${e?` and dropped ${e} bone${e>1?"s":""}`:""}.`,"bad"),Ba()}function Cu(n){let e=At[b.planet];b.screen==="play"&&!b.paused&&(b.clock+=n);let t=b.clock/Ns%1,i=Math.sin(t*Be),r=at(i+.3,-.1,.4)*e.dayLight;We.day=r;let a=new ye(e.nightSky),s=new ye(e.sky);gn.background.copy(a).lerp(s,Math.min(1,r)),gn.fog.color.copy(new ye(e.nightFog)).lerp(new ye(e.fog),Math.min(1,r)),We.hemi&&ov(e,t,i,r),pf.position.copy(Pt.position),pf.material.opacity=rt(1-r*1.6,0,1),ir&&(ir.material.opacity=.2+(1-r)*.3);let o=Math.floor(b.clock/Ns)+1,c=r>.8?"DAY":r<.2?"NIGHT":Math.cos(t*Be)>0?"DAWN":"DUSK",l=`DAY ${o} \xB7 ${c}${r<.2?" \xB7 PREDATORS PROWL":""}`;l!==Cu.last&&(W("#clock-label").textContent=l,Cu.last=l);let h=r<.35||b.adapt.senses>0;for(let u of b.entities)u.type==="bone"&&u.mesh.userData.beam&&(u.mesh.userData.beam.visible=h&&!u.taken)}function Pv(n,e){let t=["lay","drink"].includes(Se.userData.clip?.name);t&&Me.velocity.set(0,0,0);let i=Re.active||t,r=i?0:(dn.KeyD||dn.ArrowRight?1:0)-(dn.KeyA||dn.ArrowLeft?1:0)+ln.x,a=i?0:(dn.KeyW||dn.ArrowUp?1:0)-(dn.KeyS||dn.ArrowDown?1:0)+ln.y,s=Math.min(1,Math.hypot(r,a)),o=new R(-Math.sin(Me.yaw),0,-Math.cos(Me.yaw)),c=new R(-o.z,0,o.x),l=new R().addScaledVector(o,a).addScaledVector(c,r);l.lengthSq()>0&&l.normalize().multiplyScalar(s);let h=(dn.ShiftLeft||dn.ShiftRight||ln.sprint)&&s>.1,u=ks(),d=(h?9.2:5.4)*(1+b.adapt.fleet*.18)*(.84+u.speed*.03);Me.velocity.lerp(l.multiplyScalar(d),1-Math.exp(-(s>0?11:8)*n)),Me.velocity.length()<.035&&Me.velocity.set(0,0,0);let p=.45*Fa(),g=b.player.x+Me.velocity.x*n,f=b.player.z+Me.velocity.z*n;Math.hypot(g,b.player.z)<Ra&&!Ol(g,b.player.z,p)?b.player.x=g:Me.velocity.x=0,Math.hypot(b.player.x,f)<Ra&&!Ol(b.player.x,f,p)?b.player.z=f:Me.velocity.z=0,Math.hypot(g,f)>=Ra-.5&&s>0&&Ps<=0&&(pt("The wilds end here \u2014 turn back."),Ps=3);let _=Me.velocity.length();if(_>.2){let C=Math.atan2(-Me.velocity.x,-Me.velocity.z);Se.rotation.y+=ar(Se.rotation.y,C)*(1-Math.exp(-13*n))}else if(Re.active&&Re.target){let C=Math.atan2(-(Re.target.x-b.player.x),-(Re.target.z-b.player.z));Se.rotation.y+=ar(Se.rotation.y,C)*(1-Math.exp(-8*n))}let m=Math.min(h?1.7:1,_/5.4);Me.lunge=Math.max(0,Me.lunge-n*4),Me.attackCd=Math.max(0,Me.attackCd-n);let v=Math.sin(Me.lunge*Math.PI)*.6;Se.position.set(b.player.x-Math.sin(Se.rotation.y)*v,ze(b.player.x,b.player.z),b.player.z-Math.cos(Se.rotation.y)*v);let x=Se.userData;x.hungry=1-at(b.hunger,5,32),x.watch=b.target?.mesh?.position,x.mood=b.target?.mode==="chase"?"flee":b.target?"approach":"",gi(Se,e,m,0,!0);let y=At[b.planet],S=(s>0?h?.72:.38:.19)*y.hunger*Math.pow(.75,b.adapt.gut);b.hunger=Math.max(0,b.hunger-n*S),b.hunger===0&&Au(n*4,"Hunger got the better of you.");let M=Math.hypot(b.player.x,b.player.z)<Ur;M?b.health=Math.min(Ui(),b.health+n*8):b.hunger>60&&(b.health=Math.min(Ui(),b.health+n*.6)),Ps-=n;for(let C of za)Se.userData.air<.12&&Kn(b.player.x,b.player.z,C.pool)<0&&(Au(n*16,"The lava was too much."),Math.random()<n*20&&$n.burst(b.player.x,Se.position.y+.3,b.player.z,16753216,2,1.5,2),Ps<=0&&(pt("Too hot! Get out of the lava!","bad"),Ps=2.5));return{sprinting:h,atNest:M}}function Iv(n,e){let t=Dn(241+b.planet),i=[],r=[];for(let S of n.children){if(!S.isInstancedMesh||!["bloom","trunk","stalk","cactus"].includes(S.name))continue;let M=S.instanceMatrix.array;for(let C=0;C<M.length;C+=16){let U=M[C+12],N=M[C+13],w=M[C+14];S.name==="bloom"?i.push({x:U,y:N,z:w}):Math.hypot(U,w)<78&&r.push({x:U,y:N,z:w})}}function a(S,M,C){let U=new oi(S,M,C);return U.instanceMatrix.setUsage(ba),U.frustumCulled=!1,U.userData.dispose=U.userData.ownMaterial=!0,n.add(U),U}let s=a(Pe("wings",()=>new Vn(1)),new Yt({color:e.glow?9633784:16767602}),Math.min(i.length,42)*2),o=a(Pe("lightQuad",()=>new Wn(1,1)),new Yt({color:2694177,transparent:!0,opacity:.62,depthWrite:!1,map:Nf(),polygonOffset:!0,polygonOffsetFactor:-1}),384);o.count=0;let c=[],l=new Fe,h=new Qt,u=new R(0,0,1),d=new R,p=new R,g=new R,f=0,_=3,m=0,v=0;function x(S){if(!S?.visible||S.userData.air>.08)return;let{x:M,z:C}=S.position;if(nt(M,C,b.player.x,b.player.z)>25)return;let U=S.userData,N=S.scale.x;if(!U.print){U.print={x:M,z:C,side:1};return}let w=U.print,D=nt(M,C,w.x,w.z);if(D<Math.max(.38,N*.84)||(w.x=M,w.z=C,D>4||Na.some(V=>Kn(M,C,V)<.2)))return;w.side*=-1;let F=S.rotation.y,H=M+Math.cos(F)*N*.39*w.side,k=C-Math.sin(F)*N*.39*w.side;p.set(ze(H-.2,k)-ze(H+.2,k),.4,ze(H,k-.2)-ze(H,k+.2)).normalize(),h.setFromUnitVectors(u,p),c[f]={x:H,y:ze(H,k)+.036,z:k,q:h.clone(),a:F,s:N,born:m},f=(f+1)%128}function y(){if(b.entities.filter(D=>D.type==="food"&&!D.taken).length>=50)return;let S=r.filter(D=>nt(D.x,D.z,b.player.x,b.player.z)<29);if(!S.length)return;let M=fn(t,S),C=t()*Be,U=M.x+Math.sin(C)*1.9,N=M.z+Math.cos(C)*1.9;if(Ol(U,N,.18)||Na.some(D=>Kn(U,N,D)<.4))return;let w=Nr("food",U,N,"plant");w.drop={tree:M,t:0,height:Math.max(1.8,M.y-ze(U,N)+1.2)}}return S=>{m+=S,m>=v&&(Uv(),v=m+.25),m>_&&(y(),_=m+8+t()*7),x(Se);for(let M of b.entities)M.type==="creature"&&!M.dead&&(x(M.mesh),M.calf&&x(M.calf));o.count=0;for(let M of c){let C=1-at(m-M.born,8,19);if(!C)continue;let U=M.s*C;for(let N=-1;N<=1;N++){let w=N===0?0:-.19;d.set(M.x+U*(N*.12*Math.cos(M.a)+w*Math.sin(M.a)),M.y,M.z+U*(w*Math.cos(M.a)-N*.12*Math.sin(M.a))),g.setScalar(U*(N===0?.64:.33)),o.setMatrixAt(o.count++,l.compose(d,M.q,g))}}o.instanceMatrix.needsUpdate=!0;for(let M=0;M<s.count/2;M++){let C=i[M],U=m+M*7,N=.27+.64*Math.sin(U*.7)**4,w=C.x+N*Math.cos(U*2.3),D=C.z+N*Math.sin(U*2.3),F=C.y+.34+.19*Math.sin(U*3.2);for(let H=0;H<2;H++){let k=H*2-1;l.makeRotationZ(k*(.6+.59*Math.sin(U*29))),l.scale(g.set(.093,.025,.064)).setPosition(w+k*.064,F,D),s.setMatrixAt(2*M+H,l)}}s.instanceMatrix.needsUpdate=!0}}function Lv(n,e){let t=n.drop;t.t+=e;let i=Math.min(1,t.t/.82),r=ze(n.x,n.z)+.35,a=i<.7?t.height*(1-(i/.7)**2):.34*Math.sin((i-.7)/.3*Math.PI);n.mesh.position.set(Ht(t.tree.x,n.x,.36+.64*i),r+a,Ht(t.tree.z,n.z,.36+.64*i)),i===1&&(n.drop=null)}var Bl={travel:"Moving with the herd",graze:"Grazing",drink:"Drinking at the shore",groom:"Grooming",sleep:"Sleeping",stalk:"Stalking prey",escape:"Escaping a predator",guard:"Shielding a calf",retreat:"Backing away from a guarding adult",rest:"Resting"};function Dv(n,e){var r;if(e>14||!Bl[n.mode])return;let t=(r=b.stats).observations??(r.observations={}),i=n.sp.id;t[i]??(t[i]=[]),t[i].includes(n.mode)||t[i].push(n.mode)}function Nv(n){let e=b.stats.observations?.[n.id];if(!Array.isArray(e))return"";let t=Object.keys(Bl).filter(i=>e.includes(i)).map(i=>Bl[i]);return t.length?"<p>Observed \xB7 "+t.join(" \xB7 ")+"</p>":""}function Uv(){let n=b.clock,e=b.entities.filter(Fr),t=e.filter(i=>i.sp.temper==="predator");for(let i of e){i.danger=null,i.prey=null;let r=i.herd;if(!r||r.until>n||We.day<.35)continue;r.leg++;let a=!At[b.planet].lava&&r.leg%3===1,s=r.bearing+r.leg*2.4;if(a){let o=Hl(Tn[2],s)+.55;r.x=Tn[0]+Math.cos(s)*o,r.z=Tn[1]+Math.sin(s)*o}else{let o=24+18*Math.sin(s*1.7)**2;r.x=Math.cos(s)*o,r.z=Math.sin(s)*o}r.water=a,r.until=n+12+nt(i.x,i.z,r.x,r.z)/(i.sp.speed*.64)}for(let i of t){if(n<i.cooldown||i.mode==="chase"||i.mode==="listen"||i.provoked>0)continue;let r=We.day<.35?24:17;for(let s of e){if(!s.herd||Math.hypot(s.x,s.z)<Ur+3||s.mode==="listen")continue;let o=nt(s.x,s.z,i.x,i.z);o<r&&(r=o,i.prey=s)}if(!i.prey)continue;let a=e.find(s=>s.herd===i.prey.herd&&s.calf&&s.mode==="guard"&&nt(s.x,s.z,i.x,i.z)<5.5);if(a){i.retreatAngle=Math.atan2(i.x-a.x,i.z-a.z),i.cooldown=n+9,i.prey=null;continue}if(r<9)for(let s of e)s.herd===i.prey.herd&&nt(s.x,s.z,i.x,i.z)<12&&(s.danger=i)}}function Fv(n,e){let t=b.clock,i=n.herd,r=n.sp.speed;n.watch=null;let a=(s,o)=>(n.watch=s,[Math.atan2(s.x-n.x,s.z-n.z),r*o]);if(t<n.cooldown-5)return n.mode="retreat",[n.retreatAngle,.72*r];if(n.danger&&Fr(n.danger)){if(n.calf){n.mode="guard";let{x:o,z:c}=n.calf.position,l=Math.atan2(n.danger.x-o,n.danger.z-c),h={x:o+2*Math.sin(l),z:c+2*Math.cos(l)};return nt(h.x,h.z,n.x,n.z)>.5?a(h,.88):a(n.danger,0)}n.mode="escape";let[s]=a(n.danger,0);return[s+Math.PI,1.05*r]}if(n.prey&&Fr(n.prey)){n.mode="stalk";let s=nt(n.x,n.z,n.prey.x,n.prey.z);return a(n.prey,s<3.5?0:s<8?.66:.29)}if(i&&i.leg>0&&!e){let s;if(i.water){let o=i.bearing+i.leg*2.4+n.slot*.27,c=Hl(Tn[2],o)+.6;s={x:Tn[0]+c*Math.cos(o),z:Tn[1]+c*Math.sin(o)}}else s={x:i.x+n.slot*2.1,z:i.z+Math.abs(n.slot)*1.6};if(nt(n.x,n.z,s.x,s.z)>.65)return n.mode="travel",a(s,.69);if(i.water&&Kn(n.x,n.z,Tn)<1.45)return n.mode="drink",a({x:Tn[0],z:Tn[1]},0)}if(t>=n.nextRest){let s=n.sp.genome.diet!==2;n.restMode=e&&i?"sleep":Math.random()<.33?"groom":s?"graze":"rest",n.nextRest=t+4+Math.random()*5,n.restUntil=t+2.5+Math.random()*2,n.wanderAngle=Math.random()*Be}return t<n.restUntil||e&&i?(n.mode=e&&i?"sleep":n.restMode,[null,0]):[!i&&nt(n.x,n.z,n.homeX,n.homeZ)>8?Math.atan2(n.homeX-n.x,n.homeZ-n.z):n.wanderAngle,.27*r]}function Ov(n,e,t){let i=n.mesh.userData,r=n.mode,a=1-Math.exp(-7*t);for(let c of["sleep","groom","graze","stalk","drink"])i[c]=Ht(i[c]||0,+(r===c),a);let s=i.graze+i.drink,o=.5+.5*Math.sin(e*4+n.offset);i.torso.position.y-=.4*i.sleep+.18*i.stalk+.24*s,i.torso.rotation.x-=.22*i.sleep+.12*i.stalk+(.31+.12*o)*s,i.face.rotation.x-=.22*i.sleep+.36*s,i.face.rotation.y+=i.groom*(.75+.27*Math.sin(e*5)),i.face.rotation.z+=i.groom*.43+i.sleep*.28,i.jaw.position.y-=.055*s*o;for(let c of i.eyes)c.scale.y*=1-.97*i.sleep;for(let c of i.arms)c.rotation.x+=i.groom*(1.14+.23*Math.sin(e*5))}function _f(n,e,t){let i=n.calf;if(!i)return;if(n.dead){let u=b.entities.find(d=>d.herd===n.herd&&Fr(d)&&!d.calf);u?u.calf=i:lt.remove(i),n.calf=null;return}if(i.visible=n.mesh.visible,!i.visible)return;let r=i.position,a=n.mode==="guard"&&n.danger?Math.atan2(n.danger.x-n.x,n.danger.z-n.z):n.angle,s=n.x-1.8*Math.sin(a)+.62*Math.cos(a),o=n.z-1.8*Math.cos(a)-.62*Math.sin(a),c=nt(r.x,r.z,s,o),l=Math.min(c,e*n.sp.speed*1.3),h=Math.atan2(s-r.x,o-r.z);if(c>.18){i.rotation.y+=ar(i.rotation.y,h+Math.PI)*(1-Math.exp(-9*e));let u=r.x+l*Math.sin(h),d=r.z+l*Math.cos(h);!za.some(p=>Kn(u,d,p.pool)<.3)&&Math.hypot(u,d)<Ra&&r.set(u,ze(u,d),d)}c>7&&r.copy(n.mesh.position),i.userData.watch=n,gi(i,t,Math.min(1.35,c*2),n.offset,!0)}function Bv(n,e,t){let i=b.player.x,r=b.player.z,a=We.day<.35,s=[],o=null,c=5.2,l=null,h=12;for(let u of b.entities){if(u.type==="bone"||u.type==="food"){if(u.taken)continue;if(u.drop){Lv(u,n);continue}u.mesh.rotation.y+=n*(u.type==="bone"?1:.55),u.mesh.position.y=ze(u.x,u.z)+(u.type==="bone"?.6:.35)+Math.sin(e*2+u.phase)*(u.type==="bone"?.15:.06);let y=nt(u.x,u.z,i,r);y<c&&(c=y,o=u);continue}if(u.calf&&u.dead&&_f(u,n,e),u.dead){u.dying>0&&(u.dying-=n,gi(u.mesh,e,0,u.offset,!0),u.mesh.scale.setScalar(u.sp.size*Math.max(.01,at(u.dying,0,.42))),u.dying<=0&&(u.mesh.visible=!1,lt.remove(u.mesh)));continue}u.cd=Math.max(0,u.cd-n),u.callCd=Math.max(0,u.callCd-n),u.provoked=Math.max(0,u.provoked-n),u.pop=Math.max(0,u.pop-n*5);let d=i-u.x,p=r-u.z,g=Math.hypot(d,p),f=Math.atan2(d,p),_=u.sp,m=_.temper,v=null,x=0;if(!u.mesh.visible&&g<90&&(u.mesh.visible=!0),g>95){u.mesh.visible=!1,u.calf&&(u.calf.visible=!1);continue}if(u.watch=null,u.ally){s.push(u);let y=u.foe&&!u.foe.dead&&nt(u.foe.x,u.foe.z,i,r)<16?u.foe:null;if(y){let S=nt(y.x,y.z,u.x,u.z);v=Math.atan2(y.x-u.x,y.z-u.z),x=S>1.8+y.sp.size?_.speed*1.5:0,S<2.2+y.sp.size&&u.cd<=0&&(u.cd=1.1,u.pop=1,mn(u.mesh,"bite"),Gf(y,2+b.adapt.fang*2+Math.round(_.attack*.3),!1))}else{let S=s.length*1.3,M=i+Math.sin(Se.rotation.y+2.4+S)*3.2,C=r+Math.cos(Se.rotation.y+2.4+S)*3.2,U=nt(M,C,u.x,u.z);U>1&&(v=Math.atan2(M-u.x,C-u.z),x=Math.min(_.speed*1.8,U*1.6)),g>40&&(u.x=i+(Math.random()-.5)*4,u.z=r+(Math.random()-.5)*4)}}else if(u.mode==="listen")v=null,u.angle+=ar(u.angle,f)*(1-Math.exp(-6*n));else{let y="wander";if(m==="predator"){let S=(10+b.tier*1.5)*(a?1.5:1)*(t.sprinting?1.2:1);(g<S||u.provoked>0&&g<30)&&!t.atNest&&(y="chase")}else if(m==="territorial")(nt(i,r,u.homeX,u.homeZ)<7||u.provoked>0)&&!t.atNest&&g<20&&(y="chase");else if(m==="timid"){let S=(t.sprinting?10:6)+(b.genome.diet===2?3:0);(g<S||u.provoked>0)&&(y="flee")}else m==="curious"&&(u.provoked>0?y="flee":g<12&&g>3.4?y="approach":g<=3.4&&(y="idle"));y==="chase"&&nt(u.x,u.z,0,0)<Ur+1.5&&(y="wander"),u.mode=y,y==="chase"?(v=f,x=g>1.8+_.size?_.speed*(1+b.tier*.06)*(a?1.1:1):0,g<2.3+_.size*.8&&u.cd<=0&&(u.cd=1.25,mn(u.mesh,"bite"),mi.hurt(),Au(_.attack*(1+b.tier*.12),`${_.name} knocked you out!`),$n.burst(i,Se.position.y+1.4,r,16740440,8,3,2)),(!l||g<h)&&(l=u,h=g)):y==="flee"?(v=f+Math.PI,x=_.speed):y==="approach"?(v=f,x=_.speed*.5):y==="wander"&&([v,x]=Fv(u,a),u.detour>0&&x>0&&(u.detour-=n,v=u.avoidAngle))}if(v!=null&&(u.angle+=ar(u.angle,v)*(1-Math.exp(-5*n))),x>0){let y=u.x+Math.sin(u.angle)*x*n,S=u.z+Math.cos(u.angle)*x*n;Ol(y,S,.4*_.size)||Math.hypot(y,S)>Ra-1||za.some(C=>nt(y,S,C.x,C.z)<C.r+1)?(u.angle+=1.4,u.avoidAngle=u.angle,u.detour=.68):(u.x=y,u.z=S)}u.stride=Ht(u.stride,Math.min(1.2,x/4),1-Math.exp(-8*n)),u.mesh.position.set(u.x,ze(u.x,u.z),u.z),u.mesh.rotation.y=u.angle+Math.PI,u.mesh.scale.setScalar(_.size*(1+u.pop*.12)),u.mesh.userData.watch=u.foe||u.watch||b.player,u.mesh.userData.mood=u.foe||u.mode==="stalk"?"chase":u.mode==="escape"?"flee":u.mode,gi(u.mesh,e,u.stride,u.offset,!0),Ov(u,e+u.offset,n),_f(u,n,e),Dv(u,g),!u.ally&&g<c&&(c=g,o=u)}for(let u of s)(!u.foe||u.foe.dead)&&(u.foe=l||(b.target&&b.target.type==="creature"&&b.target.provoked>0&&!b.target.ally?b.target:null));b.target=o}function zv(){for(let n of b.entities)n.type!=="creature"||n.dead||b.journal.has(n.sp.id)||nt(n.x,n.z,b.player.x,b.player.z)<14&&(b.journal.add(n.sp.id),mi.discover(),pt(`New species logged: ${n.sp.name} (${Da[n.sp.temper].label.toLowerCase()})`,n.sp.temper==="predator"?"bad":""))}function kv(n){if(Mu-=n,Mu>0)return;Mu=15;let e=Math.random;b.entities=b.entities.filter(a=>(a.type==="bone"||a.type==="food")&&a.taken?(lt.remove(a.mesh),!1):!(a.type==="creature"&&a.dead&&a.dying<=0));let t=()=>{for(let a=0;a<20;a++){let s=Bs(e,10,78,6);if(nt(s.x,s.z,b.player.x,b.player.z)>25)return s}return Bs(e,10,78,6)},i=a=>b.entities.filter(s=>s.type===a&&!s.taken).length;for(;i("bone")<8;){let a=t();Nr("bone",a.x,a.z)}if(i("food")<30)for(let a=0;a<6;a++){let s=t();Nr("food",s.x,s.z,e()>.65?"meat":"plant")}b.entities.filter(a=>a.type==="creature"&&!a.dead&&!a.ally).length<22&&Nl(fn(e,b.species),e,30)}function Gv(n,e){if(b.screen!=="play"||b.paused||!Se)return;if(pn){gi(Se,e,0),pn.remaining-=n,pn.remaining<=0&&Rv(pn.message);return}b.stats.time+=n;let t=Pv(n,e);pn||(j0(n,e),Nu?.(n),Bv(n,e,t),zv(),kv(n),Ev(n),Av(),xu-=n,xu<=0&&(xu=.1,Cv(),Ba()),yu-=n,yu<=0&&(yu=10,Br()))}var im=[{label:"Light",ratio:1,shadow:512},{label:"Balanced",ratio:1.35,shadow:1024},{label:"High",ratio:1.75,shadow:2048}],zu={quality:"auto",level:1,elapsed:0,frames:0,fast:0};function Ru(n){let e=zu,t=im[n];e.level=n,e.frames=e.elapsed=e.fast=0,En.setPixelRatio(Math.min(devicePixelRatio,t.ratio)),En.setSize(innerWidth,innerHeight,!1),We.shadowSize=t.shadow;let i=We.sun?.shadow;i&&i.mapSize.x!==t.shadow&&(i.map?.dispose(),i.map=null,i.mapSize.set(t.shadow,t.shadow));for(let r of dt("[data-quality-status]"))r.textContent=t.label}function Hv(n){let e=zu;if(e.quality!=="auto"||document.hidden||b.paused||b.screen!=="play"||n<=0||(e.frames++,e.elapsed+=n,e.elapsed<3))return;let t=e.frames/e.elapsed;e.frames=e.elapsed=0,e.fast=t>54?e.fast+1:0,t<32&&e.level>0?Ru(e.level-1):e.fast>=4&&e.level<2&&Ru(e.level+1)}function xf(n){zu.quality=n;for(let t of dt("[data-quality]"))t.value=n;let e=innerWidth<800||navigator.hardwareConcurrency<=4?0:1;Ru(n==="auto"?e:Number(n));try{localStorage.setItem("oddkin-display",n)}catch{}}var It={active:!1,grid:!0,saved:null};function zl(n){n===It.active||b.screen!=="play"||n&&(b.paused||pn||Re.active)||(It.active=n,b.paused=n,Vs(),document.body.classList.toggle("photographing",n),W("#play-screen").inert=n,W("#photo-tools").classList.toggle("hidden",!n),W("#photo-grid").classList.toggle("hidden",!n||!It.grid),n?(It.saved={yaw:Me.yaw,pitch:Me.pitch,distance:Me.distance},W("#photo-distance").value=Me.distance,W("#photo-status").textContent="Drag to orbit \xB7 Arrows to fine-tune",W("#photo-exit").focus()):(Object.assign(Me,It.saved),W("#photo-btn").focus({preventScroll:!0})))}function Vv(){if(!It.active)return;let n=W("#photo-status");try{En.render(gn,Pt),on.toBlob(e=>{if(!e){n.textContent="Capture unavailable. Try again.";return}let t=URL.createObjectURL(e),i=document.createElement("a");i.download="Oddkin-"+At[b.planet].name+"-"+Date.now()+".png",i.href=t,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(t),3e4),n.textContent="PNG requested \xB7 "+on.width+" \xD7 "+on.height},"image/png")}catch{n.textContent="This browser could not capture the scene."}}function Wv(n){if(n.code==="Escape"||n.code==="KeyP"){n.preventDefault(),zl(!1);return}if(!(n.target instanceof HTMLInputElement)){if(n.code==="ArrowLeft")Me.yaw+=.065;else if(n.code==="ArrowRight")Me.yaw-=.065;else if(n.code==="ArrowUp")Me.pitch=rt(Me.pitch+.04,-.12,1.35);else if(n.code==="ArrowDown")Me.pitch=rt(Me.pitch-.04,-.12,1.35);else return;n.preventDefault()}}function Xv(){for(let e of dt("[data-quality]"))e.innerHTML='<option value="auto">Auto</option>'+im.map((t,i)=>'<option value="'+i+'">'+t.label+"</option>").join(""),e.onchange=()=>xf(e.value);let n;try{n=localStorage.getItem("oddkin-display")}catch{}xf(["0","1","2"].includes(n)?n:"auto"),W("#photo-btn").onclick=()=>zl(!0),W("#photo-exit").onclick=()=>zl(!1),W("#photo-save").onclick=Vv,W("#photo-distance").oninput=e=>{Me.distance=Number(e.target.value)},W("#photo-reset").onclick=()=>{Object.assign(Me,It.saved),W("#photo-distance").value=Me.distance},W("#photo-thirds").onclick=e=>{It.grid=!It.grid,e.currentTarget.setAttribute("aria-pressed",String(It.grid)),W("#photo-grid").classList.toggle("hidden",!It.grid)},W("#view-angle").onchange=e=>{let t=e.target.value;if(t==="free"){J.fixed=!1;return}J.fixed=!0,J.yaw={front:Math.PI,side:Math.PI/2,back:0,above:Math.PI+.45}[t],J.pitch=t==="above"?.94:.04,J.zoomTarget=7},W("#planet-list").onkeydown=e=>{let t={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.code];if(!t)return;e.preventDefault();let i=(b.planet+t+At.length)%At.length;Af(i),dt(".planet-option")[i].focus()}}function yf(n,e){let t=e.x-n.x,i=e.z-n.z,r=e.y-n.y,a=Math.hypot(t,i);if(a<.01)return 1;let s=1;for(let o of Or){let c=o.x-n.x,l=o.z-n.z,h=o.r+.36,u=(c*t+l*i)/a;if(u<0||u>a+h)continue;let d=(c*i-l*t)/a;if(Math.abs(d)>h)continue;let p=(u-Math.sqrt(h*h-d*d))/a;p>=s||p<0||n.y+r*p<o.top+.32&&(s=p)}for(let o=1;o<=12;o++){let c=o/12;if(c>s)break;if(n.y+r*c<ze(n.x+t*c,n.z+i*c)+.38){s=(o-1)/12;break}}return rt(s,Math.min(1,2.3/Math.hypot(t,r,i)),1)}var pi=new R,nr=new R;function jv(n){let{x:e,z:t}=b.player;pi.set(e,ze(e,t)+1.45*Fa()+.2,t),It.active||pi.addScaledVector(Me.velocity,.15);let i=Me.distance*(.9+Fa()*.12),r=Math.cos(Me.pitch)*i;nr.set(pi.x+Math.sin(Me.yaw)*r,pi.y+Math.sin(Me.pitch)*i,pi.z+Math.cos(Me.yaw)*r),nr.y=Math.max(nr.y,ze(nr.x,nr.z)+.55),nr.lerp(pi,1-yf(pi,nr)),Pt.position.lerp(nr,1-Math.exp(-10*n)),Pt.position.lerp(pi,1-yf(pi,Pt.position)),Pt.position.y=Math.max(Pt.position.y,ze(Pt.position.x,Pt.position.z)+.45),Pt.lookAt(pi)}var Mf=performance.now(),rm=0;function am(n){requestAnimationFrame(am),rm++;let e=Math.min((n-Mf)/1e3,.05);Mf=n,Hv(e);let t=n/1e3;Cu(e),Df?.(e),Gv(e,t),b.paused||$n.update(e),b.screen==="play"&&Se?jv(e):(Se&&b.screen==="planet"&&gi(Se,t,0),b.screen==="creator"?(Pt.position.set(0,3.6,9),Pt.lookAt(0,3.3,-8)):(Pt.position.set(Math.sin(t*.08)*18,10,Math.cos(t*.08)*18),Pt.lookAt(0,1.5,0))),We.drawLighting?.(),En.render(gn,Pt),tv(t)}addEventListener("resize",()=>{Pt.aspect=innerWidth/innerHeight,Pt.updateProjectionMatrix(),En.setSize(innerWidth,innerHeight,!1)});En.setSize(innerWidth,innerHeight,!1);location.hash==="#debug"&&(window.oddkin={state:b,call:Re,interact:Di,openEvolution:Fu,applyEvolution:kf,startCall:Vf,callPress:Xf,inZone:Wf,ADAPTATIONS:Ca,frames:()=>rm});ev();J0();Xv();Hs(!1);requestAnimationFrame(am);})();
/**
 * @license
 * Copyright 2010-2026 Three.js Authors
 * SPDX-License-Identifier: MIT
 */
