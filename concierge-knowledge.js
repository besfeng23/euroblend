(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./catalogue.js'));
 else root.EuroblendKnowledge=factory(root.EuroblendCatalogue);
})(typeof globalThis!=='undefined'?globalThis:this,function(catalogue){
'use strict';
if(!catalogue)throw new Error('Load the approved Euroblend catalogue first');
const products=catalogue.names;
const entries={
greeting:{en:'Hi! Welcome to Euroblend. Are you looking for something to enjoy yourself, or exploring our drinks for your business?',fil:'Hi! Welcome sa Euroblend. Para sa sarili mo ba ang hinahanap mong drink, o para sa business?',action:null},
thanks:{en:'You’re welcome! If you have another question about our drinks, I’m here to help.',fil:'Walang anuman! Kung may iba ka pang tanong tungkol sa drinks namin, nandito lang ako.',action:null},
identity:{en:'I’m Euroblend’s automated concierge. I can help you explore the collection and prepare an enquiry, or connect you with our team for details I can’t confirm.',fil:'Ako ang automated concierge ng Euroblend. Tutulungan kitang pumili ng variant o maghanda ng enquiry. Maaari rin kitang ituro sa team para sa hindi ko pa makumpirma.',action:null},
clarify:{en:'What would you like to know — the variants, price, product information, or how to enquire?',fil:'Ano ang gusto mong malaman — mga variant, presyo, product information, o paano mag-enquire?',action:null},
catalog:{en:'Explore all eight variants: '+products.join(', ')+'.',fil:'May walong variant ang Euro Blend: '+products.join(', ')+'.',action:'collection'},
recommend:{en:'Which named variant interests you — vanilla, salted caramel, cacao, macchiato, classic ube, deep ube or Ube Milk? I can help you explore the matching names in our collection. Their names do not confirm ingredients or taste characteristics.',fil:'Anong variant ang interesado ka — vanilla, salted caramel, cacao, macchiato, classic ube, deep ube o Ube Milk? Tutulungan kitang tingnan ang katugmang pangalan sa collection. Hindi kumpirmasyon ng sangkap o lasa ang pangalan.',action:'collection'},
milk:{en:'Ube Milk is part of Euro Blend’s eight-variant collection. Its ingredients and prepared drink appearance must be confirmed from the actual product label.',fil:'Ang Ube Milk ay bahagi ng walong variants ng Euro Blend. Kailangang kumpirmahin ang ingredients at itsura ng inihandang inumin sa aktuwal na produkto.',action:'collection'},
taste:{en:'The variant names can help you explore the collection, but exact sweetness, creaminess and intensity have not been verified. Our team can confirm the flavor profile you prefer.',fil:'Makakatulong ang pangalan ng variant sa pagpili, pero hindi pa kumpirmado ang tamis, creaminess at intensity. Makapagtatanong ka sa team tungkol sa gusto mong flavor profile.',action:'contact'},
price:{en:'Current retail and wholesale prices are not published. Ask the Euro Blend team for a quotation and confirm the variant, quantity and delivery location.',fil:'Hindi pa nakalathala ang kasalukuyang retail at wholesale prices. Humingi ng quotation sa team at ilagay ang variant, quantity at delivery location.',action:'contact'},
prepare:{en:'Follow the instructions on the actual product packaging. Exact water volume, temperature, serving size and hot or iced preparation have not been confirmed. Ask the team for the instructions for your chosen variant.',fil:'Sundin ang instructions sa aktuwal na packaging. Hindi pa kumpirmado ang dami at temperatura ng tubig, serving size at hot o iced preparation. Tanungin ang team para sa napili mong variant.',action:'contact'},
ingredients:{en:'The ingredient list, ube content, coffee content and formulation have not been independently confirmed. Check the actual product label or request the ingredient information from Euro Blend.',fil:'Hindi pa kumpirmado ang ingredient list, ube content, coffee content at formulation. Tingnan ang aktuwal na label o humingi ng ingredient information sa Euro Blend.',action:'contact'},
allergens:{en:'Allergens, dairy, caffeine, sugar and dietary or medical suitability have not been verified. Do not assume any variant is allergen-free, dairy-free, caffeine-free, sugar-free or suitable for a medical condition. Check the exact product label and confirm with the team; ask a qualified health professional about personal medical needs.',fil:'Hindi pa kumpirmado ang allergens, dairy, caffeine, sugar at dietary o medical suitability. Huwag ipagpalagay na allergen-free, dairy-free, caffeine-free, sugar-free o angkop sa medical condition ang isang variant. Suriin ang mismong label at kumpirmahin sa team; kumonsulta sa health professional para sa personal na medical needs.',action:'contact'},
nutrition:{en:'Calories, nutrition facts and serving sizes have not been confirmed. Please request the current nutrition label for the exact variant.',fil:'Hindi pa kumpirmado ang calories, nutrition facts at serving size. Humingi ng kasalukuyang nutrition label para sa mismong variant.',action:'contact'},
pack:{en:'Selected carton and sachet artwork is available on the collection page. Confirm the actual pack weight, sachet quantity and packaging format with the team; the artwork is not a verified specification.',fil:'May carton at sachet artwork sa collection page para sa ilang variant. Kumpirmahin sa team ang aktuwal na timbang, bilang ng sachets at packaging format; hindi pa verified specification ang artwork.',action:'collection'},
order:{en:'You can prepare an enquiry and contact Euro Blend through its official Facebook page. Mention your chosen variant, quantity and delivery area. This website does not place an order or accept payment.',fil:'Maaari kang maghanda ng enquiry at magtanong sa official Facebook page ng Euro Blend. Sabihin ang variant, quantity at delivery area. Hindi nagpo-place ng order o tumatanggap ng payment ang website.',action:'contact'},
delivery:{en:'Delivery areas, shipping fees, lead times, pickup options and international shipping are not yet confirmed. Contact the team with your destination for the available arrangements.',fil:'Hindi pa kumpirmado ang delivery areas, shipping fees, lead time, pickup at international shipping. Ibigay sa team ang destination para malaman ang available arrangements.',action:'contact'},
payment:{en:'Payment methods, including GCash, bank transfer and cash on delivery, have not been confirmed. Verify payment instructions directly with Euro Blend; do not share payment credentials in this chat.',fil:'Hindi pa kumpirmado ang payment methods gaya ng GCash, bank transfer at COD. Kumpirmahin ang payment instructions sa Euro Blend; huwag magbigay ng payment credentials sa chat.',action:'contact'},
trade:{en:'Euro Blend welcomes enquiries from cafés, hotels, restaurants, retailers and prospective resellers or distributors. Share your business type, desired variants, estimated quantity and location. Minimum orders, pricing, territories and supply terms require confirmation.',fil:'Tumatanggap ang Euro Blend ng enquiries mula sa café, hotel, restaurant, retailer, reseller at distributor. Ibigay ang business type, variants, tantiyang quantity at location. Kailangan pang kumpirmahin ang minimum order, pricing, territory at supply terms.',action:'trade'},
safety:{en:'FDA registration, shelf life, storage requirements and other certifications have not been confirmed in our published information. Request the current product label and relevant documentation from the team.',fil:'Hindi pa kumpirmado sa published information ang FDA registration, shelf life, storage requirements at certifications. Humingi ng kasalukuyang product label at dokumentasyon sa team.',action:'contact'},
contact:{en:'Contact Euro Blend through its official Facebook page for a human representative. The website lists Parañaque, Metro Manila, Philippines. Business hours and exact pickup arrangements are not confirmed.',fil:'Makipag-ugnayan sa official Facebook page ng Euro Blend para sa human representative. Nasa website ang Parañaque, Metro Manila, Philippines. Hindi pa kumpirmado ang business hours at pickup arrangements.',action:'contact'},
brand:{en:'Euro Blend presents a Filipino ube beverage collection of eight variants. Explore the range and enquire directly with the team for current product information.',fil:'Ang Euro Blend ay may koleksiyon ng walong Filipino ube beverage variants. Tingnan ang collection at magtanong sa team para sa kasalukuyang product information.',action:'collection'},
unknown:{en:'I can help with Euro Blend products, preparation, orders and business enquiries. I do not have a confirmed answer to that specific question. Our team can assist you directly.',fil:'Makakatulong ako sa Euro Blend products, preparation, orders at business enquiries. Wala akong kumpirmadong sagot sa partikular na tanong na iyon. Makakatulong ang team nang direkta.',action:null}
};
const rules=[
 ['allergens',/\b(allerg\w*|dairy|lactose|caffeine|decaf|diabet\w*|sugar.free|sugar|vegan|halal|pregnan\w*|gluten|gatas|buntis|bawal|asukal|kape ba|healthy|healthier|healthiest|medical|medicine|cure\w*|kidney|blood pressure|children|kids|breastfeed\w*|kalusugan|malusog|pampapayat|pampagaling|gamot|sakit|bata|nagpapasuso|masustansya|masustansiya|masustansyang|masustansiyang)\b/i],
 ['safety',/\b(fda|registered|certif\w*|shelf.life|expir\w*|storage|safe|safety|ligtas|expiration|panis)\b/i],
 ['nutrition',/\b(calorie\w*|nutrition\w*|protein|carbs|serving size|calory)\b/i],
 ['ingredients',/\b(ingredient\w*|real ube|actual ube|contains|contain|made of|sangkap|totoong ube|may kape|formulation)\b/i],
 ['identity',/\b(are you (?:a )?(?:bot|ai|robot|human)|who are you|totoong tao|bot ka ba)\b/i],
 ['trade',/\b(resell\w*|distribut\w*|wholesale|business|bulk|hotel|restaurant|retail\w*|minimum order|franchise|cafe supply|supplier|negosyo|pakyawan)\b/i],
 ['price',/\b(price\w*|cost|how much|magkano|presyo|quotation|quote|pricing)\b/i],
 ['delivery',/\b(deliver\w*|ship\w*|courier|pickup|pick up|nationwide|export\w*|overseas|shipping fee|padala)\b/i],
 ['payment',/\b(pay\w*|gcash|maya|cod|bank transfer|cash on delivery|bayad)\b/i],
 ['prepare',/\b(prepar\w*|recipe|mix\w*|how to make|hot|iced|ice|water|timpla\w*|tubig|mainit|malamig)\b/i],
 ['pack',/\b(packag\w*|sachet\w*|grams?|weight|box|carton|ilang piraso)\b/i],
 ['order',/\b(order\w*|buy|purchase|stock|available|availability|bili\w*|saan mabibili|where to buy|meron ba)\b/i],
 ['taste',/\b(sweet\w*|cream\w*|strong\w*|intensity|taste|tamis|matamis|mapait|lasa)\b/i],
 ['milk',/\b(light lavender|ube milk)\b/i],
 ['recommend',/\b(recommend\w*|suggest\w*|best|try|choose|favorite|masarap|alin|ano mas)\b/i],
 ['catalog',/\b(variant\w*|flavou?r\w*|collection|lineup|walo|ilang flavor|menu)\b/i],
 ['contact',/\b(contact|representative|human|agent|phone|facebook|messenger|hours|address|location|kausap|tawag)\b/i],
 ['brand',/\b(euro\s?blend|what is|ano ang|about)\b/i]
];
const hasTopic=value=>typeof value==='string'&&Object.prototype.hasOwnProperty.call(entries,value);
const normalise=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const aliases=catalogue.products.flatMap(product=>[product.name,...product.aliases].map(alias=>({product,alias:normalise(alias)}))).sort((a,b)=>b.alias.length-a.alias.length);
function productsIn(message){
 const q=' '+normalise(message)+' ',found=[];
 for(const {product,alias} of aliases){
  let at=q.indexOf(' '+alias+' ');
  while(at>=0){
   const start=at+1,end=start+alias.length;
   if(!found.some(hit=>start<hit.end&&end>hit.start))found.push({product,start,end});
   at=q.indexOf(' '+alias+' ',at+1);
  }
 }
 return [...new Map(found.sort((a,b)=>a.start-b.start).map(hit=>[hit.product.key,hit.product])).values()];
}
function productIn(message){const matches=productsIn(message);return matches.length===1?matches[0].name:null}
function classify(message){
 const q=String(message||'').trim().slice(0,600);
 if(/^(?:hi|hello|hey|good (?:morning|afternoon|evening)|kumusta|kamusta|magandang (?:umaga|hapon|gabi))(?: there| po)?[!.?\s]*$/i.test(q))return ['greeting'];
 if(/^(?:thanks|thank you|salamat|maraming salamat)(?: po| so much)?[!.?\s]*$/i.test(q))return ['thanks'];
 if(/^(?:yes|no|sure|okay|ok|opo|oo|sige|hindi)(?: please| po)?[!.?\s]*$/i.test(q))return ['clarify'];
 const ids=rules.filter(([,re])=>re.test(q)).map(([id])=>id);
 return ids.length?ids.slice(0,2):productsIn(q).length?['catalog']:['unknown'];
}
function language(value){return value==='fil'?'fil':'en'}
function inferLanguage(message,preferred){return preferred==='fil'||/\b(?:magkano|presyo|paano|saan|ano|alin|gusto|ayaw|meron|mayroon|salamat|po|opo|kumusta|kamusta|timpla\w*|bibili|mabibili|buntis|asukal|sangkap|kalusugan|malusog|ligtas|masustansya|masustansiya)\b/i.test(message)?'fil':'en'}
const preferences=Object.freeze({'vanilla':'vanilla','salted-caramel':'salted caramel','criollo-salted-caramel':'salted caramel','classic':'classic ube','criollo-cacao':'cacao','macchiato':'macchiato','latte':'deep ube','milk':'ube milk'});
const preferenceNames=new Set(Object.values(preferences));
function contextOf(value){
 const input=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const product=catalogue.findProduct(input.product);
 const ctx={product:product?product.name:null,topic:hasTopic(input.topic)?input.topic:null};
 if(['personal','business'].includes(input.goal))ctx.goal=input.goal;
 if(Number.isSafeInteger(input.quantity)&&input.quantity>=1&&input.quantity<=9999)ctx.quantity=input.quantity;
 if(preferenceNames.has(input.preference))ctx.preference=input.preference;
 if(['order','flavor','quantity','business'].includes(input.pending))ctx.pending=input.pending;
 if(Array.isArray(input.recentTopics))ctx.recentTopics=input.recentTopics.filter(hasTopic).slice(-4);
 return ctx;
}
function answer(ids,lang){
 lang=language(lang);
 const safe=[...new Set(Array.isArray(ids)?ids.filter(hasTopic):[])].slice(0,2);
 if(!safe.length)safe.push('unknown');
 return {reply:safe.map(id=>entries[id][lang]).join('\n\n'),actions:[...new Set(safe.map(id=>entries[id].action).filter(Boolean))],topics:safe};
}
function respond(message,preferred,previous={},selected){
 const q=String(message||'').trim().slice(0,600),lang=inferLanguage(q,preferred),fil=lang==='fil',prior=contextOf(previous);
 const mentioned=productIn(q),rejected=mentioned&&/\b(?:do not like|don't like|dont like|dislike|not (?:keen on|interested in)|ayaw)\b/i.test(q);
 const named=rejected?null:mentioned,product=named||(rejected&&prior.product===mentioned?null:prior.product);
 const local=classify(q),social=['greeting','thanks','identity'].includes(local[0]);
 let topics=Array.isArray(selected)?selected.filter(hasTopic).slice(0,2):local;
 if(!topics.length)topics=local;
 const next={...prior,product};
 if(!social)delete next.pending;
 if(rejected)delete next.preference;
 if(/\b(?:for (?:myself|me|my family)|personal use|sarili ko|para sa akin)\b/i.test(q))next.goal='personal';
 if(/\b(?:my (?:cafe|café|shop|hotel|restaurant|business)|resell\w*|distribut\w*|wholesale|negosyo)\b/i.test(q))next.goal='business';
 const bareQuantity=q.match(/^([1-9]\d{0,3})(?:\s*(?:boxes|box|cartons?|kahon|packs?|sachets?))?(?:\s+(?:please|po))?[!.?\s]*$/i);
 const quantity=q.match(/(?:^|[^\w.+,\-])([1-9]\d{0,3})\s*(?:boxes|box|cartons?|kahon)\b/i)||((prior.pending==='quantity'||product)?bareQuantity:null);
 if(quantity)next.quantity=Number(quantity[1]);
 const namedProduct=catalogue.findProduct(named);
 const expressedPreference=namedProduct&&(/\b(?:like|love|prefer|gusto|type|enjoy|hanap)\b/i.test(q)||prior.pending==='flavor');
 if(expressedPreference)next.preference=preferences[namedProduct.key];
 if(next.goal==='personal'&&next.goal!==prior.goal&&local.every(x=>['unknown','brand'].includes(x)))topics=['recommend'];
 if(next.goal==='business'&&next.goal!==prior.goal&&local.every(x=>['unknown','brand','trade'].includes(x)))topics=['trade'];
 if(expressedPreference&&local.every(x=>['unknown','catalog','brand','recommend','taste','milk'].includes(x)))topics=local.includes('taste')?['recommend','taste']:['recommend'];
 if(rejected&&local.every(x=>['unknown','catalog','brand','recommend','taste','milk'].includes(x)))topics=['recommend'];
 if(prior.pending==='order'&&/^(?:yes|sure|okay|ok|opo|oo|sige)(?: please| po)?[!.?\s]*$/i.test(q))topics=['order'];
 if(prior.pending==='order'&&/^(?:no|not now|no thanks|hindi|wag muna)[!.?\s]*$/i.test(q))topics=['thanks'];
 if(quantity&&['price','order','trade'].includes(prior.topic)&&local.every(x=>['unknown','pack','brand'].includes(x)))topics=[prior.topic];
 // A quantity after choosing a product answers the enquiry invitation; it is
 // not an unrelated question. Count alone does not establish a pack format.
 if(bareQuantity&&quantity&&product&&(['recommend','catalog','milk'].includes(prior.topic)||prior.pending==='order')&&local.every(x=>['unknown','pack','brand'].includes(x)))topics=['order'];
 // Factual and social requests always retain their local interpretation.
 if(social||local.some(x=>['allergens','safety','nutrition','ingredients','payment'].includes(x)))topics=local;
 if(topics[0]==='unknown'&&named)topics=[prior.topic==='recommend'?'recommend':'catalog'];
 if(named&&prior.topic==='recommend'&&topics.every(x=>['catalog','milk','unknown','brand'].includes(x)))topics=['recommend'];
 if(topics[0]==='unknown'&&/^(?:what about|how about|and|paano naman|eh|ito|iyon|that one)\b/i.test(q)&&prior.topic)topics=[prior.topic];
 if(named&&prior.topic&&['price','order','prepare','delivery','pack','ingredients','allergens','nutrition','taste'].includes(prior.topic)&&topics.every(x=>['catalog','milk','unknown','brand'].includes(x))&&!/\b(what is|ano ang|variants|flavou?rs|list|collection|menu)\b/i.test(q))topics=[prior.topic];
 if(topics.length>1&&topics.some(x=>!['catalog','brand','milk'].includes(x)))topics=topics.filter(x=>!['catalog','brand','milk'].includes(x));
 const result=answer(topics,lang),topic=result.topics[0];let reply=result.reply;
 if(topic==='greeting'&&(prior.product||prior.goal))reply=fil?'Hi ulit! '+(prior.product?'Pinag-uusapan natin ang '+prior.product+'. ':'')+'Gusto mo bang ituloy ang pagpili o maghanda ng enquiry?':'Hi again! '+(prior.product?'We were discussing '+prior.product+'. ':'')+'Would you like to keep exploring or prepare an enquiry?';
 if(topic==='price')reply=fil?(product?'Para sa '+product+', wala pa akong kumpirmadong presyo. ':'Wala pa akong kumpirmadong price list. ')+'Anong quantity ang balak mong kunin? Makukumpirma ng team ang available pack format at quotation.':(product?'I don’t have a confirmed price for '+product+' yet. ':'I don’t have the current price list yet. ')+'What quantity are you considering? Our team can confirm the available pack format and a quotation.';
 if(topic==='recommend'){
  if(named)reply=fil?'Dahil binanggit mo ang '+named+', puwede nating tingnan ang variant na iyon. Gusto mo bang maghanda ng enquiry para dito?':'Since you mentioned '+named+', you could explore that named variant. Would you like help preparing an enquiry about it?';
  else reply=fil?(rejected?'Maaari tayong tumingin sa ibang variant. ':'')+'Anong pangalan ang interesado ka — vanilla, salted caramel, cacao, macchiato, classic ube, deep ube o Ube Milk?':(rejected?'We can explore another variant. ':'')+'Which named variant interests you — vanilla, salted caramel, cacao, macchiato, classic ube, deep ube or Ube Milk?';
  next.pending=named?'order':'flavor';
 }
 if(topic==='price'&&!next.quantity)next.pending='quantity';
 if(topic==='trade'&&next.goal==='business')next.pending='business';
 if(topic==='order'&&product)reply=fil?(next.quantity?'Noted ang hiling mong quantity na '+next.quantity+' para sa '+product+'. Puwede':'Para sa '+product+', puwede')+' mong ihanda ang enquiry para sa team. Sila ang magkukumpirma ng available pack format, presyo, stock at delivery bago ka umorder. Hindi pa ito isang order.':(next.quantity?'I’ve noted your requested quantity of '+next.quantity+' for '+product+'. You can':'For '+product+', you can')+' prepare an enquiry for our team. They’ll confirm the available pack format, price, stock and delivery arrangements before you order. No order has been placed.';
 if(topic==='price'&&next.quantity)reply=fil?'Noted ang hiling mong quantity na '+next.quantity+(product?' para sa '+product:'')+'. Wala pa akong confirmed na presyo. Maaari mong ihanda ang enquiry para makumpirma ng team ang available pack format at quotation.':'I’ve noted your requested quantity of '+next.quantity+(product?' for '+product:'')+'. I don’t have confirmed pricing yet. You can prepare an enquiry so the team can confirm the available pack format and a quotation.';
 if(topic==='trade'&&next.goal==='business')reply=fil?'Matutulungan kitang maghanda ng business enquiry. '+(next.quantity?'Noted ang hiling mong quantity na '+next.quantity+'. ':'')+'Aling variants'+(next.quantity?'':' at tantiyang quantity')+' ang gusto mong itanong sa team? Kailangan pa nilang kumpirmahin ang pack format, presyo at supply terms.':'I can help you prepare a business enquiry. '+(next.quantity?'I’ve noted your requested quantity of '+next.quantity+'. ':'')+'Which variants'+(next.quantity?'':' and approximate quantity')+' would you like to ask the team about? They still need to confirm the pack format, pricing and supply terms.';
 if(topic==='unknown')reply=fil?'Gusto kong makatulong. Maaari mo bang sabihin kung anong variant o detalye ang tinutukoy mo?':'I’d like to help. Could you tell me a little more about what you’re looking for?';
 if(topic==='catalog'&&named&&!/\b(variants|flavou?rs|list|collection|menu|walo)\b/i.test(q))reply=fil?named+' ay bahagi ng walong variants ng Euroblend. Ano ang gusto mong malaman tungkol dito — presyo, product information, o paano mag-enquire?':named+' is part of Euroblend’s eight-variant collection. What would you like to know about it — price, product information, or how to enquire?';
 if(result.topics.length>1&&reply!==result.reply)reply+='\n\n'+entries[result.topics[1]][lang];
 next.recentTopics=[...(prior.recentTopics||[]),...result.topics].slice(-4);
 return {...result,reply,language:lang,context:{...next,topic:['greeting','thanks','identity','unknown','clarify'].includes(topic)?prior.topic:topic}};
}
// This deliberately lossy projection is the ONLY customer input sent to a model.
// It contains fixed category IDs and approved product keys, never chat text or contact details.
function routingInput(message,preferred,previous={},fallback=respond(message,preferred,previous)){
 const q=String(message||'').trim().slice(0,600),prior=contextOf(previous),current=contextOf(fallback.context);
 const signals=[];
 if(/\b(?:customers?|guests?|patrons?|clients?|customer ko|customers ko|mga customer|bisita|paninda|ibenta)\b/i.test(q))signals.push('business_audience');
 if(/\b(?:for (?:myself|me|my family)|personal use|sarili ko|para sa akin)\b/i.test(q))signals.push('personal_use');
 if(/\b(?:my (?:cafe|café|shop|hotel|restaurant|business)|resell\w*|distribut\w*|wholesale|negosyo)\b/i.test(q))signals.push('business_use');
 if(/\b(?:like|love|prefer|gusto|type|enjoy|hanap)\b/i.test(q))signals.push('preference');
 if(/\b(?:recommend\w*|suggest\w*|choose|try|alin|ano mas)\b/i.test(q))signals.push('discovery');
 if(/^(?:what about|how about|and|paano naman|eh|ito|iyon|that one)\b/i.test(q))signals.push('follow_up');
 const routeTopics=new Set(['catalog','recommend','trade','clarify','unknown']);
 const candidates=fallback.topics.filter(topic=>routeTopics.has(topic));
 if(signals.includes('business_audience')||signals.includes('business_use'))candidates.push('trade');
 if(signals.includes('personal_use')||signals.includes('preference')||signals.includes('discovery'))candidates.push('recommend');
 candidates.push('clarify');
 const named=productsIn(q).map(product=>product.key),currentProduct=catalogue.findProduct(current.product);
 // Multiple named options are not permission for a model to invent a preference.
 const productKeys=named.length===1?named:named.length>1?[]:currentProduct?[currentProduct.key]:[];
 return {
  language:language(fallback.language),signals,
  candidateTopics:[...new Set(candidates)],productKeys,
  goal:current.goal||null,preference:current.preference||null,pending:prior.pending||null,
  previousTopic:prior.topic,hasQuantity:Boolean(current.quantity),recentTopics:prior.recentTopics||[]
 };
}
return {products,entries,classify,answer,language,inferLanguage,contextOf,productIn,productsIn,respond,routingInput};
});
