// Genera public/js/datos/cie10.js: el catálogo CIE-10 en español, servido desde nuestro dominio.
// Fuente: paquete npm "cie10" 0.0.2 (MIT). Se le agregan los códigos que la OMS publicó después
// (COVID-19, dengue 2019, mpox) y se restituyen los acentos más frecuentes, que la fuente no trae.
// Se corre con: npm run construir:cie10
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const fuente = JSON.parse(readFileSync("node_modules/cie10/cie10-obj.json", "utf8"));

// Códigos agregados o renombrados por la OMS después de 2013.
const ACTUALIZACIONES = {
  A97: "Dengue",
  A970: "Dengue sin signos de alarma",
  A971: "Dengue con signos de alarma",
  A972: "Dengue grave",
  A979: "Dengue, no especificado",
  B04: "Viruela símica (mpox)",
  U07: "Uso de emergencia de la OMS",
  U071: "COVID-19, virus identificado",
  U072: "COVID-19, virus no identificado",
  U08: "Historia personal de COVID-19",
  U089: "Historia personal de COVID-19, no especificada",
  U09: "Afección posterior a COVID-19",
  U099: "Afección posterior a COVID-19, no especificada (COVID prolongado)",
  U10: "Síndrome inflamatorio multisistémico asociado a COVID-19",
  U109: "Síndrome inflamatorio multisistémico asociado a COVID-19, no especificado",
  U11: "Necesidad de vacunación contra COVID-19",
  U119: "Necesidad de vacunación contra COVID-19, no especificada",
  U12: "Vacunas contra COVID-19 que causan efectos adversos en su uso terapéutico",
  U129: "Vacunas contra COVID-19 que causan efectos adversos en su uso terapéutico, no especificadas",
};

// Palabras frecuentes sin acento en la fuente. Solo se cambian palabras completas.
const ACENTOS = {
  colera: "cólera", especifico: "específico", especifica: "específica", especificos: "específicos", especificas: "específicas",
  cronico: "crónico", cronica: "crónica", cronicos: "crónicos", cronicas: "crónicas", medico: "médico", medica: "médica",
  medicos: "médicos", medicas: "médicas", musculo: "músculo", musculos: "músculos", organo: "órgano", organos: "órganos",
  unico: "único", unica: "única", via: "vía", vias: "vías", nino: "niño", ninos: "niños", nina: "niña", rinon: "riñón",
  rinones: "riñones", higado: "hígado", estomago: "estómago", pancreas: "páncreas", torax: "tórax", toracico: "torácico",
  toracica: "torácica", abdomen: "abdomen", pelvico: "pélvico", pelvica: "pélvica", oseo: "óseo", osea: "ósea",
  articulacion: "articulación", cardiaco: "cardiaco", cardiaca: "cardiaca", arteria: "arteria", vascular: "vascular",
  periodo: "periodo", genito: "génito", genitourinario: "genitourinario", traumatico: "traumático", traumatica: "traumática",
  psicotico: "psicótico", psicotica: "psicótica", psicoticos: "psicóticos", sindrome: "síndrome", sindromes: "síndromes",
  diagnostico: "diagnóstico", diagnostica: "diagnóstica", quirurgico: "quirúrgico", quirurgica: "quirúrgica", tecnica: "técnica",
  atipico: "atípico", atipica: "atípica", maligno: "maligno", benigno: "benigno", linfatico: "linfático", linfatica: "linfática",
  linfaticos: "linfáticos", bacteriana: "bacteriana", viricas: "víricas", virica: "vírica", virico: "vírico", acido: "ácido",
  anomalia: "anomalía", anomalias: "anomalías", cardiopatia: "cardiopatía", miocardiopatia: "miocardiopatía", neuropatia: "neuropatía",
  nefropatia: "nefropatía", retinopatia: "retinopatía", encefalopatia: "encefalopatía", miopatia: "miopatía", artropatia: "artropatía",
  artropatias: "artropatías", hemorragia: "hemorragia", leucemia: "leucemia", anemia: "anemia", hipoxia: "hipoxia",
  intestino: "intestino", oido: "oído", oidos: "oídos", oftalmico: "oftálmico", optico: "óptico", optica: "óptica", cornea: "córnea",
  utero: "útero", ovarico: "ovárico", ovarica: "ovárica", feto: "feto", fetal: "fetal", embarazo: "embarazo", sifilis: "sífilis",
  pubico: "púbico", celulas: "células", celula: "célula", sistemico: "sistémico", sistemica: "sistémica", metabolico: "metabólico",
  metabolica: "metabólica", metabolicos: "metabólicos", termino: "término", mas: "más", tambien: "también", despues: "después",
  ademas: "además", region: "región", regiones: "regiones", lesion: "lesión", hipertension: "hipertensión", hipotension: "hipotensión",
  depresion: "depresión", agresion: "agresión", compresion: "compresión", obstruccion: "obstrucción", infeccion: "infección",
  infecciones: "infecciones", mencion: "mención", complicacion: "complicación", presentacion: "presentación", intoxicacion: "intoxicación",
  inflamacion: "inflamación", malformacion: "malformación", luxacion: "luxación", fractura: "fractura", contusion: "contusión",
  cirugia: "cirugía", hemodialisis: "hemodiálisis", dialisis: "diálisis", vesicula: "vesícula", biliar: "biliar", bilis: "bilis",
  tiroides: "tiroides", hipofisis: "hipófisis", glandula: "glándula", glandulas: "glándulas", cancer: "cáncer", tumor: "tumor",
  craneo: "cráneo", craneal: "craneal", cerebro: "cerebro", medula: "médula", espinal: "espinal", columna: "columna", vertebra: "vértebra",
  vertebras: "vértebras", lumbar: "lumbar", cervical: "cervical", rodilla: "rodilla", tobillo: "tobillo", codo: "codo", muneca: "muñeca", pulmon: "pulmón", pulmones: "pulmones", bronquio: "bronquio", tuberculosis: "tuberculosis", neumonia: "neumonía",
  bronquiolitis: "bronquiolitis", amigdalitis: "amigdalitis", faringitis: "faringitis", otitis: "otitis", sinusitis: "sinusitis",
  dermatitis: "dermatitis", ulcera: "úlcera", ulceras: "úlceras", hernia: "hernia", diafragmatica: "diafragmática", genetico: "genético",
  genetica: "genética", congenito: "congénito", congenita: "congénita", congenitos: "congénitos", congenitas: "congénitas",
  hereditario: "hereditario", autoinmune: "autoinmune", alergica: "alérgica", alergico: "alérgico", anafilactico: "anafiláctico",
  epilepsia: "epilepsia", jaqueca: "jaqueca", paralisis: "parálisis", cerebral: "cerebral", isquemico: "isquémico", isquemica: "isquémica",
  embolia: "embolia", trombosis: "trombosis", aorta: "aorta", aortico: "aórtico", aortica: "aórtica", valvula: "válvula", mitral: "mitral",
  pericardio: "pericardio", endocardio: "endocardio", sangre: "sangre", hematico: "hemático", organico: "orgánico", organica: "orgánica",
  alcohol: "alcohol", psicoactivas: "psicoactivas", esquizofrenia: "esquizofrenia", bipolar: "bipolar", ansiedad: "ansiedad",
  fobia: "fobia", fobica: "fóbica", obsesivo: "obsesivo", sueno: "sueño", automovil: "automóvil", vehiculo: "vehículo", vehiculos: "vehículos",
  motocicleta: "motocicleta", peaton: "peatón", trafico: "tráfico", transito: "tránsito", electrico: "eléctrico", electrica: "eléctrica",
  quimico: "químico", quimica: "química", quimicos: "químicos", termico: "térmico", farmaco: "fármaco", farmacos: "fármacos",
  biologicas: "biológicas", biologicos: "biológicos", examen: "examen", busqueda: "búsqueda", atencion: "atención", rehabilitacion: "rehabilitación",
  vacunacion: "vacunación", inmunizacion: "inmunización", prevencion: "prevención", observacion: "observación", evaluacion: "evaluación",
  exploracion: "exploración", consulta: "consulta", situacion: "situación", poblacion: "población", educacion: "educación",
  ocupacion: "ocupación", alimentacion: "alimentación", nutricion: "nutrición", desnutricion: "desnutrición", deshidratacion: "deshidratación",
  proteinas: "proteínas", proteina: "proteína", calorias: "calorías", vitamina: "vitamina", deficit: "déficit", hipoglucemia: "hipoglucemia",
  cetoacidosis: "cetoacidosis", oftalmologico: "oftalmológico", neurologico: "neurológico", neurologica: "neurológica", neurologicas: "neurológicas",
  neurologicos: "neurológicos", periferico: "periférico", periferica: "periférica", perifericos: "periféricos", renales: "renales",
  circulatorio: "circulatorio", circulatorias: "circulatorias", multiples: "múltiples", multiple: "múltiple", rapido: "rápido", rapida: "rápida",
  agudo: "agudo", aguda: "aguda", subagudo: "subagudo", grave: "grave", leve: "leve", moderado: "moderado", dia: "día", dias: "días",
  huesped: "huésped", parasitos: "parásitos", parasito: "parásito", parasitaria: "parasitaria", micosis: "micosis",
  helmintiasis: "helmintiasis", amebiasis: "amebiasis", diarrea: "diarrea", gastroenteritis: "gastroenteritis", colitis: "colitis",
  hepatitis: "hepatitis", cirrosis: "cirrosis", pancreatitis: "pancreatitis", apendicitis: "apendicitis", peritonitis: "peritonitis",
  ileo: "íleo", esofago: "esófago", duodeno: "duodeno", recto: "recto", hemorroides: "hemorroides", fisura: "fisura",
  absceso: "absceso", celulitis: "celulitis", impetigo: "impétigo", urticaria: "urticaria", eritema: "eritema", psoriasis: "psoriasis",
  acne: "acné", alopecia: "alopecia", ictericia: "ictericia", hiperbilirrubinemia: "hiperbilirrubinemia", prematuro: "prematuro",
  recien: "recién", nacido: "nacido", neonatal: "neonatal", perinatal: "perinatal", puerperio: "puerperio", parto: "parto",
  cesarea: "cesárea", aborto: "aborto", placenta: "placenta", ectopico: "ectópico", ectopica: "ectópica", gestacion: "gestación",
  diabetes: "diabetes", obesidad: "obesidad", tiroiditis: "tiroiditis", hipotiroidismo: "hipotiroidismo", hipertiroidismo: "hipertiroidismo",
  insuficiencia: "insuficiencia", nefritico: "nefrítico", nefrotico: "nefrótico", urinaria: "urinaria", urinario: "urinario", vejiga: "vejiga",
  prostata: "próstata", prostatica: "prostática", testiculo: "testículo", mama: "mama", vagina: "vagina", vulva: "vulva",
  menstruacion: "menstruación", menopausia: "menopausia", climaterio: "climaterio", esterilidad: "esterilidad", infertilidad: "infertilidad",
  cristalino: "cristalino", catarata: "catarata", glaucoma: "glaucoma", conjuntivitis: "conjuntivitis", parpado: "párpado", parpados: "párpados",
  lagrimal: "lagrimal", retina: "retina", estrabismo: "estrabismo", ceguera: "ceguera", hipoacusia: "hipoacusia", sordera: "sordera",
  vertigo: "vértigo", mastoiditis: "mastoiditis", timpano: "tímpano", nariz: "nariz", laringe: "laringe", traquea: "tráquea",
  asma: "asma", bronquitis: "bronquitis", enfisema: "enfisema", rinitis: "rinitis", influenza: "influenza", gripe: "gripe",
  epistaxis: "epistaxis", tos: "tos", disnea: "disnea", fiebre: "fiebre", cefalea: "cefalea", dolor: "dolor", sincope: "síncope",
  convulsiones: "convulsiones", sintoma: "síntoma", sintomas: "síntomas", signo: "signo", hallazgo: "hallazgo", anormal: "anormal",
  anormales: "anormales", analisis: "análisis", radiologico: "radiológico", radiologicos: "radiológicos", envenenamiento: "envenenamiento",
  mordedura: "mordedura", picadura: "picadura", quemadura: "quemadura", quemaduras: "quemaduras", corrosion: "corrosión",
  congelamiento: "congelamiento", ahogamiento: "ahogamiento", asfixia: "asfixia", caida: "caída", caidas: "caídas", suicidio: "suicidio",
  autoinfligida: "autoinfligida", autoinfligido: "autoinfligido", homicidio: "homicidio", intencion: "intención", indeterminada: "indeterminada",
  tipico: "típico", tipica: "típica", clasico: "clásico", clasica: "clásica", basico: "básico", basica: "básica", fisico: "físico", fisica: "física",
  fisicos: "físicos", psicologico: "psicológico", psicologica: "psicológica", psicologicos: "psicológicos", social: "social", economico: "económico",
  economica: "económica", economicas: "económicas", vivienda: "vivienda", empleo: "empleo", desempleo: "desempleo", familia: "familia",
  inespecifico: "inespecífico", inespecifica: "inespecífica", inespecificos: "inespecíficos", hemolitica: "hemolítica", hemolitico: "hemolítico",
  aplasica: "aplásica", trombocitopenia: "trombocitopenia", purpura: "púrpura", hemofilia: "hemofilia", inmunodeficiencia: "inmunodeficiencia",
  humana: "humana", virus: "virus", vih: "VIH", sida: "SIDA", bacilo: "bacilo", estafilococo: "estafilococo", estreptococo: "estreptococo",
  estreptococos: "estreptococos", neumococo: "neumococo", hongos: "hongos", candidiasis: "candidiasis", herpes: "herpes", varicela: "varicela",
  sarampion: "sarampión", rubeola: "rubéola", parotiditis: "parotiditis", tetanos: "tétanos", difteria: "difteria",
  poliomielitis: "poliomielitis", rabia: "rabia", paludismo: "paludismo", leishmaniasis: "leishmaniasis", chagas: "Chagas",
  tripanosomiasis: "tripanosomiasis", toxoplasmosis: "toxoplasmosis", brucelosis: "brucelosis", leptospirosis: "leptospirosis",
  rickettsiosis: "rickettsiosis", lepra: "lepra", meningitis: "meningitis", encefalitis: "encefalitis",
};

const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function corregir(texto) {
  let t = texto.replace(/\b([a-záéíóúñü]+)\b/gi, (palabra) => {
    const minuscula = palabra.toLowerCase();
    let nuevo = ACENTOS[minuscula];
    if (!nuevo) {
      // -cion y -sion al final de palabra llevan acento en español.
      if (/[^aeiou]cion$/.test(minuscula) || /[aeiou]cion$/.test(minuscula)) nuevo = minuscula.replace(/cion$/, "ción");
      else if (/sion$/.test(minuscula) && minuscula.length > 5) nuevo = minuscula.replace(/sion$/, "sión");
      else if (/xion$/.test(minuscula)) nuevo = minuscula.replace(/xion$/, "xión");
    }
    if (!nuevo || nuevo === minuscula) return palabra;
    return palabra[0] === palabra[0].toUpperCase() && palabra[0] !== palabra[0].toLowerCase() ? mayuscula(nuevo) : nuevo;
  });
  return mayuscula(t.trim());
}

const todos = { ...fuente, ...ACTUALIZACIONES };
const codigos = Object.keys(todos).sort();
const lineas = codigos.map((c) => `${c}\t${ACTUALIZACIONES[c] ?? corregir(todos[c])}`);

mkdirSync("public/js/datos", { recursive: true });
writeFileSync(
  "public/js/datos/cie10.js",
  `/* Catálogo CIE-10 (OMS) en español. Generado por scripts/construir-cie10.mjs a partir del paquete "cie10" 0.0.2 (MIT, Jonathan Brumley), con actualizaciones de la OMS. No editar a mano. */\n` +
    `export default ${JSON.stringify(lineas.join("\n"))};\n`,
);
console.log(`cie10.js: ${codigos.length} códigos, ${(readFileSync("public/js/datos/cie10.js").length / 1024).toFixed(0)} KB`);
