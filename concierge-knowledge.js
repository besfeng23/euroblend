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
 ['order',/\b(order\w*|buy|purchase|stock|available|availability|enquir\w*|inquir\w*|bili\w*|saan mabibili|where to buy|meron ba)\b/i],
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

// Dialog state is an allowlisted description of the last question, never a transcript.
function goalIn(q,prior={}){
 const s=normalise(q);
 if(/\b(?:not for (?:my )?business|not for resale|not for selling|hindi pang negosyo)\b/.test(s))return 'personal';
 if(/\b(?:not for myself|not for personal use|hindi para sa sarili)\b/.test(s))return 'business';
 const personal=/\b(?:for (?:myself|me|my family|personal use|my own enjoyment)|(?:enjoy|treat|pamper) myself|(?:just|only) (?:me|myself)|my own use|personal use|for personal enjoyment|for (?:my )?home|at home for myself|for my family|sarili ko|para sa akin|pang sarili|pang personal|pang bahay|personal consumption)\b/.test(s)||s==='personal'||s==='myself'||s==='personal enjoyment';
 const business=/\b(?:for (?:my )?(?:business|cafe|shop|hotel|restaurant|store|customers|resale)|my (?:cafe|shop|hotel|restaurant|business)|resell\w*|distribut\w*|wholesale|negosyo|pang negosyo|pang benta|para sa business|for selling|for retail)\b/.test(s)||s==='business'||s==='commercial use';
 if(personal&&business)return null;
 if(personal)return 'personal';
 if(business)return 'business';
 if(prior.pending==='goal'&&/^(?:personal|for me|me|sarili|personal lang|pang akin|ako lang|my family)$/.test(s))return 'personal';
 return null;
}
const isConfused=q=>/^(?:what (?:do you mean|does that mean)|what do you mean by that|i (?:do not|don t|dont) understand|not sure what you mean|can you explain|please explain|explain|huh|ano(?:ng)? ibig sabihin(?: mo)?|anong ibig mong sabihin|di ko gets|hindi ko maintindihan|paki explain)(?: please| po)?$/.test(normalise(q));
const isUndecided=q=>/^(?:(?:i (?:am|m) )?(?:not sure|undecided|new to (?:this|ube))|i (?:do not|don t|dont) know(?: yet)?|anything|surprise me|you (?:choose|decide|pick)|your choice|recommend something|help me choose(?: a flavor)?|kahit ano|ikaw na|di ko alam|hindi ko alam|wala pa akong napili|baguhan ako)(?: please| po)?$/.test(normalise(q));
const discoveryOnly=topics=>topics.every(id=>['unknown','brand','catalog','recommend','milk','clarify','trade'].includes(id));
function familyOptions(q){
 const s=normalise(q);
 if(/^(?:(?:i (?:like|prefer|want|love)|gusto ko(?: ng| ang)?) )?(?:coffee(?: inspired(?: drinks| names)?)?|cafe(?: collection)?|coffee style|kape)(?: please| po)?$/.test(s))return catalogue.products.filter(p=>p.family==='cafe').map(p=>p.key);
 if(/^(?:(?:i (?:like|prefer|want|love)|gusto ko(?: ng| ang)?) )?(?:caramel|caramel options|caramel variants)(?: please| po)?$/.test(s))return ['criollo-salted-caramel','salted-caramel'];
 if(/^(?:(?:i (?:like|prefer|want|love)|gusto ko(?: ng| ang)?) )?(?:ube|ube collection|signature ube|ube options|ube variants)(?: please| po)?$/.test(s))return ['classic','latte','milk'];
 if(/^(?:(?:i (?:like|prefer|want|love)|gusto ko(?: ng| ang)?) )?(?:chocolate|chocolate flavored|tsokolate)(?: please| po)?$/.test(s))return ['criollo-cacao'];
 return [];
}
function orderedChoice(q,prior){
 const s=normalise(q),options=prior.options||[];
 const m=s.match(/^(?:(?:the )?(first|second|third|1st|2nd|3rd|una|pangalawa|pangatlo)(?: one| option| choice| variant)?|option ([123])|number ([123]))(?: please| po)?$/);
 if(!m||!options.length)return null;
 const index=m[2]||m[3]?Number(m[2]||m[3])-1:({first:0,'1st':0,una:0,second:1,'2nd':1,pangalawa:1,third:2,'3rd':2,pangatlo:2})[m[1]];
 return catalogue.byKey[options[index]]?.name||null;
}
function choiceReply(keys,fil){
 const names=keys.map(key=>catalogue.byKey[key].name);
 return (fil?'Narito ang mga variant na puwede mong tingnan: ':'Here '+(names.length===1?'is one name':names.length===2?'are two names':'are three names')+' from our collection to explore: ')+names.join('; ')+'. '+(fil?'Alin ang interesado ka? Ang eksaktong lasa at ingredients ay kailangan pang kumpirmahin.':'Which one catches your interest? The exact flavor profile and ingredients still need confirmation.');
}
function recoveryReply(prior,fil){
 const p=prior.product;
 if(prior.pending==='goal')return fil?'Ang ibig kong sabihin: para sa sarili mo ba ang drinks, o gusto mong magtanong tungkol sa pagbebenta o supply sa business?':'I mean whether you are choosing drinks for yourself, or asking about selling or serving them in a business.';
 if(prior.pending==='flavor'){
  if(prior.options?.length)return fil?'Pumili lang ng isa sa mga variant na ito: '+prior.options.map(k=>catalogue.byKey[k].name).join(', ')+'. Maaari mo ring sabihin kung hindi ka pa sigurado.':'I was offering you a few specific options: '+prior.options.map(k=>catalogue.byKey[k].name).join(', ')+'. You can choose by name or say you are not sure.';
  return fil?'Tinutulungan kitang pumili batay sa mga pangalan ng variants. Halimbawa, Vanilla Latte, Ube Macchiato o Classic Ube Latte. Hindi mo kailangang alam na ang gusto mo.':'I was asking which product name appeals to you. For example, Vanilla Latte, Ube Macchiato or Classic Ube Latte. You do not need to have a preference yet; I can show a few options.';
 }
 if(prior.pending==='quantity')return fil?'Ilang piraso o pack ang gusto mong itanong'+(p?' para sa '+p:'')+'? Halimbawa, 2 kahon. Kumpirmahin pa ng team ang pack format at presyo.':'I was asking for your approximate quantity'+(p?' of '+p:'')+'. For example, 2 boxes. The team will confirm the pack format and price.';
 if(prior.pending==='order')return fil?'Kung interesado ka sa '+(p||'napiling variant')+', matutulungan kitang maghanda ng message para humingi ng presyo at stock. Hindi ito awtomatikong order.':'If you are interested in '+(p||'that variant')+', I can help prepare a message requesting a price and availability. This does not place an order.';
 if(prior.pending==='business')return fil?'Puwede tayong maghanda ng business enquiry tungkol sa gustong variants at quantity. Ang team ang magkukumpirma ng presyo at supply terms.':'I can help you prepare a business enquiry with the variants and approximate quantity you need. Our team confirms pricing and supply terms.';
 return fil?'Maaari kitang tulungan pumili ng variant o maghanda ng enquiry. Para sa sarili mo ba o para sa business?':'Tell me a little more about your goal: are you choosing drinks for yourself, or exploring a business enquiry?';
}
function suggestionsFor(value,lang){
 const c=contextOf(value),fil=language(lang)==='fil';
 if(c.pending==='goal')return fil?['Para sa sarili ko','Para sa business ko','Ipakita ang walong variants']:['For myself','For my business','Show all eight variants'];
 if(c.pending==='flavor'){
  if(c.options?.length)return [...c.options.map(k=>catalogue.byKey[k].name),fil?'Ipakita ang walong variants':'Show all eight variants'];
  return fil?['Coffee-inspired names','Vanilla','Caramel','Ube collection','Kahit ano']:['Coffee-inspired names','Vanilla','Caramel','Ube collection','Surprise me'];
 }
 if(c.pending==='order')return fil?['Sige','Magkano?','Ibang variant']:['Yes please','How much?','Another variant'];
 if(c.pending==='quantity')return fil?['1 kahon','2 kahon','Hindi pa sigurado']:['1 box','2 boxes','Not sure yet'];
 if(c.pending==='business')return fil?['Ipakita ang walong variants','Magkano?','Paano mag-enquire?']:['Show all eight variants','Request a quotation','How do I enquire?'];
 return fil?['Alin ang puwedeng subukan?','Magkano?','Paano bumili?']:['Help me choose a flavor','How much?','How do I enquire?'];
}

function contextOf(value){
 const input=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const product=catalogue.findProduct(input.product);
 const ctx={product:product?product.name:null,topic:hasTopic(input.topic)?input.topic:null};
 if(['personal','business'].includes(input.goal))ctx.goal=input.goal;
 if(Number.isSafeInteger(input.quantity)&&input.quantity>=1&&input.quantity<=9999)ctx.quantity=input.quantity;
 if(preferenceNames.has(input.preference))ctx.preference=input.preference;
 if(['goal','order','flavor','quantity','business'].includes(input.pending))ctx.pending=input.pending;
 if(ctx.pending==='flavor'&&Array.isArray(input.options)){const keys=[...new Set(input.options.filter(key=>typeof key==='string'&&Object.hasOwn(catalogue.byKey,key)))].slice(0,3);if(keys.length)ctx.options=keys;}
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
 const mentioned=productIn(q)||orderedChoice(q,prior),rejected=mentioned&&/\b(?:do not like|don't like|dont like|dislike|not (?:keen on|interested in)|don['’]?t want|do not want|ayaw|ayoko)\b/i.test(q);
 const named=rejected?null:mentioned,product=named||(rejected&&prior.product===mentioned?null:prior.product);
 const local=classify(q),social=['greeting','thanks','identity'].includes(local[0]);
 let topics=Array.isArray(selected)?selected.filter(hasTopic).slice(0,2):local;
 if(!topics.length)topics=local;
 const next={...prior,product};
 if(!social){delete next.pending;delete next.options;}
 if(named&&prior.product&&named!==prior.product){delete next.quantity;delete next.preference;}
 if(rejected)delete next.preference;
 const declaredGoal=goalIn(q,prior);
 if(declaredGoal){if(prior.goal&&prior.goal!==declaredGoal)delete next.quantity;next.goal=declaredGoal;}
 const bareQuantity=q.match(/^([1-9]\d{0,3})(?:\s*(?:boxes|box|cartons?|kahon|packs?|sachets?))?(?:\s+(?:please|po))?[!.?\s]*$/i);
 const quantity=q.match(/(?:^|[^\w.+,\-])([1-9]\d{0,3})\s*(?:boxes|box|cartons?|kahon)\b/i)||((prior.pending==='quantity'||product)?bareQuantity:null);
 if(quantity)next.quantity=Number(quantity[1]);
 const namedProduct=catalogue.findProduct(named);
 const expressedPreference=namedProduct&&(/\b(?:like|love|prefer|gusto|type|enjoy|hanap)\b/i.test(q)||prior.pending==='flavor');
 if(expressedPreference)next.preference=preferences[namedProduct.key];
 if(declaredGoal==='personal'&&discoveryOnly(local))topics=['recommend'];
 if(declaredGoal==='business'&&discoveryOnly(local))topics=['trade'];
 if(next.goal==='business'&&prior.pending==='business'&&named&&discoveryOnly(local))topics=['trade'];
 if(expressedPreference&&next.goal!=='business'&&local.every(x=>['unknown','catalog','brand','recommend','taste','milk'].includes(x)))topics=local.includes('taste')?['recommend','taste']:['recommend'];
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
 if(topic==='greeting'&&!prior.product&&!prior.goal)next.pending='goal';
 if(topic==='greeting'&&(prior.product||prior.goal))reply=fil?'Hi ulit! '+(prior.product?'Pinag-uusapan natin ang '+prior.product+'. ':'')+'Gusto mo bang ituloy ang pagpili o maghanda ng enquiry?':'Hi again! '+(prior.product?'We were discussing '+prior.product+'. ':'')+'Would you like to keep exploring or prepare an enquiry?';
 if(topic==='price')reply=fil?(product?'Para sa '+product+', wala pa akong kumpirmadong presyo. ':'Wala pa akong kumpirmadong price list. ')+'Anong quantity ang balak mong kunin? Makukumpirma ng team ang available pack format at quotation.':(product?'I don’t have a confirmed price for '+product+' yet. ':'I don’t have the current price list yet. ')+'What quantity are you considering? Our team can confirm the available pack format and a quotation.';
 if(topic==='recommend'){
  if(named)reply=fil?'Dahil binanggit mo ang '+named+', puwede nating tingnan ang variant na iyon. Gusto mo bang maghanda ng enquiry para dito?':'Since you mentioned '+named+', you could explore that named variant. Would you like help preparing an enquiry about it?';
  else reply=fil?(rejected?'Maaari tayong tumingin sa ibang variant. ':next.goal==='personal'?'Sige, para sa sarili mo! ':'')+'Aling mga pangalan ang gusto mong tingnan: coffee-inspired, vanilla, caramel, o ube? Kung hindi ka pa sigurado, puwede kitang bigyan ng ilang options.':(rejected?'We can explore another variant. ':next.goal==='personal'?'Great, something for yourself! ':'')+'Which names appeal to you: coffee-inspired names, vanilla, caramel, or ube? If you’re not sure, I can show you a few options.';
  next.pending=named?'order':'flavor';
 }
 if(topic==='price'&&!next.quantity)next.pending='quantity';
 if(topic==='trade'&&next.goal==='business')next.pending='business';
 if(topic==='order'&&product)reply=fil?(next.quantity?'Noted ang hiling mong quantity na '+next.quantity+' para sa '+product+'. Puwede':'Para sa '+product+', puwede')+' mong ihanda ang enquiry para sa team. Sila ang magkukumpirma ng available pack format, presyo, stock at delivery bago ka umorder. Hindi pa ito isang order.':(next.quantity?'I’ve noted your requested quantity of '+next.quantity+' for '+product+'. You can':'For '+product+', you can')+' prepare an enquiry for our team. They’ll confirm the available pack format, price, stock and delivery arrangements before you order. No order has been placed.';
 if(topic==='price'&&next.quantity)reply=fil?'Noted ang hiling mong quantity na '+next.quantity+(product?' para sa '+product:'')+'. Wala pa akong confirmed na presyo. Maaari mong ihanda ang enquiry para makumpirma ng team ang available pack format at quotation.':'I’ve noted your requested quantity of '+next.quantity+(product?' for '+product:'')+'. I don’t have confirmed pricing yet. You can prepare an enquiry so the team can confirm the available pack format and a quotation.';
 if(topic==='trade'&&next.goal==='business')reply=fil?'Matutulungan kitang maghanda ng business enquiry. '+(next.quantity?'Noted ang hiling mong quantity na '+next.quantity+'. ':'')+'Aling variants'+(next.quantity?'':' at tantiyang quantity')+' ang gusto mong itanong sa team? Kailangan pa nilang kumpirmahin ang pack format, presyo at supply terms.':'I can help you prepare a business enquiry. '+(next.quantity?'I’ve noted your requested quantity of '+next.quantity+'. ':'')+'Which variants'+(next.quantity?'':' and approximate quantity')+' would you like to ask the team about? They still need to confirm the pack format, pricing and supply terms.';
  if(topic==='unknown'||topic==='clarify'){
  next.pending=prior.pending||(prior.product?'order':prior.goal==='business'?'business':prior.goal==='personal'?'flavor':'goal');
  if(next.pending==='flavor'&&prior.options)next.options=prior.options;
  reply=recoveryReply({...next,product:prior.product||next.product},fil);
 }
 // Resolve the customer's reply to the previous question, without guessing facts.
 if(discoveryOnly(local)&&!declaredGoal&&!social&&!rejected){
  const family=!named?familyOptions(q):[];
  const multi=productsIn(q).map(p=>p.key);
  const undecided=isUndecided(q)||/^(?:not sure yet|hindi pa sigurado|i am not sure yet|i m not sure yet)$/.test(normalise(q));
  const other=/^(?:another variant|different flavor|something else|other options|ibang variant|iba naman)(?: please| po)?$/.test(normalise(q));
  if(isConfused(q)){
   next.pending=prior.pending||(prior.product?'order':prior.goal==='business'?'business':prior.goal==='personal'?'flavor':'goal');
   if(next.pending==='flavor'&&prior.options)next.options=prior.options;
   reply=recoveryReply({...next,product:prior.product||next.product},fil);
   result.topics=['clarify'];result.actions=[];
  }else if(undecided&&prior.pending==='quantity'){
   next.pending='quantity';reply=fil?'Okay lang kung hindi pa sigurado. Maaari kang humingi muna ng quotation at kumpirmahin ang quantity sa team.':'No problem if you do not know the quantity yet. You can request a quotation first and confirm the quantity with our team.';result.topics=['clarify'];result.actions=['contact'];
  }else if(family.length||multi.length>1||(undecided&&(!prior.pending||['goal','flavor','order'].includes(prior.pending)))||other){
   const keys=family.length?family:multi.length>1?multi.slice(0,3):other?['macchiato','classic','milk'].filter(k=>catalogue.byKey[k].name!==prior.product):['macchiato','vanilla','classic'];
   next.product=null;delete next.preference;delete next.quantity;
   next.pending='flavor';next.options=keys;reply=choiceReply(keys,fil);result.topics=['recommend'];result.actions=['collection'];
  }
 }
 if(topic==='trade'&&next.goal==='business'&&next.product){
  reply=fil?'Para sa business enquiry tungkol sa '+next.product+', '+(next.quantity?'noted ang quantity na '+next.quantity+'. Ihanda ang enquiry at kumpirmahin ang quotation at supply terms sa team.':'anong tantiyang quantity ang kailangan mo? Kumpirmahin pa ng team ang presyo at supply terms.'):'For your business enquiry about '+next.product+', '+(next.quantity?'I’ve noted your requested quantity of '+next.quantity+'. Prepare an enquiry so our team can confirm a quotation and supply terms.':'what approximate quantity do you need? Our team will confirm pricing and supply terms.');
  next.pending=next.quantity?'business':'quantity';result.actions=['trade','contact'];
 }
 if(topic==='catalog'&&named&&!/\b(variants|flavou?rs|list|collection|menu|walo)\b/i.test(q))reply=fil?named+' ay bahagi ng walong variants ng Euroblend. Ano ang gusto mong malaman tungkol dito — presyo, product information, o paano mag-enquire?':named+' is part of Euroblend’s eight-variant collection. What would you like to know about it — price, product information, or how to enquire?';
 if(result.topics.length>1&&reply!==result.reply)reply+='\n\n'+entries[result.topics[1]][lang];
 next.recentTopics=[...(prior.recentTopics||[]),...result.topics].slice(-4);
 const finalTopic=result.topics[0];
 if(next.pending!=='flavor')delete next.options;
 return {...result,reply,language:lang,context:contextOf({...next,topic:['greeting','thanks','identity','unknown','clarify'].includes(finalTopic)?prior.topic:finalTopic})};
}
// This deliberately lossy projection is the ONLY customer input sent to a model.
// It contains fixed category IDs and approved product keys, never chat text or contact details.
function routingInput(message,preferred,previous={},fallback=respond(message,preferred,previous)){
 const q=String(message||'').trim().slice(0,600),prior=contextOf(previous),current=contextOf(fallback.context);
 const signals=[];
 if(/\b(?:customers?|guests?|patrons?|clients?|customer ko|customers ko|mga customer|bisita|paninda|ibenta)\b/i.test(q))signals.push('business_audience');
 const declaredGoal=goalIn(q,prior);
 if(declaredGoal==='personal')signals.push('personal_use');
 if(declaredGoal==='business')signals.push('business_use');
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
return {products,entries,classify,answer,language,inferLanguage,contextOf,productIn,productsIn,respond,routingInput,suggestionsFor};
});
