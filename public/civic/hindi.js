// Share the existing ticket logic. Convert only the assistant's working copy.
function hindi(){return turnLanguage.startsWith('hi-')}
function mix(){return turnLanguage==='hi-mix'}
function hiInput(raw){
 let a=clean(raw.replace(/[०-९]/g,c=>c.charCodeAt(0)-2406))
 const commands={
 yes:'अ कर दो|हाँ कर्दो|हां कर्दो|हाँ करदो|हां करदो|haanji|हाँजी|जी हाँ कर दो|हाँ जी कर दो|haan ji kar do|हाँ हाँ|हां हां|हां जी|जी हां कर दीजिए|हां कंफर्म|हाँ कन्फर्म|हां कन्फर्म कर दो|हाँ कर दीजिए|haan kar dijiye|haan ji kar do|haan|han|ha|haa|haan ji|ji haan|haan kar do|kar do|हाँ|हां|हा|जी|जी हाँ|जी हां|हाँ जी|हां जी|कर दो|हां कर दो|हाँ कर दो|दर्ज करो|शिकायत दर्ज करो|ठीक है|ठीक|कन्फर्म|कंफर्म|ओके|यस|जोड़ दो|submit kar do|confirm karo|confirm kar do|haan submit karo|haan confirm karo|हाँ दर्ज करो',
 no:'नह|ना|न|नहीं जी|ना जी|मत कीजिए|nhi|na ji|नहीं|नही|nahi|nahin|na',cancel:'रद्द|रद्द करो|बंद करो|कैंसल|मत करो|cancel karo|rehne do',
 separate:'अलग|अलग शिकायत|अलग से|alag|alag se|alag complaint',fixed:'ठीक हो गया|हो गया|ठीक हो गया है|समस्या हल हो गई|ठीक हो गई|theek ho gaya|thik ho gaya|ho gaya|fix ho gaya',
 reopen:'अभी भी खराब है|अभी भी खराब|ठीक नहीं हुआ|नहीं हुआ|फिर से खोलो|दोबारा खोलो|theek nahi hua|thik nahi hua|abhi bhi kharab hai|nahi hua|reopen karo',
 'new report':'नई शिकायत|नयी शिकायत|nayi shikayat|nayi complaint|नई कंप्लेंट',
 'change place':'जगह बदलो|पता बदलो|लोकेशन बदलो|jagah badlo|location badlo',
 hello:'नमस्ते|नमस्कार|हैलो|नमस्ते वाणी|namaste|namaskar|namaste vaani',help:'मदद|मदद करो|आप कौन हैं|madad|madad karo',thanks:'धन्यवाद|शुक्रिया|shukriya|dhanyavad',
 first:'पहला|पहली|pehla',second:'दूसरा|दूसरी|dusra',third:'तीसरा|तीसरी|teesra',fourth:'चौथा|चौथी',fifth:'पांचवा|पांचवी',sixth:'छठा|छठी'}
 for(const [intent,forms] of Object.entries(commands))if(forms.split('|').includes(a))return intent
 if(/status|track|स्थिति|स्टेटस|ट्रैक|शिकायत का क्या हुआ|shikayat ka kya hua|टिकट.*[0-9]|ticket.*[0-9]/.test(a))return 'status '+(a.match(/\d+/g)||[]).join('')
 const terms=[
 ['RK Beach','आर के बीच|आरके बीच|आर के बिच|आरके बिच|रामकृष्ण बीच'],['MVP Colony','एम वी पी कॉलोनी|एमवीपी कॉलोनी|एमवीपी कालोनी|एमवीपी'],['VIIT','वी आई आई टी|वी आई आई टी कॉलेज|वीआईआईटी|विज्ञान कॉलेज|विग्नान कॉलेज'],['Gajuwaka','गाजुवाका|गाजूवाका|गजुवाका|गाजुवाक|गाजूवाक'],['Duvvada','दुव्वाडा|दुवाड़ा'],['Madhurawada','मधुरवाड़ा|मधुरवाडा'],['Rushikonda Beach','ऋषिकोंडा बीच|रुशिकोंडा बीच|रुशिकोंडा'],['Beach Road','बीच रोड'],['Dwaraka Nagar','द्वारका नगर'],['Maddilapalem','मद्दिलापालेम'],['Jagadamba Junction','जगदंबा जंक्शन'],['NAD Junction','एनएडी जंक्शन|एन ए डी जंक्शन'],['GITAM University','गीताम यूनिवर्सिटी|गीतम'],['Visakhapatnam Junction','रेलवे स्टेशन'],['Andhra University','आंध्र यूनिवर्सिटी'],['Kailasagiri Park','कैलासगिरी|कैलाशगिरी'],
 ['road clear','सड़क खुली|रोड खुला|रास्ता खुला|रोड ब्लॉक नहीं है|road block nahi hai|road khul gaya'],
 ['road blocked','रोड ब्लॉक है|रोड ब्लॉक्ड|रोड ब्लाक|ट्रैफिक जैम|सड़क बंद|सड़क जाम|सड़क ब्लॉक|रास्ता बंद|रास्ता जाम|रोड बंद|रोड ब्लॉक|रोड जाम|ट्रैफिक जाम|ट्रैफिक रुका|जलभराव|बाढ़|rasta band|raasta band|sadak band|road jam|sadak jam|traffic ruk gaya'],
 ['drain','नालियां|नालियाँ|नाली|नाला|नाले|सीवर|सीवेज|गटर|ड्रेनेज|ड्रेनेज सिस्टम|ड्रेन|मैनहोल|naali|nali|naala|nala|naale|nale'],
 ['garbage','कचरा|कचरे|कूड़ा|कूड़े|कूडा|गंदगी|गार्बेज|सफाई|kachra|kachara|kachda|kooda|kuda|safai'],
 ['street light','स्ट्रीट लाइट|स्ट्रीटलाइट|स्ट्रीट लाइट्स|सड़क की बत्ती|बत्ती|लाइट|बिजली का खंभा|batti|light nahi jal rahi|light band hai'],
 ['pothole','खड्डा|खड्डे|गड्ढा|गड्ढे|गड्डा|गड्डे|गड्ढों|गड़ा|सड़क टूटी|रोड टूटी|पॉटहोल|gadda|gaddha|gaddhe|gadde|gadhe|gadhaa|sadak tut gayi'],
 ['leak','लीख|प्लिकेज|प्लीक|पाए प्लीक|पाईप|पाइप लाइन|पाइपलाइन|पाइप|रिसाव|पानी बह रहा|पानी का रिसाव|पानी टपक रहा है|लीकेज|लीक|paani beh raha|pani beh raha|pipe phat gaya|pipe tut gaya|water leakage']]
 a=' '+a+' '
 for(const [term,options] of terms)for(const label of options.split('|'))a=a.replaceAll(' '+clean(label)+' ',' '+term+' ')
 return a.trim()
}
const phrases=[
 ['I did not catch','मुझे साफ़ सुनाई नहीं दिया। हाँ कर दो, या नहीं बोलिए।','Please फिर से बोलिए। हाँ कर दो, या नहीं।'],
 ['Hello, Vizag','नमस्ते, विशाखापट्टनम!','Namaste, Vizag!'],
 ['Hi, I','नमस्ते, मैं वाणी हूँ। आपके आस पास क्या समस्या है?','नमस्ते, मैं Vaani हूँ। क्या problem है?'],
 ['Vaani is ready','वाणी तैयार है। माइक जाँचने के लिए नमस्ते बोलिए।','Vaani तैयार है। Mic test के लिए hello बोलिए।'],
 ['Tell me','समस्या और पास की कोई पहचान बताइए। मैं देखूँगी कि शिकायत पहले से दर्ज है या नहीं।','Problem और पास का landmark बताइए। मैं पहले existing complaints चेक करूँगी।'],
 ['Where is','यह कहाँ हुआ? पास की कोई जगह बताइए।','पास का landmark बताइए।'],
 ['Which issue','पहले कौन सी समस्या दर्ज करनी है?','पहले कौन सा issue report करना है?'],
 ['Please choose','सही जगह चुनिए या पहला, दूसरा या तीसरा बोलिए।','Map पर location चुनिए या first, second या third बोलिए।'],
 ['Hello!','नमस्ते! क्या समस्या है और कहाँ?','Hello! क्या problem है और कहाँ?'],
 ['I’m Vaani','मैं वाणी हूँ। आप नाली, कचरा, सड़क की बत्ती, गड्ढे या पानी के रिसाव की शिकायत कर सकते हैं।','मैं Vaani हूँ। Drainage, garbage, street light, pothole या pipe leak की problem बताइए।'],
 ['You’re welcome','आपका स्वागत है।','कोई बात नहीं। और कोई problem है?'],
 ['Sure.','बताइए क्या हुआ और कहाँ?','क्या problem है और location क्या है?'],
 ['No matching','शिकायत नहीं मिली। टिकट नंबर बताइए।','Ticket नहीं मिला। Ticket number बताइए।'],
 ['Draft cleared','शिकायत का मसौदा हटा दिया है।','Draft cancel हो गया।'],
 ['Cancelled','रद्द कर दिया। कोई बदलाव नहीं हुआ।','Cancel कर दिया। कोई change नहीं हुआ।']]
function localLine(en){
 if(!hindi())return en
 const m=mix()
 if(en.startsWith('Okay, I won’t'))return 'ठीक है, मैंने वह जगह नहीं चुनी। सही जगह बताइए।'
 if(en.startsWith('Did you mean'))return 'क्या आप '+en.slice(13).split('?')[0]+' की बात कर रहे हैं? हाँ बोलिए या दूसरी जगह बताइए।'
 if(en.startsWith('I couldn’t verify'))return 'नक्शे पर '+draft.suggested+' नहीं मिला। इसे सिर्फ़ पते के रूप में रखूँ?'
 if(en.startsWith('I didn’t recognize'))return 'जगह साफ़ नहीं सुनाई दी। नक्शा नहीं बदला है। इलाका बताइए या नीचे चुनिए।'
 if(en.startsWith('Please choose a match'))return 'सही जगह चुनिए या पहला, दूसरा या तीसरा बोलिए।'
 const row=phrases.find(r=>en.startsWith(r[0]))
 if(row)return row[m?2:1]+(en.startsWith('Which issue')&&draft.place?' · '+draft.place:'')
 const what=i=>m?issues[i][0]:['नाली की समस्या','कचरे की समस्या','खराब स्ट्रीट लाइट','सड़क में गड्ढा','पानी का रिसाव'][i]
 if(en.startsWith('Your ticket')){
  const x=orders.find(x=>x.id===current)
  if(!x)return en
  const state=!x.crew?'शिकायत दर्ज हुई है': ['टीम को काम सौंपा गया है','काम चल रहा है','टीम ने काम पूरा बताया है। ठीक हो गया या नहीं हुआ बोलिए','आपने मरम्मत की पुष्टि की है'][x.state]
  return (m?'Ticket':'टिकट')+' V'+x.id+'। '+x.place+' के पास '+what(x.i)+'। '+(m?statusOf(x)+(x.state===2?'। Fix हो गया या अभी भी खराब है?':''):state)+'।'
 }
 if(en.includes('I recommend')){
  const id=en.match(/Open job V(\d+)/)?.[1]
  const detail=draft.place+(draft.unmapped?' (बिना मैप पिन)':'')+' के पास '+what(draft.i)+'। '+(en.includes('P1')?'यह ज़रूरी है। ':'')
  if(id)return detail+'V'+id+(m?' से match है। Same spot है तो हाँ, वरना अलग या cancel बोलिए।':' पहले से दर्ज है। वही जगह है तो हाँ, नहीं तो अलग या रद्द बोलिए।')
  return detail+(m?'Complaint submit करूँ? हाँ या cancel बोलिए।':'क्या शिकायत दर्ज करूँ? हाँ कर दो, या नहीं बोलिए।')
 }
 return en
}
