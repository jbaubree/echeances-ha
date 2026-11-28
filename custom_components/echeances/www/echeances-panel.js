/******************************************************************************
Copyright (c) Microsoft Corporation.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
***************************************************************************** */
/* global Reflect, Promise, SuppressedError, Symbol, Iterator */


function __decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}

typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};

/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const t$2=globalThis,e$4=t$2.ShadowRoot&&(void 0===t$2.ShadyCSS||t$2.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,s$2=Symbol(),o$4=new WeakMap;let n$3 = class n{constructor(t,e,o){if(this._$cssResult$=true,o!==s$2)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e;}get styleSheet(){let t=this.o;const s=this.t;if(e$4&&void 0===t){const e=void 0!==s&&1===s.length;e&&(t=o$4.get(s)),void 0===t&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),e&&o$4.set(s,t));}return t}toString(){return this.cssText}};const r$4=t=>new n$3("string"==typeof t?t:t+"",void 0,s$2),i$3=(t,...e)=>{const o=1===t.length?t[0]:e.reduce((e,s,o)=>e+(t=>{if(true===t._$cssResult$)return t.cssText;if("number"==typeof t)return t;throw Error("Value passed to 'css' function must be a 'css' function result: "+t+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+t[o+1],t[0]);return new n$3(o,t,s$2)},S$1=(s,o)=>{if(e$4)s.adoptedStyleSheets=o.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(const e of o){const o=document.createElement("style"),n=t$2.litNonce;void 0!==n&&o.setAttribute("nonce",n),o.textContent=e.cssText,s.appendChild(o);}},c$2=e$4?t=>t:t=>t instanceof CSSStyleSheet?(t=>{let e="";for(const s of t.cssRules)e+=s.cssText;return r$4(e)})(t):t;

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const{is:i$2,defineProperty:e$3,getOwnPropertyDescriptor:h$1,getOwnPropertyNames:r$3,getOwnPropertySymbols:o$3,getPrototypeOf:n$2}=Object,a$1=globalThis,c$1=a$1.trustedTypes,l$1=c$1?c$1.emptyScript:"",p$1=a$1.reactiveElementPolyfillSupport,d$1=(t,s)=>t,u$1={toAttribute(t,s){switch(s){case Boolean:t=t?l$1:null;break;case Object:case Array:t=null==t?t:JSON.stringify(t);}return t},fromAttribute(t,s){let i=t;switch(s){case Boolean:i=null!==t;break;case Number:i=null===t?null:Number(t);break;case Object:case Array:try{i=JSON.parse(t);}catch(t){i=null;}}return i}},f$1=(t,s)=>!i$2(t,s),b$1={attribute:true,type:String,converter:u$1,reflect:false,useDefault:false,hasChanged:f$1};Symbol.metadata??=Symbol("metadata"),a$1.litPropertyMetadata??=new WeakMap;let y$1 = class y extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t);}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,s=b$1){if(s.state&&(s.attribute=false),this._$Ei(),this.prototype.hasOwnProperty(t)&&((s=Object.create(s)).wrapped=true),this.elementProperties.set(t,s),!s.noAccessor){const i=Symbol(),h=this.getPropertyDescriptor(t,i,s);void 0!==h&&e$3(this.prototype,t,h);}}static getPropertyDescriptor(t,s,i){const{get:e,set:r}=h$1(this.prototype,t)??{get(){return this[s]},set(t){this[s]=t;}};return {get:e,set(s){const h=e?.call(this);r?.call(this,s),this.requestUpdate(t,h,i);},configurable:true,enumerable:true}}static getPropertyOptions(t){return this.elementProperties.get(t)??b$1}static _$Ei(){if(this.hasOwnProperty(d$1("elementProperties")))return;const t=n$2(this);t.finalize(),void 0!==t.l&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties);}static finalize(){if(this.hasOwnProperty(d$1("finalized")))return;if(this.finalized=true,this._$Ei(),this.hasOwnProperty(d$1("properties"))){const t=this.properties,s=[...r$3(t),...o$3(t)];for(const i of s)this.createProperty(i,t[i]);}const t=this[Symbol.metadata];if(null!==t){const s=litPropertyMetadata.get(t);if(void 0!==s)for(const[t,i]of s)this.elementProperties.set(t,i);}this._$Eh=new Map;for(const[t,s]of this.elementProperties){const i=this._$Eu(t,s);void 0!==i&&this._$Eh.set(i,t);}this.elementStyles=this.finalizeStyles(this.styles);}static finalizeStyles(s){const i=[];if(Array.isArray(s)){const e=new Set(s.flat(1/0).reverse());for(const s of e)i.unshift(c$2(s));}else void 0!==s&&i.push(c$2(s));return i}static _$Eu(t,s){const i=s.attribute;return  false===i?void 0:"string"==typeof i?i:"string"==typeof t?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=false,this.hasUpdated=false,this._$Em=null,this._$Ev();}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this));}addController(t){(this._$EO??=new Set).add(t),void 0!==this.renderRoot&&this.isConnected&&t.hostConnected?.();}removeController(t){this._$EO?.delete(t);}_$E_(){const t=new Map,s=this.constructor.elementProperties;for(const i of s.keys())this.hasOwnProperty(i)&&(t.set(i,this[i]),delete this[i]);t.size>0&&(this._$Ep=t);}createRenderRoot(){const t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return S$1(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(true),this._$EO?.forEach(t=>t.hostConnected?.());}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.());}attributeChangedCallback(t,s,i){this._$AK(t,i);}_$ET(t,s){const i=this.constructor.elementProperties.get(t),e=this.constructor._$Eu(t,i);if(void 0!==e&&true===i.reflect){const h=(void 0!==i.converter?.toAttribute?i.converter:u$1).toAttribute(s,i.type);this._$Em=t,null==h?this.removeAttribute(e):this.setAttribute(e,h),this._$Em=null;}}_$AK(t,s){const i=this.constructor,e=i._$Eh.get(t);if(void 0!==e&&this._$Em!==e){const t=i.getPropertyOptions(e),h="function"==typeof t.converter?{fromAttribute:t.converter}:void 0!==t.converter?.fromAttribute?t.converter:u$1;this._$Em=e;const r=h.fromAttribute(s,t.type);this[e]=r??this._$Ej?.get(e)??r,this._$Em=null;}}requestUpdate(t,s,i,e=false,h){if(void 0!==t){const r=this.constructor;if(false===e&&(h=this[t]),i??=r.getPropertyOptions(t),!((i.hasChanged??f$1)(h,s)||i.useDefault&&i.reflect&&h===this._$Ej?.get(t)&&!this.hasAttribute(r._$Eu(t,i))))return;this.C(t,s,i);} false===this.isUpdatePending&&(this._$ES=this._$EP());}C(t,s,{useDefault:i,reflect:e,wrapped:h},r){i&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,r??s??this[t]),true!==h||void 0!==r)||(this._$AL.has(t)||(this.hasUpdated||i||(s=void 0),this._$AL.set(t,s)),true===e&&this._$Em!==t&&(this._$Eq??=new Set).add(t));}async _$EP(){this.isUpdatePending=true;try{await this._$ES;}catch(t){Promise.reject(t);}const t=this.scheduleUpdate();return null!=t&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(const[t,s]of this._$Ep)this[t]=s;this._$Ep=void 0;}const t=this.constructor.elementProperties;if(t.size>0)for(const[s,i]of t){const{wrapped:t}=i,e=this[s];true!==t||this._$AL.has(s)||void 0===e||this.C(s,void 0,i,e);}}let t=false;const s=this._$AL;try{t=this.shouldUpdate(s),t?(this.willUpdate(s),this._$EO?.forEach(t=>t.hostUpdate?.()),this.update(s)):this._$EM();}catch(s){throw t=false,this._$EM(),s}t&&this._$AE(s);}willUpdate(t){}_$AE(t){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=true,this.firstUpdated(t)),this.updated(t);}_$EM(){this._$AL=new Map,this.isUpdatePending=false;}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return  true}update(t){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM();}updated(t){}firstUpdated(t){}};y$1.elementStyles=[],y$1.shadowRootOptions={mode:"open"},y$1[d$1("elementProperties")]=new Map,y$1[d$1("finalized")]=new Map,p$1?.({ReactiveElement:y$1}),(a$1.reactiveElementVersions??=[]).push("2.1.2");

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const t$1=globalThis,i$1=t=>t,s$1=t$1.trustedTypes,e$2=s$1?s$1.createPolicy("lit-html",{createHTML:t=>t}):void 0,h="$lit$",o$2=`lit$${Math.random().toFixed(9).slice(2)}$`,n$1="?"+o$2,r$2=`<${n$1}>`,l=document,c=()=>l.createComment(""),a=t=>null===t||"object"!=typeof t&&"function"!=typeof t,u=Array.isArray,d=t=>u(t)||"function"==typeof t?.[Symbol.iterator],f="[ \t\n\f\r]",v=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,_=/-->/g,m=/>/g,p=RegExp(`>|${f}(?:([^\\s"'>=/]+)(${f}*=${f}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,"g"),g=/'/g,$=/"/g,y=/^(?:script|style|textarea|title)$/i,x=t=>(i,...s)=>({_$litType$:t,strings:i,values:s}),b=x(1),E=Symbol.for("lit-noChange"),A=Symbol.for("lit-nothing"),C=new WeakMap,P=l.createTreeWalker(l,129);function V(t,i){if(!u(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return void 0!==e$2?e$2.createHTML(i):i}const N=(t,i)=>{const s=t.length-1,e=[];let n,l=2===i?"<svg>":3===i?"<math>":"",c=v;for(let i=0;i<s;i++){const s=t[i];let a,u,d=-1,f=0;for(;f<s.length&&(c.lastIndex=f,u=c.exec(s),null!==u);)f=c.lastIndex,c===v?"!--"===u[1]?c=_:void 0!==u[1]?c=m:void 0!==u[2]?(y.test(u[2])&&(n=RegExp("</"+u[2],"g")),c=p):void 0!==u[3]&&(c=p):c===p?">"===u[0]?(c=n??v,d=-1):void 0===u[1]?d=-2:(d=c.lastIndex-u[2].length,a=u[1],c=void 0===u[3]?p:'"'===u[3]?$:g):c===$||c===g?c=p:c===_||c===m?c=v:(c=p,n=void 0);const x=c===p&&t[i+1].startsWith("/>")?" ":"";l+=c===v?s+r$2:d>=0?(e.push(a),s.slice(0,d)+h+s.slice(d)+o$2+x):s+o$2+(-2===d?i:x);}return [V(t,l+(t[s]||"<?>")+(2===i?"</svg>":3===i?"</math>":"")),e]};class S{constructor({strings:t,_$litType$:i},e){let r;this.parts=[];let l=0,a=0;const u=t.length-1,d=this.parts,[f,v]=N(t,i);if(this.el=S.createElement(f,e),P.currentNode=this.el.content,2===i||3===i){const t=this.el.content.firstChild;t.replaceWith(...t.childNodes);}for(;null!==(r=P.nextNode())&&d.length<u;){if(1===r.nodeType){if(r.hasAttributes())for(const t of r.getAttributeNames())if(t.endsWith(h)){const i=v[a++],s=r.getAttribute(t).split(o$2),e=/([.?@])?(.*)/.exec(i);d.push({type:1,index:l,name:e[2],strings:s,ctor:"."===e[1]?I:"?"===e[1]?L:"@"===e[1]?z:H}),r.removeAttribute(t);}else t.startsWith(o$2)&&(d.push({type:6,index:l}),r.removeAttribute(t));if(y.test(r.tagName)){const t=r.textContent.split(o$2),i=t.length-1;if(i>0){r.textContent=s$1?s$1.emptyScript:"";for(let s=0;s<i;s++)r.append(t[s],c()),P.nextNode(),d.push({type:2,index:++l});r.append(t[i],c());}}}else if(8===r.nodeType)if(r.data===n$1)d.push({type:2,index:l});else {let t=-1;for(;-1!==(t=r.data.indexOf(o$2,t+1));)d.push({type:7,index:l}),t+=o$2.length-1;}l++;}}static createElement(t,i){const s=l.createElement("template");return s.innerHTML=t,s}}function M(t,i,s=t,e){if(i===E)return i;let h=void 0!==e?s._$Co?.[e]:s._$Cl;const o=a(i)?void 0:i._$litDirective$;return h?.constructor!==o&&(h?._$AO?.(false),void 0===o?h=void 0:(h=new o(t),h._$AT(t,s,e)),void 0!==e?(s._$Co??=[])[e]=h:s._$Cl=h),void 0!==h&&(i=M(t,h._$AS(t,i.values),h,e)),i}class R{constructor(t,i){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=i;}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){const{el:{content:i},parts:s}=this._$AD,e=(t?.creationScope??l).importNode(i,true);P.currentNode=e;let h=P.nextNode(),o=0,n=0,r=s[0];for(;void 0!==r;){if(o===r.index){let i;2===r.type?i=new k(h,h.nextSibling,this,t):1===r.type?i=new r.ctor(h,r.name,r.strings,this,t):6===r.type&&(i=new Z(h,this,t)),this._$AV.push(i),r=s[++n];}o!==r?.index&&(h=P.nextNode(),o++);}return P.currentNode=l,e}p(t){let i=0;for(const s of this._$AV) void 0!==s&&(void 0!==s.strings?(s._$AI(t,s,i),i+=s.strings.length-2):s._$AI(t[i])),i++;}}class k{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,i,s,e){this.type=2,this._$AH=A,this._$AN=void 0,this._$AA=t,this._$AB=i,this._$AM=s,this.options=e,this._$Cv=e?.isConnected??true;}get parentNode(){let t=this._$AA.parentNode;const i=this._$AM;return void 0!==i&&11===t?.nodeType&&(t=i.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,i=this){t=M(this,t,i),a(t)?t===A||null==t||""===t?(this._$AH!==A&&this._$AR(),this._$AH=A):t!==this._$AH&&t!==E&&this._(t):void 0!==t._$litType$?this.$(t):void 0!==t.nodeType?this.T(t):d(t)?this.k(t):this._(t);}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t));}_(t){this._$AH!==A&&a(this._$AH)?this._$AA.nextSibling.data=t:this.T(l.createTextNode(t)),this._$AH=t;}$(t){const{values:i,_$litType$:s}=t,e="number"==typeof s?this._$AC(t):(void 0===s.el&&(s.el=S.createElement(V(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===e)this._$AH.p(i);else {const t=new R(e,this),s=t.u(this.options);t.p(i),this.T(s),this._$AH=t;}}_$AC(t){let i=C.get(t.strings);return void 0===i&&C.set(t.strings,i=new S(t)),i}k(t){u(this._$AH)||(this._$AH=[],this._$AR());const i=this._$AH;let s,e=0;for(const h of t)e===i.length?i.push(s=new k(this.O(c()),this.O(c()),this,this.options)):s=i[e],s._$AI(h),e++;e<i.length&&(this._$AR(s&&s._$AB.nextSibling,e),i.length=e);}_$AR(t=this._$AA.nextSibling,s){for(this._$AP?.(false,true,s);t!==this._$AB;){const s=i$1(t).nextSibling;i$1(t).remove(),t=s;}}setConnected(t){ void 0===this._$AM&&(this._$Cv=t,this._$AP?.(t));}}class H{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,i,s,e,h){this.type=1,this._$AH=A,this._$AN=void 0,this.element=t,this.name=i,this._$AM=e,this.options=h,s.length>2||""!==s[0]||""!==s[1]?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=A;}_$AI(t,i=this,s,e){const h=this.strings;let o=false;if(void 0===h)t=M(this,t,i,0),o=!a(t)||t!==this._$AH&&t!==E,o&&(this._$AH=t);else {const e=t;let n,r;for(t=h[0],n=0;n<h.length-1;n++)r=M(this,e[s+n],i,n),r===E&&(r=this._$AH[n]),o||=!a(r)||r!==this._$AH[n],r===A?t=A:t!==A&&(t+=(r??"")+h[n+1]),this._$AH[n]=r;}o&&!e&&this.j(t);}j(t){t===A?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"");}}class I extends H{constructor(){super(...arguments),this.type=3;}j(t){this.element[this.name]=t===A?void 0:t;}}class L extends H{constructor(){super(...arguments),this.type=4;}j(t){this.element.toggleAttribute(this.name,!!t&&t!==A);}}class z extends H{constructor(t,i,s,e,h){super(t,i,s,e,h),this.type=5;}_$AI(t,i=this){if((t=M(this,t,i,0)??A)===E)return;const s=this._$AH,e=t===A&&s!==A||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,h=t!==A&&(s===A||e);e&&this.element.removeEventListener(this.name,this,s),h&&this.element.addEventListener(this.name,this,t),this._$AH=t;}handleEvent(t){"function"==typeof this._$AH?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t);}}class Z{constructor(t,i,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=i,this.options=s;}get _$AU(){return this._$AM._$AU}_$AI(t){M(this,t);}}const B=t$1.litHtmlPolyfillSupport;B?.(S,k),(t$1.litHtmlVersions??=[]).push("3.3.3");const D=(t,i,s)=>{const e=s?.renderBefore??i;let h=e._$litPart$;if(void 0===h){const t=s?.renderBefore??null;e._$litPart$=h=new k(i.insertBefore(c(),t),t,void 0,s??{});}return h._$AI(t),h};

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const s=globalThis;class i extends y$1{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0;}createRenderRoot(){const t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){const r=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=D(r,this.renderRoot,this.renderOptions);}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(true);}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(false);}render(){return E}}i._$litElement$=true,i["finalized"]=true,s.litElementHydrateSupport?.({LitElement:i});const o$1=s.litElementPolyfillSupport;o$1?.({LitElement:i});(s.litElementVersions??=[]).push("4.2.2");

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const t=t=>(e,o)=>{ void 0!==o?o.addInitializer(()=>{customElements.define(t,e);}):customElements.define(t,e);};

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const o={attribute:true,type:String,converter:u$1,reflect:false,hasChanged:f$1},r$1=(t=o,e,r)=>{const{kind:n,metadata:i}=r;let s=globalThis.litPropertyMetadata.get(i);if(void 0===s&&globalThis.litPropertyMetadata.set(i,s=new Map),"setter"===n&&((t=Object.create(t)).wrapped=true),s.set(r.name,t),"accessor"===n){const{name:o}=r;return {set(r){const n=e.get.call(this);e.set.call(this,r),this.requestUpdate(o,n,t,true,r);},init(e){return void 0!==e&&this.C(o,void 0,t,e),e}}}if("setter"===n){const{name:o}=r;return function(r){const n=this[o];e.call(this,r),this.requestUpdate(o,n,t,true,r);}}throw Error("Unsupported decorator location: "+n)};function n(t){return (e,o)=>"object"==typeof o?r$1(t,e,o):((t,e,o)=>{const r=e.hasOwnProperty(o);return e.constructor.createProperty(o,t),r?Object.getOwnPropertyDescriptor(e,o):void 0})(t,e,o)}

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function r(r){return n({...r,state:true,attribute:false})}

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const e$1=(e,t,c)=>(c.configurable=true,c.enumerable=true,Reflect.decorate&&"object"!=typeof t&&Object.defineProperty(e,t,c),c);

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function e(e,r){return (n,s,i)=>{const o=t=>t.renderRoot?.querySelector(e)??null;return e$1(n,s,{get(){return o(this)}})}}

const UPDATED_EVENT = "echeances_updated";
async function listEcheances(hass) {
    const result = await hass.callWS({
        type: "echeances/list",
    });
    return result.echeances;
}
/**
 * Subscribe to the echeances_updated bus event (fired by services + the WS
 * commands after every mutation). Returns an unsubscribe callable; callers
 * MUST invoke it when the component unmounts.
 */
async function subscribeToUpdates(hass, onChange) {
    return hass.connection.subscribeEvents(() => onChange(), UPDATED_EVENT);
}
async function createEcheance(hass, payload) {
    const result = await hass.callWS({
        type: "echeances/create",
        ...payload,
    });
    return result.echeance;
}
async function updateEcheance(hass, id, patch) {
    const result = await hass.callWS({
        type: "echeances/update",
        echeance_id: id,
        ...patch,
    });
    return result.echeance;
}
async function renewEcheance(hass, id) {
    const result = await hass.callWS({
        type: "echeances/renew",
        echeance_id: id,
    });
    return result.echeance;
}
async function snoozeEcheance(hass, id, days = 7) {
    const result = await hass.callWS({
        type: "echeances/snooze",
        echeance_id: id,
        days,
    });
    return result.echeance;
}
async function deleteEcheance(hass, id) {
    await hass.callWS({
        type: "echeances/delete",
        echeance_id: id,
    });
}

/** Date / status / amount formatting helpers (French locale). */
/** Parse an ISO "YYYY-MM-DD" into a Date at local midnight. */
function parseIsoDate(iso) {
    return new Date(`${iso}T00:00:00`);
}
/** DD/MM/YYYY (French short date). */
function formatDateFR(iso) {
    return parseIsoDate(iso).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}
/** Days between `isoDate` and today (today-local midnight). Negative = overdue. */
function daysUntil(iso) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = parseIsoDate(iso);
    const ms = due.getTime() - today.getTime();
    return Math.round(ms / (1000 * 60 * 60 * 24));
}
/** Pick a severity bucket from a delta in days. */
function severityFromDelta(delta) {
    if (delta < 0)
        return "overdue";
    if (delta <= 7)
        return "imminent";
    if (delta <= 30)
        return "upcoming";
    return "future";
}
/** Short label for the status chip. "J-N" convention: N days before the due date. */
function statusLabel(delta) {
    if (delta < 0)
        return `Retard ${-delta}j`;
    if (delta === 0)
        return "Aujourd'hui";
    return `J-${delta}`;
}
/** Format an amount in euros, French style ("420,50 €" / "1 234,00 €"). null → "". */
function formatAmount(amount) {
    if (amount == null)
        return "";
    return amount.toLocaleString("fr-FR", {
        style: "currency",
        currency: "EUR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

let EcheanceStatusChip = class EcheanceStatusChip extends i {
    constructor() {
        super(...arguments);
        this.delta = 0;
    }
    render() {
        const severity = severityFromDelta(this.delta);
        // Reflect severity as an attribute so the host-level CSS picks the right palette.
        this.setAttribute("severity", severity);
        return b `${statusLabel(this.delta)}`;
    }
};
EcheanceStatusChip.styles = i$3 `
    :host {
      display: inline-flex;
      align-items: center;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 500;
      line-height: 1.5;
      border: 1px solid transparent;
      white-space: nowrap;
    }
    :host([severity="overdue"]) {
      background: rgba(var(--rgb-error-color, 219, 68, 55), 0.15);
      color: var(--error-color, #db4437);
      border-color: var(--error-color, #db4437);
    }
    :host([severity="imminent"]) {
      background: rgba(var(--rgb-warning-color, 255, 160, 0), 0.18);
      color: var(--warning-color, #ffa000);
      border-color: var(--warning-color, #ffa000);
    }
    :host([severity="upcoming"]) {
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.14);
      color: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4);
    }
    :host([severity="future"]) {
      background: var(--divider-color, rgba(0, 0, 0, 0.08));
      color: var(--secondary-text-color, #727272);
      border-color: transparent;
    }
  `;
__decorate([
    n({ type: Number })
], EcheanceStatusChip.prototype, "delta", void 0);
EcheanceStatusChip = __decorate([
    t("echeance-status-chip")
], EcheanceStatusChip);

let EcheanceRow = class EcheanceRow extends i {
    constructor() {
        super(...arguments);
        this._menuOpen = false;
        /** Any click outside the row's shadow boundary closes the menu. */
        this._onDocumentClick = (e) => {
            if (!this._menuOpen)
                return;
            const path = e.composedPath();
            if (!path.includes(this))
                this._menuOpen = false;
        };
    }
    connectedCallback() {
        super.connectedCallback();
        document.addEventListener("click", this._onDocumentClick);
    }
    disconnectedCallback() {
        super.disconnectedCallback();
        document.removeEventListener("click", this._onDocumentClick);
    }
    _emit(type) {
        this.dispatchEvent(new CustomEvent(type, {
            detail: this.echeance,
            bubbles: true,
            composed: true,
        }));
    }
    _onRowActivate(e) {
        // Row body click = edit. ⋮ button + menu items stopPropagation themselves.
        e.stopPropagation();
        this._emit("edit-echeance");
    }
    _onRowKeydown(e) {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this._onRowActivate(e);
        }
    }
    _onMenuButtonClick(e) {
        e.stopPropagation();
        this._menuOpen = !this._menuOpen;
    }
    _onMenuAction(type, e) {
        e.stopPropagation();
        this._menuOpen = false;
        this._emit(type);
    }
    _renderMeta() {
        const e = this.echeance;
        const parts = [];
        if (e.category)
            parts.push(e.category);
        parts.push(formatDateFR(e.due_date));
        if (e.recurrence) {
            const u = e.recurrence.unit === "months" ? "mois" : "an(s)";
            parts.push(`tous les ${e.recurrence.value} ${u}`);
        }
        return b `
      ${e.recurrence ? b `<span class="recurrence-dot"></span>` : ""}
      ${parts.join(" · ")}
    `;
    }
    render() {
        const delta = daysUntil(this.echeance.due_date);
        const isRecurrent = !!this.echeance.recurrence;
        return b `
      <div
        class="row"
        role="button"
        tabindex="0"
        @click=${this._onRowActivate}
        @keydown=${this._onRowKeydown}
      >
        <echeance-status-chip .delta=${delta}></echeance-status-chip>
        <div class="main">
          <div class="name">${this.echeance.name}</div>
          <div class="meta">${this._renderMeta()}</div>
        </div>
        <div class="amount">${formatAmount(this.echeance.amount)}</div>
        <div class="menu-wrapper">
          <button
            class="menu-button"
            type="button"
            aria-label="Actions"
            aria-haspopup="menu"
            aria-expanded=${this._menuOpen}
            @click=${this._onMenuButtonClick}
          >
            ⋮
          </button>
          ${this._menuOpen
            ? b `
                <div class="menu" role="menu">
                  <button
                    role="menuitem"
                    type="button"
                    @click=${(e) => this._onMenuAction("edit-echeance", e)}
                  >
                    Modifier
                  </button>
                  <button
                    role="menuitem"
                    type="button"
                    ?disabled=${!isRecurrent}
                    title=${!isRecurrent
                ? "Échéance non récurrente"
                : ""}
                    @click=${(e) => isRecurrent && this._onMenuAction("renew-echeance", e)}
                  >
                    Renouveler
                  </button>
                  <button
                    role="menuitem"
                    type="button"
                    @click=${(e) => this._onMenuAction("snooze-echeance", e)}
                  >
                    Reporter 7j
                  </button>
                  <button
                    class="danger"
                    role="menuitem"
                    type="button"
                    @click=${(e) => this._onMenuAction("delete-echeance", e)}
                  >
                    Supprimer
                  </button>
                </div>
              `
            : ""}
        </div>
      </div>
    `;
    }
};
EcheanceRow.styles = i$3 `
    :host {
      display: block;
      position: relative;
    }
    .row {
      display: grid;
      grid-template-columns: auto 1fr auto auto;
      gap: 12px;
      align-items: center;
      padding: 12px 8px 12px 16px;
      background: var(--card-background-color, #fff);
      border-radius: var(--ha-card-border-radius, 12px);
      box-shadow: var(--ha-card-box-shadow, none);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
      cursor: pointer;
      transition: background 0.15s;
    }
    .row:hover {
      background: var(
        --state-icon-hover-color,
        var(--divider-color, rgba(0, 0, 0, 0.04))
      );
    }
    .row:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }
    .main {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .name {
      font-size: 15px;
      font-weight: 500;
      color: var(--primary-text-color, #000);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
      margin-top: 2px;
    }
    .amount {
      font-variant-numeric: tabular-nums;
      font-weight: 500;
      color: var(--primary-text-color, #000);
      white-space: nowrap;
    }
    .recurrence-dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--primary-color, #03a9f4);
      margin-right: 4px;
      vertical-align: middle;
    }

    .menu-wrapper {
      position: relative;
    }
    .menu-button {
      width: 32px;
      height: 32px;
      border: none;
      background: transparent;
      cursor: pointer;
      border-radius: 50%;
      color: var(--secondary-text-color, #727272);
      font-size: 20px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .menu-button:hover {
      background: var(--divider-color, rgba(0, 0, 0, 0.08));
      color: var(--primary-text-color, #000);
    }
    .menu-button:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 1px;
    }

    .menu {
      position: absolute;
      top: calc(100% + 4px);
      right: 0;
      min-width: 180px;
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 8px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
      padding: 4px 0;
      z-index: 50;
    }
    .menu button {
      display: block;
      width: 100%;
      text-align: left;
      padding: 8px 14px;
      border: none;
      background: transparent;
      cursor: pointer;
      font: inherit;
      color: var(--primary-text-color, #000);
    }
    .menu button:hover {
      background: var(--divider-color, rgba(0, 0, 0, 0.06));
    }
    .menu button.danger {
      color: var(--error-color, #db4437);
    }
    .menu button:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  `;
__decorate([
    n({ attribute: false })
], EcheanceRow.prototype, "echeance", void 0);
__decorate([
    r()
], EcheanceRow.prototype, "_menuOpen", void 0);
EcheanceRow = __decorate([
    t("echeance-row")
], EcheanceRow);

let EcheancesList = class EcheancesList extends i {
    constructor() {
        super(...arguments);
        this._echeances = [];
        this._loading = true;
        this._error = null;
        // Header controls
        this._search = "";
        this._sort = "due_asc";
        this._hideFarFutures = false;
        this._unsubscribe = null;
    }
    async connectedCallback() {
        super.connectedCallback();
        await this._fetch();
        this._unsubscribe = await subscribeToUpdates(this.hass, () => {
            void this._fetch();
        });
    }
    async disconnectedCallback() {
        super.disconnectedCallback();
        if (this._unsubscribe) {
            try {
                await this._unsubscribe();
            }
            catch {
                /* non-fatal */
            }
            this._unsubscribe = null;
        }
    }
    async _fetch() {
        try {
            this._echeances = await listEcheances(this.hass);
            this._loading = false;
            this._error = null;
        }
        catch (err) {
            this._loading = false;
            this._error = String(err);
        }
    }
    _applyFilters(items) {
        let filtered = items;
        const q = this._search.trim().toLowerCase();
        if (q) {
            filtered = filtered.filter((e) => e.name.toLowerCase().includes(q) ||
                (e.category?.toLowerCase().includes(q) ?? false));
        }
        if (this._hideFarFutures) {
            filtered = filtered.filter((e) => daysUntil(e.due_date) <= 30);
        }
        return filtered;
    }
    _sortItems(items) {
        // Copy so the state array stays untouched.
        const copy = [...items];
        switch (this._sort) {
            case "due_desc":
                copy.sort((a, b) => b.due_date.localeCompare(a.due_date));
                break;
            case "name":
                copy.sort((a, b) => a.name.localeCompare(b.name, "fr"));
                break;
            case "amount_desc":
                copy.sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0));
                break;
            case "due_asc":
            default:
                copy.sort((a, b) => a.due_date.localeCompare(b.due_date));
        }
        return copy;
    }
    _renderControls() {
        return b `
      <div class="controls">
        <input
          type="search"
          placeholder="Rechercher par nom ou catégorie…"
          .value=${this._search}
          @input=${(e) => (this._search = e.target.value)}
          aria-label="Rechercher une échéance"
        />
        <select
          .value=${this._sort}
          @change=${(e) => {
            this._sort = e.target.value;
        }}
          aria-label="Trier par"
        >
          <option value="due_asc">Date ↑ (proche en 1er)</option>
          <option value="due_desc">Date ↓</option>
          <option value="name">Nom (A-Z)</option>
          <option value="amount_desc">Montant ↓</option>
        </select>
        <label class="filter-toggle">
          <input
            type="checkbox"
            .checked=${this._hideFarFutures}
            @change=${(e) => (this._hideFarFutures = e.target.checked)}
          />
          Masquer les échéances à plus de 30 jours
        </label>
      </div>
    `;
    }
    render() {
        if (this._loading) {
            return b `<div class="loading">Chargement…</div>`;
        }
        if (this._error) {
            return b `<div class="error">Erreur : ${this._error}</div>`;
        }
        if (this._echeances.length === 0) {
            return b `
        <div class="empty">
          <div class="empty-title">Aucune échéance pour l'instant</div>
          <div class="empty-sub">
            Ajoute ta première échéance avec le bouton + en bas à droite.
          </div>
        </div>
      `;
        }
        const visible = this._sortItems(this._applyFilters(this._echeances));
        const total = this._echeances.length;
        const filtered = visible.length;
        const hasFilter = this._search.trim() !== "" || this._hideFarFutures;
        return b `
      ${this._renderControls()}
      ${hasFilter
            ? b `<div class="meta-count">
            ${filtered} sur ${total} échéance${total > 1 ? "s" : ""}
          </div>`
            : ""}
      ${visible.length === 0
            ? b `
            <div class="no-results">
              <div class="no-results-title">Aucun résultat</div>
              <div class="no-results-sub">
                Essaie une autre recherche ou décoche le filtre.
              </div>
            </div>
          `
            : b `
            <div class="items">
              ${visible.map((e) => b `<echeance-row .echeance=${e}></echeance-row>`)}
            </div>
          `}
    `;
    }
};
EcheancesList.styles = i$3 `
    :host {
      display: block;
    }
    .controls {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 10px;
      margin-bottom: 16px;
      align-items: center;
    }
    .controls input[type="search"],
    .controls select {
      font: inherit;
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #000);
      box-sizing: border-box;
    }
    .controls input[type="search"]:focus,
    .controls select:focus {
      outline: none;
      border-color: var(--primary-color, #03a9f4);
      box-shadow: 0 0 0 2px rgba(var(--rgb-primary-color, 3, 169, 244), 0.15);
    }
    .filter-toggle {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
      cursor: pointer;
      grid-column: 1 / -1;
      user-select: none;
    }
    .filter-toggle input[type="checkbox"] {
      margin: 0;
      accent-color: var(--primary-color, #03a9f4);
    }
    .meta-count {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
      margin-bottom: 8px;
    }
    .items {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .empty,
    .loading,
    .error,
    .no-results {
      padding: 32px 16px;
      text-align: center;
      border-radius: var(--ha-card-border-radius, 12px);
      background: var(--card-background-color, #fff);
      border: 1px dashed var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .empty-title,
    .no-results-title {
      font-size: 16px;
      font-weight: 500;
      color: var(--primary-text-color, #000);
      margin-bottom: 4px;
    }
    .empty-sub,
    .no-results-sub {
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .error {
      color: var(--error-color, #db4437);
      border-color: var(--error-color, #db4437);
    }
  `;
__decorate([
    n({ attribute: false })
], EcheancesList.prototype, "hass", void 0);
__decorate([
    r()
], EcheancesList.prototype, "_echeances", void 0);
__decorate([
    r()
], EcheancesList.prototype, "_loading", void 0);
__decorate([
    r()
], EcheancesList.prototype, "_error", void 0);
__decorate([
    r()
], EcheancesList.prototype, "_search", void 0);
__decorate([
    r()
], EcheancesList.prototype, "_sort", void 0);
__decorate([
    r()
], EcheancesList.prototype, "_hideFarFutures", void 0);
EcheancesList = __decorate([
    t("echeances-list")
], EcheancesList);

let EcheanceForm = class EcheanceForm extends i {
    constructor() {
        super(...arguments);
        /** Pass an existing échéance to pre-fill (edit mode); omit for a blank form (create). */
        this.initial = null;
        this._name = "";
        this._category = "";
        this._dueDate = "";
        this._amount = "";
        this._note = "";
        this._recurrent = false;
        this._recValue = "1";
        this._recUnit = "years";
        this._error = "";
    }
    connectedCallback() {
        super.connectedCallback();
        this._reset();
    }
    /** Public API: parent calls this to reset form state after save/cancel. */
    reset() {
        this._reset();
    }
    _reset() {
        const i = this.initial;
        this._name = i?.name ?? "";
        this._category = i?.category ?? "";
        this._dueDate = i?.due_date ?? "";
        this._amount = i?.amount != null ? String(i.amount) : "";
        this._note = i?.note ?? "";
        this._recurrent = !!i?.recurrence;
        if (i?.recurrence) {
            this._recValue = String(i.recurrence.value);
            this._recUnit = i.recurrence.unit;
        }
        else {
            this._recValue = "1";
            this._recUnit = "years";
        }
        this._error = "";
    }
    /** Public API: parent calls this on primary action click. Returns null on invalid. */
    getValues() {
        const name = this._name.trim();
        if (!name) {
            this._error = "Le nom est obligatoire.";
            return null;
        }
        if (!this._dueDate) {
            this._error = "La date est obligatoire.";
            return null;
        }
        let amount = null;
        if (this._amount.trim()) {
            const parsed = parseFloat(this._amount.replace(",", "."));
            if (Number.isNaN(parsed)) {
                this._error = "Le montant n'est pas un nombre valide.";
                return null;
            }
            amount = parsed;
        }
        let recurrence = null;
        if (this._recurrent) {
            const v = parseInt(this._recValue, 10);
            if (!Number.isFinite(v) || v <= 0) {
                this._error =
                    "La valeur de récurrence doit être un entier positif.";
                return null;
            }
            recurrence = { value: v, unit: this._recUnit };
        }
        this._error = "";
        return {
            name,
            due_date: this._dueDate,
            category: this._category.trim() || null,
            amount,
            note: this._note.trim() || null,
            recurrence,
        };
    }
    render() {
        return b `
      ${this._error ? b `<div class="error">${this._error}</div>` : ""}

      <div class="field">
        <label>Nom <span class="req">*</span></label>
        <input
          type="text"
          autocomplete="off"
          .value=${this._name}
          @input=${(e) => (this._name = e.target.value)}
          placeholder="Ex: Assurance voiture"
        />
      </div>

      <div class="field">
        <label>Catégorie</label>
        <input
          type="text"
          autocomplete="off"
          .value=${this._category}
          @input=${(e) => (this._category = e.target.value)}
          placeholder="Ex: Assurance"
        />
      </div>

      <div class="field">
        <label>Date d'échéance <span class="req">*</span></label>
        <input
          type="date"
          .value=${this._dueDate}
          @input=${(e) => (this._dueDate = e.target.value)}
        />
      </div>

      <div class="field">
        <label>Montant (€)</label>
        <input
          type="number"
          step="0.01"
          inputmode="decimal"
          .value=${this._amount}
          @input=${(e) => (this._amount = e.target.value)}
          placeholder="Ex: 420.50"
        />
      </div>

      <div class="field">
        <label>Note</label>
        <textarea
          .value=${this._note}
          @input=${(e) => (this._note = e.target.value)}
          placeholder="Ex: Prélèvement auto le 15"
        ></textarea>
      </div>

      <div class="recurrence">
        <label class="recurrence-toggle">
          <input
            type="checkbox"
            .checked=${this._recurrent}
            @change=${(e) => (this._recurrent = e.target.checked)}
          />
          Récurrente
        </label>

        ${this._recurrent
            ? b `
              <div class="recurrence-fields">
                <div class="field">
                  <label>Toutes les</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    .value=${this._recValue}
                    @input=${(e) => (this._recValue = e.target.value)}
                  />
                </div>
                <div class="field">
                  <label>Unité</label>
                  <select
                    .value=${this._recUnit}
                    @change=${(e) => {
                this._recUnit = e.target.value;
            }}
                  >
                    <option value="months">Mois</option>
                    <option value="years">Années</option>
                  </select>
                </div>
              </div>
            `
            : ""}
      </div>
    `;
    }
};
EcheanceForm.styles = i$3 `
    :host {
      display: block;
    }
    .error {
      padding: 10px 12px;
      margin-bottom: 12px;
      border-radius: 6px;
      background: rgba(var(--rgb-error-color, 219, 68, 55), 0.12);
      color: var(--error-color, #db4437);
      border: 1px solid var(--error-color, #db4437);
      font-size: 13px;
    }
    .field {
      display: flex;
      flex-direction: column;
      margin-bottom: 14px;
    }
    .field label {
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
      margin-bottom: 4px;
    }
    .field label .req {
      color: var(--error-color, #db4437);
    }
    .field input,
    .field textarea,
    .field select {
      font: inherit;
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #000);
      box-sizing: border-box;
    }
    .field input:focus,
    .field textarea:focus,
    .field select:focus {
      outline: none;
      border-color: var(--primary-color, #03a9f4);
      box-shadow: 0 0 0 2px rgba(var(--rgb-primary-color, 3, 169, 244), 0.15);
    }
    .field textarea {
      resize: vertical;
      min-height: 56px;
    }
    .recurrence {
      padding: 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 8px;
      margin-top: 8px;
    }
    .recurrence-toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      margin-bottom: 10px;
    }
    .recurrence-toggle input[type="checkbox"] {
      margin: 0;
      accent-color: var(--primary-color, #03a9f4);
    }
    .recurrence-fields {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
  `;
__decorate([
    n({ attribute: false })
], EcheanceForm.prototype, "initial", void 0);
__decorate([
    r()
], EcheanceForm.prototype, "_name", void 0);
__decorate([
    r()
], EcheanceForm.prototype, "_category", void 0);
__decorate([
    r()
], EcheanceForm.prototype, "_dueDate", void 0);
__decorate([
    r()
], EcheanceForm.prototype, "_amount", void 0);
__decorate([
    r()
], EcheanceForm.prototype, "_note", void 0);
__decorate([
    r()
], EcheanceForm.prototype, "_recurrent", void 0);
__decorate([
    r()
], EcheanceForm.prototype, "_recValue", void 0);
__decorate([
    r()
], EcheanceForm.prototype, "_recUnit", void 0);
__decorate([
    r()
], EcheanceForm.prototype, "_error", void 0);
EcheanceForm = __decorate([
    t("echeance-form")
], EcheanceForm);

let EcheanceDialog = class EcheanceDialog extends i {
    constructor() {
        super(...arguments);
        this.open = false;
        this.mode = "create";
        this.echeance = null;
        this._submitting = false;
        this._submitError = "";
    }
    updated(changed) {
        // Re-seed the form whenever we flip to open or swap the échéance.
        if ((changed.has("open") && this.open) ||
            (changed.has("echeance") && this.open)) {
            this._submitError = "";
            this._form?.reset();
        }
    }
    _close(reason) {
        this.open = false;
        this._submitting = false;
        this._submitError = "";
        this.dispatchEvent(new CustomEvent("dialog-closed", {
            detail: { reason },
            bubbles: true,
            composed: true,
        }));
    }
    _onBackdropClick() {
        if (!this._submitting)
            this._close("cancel");
    }
    _onKeydown(e) {
        if (e.key === "Escape" && !this._submitting) {
            e.stopPropagation();
            this._close("cancel");
        }
    }
    async _onSubmit() {
        if (!this._form)
            return;
        const values = this._form.getValues();
        if (!values)
            return; // form shows its own inline error
        this._submitting = true;
        this._submitError = "";
        try {
            if (this.mode === "create") {
                await createEcheance(this.hass, values);
            }
            else if (this.echeance) {
                await updateEcheance(this.hass, this.echeance.id, values);
            }
            this._close("submit");
        }
        catch (err) {
            this._submitting = false;
            this._submitError = String(err);
        }
    }
    render() {
        if (!this.open)
            return b ``;
        const title = this.mode === "create" ? "Nouvelle échéance" : "Modifier l'échéance";
        return b `
      <div
        class="overlay"
        @click=${this._onBackdropClick}
        @keydown=${this._onKeydown}
        tabindex="-1"
      >
        <div
          class="modal"
          role="dialog"
          aria-modal="true"
          aria-label=${title}
          @click=${(e) => e.stopPropagation()}
        >
          <header>
            <h2>${title}</h2>
          </header>
          <div class="body">
            <echeance-form .initial=${this.echeance}></echeance-form>
          </div>
          ${this._submitError
            ? b `<div class="submit-error">${this._submitError}</div>`
            : ""}
          <footer>
            <button
              class="secondary"
              type="button"
              ?disabled=${this._submitting}
              @click=${() => this._close("cancel")}
            >
              Annuler
            </button>
            <button
              class="primary"
              type="button"
              ?disabled=${this._submitting}
              @click=${this._onSubmit}
            >
              ${this._submitting ? "…" : "Enregistrer"}
            </button>
          </footer>
        </div>
      </div>
    `;
    }
};
EcheanceDialog.styles = i$3 `
    :host {
      display: none;
    }
    :host([open]) {
      display: block;
    }
    .overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      padding: 16px;
      box-sizing: border-box;
    }
    .modal {
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #000);
      border-radius: var(--ha-card-border-radius, 12px);
      width: 100%;
      max-width: 520px;
      max-height: calc(100vh - 32px);
      display: flex;
      flex-direction: column;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
    }
    header {
      padding: 16px 20px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
    }
    header h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }
    .body {
      padding: 20px;
      overflow-y: auto;
      flex: 1 1 auto;
    }
    .submit-error {
      padding: 10px 12px;
      margin: 0 20px 12px;
      border-radius: 6px;
      background: rgba(var(--rgb-error-color, 219, 68, 55), 0.12);
      color: var(--error-color, #db4437);
      font-size: 13px;
    }
    footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 20px;
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
    }
    button {
      font: inherit;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      border: 1px solid transparent;
    }
    button:disabled {
      opacity: 0.5;
      cursor: wait;
    }
    button.secondary {
      background: transparent;
      color: var(--primary-text-color, #000);
      border-color: var(--divider-color, rgba(0, 0, 0, 0.2));
    }
    button.secondary:hover {
      background: var(--divider-color, rgba(0, 0, 0, 0.05));
    }
    button.primary {
      background: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
    }
    button.primary:hover {
      filter: brightness(0.95);
    }
    @media (max-width: 600px) {
      .modal {
        max-width: 100%;
        max-height: 100vh;
        border-radius: 0;
        height: 100vh;
      }
    }
  `;
__decorate([
    n({ attribute: false })
], EcheanceDialog.prototype, "hass", void 0);
__decorate([
    n({ type: Boolean, reflect: true })
], EcheanceDialog.prototype, "open", void 0);
__decorate([
    n()
], EcheanceDialog.prototype, "mode", void 0);
__decorate([
    n({ attribute: false })
], EcheanceDialog.prototype, "echeance", void 0);
__decorate([
    r()
], EcheanceDialog.prototype, "_submitting", void 0);
__decorate([
    r()
], EcheanceDialog.prototype, "_submitError", void 0);
__decorate([
    e("echeance-form")
], EcheanceDialog.prototype, "_form", void 0);
EcheanceDialog = __decorate([
    t("echeance-dialog")
], EcheanceDialog);

let ConfirmDialog = class ConfirmDialog extends i {
    constructor() {
        super(...arguments);
        this.open = false;
        this.title = "Confirmer";
        this.message = "";
        this.confirmLabel = "Confirmer";
        this.cancelLabel = "Annuler";
        this.variant = "default";
    }
    _emit(type) {
        this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
    }
    _onBackdropClick() {
        this._emit("cancel");
    }
    _onKeydown(e) {
        if (e.key === "Escape") {
            e.stopPropagation();
            this._emit("cancel");
        }
    }
    render() {
        if (!this.open)
            return b ``;
        return b `
      <div
        class="overlay"
        @click=${this._onBackdropClick}
        @keydown=${this._onKeydown}
        tabindex="-1"
      >
        <div
          class="modal"
          role="alertdialog"
          aria-modal="true"
          aria-label=${this.title}
          @click=${(e) => e.stopPropagation()}
        >
          <header><h2>${this.title}</h2></header>
          ${this.message
            ? b `<div class="message">${this.message}</div>`
            : ""}
          <footer>
            <button
              class="secondary"
              type="button"
              @click=${() => this._emit("cancel")}
            >
              ${this.cancelLabel}
            </button>
            <button
              class="primary ${this.variant === "danger" ? "danger" : ""}"
              type="button"
              @click=${() => this._emit("confirm")}
            >
              ${this.confirmLabel}
            </button>
          </footer>
        </div>
      </div>
    `;
    }
};
ConfirmDialog.styles = i$3 `
    :host {
      display: none;
    }
    :host([open]) {
      display: block;
    }
    .overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
      padding: 16px;
      box-sizing: border-box;
    }
    .modal {
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #000);
      border-radius: var(--ha-card-border-radius, 12px);
      width: 100%;
      max-width: 420px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
      overflow: hidden;
    }
    header {
      padding: 16px 20px 0;
    }
    header h2 {
      margin: 0 0 8px;
      font-size: 17px;
      font-weight: 500;
    }
    .message {
      padding: 0 20px 16px;
      font-size: 14px;
      color: var(--secondary-text-color, #727272);
    }
    footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 20px;
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
    }
    button {
      font: inherit;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      border: 1px solid transparent;
    }
    button.secondary {
      background: transparent;
      color: var(--primary-text-color, #000);
      border-color: var(--divider-color, rgba(0, 0, 0, 0.2));
    }
    button.secondary:hover {
      background: var(--divider-color, rgba(0, 0, 0, 0.05));
    }
    button.primary {
      background: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
    }
    button.primary.danger {
      background: var(--error-color, #db4437);
    }
    button.primary:hover {
      filter: brightness(0.95);
    }
  `;
__decorate([
    n({ type: Boolean, reflect: true })
], ConfirmDialog.prototype, "open", void 0);
__decorate([
    n()
], ConfirmDialog.prototype, "title", void 0);
__decorate([
    n()
], ConfirmDialog.prototype, "message", void 0);
__decorate([
    n()
], ConfirmDialog.prototype, "confirmLabel", void 0);
__decorate([
    n()
], ConfirmDialog.prototype, "cancelLabel", void 0);
__decorate([
    n()
], ConfirmDialog.prototype, "variant", void 0);
ConfirmDialog = __decorate([
    t("confirm-dialog")
], ConfirmDialog);

let EcheancesPanel = class EcheancesPanel extends i {
    constructor() {
        super(...arguments);
        this.narrow = false;
        // Edit dialog state
        this._dialogOpen = false;
        this._dialogMode = "create";
        this._dialogEcheance = null;
        // Confirm-delete dialog state
        this._confirmOpen = false;
        this._pendingDelete = null;
        // Toast-style banner for action errors
        this._toast = null;
    }
    firstUpdated() {
        // Deep link: if the panel is opened with ?id=<uuid> (from an actionable
        // notification's "Ouvrir" button), auto-open the edit dialog for that
        // échéance. Clean the URL afterwards so a refresh doesn't re-open it.
        const params = new URLSearchParams(window.location.search);
        const id = params.get("id");
        if (id) {
            void this._openFromDeepLink(id);
        }
    }
    async _openFromDeepLink(id) {
        try {
            const items = await listEcheances(this.hass);
            const found = items.find((e) => e.id === id);
            if (found) {
                this._dialogMode = "edit";
                this._dialogEcheance = found;
                this._dialogOpen = true;
            }
            else {
                this._showError(`Échéance introuvable : ${id}`);
            }
        }
        catch (err) {
            this._showError(`Impossible d'ouvrir l'échéance : ${err}`);
        }
        finally {
            // Strip ?id from the URL without triggering navigation.
            const clean = window.location.pathname;
            window.history.replaceState(null, "", clean);
        }
    }
    _openCreate() {
        this._dialogMode = "create";
        this._dialogEcheance = null;
        this._dialogOpen = true;
    }
    _onEdit(e) {
        this._dialogMode = "edit";
        this._dialogEcheance = e.detail;
        this._dialogOpen = true;
    }
    _onDialogClosed() {
        this._dialogOpen = false;
        this._dialogEcheance = null;
    }
    async _onRenew(e) {
        try {
            await renewEcheance(this.hass, e.detail.id);
        }
        catch (err) {
            this._showError(`Impossible de renouveler : ${err}`);
        }
    }
    async _onSnooze(e) {
        try {
            await snoozeEcheance(this.hass, e.detail.id, 7);
        }
        catch (err) {
            this._showError(`Impossible de reporter : ${err}`);
        }
    }
    _onDeleteRequest(e) {
        this._pendingDelete = e.detail;
        this._confirmOpen = true;
    }
    async _onDeleteConfirmed() {
        const target = this._pendingDelete;
        this._confirmOpen = false;
        this._pendingDelete = null;
        if (!target)
            return;
        try {
            await deleteEcheance(this.hass, target.id);
        }
        catch (err) {
            this._showError(`Impossible de supprimer : ${err}`);
        }
    }
    _onDeleteCancelled() {
        this._confirmOpen = false;
        this._pendingDelete = null;
    }
    _showError(message) {
        this._toast = { message, kind: "error" };
        // Auto-dismiss after a few seconds
        window.setTimeout(() => {
            this._toast = null;
        }, 5000);
    }
    render() {
        return b `
      <header>
        <h1>Échéances</h1>
      </header>

      <echeances-list
        .hass=${this.hass}
        @edit-echeance=${this._onEdit}
        @renew-echeance=${this._onRenew}
        @snooze-echeance=${this._onSnooze}
        @delete-echeance=${this._onDeleteRequest}
      ></echeances-list>

      <button
        class="fab"
        type="button"
        aria-label="Ajouter une échéance"
        @click=${this._openCreate}
      >
        +
      </button>

      <echeance-dialog
        .hass=${this.hass}
        .open=${this._dialogOpen}
        .mode=${this._dialogMode}
        .echeance=${this._dialogEcheance}
        @dialog-closed=${this._onDialogClosed}
      ></echeance-dialog>

      <confirm-dialog
        .open=${this._confirmOpen}
        title="Supprimer cette échéance ?"
        message=${this._pendingDelete
            ? `« ${this._pendingDelete.name} » sera supprimée définitivement.`
            : ""}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        variant="danger"
        @confirm=${this._onDeleteConfirmed}
        @cancel=${this._onDeleteCancelled}
      ></confirm-dialog>

      ${this._toast
            ? b `<div class="toast ${this._toast.kind}">${this._toast.message}</div>`
            : ""}
    `;
    }
};
EcheancesPanel.styles = i$3 `
    :host {
      display: block;
      padding: 16px;
      padding-bottom: 96px;
      color: var(--primary-text-color, #000);
      background: var(--primary-background-color, #fafafa);
      min-height: 100vh;
      box-sizing: border-box;
      font-family: var(--ha-font-family, "Roboto", sans-serif);
      position: relative;
    }
    header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 24px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      padding-bottom: 16px;
    }
    h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 500;
    }
    .fab {
      position: fixed;
      right: 24px;
      bottom: 24px;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      border: none;
      background: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
      font-size: 32px;
      font-weight: 300;
      line-height: 1;
      cursor: pointer;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10;
      transition: transform 0.15s, filter 0.15s;
    }
    .fab:hover {
      filter: brightness(1.05);
      transform: translateY(-1px);
    }
    .fab:active {
      transform: translateY(0);
    }
    .fab:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 3px;
    }
    .toast {
      position: fixed;
      left: 50%;
      bottom: 24px;
      transform: translateX(-50%);
      max-width: calc(100vw - 32px);
      padding: 12px 20px;
      border-radius: 8px;
      font-size: 14px;
      z-index: 20;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
    }
    .toast.error {
      background: var(--error-color, #db4437);
      color: var(--text-primary-color, #fff);
    }
    @media (max-width: 600px) {
      :host {
        padding: 12px;
        padding-bottom: 96px;
      }
      h1 {
        font-size: 20px;
      }
      .fab {
        right: 16px;
        bottom: 16px;
      }
    }
  `;
__decorate([
    n({ attribute: false })
], EcheancesPanel.prototype, "hass", void 0);
__decorate([
    n({ attribute: false })
], EcheancesPanel.prototype, "panel", void 0);
__decorate([
    n({ type: Boolean, reflect: true })
], EcheancesPanel.prototype, "narrow", void 0);
__decorate([
    r()
], EcheancesPanel.prototype, "_dialogOpen", void 0);
__decorate([
    r()
], EcheancesPanel.prototype, "_dialogMode", void 0);
__decorate([
    r()
], EcheancesPanel.prototype, "_dialogEcheance", void 0);
__decorate([
    r()
], EcheancesPanel.prototype, "_confirmOpen", void 0);
__decorate([
    r()
], EcheancesPanel.prototype, "_pendingDelete", void 0);
__decorate([
    r()
], EcheancesPanel.prototype, "_toast", void 0);
EcheancesPanel = __decorate([
    t("echeances-panel")
], EcheancesPanel);

export { EcheancesPanel };
