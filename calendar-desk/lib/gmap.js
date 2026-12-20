// Google 地圖（Maps JavaScript API）包成跟原本地圖一樣的用法，地圖的其他程式不用改。
// 地圖圖片由 Google 自己直接下載、自己留快取，放大縮小只補缺的那幾塊，所以很順。
// 計費只算「地圖打開一次」，拖動、放大縮小不另外算。
const ll2=a=>({lat:+a[1],lng:+a[0]});
// 深紫色地圖（跟書桌同一套顏色）
export const STYLE=[{elementType:'geometry',stylers:[{color:'#2a1a52'}]},{elementType:'labels.text.fill',stylers:[{color:'#d8ccf2'}]},{elementType:'labels.text.stroke',stylers:[{color:'#22144a'}]},
 {featureType:'administrative',elementType:'geometry',stylers:[{color:'#4a3480'}]},{featureType:'poi',elementType:'geometry',stylers:[{color:'#33225e'}]},{featureType:'poi',elementType:'labels.text.fill',stylers:[{color:'#c9b6f0'}]},
 {featureType:'poi.park',elementType:'geometry',stylers:[{color:'#2f4a3c'}]},{featureType:'road',elementType:'geometry',stylers:[{color:'#4a3480'}]},{featureType:'road',elementType:'geometry.stroke',stylers:[{color:'#3a2868'}]},
 {featureType:'road.arterial',elementType:'geometry',stylers:[{color:'#5c4396'}]},{featureType:'road.highway',elementType:'geometry',stylers:[{color:'#8a5aa8'}]},{featureType:'road.highway',elementType:'geometry.stroke',stylers:[{color:'#6b3f8a'}]},
 {featureType:'road',elementType:'labels.text.fill',stylers:[{color:'#c9b6f0'}]},{featureType:'transit.line',elementType:'geometry',stylers:[{color:'#8f6fe0'}]},{featureType:'transit.station',elementType:'labels.text.fill',stylers:[{color:'#e8deff'}]},
 {featureType:'water',elementType:'geometry',stylers:[{color:'#2c3f7a'}]},{featureType:'water',elementType:'labels.text.fill',stylers:[{color:'#9fb4ff'}]},{featureType:'landscape.man_made',elementType:'geometry',stylers:[{color:'#30205a'}]}];
export function loadScript(key,ms=9000){return new Promise((ok,no)=>{if(window.google?.maps?.Map)return ok(window.google.maps);const cb='__gm'+Date.now();const t=setTimeout(()=>{delete window[cb];no(new Error('Google 地圖載入逾時'))},ms);
 window[cb]=()=>{clearTimeout(t);delete window[cb];ok(window.google.maps)};window.gm_authFailure=()=>{clearTimeout(t);no(new Error('Google 地圖金鑰不能用'))};
 const s=document.createElement('script');s.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&language=zh-TW&region=TW&loading=async&callback=${cb}`;s.async=true;s.onerror=()=>{clearTimeout(t);no(new Error('連不到 Google 地圖'))};document.head.append(s)})}
// 跟原本地圖一樣的 LngLatBounds
class Bounds{constructor(a,b){this.w=Infinity;this.s=Infinity;this.e=-Infinity;this.n=-Infinity;if(a)this.extend(a);if(b)this.extend(b)}extend(p){this.w=Math.min(this.w,p[0]);this.e=Math.max(this.e,p[0]);this.s=Math.min(this.s,p[1]);this.n=Math.max(this.n,p[1]);return this}}
export function makeLib(G){
 // 把一個 HTML 元素釘在地圖上的某一點（下緣對齊或置中）
 class Pin extends G.OverlayView{constructor(el,anchor){super();this.el=el;this.anchor=anchor||'center';this.ll=null;el.style.position='absolute';el.style.zIndex=el.style.zIndex||2}
  onAdd(){this.getPanes().overlayMouseTarget.append(this.el);G.OverlayView.preventMapHitsAndGesturesFrom(this.el)}
  draw(){if(!this.ll)return;const p=this.getProjection()?.fromLatLngToDivPixel(new G.LatLng(this.ll.lat,this.ll.lng));if(!p)return;const w=this.el.offsetWidth,h=this.el.offsetHeight;
   this.el.style.left=(p.x-(this.anchor=='bottom'?Math.min(w,(this.el.firstElementChild?.offsetWidth||w))/2:w/2))+'px';this.el.style.top=(p.y-(this.anchor=='bottom'?h:h/2))+'px'}
  onRemove(){this.el.remove()}}
 class Marker{constructor({element,anchor}={}){this.el=element||document.createElement('div');this.o=new Pin(this.el,anchor)}
  setLngLat(a){this.o.ll=ll2(a);this.o.draw();return this}addTo(m){this.o.setMap(m.g);return this}remove(){this.o.setMap(null);return this}getElement(){return this.el}}
 return{Marker,LngLatBounds:Bounds}}
// 跟原本地圖一樣的 Map（只做地圖其他程式用到的部分）
export class GMap{constructor(G,el,{center,zoom,onPlace}){this.G=G;this.g=new G.Map(el,{center:ll2(center),zoom,styles:STYLE,disableDefaultUI:true,clickableIcons:true,gestureHandling:'greedy',backgroundColor:'#2a1a52',keyboardShortcuts:false});
  this.h={};this.line=null;this.lineBg=null;this.g.addListener('idle',()=>this.fire('moveend'));
  // 點地圖上 Google 自己標的店：不跳 Google 的小視窗，改成在書桌上打開那間
  this.g.addListener('click',e=>{if(e.placeId){e.stop();onPlace?.(e.placeId)}});
  G.event.addListenerOnce(this.g,'tilesloaded',()=>this.fire('load'))}
 on(k,f){(this.h[k]||=[]).push(f);return this}once(k,f){const w=(...a)=>{this.h[k]=this.h[k].filter(x=>x!=w);f(...a)};return this.on(k,w)}fire(k,...a){(this.h[k]||[]).slice().forEach(f=>f(...a))}
 fitBounds(b,o={}){const p=o.padding??40,pad=typeof p=='number'?{top:p,right:p,bottom:p,left:p}:p;if(!isFinite(b.w))return;if(b.w==b.e&&b.s==b.n){this.g.panTo({lat:b.s,lng:b.w});this.g.setZoom(o.maxZoom||16);return}
  this.g.fitBounds({west:b.w,east:b.e,south:b.s,north:b.n},pad);if(o.maxZoom)this.G.event.addListenerOnce(this.g,'idle',()=>{if(this.g.getZoom()>o.maxZoom)this.g.setZoom(o.maxZoom)})}
 flyTo({center,zoom}){this.g.panTo(ll2(center));if(zoom)this.g.setZoom(Math.round(zoom))}
 getZoom(){return this.g.getZoom()}getCenter(){const c=this.g.getCenter();return{toArray:()=>[c.lng(),c.lat()]}}
 // 經緯度 → 畫面上的位置（分群用）
 project(a){const pr=this.g.getProjection(),b=this.g.getBounds();if(!pr||!b)return{x:0,y:0};const s=2**this.g.getZoom(),tl=pr.fromLatLngToPoint(new this.G.LatLng(b.getNorthEast().lat(),b.getSouthWest().lng())),w=pr.fromLatLngToPoint(new this.G.LatLng(+a[1],+a[0]));return{x:(w.x-tl.x)*s,y:(w.y-tl.y)*s}}
 zoomIn(){this.g.setZoom(this.g.getZoom()+1)}zoomOut(){this.g.setZoom(this.g.getZoom()-1)}resize(){}
 getCanvas(){return{style:{}}}hasImage(){return true}addImage(){}setPaintProperty(){}
 // 路線：白色底線＋紫粉色線
 getSource(id){if(id!='r')return null;return{setData:d=>{this.line?.setMap(null);this.lineBg?.setMap(null);this.line=this.lineBg=null;const c=d?.geometry?.coordinates;if(!c?.length)return;const path=c.map(ll2);
  this.lineBg=new this.G.Polyline({path,map:this.g,strokeColor:'#1c1040',strokeWeight:11,strokeOpacity:.9});this.line=new this.G.Polyline({path,map:this.g,strokeColor:'#ec86b8',strokeWeight:6,strokeOpacity:1})}}}}
