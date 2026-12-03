(()=>{
const $=s=>document.querySelector(s),cfg=window.UNITOPIA_CONFIG||{};
const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY),dlg=$("#dlg");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dde=d=>d?new Date(d).toLocaleDateString("de-DE"):"—";let rows=[],isAdmin=false,meEmail="";
// Wenn aus der Buchhaltung (Computer) geöffnet: Zurück-Link führt dorthin, sonst zur App
if(new URLSearchParams(location.search).get("from")==="buchhaltung"){const a=document.querySelector(".back-link");if(a){a.href="buchhaltung.html";a.textContent="← Buchhaltung"}}
const TYPES=["Desktop-PC","Laptop","Monitor","Drucker","Smartphone / Tablet","Sonstiges"];
const PROJECT_KINDS=new Set(["abnahme","auftrag","leistung","uebergabe"]);
function subjectLabel(data,kind){
 const d=data||{};
 if(PROJECT_KINDS.has(kind)){
  const value=d.project||d.website||d.service||d.activity||d.scope||d.what||"";
  return value?`Projekt: ${value}`:"Projekt: —";
 }
 const deviceType=d.type||d.device_type||d.device||"";
 const model=d.model||"";
 const value=[deviceType,model].filter(Boolean).join(" · ")||d.what||"";
 return value?`Gerät: ${value}`:"Gerät: —";
}
// Felder: [name, Beschriftung, Typ, Pflicht, geheim, Vorgabe]
const DEFS={
 annahme:{label:"Annahmeprotokoll (Gerät annehmen)",title:"Annahmeprotokoll",sig:"Unterschrift des Kunden",
  fields:[["name","Kundenname","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["device_no","Gerätenummer (automatisch)","generated"],["phone","Telefon","tel"],["email","E-Mail","email"],["type","Gerät","select"],["model","Hersteller / Modell (optional)"],["problem","Fehlerbeschreibung","area"],["state","Äußerer Zustand (Kratzer, Schäden …)","area"],["photos","Fotos vom äußeren Zustand","photos"],["acc","Mitgegebenes Zubehör","area"],["job","Gewünschte Leistung","area"],["limit","Kosten ohne Rückfrage bis (€)","number"],["received_at","Annahme: Datum und Uhrzeit","datetime-local"]],
  checks:["Der Kunde wurde auf die Notwendigkeit einer eigenen Datensicherung hingewiesen.","Der Kunde hat die Angaben geprüft und bestätigt sie mit seiner Unterschrift."],text:"Es gelten die gesetzlichen Haftungsbestimmungen. Die Daten werden zur Auftragsabwicklung gespeichert."},
 rueckgabe:{label:"Rückgabeprotokoll (Gerät zurückgeben)",title:"Rückgabeprotokoll",sig:"Unterschrift des Kunden",
  fields:[["name","Kundenname","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["ref","Bezug Annahmeprotokoll (Nr.)","ref"],["device_no","Gerätenummer","text"],["model","Gerät (Art, Hersteller / Modell)"],["work","Durchgeführte Arbeiten","area"],["parts","Ersetzte / eingebaute Teile","area"],["notes","Hinweise an den Kunden","area"],["condition_return","Zustand bei Rückgabe","area"],["accessories_return","Zurückgegebenes Zubehör","area"],["returned_at","Rückgabe: Datum und Uhrzeit","datetime-local"]],
  checks:["Das Gerät wurde nach der Arbeit auf Funktion geprüft.","Das gesamte mitgegebene Zubehör wurde zurückgegeben.","Der Kunde bestätigt den Erhalt des Geräts."],text:"Die gesetzlichen Rechte des Kunden bleiben unberührt."},
 abnahme:{label:"Abnahmeprotokoll (Webseite / Leistung)",title:"Abnahmeprotokoll",sig:"Unterschrift des Kunden",
  fields:[["name","Kundenname","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["email","E-Mail","email"],["project","Projekt / Webseiten-Adresse","text",1],["scope","Leistungsumfang","area"],["open","Offene Punkte / bekannte Mängel","area"],["accepted_at","Abnahmedatum","date"]],
  checks:["Die vereinbarte Leistung wurde vorgeführt und übergeben.","Zugangsdaten und Zugriffe wurden übergeben.","Der Kunde erklärt die Abnahme der Leistung (offene Punkte siehe oben)."],text:"Die gesetzlichen Rechte des Kunden bleiben unberührt."},
 diagnose:{label:"Diagnose- und Prüfbericht",title:"Diagnose- und Prüfbericht",sig:"Unterschrift Kunde / Techniker",
  fields:[["name","Kundenname","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["ref","Zugehöriger Auftrag / Annahmeprotokoll","ref"],["device","Gerät / Modell"],["cause","Festgestellte Fehlerursache","area"],["tests","Durchgeführte Tests","area"],["defects","Festgestellte Defekte","area"],["results","Prüfergebnisse","area"],["recommendation","Empfohlene Reparatur","area"],["parts","Benötigte Ersatzteile","area"],["estimate","Geschätzte Kosten (€)","number"],["date","Diagnosedatum","date"]],checks:[],text:"Diagnose- und Prüfbericht zum dokumentierten Auftrag."},
 reparatur:{label:"Reparatur- und Arbeitsnachweis",title:"Reparatur- und Arbeitsnachweis",sig:"Unterschrift Kunde / Techniker",
  fields:[["name","Kundenname","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["ref","Zugehöriger Auftrag / Annahmeprotokoll","ref"],["work","Durchgeführte Reparaturarbeiten","area"],["parts","Ausgetauschte Komponenten","area"],["materials","Verwendete Ersatzteile","area"],["duration","Arbeitszeit (Stunden)","number"],["notes","Technische Hinweise","area"],["technician","Mitarbeiter / Techniker"],["date","Abschlussdatum","date"]],checks:[],text:"Arbeitsnachweis zum dokumentierten Auftrag."},
 auftrag:{label:"Auftragsvereinbarung",title:"Auftragsvereinbarung",sig:"Kundenbestätigung",
  fields:[["name","Kunde","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["ref","Auftragsnummer / Bezug","ref"],["scope","Vereinbarte Leistungen und Leistungsumfang","area"],["billing","Abrechnung (Festpreis / Stunden)","text",1],["price","Vereinbarter Preis (€)","number"],["payment","Zahlungsbedingungen","area"],["due","Vereinbarter Fertigstellungstermin","date"],["special","Besondere Vereinbarungen","area"]],checks:["Der Kunde bestätigt den beschriebenen Leistungsumfang und die Vereinbarungen."],text:"Änderungen des Leistungsumfangs bedürfen einer gesonderten Vereinbarung."},
 uebergabe:{label:"Übergabeprotokoll",title:"Übergabeprotokoll",sig:"Kundenbestätigung",
  fields:[["name","Kunde","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["ref","Zugehöriger Auftrag","ref"],["project","Website / Projekt"],["files","Übergebene Dateien und Dokumente","area"],["access","Übergebene Zugänge (keine Passwörter eintragen)","area"],["technical","Technische Informationen","area"],["date","Übergabedatum","date"]],checks:["Die aufgeführten Dateien, Informationen und Zugänge wurden übergeben."],text:"Passwörter und Zugangstokens werden nicht in diesem Protokoll dokumentiert."},
 leistung:{label:"Leistungsnachweis",title:"Leistungsnachweis",sig:"Unterschrift des Kunden",
  fields:[["name","Kundenname","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["ref","Bezug (Auftrag / Rechnung / Annahme-Nr.)","ref"],["date","Datum der Leistung","date",1],["duration","Dauer (Stunden)"],["activity","Durchgeführte Tätigkeit","area"],["materials","Verwendetes Material / Teile","area"]],
  checks:["Der Kunde bestätigt, dass die genannten Leistungen erbracht wurden."],text:"Dieser Nachweis dient als Grundlage für die Rechnung. Die gesetzlichen Rechte des Kunden bleiben unberührt."},
 av:{label:"AV-Vertrag (Auftragsverarbeitung)",title:"Vereinbarung zur Auftragsverarbeitung (Art. 28 DSGVO)",sig:"Unterschrift Auftraggeber",
  hint:"Muster – bitte einmal rechtlich prüfen lassen. Nötig meist nur bei Geschäftskunden, die selbst Daten Dritter auf den Geräten haben.",
  fields:[["name","Auftraggeber (Firma)","text",1],["address","Anschrift"],["contact","Ansprechpartner"],["purpose","Gegenstand / Zweck der Verarbeitung","area"],["data","Art der Daten","area"],["people","Betroffene Personen (z. B. Kunden, Mitarbeiter)"],["duration","Laufzeit"]],
  checks:["Der Auftraggeber beauftragt Unitopia IT-Service mit der Verarbeitung der genannten Daten ausschließlich nach seinen Weisungen.","Der Auftraggeber hat die nachstehenden Regelungen gelesen und akzeptiert sie."],
  text:"<b>Regelungen</b><br>1. Der Auftragnehmer verarbeitet personenbezogene Daten nur nach Weisung des Auftraggebers und nur zur Erbringung der vereinbarten IT-Dienstleistung.<br>2. Alle Personen mit Zugriff sind zur Vertraulichkeit verpflichtet.<br>3. Der Auftragnehmer trifft angemessene technische und organisatorische Maßnahmen (Art. 32 DSGVO).<br>4. Unterauftragnehmer werden nur mit vorheriger Zustimmung des Auftraggebers eingesetzt.<br>5. Der Auftragnehmer unterstützt bei Anfragen betroffener Personen und meldet Datenschutzverletzungen unverzüglich.<br>6. Nach Auftragsende werden die Daten nach Wahl des Auftraggebers gelöscht oder zurückgegeben; die Löschung wird bestätigt.<br>7. Der Auftraggeber darf die Einhaltung dieser Regelungen kontrollieren."},
 zugang:{label:"Zugangsdaten-Übergabeprotokoll (Kunde)",title:"Übergabe von Zugangsdaten",sig:"Unterschrift des Kunden",
  fields:[["name","Kundenname","text",1],["ref","Bezug (Annahme-Nr. / Auftrag)","ref"],["what","Wofür? (z. B. Windows-Anmeldung, WLAN, Router, Webseite)","area",1],["until","Nutzung erlaubt bis (Datum oder „Auftragsende“)"]],
  checks:["Der Kunde hat die Zugangsdaten freiwillig und nur für den genannten Zweck übergeben.","Die Zugangsdaten selbst stehen nicht in diesem Protokoll.","Die Zugangsdaten werden nach Auftragsende gelöscht."],text:"Die Zugangsdaten werden nur für den genannten Zweck verwendet."},
 datensicherung:{label:"Datensicherungsprotokoll",title:"Datensicherungsprotokoll",sig:"Unterschrift des Kunden",
  fields:[["name","Kundenname","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["ref","Bezug (Annahme-Nr.)","ref"],["device","Gerät"],["saved","Was wurde gesichert? (Ordner, E-Mails, Programme …)","area"],["where","Gesichert auf (Speicherort)"],["size","Umfang (z. B. 120 GB)"],["notes","Prüfung / Bemerkungen","area"]],
  checks:["Der Kunde wurde darauf hingewiesen, dass nur die oben genannten Daten gesichert wurden.","Für nicht gesicherte Daten besteht ein Verlustrisiko; es gelten die gesetzlichen Haftungsbestimmungen."],text:""},
 datenloesch:{label:"Datenlöschprotokoll",title:"Datenlöschprotokoll",sig:"Unterschrift Auftragnehmer",
  fields:[["name","Kunde","text",1],["customer_id","Zugeordneter Kunde (Buchhaltung)","customer"],["ref","Bezug (Auftrag / Annahme-Nr.)","ref"],["what","Gelöschte Daten (Kundendaten, Zugangsdaten, Kopien …)","area"],["method","Löschverfahren"],["date","Datum der Löschung","date"],["export","Export / Sicherung vor der Löschung (z. B. verschlüsselter USB-Stick, Datum)"]],
  checks:["Die genannten Daten wurden nach Auftragsende gelöscht."],text:""},
 aenderung:{label:"Änderungsprotokoll (intern)",title:"Änderungsprotokoll (intern)",internal:1,nosig:1,
  fields:[["name","Kunde / Gerät","text",1],["ref","Bezug (Annahme-Nr.)","ref"],["changes","Was wurde geändert? (Einstellungen, Treiber, Software …)","area"],["before","Zustand vorher","area"],["after","Zustand nachher","area"],["restore","Rückgängig machen / Wiederherstellen","area"]],checks:[],text:""},
 zugang_intern:{label:"Zugangsdaten-Datei (intern)",title:"Zugangsdaten (intern)",internal:1,exportDelete:1,nosig:1,
  hint:"Benutzername und Passwort/PIN werden im Browser verschlüsselt, bevor sie in die Datenbank gehen. Das Verschlüsselungs-Passwort wird nirgends gespeichert – ohne es kann die Datei nicht geöffnet werden.",
  fields:[["name","Kunde","text",1],["ref","Bezug (Annahme-Nr.)","ref"],["what","Wofür? (z. B. Windows, WLAN)"],["user","Benutzername / Konto","text",0,1],["pass","Passwort / PIN","text",1,1]],checks:[],text:""},
 vvt:{label:"VVT – Verarbeitungsverzeichnis (intern)",title:"Verzeichnis von Verarbeitungstätigkeiten (intern)",internal:1,nosig:1,
  fields:[["name","Bezeichnung der Verarbeitung","text",1,0,"Auftragsabwicklung und Reparatur von Kundengeräten"],["purpose","Zweck","area",0,0,"Durchführung von IT-Dienstleistungen, Abrechnung"],["subjects","Betroffene Personen","text",0,0,"Privat- und Geschäftskunden"],["categories","Datenkategorien","area",0,0,"Name, Anschrift, Telefon, E-Mail, Gerätedaten, bei Bedarf Zugangsdaten (nur temporär)"],["recipients","Empfänger","text",0,0,"Keine Weitergabe an Dritte"],["retention","Speicherdauer / Löschfristen","area",0,0,"Zugangsdaten: bis Auftragsende, dann Löschung. Rechnungen und Belege: 8 Jahre, Bücher: 10 Jahre (gesetzliche Aufbewahrung)."],["security","Schutzmaßnahmen","area",0,0,"Siehe TOM-Liste"],["legal","Rechtsgrundlage","text",0,0,"Art. 6 Abs. 1 lit. b DSGVO (Vertrag); lit. c bei gesetzlichen Aufbewahrungspflichten"]],checks:[],text:""},
 tom:{label:"TOM-Liste – Schutzmaßnahmen (intern)",title:"Technische und organisatorische Maßnahmen (intern)",internal:1,nosig:1,
  fields:[["name","Titel / Stand","text",1,0,"TOM Unitopia IT-Service"],["access","Zugangs- und Zugriffskontrolle","area",0,0,"Zugang zu Buchhaltung und Protokollen nur mit Login; Zugangsdaten nur für Admins"],["crypto","Verschlüsselung","area",0,0,"Datenbank verschlüsselt; Zugangsdaten zusätzlich im Browser mit eigenem Passwort verschlüsselt; Export-Stick mit BitLocker To Go oder VeraCrypt verschlüsselt"],["delete","Löschverfahren","area",0,0,"Zugangsdaten werden nach erfolgreichem Export auf den Stick aus der Datenbank gelöscht; Export und Löschung im Datenlöschprotokoll mit Datum vermerkt"],["backup","Datensicherung","area",0,0,"Datenbank-Backups regelmäßig löschen; Verschlüsselungs-Passwort getrennt vom Server aufbewahren"],["other","Weitere Maßnahmen","area"]],checks:[],text:""}};
/* ---- Bezugsnummern (Auswahl mit Suche) ---- */
// a = Annahmeprotokolle, b = Aufträge (Bestellnr. BN-…), r = Rechnungen
const REFSRC={rueckgabe:"a",diagnose:"ab",reparatur:"ab",auftrag:"abr",uebergabe:"abr",leistung:"abr",zugang:"ab",datensicherung:"a",datenloesch:"ab",aenderung:"a",zugang_intern:"a"};
let accRows=[];
async function loadAcc(){try{const {data,error}=await sb.from("acc_records").select("id,kind,data").in("kind",["customer","invoice","offer"]).range(0,9999);if(error)throw error;accRows=data||[]}catch(_){accRows=[]}}
const custName=id=>{const c=accRows.find(x=>x.id===id&&x.kind==="customer")?.data;return c?(c.company||[c.first,c.last].filter(Boolean).join(" ")):""};
function refOptions(kind){const src=REFSRC[kind]||"a",out=[];
 if(src.includes("a"))rows.filter(x=>(x.data.kind||"annahme")==="annahme").forEach(x=>out.push({no:x.no,name:x.data.name||"",dev:[x.data.type,x.data.model].filter(Boolean).join(" "),device_no:x.data.device_no||"",customer_id:x.data.customer_id||"",t:"Annahme"}));
 if(src.includes("b")){const seen=new Set();accRows.filter(x=>x.kind==="offer"||x.kind==="invoice").forEach(x=>(x.data.lines||[]).forEach(l=>{if(!l.order||seen.has(l.order))return;seen.add(l.order);out.push({no:l.order,name:custName(x.data.cust),dev:l.name||"",customer_id:x.data.cust||"",t:"Auftrag"})}))}
 if(src.includes("r"))accRows.filter(x=>x.kind==="invoice"&&x.data.no).forEach(x=>out.push({no:x.data.no,name:custName(x.data.cust),dev:"",t:"Rechnung"}));
 return out.sort((a,b)=>a.no<b.no?1:-1)}
const defOf=r=>DEFS[r.data.kind||"annahme"]||DEFS.annahme,hasSecret=D=>D.fields.some(f=>f[4]);
/* ---- Verschlüsselung (AES-GCM, Schlüssel aus Passwort, nur im Browser) ---- */
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))),ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(pw,salt){const m=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:250000,hash:"SHA-256"},m,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
async function enc(o,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},await key(pw,salt),new TextEncoder().encode(JSON.stringify(o)));return {s:b64(salt),i:b64(iv),c:b64(ct)}}
async function dec(e,pw){return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:ub64(e.i)},await key(pw,ub64(e.s)),ub64(e.c))))}
/* ---- Fotos (Äußerer Zustand) ---- */
let photoFiles=[];
async function shrink(file,max=1600){const bmp=await createImageBitmap(file),sc=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=document.createElement("canvas");c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,"image/jpeg",.8))}
function phDraw(){const v=$("#phv");if(!v)return;v.innerHTML=photoFiles.map((f,i)=>`<span style="position:relative;display:inline-block;margin:4px"><img src="${URL.createObjectURL(f)}" height="70" style="border-radius:6px" alt="Foto ${i+1}"><a href="#" data-phx="${i}" style="position:absolute;top:-6px;right:-6px;background:#c00;color:#fff;border-radius:50%;width:20px;height:20px;text-align:center;line-height:20px;text-decoration:none">×</a></span>`).join("")}
async function uploadPhotos(){const paths=[];for(const f of photoFiles){const b=await shrink(f),p=crypto.randomUUID()+".jpg",{error}=await sb.storage.from("intake-photos").upload(p,b,{contentType:"image/jpeg"});if(error)throw error;paths.push(p)}return paths}
async function signed(paths){if(!paths||!paths.length)return [];const {data}=await sb.storage.from("intake-photos").createSignedUrls(paths,3600);return (data||[]).map(x=>x.signedUrl).filter(Boolean)}
async function asDataUrls(urls){const out=[];for(const u of urls){try{const b=await (await fetch(u)).blob();out.push(await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)}))}catch(_){}}return out}
const photoHtml=urls=>urls.length?`<p><b>Fotos vom äußeren Zustand:</b><br>${urls.map(u=>`<img src="${u}" style="height:120px;margin:3px;border-radius:4px;border:1px solid #ccc">`).join("")}</p>`:"";
/* ---- Liste ---- */
async function load(){const {data,error}=await sb.from("device_intakes").select("*").order("created_at",{ascending:false}).limit(500);if(error)throw error;rows=data;draw()}
function syncNewButton(){const all=$("#kind").value==="all";$("#new").hidden=all;}
function draw(){const q=$("#q").value.toLowerCase(),k=$("#kind").value,r=rows.filter(x=>(isAdmin||!DEFS[x.data.kind||"annahme"]?.internal)&&(k==="all"||(x.data.kind||"annahme")===k)&&(!q||JSON.stringify(x.data).toLowerCase().includes(q)||x.no.toLowerCase().includes(q)));
 syncNewButton();
 $("#list").innerHTML=`<div class="tw"><table class="t"><thead><tr><th>Nr.</th><th>Art</th><th>Datum</th><th>Kunde</th><th>Geräte / Projekte</th><th></th></tr></thead><tbody>${r.map(x=>{const D=defOf(x),kind=x.data.kind||"annahme";return `<tr class="r" data-id="${x.id}"><td>${esc(x.no)}</td><td>${esc(D.title)}${D.internal?' <span class="pill warn">intern</span>':""}</td><td>${dde(x.created_at)}</td><td>${esc(x.data.name)}</td><td>${esc(subjectLabel(x.data,kind))}${x.data.device_no?`<br><small>${esc(x.data.device_no)}</small>`:""}</td><td style="white-space:nowrap"><a href="#" data-edit="${x.id}">Bearbeiten</a> · ${kind==="zugang_intern"&&D.exportDelete&&isAdmin&&x.data.enc&&!x.data.secret_exported?`<a href="#" data-exp="${x.id}">Sicher exportieren</a> · `:""}${isAdmin?`<a href="#" data-del="${x.id}">Löschen</a>`:""}</td></tr>`}).join("")||'<tr><td colspan="6" class="hint">Keine Protokolle.</td></tr>'}</tbody></table></div>`}
/* ---- Formular ---- */
function field([n,l,t="text",req,sec,def],vals){if(t==="photos"){const n0=(vals&&vals.photos||[]).length;return `<div class="w"><label>${l}</label><div class="acc-bar" style="margin:6px 0"><label class="button button-ghost" style="cursor:pointer">📷 Foto aufnehmen<input id="ph-cam" type="file" accept="image/*" capture="environment" hidden></label><label class="button button-ghost" style="cursor:pointer">🖼 Aus Galerie<input id="ph-gal" type="file" accept="image/*" multiple hidden></label></div>${n0?`<p class="hint">Bereits gespeichert: ${n0} Foto${n0>1?"s":""} (neue werden hinzugefügt).</p>`:""}<div id="phv"></div></div>`}if(t==="customer"){const cur=vals&&vals[n]!=null?vals[n]:"";return `<label>${l}<select name="${n}"><option value="">— Kunde auswählen —</option>${accRows.filter(x=>x.kind==="customer").map(x=>`<option value="${x.id}" ${x.id===cur?"selected":""}>${esc(x.data.company||[x.data.first,x.data.last].filter(Boolean).join(" "))} · ${esc(x.data.no||"")}</option>`).join("")}</select></label>`}if(t==="ref"){const cur=vals&&vals[n]!=null?vals[n]:"";return `<label class="cb">${l}<input name="${n}" value="${esc(cur)}" placeholder="Auswählen oder Nummer / Kundenname tippen …" autocomplete="off" data-ref="1"><div class="cb-list" hidden></div></label>`}if(t==="generated"){const cur=vals&&vals[n]!=null?vals[n]:"";return `<label>${l}<input name="${n}" value="${esc(cur)}" placeholder="Wird beim Speichern automatisch vergeben" readonly aria-readonly="true"></label>`}const cur=vals&&vals[n]!=null?vals[n]:def,r=req?"required":"",v=cur!=null&&cur!==""?`value="${esc(cur)}"`:"";return t==="area"?`<label class="w">${l}<textarea name="${n}" rows="3" lang="de" spellcheck="true" autocapitalize="sentences">${esc(cur||"")}</textarea></label><div class="w" style="margin:-4px 0 6px"><button type="button" class="button button-ghost" style="padding:5px 12px;font-size:13px" data-spell="${n}">✓ Rechtschreibung prüfen</button><div data-spout="${n}"></div></div>`:t==="select"?`<label>${l}<select name="${n}">${TYPES.map(x=>`<option ${x===cur?"selected":""}>${x}</option>`).join("")}</select></label>`:`<label>${l}${sec?" 🔒":""}<input name="${n}" type="${t==="number"?"number":sec?"password":t}" ${t==="number"?'min="0" step="1"':""} ${r} ${v} ${sec?'autocomplete="off" spellcheck="false"':'lang="de" spellcheck="true"'}></label>`}
function form(kind,row){const D=DEFS[kind],edit=!!row,vals=edit?row.data:null,sec=hasSecret(D)&&!edit,flds=edit?D.fields.filter(f=>!f[4]):D.fields;dlg.innerHTML=`<button data-close style="position:absolute;right:12px;top:8px;background:none;border:0;color:#fff;font-size:24px;cursor:pointer">×</button><h3>${edit?"Bearbeiten: ":""}${D.title}${edit?" "+esc(row.no):""}</h3><form id="f">${edit&&hasSecret(D)?'<p class="hint">Verschlüsselte Zugangsdaten (Benutzername / Passwort) lassen sich nicht nachträglich bearbeiten. Bitte dafür ein neues Protokoll anlegen.</p>':D.hint?`<p class="hint">${D.hint}</p>`:""}<div class="fg">${flds.map(f=>field(f,vals)).join("")}${sec?'<label class="w">Verschlüsselungs-Passwort (mind. 8 Zeichen) 🔒<input name="__pw" type="password" minlength="8" required autocomplete="new-password"></label>':""}</div>
 ${hasSecret(D)?"":'<p class="hint">Passwörter oder PINs bitte nicht in dieses Protokoll schreiben.</p>'}${edit?(vals.checks||D.checks).map(c=>`<label style="display:flex;gap:8px;margin:10px 0"><input type="checkbox" checked disabled style="width:auto"> ${c}</label>`).join(""):D.checks.map((c,i)=>`<label style="display:flex;gap:8px;margin:10px 0"><input type="checkbox" name="c${i}" required style="width:auto"> ${c}</label>`).join("")}
 ${D.nosig?"":edit?'<p class="hint" style="margin:10px 0">🔒 Die Unterschrift kann nicht bearbeitet werden und bleibt unverändert.</p>':`<p class="hint" style="margin:6px 0">${D.sig} (mit Finger oder Maus):</p><canvas id="sig" width="600" height="180" style="background:#fff;border-radius:8px;max-width:100%;touch-action:none"></canvas>`}
 <div class="acc-bar" style="margin-top:12px"><button class="button button-primary" type="submit">${edit?"Änderungen speichern":D.nosig?"Speichern":"Speichern & Protokoll drucken"}</button>${D.nosig||edit?"":'<button class="button button-ghost" type="button" id="clr">Unterschrift löschen</button>'}<button class="button button-ghost" type="button" data-close>Abbrechen</button></div><p id="err" class="admin-error" role="alert"></p></form>`;
 {const ro=refOptions(kind),ri=dlg.querySelector("[data-ref]"),box=dlg.querySelector(".cb-list");
 if(ri&&box){const fill=()=>{const o=ro.find(x=>x.no===ri.value.trim());if(!o)return;const set=(n,v)=>{const el=dlg.querySelector(`[name="${n}"]`);if(el&&v)el.value=v};set("name",o.name);set("customer_id",o.customer_id);if(o.t==="Annahme"){set("model",o.dev);set("device",o.dev);set("device_no",o.device_no);}};
  const show=()=>{if(!ro.length)return;const q=ri.value.trim().toLowerCase(),m=ro.filter(o=>!q||o.no.toLowerCase()===q||(o.no+" "+o.name+" "+o.dev+" "+o.t).toLowerCase().includes(q)).slice(0,60);box.innerHTML=m.map(o=>`<div data-no="${esc(o.no)}"><b>${esc(o.no)}</b><span>${esc([o.t,o.name,o.dev].filter(Boolean).join(" · "))}</span></div>`).join("")||'<div class="cb-empty">Keine Treffer</div>';box.hidden=false};
  ri.addEventListener("focus",show);ri.addEventListener("click",show);ri.addEventListener("input",show);ri.addEventListener("blur",()=>{box.hidden=true});ri.addEventListener("change",fill);
  ri.addEventListener("keydown",e=>{if(e.key==="Escape"&&!box.hidden){e.stopPropagation();e.preventDefault();box.hidden=true}});
  box.addEventListener("mousedown",e=>{e.preventDefault();const d=e.target.closest("[data-no]");if(!d)return;ri.value=d.dataset.no;box.hidden=true;fill()});box.addEventListener("click",e=>e.preventDefault())}}
 const customerSelect=dlg.querySelector("[name=customer_id]");if(customerSelect)customerSelect.onchange=()=>{const c=accRows.find(x=>x.id===customerSelect.value)?.data;if(c){const n=dlg.querySelector("[name=name]");if(n)n.value=c.company||[c.first,c.last].filter(Boolean).join(" ")}};dlg.showModal();photoFiles=[];phDraw();["#ph-cam","#ph-gal"].forEach(q=>{const i=$(q);if(i)i.onchange=()=>{photoFiles.push(...i.files);i.value="";phDraw()}});const pv=$("#phv");if(pv)pv.onclick=e=>{const x=e.target.closest("[data-phx]");if(x){e.preventDefault();photoFiles.splice(+x.dataset.phx,1);phDraw()}};let drawn=D.nosig||edit,c=$("#sig");
 if(c){const x=c.getContext("2d");let on=false;x.lineWidth=3;x.lineCap="round";x.strokeStyle="#111";const pt=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
  c.onpointerdown=e=>{on=true;c.setPointerCapture(e.pointerId);const [a,b]=pt(e);x.beginPath();x.moveTo(a,b)};c.onpointermove=e=>{if(!on)return;const [a,b]=pt(e);x.lineTo(a,b);x.stroke();drawn=true};c.onpointerup=()=>on=false;$("#clr").onclick=()=>{x.clearRect(0,0,c.width,c.height);drawn=false}}
 $("#f").onsubmit=async e=>{e.preventDefault();
  if(edit){const o=Object.fromEntries(new FormData(e.target)),nd={...row.data};flds.filter(f=>f[2]!=="photos").forEach(f=>{nd[f[0]]=(o[f[0]]??"").toString()});if(photoFiles.length){try{nd.photos=[...(row.data.photos||[]),...await uploadPhotos()]}catch(er){$("#err").textContent="Foto-Upload fehlgeschlagen: "+er.message+" (annahme.sql erneut ausführen?)";return}}nd.edited_at=new Date().toISOString();nd.edited_by=meEmail;
   const {data,error}=await sb.from("device_intakes").update({data:nd}).eq("id",row.id).select().single();
   if(error){$("#err").textContent="Speichern nicht möglich: "+error.message+" (Wurde annahme.sql erneut in Supabase ausgeführt?)";return}
   const i=rows.findIndex(x=>x.id===row.id);if(i>-1)rows[i]=data;dlg.close();draw();return}
  if(!drawn){$("#err").textContent="Bitte zuerst unterschreiben lassen.";return}
  const o=Object.fromEntries(new FormData(e.target));D.checks.forEach((_,i)=>delete o["c"+i]);o.kind=kind;o.checks=D.checks;delete o.device_no;if(kind==="annahme"&&!o.received_at)o.received_at=new Date().toISOString().slice(0,16);if(kind==="rueckgabe"){const parent=rows.find(x=>x.no===o.ref);if(parent){o.parent_id=parent.id;o.parent_no=parent.no;o.device_type=parent.data.type||"";o.device_no=parent.data.device_no||"";o.model=o.model||parent.data.model||"";}}if(photoFiles.length){try{o.photos=await uploadPhotos()}catch(er){$("#err").textContent="Foto-Upload fehlgeschlagen: "+er.message+" (annahme.sql erneut ausführen?)";return}}if(D.internal)o.internal=true;
  if(sec){const s={};D.fields.filter(f=>f[4]).forEach(f=>{s[f[0]]=o[f[0]];delete o[f[0]]});try{o.enc=await enc(s,o.__pw)}catch(_){$("#err").textContent="Verschlüsselung nicht möglich.";return}delete o.__pw}
  const {data,error}=await sb.from("device_intakes").insert({data:o,signature:c?c.toDataURL("image/png"):null}).select().single();
  if(error){$("#err").textContent="Fehler: "+error.message+" (Wurde annahme.sql in Supabase ausgeführt?)";return}rows.unshift(data);dlg.close();draw();if(!D.nosig||!hasSecret(D))print(data)}}
/* ---- Drucken ---- */
function body(r,D,extra={}){const d={...r.data,...extra},row=(a,b)=>b?`<tr><td style="width:34%"><b>${esc(a)}</b></td><td>${esc(b).replace(/\n/g,"<br>")}</td></tr>`:"";
 return `<table>${D.fields.filter(f=>f[2]!=="photos"&&f[0]!=="customer_id").map(([n,l])=>row(l,n==="limit"&&d[n]?d[n]+" €":d[n])).join("")}</table>${photoHtml(d.__photoUrls||[])}${(d.checks||D.checks).length?`<p>${(d.checks||D.checks).map(c=>"☑ "+esc(c)).join("<br>")}</p>`:""}${D.text?`<p>${D.text}</p>`:""}`}
const CSS='<style>body{font:13px Arial,sans-serif;color:#111;margin:30px auto;max-width:760px}table{width:100%;border-collapse:collapse;margin:10px 0}td{padding:6px;border-bottom:1px solid #ddd;vertical-align:top}h2{margin:18px 0 4px}.f{margin-top:26px;border-top:1px solid #999;padding-top:8px;font-size:10px;color:#444}@media print{body{margin:0}}</style>';
async function print(r){const D=defOf(r),w=window.open("","_blank");if(!w){alert("Bitte Pop-ups erlauben.");return}const ph=await signed(r.data.photos);r={...r,data:{...r.data,__photoUrls:ph}};
 w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(r.no)}</title>${CSS}<img src="${new URL("assets/logo-wortmarke.webp",location.href).href}" height="42" style="float:right" alt=""><p style="font-size:10px;color:#555">Unitopia IT-Service · Inh. André Kasper · Hosangweg 2 · 18528 Bergen auf Rügen</p><h2 style="font-size:20px">${D.title} ${esc(r.no)}</h2><p>Datum: ${new Date(r.created_at).toLocaleString("de-DE")}${r.data.edited_at?` · zuletzt bearbeitet am ${new Date(r.data.edited_at).toLocaleString("de-DE")}`:""}</p>${body(r,D)}
 ${D.nosig||!r.signature?"":`<p style="margin-top:24px">${D.sig}:<br><img src="${r.signature}" height="70" alt="Unterschrift"><br><small>${esc(r.data.name)} · ${new Date(r.created_at).toLocaleDateString("de-DE")}</small></p>`}
 <div class="f">Unitopia IT-Service · Inh. André Kasper · Tel. 0155 67945706 · Unitopia.itservice@gmx.de</div><script>onload=()=>setTimeout(print,400)<\/script>`);w.document.close()}
/* ---- Sicher exportieren: verschlüsselte Zugangsdaten-Datei als lokale HTML-Datei ---- */
async function secureExport(id){
 const r=rows.find(x=>x.id===id),D=r?defOf(r):null;
 if(!r||r.data.kind!=="zugang_intern"||!r.data.enc||r.data.secret_exported){
  alert("Für diesen Eintrag sind keine exportierbaren Zugangsdaten mehr in der Homepage vorhanden.");
  return;
 }
 const pw=prompt("Verschlüsselungs-Passwort eingeben. Die Zugangsdaten werden damit geprüft und in eine passwortgeschützte HTML-Datei exportiert:");
 if(!pw)return;
 let secret;
 try{secret=await dec(r.data.enc,pw)}
 catch(_){alert("Das Verschlüsselungs-Passwort ist falsch. Es wurde keine Datei erstellt und die Daten bleiben unverändert.");return}

 // Only ciphertext is embedded in the downloaded HTML. Credentials never appear as plaintext in its source.
 const payload=JSON.stringify(r.data.enc).replace(/</g,"\\u003c");
 const meta={
  no:r.no, title:D.title, created_at:r.created_at,
  name:r.data.name||"", ref:r.data.ref||"", what:r.data.what||"",
  device_no:r.data.device_no||"", checks:r.data.checks||[],
  signature:r.signature||null
 };
 const safeMeta=JSON.stringify(meta).replace(/</g,"\\u003c");
 const vault=`<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Zugangsdaten-Datei (intern) ${esc(r.no)}</title>
<style>
body{font:15px Arial,sans-serif;background:#eef3f2;color:#142321;margin:0;padding:24px}
main{max-width:760px;margin:20px auto;background:#fff;padding:28px;border-radius:12px;box-shadow:0 4px 24px #0001}
h1{font-size:22px}.warn{color:#9a3412;font-weight:bold}.muted{color:#52615e;font-size:13px}
label{display:block;margin:14px 0 6px}input{box-sizing:border-box;width:100%;padding:11px;border:1px solid #9aadaa;border-radius:6px}
button{padding:11px 18px;border:0;border-radius:7px;background:#16bfa9;color:#06201d;font-weight:bold;cursor:pointer;margin-top:12px}
table{width:100%;border-collapse:collapse;margin:18px 0}td{padding:9px;border-bottom:1px solid #ddd;vertical-align:top}
.secret{background:#f1f8f6;padding:14px;border-radius:8px;margin-top:18px;overflow-wrap:anywhere}
.sig{max-height:85px;max-width:100%;display:block;margin-top:8px}
[hidden]{display:none!important}
</style></head><body><main>
<p class="warn">VERTRAULICH – nur für die interne Auftragsbearbeitung.</p>
<h1>Zugangsdaten-Datei (intern) ${esc(r.no)}</h1>
<table>
<tr><td><b>Kunde</b></td><td>${esc(meta.name)}</td></tr>
<tr><td><b>Auftrags-/Annahmenummer</b></td><td>${esc(meta.ref)}</td></tr>
<tr><td><b>Gerätenummer</b></td><td>${esc(meta.device_no||"—")}</td></tr>
<tr><td><b>Verwendungszweck</b></td><td>${esc(meta.what)}</td></tr>
<tr><td><b>Erstellt</b></td><td>${new Date(r.created_at).toLocaleString("de-DE")}</td></tr>
</table>
<h3>Kundenbestätigungen</h3>
${(meta.checks||[]).map(x=>`<p>☑ ${esc(x)}</p>`).join("")}
<h3>Unterschrift Kunde / Auftragnehmer</h3>
${meta.signature?`<img class="sig" src="${meta.signature}" alt="Unterschrift">`:"<p>Keine Unterschrift im Datensatz vorhanden.</p>"}
<p class="muted">Die Zugangsdaten sind in dieser HTML-Datei AES-GCM-verschlüsselt gespeichert. Sie werden erst nach Eingabe des richtigen Verschlüsselungs-Passworts lokal im Browser entschlüsselt. Das Passwort selbst ist nicht in dieser Datei gespeichert.</p>
<section id="unlock">
<label for="pw">Verschlüsselungs-Passwort</label><input id="pw" type="password" autocomplete="off">
<button id="open">Zugangsdaten entsperren</button><p id="err" class="warn" role="alert"></p>
</section>
<section id="secrets" class="secret" hidden>
<h3>Entschlüsselte Zugangsdaten</h3>
<p><b>Benutzername / Konto</b><br><span id="username"></span></p>
<p><b>Passwort / PIN</b><br><span id="password"></span></p>
<button id="hide" type="button">Zugangsdaten wieder ausblenden</button>
</section>
</main>
<script>
const encrypted=${payload};
const encoder=new TextEncoder(),decoder=new TextDecoder();
function fromB64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
async function derive(pw,salt){
 const material=await crypto.subtle.importKey("raw",encoder.encode(pw),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:250000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["decrypt"]);
}
async function decrypt(pw){
 const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:fromB64(encrypted.i)},await derive(pw,fromB64(encrypted.s)),fromB64(encrypted.c));
 return JSON.parse(decoder.decode(plain));
}
document.getElementById("open").onclick=async()=>{
 const p=document.getElementById("pw").value;
 try{
  const v=await decrypt(p);
  document.getElementById("username").textContent=v.user||"";
  document.getElementById("password").textContent=v.pass||"";
  document.getElementById("secrets").hidden=false;
  document.getElementById("unlock").hidden=true;
  document.getElementById("pw").value="";
 }catch(e){document.getElementById("err").textContent="Falsches Passwort oder beschädigte Datei."}
};
document.getElementById("hide").onclick=()=>{
 document.getElementById("username").textContent="";
 document.getElementById("password").textContent="";
 document.getElementById("secrets").hidden=true;
 document.getElementById("unlock").hidden=false;
};
window.addEventListener("pagehide",()=>{
 document.getElementById("username").textContent="";
 document.getElementById("password").textContent="";
});
</script></body></html>`;

 const filename=("Zugangsdaten-intern-"+r.no+".html").replace(/[^\wäöüÄÖÜß.-]/g,"_");
 const blob=new Blob([vault],{type:"text/html;charset=utf-8"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);

 // Wait for explicit user confirmation before removing the encrypted secret from the server record.
 const confirmed=confirm("Der Download wurde gestartet. Bitte prüfe, ob die HTML-Datei auf deinem verschlüsselten Datenträger angekommen ist. Nur wenn das erfolgreich war, bestätige mit OK. Danach werden Benutzername und Passwort/PIN aus der Homepage-Datenbank entfernt. Die übrigen Angaben, Bestätigungen und Unterschrift bleiben erhalten.");
 if(!confirmed)return;
 const nd={...r.data};
 delete nd.enc;
 nd.secret_exported=true;
 nd.secret_exported_at=new Date().toISOString();
 const {data,error}=await sb.from("device_intakes").update({data:nd}).eq("id",id).select().single();
 if(error){alert("Die HTML-Datei wurde heruntergeladen, aber die Zugangsdaten konnten nicht aus der Homepage entfernt werden: "+error.message);return}
 const idx=rows.findIndex(x=>x.id===id);if(idx>=0)rows[idx]=data;
 draw();
 alert("Fertig: Die Zugangsdaten sind jetzt nur noch in deiner heruntergeladenen, verschlüsselten HTML-Datei enthalten. Der Eintrag in der Homepage behält Kunde, Auftrag, Bestätigungen und Unterschrift; die Export-Schaltfläche ist entfernt.");
}
/* ---- Datenbankseitiger Änderungsverlauf (ohne Geheimnisse) ---- */
async function showAudit(){
 const {data,error}=await sb.from("device_intake_log").select("id,record_id,doc_no,doc_type,action,old_data,new_data,by_user,at").order("at",{ascending:false}).limit(100);
 if(error){alert("Änderungsverlauf nicht verfügbar: "+error.message+"\nBitte die Protokoll-Migration in Supabase ausführen.");return}
 dlg.innerHTML=`<button data-close style="float:right;background:none;border:0;color:#fff;font-size:24px;cursor:pointer">×</button><h3>Änderungsverlauf – letzte 100 Änderungen</h3><div class="tw"><table class="t"><thead><tr><th>Zeit</th><th>Nummer</th><th>Art</th><th>Aktion</th><th>Benutzer</th><th>Änderung (bereinigte Daten)</th></tr></thead><tbody>${(data||[]).map(x=>`<tr><td>${new Date(x.at).toLocaleString("de-DE")}</td><td>${esc(x.doc_no)}</td><td>${esc(x.doc_type)}</td><td>${esc(x.action)}</td><td>${esc(x.by_user||"—")}</td><td><details><summary>Details</summary><pre style="white-space:pre-wrap;max-width:520px">${esc(JSON.stringify({alt:x.old_data,neu:x.new_data},null,2))}</pre></details></td></tr>`).join("")||'<tr><td colspan="6">Noch keine Änderungen protokolliert.</td></tr>'}</tbody></table></div>`;dlg.showModal();
}
/* ---- Rechtschreib- und Grammatikprüfung (LanguageTool) ---- */
let spOK=false;
async function spell(n){
 const ta=dlg.querySelector(`textarea[name="${n}"]`),out=dlg.querySelector(`[data-spout="${n}"]`);if(!ta||!out)return;
 const txt=ta.value;
 if(!txt.trim()){out.innerHTML='<p class="hint">Kein Text zum Prüfen.</p>';return}
 if(txt.length>15000){out.innerHTML='<p class="admin-error">Der Text ist zu lang für die Prüfung (max. 15.000 Zeichen).</p>';return}
 if(!spOK){if(!confirm("Zur Prüfung wird der Text dieses Feldes an den Dienst LanguageTool (languagetool.org) gesendet. Bitte keine Passwörter oder Zugangsdaten in dieses Feld schreiben. Fortfahren?"))return;spOK=true}
 out.innerHTML='<p class="hint">Prüfe …</p>';
 try{
  const r=await fetch("https://api.languagetool.org/v2/check",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({text:txt,language:"de-DE"})});
  if(!r.ok)throw new Error("HTTP "+r.status);
  const m=((await r.json()).matches||[]).slice(0,30);
  if(!m.length){out.innerHTML='<p class="hint">✓ Keine Fehler gefunden.</p>';return}
  out.innerHTML=m.map(x=>{const bad=txt.substr(x.offset,x.length);return `<div style="margin:6px 0;padding:8px;border:1px solid rgba(255,255,255,.15);border-radius:8px"><b>${esc(bad||"…")}</b> – ${esc(x.message)}<br>${(x.replacements||[]).slice(0,4).map(rp=>`<button type="button" class="button button-ghost" style="padding:4px 10px;margin:4px 6px 0 0;font-size:13px" data-fix="${n}" data-o="${x.offset}" data-l="${x.length}" data-b="${esc(bad)}" data-r="${esc(rp.value)}">${esc(rp.value)||"(löschen)"}</button>`).join("")}</div>`}).join("");
 }catch(err){out.innerHTML='<p class="admin-error">Die Prüfung ist gerade nicht erreichbar ('+esc(err.message)+'). Das rote Unterstreichen im Browser funktioniert weiterhin.</p>'}
}
document.addEventListener("click",async e=>{if(e.target.closest("[data-close]")){dlg.close();return}
 const spb=e.target.closest("[data-spell]");if(spb){e.preventDefault();spell(spb.dataset.spell);return}
 const fx=e.target.closest("[data-fix]");if(fx){e.preventDefault();const t=dlg.querySelector(`textarea[name="${fx.dataset.fix}"]`),o=+fx.dataset.o,l=+fx.dataset.l;if(t&&t.value.substr(o,l)===fx.dataset.b)t.value=t.value.slice(0,o)+fx.dataset.r+t.value.slice(o+l);spell(fx.dataset.fix);return}
 const edt=e.target.closest("[data-edit]");if(edt){e.preventDefault();e.stopPropagation();const r=rows.find(x=>x.id===edt.dataset.edit);if(r)form(r.data.kind||"annahme",r);return}
 const ex=e.target.closest("[data-exp]");if(ex){e.preventDefault();e.stopPropagation();secureExport(ex.dataset.exp);return}
 const del=e.target.closest("[data-del]");if(del){e.preventDefault();e.stopPropagation();if(!confirm("Protokoll endgültig löschen? Das kann nicht rückgängig gemacht werden."))return;const {error}=await sb.from("device_intakes").delete().eq("id",del.dataset.del);if(error){alert("Löschen nicht möglich: "+error.message+" (annahme.sql erneut ausführen?)");return}{const pr=rows.find(x=>x.id===del.dataset.del);if(pr&&(pr.data.photos||[]).length)await sb.storage.from("intake-photos").remove(pr.data.photos)}rows=rows.filter(x=>x.id!==del.dataset.del);draw();return}
 const tr=e.target.closest("tr[data-id]");if(tr){const r=rows.find(x=>x.id===tr.dataset.id);if(r?.data.kind==="zugang_intern"&&r.data.secret_exported){print(r);return}if(hasSecret(defOf(r)))alert("Dieses Protokoll enthält verschlüsselte Zugangsdaten. Nutze „Sicher exportieren“.");else print(r)}});
$("#new").onclick=()=>{const kind=$("#kind").value;if(kind!=="all")form(kind)};$("#q").oninput=draw;$("#kind").onchange=draw;$("#audit").hidden=!isAdmin;$("#audit").onclick=showAudit;
(async()=>{const m=$("#acc-msg");try{const {data:{session}}=await sb.auth.getSession();if(!session){m.innerHTML='Bitte zuerst im <a href="app.html">Mitarbeiterbereich anmelden</a>.';return}
 const {data:p}=await sb.from("profiles").select("active,role").eq("id",session.user.id).maybeSingle();if(!p?.active){m.textContent="Kein Zugriff.";return}isAdmin=p.role==="admin";meEmail=session.user.email||"";
 $("#kind").innerHTML=`<option value="all">Alle Protokolle</option>`+Object.entries(DEFS).filter(([,v])=>isAdmin||!v.internal).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join("");
 await loadAcc();await load();m.hidden=true;$("#acc-app").hidden=false}catch(err){m.innerHTML="Datenbank nicht bereit: "+esc(err.message||err)+"<br>Bitte <code>supabase/annahme.sql</code> im Supabase SQL-Editor ausführen."}})();
})();
