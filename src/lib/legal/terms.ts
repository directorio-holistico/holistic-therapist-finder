import { MAX_THERAPIES_PER_PROFILE, RATES_VALIDITY_MONTHS, REVIEW_BUSINESS_DAYS } from "./facts";
import type { LegalDocument } from "./types";

export const TERMS: LegalDocument = {
  code: "terms",
  slug: "terminos",
  title: "Términos y condiciones de uso",
  summary: "Cómo funciona Faro Holístico, qué es y qué no es, y las reglas para terapeutas y visitantes.",
  sections: [
    {
      id: "que-es",
      title: "1. Qué es Faro Holístico",
      blocks: [
        { type: "p", text: "Faro Holístico es un directorio gratuito de terapeutas holísticos. Una persona elige una terapia y una zona, ve los terapeutas que la ofrecen y puede ver sus datos de contacto para comunicarse con ellos." },
        { type: "p", text: "El sitio solo crea esa conexión. No da turnos, no cobra, no guarda historias clínicas, no ofrece chat y no publica reseñas ni puntajes de pacientes." },
      ],
    },
    {
      id: "quienes",
      title: "2. Quiénes lo usan",
      blocks: [
        { type: "ul", items: [
          "Visitantes: buscan terapeutas sin crear cuenta y sin dar su nombre ni su mail.",
          "Terapeutas: crean una cuenta con su mail, completan un perfil y, una vez aprobado, aparecen en las búsquedas.",
        ] },
        { type: "p", text: "Para crear una cuenta hay que ser mayor de edad." },
      ],
    },
    {
      id: "que-no-es",
      title: "3. Lo que el sitio no es",
      blocks: [
        { type: "ul", items: [
          "No presta servicios de salud ni de terapia: los presta cada terapeuta, por su cuenta y bajo su responsabilidad.",
          "No da consejo médico ni recomienda una terapia en particular. No garantiza resultados.",
          "No verifica títulos, formación ni habilitaciones de los terapeutas. Que un perfil esté publicado significa que cumplió las reglas de contenido de estos términos, no que el sitio avale a la persona o a su práctica.",
          "Las terapias del directorio no son medicina ni tratamientos médicos: son complementarias y no reemplazan la atención médica ni psicológica. Ante una enfermedad o un malestar, consultá a un profesional de la salud habilitado.",
        ] },
      ],
    },
    {
      id: "cuenta",
      title: "4. La cuenta del terapeuta",
      blocks: [
        { type: "ul", items: [
          "Se accede con un enlace de un solo uso enviado al mail, que debe ser tuyo y estar verificado.",
          "Cada persona tiene una sola ficha. No compartas tu acceso con otras personas.",
          "Los datos que cargues deben ser verdaderos y mantenerse al día.",
          "Algunas terapias del directorio, como el psicoanálisis, están ligadas a profesiones reguladas en ciertos países. Si la ley de tu lugar exige un título, una matrícula o una habilitación para ejercer lo que publicás, sos responsable de tenerlos y mantenerlos vigentes. El sitio no los verifica.",
        ] },
      ],
    },
    {
      id: "perfil",
      title: "5. El perfil y su revisión",
      blocks: [
        { type: "p", text: "Ningún perfil es público sin aprobación previa. Revisamos el alta y cada cambio antes de publicarlo; los cambios de contacto también pasan por revisión." },
        { type: "p", text: "Un perfil aprobado es una página pública del sitio: cualquier persona puede verlo y los buscadores (como Google o Bing) pueden encontrarlo y mostrarlo en sus resultados. Qué datos se muestran está detallado en la política de privacidad." },
        { type: "p", text: `Los plazos objetivo de revisión son de ${REVIEW_BUSINESS_DAYS.firstSubmission} días hábiles para un alta, ${REVIEW_BUSINESS_DAYS.change} para un cambio y ${REVIEW_BUSINESS_DAYS.priority} para una revisión prioritaria. Son objetivos, no una garantía.` },
        { type: "p", text: "Podemos rechazar un perfil, pausarlo o suspenderlo, siempre con un motivo registrado. Un perfil puede mostrar hasta " + MAX_THERAPIES_PER_PROFILE + " terapias." },
      ],
    },
    {
      id: "prohibido",
      title: "6. Contenido que no se acepta",
      blocks: [
        { type: "ul", items: [
          "Promesas de cura o de resultados, y afirmaciones de que se trata, se previene o se cura una enfermedad.",
          "Pedir o sugerir que se abandone o se evite un tratamiento médico.",
          "Datos de pacientes o de otras personas sin su autorización, o cualquier dato de salud de terceros.",
          "Contenido ilícito, discriminatorio, engañoso o que suplante a otra persona; publicidad ajena al servicio ofrecido; correo no deseado.",
          "Fotos de las que no tengas derecho de uso.",
          "Presentarte con un título, una matrícula o una habilitación que no tenés.",
        ] },
        { type: "p", text: "Los textos libres del perfil (la frase de presentación, \"Sobre mí\" y la descripción de cada terapia) no pueden incluir enlaces, mails, @usuarios ni teléfonos: para eso están los campos de contacto. Tampoco pueden prometer curas ni hablar de enfermedades. Se revisan junto con el perfil." },
        { type: "p", text: "El enlace a tu página web, si lo cargás, se revisa junto con el perfil y debe cumplir las mismas reglas." },
      ],
    },
    {
      id: "precios",
      title: "7. Precios",
      blocks: [
        { type: "p", text: `Cargar tarifas es opcional. Se muestran como un valor \"desde\" por terapia, con la fecha en que el terapeuta las confirmó. Se consideran al día durante ${RATES_VALIDITY_MONTHS} meses desde esa fecha; pasado ese plazo se siguen mostrando con la fecha y un aviso de que pueden haber cambiado.` },
        { type: "p", text: "El precio final y las condiciones se acuerdan directamente entre el terapeuta y la persona. El sitio no cobra ni intermedia pagos." },
      ],
    },
    {
      id: "contacto",
      title: "8. Contacto y uso responsable",
      blocks: [
        { type: "p", text: "El teléfono y el mail de un terapeuta se muestran solo cuando el visitante lo pide con el botón correspondiente, y solo para comunicarse por una terapia. Está prohibido juntar datos de contacto de forma masiva o automática, usarlos para enviar publicidad o venderlos." },
        { type: "p", text: "Para evitar abusos hay límites de uso y verificaciones anti-bots; si se superan, el sitio puede dejar de mostrar contactos por un tiempo." },
      ],
    },
    {
      id: "gratuidad",
      title: "9. Gratuidad y cambios futuros",
      blocks: [
        { type: "p", text: "Hoy el sitio es gratuito para visitantes y terapeutas. Si en el futuro se ofrecen servicios opcionales, se informará con anticipación y no se cobrará nada sin aceptación expresa." },
      ],
    },
    {
      id: "denuncias-baja",
      title: "10. Denuncias y baja",
      blocks: [
        { type: "p", text: "Cualquier persona puede denunciar un perfil. Las denuncias las revisa el responsable del sitio, que puede suspender el perfil con un motivo registrado." },
        { type: "p", text: "El terapeuta puede eliminar su perfil y su cuenta cuando quiera. Se borran sus datos, salvo lo que la política de privacidad indica que se conserva. Los buscadores pueden tardar un tiempo en actualizar sus resultados después de que el perfil deja de mostrarse; eso no depende del sitio." },
      ],
    },
    {
      id: "contenido-licencia",
      title: "11. Tu contenido",
      blocks: [
        { type: "p", text: "Seguís siendo titular de lo que cargás. Nos autorizás, de forma limitada y gratuita, a mostrarlo en el sitio mientras tu perfil esté publicado." },
      ],
    },
    {
      id: "propiedad",
      title: "12. Propiedad intelectual y marca",
      blocks: [
        { type: "p", text: "El nombre «Faro Holístico», su logo y el diseño del sitio identifican a este servicio y no pueden usarse para sugerir un vínculo o una aprobación del responsable sin su autorización. El código fuente del sitio se publica con licencia MIT: esa licencia cubre el código, no el nombre, el logo ni los contenidos que cargan los terapeutas." },
      ],
    },
    {
      id: "enlaces",
      title: "13. Enlaces a otros sitios",
      blocks: [
        { type: "p", text: "Un perfil puede incluir un enlace a la página web del terapeuta. Esos sitios son ajenos a Faro Holístico: no controlamos su contenido ni sus políticas y no respondemos por ellos. Si un enlace lleva a algo que incumple estos términos, podés denunciar el perfil." },
      ],
    },
    {
      id: "disponibilidad",
      title: "14. Disponibilidad del sitio",
      blocks: [
        { type: "p", text: "Procuramos mantener el sitio en funcionamiento, pero puede interrumpirse por mantenimiento, fallas de los proveedores o límites de los servicios gratuitos que usa. No se garantiza que esté disponible de forma continua." },
      ],
    },
    {
      id: "responsabilidad",
      title: "15. Responsabilidad",
      blocks: [
        { type: "p", text: "La relación entre un terapeuta y quien lo consulta es ajena al sitio. En la medida que la ley lo permita, el sitio no responde por la atención que brinde un terapeuta ni por la veracidad de lo que publique, y no garantiza que el servicio esté disponible sin interrupciones. Esto no limita los derechos que la ley reconozca a los consumidores." },
      ],
    },
    {
      id: "notificaciones",
      title: "16. Comunicaciones y reclamos",
      blocks: [
        { type: "p", text: "Las comunicaciones a los terapeutas se envían al mail de su cuenta: mantenelo al día. Las consultas, reclamos y denuncias al responsable se envían al contacto indicado al final de esta página. Si sos persona consumidora, también podés acudir a la autoridad de defensa del consumidor de tu país." },
      ],
    },
    {
      id: "cambios",
      title: "17. Cambios en estos términos",
      blocks: [
        { type: "p", text: "Publicamos cada versión en esta página, con un código y una fecha. Si el cambio es sustancial, se pedirá a los terapeutas que lo acepten de nuevo." },
      ],
    },
    {
      id: "ley",
      title: "18. Ley aplicable y jurisdicción",
      blocks: [
        { type: "p", text: "Estos términos se rigen por las leyes de la República Argentina. Salvo que la ley disponga otra cosa para las personas consumidoras, las controversias se someten a los tribunales ordinarios competentes de la República Argentina con jurisdicción en el domicilio del responsable. Se respetan los derechos que la legislación de cada país reconozca a las personas consumidoras." },
        { type: "p", text: "Si alguna disposición de estos términos resultara inválida, las demás siguen vigentes." },
      ],
    },
  ],
};
