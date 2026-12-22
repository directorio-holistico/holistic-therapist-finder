// Introductory text of each therapy, written by the site and reviewed by the owner before publishing (decision 21/12/2026).
// INFORMATIVE tone: what the practice is. Never promises cures, results or treatment of illnesses (see the moderation criteria).
// Key = slug of the short name (or of the full name). A therapy without text shows only the generic sentence of the page.
// Texto de introducción de cada terapia, escrito por el sitio y revisado por el titular antes de publicar (decisión 21/12/2026).
// Tono INFORMATIVO: qué es la práctica. Nunca promete curas, resultados ni tratamiento de enfermedades (ver los criterios de moderación).
// Clave = slug del nombre corto (o del nombre completo). Una terapia sin texto muestra solo la frase genérica de la página.

import { slugify } from "@/lib/slug";

export const THERAPY_INTROS: Readonly<Record<string, string>> = {
  "acupuntura": "Técnica de la medicina tradicional china en la que se insertan agujas muy finas en la piel, en puntos determinados del cuerpo. Se usa desde hace más de 2.500 años. Es complementaria: no reemplaza la atención médica, y conviene consultar a un profesional con formación que use agujas descartables.",
  "aromaterapia": "Uso de aceites esenciales aromáticos, por inhalación o aplicados en masajes, con fines de relajación y bienestar. Es complementaria y no reemplaza la atención médica. Si tenés alguna condición de salud, consultá antes a tu médico.",
  "astrologia": "Interpretación simbólica de la posición de los astros, usada como herramienta de reflexión personal. No es una práctica médica ni permite anticipar hechos con certeza.",
  "barras-de-access": "Técnica de Access Consciousness, creada por Gary Douglas en 1990, que consiste en tocar suavemente 32 puntos de la cabeza llamados «las Barras». Una sesión suele durar entre 60 y 90 minutos. Es una práctica de bienestar personal y no reemplaza la atención médica.",
  "biodecodificacion": "Propuesta de acompañamiento, difundida entre otros por Christian Flèche, que explora la relación entre las emociones, la historia personal y lo que le sucede a una persona. No cuenta con respaldo científico como tratamiento y no reemplaza la atención médica.",
  "bioneuroemocion": "Método de acompañamiento creado por Enric Corbera, invita a revisar emociones y vivencias ligadas a un malestar, a través de preguntas y ejercicios guiados. Es complementaria; no reemplaza la atención médica.",
  "biorretroalimentacion": "Técnica en la que, con ayuda de sensores, la persona recibe información en tiempo real sobre funciones de su cuerpo, como la tensión muscular o el ritmo cardíaco, para aprender a regularlas de forma voluntaria. Es un entrenamiento y no reemplaza la atención médica.",
  "ceremonia-de-cacao": "Encuentro ritual en el que se comparte cacao ceremonial, acompañado por música, respiración, meditación o palabra, guiado por un facilitador. Si tenés una condición de salud o tomás medicación, consultá antes a tu médico.",
  "coaching-deportivo": "Acompañamiento a deportistas para trabajar objetivos, hábitos y manejo de la presión. No reemplaza el entrenamiento ni la atención médica o psicológica.",
  "coaching-transpersonal": "Acompañamiento para clarificar objetivos personales integrando también la dimensión espiritual y el sentido de la vida. No reemplaza la atención psicológica.",
  "constelaciones": "Método desarrollado por el psicoterapeuta alemán Bert Hellinger (1925-2019), en el que se representan los vínculos de una familia u otro sistema, con personas o figuras, para observar las relaciones y el lugar de cada integrante. Se ofrece en grupo o en sesión individual. La investigación sobre su eficacia es limitada; no reemplaza la atención psicológica ni médica.",
  "counseling": "Espacio de conversación con un profesional formado, para hablar de lo que se siente, pensar las propias decisiones y hacer cambios en la vida. No reemplaza la atención psicológica ni psiquiátrica.",
  "euritmia": "Arte del movimiento creado por Rudolf Steiner junto a Marie von Sivers a comienzos del siglo XX, dentro de la antroposofía, que expresa con gestos y desplazamientos el habla y la música. Se practica en ámbitos artísticos y educativos.",
  "fitoterapia": "Uso de plantas medicinales, en infusiones, extractos u otras preparaciones. Es complementaria y no reemplaza la atención médica: consultá a un profesional de la salud antes de usarlas, sobre todo si tomás medicación.",
  "flores-de-bach": "Sistema de 38 remedios florales diluidos, descubiertos por el médico británico Edward Bach en las décadas de 1920 y 1930, que se usan como apoyo en el trabajo con estados emocionales. No hay evidencia científica sólida de su eficacia; no reemplaza la atención médica ni psicológica.",
  "focusing": "Método de escucha interna desarrollado por el filósofo y psicólogo Eugene Gendlin, que enseña a prestar atención a las sensaciones del cuerpo para ponerles palabras y comprender cómo se vive una situación. Se aprende de forma guiada y no reemplaza la atención psicológica.",
  "gemoterapia": "Uso de piedras y cristales con fines de relajación y bienestar personal. Es una práctica complementaria y no reemplaza la atención médica.",
  "hipnoterapia": "Acompañamiento en el que se guía a la persona hacia un estado de relajación y atención focalizada para trabajar objetivos personales. Debe ofrecerla un profesional con formación; no reemplaza la atención médica ni psicológica.",
  "homeopatia": "Sistema desarrollado en Alemania hace más de 200 años, basado en la idea de que lo similar actúa sobre lo similar y en el uso de preparados muy diluidos. Los organismos de salud señalan que hay poca evidencia de que sea eficaz para alguna condición específica; no reemplaza la atención médica.",
  "lec": "Propuesta de formación y acompañamiento para desarrollar el liderazgo a partir del trabajo con las propias emociones, dirigida a personas y equipos.",
  "limpieza-energetica": "Práctica ritual que propone «limpiar» personas o espacios de cargas sutiles, con elementos como humo, sonido o agua. Es una práctica de bienestar personal, no médica.",
  "lnt": "Método de acompañamiento cuántico creado por Schwiderski, que se enseña y se aplica en sesiones guiadas o a distancia. Es complementaria; no reemplaza la atención médica.",
  "masajes": "Masajes manuales orientados a la relajación y al alivio de la tensión muscular. Cada sesión se adapta a lo que la persona necesita. Si tenés una condición de salud, consultá antes a tu médico.",
  "mesas-radionicas": "Tableros con símbolos y gráficos que se usan junto con un péndulo para consultas energéticas, dentro de la radiestesia. Es una práctica de exploración personal, no médica.",
  "mindfulness": "Prácticas de atención plena: se entrena la capacidad de sostener la atención en el momento presente, sin juzgar, con ejercicios de respiración, observación y quietud. Se puede aprender en forma individual o grupal. No reemplaza la atención médica ni psicológica.",
  "pendulo-hebreo": "Método de radiestesia que usa un péndulo y un cuadro de letras hebreas para realizar consultas. Es una práctica de exploración personal, no médica.",
  "procesos-sociales": "Acompañamiento a grupos y comunidades para dialogar, acordar y organizarse, mediante dinámicas guiadas.",
  "psicoanalisis": "Práctica clínica fundada por Sigmund Freud, basada en la palabra y la asociación libre. Debe estar a cargo de profesionales con formación específica: conviene consultar la formación y la matrícula de quien la ofrece.",
  "qi-gong": "Práctica desarrollada en China hace miles de años, como parte de la medicina tradicional china, que combina movimientos, postura, respiración y atención. El tai chi es una de sus formas. No reemplaza la atención médica.",
  "radiestesia": "Uso de péndulos, varillas u otros instrumentos para consultar «información sutil» de personas, objetos o espacios. Es una práctica de exploración personal, no un método médico.",
  "reflexologia": "Técnica de masaje sobre puntos de los pies, las manos u otras zonas, basada en la idea de que cada zona se corresponde con una parte del cuerpo. Es complementaria y no reemplaza la atención médica.",
  "registros-akashicos": "Práctica espiritual que propone consultar un supuesto «archivo» de la historia del alma para reflexionar sobre preguntas personales. Es una experiencia de orientación personal, no una práctica médica.",
  "regresion": "Propuesta de exploración guiada de recuerdos o vivencias, incluso de supuestas vidas pasadas, a través de la relajación y la imaginación. No es una práctica médica ni psicológica validada como tratamiento.",
  "reiki": "Práctica de origen japonés en la que quien la ofrece apoya las manos sobre el cuerpo de la persona, o las mantiene cerca, con la intención de canalizar energía. Se recibe vestido, sentado o recostado. Los organismos de salud señalan que no hay evidencia científica de que esa energía exista ni de que sea eficaz para un fin de salud; no reemplaza la atención médica.",
  "reimpronta-del-origen": "Método de acompañamiento que propone revisar vivencias tempranas y del origen de la persona, mediante trabajo guiado. Es complementaria; no reemplaza la atención psicológica.",
  "retiros-y-viajes": "Experiencias de encuentro con la naturaleza y con uno mismo, con actividades como meditación, caminatas o talleres, organizadas por terapeutas.",
  "rito-del-utero": "Encuentro de mujeres de carácter simbólico y ritual, para compartir y reflexionar sobre el ciclo, la feminidad y la experiencia corporal. No es un tratamiento médico.",
  "tai-chi": "Práctica de origen chino, surgida como arte marcial, de movimientos lentos y suaves, posturas, atención y respiración controlada. Hoy se enseña con foco en el bienestar. No reemplaza la atención médica.",
  "tarot": "Lectura simbólica de cartas, usada como herramienta de reflexión personal. No predice con certeza ni sustituye el consejo médico, legal o financiero.",
  "terapia-cuantica": "Propuesta que combina relajación, visualización y trabajo de la atención, a partir de la idea de que el estado interno influye en el bienestar. No es una práctica médica ni está validada científicamente como tratamiento.",
  "terapia-vibracional": "Uso del sonido y la vibración (cuencos, diapasones, voz) para la relajación y el bienestar. Es complementaria y no reemplaza la atención médica.",
  "thetahealing": "Técnica de meditación creada por Vianna Stibal en 1995, que combina la meditación con el trabajo sobre creencias y se aprende en seminarios. Es una práctica de bienestar personal sin respaldo científico y no reemplaza la atención médica.",
  "tre": "Serie de ejercicios desarrollados por David Berceli que provocan un temblor muscular suave, con la idea de soltar tensión y estrés del cuerpo. Se aprende con un proveedor certificado. No reemplaza la atención médica ni psicológica.",
  "yoga": "Disciplina de origen indio que, tal como se practica hoy en Occidente, combina posturas (asanas), técnicas de respiración (pranayama) y meditación. Las clases se adaptan al nivel de cada persona. Como en toda actividad física, conviene consultar al médico si hay una condición de salud.",
};

export function therapyIntro(therapy: { name: string; short: string }): string | null {
  const candidates = [slugify(therapy.short), slugify(therapy.name), slugify(therapy.name.split(" / ")[0] ?? therapy.name)];
  for (const key of candidates) {
    const text = THERAPY_INTROS[key];
    if (text) return text;
  }
  return null;
}
