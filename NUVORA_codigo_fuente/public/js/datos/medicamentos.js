/*
 * Catálogo de medicamentos para autocompletar la receta: nombre genérico, grupo, vía habitual y presentaciones
 * comunes en México. Sirve solo para escribir más rápido: no sugiere dosis ni verifica nada, y el médico
 * puede escribir cualquier otro medicamento. Formato de cada línea: nombre|grupo|vía|presentación;presentación
 */
const TEXTO = `
Paracetamol|Analgésico y antipirético|oral|tableta 500 mg;tableta 750 mg;tableta 1 g;suspensión 160 mg/5 ml;solución gotas 100 mg/ml;supositorio 100 mg;supositorio 300 mg
Paracetamol intravenoso|Analgésico y antipirético|intravenosa|solución inyectable 1 g/100 ml;solución inyectable 500 mg/50 ml
Ibuprofeno|AINE|oral|tableta 200 mg;tableta 400 mg;tableta 600 mg;tableta 800 mg;suspensión 100 mg/5 ml;suspensión 200 mg/5 ml;solución gotas 40 mg/ml
Naproxeno|AINE|oral|tableta 250 mg;tableta 500 mg;tableta 550 mg (sódico);suspensión 125 mg/5 ml
Diclofenaco|AINE|oral|tableta 50 mg;tableta liberación prolongada 100 mg;cápsula 75 mg;gel 1%;solución inyectable 75 mg/3 ml;supositorio 12.5 mg;supositorio 50 mg
Ketorolaco|AINE|oral|tableta 10 mg;tableta sublingual 30 mg;solución inyectable 30 mg/ml;solución inyectable 60 mg/2 ml;solución oftálmica 0.5%
Ketoprofeno|AINE|oral|cápsula 100 mg;cápsula liberación prolongada 200 mg;gel 2.5%
Meloxicam|AINE|oral|tableta 7.5 mg;tableta 15 mg;solución inyectable 15 mg/1.5 ml
Celecoxib|AINE inhibidor de COX-2|oral|cápsula 100 mg;cápsula 200 mg
Etoricoxib|AINE inhibidor de COX-2|oral|tableta 60 mg;tableta 90 mg;tableta 120 mg
Metamizol sódico|Analgésico y antipirético|oral|tableta 500 mg;solución gotas 500 mg/ml;solución inyectable 1 g/2 ml;solución inyectable 2.5 g/5 ml
Ácido acetilsalicílico|Antiagregante y analgésico|oral|tableta 100 mg;tableta 81 mg;tableta 500 mg
Clonixinato de lisina|AINE|oral|tableta 125 mg;tableta 250 mg;solución inyectable 100 mg/2 ml
Nimesulida|AINE|oral|tableta 100 mg;suspensión 50 mg/5 ml
Indometacina|AINE|oral|cápsula 25 mg;supositorio 100 mg
Piroxicam|AINE|oral|cápsula 20 mg;gel 0.5%
Dexketoprofeno|AINE|oral|tableta 25 mg;solución inyectable 50 mg/2 ml
Tramadol|Analgésico opioide|oral|cápsula 50 mg;tableta liberación prolongada 100 mg;solución gotas 100 mg/ml;solución inyectable 100 mg/2 ml
Tramadol/paracetamol|Analgésico opioide combinado|oral|tableta 37.5 mg/325 mg
Buprenorfina|Analgésico opioide|transdérmica|parche 5 mcg/h;parche 10 mcg/h;parche 20 mcg/h;tableta sublingual 0.2 mg
Morfina|Analgésico opioide|oral|tableta 30 mg;solución inyectable 10 mg/ml;solución oral 2 mg/ml
Oxicodona|Analgésico opioide|oral|tableta liberación prolongada 10 mg;tableta liberación prolongada 20 mg
Tapentadol|Analgésico opioide|oral|tableta liberación prolongada 50 mg;tableta liberación prolongada 100 mg
Codeína/paracetamol|Analgésico opioide combinado|oral|tableta 30 mg/500 mg
Pregabalina|Neuromodulador|oral|cápsula 25 mg;cápsula 75 mg;cápsula 150 mg
Gabapentina|Neuromodulador|oral|cápsula 300 mg;tableta 600 mg
Amoxicilina|Antibiótico penicilina|oral|cápsula 500 mg;tableta 875 mg;suspensión 250 mg/5 ml;suspensión 500 mg/5 ml
Amoxicilina/ácido clavulánico|Antibiótico penicilina|oral|tableta 500 mg/125 mg;tableta 875 mg/125 mg;suspensión 400 mg/57 mg/5 ml;suspensión 600 mg/42.9 mg/5 ml;suspensión 250 mg/62.5 mg/5 ml;solución inyectable 1 g/200 mg
Ampicilina|Antibiótico penicilina|oral|cápsula 500 mg;suspensión 250 mg/5 ml;solución inyectable 500 mg;solución inyectable 1 g
Dicloxacilina|Antibiótico penicilina|oral|cápsula 500 mg;suspensión 250 mg/5 ml
Penicilina G benzatínica|Antibiótico penicilina|intramuscular|suspensión inyectable 1 200 000 UI;suspensión inyectable 2 400 000 UI
Penicilina G procaínica|Antibiótico penicilina|intramuscular|suspensión inyectable 400 000 UI;suspensión inyectable 800 000 UI
Penicilina G sódica cristalina|Antibiótico penicilina|intravenosa|solución inyectable 1 000 000 UI;solución inyectable 5 000 000 UI
Piperacilina/tazobactam|Antibiótico penicilina|intravenosa|solución inyectable 4 g/500 mg
Cefalexina|Antibiótico cefalosporina|oral|cápsula 500 mg;suspensión 250 mg/5 ml
Cefadroxilo|Antibiótico cefalosporina|oral|cápsula 500 mg;tableta 1 g;suspensión 250 mg/5 ml;suspensión 500 mg/5 ml
Cefuroxima|Antibiótico cefalosporina|oral|tableta 250 mg;tableta 500 mg;suspensión 250 mg/5 ml;solución inyectable 750 mg
Cefaclor|Antibiótico cefalosporina|oral|cápsula 500 mg;suspensión 250 mg/5 ml;tableta liberación prolongada 750 mg
Cefprozilo|Antibiótico cefalosporina|oral|tableta 500 mg;suspensión 250 mg/5 ml
Cefixima|Antibiótico cefalosporina|oral|cápsula 400 mg;suspensión 100 mg/5 ml
Cefpodoxima|Antibiótico cefalosporina|oral|tableta 200 mg;suspensión 40 mg/5 ml
Ceftriaxona|Antibiótico cefalosporina|intramuscular|solución inyectable 500 mg;solución inyectable 1 g
Cefotaxima|Antibiótico cefalosporina|intravenosa|solución inyectable 500 mg;solución inyectable 1 g
Ceftazidima|Antibiótico cefalosporina|intravenosa|solución inyectable 1 g
Cefepima|Antibiótico cefalosporina|intravenosa|solución inyectable 1 g;solución inyectable 2 g
Azitromicina|Antibiótico macrólido|oral|tableta 500 mg;suspensión 200 mg/5 ml;solución inyectable 500 mg
Claritromicina|Antibiótico macrólido|oral|tableta 250 mg;tableta 500 mg;tableta liberación prolongada 500 mg;suspensión 125 mg/5 ml;suspensión 250 mg/5 ml
Eritromicina|Antibiótico macrólido|oral|tableta 500 mg;suspensión 250 mg/5 ml
Clindamicina|Antibiótico lincosamida|oral|cápsula 300 mg;solución inyectable 300 mg/2 ml;solución inyectable 600 mg/4 ml;gel 1%;crema vaginal 2%
Ciprofloxacino|Antibiótico quinolona|oral|tableta 250 mg;tableta 500 mg;tableta 750 mg;solución oftálmica 0.3%;solución ótica 0.3%;solución inyectable 200 mg/100 ml
Levofloxacino|Antibiótico quinolona|oral|tableta 500 mg;tableta 750 mg;solución inyectable 500 mg/100 ml;solución oftálmica 0.5%
Moxifloxacino|Antibiótico quinolona|oral|tableta 400 mg;solución oftálmica 0.5%
Norfloxacino|Antibiótico quinolona|oral|tableta 400 mg
Trimetoprima/sulfametoxazol|Antibiótico sulfonamida|oral|tableta 80/400 mg;tableta 160/800 mg;suspensión 40/200 mg/5 ml
Nitrofurantoína|Antibiótico urinario|oral|cápsula 100 mg;suspensión 25 mg/5 ml
Fosfomicina|Antibiótico urinario|oral|granulado 3 g
Doxiciclina|Antibiótico tetraciclina|oral|tableta 100 mg;cápsula 100 mg
Minociclina|Antibiótico tetraciclina|oral|tableta 100 mg
Metronidazol|Antibiótico y antiparasitario|oral|tableta 500 mg;suspensión 250 mg/5 ml;óvulo 500 mg;gel vaginal 0.75%;solución inyectable 500 mg/100 ml
Tinidazol|Antiparasitario|oral|tableta 500 mg;tableta 1 g
Secnidazol|Antiparasitario|oral|tableta 500 mg;granulado 2 g
Nitazoxanida|Antiparasitario|oral|tableta 500 mg;suspensión 100 mg/5 ml
Albendazol|Antiparasitario|oral|tableta 200 mg;tableta 400 mg;suspensión 400 mg/20 ml
Mebendazol|Antiparasitario|oral|tableta 100 mg;tableta 500 mg;suspensión 100 mg/5 ml
Ivermectina|Antiparasitario|oral|tableta 6 mg;solución gotas 6 mg/ml
Praziquantel|Antiparasitario|oral|tableta 600 mg
Pamoato de pirantel|Antiparasitario|oral|tableta 250 mg;suspensión 250 mg/5 ml
Permetrina|Escabicida y pediculicida|cutánea|crema 5%;loción 1%;champú 1%
Vancomicina|Antibiótico glucopéptido|intravenosa|solución inyectable 500 mg;solución inyectable 1 g
Linezolid|Antibiótico oxazolidinona|oral|tableta 600 mg;solución inyectable 600 mg/300 ml
Gentamicina|Antibiótico aminoglucósido|intramuscular|solución inyectable 80 mg/2 ml;solución inyectable 20 mg/2 ml;solución oftálmica 0.3%;crema 0.1%
Amikacina|Antibiótico aminoglucósido|intramuscular|solución inyectable 100 mg/2 ml;solución inyectable 500 mg/2 ml
Meropenem|Antibiótico carbapenémico|intravenosa|solución inyectable 500 mg;solución inyectable 1 g
Ertapenem|Antibiótico carbapenémico|intravenosa|solución inyectable 1 g
Rifampicina|Antifímico|oral|cápsula 300 mg;suspensión 100 mg/5 ml
Isoniazida|Antifímico|oral|tableta 100 mg;tableta 300 mg
Rifampicina/isoniazida/pirazinamida/etambutol|Antifímico combinado|oral|tableta 150/75/400/275 mg
Mupirocina|Antibiótico tópico|cutánea|ungüento 2%
Ácido fusídico|Antibiótico tópico|cutánea|crema 2%
Neomicina/polimixina B/bacitracina|Antibiótico tópico|cutánea|ungüento
Retapamulina|Antibiótico tópico|cutánea|ungüento 1%
Fluconazol|Antimicótico|oral|cápsula 50 mg;cápsula 100 mg;cápsula 150 mg;solución inyectable 200 mg/100 ml
Itraconazol|Antimicótico|oral|cápsula 100 mg
Terbinafina|Antimicótico|oral|tableta 250 mg;crema 1%;solución 1%
Nistatina|Antimicótico|oral|suspensión 100 000 UI/ml;óvulo 100 000 UI;crema 100 000 UI/g
Clotrimazol|Antimicótico|cutánea|crema 1%;crema vaginal 1%;crema vaginal 2%;óvulo 100 mg;óvulo 500 mg;solución 1%
Miconazol|Antimicótico|cutánea|crema 2%;gel oral 2%;polvo 2%;óvulo 200 mg
Ketoconazol|Antimicótico|cutánea|crema 2%;champú 2%;tableta 200 mg
Ciclopirox|Antimicótico|cutánea|crema 1%;laca ungueal 8%
Isoconazol|Antimicótico|cutánea|crema 1%;óvulo 600 mg
Sertaconazol|Antimicótico|cutánea|crema 2%;óvulo 500 mg
Aciclovir|Antiviral|oral|tableta 200 mg;tableta 400 mg;tableta 800 mg;suspensión 200 mg/5 ml;crema 5%;ungüento oftálmico 3%;solución inyectable 250 mg
Valaciclovir|Antiviral|oral|tableta 500 mg;tableta 1 g
Famciclovir|Antiviral|oral|tableta 250 mg;tableta 500 mg
Oseltamivir|Antiviral|oral|cápsula 30 mg;cápsula 45 mg;cápsula 75 mg;suspensión 6 mg/ml
Nirmatrelvir/ritonavir|Antiviral|oral|tableta 150 mg + tableta 100 mg (empaque combinado)
Amantadina|Antiviral y antiparkinsoniano|oral|cápsula 100 mg
Hidroxicloroquina|Antimalárico y antirreumático|oral|tableta 200 mg
Loratadina|Antihistamínico|oral|tableta 10 mg;jarabe 5 mg/5 ml
Desloratadina|Antihistamínico|oral|tableta 5 mg;jarabe 2.5 mg/5 ml
Cetirizina|Antihistamínico|oral|tableta 10 mg;solución 1 mg/ml;solución gotas 10 mg/ml
Levocetirizina|Antihistamínico|oral|tableta 5 mg;solución 2.5 mg/5 ml
Fexofenadina|Antihistamínico|oral|tableta 120 mg;tableta 180 mg;suspensión 30 mg/5 ml
Bilastina|Antihistamínico|oral|tableta 20 mg;solución 2.5 mg/ml;tableta bucodispersable 10 mg
Rupatadina|Antihistamínico|oral|tableta 10 mg;solución 1 mg/ml
Clorfenamina|Antihistamínico|oral|tableta 4 mg;jarabe 2 mg/5 ml;solución inyectable 10 mg/ml
Difenhidramina|Antihistamínico|oral|cápsula 25 mg;jarabe 12.5 mg/5 ml;solución inyectable 50 mg/ml
Hidroxizina|Antihistamínico|oral|tableta 10 mg;tableta 25 mg;jarabe 10 mg/5 ml
Ketotifeno|Antihistamínico|oral|tableta 1 mg;solución 1 mg/5 ml;solución oftálmica 0.025%
Montelukast|Antileucotrieno|oral|tableta 10 mg;tableta masticable 4 mg;tableta masticable 5 mg;granulado 4 mg
Salbutamol|Broncodilatador agonista beta 2|inhalada|aerosol 100 mcg/dosis;solución para nebulizar 5 mg/ml;jarabe 2 mg/5 ml;tableta 4 mg
Levalbuterol|Broncodilatador agonista beta 2|inhalada|solución para nebulizar 0.63 mg/3 ml
Ipratropio|Broncodilatador anticolinérgico|inhalada|aerosol 20 mcg/dosis;solución para nebulizar 250 mcg/ml
Salbutamol/ipratropio|Broncodilatador combinado|inhalada|solución para nebulizar 2.5 mg/0.5 mg;aerosol 100/20 mcg
Tiotropio|Broncodilatador anticolinérgico de acción prolongada|inhalada|inhalador de niebla 2.5 mcg/dosis;cápsula para inhalar 18 mcg
Budesonida|Corticosteroide inhalado|inhalada|suspensión para nebulizar 0.25 mg/ml;suspensión para nebulizar 0.5 mg/ml;inhalador 200 mcg/dosis;spray nasal 64 mcg;spray nasal 100 mcg
Fluticasona|Corticosteroide inhalado|inhalada|aerosol 50 mcg/dosis;aerosol 125 mcg/dosis;aerosol 250 mcg/dosis;spray nasal 50 mcg (propionato);spray nasal 27.5 mcg (furoato)
Beclometasona|Corticosteroide inhalado|inhalada|aerosol 50 mcg/dosis;aerosol 250 mcg/dosis;spray nasal 50 mcg
Ciclesonida|Corticosteroide inhalado|inhalada|aerosol 80 mcg/dosis;aerosol 160 mcg/dosis;spray nasal 50 mcg
Mometasona|Corticosteroide|nasal|spray nasal 50 mcg/dosis;crema 0.1%;ungüento 0.1%
Budesonida/formoterol|Corticosteroide y broncodilatador|inhalada|inhalador 80/4.5 mcg;inhalador 160/4.5 mcg;inhalador 320/9 mcg
Fluticasona/salmeterol|Corticosteroide y broncodilatador|inhalada|inhalador 100/50 mcg;inhalador 250/50 mcg;inhalador 500/50 mcg;aerosol 125/25 mcg
Fluticasona/vilanterol|Corticosteroide y broncodilatador|inhalada|inhalador 100/25 mcg;inhalador 200/25 mcg
Umeclidinio/vilanterol|Broncodilatador doble|inhalada|inhalador 62.5/25 mcg
Fluticasona/umeclidinio/vilanterol|Triple terapia inhalada|inhalada|inhalador 100/62.5/25 mcg
Ambroxol|Mucolítico|oral|jarabe 15 mg/5 ml;jarabe 30 mg/5 ml;solución gotas 7.5 mg/ml;tableta 30 mg
Bromhexina|Mucolítico|oral|jarabe 4 mg/5 ml;tableta 8 mg
Acetilcisteína|Mucolítico|oral|sobre 200 mg;sobre 600 mg;tableta efervescente 600 mg
Carbocisteína|Mucolítico|oral|jarabe 250 mg/5 ml
Dextrometorfano|Antitusivo|oral|jarabe 15 mg/5 ml
Benzonatato|Antitusivo|oral|cápsula 100 mg;cápsula 200 mg
Hedera helix (extracto de hiedra)|Expectorante herbolario|oral|jarabe 35 mg/5 ml
Cloruro de sodio 0.9% nasal|Solución salina|nasal|solución nasal 0.9%;spray nasal 0.65%
Oximetazolina|Descongestionante nasal|nasal|spray nasal 0.05%;solución gotas 0.025%
Fenilefrina|Descongestionante|oral|tableta 10 mg
Prednisona|Corticosteroide sistémico|oral|tableta 5 mg;tableta 20 mg;tableta 50 mg
Prednisolona|Corticosteroide sistémico|oral|solución 15 mg/5 ml;tableta 5 mg;solución oftálmica 1%
Deflazacort|Corticosteroide sistémico|oral|tableta 6 mg;tableta 30 mg;suspensión 22.75 mg/ml
Metilprednisolona|Corticosteroide sistémico|oral|tableta 4 mg;tableta 16 mg;solución inyectable 40 mg;solución inyectable 500 mg;suspensión inyectable 40 mg/ml (acetato)
Dexametasona|Corticosteroide sistémico|oral|tableta 0.5 mg;tableta 4 mg;solución inyectable 8 mg/2 ml;solución oftálmica 0.1%
Betametasona|Corticosteroide sistémico|intramuscular|suspensión inyectable 6 mg/ml;crema 0.05%;crema 0.1%;ungüento 0.05%
Hidrocortisona|Corticosteroide|cutánea|crema 1%;crema 2.5%;solución inyectable 100 mg;solución inyectable 500 mg
Clobetasol|Corticosteroide tópico de alta potencia|cutánea|crema 0.05%;ungüento 0.05%;champú 0.05%
Desonida|Corticosteroide tópico de baja potencia|cutánea|crema 0.05%;loción 0.05%
Fluocinolona|Corticosteroide tópico|cutánea|crema 0.01%;crema 0.025%
Metformina|Antidiabético biguanida|oral|tableta 500 mg;tableta 850 mg;tableta 1 g;tableta liberación prolongada 500 mg;tableta liberación prolongada 750 mg
Glibenclamida|Antidiabético sulfonilurea|oral|tableta 5 mg
Glimepirida|Antidiabético sulfonilurea|oral|tableta 2 mg;tableta 4 mg
Gliclazida|Antidiabético sulfonilurea|oral|tableta liberación modificada 30 mg;tableta liberación modificada 60 mg
Pioglitazona|Antidiabético tiazolidinediona|oral|tableta 15 mg;tableta 30 mg
Sitagliptina|Antidiabético inhibidor de DPP-4|oral|tableta 50 mg;tableta 100 mg
Sitagliptina/metformina|Antidiabético combinado|oral|tableta 50/500 mg;tableta 50/850 mg;tableta 50/1000 mg
Linagliptina|Antidiabético inhibidor de DPP-4|oral|tableta 5 mg
Linagliptina/metformina|Antidiabético combinado|oral|tableta 2.5/850 mg;tableta 2.5/1000 mg
Vildagliptina|Antidiabético inhibidor de DPP-4|oral|tableta 50 mg
Saxagliptina|Antidiabético inhibidor de DPP-4|oral|tableta 5 mg
Dapagliflozina|Inhibidor de SGLT2|oral|tableta 10 mg
Empagliflozina|Inhibidor de SGLT2|oral|tableta 10 mg;tableta 25 mg
Empagliflozina/linagliptina|Antidiabético combinado|oral|tableta 10/5 mg;tableta 25/5 mg
Canagliflozina|Inhibidor de SGLT2|oral|tableta 100 mg;tableta 300 mg
Dapagliflozina/metformina|Antidiabético combinado|oral|tableta liberación prolongada 10/1000 mg
Semaglutida|Agonista de GLP-1|subcutánea|pluma 0.25/0.5 mg;pluma 1 mg;pluma 2 mg;tableta 3 mg;tableta 7 mg;tableta 14 mg
Liraglutida|Agonista de GLP-1|subcutánea|pluma 6 mg/ml
Dulaglutida|Agonista de GLP-1|subcutánea|pluma 0.75 mg;pluma 1.5 mg
Tirzepatida|Agonista de GIP/GLP-1|subcutánea|pluma 2.5 mg;pluma 5 mg;pluma 7.5 mg;pluma 10 mg;pluma 12.5 mg;pluma 15 mg
Insulina glargina|Insulina basal|subcutánea|pluma 100 UI/ml;pluma 300 UI/ml
Insulina degludec|Insulina basal|subcutánea|pluma 100 UI/ml
Insulina detemir|Insulina basal|subcutánea|pluma 100 UI/ml
Insulina NPH|Insulina intermedia|subcutánea|frasco 100 UI/ml;pluma 100 UI/ml
Insulina rápida (regular)|Insulina prandial|subcutánea|frasco 100 UI/ml
Insulina lispro|Insulina prandial|subcutánea|pluma 100 UI/ml
Insulina aspart|Insulina prandial|subcutánea|pluma 100 UI/ml
Insulina glulisina|Insulina prandial|subcutánea|pluma 100 UI/ml
Insulina NPH/regular 70/30|Insulina premezclada|subcutánea|frasco 100 UI/ml;pluma 100 UI/ml
Acarbosa|Antidiabético|oral|tableta 50 mg;tableta 100 mg
Losartán|Antagonista de receptores de angiotensina II|oral|tableta 50 mg;tableta 100 mg
Losartán/hidroclorotiazida|Antihipertensivo combinado|oral|tableta 50/12.5 mg;tableta 100/25 mg
Valsartán|Antagonista de receptores de angiotensina II|oral|tableta 80 mg;tableta 160 mg;tableta 320 mg
Valsartán/amlodipino|Antihipertensivo combinado|oral|tableta 160/5 mg;tableta 160/10 mg
Sacubitrilo/valsartán|Inhibidor de neprilisina y ARA II|oral|tableta 50 mg;tableta 100 mg;tableta 200 mg
Telmisartán|Antagonista de receptores de angiotensina II|oral|tableta 40 mg;tableta 80 mg
Telmisartán/amlodipino|Antihipertensivo combinado|oral|tableta 40/5 mg;tableta 80/5 mg;tableta 80/10 mg
Candesartán|Antagonista de receptores de angiotensina II|oral|tableta 8 mg;tableta 16 mg;tableta 32 mg
Irbesartán|Antagonista de receptores de angiotensina II|oral|tableta 150 mg;tableta 300 mg
Olmesartán|Antagonista de receptores de angiotensina II|oral|tableta 20 mg;tableta 40 mg
Enalapril|Inhibidor de la ECA|oral|tableta 5 mg;tableta 10 mg;tableta 20 mg
Captopril|Inhibidor de la ECA|oral|tableta 25 mg;tableta 50 mg
Lisinopril|Inhibidor de la ECA|oral|tableta 10 mg;tableta 20 mg
Ramipril|Inhibidor de la ECA|oral|cápsula 2.5 mg;cápsula 5 mg;cápsula 10 mg
Perindopril|Inhibidor de la ECA|oral|tableta 5 mg;tableta 10 mg
Amlodipino|Calcioantagonista|oral|tableta 5 mg;tableta 10 mg
Nifedipino|Calcioantagonista|oral|cápsula 10 mg;tableta liberación prolongada 30 mg;tableta liberación prolongada 60 mg
Felodipino|Calcioantagonista|oral|tableta liberación prolongada 5 mg;tableta liberación prolongada 10 mg
Verapamilo|Calcioantagonista|oral|tableta 80 mg;tableta liberación prolongada 180 mg;tableta liberación prolongada 240 mg
Diltiazem|Calcioantagonista|oral|tableta 30 mg;tableta 60 mg;cápsula liberación prolongada 180 mg
Hidroclorotiazida|Diurético tiazídico|oral|tableta 25 mg;tableta 50 mg
Clortalidona|Diurético tiazídico|oral|tableta 25 mg;tableta 50 mg
Indapamida|Diurético tiazídico|oral|tableta liberación prolongada 1.5 mg
Furosemida|Diurético de asa|oral|tableta 40 mg;solución inyectable 20 mg/2 ml
Torasemida|Diurético de asa|oral|tableta 5 mg;tableta 10 mg;tableta 20 mg
Espironolactona|Antagonista de mineralocorticoides|oral|tableta 25 mg;tableta 100 mg
Eplerenona|Antagonista de mineralocorticoides|oral|tableta 25 mg;tableta 50 mg
Finerenona|Antagonista no esteroideo de mineralocorticoides|oral|tableta 10 mg;tableta 20 mg
Metoprolol|Betabloqueador|oral|tableta 100 mg (tartrato);tableta liberación prolongada 47.5 mg (succinato);tableta liberación prolongada 95 mg (succinato)
Bisoprolol|Betabloqueador|oral|tableta 2.5 mg;tableta 5 mg;tableta 10 mg
Carvedilol|Betabloqueador|oral|tableta 6.25 mg;tableta 12.5 mg;tableta 25 mg
Nebivolol|Betabloqueador|oral|tableta 5 mg
Propranolol|Betabloqueador|oral|tableta 10 mg;tableta 40 mg
Atenolol|Betabloqueador|oral|tableta 50 mg;tableta 100 mg
Prazosina|Alfabloqueador|oral|cápsula 1 mg;cápsula 2 mg
Doxazosina|Alfabloqueador|oral|tableta 2 mg;tableta 4 mg
Clonidina|Antihipertensivo central|oral|tableta 0.1 mg
Metildopa|Antihipertensivo central|oral|tableta 250 mg;tableta 500 mg
Hidralazina|Vasodilatador|oral|tableta 10 mg;tableta 50 mg;solución inyectable 20 mg/ml
Isosorbida, dinitrato|Nitrato|sublingual|tableta sublingual 5 mg;tableta 10 mg
Isosorbida, mononitrato|Nitrato|oral|tableta 20 mg;tableta liberación prolongada 60 mg
Nitroglicerina|Nitrato|sublingual|tableta sublingual 0.4 mg;parche 5 mg/24 h;solución inyectable 50 mg/10 ml
Ivabradina|Antianginoso|oral|tableta 5 mg;tableta 7.5 mg
Trimetazidina|Antianginoso|oral|tableta liberación modificada 35 mg
Digoxina|Glucósido cardiaco|oral|tableta 0.25 mg;elixir 0.05 mg/ml
Amiodarona|Antiarrítmico|oral|tableta 200 mg;solución inyectable 150 mg/3 ml
Propafenona|Antiarrítmico|oral|tableta 150 mg;tableta 300 mg
Atorvastatina|Estatina|oral|tableta 10 mg;tableta 20 mg;tableta 40 mg;tableta 80 mg
Rosuvastatina|Estatina|oral|tableta 5 mg;tableta 10 mg;tableta 20 mg;tableta 40 mg
Simvastatina|Estatina|oral|tableta 10 mg;tableta 20 mg;tableta 40 mg
Pravastatina|Estatina|oral|tableta 10 mg;tableta 20 mg;tableta 40 mg
Pitavastatina|Estatina|oral|tableta 2 mg;tableta 4 mg
Ezetimiba|Inhibidor de absorción de colesterol|oral|tableta 10 mg
Ezetimiba/simvastatina|Hipolipemiante combinado|oral|tableta 10/20 mg;tableta 10/40 mg
Ezetimiba/rosuvastatina|Hipolipemiante combinado|oral|tableta 10/10 mg;tableta 10/20 mg
Bezafibrato|Fibrato|oral|tableta 200 mg;tableta liberación prolongada 400 mg
Fenofibrato|Fibrato|oral|cápsula 160 mg;cápsula 200 mg;tableta 145 mg
Gemfibrozilo|Fibrato|oral|tableta 600 mg
Omega 3 (ésteres etílicos)|Hipolipemiante|oral|cápsula 1 g
Evolocumab|Inhibidor de PCSK9|subcutánea|pluma 140 mg/ml
Clopidogrel|Antiagregante plaquetario|oral|tableta 75 mg;tableta 300 mg
Prasugrel|Antiagregante plaquetario|oral|tableta 10 mg
Ticagrelor|Antiagregante plaquetario|oral|tableta 90 mg
Cilostazol|Antiagregante y vasodilatador|oral|tableta 100 mg
Pentoxifilina|Hemorreológico|oral|tableta liberación prolongada 400 mg
Warfarina|Anticoagulante antagonista de vitamina K|oral|tableta 5 mg
Acenocumarol|Anticoagulante antagonista de vitamina K|oral|tableta 4 mg
Rivaroxabán|Anticoagulante oral directo|oral|tableta 10 mg;tableta 15 mg;tableta 20 mg;tableta 2.5 mg
Apixabán|Anticoagulante oral directo|oral|tableta 2.5 mg;tableta 5 mg
Dabigatrán|Anticoagulante oral directo|oral|cápsula 110 mg;cápsula 150 mg
Edoxabán|Anticoagulante oral directo|oral|tableta 30 mg;tableta 60 mg
Enoxaparina|Heparina de bajo peso molecular|subcutánea|jeringa 20 mg;jeringa 40 mg;jeringa 60 mg;jeringa 80 mg
Heparina sódica|Anticoagulante|intravenosa|solución inyectable 5 000 UI/ml;solución inyectable 1 000 UI/ml
Ácido tranexámico|Antifibrinolítico|oral|tableta 650 mg;solución inyectable 500 mg/5 ml
Fitomenadiona (vitamina K)|Vitamina|intramuscular|solución inyectable 2 mg/0.2 ml;solución inyectable 10 mg/ml
Omeprazol|Inhibidor de bomba de protones|oral|cápsula 20 mg;cápsula 40 mg;solución inyectable 40 mg;suspensión 2 mg/ml
Esomeprazol|Inhibidor de bomba de protones|oral|tableta 20 mg;tableta 40 mg;sobre 10 mg;solución inyectable 40 mg
Pantoprazol|Inhibidor de bomba de protones|oral|tableta 20 mg;tableta 40 mg;solución inyectable 40 mg
Lansoprazol|Inhibidor de bomba de protones|oral|cápsula 15 mg;cápsula 30 mg;tableta bucodispersable 15 mg
Rabeprazol|Inhibidor de bomba de protones|oral|tableta 10 mg;tableta 20 mg
Dexlansoprazol|Inhibidor de bomba de protones|oral|cápsula 30 mg;cápsula 60 mg
Vonoprazán|Bloqueador ácido competitivo de potasio|oral|tableta 10 mg;tableta 20 mg
Famotidina|Antagonista H2|oral|tableta 20 mg;tableta 40 mg;solución inyectable 20 mg/2 ml
Hidróxido de aluminio y magnesio|Antiácido|oral|suspensión;tableta masticable
Alginato de sodio/bicarbonato|Antirreflujo|oral|suspensión;sobre 10 ml;tableta masticable
Sucralfato|Protector de mucosa|oral|tableta 1 g;suspensión 1 g/5 ml
Subsalicilato de bismuto|Antidiarreico y protector|oral|suspensión 1.75 g/100 ml;tableta masticable 262 mg
Metoclopramida|Procinético y antiemético|oral|tableta 10 mg;solución gotas 4 mg/ml;solución inyectable 10 mg/2 ml
Domperidona|Procinético|oral|tableta 10 mg;suspensión 1 mg/ml
Itoprida|Procinético|oral|tableta 50 mg
Cinitaprida|Procinético|oral|tableta 1 mg;solución 1 mg/5 ml
Ondansetrón|Antiemético|oral|tableta 4 mg;tableta 8 mg;tableta bucodispersable 4 mg;tableta bucodispersable 8 mg;solución 4 mg/5 ml;solución inyectable 8 mg/4 ml
Dimenhidrinato|Antiemético y antivertiginoso|oral|tableta 50 mg;solución 12.5 mg/5 ml;supositorio 25 mg;supositorio 50 mg;solución inyectable 50 mg/5 ml
Meclizina|Antivertiginoso|oral|tableta 25 mg
Betahistina|Antivertiginoso|oral|tableta 8 mg;tableta 16 mg;tableta 24 mg
Cinarizina|Antivertiginoso|oral|tableta 75 mg
Butilhioscina|Antiespasmódico|oral|tableta 10 mg;solución inyectable 20 mg/ml;supositorio 10 mg
Butilhioscina/metamizol|Antiespasmódico y analgésico|oral|tableta 10/250 mg;solución inyectable 20 mg/2.5 g
Pinaverio|Antiespasmódico intestinal|oral|tableta 100 mg
Pinaverio/simeticona|Antiespasmódico intestinal|oral|cápsula 100/300 mg
Trimebutina|Regulador de motilidad intestinal|oral|tableta 200 mg;suspensión 24 mg/5 ml
Otilonio|Antiespasmódico intestinal|oral|tableta 40 mg
Simeticona|Antiflatulento|oral|tableta masticable 80 mg;solución gotas 100 mg/ml
Loperamida|Antidiarreico|oral|tableta 2 mg
Racecadotrilo|Antidiarreico antisecretor|oral|cápsula 100 mg;sobre 10 mg;sobre 30 mg
Sales de rehidratación oral|Rehidratación|oral|sobre baja osmolaridad 245 mOsm/l;solución 45 mEq;solución 60 mEq;solución 90 mEq
Lactobacillus / probióticos|Probiótico|oral|sobre;cápsula;solución gotas
Saccharomyces boulardii|Probiótico|oral|sobre 250 mg;cápsula 250 mg
Polietilenglicol 3350|Laxante osmótico|oral|sobre 17 g;polvo 17 g/dosis
Lactulosa|Laxante osmótico|oral|solución 66.7 g/100 ml
Psyllium plantago|Laxante formador de bolo|oral|polvo;sobre
Senósidos A y B|Laxante estimulante|oral|tableta 8.6 mg;tableta 187 mg
Bisacodilo|Laxante estimulante|oral|tableta 5 mg;supositorio 10 mg
Glicerina|Laxante|rectal|supositorio adulto;supositorio infantil
Picosulfato de sodio|Laxante estimulante|oral|solución gotas 7.5 mg/ml
Mesalazina|Antiinflamatorio intestinal|oral|tableta 500 mg;tableta 800 mg;tableta 1.2 g;supositorio 500 mg;supositorio 1 g;enema 4 g
Ácido ursodesoxicólico|Ácido biliar|oral|cápsula 250 mg;tableta 300 mg;tableta 500 mg
Pancrelipasa|Enzimas pancreáticas|oral|cápsula 10 000 U;cápsula 25 000 U
Rifaximina|Antibiótico intestinal|oral|tableta 200 mg;tableta 550 mg
Levotiroxina|Hormona tiroidea|oral|tableta 25 mcg;tableta 50 mcg;tableta 75 mcg;tableta 88 mcg;tableta 100 mcg;tableta 112 mcg;tableta 125 mcg;tableta 150 mcg
Tiamazol (metimazol)|Antitiroideo|oral|tableta 5 mg
Propiltiouracilo|Antitiroideo|oral|tableta 50 mg
Alopurinol|Hipouricemiante|oral|tableta 100 mg;tableta 300 mg
Febuxostat|Hipouricemiante|oral|tableta 80 mg;tableta 120 mg
Colchicina|Antigotoso|oral|tableta 0.5 mg;tableta 1 mg
Metotrexato|Antirreumático modificador de la enfermedad|oral|tableta 2.5 mg;solución inyectable 25 mg/ml;jeringa prellenada
Leflunomida|Antirreumático modificador de la enfermedad|oral|tableta 20 mg
Sulfasalazina|Antirreumático y antiinflamatorio intestinal|oral|tableta 500 mg
Ácido fólico|Vitamina|oral|tableta 0.4 mg;tableta 1 mg;tableta 5 mg
Alendronato|Bisfosfonato|oral|tableta 70 mg
Risedronato|Bisfosfonato|oral|tableta 35 mg;tableta 150 mg
Ácido ibandrónico|Bisfosfonato|oral|tableta 150 mg
Ácido zoledrónico|Bisfosfonato|intravenosa|solución inyectable 5 mg/100 ml
Denosumab|Anticuerpo antirresortivo|subcutánea|jeringa 60 mg
Calcio/vitamina D|Suplemento mineral|oral|tableta 600 mg/400 UI;tableta masticable 500 mg/400 UI
Colecalciferol (vitamina D3)|Vitamina|oral|cápsula 1 000 UI;cápsula 2 000 UI;cápsula 5 000 UI;solución gotas 400 UI/gota;solución 50 000 UI
Calcitriol|Vitamina D activa|oral|cápsula 0.25 mcg
Sulfato ferroso|Antianémico|oral|tableta 200 mg (60 mg Fe);solución gotas 125 mg/ml;jarabe
Fumarato ferroso|Antianémico|oral|tableta 200 mg
Hierro polimaltosado|Antianémico|oral|tableta masticable 100 mg;solución gotas 50 mg/ml;jarabe 50 mg/5 ml
Hierro sacarosa|Antianémico|intravenosa|solución inyectable 100 mg/5 ml
Carboximaltosa férrica|Antianémico|intravenosa|solución inyectable 500 mg/10 ml
Cianocobalamina (vitamina B12)|Vitamina|intramuscular|solución inyectable 1 000 mcg;tableta 1 000 mcg
Complejo B|Vitamínico|oral|tableta;solución inyectable
Tiamina (vitamina B1)|Vitamina|oral|tableta 100 mg;solución inyectable 100 mg/ml
Piridoxina (vitamina B6)|Vitamina|oral|tableta 50 mg
Ácido ascórbico (vitamina C)|Vitamina|oral|tableta 500 mg;tableta efervescente 1 g
Zinc|Suplemento mineral|oral|jarabe 20 mg/5 ml;tableta 20 mg
Vitamina A|Vitamina|oral|cápsula 50 000 UI;solución gotas
Multivitamínico prenatal|Suplemento prenatal|oral|tableta;cápsula
Multivitamínico pediátrico|Suplemento|oral|solución gotas;jarabe
Cloruro de potasio|Electrolito|oral|tableta liberación prolongada 600 mg;solución 20 mEq/15 ml
Citrato de potasio|Alcalinizante urinario|oral|tableta liberación prolongada 1 080 mg
Magnesio|Suplemento mineral|oral|tableta;sobre
Sertralina|Antidepresivo ISRS|oral|tableta 50 mg;tableta 100 mg
Fluoxetina|Antidepresivo ISRS|oral|cápsula 20 mg;tableta 20 mg;solución 20 mg/5 ml
Escitalopram|Antidepresivo ISRS|oral|tableta 10 mg;tableta 20 mg;solución gotas 20 mg/ml
Citalopram|Antidepresivo ISRS|oral|tableta 20 mg
Paroxetina|Antidepresivo ISRS|oral|tableta 20 mg;tableta liberación prolongada 12.5 mg;tableta liberación prolongada 25 mg
Fluvoxamina|Antidepresivo ISRS|oral|tableta 50 mg;tableta 100 mg
Venlafaxina|Antidepresivo IRSN|oral|cápsula liberación prolongada 75 mg;cápsula liberación prolongada 150 mg
Desvenlafaxina|Antidepresivo IRSN|oral|tableta liberación prolongada 50 mg;tableta liberación prolongada 100 mg
Duloxetina|Antidepresivo IRSN|oral|cápsula 30 mg;cápsula 60 mg
Mirtazapina|Antidepresivo|oral|tableta 15 mg;tableta 30 mg
Bupropión|Antidepresivo|oral|tableta liberación prolongada 150 mg;tableta liberación prolongada 300 mg
Trazodona|Antidepresivo|oral|tableta 50 mg;tableta 100 mg;tableta liberación prolongada 150 mg
Vortioxetina|Antidepresivo|oral|tableta 10 mg;tableta 20 mg
Agomelatina|Antidepresivo|oral|tableta 25 mg
Amitriptilina|Antidepresivo tricíclico|oral|tableta 25 mg;tableta 50 mg
Imipramina|Antidepresivo tricíclico|oral|tableta 25 mg
Clomipramina|Antidepresivo tricíclico|oral|tableta 25 mg;tableta liberación prolongada 75 mg
Alprazolam|Benzodiacepina|oral|tableta 0.25 mg;tableta 0.5 mg;tableta 1 mg;tableta 2 mg
Clonazepam|Benzodiacepina|oral|tableta 0.5 mg;tableta 2 mg;solución gotas 2.5 mg/ml
Lorazepam|Benzodiacepina|oral|tableta 1 mg;tableta 2 mg
Diazepam|Benzodiacepina|oral|tableta 5 mg;tableta 10 mg;solución inyectable 10 mg/2 ml
Bromazepam|Benzodiacepina|oral|tableta 3 mg;tableta 6 mg
Midazolam|Benzodiacepina|oral|tableta 7.5 mg;tableta 15 mg;solución inyectable 15 mg/3 ml;solución bucal/nasal
Zolpidem|Hipnótico|oral|tableta 10 mg;tableta sublingual 5 mg
Eszopiclona|Hipnótico|oral|tableta 2 mg;tableta 3 mg
Melatonina|Regulador del sueño|oral|tableta 3 mg;tableta 5 mg;solución gotas
Buspirona|Ansiolítico|oral|tableta 5 mg;tableta 10 mg
Quetiapina|Antipsicótico atípico|oral|tableta 25 mg;tableta 100 mg;tableta 200 mg;tableta 300 mg;tableta liberación prolongada 50 mg;tableta liberación prolongada 300 mg
Olanzapina|Antipsicótico atípico|oral|tableta 5 mg;tableta 10 mg;tableta bucodispersable 10 mg
Risperidona|Antipsicótico atípico|oral|tableta 1 mg;tableta 2 mg;tableta 3 mg;solución 1 mg/ml
Aripiprazol|Antipsicótico atípico|oral|tableta 5 mg;tableta 10 mg;tableta 15 mg;tableta 30 mg
Paliperidona|Antipsicótico atípico|oral|tableta liberación prolongada 3 mg;tableta liberación prolongada 6 mg;suspensión inyectable mensual
Haloperidol|Antipsicótico típico|oral|tableta 5 mg;solución gotas 2 mg/ml;solución inyectable 5 mg/ml;solución inyectable decanoato 50 mg/ml
Clozapina|Antipsicótico atípico|oral|tableta 25 mg;tableta 100 mg
Litio, carbonato|Estabilizador del ánimo|oral|tableta 300 mg;tableta liberación prolongada 450 mg
Ácido valproico / valproato de magnesio|Antiepiléptico y estabilizador|oral|tableta 200 mg;tableta 500 mg;tableta liberación prolongada 500 mg;suspensión 250 mg/5 ml;cápsula 250 mg
Divalproato de sodio|Antiepiléptico y estabilizador|oral|tableta liberación prolongada 250 mg;tableta liberación prolongada 500 mg
Carbamazepina|Antiepiléptico|oral|tableta 200 mg;tableta liberación prolongada 400 mg;suspensión 100 mg/5 ml
Oxcarbazepina|Antiepiléptico|oral|tableta 300 mg;tableta 600 mg;suspensión 300 mg/5 ml
Lamotrigina|Antiepiléptico y estabilizador|oral|tableta 25 mg;tableta 50 mg;tableta 100 mg;tableta 200 mg
Levetiracetam|Antiepiléptico|oral|tableta 500 mg;tableta 1 g;solución 100 mg/ml;solución inyectable 500 mg/5 ml
Topiramato|Antiepiléptico y antimigrañoso|oral|tableta 25 mg;tableta 50 mg;tableta 100 mg
Fenitoína|Antiepiléptico|oral|tableta 100 mg;suspensión 37.5 mg/5 ml;solución inyectable 250 mg/5 ml
Fenobarbital|Antiepiléptico|oral|tableta 100 mg;solución inyectable
Lacosamida|Antiepiléptico|oral|tableta 50 mg;tableta 100 mg;tableta 200 mg
Metilfenidato|Psicoestimulante|oral|tableta 10 mg;tableta liberación prolongada 18 mg;tableta liberación prolongada 27 mg;tableta liberación prolongada 36 mg;tableta liberación prolongada 54 mg
Lisdexanfetamina|Psicoestimulante|oral|cápsula 30 mg;cápsula 50 mg;cápsula 70 mg
Atomoxetina|Tratamiento de TDAH|oral|cápsula 10 mg;cápsula 18 mg;cápsula 25 mg;cápsula 40 mg;cápsula 60 mg
Sumatriptán|Antimigrañoso triptano|oral|tableta 50 mg;tableta 100 mg;spray nasal 20 mg
Rizatriptán|Antimigrañoso triptano|oral|tableta 10 mg;tableta bucodispersable 10 mg
Zolmitriptán|Antimigrañoso triptano|oral|tableta 2.5 mg
Ergotamina/cafeína|Antimigrañoso|oral|tableta 1/100 mg
Flunarizina|Antimigrañoso y antivertiginoso|oral|cápsula 5 mg;cápsula 10 mg
Erenumab|Anticuerpo anti-CGRP|subcutánea|pluma 70 mg;pluma 140 mg
Galcanezumab|Anticuerpo anti-CGRP|subcutánea|pluma 120 mg
Levodopa/carbidopa|Antiparkinsoniano|oral|tableta 250/25 mg;tableta liberación prolongada 200/50 mg
Pramipexol|Agonista dopaminérgico|oral|tableta 0.25 mg;tableta 1 mg;tableta liberación prolongada 0.375 mg
Donepezilo|Anticolinesterásico|oral|tableta 5 mg;tableta 10 mg
Memantina|Antagonista NMDA|oral|tableta 10 mg;tableta 20 mg
Rivastigmina|Anticolinesterásico|transdérmica|parche 4.6 mg/24 h;parche 9.5 mg/24 h;cápsula 1.5 mg;cápsula 3 mg
Ciclobenzaprina|Relajante muscular|oral|tableta 5 mg;tableta 10 mg
Tizanidina|Relajante muscular|oral|tableta 2 mg;tableta 4 mg
Metocarbamol|Relajante muscular|oral|tableta 400 mg;tableta 750 mg
Baclofeno|Relajante muscular|oral|tableta 10 mg
Orfenadrina|Relajante muscular|oral|tableta 100 mg;solución inyectable 60 mg/2 ml
Tiocolchicósido|Relajante muscular|oral|cápsula 4 mg;solución inyectable 4 mg/2 ml
Tamsulosina|Alfabloqueador urológico|oral|cápsula liberación prolongada 0.4 mg
Tamsulosina/dutasterida|Tratamiento de hiperplasia prostática|oral|cápsula 0.4/0.5 mg
Silodosina|Alfabloqueador urológico|oral|cápsula 4 mg;cápsula 8 mg
Finasterida|Inhibidor de 5-alfa reductasa|oral|tableta 1 mg;tableta 5 mg
Dutasterida|Inhibidor de 5-alfa reductasa|oral|cápsula 0.5 mg
Sildenafil|Inhibidor de PDE-5|oral|tableta 25 mg;tableta 50 mg;tableta 100 mg;tableta 20 mg
Tadalafilo|Inhibidor de PDE-5|oral|tableta 5 mg;tableta 20 mg
Solifenacina|Antimuscarínico vesical|oral|tableta 5 mg;tableta 10 mg
Mirabegrón|Agonista beta 3 vesical|oral|tableta liberación prolongada 25 mg;tableta liberación prolongada 50 mg
Oxibutinina|Antimuscarínico vesical|oral|tableta 5 mg;tableta liberación prolongada 10 mg
Fenazopiridina|Analgésico urinario|oral|tableta 100 mg;tableta 200 mg
Desmopresina|Antidiurético|oral|tableta 0.1 mg;tableta 0.2 mg;tableta sublingual 120 mcg;spray nasal 10 mcg
Levonorgestrel/etinilestradiol|Anticonceptivo hormonal combinado|oral|tableta 0.15/0.03 mg (21 o 28)
Drospirenona/etinilestradiol|Anticonceptivo hormonal combinado|oral|tableta 3/0.03 mg;tableta 3/0.02 mg
Desogestrel|Anticonceptivo de progestágeno solo|oral|tableta 0.075 mg
Levonorgestrel (emergencia)|Anticonceptivo de emergencia|oral|tableta 1.5 mg;tableta 0.75 mg
Medroxiprogesterona|Progestágeno|intramuscular|suspensión inyectable 150 mg/ml;tableta 5 mg;tableta 10 mg
Noretisterona/estradiol (mensual)|Anticonceptivo inyectable mensual|intramuscular|solución inyectable 50/5 mg
Etonogestrel|Anticonceptivo de larga duración|subdérmica|implante 68 mg;anillo vaginal
Dispositivo intrauterino de levonorgestrel|Anticonceptivo de larga duración|intrauterina|sistema 52 mg;sistema 19.5 mg
Progesterona micronizada|Progestágeno|oral|cápsula 100 mg;cápsula 200 mg;gel vaginal 8%
Dienogest|Progestágeno|oral|tableta 2 mg
Estradiol|Estrógeno|oral|tableta 1 mg;tableta 2 mg;gel 0.06%;parche 50 mcg/24 h
Estrógenos conjugados|Estrógeno|vaginal|crema vaginal 0.625 mg/g;tableta 0.625 mg
Estriol|Estrógeno|vaginal|crema vaginal 1 mg/g;óvulo 0.5 mg
Tibolona|Terapia hormonal de la menopausia|oral|tableta 2.5 mg
Clomifeno|Inductor de ovulación|oral|tableta 50 mg
Letrozol|Inhibidor de aromatasa|oral|tableta 2.5 mg
Cabergolina|Agonista dopaminérgico|oral|tableta 0.5 mg
Metronidazol/miconazol|Antiinfeccioso vaginal|vaginal|óvulo 500/100 mg;óvulo 750/200 mg
Clindamicina/ketoconazol|Antiinfeccioso vaginal|vaginal|óvulo 100/400 mg
Nifuratel/nistatina|Antiinfeccioso vaginal|vaginal|óvulo 500 mg/200 000 UI
Hidroxiprogesterona|Progestágeno|intramuscular|solución inyectable 250 mg/ml
Testosterona|Andrógeno|intramuscular|solución inyectable undecanoato 1 000 mg/4 ml;gel 1%;gel 1.62%
Tretinoína|Retinoide tópico|cutánea|crema 0.025%;crema 0.05%;gel 0.01%
Adapaleno|Retinoide tópico|cutánea|gel 0.1%;gel 0.3%;crema 0.1%
Adapaleno/peróxido de benzoílo|Antiacné tópico|cutánea|gel 0.1%/2.5%;gel 0.3%/2.5%
Peróxido de benzoílo|Antiacné tópico|cutánea|gel 2.5%;gel 5%;jabón
Isotretinoína|Retinoide sistémico|oral|cápsula 10 mg;cápsula 20 mg
Ácido azelaico|Antiacné y antirrosácea|cutánea|crema 20%;gel 15%
Clindamicina tópica|Antiacné tópico|cutánea|gel 1%;solución 1%;loción 1%
Ivermectina tópica|Antirrosácea|cutánea|crema 1%
Tacrolimus tópico|Inmunomodulador tópico|cutánea|ungüento 0.03%;ungüento 0.1%
Pimecrolimus|Inmunomodulador tópico|cutánea|crema 1%
Calcipotriol/betametasona|Antipsoriásico tópico|cutánea|gel;ungüento;espuma
Óxido de zinc|Protector cutáneo|cutánea|pasta 20%;pomada 40%
Vaselina / emolientes|Emoliente|cutánea|crema;loción;ungüento
Urea|Queratolítico y humectante|cutánea|crema 10%;crema 20%;crema 40%
Ácido salicílico|Queratolítico|cutánea|solución 16.7%;ungüento 5%;champú 3%
Minoxidil|Tratamiento de alopecia|cutánea|solución 2%;solución 5%;espuma 5%;tableta 2.5 mg
Lidocaína|Anestésico local|cutánea|gel 2%;spray 10%;parche 5%;solución inyectable 1%;solución inyectable 2%;crema 4%
Lidocaína/prilocaína|Anestésico local|cutánea|crema 2.5/2.5%
Benzocaína|Anestésico local|bucal|gel 20%;pastilla
Sulfadiazina de plata|Antiinfeccioso para quemaduras|cutánea|crema 1%
Tobramicina|Antibiótico oftálmico|oftálmica|solución oftálmica 0.3%;ungüento oftálmico 0.3%
Tobramicina/dexametasona|Antibiótico y corticosteroide oftálmico|oftálmica|suspensión oftálmica 0.3/0.1%;ungüento oftálmico
Cloranfenicol oftálmico|Antibiótico oftálmico|oftálmica|solución oftálmica 0.5%;ungüento oftálmico 1%
Neomicina/polimixina B/dexametasona|Antibiótico y corticosteroide|oftálmica|suspensión oftálmica;ungüento oftálmico
Olopatadina|Antialérgico oftálmico|oftálmica|solución oftálmica 0.1%;solución oftálmica 0.2%;solución oftálmica 0.7%
Hialuronato de sodio|Lubricante ocular|oftálmica|solución oftálmica 0.1%;solución oftálmica 0.18%;solución oftálmica 0.4%
Hipromelosa|Lubricante ocular|oftálmica|solución oftálmica 0.5%
Carboximetilcelulosa|Lubricante ocular|oftálmica|solución oftálmica 0.5%;solución oftálmica 1%
Timolol|Antiglaucomatoso|oftálmica|solución oftálmica 0.5%
Latanoprost|Antiglaucomatoso|oftálmica|solución oftálmica 0.005%
Dorzolamida/timolol|Antiglaucomatoso|oftálmica|solución oftálmica 2/0.5%
Brimonidina|Antiglaucomatoso|oftálmica|solución oftálmica 0.15%;solución oftálmica 0.2%
Atropina oftálmica|Ciclopléjico|oftálmica|solución oftálmica 0.01%;solución oftálmica 1%
Ciprofloxacino/dexametasona ótico|Antibiótico y corticosteroide ótico|ótica|suspensión ótica 0.3/0.1%
Ciprofloxacino/hidrocortisona ótico|Antibiótico y corticosteroide ótico|ótica|suspensión ótica 0.2/1%
Polimixina B/neomicina/hidrocortisona ótico|Antibiótico y corticosteroide ótico|ótica|solución ótica
Clorhexidina|Antiséptico|bucal|enjuague 0.12%;gel 0.2%;solución 2%;solución 4%
Povidona yodada|Antiséptico|cutánea|solución 10%;jabón 8%
Nistatina/óxido de zinc|Antimicótico y protector|cutánea|pasta;pomada
Epinefrina|Adrenérgico|intramuscular|solución inyectable 1 mg/ml;autoinyector 0.15 mg;autoinyector 0.3 mg
Glucagón|Hiperglucemiante|intramuscular|solución inyectable 1 mg;polvo nasal 3 mg
Naloxona|Antagonista opioide|intramuscular|solución inyectable 0.4 mg/ml;spray nasal 4 mg
Flumazenil|Antagonista de benzodiacepinas|intravenosa|solución inyectable 0.5 mg/5 ml
Atropina|Anticolinérgico|intravenosa|solución inyectable 1 mg/ml
Solución salina 0.9%|Solución parenteral|intravenosa|solución 250 ml;solución 500 ml;solución 1 000 ml
Solución Hartmann|Solución parenteral|intravenosa|solución 500 ml;solución 1 000 ml
Solución glucosada 5%|Solución parenteral|intravenosa|solución 250 ml;solución 500 ml;solución 1 000 ml
Vacuna BCG|Vacuna|intradérmica|liofilizado 0.1 ml
Vacuna hexavalente (DPaT-VIP-Hib-HB)|Vacuna|intramuscular|suspensión inyectable 0.5 ml
Vacuna neumocócica conjugada|Vacuna|intramuscular|suspensión inyectable 0.5 ml (13, 15 o 20 valente)
Vacuna neumocócica polisacárida 23 valente|Vacuna|intramuscular|solución inyectable 0.5 ml
Vacuna contra rotavirus|Vacuna|oral|suspensión oral 1.5 ml;suspensión oral 2 ml
Vacuna triple viral (SRP)|Vacuna|subcutánea|liofilizado 0.5 ml
Vacuna contra varicela|Vacuna|subcutánea|liofilizado 0.5 ml
Vacuna contra hepatitis A|Vacuna|intramuscular|suspensión inyectable pediátrica 0.5 ml;suspensión inyectable adulto 1 ml
Vacuna contra hepatitis B|Vacuna|intramuscular|suspensión inyectable pediátrica 0.5 ml;suspensión inyectable adulto 1 ml
Vacuna contra influenza|Vacuna|intramuscular|suspensión inyectable 0.5 ml (tetravalente o trivalente de temporada)
Vacuna contra virus del papiloma humano|Vacuna|intramuscular|suspensión inyectable 0.5 ml (nonavalente)
Vacuna Tdpa|Vacuna|intramuscular|suspensión inyectable 0.5 ml
Vacuna Td|Vacuna|intramuscular|suspensión inyectable 0.5 ml
Vacuna contra COVID-19|Vacuna|intramuscular|suspensión inyectable (según formulación vigente)
Vacuna contra virus sincitial respiratorio|Vacuna|intramuscular|suspensión inyectable 0.5 ml
Nirsevimab|Anticuerpo monoclonal contra VSR|intramuscular|jeringa 50 mg;jeringa 100 mg
Vacuna contra herpes zóster recombinante|Vacuna|intramuscular|suspensión inyectable 0.5 ml
Vacuna meningocócica conjugada|Vacuna|intramuscular|solución inyectable 0.5 ml
Vacuna antirrábica|Vacuna|intramuscular|liofilizado 0.5 ml;liofilizado 1 ml
Inmunoglobulina antitetánica|Inmunoglobulina|intramuscular|solución inyectable 250 UI
Adalimumab|Biológico anti-TNF|subcutánea|pluma 40 mg
Etanercept|Biológico anti-TNF|subcutánea|pluma 50 mg
Dupilumab|Biológico anti-IL-4/IL-13|subcutánea|jeringa 200 mg;jeringa 300 mg
Omalizumab|Biológico anti-IgE|subcutánea|jeringa 75 mg;jeringa 150 mg
Mepolizumab|Biológico anti-IL-5|subcutánea|pluma 100 mg
Tamoxifeno|Modulador selectivo de receptores de estrógeno|oral|tableta 20 mg
Anastrozol|Inhibidor de aromatasa|oral|tableta 1 mg
`;

export const MEDICAMENTOS = TEXTO.trim()
  .split("\n")
  .map((linea) => {
    const [nombre, grupo, via, presentaciones] = linea.split("|");
    return { nombre, grupo, via, presentaciones: presentaciones ? presentaciones.split(";") : [] };
  });

const norma = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const porNombre = new Map(MEDICAMENTOS.map((m) => [norma(m.nombre), m]));

export const buscarMedicamento = (nombre) => porNombre.get(norma(String(nombre ?? "").trim())) ?? null;

export const VIAS = ["oral", "sublingual", "intramuscular", "intravenosa", "subcutánea", "inhalada", "nasal", "oftálmica", "ótica", "cutánea", "transdérmica", "vaginal", "rectal", "bucal", "intradérmica", "subdérmica", "intrauterina"];
export const FRECUENCIAS = ["cada 4 horas", "cada 6 horas", "cada 8 horas", "cada 12 horas", "cada 24 horas", "dosis única", "una vez a la semana", "en la mañana", "en la noche", "antes de cada comida", "con los alimentos", "en caso de dolor o fiebre", "en caso necesario"];
export const DURACIONES = ["1 día", "3 días", "5 días", "7 días", "10 días", "14 días", "21 días", "30 días", "3 meses", "uso continuo", "hasta nueva indicación"];
