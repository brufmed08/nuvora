/*
 * Guías de práctica clínica por diagnóstico CIE-10. Son enlaces de consulta a la página donde cada organismo
 * publica su versión vigente, más búsquedas que siempre traen lo más reciente. No sustituyen el juicio clínico
 * ni hacen recomendaciones de dosis. Al abrir un enlace solo viaja el nombre del diagnóstico, nunca datos del paciente.
 */

const G = {
  gina: ["Estrategia GINA para asma (informe vigente)", "Global Initiative for Asthma", "https://ginasthma.org/reports/"],
  gold: ["Estrategia GOLD para EPOC (informe vigente)", "Global Initiative for Chronic Obstructive Lung Disease", "https://goldcopd.org/"],
  ats: ["Guías y declaraciones de la ATS", "American Thoracic Society", "https://www.thoracic.org/statements/"],
  ada: ["Standards of Care in Diabetes (edición anual)", "American Diabetes Association", "https://professional.diabetes.org/standards-of-care"],
  aace: ["Guías clínicas de endocrinología", "American Association of Clinical Endocrinology", "https://pro.aace.com/clinical-guidance"],
  ata: ["Guías de tiroides", "American Thyroid Association", "https://www.thyroid.org/professionals/ata-professional-guidelines/"],
  esc: ["Guías de práctica clínica de la ESC", "European Society of Cardiology", "https://www.escardio.org/Guidelines"],
  aha: ["Guías y declaraciones científicas AHA/ACC", "American Heart Association / American College of Cardiology", "https://professional.heart.org/en/guidelines-and-statements"],
  kdigo: ["Guías KDIGO de enfermedad renal", "Kidney Disease: Improving Global Outcomes", "https://kdigo.org/guidelines/"],
  idsa: ["Guías de práctica de enfermedades infecciosas", "Infectious Diseases Society of America", "https://www.idsociety.org/practice-guideline/practice-guidelines/"],
  oms: ["Directrices de la OMS", "Organización Mundial de la Salud", "https://www.who.int/publications/who-guidelines"],
  ops_dengue: ["Dengue: guías y recursos para el manejo clínico", "Organización Panamericana de la Salud", "https://www.paho.org/es/temas/dengue"],
  cdc_its: ["Guías de tratamiento de infecciones de transmisión sexual", "Centers for Disease Control and Prevention", "https://www.cdc.gov/std/treatment-guidelines/"],
  vih: ["Guías clínicas de VIH", "HIV Clinical Guidelines (NIH/HHS)", "https://clinicalinfo.hiv.gov/en/guidelines"],
  cdc_vacunas: ["Esquemas de vacunación vigentes", "Centers for Disease Control and Prevention", "https://www.cdc.gov/vaccines/hcp/imz-schedules/index.html"],
  acog: ["Guías clínicas de ginecología y obstetricia", "American College of Obstetricians and Gynecologists", "https://www.acog.org/clinical"],
  nccn: ["Guías de oncología por tipo de cáncer", "National Comprehensive Cancer Network", "https://www.nccn.org/guidelines/category_1"],
  esmo: ["Guías clínicas de oncología", "European Society for Medical Oncology", "https://www.esmo.org/guidelines"],
  apa: ["Guías de práctica clínica en psiquiatría", "American Psychiatric Association", "https://www.psychiatry.org/psychiatrists/practice/clinical-practice-guidelines"],
  acr: ["Guías de práctica clínica en reumatología", "American College of Rheumatology", "https://rheumatology.org/clinical-practice-guidelines"],
  aga: ["Guías clínicas de gastroenterología", "American Gastroenterological Association", "https://gastro.org/clinical-guidance/"],
  acg: ["Guías clínicas del ACG", "American College of Gastroenterology", "https://gi.org/guidelines/"],
  aasld: ["Guías de práctica en hepatología", "American Association for the Study of Liver Diseases", "https://www.aasld.org/practice-guidelines"],
  easl: ["Guías de práctica clínica en hepatología", "European Association for the Study of the Liver", "https://easl.eu/publications/clinical-practice-guidelines/"],
  aad: ["Guías clínicas de dermatología", "American Academy of Dermatology", "https://www.aad.org/member/clinical-quality/guidelines"],
  aan: ["Guías de práctica en neurología", "American Academy of Neurology", "https://www.aan.com/practice/guidelines"],
  aao: ["Preferred Practice Patterns de oftalmología", "American Academy of Ophthalmology", "https://www.aao.org/education/preferred-practice-pattern"],
  orl: ["Guías de práctica clínica en otorrinolaringología", "American Academy of Otolaryngology–Head and Neck Surgery", "https://www.entnet.org/quality-practice/quality-products/clinical-practice-guidelines/"],
  eau: ["Guías de urología", "European Association of Urology", "https://uroweb.org/guidelines"],
  aua: ["Guías de urología", "American Urological Association", "https://www.auanet.org/guidelines-and-quality/guidelines"],
  uspstf: ["Recomendaciones de prevención y tamizaje", "U.S. Preventive Services Task Force", "https://www.uspreventiveservicestaskforce.org/uspstf/recommendation-topics"],
};

// [desde, hasta, tema, término en inglés para buscar, guías]. Se compara la categoría de 3 caracteres.
// Van de lo específico a lo general: la primera regla que coincide da el tema y el término de búsqueda.
const REGLAS = [
  ["A00", "A09", "Infecciones intestinales", "acute gastroenteritis diarrhea", ["oms", "idsa"]],
  ["A15", "A19", "Tuberculosis", "tuberculosis", ["oms", "ats", "idsa"]],
  ["A50", "A64", "Infecciones de transmisión sexual", "sexually transmitted infections", ["cdc_its", "oms"]],
  ["A90", "A91", "Dengue", "dengue", ["ops_dengue", "oms"]],
  ["A97", "A97", "Dengue", "dengue", ["ops_dengue", "oms"]],
  ["B15", "B19", "Hepatitis viral", "viral hepatitis", ["aasld", "easl", "oms"]],
  ["B20", "B24", "VIH", "HIV", ["vih", "oms"]],
  ["B35", "B49", "Micosis", "fungal infection", ["idsa", "aad"]],
  ["A00", "B99", "Enfermedades infecciosas y parasitarias", "infectious disease", ["idsa", "oms"]],
  ["C00", "D48", "Neoplasias", "cancer", ["nccn", "esmo"]],
  ["D50", "D53", "Anemias nutricionales", "iron deficiency anemia", ["oms"]],
  ["D50", "D89", "Enfermedades de la sangre e inmunidad", "hematology", ["oms"]],
  ["E00", "E07", "Enfermedades de la tiroides", "thyroid", ["ata", "aace"]],
  ["E10", "E14", "Diabetes mellitus", "diabetes mellitus", ["ada", "aace", "kdigo"]],
  ["E40", "E46", "Desnutrición", "malnutrition", ["oms"]],
  ["E66", "E66", "Obesidad", "obesity", ["aace", "ada"]],
  ["E78", "E78", "Dislipidemias", "dyslipidemia", ["esc", "aha"]],
  ["E00", "E90", "Enfermedades endocrinas y metabólicas", "endocrinology", ["aace"]],
  ["F00", "F09", "Demencias y trastornos mentales orgánicos", "dementia", ["aan", "apa"]],
  ["F10", "F19", "Consumo de sustancias", "substance use disorder", ["apa", "oms"]],
  ["F20", "F29", "Esquizofrenia y psicosis", "schizophrenia", ["apa"]],
  ["F30", "F39", "Trastornos del ánimo", "depression bipolar disorder", ["apa"]],
  ["F40", "F48", "Ansiedad", "anxiety disorder", ["apa"]],
  ["F90", "F90", "TDAH", "attention deficit hyperactivity disorder", ["apa"]],
  ["F00", "F99", "Salud mental", "mental disorders", ["apa", "oms"]],
  ["G40", "G41", "Epilepsia", "epilepsy", ["aan"]],
  ["G43", "G44", "Migraña y cefaleas", "migraine", ["aan"]],
  ["G00", "G99", "Enfermedades del sistema nervioso", "neurology", ["aan"]],
  ["H00", "H59", "Ojo y anexos", "ophthalmology", ["aao"]],
  ["H60", "H95", "Oído", "otitis", ["orl"]],
  ["I10", "I15", "Hipertensión arterial", "hypertension", ["aha", "esc", "kdigo"]],
  ["I20", "I25", "Cardiopatía isquémica", "coronary artery disease", ["aha", "esc"]],
  ["I26", "I28", "Enfermedad pulmonar vascular", "pulmonary embolism", ["esc", "aha"]],
  ["I48", "I48", "Fibrilación auricular", "atrial fibrillation", ["esc", "aha"]],
  ["I50", "I50", "Insuficiencia cardiaca", "heart failure", ["esc", "aha"]],
  ["I60", "I69", "Enfermedad cerebrovascular", "stroke", ["aha", "aan"]],
  ["I80", "I82", "Trombosis venosa", "venous thromboembolism", ["esc", "aha"]],
  ["I00", "I99", "Enfermedades del sistema circulatorio", "cardiology", ["esc", "aha"]],
  ["J00", "J06", "Infecciones respiratorias altas", "pharyngitis sinusitis upper respiratory infection", ["idsa", "orl"]],
  ["J09", "J11", "Influenza", "influenza", ["idsa", "oms"]],
  ["J12", "J18", "Neumonía", "community acquired pneumonia", ["ats", "idsa"]],
  ["J20", "J22", "Infecciones respiratorias bajas agudas", "bronchiolitis acute bronchitis", ["ats"]],
  ["J30", "J31", "Rinitis", "allergic rhinitis", ["orl"]],
  ["J32", "J32", "Sinusitis crónica", "chronic rhinosinusitis", ["orl"]],
  ["J40", "J44", "EPOC", "chronic obstructive pulmonary disease", ["gold", "ats"]],
  ["J45", "J46", "Asma", "asthma", ["gina", "ats"]],
  ["J00", "J99", "Enfermedades del sistema respiratorio", "respiratory disease", ["ats"]],
  ["K20", "K23", "Esófago y reflujo", "gastroesophageal reflux disease", ["acg", "aga"]],
  ["K25", "K29", "Úlcera péptica y gastritis", "peptic ulcer Helicobacter pylori", ["acg", "aga"]],
  ["K35", "K38", "Apendicitis", "appendicitis", ["oms"]],
  ["K50", "K52", "Enfermedad inflamatoria intestinal", "inflammatory bowel disease", ["acg", "aga"]],
  ["K58", "K59", "Colon irritable y estreñimiento", "irritable bowel syndrome constipation", ["acg", "aga"]],
  ["K70", "K77", "Enfermedades del hígado", "liver disease", ["aasld", "easl"]],
  ["K80", "K87", "Vías biliares y páncreas", "gallstones pancreatitis", ["acg", "aga"]],
  ["K00", "K93", "Enfermedades del sistema digestivo", "gastroenterology", ["acg", "aga"]],
  ["L20", "L30", "Dermatitis y eccema", "atopic dermatitis", ["aad"]],
  ["L40", "L45", "Psoriasis", "psoriasis", ["aad"]],
  ["L70", "L70", "Acné", "acne", ["aad"]],
  ["L00", "L99", "Enfermedades de la piel", "dermatology", ["aad"]],
  ["M05", "M14", "Artritis reumatoide e inflamatoria", "rheumatoid arthritis", ["acr"]],
  ["M10", "M10", "Gota", "gout", ["acr"]],
  ["M15", "M19", "Artrosis", "osteoarthritis", ["acr"]],
  ["M32", "M35", "Lupus y conectivopatías", "systemic lupus erythematosus", ["acr"]],
  ["M54", "M54", "Dorsalgia y lumbalgia", "low back pain", ["acr"]],
  ["M80", "M81", "Osteoporosis", "osteoporosis", ["aace", "uspstf"]],
  ["M00", "M99", "Sistema osteomuscular", "musculoskeletal", ["acr"]],
  ["N17", "N19", "Insuficiencia renal", "chronic kidney disease", ["kdigo"]],
  ["N00", "N16", "Enfermedades glomerulares y tubulares", "glomerulonephritis", ["kdigo"]],
  ["N20", "N23", "Litiasis urinaria", "urolithiasis", ["eau", "aua"]],
  ["N30", "N30", "Cistitis", "urinary tract infection", ["eau", "idsa"]],
  ["N39", "N39", "Infección urinaria", "urinary tract infection", ["eau", "idsa"]],
  ["N40", "N42", "Próstata", "benign prostatic hyperplasia", ["eau", "aua"]],
  ["N70", "N77", "Enfermedad inflamatoria pélvica y vaginitis", "vaginitis pelvic inflammatory disease", ["cdc_its", "acog"]],
  ["N80", "N98", "Ginecología", "gynecology", ["acog"]],
  ["N00", "N99", "Sistema genitourinario", "urology nephrology", ["eau", "kdigo"]],
  ["O10", "O16", "Hipertensión en el embarazo", "preeclampsia", ["acog", "oms"]],
  ["O24", "O24", "Diabetes en el embarazo", "gestational diabetes", ["ada", "acog"]],
  ["O00", "O99", "Embarazo, parto y puerperio", "pregnancy", ["acog", "oms"]],
  ["P00", "P96", "Periodo perinatal", "neonatal", ["oms"]],
  ["Q00", "Q99", "Malformaciones congénitas", "congenital anomalies", ["oms"]],
  ["R50", "R50", "Fiebre", "fever", ["idsa", "oms"]],
  ["R00", "R99", "Síntomas y signos", "symptoms diagnosis", ["uspstf"]],
  ["S00", "T98", "Traumatismos y envenenamientos", "trauma injury", ["oms"]],
  ["U07", "U12", "COVID-19", "COVID-19", ["oms", "idsa"]],
  ["V01", "Y98", "Causas externas", "injury prevention", ["oms"]],
  ["Z00", "Z13", "Revisión y tamizaje", "preventive screening", ["uspstf"]],
  ["Z20", "Z29", "Vacunación y prevención de infecciones", "immunization", ["cdc_vacunas", "oms"]],
  ["Z30", "Z39", "Planificación familiar y control prenatal", "contraception prenatal care", ["acog", "oms"]],
  ["Z00", "Z99", "Factores que influyen en el estado de salud", "preventive care", ["uspstf"]],
];

const categoria = (codigo) => String(codigo ?? "").replace(/\./g, "").toUpperCase().slice(0, 3);

function regla(codigo) {
  const c = categoria(codigo);
  return REGLAS.find(([desde, hasta]) => c >= desde && c <= hasta) ?? null;
}

/** Guías para una lista de diagnósticos [{c, d}]: devuelve una entrada por diagnóstico, sin repetir organismos. */
export function guiasPara(diagnosticos = []) {
  return diagnosticos.map(({ c, d }) => {
    const r = regla(c);
    const tema = r?.[2] ?? "Diagnóstico";
    const ingles = r?.[3] ?? d;
    const fijas = (r?.[4] ?? ["oms"]).map((id) => {
      const [titulo, organismo, url] = G[id];
      return { titulo, organismo, url };
    });
    const busquedas = [
      {
        titulo: `GPC de México: ${d}`,
        organismo: "Catálogo Maestro de Guías de Práctica Clínica (CENETEC / IMSS)",
        url: `https://www.google.com/search?q=${encodeURIComponent(`"Guía de Práctica Clínica" ${d} CENETEC OR IMSS`)}`,
      },
      {
        titulo: `Guías publicadas en los últimos 5 años: ${ingles}`,
        organismo: "PubMed (NIH), filtrado a guías de práctica clínica",
        url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(ingles)}&filter=pubt.guideline&filter=pubt.practiceguideline&filter=datesearch.y_5&sort=date`,
      },
      {
        titulo: `Guías NICE: ${ingles}`,
        organismo: "National Institute for Health and Care Excellence",
        url: `https://www.nice.org.uk/search?q=${encodeURIComponent(ingles)}`,
      },
    ];
    return { codigo: c, descripcion: d, tema, guias: [...fijas, ...busquedas] };
  });
}
