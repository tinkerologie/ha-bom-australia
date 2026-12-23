var e=`https://github.com/tinkerologie/ha-bom-australia#dashboard-cards`,t=[`now`,`forecast`,`warnings`,`observations`],n=`bom-australia-card`,r={now:`bom-australia-now-card`,forecast:`bom-australia-forecast-card`,warnings:`bom-australia-warnings-card`,observations:`bom-australia-observations-card`},i={windDirection:`wind_direction`,windGust:`wind_gust`,windGustMax:`wind_gust_max`,rainSince9am:`rain_since_9am`,rain24h:`rain_24h`,observedTempMax:`observed_temp_max`,observedTempMin:`observed_temp_min`,deltaT:`delta_t`,observedAt:`observed_at`,tempMax:`temp_max`,tempMin:`temp_min`,shortText:`short_text`,extendedText:`extended_text`,rainChance:`rain_chance`,rainAmountRange:`rain_amount_range`,uvIndex:`uv_index`,uvCategory:`uv_category`,uvStart:`uv_start`,uvEnd:`uv_end`,fireDanger:`fire_danger`,nowLabel:`now_label`,nowTemp:`now_temp`,laterLabel:`later_label`,laterTemp:`later_temp`,warnings:`warnings`},a={"card.all.name":`BoM weather`,"card.all.description":`Current conditions, forecast, warnings and station observations for a Bureau of Meteorology forecast town.`,"card.now.name":`BoM now`,"card.now.description":`Current temperature and conditions with today's forecast, rain, UV and fire danger.`,"card.forecast.name":`BoM forecast`,"card.forecast.description":`Seven-day and hourly forecast with temperature ranges, rain chance and the BoM forecast text.`,"card.warnings.name":`BoM warnings`,"card.warnings.description":`Current Bureau of Meteorology warnings for the location, with the full warning text.`,"card.observations.name":`BoM observations`,"card.observations.description":`Latest readings from the Bureau of Meteorology observation station.`,"title.now":`Now`,"title.forecast":`Forecast`,"title.warnings":`Warnings`,"title.observations":`Observations`,"state.not_set_up":`Add the Bureau of Meteorology integration to use this card.`,"state.device_missing":`The selected forecast town no longer exists. Choose another one in the card settings.`,"state.unavailable":`Bureau of Meteorology data is unavailable at the moment.`,"state.forecast_unavailable":`The forecast is unavailable at the moment.`,"now.feels_like":`Feels like {value}`,"now.max":`Max {value}`,"now.min":`Min {value}`,"now.rain":`Rain`,"now.rain_value":`{chance} chance`,"now.uv":`UV`,"now.wind":`Wind`,"now.gusting":`gusting {value}`,"now.humidity":`Humidity`,"now.fire_danger":`Fire danger`,"now.station":`{station}, {time}`,"now.warnings":`{count} warnings`,"now.warnings_one":`{count} warning`,"forecast.daily":`7 days`,"forecast.hourly":`Hourly`,"forecast.today":`Today`,"forecast.rain_chance":`{value} chance of rain`,"forecast.range":`{low} to {high}`,"forecast.details":`Forecast details`,"warnings.none":`No warnings for {location}`,"warnings.issued":`Issued {time}`,"warnings.expires":`Expires {time}`,"warnings.show_message":`Show full warning`,"warnings.count":`{count} current`,"warnings.count_one":`{count} current`,"warnings.phase.alert":`Alert`,"warnings.phase.new":`New`,"warnings.phase.update":`Update`,"warnings.phase.renewal":`Renewal`,"warnings.phase.upgrade":`Upgrade`,"warnings.phase.downgrade":`Downgrade`,"warnings.phase.final":`Final`,"warnings.affected_areas":`Affected areas`,"warnings.validity_period":`Valid`,"warnings.river_heights":`Flood river heights`,"warnings.river_heights.location":`Location`,"warnings.river_heights.height":`Height`,"warnings.river_heights.tendency":`Tendency`,"warnings.river_heights.observed":`Observed`,"warnings.tendency.rising":`Rising`,"warnings.tendency.falling":`Falling`,"warnings.tendency.steady":`Steady`,"warnings.safety_advice":`Safety advice`,"warnings.next_issue":`Next issue`,"warnings.reference_links":`Reference links`,"observations.station":`{station} · {time}`,"observations.temperature":`Temperature`,"observations.feels_like":`Feels like`,"observations.humidity":`Humidity`,"observations.dew_point":`Dew point`,"observations.pressure":`Pressure`,"observations.wind":`Wind`,"observations.gust":`Gust`,"observations.gust_max":`Max gust today`,"observations.rain_since_9am":`Rain since 9am`,"observations.rain_24h":`Rain to 9am`,"observations.temp_max":`Highest today`,"observations.temp_min":`Lowest today`,"observations.delta_t":`Delta-T`,"uv.low":`Low`,"uv.moderate":`Moderate`,"uv.high":`High`,"uv.very_high":`Very high`,"uv.extreme":`Extreme`,"condition.clear-night":`Clear`,"condition.cloudy":`Cloudy`,"condition.exceptional":`Exceptional`,"condition.fog":`Fog`,"condition.hail":`Hail`,"condition.lightning":`Lightning`,"condition.lightning-rainy":`Storms`,"condition.partlycloudy":`Partly cloudy`,"condition.pouring":`Heavy rain`,"condition.rainy":`Showers`,"condition.snowy":`Snow`,"condition.snowy-rainy":`Sleet`,"condition.sunny":`Sunny`,"condition.windy":`Windy`,"condition.windy-variant":`Windy`,"action.show_all":`Show all {count}`,"action.show_less":`Show less`,"editor.device":`Forecast town`,"editor.device_helper":`Bureau of Meteorology forecast town to show. Defaults to the first one.`,"editor.title":`Title`,"editor.title_helper":`Leave empty for the default title.`,"editor.forecast_type":`Forecast`,"editor.forecast_type_helper":`Which forecast the card opens with.`,"editor.forecast_type.daily":`7 days`,"editor.forecast_type.hourly":`Hourly`,"editor.days":`Days`,"editor.days_helper":`Number of days in the daily forecast: up to 7 from BoM, or 15 with the Open-Meteo option.`,"editor.hours":`Hours`,"editor.hours_helper":`Number of hours in the hourly forecast.`,"editor.show_text":`Show forecast text`,"editor.show_text_helper":`Show the BoM forecast text under each day.`,"editor.max_items":`Maximum warnings`,"editor.max_items_helper":`Warnings shown before the list is collapsed.`,"editor.sections":`Sections`,"editor.sections_helper":`Sections the card shows, in order.`,"editor.section.now":`Now`,"editor.section.forecast":`Forecast`,"editor.section.warnings":`Warnings`,"editor.section.observations":`Observations`},o={en:a};function s(e){let t=e?.locale?.language||e?.language||`en`;if(o[t])return{lang:t,strings:o[t]};let n=t.split(`-`)[0]??`en`;return o[n]?{lang:n,strings:o[n]}:{lang:`en`,strings:a}}function c(e,t){let n=s(e);return n.strings[t]===void 0?{lang:`en`,strings:a,template:a[t]}:{...n,template:n.strings[t]}}function l(e,t){return t?e.replace(/\{(\w+)\}/g,(e,n)=>n in t?String(t[n]):e):e}function u(e,t,n){return l(c(e,t).template??t,n)}function d(e,t){try{return new Intl.PluralRules(e).select(t)}catch{return t===1?`one`:`other`}}function ee(e,t,n,r=String(n)){let{lang:i,strings:a,template:o}=c(e,t),s=a[`${t}_one`];return l(d(i,n)===`one`&&s!==void 0?s:o??t,{count:r})}var f=globalThis,p=f.ShadowRoot&&(f.ShadyCSS===void 0||f.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,m=Symbol(),h=new WeakMap,g=class{constructor(e,t,n){if(this._$cssResult$=!0,n!==m)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(p&&e===void 0){let n=t!==void 0&&t.length===1;n&&(e=h.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&h.set(t,e))}return e}toString(){return this.cssText}},te=e=>new g(typeof e==`string`?e:e+``,void 0,m),_=(e,...t)=>new g(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,m),ne=(e,t)=>{if(p)e.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let n of t){let t=document.createElement(`style`),r=f.litNonce;r!==void 0&&t.setAttribute(`nonce`,r),t.textContent=n.cssText,e.appendChild(t)}},v=p?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return te(t)})(e):e,{is:re,defineProperty:ie,getOwnPropertyDescriptor:ae,getOwnPropertyNames:oe,getOwnPropertySymbols:se,getPrototypeOf:ce}=Object,y=globalThis,le=y.trustedTypes,ue=le?le.emptyScript:``,de=y.reactiveElementPolyfillSupport,b=(e,t)=>e,fe={toAttribute(e,t){switch(t){case Boolean:e=e?ue:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},pe=(e,t)=>!re(e,t),me={attribute:!0,type:String,converter:fe,reflect:!1,useDefault:!1,hasChanged:pe};Symbol.metadata??=Symbol(`metadata`),y.litPropertyMetadata??=new WeakMap;var x=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=me){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&ie(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=ae(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??me}static _$Ei(){if(this.hasOwnProperty(b(`elementProperties`)))return;let e=ce(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(b(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(b(`properties`))){let e=this.properties,t=[...oe(e),...se(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(v(e))}else e!==void 0&&t.push(v(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return ne(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?fe:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?fe:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??pe)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};x.elementStyles=[],x.shadowRootOptions={mode:`open`},x[b(`elementProperties`)]=new Map,x[b(`finalized`)]=new Map,de?.({ReactiveElement:x}),(y.reactiveElementVersions??=[]).push(`2.1.2`);var he=globalThis,ge=e=>e,S=he.trustedTypes,_e=S?S.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,ve=`$lit$`,C=`lit$${Math.random().toFixed(9).slice(2)}$`,ye=`?`+C,be=`<${ye}>`,w=document,T=()=>w.createComment(``),E=e=>e===null||typeof e!=`object`&&typeof e!=`function`,xe=Array.isArray,Se=e=>xe(e)||typeof e?.[Symbol.iterator]==`function`,D=`[ 	
\f\r]`,O=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Ce=/-->/g,we=/>/g,k=RegExp(`>|${D}(?:([^\\s"'>=/]+)(${D}*=${D}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),Te=/'/g,Ee=/"/g,De=/^(?:script|style|textarea|title)$/i,A=(e=>(t,...n)=>({_$litType$:e,strings:t,values:n}))(1),j=Symbol.for(`lit-noChange`),M=Symbol.for(`lit-nothing`),Oe=new WeakMap,N=w.createTreeWalker(w,129);function ke(e,t){if(!xe(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return _e===void 0?t:_e.createHTML(t)}var Ae=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=O;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===O?c[1]===`!--`?o=Ce:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=k):(De.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=k):o=we:o===k?c[0]===`>`?(o=i??O,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?k:c[3]===`"`?Ee:Te):o===Ee||o===Te?o=k:o===Ce||o===we?o=O:(o=k,i=void 0);let d=o===k&&e[t+1].startsWith(`/>`)?` `:``;a+=o===O?n+be:l>=0?(r.push(s),n.slice(0,l)+ve+n.slice(l)+C+d):n+C+(l===-2?t:d)}return[ke(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},je=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=Ae(t,n);if(this.el=e.createElement(l,r),N.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=N.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(ve)){let t=u[o++],n=i.getAttribute(e).split(C),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?Pe:r[1]===`?`?Fe:r[1]===`@`?Ie:F}),i.removeAttribute(e)}else e.startsWith(C)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(De.test(i.tagName)){let e=i.textContent.split(C),t=e.length-1;if(t>0){i.textContent=S?S.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],T()),N.nextNode(),c.push({type:2,index:++a});i.append(e[t],T())}}}else if(i.nodeType===8){if(i.data===ye)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(C,e+1))!==-1;)c.push({type:7,index:a}),e+=C.length-1}}a++}}static createElement(e,t){let n=w.createElement(`template`);return n.innerHTML=e,n}};function P(e,t,n=e,r){if(t===j)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=E(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=P(e,i._$AS(e,t.values),i,r)),t}var Me=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??w).importNode(t,!0);N.currentNode=r;let i=N.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new Ne(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new Le(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=N.nextNode(),a++)}return N.currentNode=w,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},Ne=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=M,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=P(this,e,t),E(e)?e===M||e==null||e===``?(this._$AH!==M&&this._$AR(),this._$AH=M):e!==this._$AH&&e!==j&&this._(e):e._$litType$===void 0?e.nodeType===void 0?Se(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==M&&E(this._$AH)?this._$AA.nextSibling.data=e:this.T(w.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=je.createElement(ke(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new Me(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=Oe.get(e.strings);return t===void 0&&Oe.set(e.strings,t=new je(e)),t}k(t){xe(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(T()),this.O(T()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=ge(e).nextSibling;ge(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},F=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=M,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=M}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=P(this,e,t,0),a=!E(e)||e!==this._$AH&&e!==j,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=P(this,r[n+o],t,o),s===j&&(s=this._$AH[o]),a||=!E(s)||s!==this._$AH[o],s===M?e=M:e!==M&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===M?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},Pe=class extends F{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===M?void 0:e}},Fe=class extends F{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==M)}},Ie=class extends F{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=P(this,e,t,0)??M)===j)return;let n=this._$AH,r=e===M&&n!==M||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==M&&(n===M||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Le=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){P(this,e)}};(0,he.litHtmlPolyfillSupport)?.(je,Ne),(he.litHtmlVersions??=[]).push(`3.3.3`);var Re=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new Ne(t.insertBefore(T(),e),e,void 0,n??{})}return i._$AI(e),i},ze=globalThis,I=class extends x{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Re(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return j}};I._$litElement$=!0,I.finalized=!0,ze.litElementHydrateSupport?.({LitElement:I}),(0,ze.litElementPolyfillSupport)?.({LitElement:I}),(ze.litElementVersions??=[]).push(`4.2.2`);var L=_`
  :host {
    display: block;
    height: 100%;
    font-family: var(--ha-font-family-body);
    color: var(--primary-text-color);
    -webkit-font-smoothing: var(--ha-font-smoothing);
  }
  :host([embedded]) {
    height: auto;
  }
  ha-card,
  section.embedded {
    container-type: inline-size;
  }
  ha-card {
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  section.embedded {
    display: flex;
    flex-direction: column;
  }
  .header {
    display: flex;
    align-items: center;
    gap: var(--ha-space-2);
    min-height: var(--ha-space-12);
    padding: var(--ha-space-2) var(--ha-space-2) 0 var(--ha-space-4);
  }
  .header ha-icon {
    color: var(--secondary-text-color);
    flex: none;
  }
  .header .heading {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .header .subtitle {
    color: var(--secondary-text-color);
    font-size: var(--ha-font-size-s);
    line-height: var(--ha-line-height-condensed);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .header .title {
    min-width: 0;
    margin: 0;
    font-family: var(--ha-font-family-heading);
    font-size: var(--ha-font-size-l);
    font-weight: var(--ha-font-weight-medium);
    line-height: var(--ha-line-height-condensed);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .header .count {
    color: var(--secondary-text-color);
    font-size: var(--ha-font-size-s);
    font-weight: var(--ha-font-weight-normal);
  }
  .header .actions {
    display: flex;
    align-items: center;
    flex: none;
    color: var(--secondary-text-color);
  }
  .content {
    display: flex;
    flex-direction: column;
    gap: var(--ha-space-3);
    padding: var(--ha-space-2) var(--ha-space-4) var(--ha-space-4);
    min-height: 0;
  }
  .secondary {
    color: var(--secondary-text-color);
    font-size: var(--ha-font-size-s);
    line-height: var(--ha-line-height-normal);
  }
  .bubble {
    --tone: var(--grey-color);
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--ha-space-9);
    height: var(--ha-space-9);
    border-radius: var(--ha-border-radius-pill);
    background-color: color-mix(in srgb, var(--tone) 20%, transparent);
    color: var(--tone);
  }
  .bubble.large {
    width: var(--ha-space-12);
    height: var(--ha-space-12);
  }
  .badge {
    --tone: var(--grey-color);
    display: inline-flex;
    align-items: center;
    gap: var(--ha-space-1);
    max-width: 100%;
    padding: 0 var(--ha-space-2);
    min-height: var(--ha-space-6);
    border-radius: var(--ha-border-radius-pill);
    background-color: color-mix(in srgb, var(--tone) 18%, transparent);
    color: var(--primary-text-color);
    font-size: var(--ha-font-size-s);
    font-weight: var(--ha-font-weight-medium);
    line-height: var(--ha-line-height-condensed);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .badge ha-icon {
    color: var(--tone);
    --mdc-icon-size: var(--ha-space-4);
    flex: none;
  }
  .empty {
    display: flex;
    align-items: center;
    gap: var(--ha-space-3);
    padding: var(--ha-space-2) 0;
    color: var(--secondary-text-color);
    font-size: var(--ha-font-size-m);
  }
  .empty ha-icon {
    flex: none;
  }
  ha-chip-set {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ha-space-2);
  }
  ha-alert {
    display: block;
  }
  .more {
    align-self: flex-start;
  }
  hr.divider {
    width: 100%;
    margin: 0;
    border: none;
    border-top: var(--ha-border-width-sm) solid var(--divider-color);
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  :where(button.plain) {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    border-radius: var(--ha-border-radius-lg);
  }
  :focus-visible {
    outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
    outline-offset: var(--ha-border-width-md);
  }
  /* Narrow sections-view cells (3 of 12 columns). */
  @container (max-width: 240px) {
    .header > ha-icon {
      display: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation: none !important;
      transition: none !important;
    }
  }
`;function Be(e,t,n){e.dispatchEvent(new CustomEvent(t,{detail:n,bubbles:!0,composed:!0}))}function Ve(e,t){t&&Be(e,`hass-more-info`,{entityId:t})}var He=new WeakMap;function Ue(e){let t=e.entities;if(t){let e=He.get(t);if(e)return e}let n=new Map,r=new Map;for(let t of Object.values(e.entities??{})){if(t.platform!==`bom_australia`||!t.device_id)continue;if(t.entity_id.startsWith(`weather.`)){r.set(t.device_id,t.entity_id);continue}if(!t.translation_key)continue;let e=n.get(t.device_id);e||n.set(t.device_id,e=new Map);let i=e.get(t.translation_key)??[];i.push(t.entity_id),e.set(t.translation_key,i)}let i=new Set([...n.keys(),...r.keys()]),a=Object.keys(e.devices??{}).filter(e=>i.has(e));for(let e of i)a.includes(e)||a.push(e);let o={devices:a,byKey:n,weather:r};return t&&He.set(t,o),o}function R(e){return Ue(e).devices}function We(e,t){return t||R(e)[0]}function Ge(e,t){return!!t&&R(e).includes(t)}function Ke(e,t){if(!t)return;let n=e.devices?.[t];return n?.name_by_user||n?.name||void 0}function qe(e,t){return t?Ue(e).weather.get(t):void 0}function Je(e,t,n){return t?Ue(e).byKey.get(t)?.get(n)??[]:[]}function Ye(e,t,n){return Je(e,t,n)[0]}function z(e,t,n){let r=Ye(e,t,n);return r?e.states[r]:void 0}function B(e,t,n){let r=new Map;for(let i of Je(e,t,n)){let t=e.states[i],n=t?.attributes.date;t&&typeof n==`string`&&r.set(n,t)}return r}function V(e,t,n){let r=B(e,t,n),i=[...r.keys()].sort()[0];return i?r.get(i):void 0}var Xe=[`ha-card`,`ha-icon`,`ha-icon-button`,`ha-button`,`ha-alert`,`ha-assist-chip`,`ha-filter-chip`,`ha-chip-set`,`ha-tooltip`],Ze;function Qe(e=5e3){return Ze??=(async()=>{try{await window.loadCardHelpers?.()}catch{}await Promise.race([Promise.all(Xe.map(e=>customElements.whenDefined(e))),new Promise(t=>setTimeout(t,e))])})(),Ze}var $e={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},et=e=>(...t)=>({_$litDirective$:e,values:t}),tt=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},nt=`important`,rt=` !`+nt,it=et(class extends tt{constructor(e){if(super(e),e.type!==$e.ATTRIBUTE||e.name!==`style`||e.strings?.length>2)throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.")}render(e){return Object.keys(e).reduce((t,n)=>{let r=e[n];return r==null?t:t+`${n=n.includes(`-`)?n:n.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g,`-$&`).toLowerCase()}:${r};`},``)}update(e,[t]){let{style:n}=e.element;if(this.ft===void 0)return this.ft=new Set(Object.keys(t)),this.render(t);for(let e of this.ft)t[e]??(this.ft.delete(e),e.includes(`-`)?n.removeProperty(e):n[e]=null);for(let e in t){let r=t[e];if(r!=null){this.ft.add(e);let t=typeof r==`string`&&r.endsWith(rt);e.includes(`-`)||t?n.setProperty(e,t?r.slice(0,-11):r,t?nt:``):n[e]=r}}return j}});function at(e){return`var(--${e}-color)`}var ot=e=>it({"--tone":at(e)});function st(e,t,n=!1){return A`<span class="bubble ${n?`large`:``}" style=${ot(t)} aria-hidden="true">
    <ha-icon .icon=${e}></ha-icon>
  </span>`}function H(e,t,n){return A`<span class="badge" style=${ot(t)}>
    ${n?A`<ha-icon .icon=${n} aria-hidden="true"></ha-icon>`:M}<span>${e}</span>
  </span>`}function ct(e,t){return A`<div class="empty"><ha-icon .icon=${e} aria-hidden="true"></ha-icon><span>${t}</span></div>`}function U(e,t){return A`<ha-alert alert-type=${e}>${t}</ha-alert>`}function lt(e){return A`<div class="header">
    <ha-icon .icon=${e.icon} aria-hidden="true"></ha-icon>
    <div class="heading">
      <h2 class="title">${e.title}${e.count?A` <span class="count">${e.count}</span>`:M}</h2>
      ${e.subtitle?A`<span class="subtitle">${e.subtitle}</span>`:M}
    </div>
    ${e.onDetails?A`<div class="actions">
            <ha-icon-button .label=${e.detailsLabel??``} @click=${e.onDetails}>
              <ha-icon icon="mdi:information-outline"></ha-icon>
            </ha-icon-button>
          </div>`:M}
  </div>`}function ut(e,t,n,r){return A`<ha-button
    class="more"
    appearance="plain"
    size="s"
    aria-expanded=${t?`true`:`false`}
    @click=${r}
    >${t?u(e,`action.show_less`):u(e,`action.show_all`,{count:n})}</ha-button
  >`}var W=class extends I{static properties={hass:{attribute:!1},embedded:{type:Boolean,reflect:!0},_config:{state:!0}};static styles=[L];constructor(){super(),this.embedded=!1}entityKeys(){return[]}usesWeather=!1;static validateConfig(e){if(!e||typeof e!=`object`)throw Error(`Invalid configuration`);if(e.device!==void 0&&typeof e.device!=`string`)throw Error(`'device' must be a device ID`);if(e.title!==void 0&&typeof e.title!=`string`)throw Error(`'title' must be text`)}setConfig(e){this.constructor.validateConfig(e),this._config={...e}}get config(){return this._config}get deviceId(){return this.hass?We(this.hass,this._config?.device):void 0}get townName(){return this.hass?Ke(this.hass,this.deviceId):void 0}get weatherId(){return this.hass?qe(this.hass,this.deviceId):void 0}get weather(){let e=this.weatherId;return e?this.hass?.states[e]:void 0}cardTitle(){return this._config?.title||u(this.hass,this.titleKey)}moreInfo(e){Ve(this,e)}trackedEntityIds(e){let t=We(e,this._config?.device),n=this.entityKeys().flatMap(n=>Je(e,t,n));if(this.usesWeather){let r=qe(e,t);r&&n.push(r)}return n}shouldUpdate(e){if(!e.has(`hass`)||e.size>1)return!0;let t=e.get(`hass`),n=this.hass;if(!t||!n||t.entities!==n.entities||t.devices!==n.devices||t.locale!==n.locale||t.themes?.darkMode!==n.themes?.darkMode)return!0;let r=new Set([...this.trackedEntityIds(t),...this.trackedEntityIds(n)]);for(let e of r)if(t.states[e]!==n.states[e])return!0;return!1}connectedCallback(){super.connectedCallback(),Qe()}getCardSize(){return 3}getGridOptions(){return{columns:12,rows:`auto`,min_columns:6}}renderSetupState(e){if(R(e).length===0)return A`<div class="content">${U(`info`,u(e,`state.not_set_up`))}</div>`;if(this._config?.device&&!Ge(e,this._config.device))return A`<div class="content">${U(`warning`,u(e,`state.device_missing`))}</div>`}render(){if(!this._config||!this.hass)return M;let e=this.renderSetupState(this.hass)??this.renderBody(this.hass,this._config);return this.embedded?A`<section class="embedded" aria-label=${this.cardTitle()}>${e}</section>`:A`<ha-card>${e}</ha-card>`}};function G(e){let t=e?R(e)[0]:void 0;return t?{device:t}:{}}function K(){return[{name:`device`,selector:{device:{filter:{integration:`bom_australia`}}}},{name:`title`,selector:{text:{}}}]}var dt={device:`editor.device`,title:`editor.title`,forecast_type:`editor.forecast_type`,days:`editor.days`,hours:`editor.hours`,show_text:`editor.show_text`,max_items:`editor.max_items`,sections:`editor.sections`},ft={device:`editor.device_helper`,title:`editor.title_helper`,forecast_type:`editor.forecast_type_helper`,days:`editor.days_helper`,hours:`editor.hours_helper`,show_text:`editor.show_text_helper`,max_items:`editor.max_items_helper`,sections:`editor.sections_helper`},q=e=>{let t=dt[e.name];return t?u(void 0,t):void 0},J=e=>{let t=ft[e.name];return t?u(void 0,t):void 0};function pt(e,t,n=1,r=1e3){let i=e[t];if(i!=null&&(typeof i!=`number`||!Number.isInteger(i)||i<n||i>r))throw Error(`'${t}' must be a whole number from ${n} to ${r}`)}function mt(e,t){let n=e[t];if(n!==void 0&&typeof n!=`boolean`)throw Error(`'${t}' must be true or false`)}function ht(e,t,n){let r=e[t];if(r!=null&&(typeof r!=`string`||!n.includes(r)))throw Error(`'${t}' must be one of: ${n.join(`, `)}`)}function gt(e,t,n){let r=e[t];if(r!=null&&(!Array.isArray(r)||r.some(e=>typeof e!=`string`||!n.includes(e))))throw Error(`'${t}' must be a list of: ${n.join(`, `)}`)}var _t=class extends W{static styles=[L,_`
      .sections > * + * {
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
      }
    `];titleKey=`card.all.name`;static validateConfig(e){super.validateConfig(e),gt(e,`sections`,t)}static getConfigForm(){return{schema:[...K(),{name:`sections`,default:[...t],selector:{select:{multiple:!0,reorder:!0,options:t.map(e=>({value:e,label:u(void 0,`editor.section.${e}`)}))}}}],computeLabel:q,computeHelper:J,assertConfig:e=>this.validateConfig(e)}}static getStubConfig(e){return G(e)}getCardSize(){return 12}shouldUpdate(){return!0}renderBody(e,n){return A`<div class="sections">
      ${(n.sections??[...t]).map(t=>this.embeddedCard(r[t],{device:n.device},e))}
    </div>`}cards=new Map;embeddedCard(e,t,n){let r=this.cards.get(e);r||(r=document.createElement(e),r.setAttribute(`embedded`,``),this.cards.set(e,r));let i=JSON.stringify(t);return r.dataset.config!==i&&(r.setConfig?.({type:`custom:${e}`,...t}),r.dataset.config=i),r.hass=n,r}},vt=3e4,yt=class{host;forecast;failed=!1;key;unsubscribe;retry;connected=!1;constructor(e){this.host=e,e.addController(this)}hostConnected(){this.connected=!0}hostDisconnected(){this.connected=!1,this.release()}update(e,t,n){if(!this.connected||!e?.connection||!t)return;let r=`${t}|${n}`;r!==this.key&&(this.release(),this.key=r,this.forecast=void 0,this.failed=!1,this.unsubscribe=e.connection.subscribeMessage(e=>{this.key===r&&(this.forecast=e.forecast??[],this.host.requestUpdate())},{type:`weather/subscribe_forecast`,entity_id:t,forecast_type:n}).catch(()=>{this.key===r&&(this.failed=!0,this.host.requestUpdate(),this.retry=setTimeout(()=>{this.key=void 0,this.update(e,t,n)},vt))}))}release(){this.retry&&clearTimeout(this.retry),this.retry=void 0;let e=this.unsubscribe;this.unsubscribe=void 0,this.key=void 0,e?.then(e=>e?.()).catch(()=>void 0)}},bt=new Set([`unavailable`,`unknown`]);function Y(e){return!e||bt.has(e.state)}function X(e){return e.locale?.language||e.language||`en`}function xt(e){return e.locale?.time_zone===`server`?e.config?.time_zone:void 0}function St(e,t){if(e.formatEntityState)return e.formatEntityState(t);let n=t.attributes.unit_of_measurement;return n?`${t.state} ${n}`:t.state}function Z(e,t,n,r){let i=r===void 0?t.attributes[n]:r;return e.formatEntityAttributeValue?e.formatEntityAttributeValue(t,n,i):typeof i==`number`?Ct(e,i):String(i??``)}function Ct(e,t,n){try{return new Intl.NumberFormat(X(e),n).format(t)}catch{return String(t)}}function wt(e){if(typeof e!=`string`&&typeof e!=`number`)return;let t=typeof e==`string`?/^\/Date\((-?\d+)(?:[+-]\d{4})?\)\/$/.exec(e.trim()):null;if(t)return new Date(Number(t[1]));let n=new Date(e);return Number.isNaN(n.getTime())?void 0:n}var Tt=[[`year`,31536e3],[`month`,2592e3],[`week`,604800],[`day`,86400],[`hour`,3600],[`minute`,60],[`second`,1]];function Et(e,t,n=Date.now()){let r=wt(t);if(!r)return;let i=Math.round((r.getTime()-n)/1e3),a=new Intl.RelativeTimeFormat(X(e),{numeric:`auto`});for(let[e,t]of Tt)if(Math.abs(i)>=t||e===`second`)return a.format(Math.round(i/t),e)}function Dt(e,t,n={dateStyle:`medium`,timeStyle:`short`}){let r=wt(t);if(r)try{return new Intl.DateTimeFormat(X(e),{...n,timeZone:xt(e)}).format(r)}catch{return r.toISOString()}}var Ot=2048,kt=/[\s\u0000-\u001f\u007f\\]/;function At(e){if(typeof e!=`string`)return;let t=e.trim();if(!t||t.length>Ot||kt.test(t))return;let n;try{n=new URL(t)}catch{return}if(!(n.protocol!==`https:`||!n.hostname||n.username||n.password)&&!(n.href.length>Ot))return n.href}function Q(e){if(typeof e==`number`)return Number.isFinite(e)?e:void 0;if(typeof e==`string`&&e.trim()!==``){let t=Number(e);return Number.isFinite(t)?t:void 0}}function $(e){return typeof e==`string`&&e.trim()?e.trim():void 0}function jt(e){return Array.isArray(e)?e.filter(e=>e&&typeof e==`object`):[]}var Mt={"clear-night":`mdi:weather-night`,cloudy:`mdi:weather-cloudy`,exceptional:`mdi:alert-circle-outline`,fog:`mdi:weather-fog`,hail:`mdi:weather-hail`,lightning:`mdi:weather-lightning`,"lightning-rainy":`mdi:weather-lightning-rainy`,partlycloudy:`mdi:weather-partly-cloudy`,pouring:`mdi:weather-pouring`,rainy:`mdi:weather-rainy`,snowy:`mdi:weather-snowy`,"snowy-rainy":`mdi:weather-snowy-rainy`,sunny:`mdi:weather-sunny`,windy:`mdi:weather-windy`,"windy-variant":`mdi:weather-windy-variant`},Nt={partlycloudy:`mdi:weather-night-partly-cloudy`,sunny:`mdi:weather-night`};Object.keys(Mt);function Pt(e,t){return e?t===!1&&Nt[e]?Nt[e]:Mt[e]??`mdi:weather-cloudy-clock`:`mdi:weather-cloudy-clock`}function Ft(e){switch(e){case`sunny`:return`amber`;case`clear-night`:return`purple`;case`rainy`:case`pouring`:case`hail`:return`blue`;case`lightning`:case`lightning-rainy`:case`exceptional`:return`orange`;default:return`grey`}}function It(e){if(e!==void 0&&Number.isFinite(e))return e>=11?`extreme`:e>=8?`very_high`:e>=6?`high`:e>=3?`moderate`:`low`}function Lt(e){switch(e){case`low`:return`green`;case`moderate`:return`yellow`;case`high`:return`orange`;case`very_high`:return`red`;case`extreme`:return`purple`;default:return`grey`}}function Rt(e){switch(e?.trim().toLowerCase()){case`moderate`:return`green`;case`high`:return`yellow`;case`extreme`:return`orange`;case`catastrophic`:return`red`;default:return`grey`}}var zt=new Map([[`bushwalkers_weather_alert`,`mdi:hiking`],[`coastal_hazard_warning`,`mdi:waves`],[`fire_weather_warning`,`mdi:fire-alert`],[`flood_warning`,`mdi:home-flood`],[`flood_watch`,`mdi:home-flood`],[`frost_warning`,`mdi:snowflake-alert`],[`hazardous_surf_warning`,`mdi:waves`],[`heatwave_warning`,`mdi:thermometer-alert`],[`marine_wind_warning`,`mdi:weather-windy`],[`ocean_wind_warning`,`mdi:weather-windy`],[`road_weather_alert`,`mdi:road-variant`],[`severe_thunderstorm_warning`,`mdi:weather-lightning-rainy`],[`severe_weather_warning`,`mdi:weather-pouring`],[`sheep_graziers_warning`,`mdi:snowflake-alert`],[`tropical_cyclone_warning`,`mdi:weather-hurricane`],[`tsunami_warning`,`mdi:waves`]]);function Bt(e){let t=e?.trim().toLowerCase()??``;return zt.get(t)||(t.includes(`flood`)?`mdi:home-flood`:t.includes(`thunderstorm`)?`mdi:weather-lightning-rainy`:t.includes(`fire`)?`mdi:fire-alert`:t.includes(`heat`)?`mdi:thermometer-alert`:t.includes(`cyclone`)?`mdi:weather-hurricane`:t.includes(`wind`)||t.includes(`gale`)?`mdi:weather-windy`:t.includes(`marine`)||t.includes(`coastal`)||t.includes(`surf`)||t.includes(`tsunami`)?`mdi:waves`:t.includes(`frost`)||t.includes(`sheep`)?`mdi:snowflake-alert`:t.includes(`bushwalk`)?`mdi:hiking`:t.includes(`road`)?`mdi:road-variant`:t.includes(`severe_weather`)?`mdi:weather-pouring`:t.includes(`dust`)||t.includes(`smoke`)?`mdi:weather-hazy`:`mdi:alert-outline`)}function Vt(e){return e===`major`?`red`:`amber`}function Ht(e,t,n,r){if(t===void 0||!Number.isFinite(n)||!Number.isFinite(r))return;let i=Math.max(r-n,1),a=e??t,o=(Math.min(a,t)-n)/i*100,s=Math.abs(t-a)/i*100;return{start:Ut(o,0,100),width:Ut(s,2,100-Ut(o,0,100))}}function Ut(e,t,n){return Math.min(Math.max(e,t),n)}var Wt=[`daily`,`hourly`],Gt=7,Kt=24,qt=class extends W{static properties={...W.properties,_type:{state:!0}};static styles=[L,_`
      .toggle {
        display: flex;
        gap: var(--ha-space-2);
        padding: 0 var(--ha-space-4);
      }
      .days {
        display: flex;
        flex-direction: column;
      }
      .day {
        display: grid;
        grid-template-columns: minmax(4.5rem, auto) var(--ha-space-8) minmax(0, 1fr) auto;
        align-items: center;
        gap: var(--ha-space-1) var(--ha-space-3);
        padding: var(--ha-space-2) 0;
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
      }
      .day:first-child {
        border-top: none;
      }
      .day .name {
        font-weight: var(--ha-font-weight-medium);
      }
      .day ha-icon {
        color: var(--state-icon-color);
      }
      .day .middle {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .day .rain {
        display: inline-flex;
        align-items: center;
        gap: var(--ha-space-1);
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-s);
      }
      .day .rain ha-icon {
        --mdc-icon-size: var(--ha-space-4);
        color: var(--blue-color);
      }
      .temps {
        display: grid;
        grid-template-columns: 2.5rem 5rem 2.5rem;
        align-items: center;
        gap: var(--ha-space-2);
        font-variant-numeric: tabular-nums;
      }
      .temps .low {
        color: var(--secondary-text-color);
        text-align: end;
      }
      .temps .high {
        font-weight: var(--ha-font-weight-medium);
      }
      .bar {
        position: relative;
        height: var(--ha-space-1);
        border-radius: var(--ha-border-radius-pill);
        background: var(--divider-color);
      }
      .bar span {
        position: absolute;
        top: 0;
        bottom: 0;
        border-radius: var(--ha-border-radius-pill);
        background: linear-gradient(to right, var(--blue-color), var(--amber-color), var(--red-color));
      }
      details.text {
        grid-column: 1 / -1;
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
      }
      details.text summary {
        cursor: pointer;
        width: fit-content;
      }
      details.text summary:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
      details.text p {
        margin: var(--ha-space-1) 0 0;
        color: var(--primary-text-color);
        line-height: var(--ha-line-height-normal);
      }
      .hours {
        display: flex;
        gap: var(--ha-space-2);
        overflow-x: auto;
        padding-bottom: var(--ha-space-2);
        scroll-snap-type: x proximity;
      }
      .hour {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ha-space-1);
        min-width: 3.5rem;
        scroll-snap-align: start;
        font-variant-numeric: tabular-nums;
      }
      .hour .time {
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-s);
      }
      .hour ha-icon {
        color: var(--state-icon-color);
      }
      .hour .rain {
        color: var(--blue-color);
        font-size: var(--ha-font-size-s);
      }
      @container (max-width: 360px) {
        .day {
          grid-template-columns: minmax(3.5rem, auto) var(--ha-space-8) minmax(0, 1fr);
        }
        .temps {
          grid-column: 2 / -1;
          grid-template-columns: 2.5rem 1fr 2.5rem;
        }
      }
    `];titleKey=`title.forecast`;usesWeather=!0;forecasts=new yt(this);entityKeys(){return[i.shortText,i.extendedText,i.rainAmountRange]}static validateConfig(e){super.validateConfig(e);let t=e;ht(t,`forecast_type`,Wt),pt(t,`days`,1,15),pt(t,`hours`,1,72),mt(t,`show_text`)}static getConfigForm(){return{schema:[...K(),{name:`forecast_type`,default:`daily`,selector:{select:{mode:`dropdown`,options:Wt.map(e=>({value:e,label:u(void 0,`editor.forecast_type.${e}`)}))}}},{name:`days`,default:Gt,selector:{number:{min:1,max:15,mode:`box`}}},{name:`hours`,default:Kt,selector:{number:{min:1,max:72,mode:`box`}}},{name:`show_text`,default:!0,selector:{boolean:{}}}],computeLabel:q,computeHelper:J,assertConfig:e=>this.validateConfig(e)}}static getStubConfig(e){return G(e)}getCardSize(){return this.type===`hourly`?3:7}get type(){return this._type??this._config?.forecast_type??`daily`}updated(){this.forecasts.update(this.hass,this.weatherId,this.type)}select(e){this._type=e}renderBody(e,t){let n=this.weather,r=this.forecasts.forecast,i;return i=Y(n)||this.forecasts.failed&&!r?U(`warning`,u(e,`state.forecast_unavailable`)):r?this.type===`hourly`?this.renderHours(e,n,r.slice(0,t.hours??Kt)):this.renderDays(e,n,r.slice(0,t.days??Gt),t):A`<span class="secondary" aria-busy="true">…</span>`,A`
      ${lt({title:this.cardTitle(),icon:`mdi:calendar-week`,subtitle:this.townName})}
      <div class="toggle" role="group" aria-label=${this.cardTitle()}>
        <ha-chip-set>
          ${Wt.map(t=>A`<ha-filter-chip
              .label=${u(e,`forecast.${t}`)}
              .selected=${this.type===t}
              @click=${()=>this.select(t)}
            ></ha-filter-chip>`)}
        </ha-chip-set>
      </div>
      <div class="content">${i}</div>
    `}renderDays(e,t,n,r){let a=B(e,this.deviceId,i.shortText),o=B(e,this.deviceId,i.extendedText),s=B(e,this.deviceId,i.rainAmountRange),c=n.flatMap(e=>[Q(e.templow),Q(e.temperature)]).filter(e=>e!==void 0),l=Math.min(...c),d=Math.max(...c);return A`<div class="days" role="list">
      ${n.map((n,i)=>{let c=n.datetime.slice(0,10),ee=Jt(a.get(c)),f=Jt(o.get(c)),p=Jt(s.get(c)),m=p?.state===`0 mm`?void 0:p,h=Q(n.temperature),g=Q(n.templow),te=Q(n.precipitation_probability),_=g===void 0?void 0:Ht(g,h,l,d),ne=i===0?u(e,`forecast.today`):this.weekday(e,n.datetime),v=n.condition?u(e,`condition.${n.condition}`):``,re=f?String(f.attributes.text??f.state):void 0;return A`<div class="day" role="listitem">
          <span class="name">${ne}</span>
          <ha-icon .icon=${Pt(n.condition)} .label=${v} aria-hidden="true"></ha-icon>
          <span class="middle">
            <span>${ee?.state??v}</span>
            ${te===void 0?M:A`<span class="rain"
                    ><ha-icon icon="mdi:umbrella-outline" aria-hidden="true"></ha-icon
                    >${u(e,`forecast.rain_chance`,{value:`${te}%`})}${m?A`, ${m.state}`:M}</span
                  >`}
          </span>
          <span
            class="temps"
            aria-label=${u(e,`forecast.range`,{low:g===void 0?`–`:Z(e,t,`temperature`,g),high:h===void 0?`–`:Z(e,t,`temperature`,h)})}
          >
            <span class="low" aria-hidden="true">${g===void 0?``:`${Math.round(g)}°`}</span>
            ${_?A`<span class="bar" aria-hidden="true"
                    ><span style=${it({insetInlineStart:`${_.start}%`,width:`${_.width}%`})}></span
                  ></span>`:A`<span aria-hidden="true"></span>`}
            <span class="high" aria-hidden="true">${h===void 0?``:`${Math.round(h)}°`}</span>
          </span>
          ${r.show_text!==!1&&re?A`<details class="text">
                  <summary>${u(e,`forecast.details`)}</summary>
                  <p>${re}</p>
                </details>`:M}
        </div>`})}
    </div>`}renderHours(e,t,n){return A`<div class="hours" role="list" tabindex="0" aria-label=${u(e,`forecast.hourly`)}>
      ${n.map(n=>{let r=Q(n.temperature),i=Q(n.precipitation_probability),a=n.condition?u(e,`condition.${n.condition}`):``,o=Dt(e,n.datetime,{hour:`numeric`})??``;return A`<div
          class="hour"
          role="listitem"
          aria-label=${[o,a,r===void 0?``:Z(e,t,`temperature`,r)].filter(Boolean).join(`, `)}
        >
          <span class="time" aria-hidden="true">${o}</span>
          <ha-icon .icon=${Pt(n.condition,n.is_daytime)} aria-hidden="true"></ha-icon>
          <span aria-hidden="true">${r===void 0?`–`:`${Math.round(r)}°`}</span>
          <span class="rain" aria-hidden="true">${i?`${i}%`:``}</span>
        </div>`})}
    </div>`}weekday(e,t){try{return new Intl.DateTimeFormat(X(e),{weekday:`short`,day:`numeric`,timeZone:xt(e)??e.config?.time_zone}).format(new Date(t))}catch{return t.slice(0,10)}}};function Jt(e){return e&&!Y(e)?e:void 0}var Yt=class extends W{static styles=[L,_`
      .hero {
        display: flex;
        align-items: center;
        gap: var(--ha-space-4);
        padding: var(--ha-space-4) var(--ha-space-4) var(--ha-space-2);
        background: none;
        border: none;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
        border-radius: var(--ha-border-radius-lg);
      }
      .hero:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
      .hero .bubble.large {
        --mdc-icon-size: var(--ha-space-10);
        width: var(--ha-space-16);
        height: var(--ha-space-16);
      }
      .hero-text {
        display: flex;
        flex-direction: column;
        min-width: 0;
        gap: var(--ha-space-1);
      }
      .temperature {
        font-size: var(--ha-font-size-4xl);
        font-weight: var(--ha-font-weight-normal);
        line-height: var(--ha-line-height-condensed);
        font-variant-numeric: tabular-nums;
      }
      .condition {
        font-size: var(--ha-font-size-l);
        font-weight: var(--ha-font-weight-medium);
      }
      .today {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: var(--ha-space-1) var(--ha-space-3);
      }
      .summary {
        font-size: var(--ha-font-size-m);
      }
      .stats {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--ha-space-2);
      }
      .stat {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        min-width: 0;
        padding: var(--ha-space-2);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-md);
        background: none;
        color: inherit;
        font: inherit;
        text-align: start;
      }
      button.stat {
        cursor: pointer;
      }
      button.stat:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
      .stat ha-icon {
        color: var(--tone);
        flex: none;
      }
      .stat .text {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .stat .label {
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-s);
      }
      .stat .value {
        font-weight: var(--ha-font-weight-medium);
        overflow-wrap: anywhere;
      }
      .badges {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ha-space-2);
      }
      .badges button {
        background: none;
        border: none;
        padding: 0;
        font: inherit;
        color: inherit;
        cursor: pointer;
        border-radius: var(--ha-border-radius-pill);
      }
      .badges button:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
      @container (min-width: 600px) {
        .stats {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
      }
      @container (max-width: 320px) {
        .temperature {
          font-size: var(--ha-font-size-3xl);
        }
      }
    `];titleKey=`title.now`;usesWeather=!0;daily=new yt(this);entityKeys(){return[i.shortText,i.rainChance,i.rainAmountRange,i.uvIndex,i.uvCategory,i.fireDanger,i.windDirection,i.windGust,i.observedAt,i.warnings]}static getConfigForm(){return{schema:K(),computeLabel:q,computeHelper:J,assertConfig:e=>this.validateConfig(e)}}static getStubConfig(e){return G(e)}getCardSize(){return 4}updated(){this.daily.update(this.hass,this.weatherId,`daily`)}renderBody(e){let t=this.weather;return Y(t)?A`<div class="content">${U(`warning`,u(e,`state.unavailable`))}</div>`:A`
      ${this.renderHero(e,t)}
      <div class="content">
        ${this.renderToday(e)} ${this.renderStats(e,t)} ${this.renderBadges(e)}
      </div>
    `}renderHero(e,t){let n=t.state,r=u(e,`condition.${n}`),a=Z(e,t,`temperature`),o=t.attributes.apparent_temperature,s=z(e,this.deviceId,i.observedAt),c=$(s?.attributes.station_name),l=s&&!Y(s)?Et(e,s.state):void 0;return A`<button
      class="hero"
      aria-label=${`${this.townName??``} ${a} ${r}`}
      @click=${()=>this.moreInfo(this.weatherId)}
    >
      ${st(Pt(n),Ft(n),!0)}
      <span class="hero-text">
        <span class="temperature">${a}</span>
        <span class="condition">${r}</span>
        ${o==null?M:A`<span class="secondary"
                >${u(e,`now.feels_like`,{value:Z(e,t,`apparent_temperature`)})}</span
              >`}
        ${c?A`<span class="secondary">${l?u(e,`now.station`,{station:c,time:l}):c}</span>`:M}
      </span>
    </button>`}renderToday(e){let t=V(e,this.deviceId,i.shortText),n=this.daily.forecast?.[0],r=this.weather,a=Q(n?.temperature),o=Q(n?.templow),s=[a===void 0?void 0:u(e,`now.max`,{value:Z(e,r,`temperature`,a)}),o===void 0?void 0:u(e,`now.min`,{value:Z(e,r,`temperature`,o)})].filter(Boolean),c=t&&!Y(t)?t.state:void 0;return!c&&s.length===0?M:A`<div class="today">
      ${c?A`<span class="summary">${c}</span>`:M}
      ${s.length?A`<span class="secondary">${s.join(` · `)}</span>`:M}
    </div>`}renderStats(e,t){let n=[],r=this.deviceId,a=V(e,r,i.rainChance),o=V(e,r,i.rainAmountRange);if(a&&!Y(a)){let t=[u(e,`now.rain_value`,{chance:St(e,a)})];o&&!Y(o)&&o.state!==`0 mm`&&t.unshift(o.state),n.push({icon:`mdi:umbrella-outline`,label:u(e,`now.rain`),value:t.join(`, `),tone:`blue`,entityId:a.entity_id})}let s=V(e,r,i.uvIndex),c=s&&!Y(s)?Q(s.state):Q(t.attributes.uv_index);if(c!==void 0){let t=Math.round(c),r=It(t),i=r?u(e,`uv.${r}`):``;n.push({icon:`mdi:sun-wireless-outline`,label:u(e,`now.uv`),value:`${t} ${i}`.trim(),tone:Lt(r),entityId:s?.entity_id})}if(t.attributes.wind_speed!=null){let a=z(e,r,i.windDirection),o=t.attributes.wind_gust_speed,s=[a&&!Y(a)?a.state:void 0,Z(e,t,`wind_speed`)].filter(Boolean).join(` `),c=o==null?``:`, ${u(e,`now.gusting`,{value:Z(e,t,`wind_gust_speed`)})}`;n.push({icon:`mdi:weather-windy`,label:u(e,`now.wind`),value:s+c,tone:`grey`,entityId:a?.entity_id})}return t.attributes.humidity!==void 0&&t.attributes.humidity!==null&&n.push({icon:`mdi:water-percent`,label:u(e,`now.humidity`),value:Z(e,t,`humidity`),tone:`blue`}),A`<div class="stats">${n.map(e=>this.renderStat(e))}</div>`}renderStat(e){let t=A`<ha-icon .icon=${e.icon} aria-hidden="true"></ha-icon>
      <span class="text"><span class="label">${e.label}</span><span class="value">${e.value}</span></span>`,n=it({"--tone":at(e.tone)});return e.entityId?A`<button class="stat" style=${n} @click=${()=>this.moreInfo(e.entityId)}>${t}</button>`:A`<div class="stat" style=${n}>${t}</div>`}renderBadges(e){let t=[],n=V(e,this.deviceId,i.fireDanger);n&&!Y(n)&&t.push(A`<button @click=${()=>this.moreInfo(n.entity_id)}>
          ${H(`${u(e,`now.fire_danger`)}: ${n.state}`,Rt(n.state),`mdi:fire`)}
        </button>`);let r=z(e,this.deviceId,i.warnings),a=r?Q(r.state):void 0;return r&&a&&t.push(A`<button @click=${()=>this.moreInfo(r.entity_id)}>
          ${H(ee(e,`now.warnings`,a),`red`,`mdi:alert`)}
        </button>`),t.length?A`<div class="badges">${t}</div>`:M}},Xt=[[`observations.temperature`,`mdi:thermometer`,`temperature`],[`observations.feels_like`,`mdi:thermometer-lines`,`apparent_temperature`],[`observations.humidity`,`mdi:water-percent`,`humidity`],[`observations.dew_point`,`mdi:thermometer-water`,`dew_point`],[`observations.pressure`,`mdi:gauge`,`pressure`]],Zt=[[`observations.gust`,`mdi:weather-windy-variant`,i.windGust],[`observations.gust_max`,`mdi:weather-windy-variant`,i.windGustMax],[`observations.rain_since_9am`,`mdi:weather-pouring`,i.rainSince9am],[`observations.rain_24h`,`mdi:weather-pouring`,i.rain24h],[`observations.temp_max`,`mdi:thermometer-chevron-up`,i.observedTempMax],[`observations.temp_min`,`mdi:thermometer-chevron-down`,i.observedTempMin],[`observations.delta_t`,`mdi:thermometer-water`,i.deltaT]],Qt=class extends W{static styles=[L,_`
      .readings {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
        gap: var(--ha-space-2);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .reading {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        width: 100%;
        min-width: 0;
        padding: var(--ha-space-2);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-md);
        background: none;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
      }
      .reading:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
      .reading ha-icon {
        color: var(--state-icon-color);
        flex: none;
      }
      .reading .text {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .reading .label {
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-s);
      }
      .reading .value {
        font-weight: var(--ha-font-weight-medium);
        font-variant-numeric: tabular-nums;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `];titleKey=`title.observations`;usesWeather=!0;entityKeys(){return[i.observedAt,i.windDirection,...Zt.map(([,,e])=>e)]}static getConfigForm(){return{schema:K(),computeLabel:q,computeHelper:J,assertConfig:e=>this.validateConfig(e)}}static getStubConfig(e){return G(e)}getCardSize(){return 4}renderBody(e){let t=this.weather,n=z(e,this.deviceId,i.observedAt),r=$(n?.attributes.station_name),a=n&&!Y(n)?Et(e,n.state):void 0,o=r?a?u(e,`observations.station`,{station:r,time:a}):r:this.townName,s=Y(t)?U(`warning`,u(e,`state.unavailable`)):A`<ul class="readings">
          ${this.readings(e,t).map(t=>A`<li>
              <button class="reading" @click=${()=>this.moreInfo(t.entityId??this.weatherId)}>
                <ha-icon .icon=${t.icon} aria-hidden="true"></ha-icon>
                <span class="text">
                  <span class="label">${u(e,t.label)}</span>
                  <span class="value">${t.value}</span>
                </span>
              </button>
            </li>`)}
        </ul>`;return A`
      ${lt({title:this.cardTitle(),icon:`mdi:weather-cloudy-clock`,subtitle:o})}
      <div class="content">${s}</div>
    `}readings(e,t){let n=[];for(let[r,i,a]of Xt)t.attributes[a]!=null&&n.push({label:r,icon:i,value:Z(e,t,a)});if(t.attributes.wind_speed!=null){let r=z(e,this.deviceId,i.windDirection),a=r&&!Y(r)?`${r.state} `:``;n.push({label:`observations.wind`,icon:`mdi:weather-windy`,value:a+Z(e,t,`wind_speed`),entityId:r?.entity_id})}for(let[t,r,i]of Zt){let a=z(e,this.deviceId,i);a&&!Y(a)&&n.push({label:t,icon:r,value:St(e,a),entityId:a.entity_id})}return n}},$t=5,en=new Set([`alert`,`new`,`update`,`renewal`,`upgrade`,`downgrade`,`final`]),tn=new Set([`rising`,`falling`,`steady`]);function nn(e){if(!Array.isArray(e))return[];let t=new Set;for(let n of e){let e=At(n);e&&t.add(e)}return[...t]}function rn(e){let t=[];for(let n of jt(e)){let e=$(n.location),r=Q(n.height);(e!==void 0||r!==void 0)&&t.push({location:e,height:r,tendency:$(n.tendency),observedAt:$(n.observed_at)})}return t}function an(e,t){if(!t)return`–`;let n=t.toLowerCase();return tn.has(n)?u(e,`warnings.tendency.${n}`):t}var on={now:Yt,forecast:qt,warnings:class extends W{static properties={...W.properties,_expanded:{state:!0}};static styles=[L,_`
      .warnings {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
      }
      .warning {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        gap: var(--ha-space-1) var(--ha-space-3);
        padding-top: var(--ha-space-3);
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
      }
      .warning:first-child {
        padding-top: 0;
        border-top: none;
      }
      .warning .body {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        min-width: 0;
      }
      .warning .title {
        margin: 0;
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
        line-height: var(--ha-line-height-normal);
      }
      .warning .badges {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ha-space-1);
      }
      details {
        min-width: 0;
      }
      details summary {
        cursor: pointer;
        width: fit-content;
        color: var(--primary-color);
        font-size: var(--ha-font-size-s);
      }
      details summary:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
      .details-body {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
        margin-top: var(--ha-space-2);
        min-width: 0;
        font-size: var(--ha-font-size-s);
        line-height: var(--ha-line-height-normal);
      }
      .detail-meta {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        margin: 0;
      }
      .detail-meta .meta-row {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ha-space-1);
      }
      .detail-meta dt {
        color: var(--secondary-text-color);
        font-weight: var(--ha-font-weight-medium);
      }
      .detail-meta dt::after {
        content: ":";
      }
      .detail-meta dd {
        margin: 0;
        min-width: 0;
        white-space: pre-line;
      }
      details .message {
        margin: 0;
        white-space: pre-line;
        max-height: 24rem;
        overflow-y: auto;
      }
      .detail-section {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        min-width: 0;
      }
      .detail-heading {
        margin: 0;
        font-size: var(--ha-font-size-s);
        font-weight: var(--ha-font-weight-medium);
        color: var(--secondary-text-color);
      }
      .table-wrapper {
        overflow: auto;
        max-inline-size: 100%;
        max-block-size: 16rem;
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-md);
      }
      .table-wrapper:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
      .river-table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        font-size: var(--ha-font-size-s);
        line-height: var(--ha-line-height-condensed);
      }
      .river-table thead th {
        position: sticky;
        inset-block-start: 0;
        z-index: 1;
        background: var(--ha-color-fill-neutral-quiet-resting, var(--card-background-color));
        color: var(--secondary-text-color);
        font-weight: var(--ha-font-weight-medium);
        text-align: start;
        white-space: nowrap;
        padding: var(--ha-space-1) var(--ha-space-2);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
      }
      .river-table tbody th,
      .river-table tbody td {
        padding: var(--ha-space-1) var(--ha-space-2);
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
        vertical-align: top;
        text-align: start;
      }
      .river-table tbody tr:first-child th,
      .river-table tbody tr:first-child td {
        border-top: none;
      }
      .river-table tbody th {
        font-weight: var(--ha-font-weight-medium);
      }
      .river-table .num {
        text-align: end;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .river-table .observed {
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
        color: var(--secondary-text-color);
      }
      .safety-advice {
        padding: var(--ha-space-2) var(--ha-space-3);
        border-inline-start: var(--ha-border-width-md) solid var(--ha-color-border-warning-normal, var(--amber-color));
        border-radius: var(--ha-border-radius-sm);
        background: var(--ha-color-fill-neutral-quiet-resting, var(--primary-background-color));
      }
      .safety-advice .detail-text {
        margin: 0;
        white-space: pre-line;
      }
      .detail-footer {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-2);
        min-width: 0;
      }
      .detail-footer:not(:first-child) {
        padding-top: var(--ha-space-2);
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
      }
      .next-issue {
        margin: 0;
        color: var(--secondary-text-color);
      }
      .next-issue .detail-label {
        font-weight: var(--ha-font-weight-medium);
      }
      .links {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .links a {
        display: inline-flex;
        align-items: flex-start;
        gap: var(--ha-space-1);
        max-width: 100%;
        color: var(--primary-color);
        text-decoration: underline;
        overflow-wrap: anywhere;
      }
      .links a ha-icon {
        flex: none;
        --mdc-icon-size: var(--ha-space-4);
        margin-top: var(--ha-border-width-md);
      }
      .links a:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
    `];titleKey=`title.warnings`;constructor(){super(),this._expanded=!1}entityKeys(){return[i.warnings]}static validateConfig(e){super.validateConfig(e),pt(e,`max_items`,1,50)}static getConfigForm(){return{schema:[...K(),{name:`max_items`,default:$t,selector:{number:{min:1,max:50,mode:`box`}}}],computeLabel:q,computeHelper:J,assertConfig:e=>this.validateConfig(e)}}static getStubConfig(e){return G(e)}getCardSize(){return 4}renderBody(e,t){let n=z(e,this.deviceId,i.warnings),r=Q(n?.state)??0,a=jt(n?.attributes.warnings),o=t.max_items??$t,s=this._expanded?a:a.slice(0,o),c;return c=Y(n)?U(`warning`,u(e,`state.unavailable`)):a.length===0?ct(`mdi:check-circle-outline`,u(e,`warnings.none`,{location:this.townName??``})):A`<div class="warnings" role="list">${s.map(t=>this.renderWarning(e,t))}</div>
        ${a.length>o?ut(e,this._expanded,a.length,()=>this._expanded=!this._expanded):M}`,A`
      ${lt({title:this.cardTitle(),icon:r?`mdi:alert`:`mdi:alert-outline`,count:r?ee(e,`warnings.count`,r):void 0,subtitle:this.townName,detailsLabel:this.cardTitle(),onDetails:n?()=>this.moreInfo(n.entity_id):void 0})}
      <div class="content">${c}</div>
    `}renderWarning(e,t){let n=$(t.title)??$(t.short_title)??``,r=Vt(t.group_type),i=$(t.phase)?.toLowerCase(),a=[t.issued?u(e,`warnings.issued`,{time:Et(e,t.issued)??``}):void 0,t.expires?u(e,`warnings.expires`,{time:Dt(e,t.expires)??``}):void 0].filter(Boolean),o=t.short_title&&t.short_title!==n?H(t.short_title,r,`mdi:alert`):M,s=i&&en.has(i)?H(u(e,`warnings.phase.${i}`),`grey`):M,c=o!==M||s!==M,l=this.renderDetails(e,t);return A`<div class="warning" role="listitem">
      ${st(Bt(t.type),r)}
      <div class="body">
        <h3 class="title">${n}</h3>
        ${c?A`<div class="badges">
                ${o}
                ${s}
              </div>`:M}
        ${a.length?A`<span class="secondary">${a.join(` · `)}</span>`:M}
        ${l}
      </div>
    </div>`}renderDetails(e,t){let n=$(t.affected_areas),r=$(t.validity_period),i=$(t.message),a=rn(t.river_heights),o=$(t.safety_advice),s=$(t.next_issue),c=nn(t.reference_links);if(!(n||r||i||a.length||o||s||c.length))return M;let l=u(e,`warnings.river_heights`);return A`<details>
      <summary>${u(e,`warnings.show_message`)}</summary>
      <div class="details-body">
        ${n||r?A`<dl class="detail-meta">
                ${n?A`<div class="meta-row">
                        <dt>${u(e,`warnings.affected_areas`)}</dt>
                        <dd>${n}</dd>
                      </div>`:M}
                ${r?A`<div class="meta-row">
                        <dt>${u(e,`warnings.validity_period`)}</dt>
                        <dd>${r}</dd>
                      </div>`:M}
              </dl>`:M}
        ${i?A`<p class="message">${i}</p>`:M}
        ${a.length?A`<section class="detail-section river-heights" aria-label=${l}>
                <h4 class="detail-heading">${l}</h4>
                <div class="table-wrapper" tabindex="0" role="region" aria-label=${l}>
                  <table class="river-table">
                    <caption class="sr-only">${l}</caption>
                    <thead>
                      <tr>
                        <th scope="col">${u(e,`warnings.river_heights.location`)}</th>
                        <th scope="col" class="num">${u(e,`warnings.river_heights.height`)}</th>
                        <th scope="col">${u(e,`warnings.river_heights.tendency`)}</th>
                        <th scope="col">${u(e,`warnings.river_heights.observed`)}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${a.map(t=>A`<tr>
                          <th scope="row">${t.location??`–`}</th>
                          <td class="num">
                            ${t.height===void 0?`–`:`${Ct(e,t.height,{maximumFractionDigits:2})} m`}
                          </td>
                          <td>${an(e,t.tendency)}</td>
                          <td class="observed">
                            ${t.observedAt?Dt(e,t.observedAt,{dateStyle:`short`,timeStyle:`short`})??`–`:`–`}
                          </td>
                        </tr>`)}
                    </tbody>
                  </table>
                </div>
              </section>`:M}
        ${o?A`<section class="detail-section safety-advice">
                <h4 class="detail-heading">${u(e,`warnings.safety_advice`)}</h4>
                <p class="detail-text">${o}</p>
              </section>`:M}
        ${s||c.length?A`<div class="detail-footer">
                ${s?A`<p class="next-issue">
                        <span class="detail-label">${u(e,`warnings.next_issue`)}:</span> ${s}
                      </p>`:M}
                ${c.length?A`<section class="detail-section reference-links">
                        <h4 class="detail-heading">${u(e,`warnings.reference_links`)}</h4>
                        <ul class="links">
                          ${c.map(e=>A`<li>
                              <a href=${e} target="_blank" rel="noopener noreferrer">
                                <span>${e}</span>
                                <ha-icon icon="mdi:open-in-new" aria-hidden="true"></ha-icon>
                              </a>
                            </li>`)}
                        </ul>
                      </section>`:M}
              </div>`:M}
      </div>
    </details>`}},observations:Qt},sn=[{tag:n,ctor:_t,key:`all`},...Object.keys(on).map(e=>({tag:r[e],ctor:on[e],key:e}))];function cn(e,t){let r=e.entities?.[t];return!t.startsWith(`weather.`)||r?.platform!==`bom_australia`||!r.device_id?null:{config:{type:`custom:${n}`,device:r.device_id}}}window.customCards=window.customCards||[];for(let{tag:t,ctor:n,key:r}of sn)customElements.get(t)||customElements.define(t,n),window.customCards.some(e=>e.type===t)||window.customCards.push({type:t,name:u(void 0,`card.${r}.name`),description:u(void 0,`card.${r}.description`),preview:!0,documentationURL:e,...t===`bom-australia-card`?{getEntitySuggestion:cn}:{}});