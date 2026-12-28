import type { TermsSection } from '@/components/terms/terms';

export const TERMS_VERSION = '2026-12-26';
export const TERMS_UPDATED = 'Actualizado 26 de diciembre de 2026';
export const TERMS_STORAGE_KEY = 'tlc_terms_accepted_version';

export const TERMS_SECTIONS: TermsSection[] = [
  {
    id: 'servicio',
    title: 'Qué es TrustLink Control',
    tldr: 'Un panel para que tutores supervisen dispositivos vinculados, con tu consentimiento y dentro de la ley.',
    body: (
      <div className="space-y-3">
        <p>
          TrustLink Control es una plataforma de acompañamiento familiar que permite a un tutor crear una cuenta,
          vincular dispositivos y consultar desde un panel información y herramientas de supervisión (por ejemplo,
          estado del dispositivo, actividad y funciones habilitadas por permisos).
        </p>
        <p>
          Al crear una cuenta, acceder o usar TrustLink Control (web, panel, APK y servicios relacionados), aceptas
          estos Términos y Condiciones. Si no estás de acuerdo, no uses el servicio.
        </p>
      </div>
    ),
  },
  {
    id: 'cuenta',
    title: 'Tu cuenta y el Parent ID',
    tldr: 'Tu cuenta es personal: cuida tu contraseña y tu Parent ID, porque sirven para vincular dispositivos.',
    body: (
      <div className="space-y-3">
        <p>
          Debes proporcionar información veraz y mantener la seguridad de tus credenciales. Eres responsable de la
          actividad realizada desde tu cuenta.
        </p>
        <p>
          Al registrarte se genera un <strong>Parent ID</strong>. Este código identifica tu espacio de tutor y se usa
          para vincular dispositivos. Guárdalo en un lugar seguro y no lo compartas con personas no autorizadas.
        </p>
      </div>
    ),
  },
  {
    id: 'consentimiento',
    title: 'Vinculación y uso responsable',
    tldr: 'Solo vincula dispositivos que te pertenecen o sobre los que tienes autoridad legal para supervisar.',
    body: (
      <div className="space-y-3">
        <p>
          TrustLink Control está pensado para supervisión familiar y protección de menores o personas bajo tu tutela,
          según la normativa aplicable. Solo debes vincular dispositivos que sean de tu propiedad, que administres o
          sobre los que tengas autorización legal expresa.
        </p>
        <p>
          No debes usar el servicio para vigilancia encubierta, acceso no autorizado, acoso o cualquier finalidad
          ilegal. Eres responsable de informar a los usuarios del dispositivo cuando la ley lo exija.
        </p>
      </div>
    ),
  },
  {
    id: 'permisos-datos',
    title: 'Permisos y datos del dispositivo',
    tldr: 'La app solo accede a lo que autorices: los permisos del sistema controlan qué funciones están disponibles.',
    body: (
      <div className="space-y-3">
        <p>
          La aplicación Android puede solicitar permisos del sistema (como ubicación, notificaciones, almacenamiento,
          cámara, micrófono u otros necesarios para funciones específicas). Cada función depende de que el permiso
          correspondiente haya sido concedido y de la configuración del dispositivo.
        </p>
        <p>
          La información mostrada en el panel proviene de los dispositivos vinculados y de su uso permitido. Debes
          usar esa información de forma responsable, confidencial y conforme a la ley.
        </p>
      </div>
    ),
  },
  {
    id: 'disponibilidad',
    title: 'Disponibilidad y cambios del servicio',
    tldr: 'El servicio puede cambiar o interrumpirse; intentaremos mantenerlo útil, pero no garantizamos disponibilidad total.',
    body: (
      <div className="space-y-3">
        <p>
          Podemos actualizar, modificar o discontinuar funciones del servicio por motivos técnicos, de seguridad o de
          mejora. También puede haber interrupciones temporales por mantenimiento o fallos.
        </p>
        <p>
          Podemos actualizar estos términos. Cuando haya cambios relevantes, publicaremos la nueva versión con su
          fecha de actualización. El uso continuado del servicio después de un cambio implica la aceptación de la
          versión vigente.
        </p>
      </div>
    ),
  },
  {
    id: 'responsabilidad',
    title: 'Límites y responsabilidad',
    tldr: 'Usas el servicio bajo tu responsabilidad; lo ofrecemos “tal cual” dentro de lo permitido por la ley.',
    body: (
      <div className="space-y-3">
        <p>
          TrustLink Control se proporciona “tal cual” y “según disponibilidad”, en la medida permitida por la ley
          aplicable. No garantizamos que el servicio sea ininterrumpido, libre de errores o adecuado para un fin
          específico.
        </p>
        <p>
          En la medida máxima permitida por la ley, no seremos responsables por daños indirectos, incidentales o
          consecuentes derivados del uso o imposibilidad de uso del servicio. Nada en estos términos limita derechos
          que no puedan excluirse legalmente.
        </p>
      </div>
    ),
  },
  {
    id: 'contacto',
    title: 'Contacto',
    tldr: 'Si tienes dudas sobre estos términos o el uso del servicio, contáctanos por los canales oficiales.',
    body: (
      <div className="space-y-3">
        <p>
          Para consultas sobre estos términos, el uso del servicio o reportes relacionados con seguridad y privacidad,
          utiliza los canales de contacto publicados en la página oficial de TrustLink Control.
        </p>
        <p className="text-muted-foreground">
          Estos términos son un borrador operativo para la publicación del producto y no constituyen asesoría legal.
        </p>
      </div>
    ),
  },
];


export type LegalSection = {
  id: string;
  title: string;
  tldr: string;
  body: import('react').ReactNode;
};

export const PRIVACY_UPDATED = 'Actualizado 26 de diciembre de 2026';

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'datos-cuenta',
    title: 'Datos de cuenta',
    tldr: 'Guardamos lo necesario para crear tu cuenta y que puedas iniciar sesión de forma segura.',
    body: (
      <div className="space-y-3">
        <p>
          Cuando te registras recopilamos datos como correo electrónico, nombre visible y credenciales de acceso
          (almacenadas de forma protegida por el servidor). También se genera tu <strong>Parent ID</strong> para
          vincular dispositivos a tu cuenta.
        </p>
        <p>
          Usamos esta información para autenticarte, administrar tu cuenta y mostrarte el panel correspondiente a tus
          dispositivos vinculados.
        </p>
      </div>
    ),
  },
  {
    id: 'datos-dispositivo',
    title: 'Datos del dispositivo vinculado',
    tldr: 'El panel solo recibe datos de dispositivos que vinculas y según los permisos que otorgas.',
    body: (
      <div className="space-y-3">
        <p>
          Al vincular un dispositivo, la plataforma puede procesar información técnica y de uso necesaria para la
          supervisión: identificadores del dispositivo, estado de conexión, versión de la app, y datos que habilites
          mediante permisos (por ejemplo ubicación, notificaciones, almacenamiento, cámara o micrófono) cuando usas
          funciones específicas.
        </p>
        <p>
          No todos los datos se recopilan de forma automática: el acceso depende de los permisos del sistema, de la
          configuración del dispositivo y de las acciones que solicites desde el panel.
        </p>
      </div>
    ),
  },
  {
    id: 'uso-informacion',
    title: 'Cómo usamos la información',
    tldr: 'Usamos los datos para operar el servicio, darte soporte y mejorar seguridad y funcionamiento.',
    body: (
      <div className="space-y-3">
        <p>
          Utilizamos la información para: prestar el servicio de supervisión familiar, vincular dispositivos, mostrar
          actividad y estado, responder solicitudes del usuario, prevenir abuso y mantener la seguridad de la
          plataforma.
        </p>
        <p>
          No vendemos tu información personal. Solo la usamos para fines operativos del servicio y cumplimiento legal
          cuando corresponda.
        </p>
      </div>
    ),
  },
  {
    id: 'comparticion',
    title: 'Compartición y terceros',
    tldr: 'Solo compartimos datos con servicios necesarios para operar la plataforma o cuando la ley lo exija.',
    body: (
      <div className="space-y-3">
        <p>
          Podemos apoyarnos en proveedores de infraestructura (por ejemplo hosting, base de datos o red) para operar
          TrustLink Control. Estos proveedores procesan datos según sea necesario para prestar el servicio.
        </p>
        <p>
          También podemos divulgar información si es requerido por ley, una orden válida o para proteger derechos,
          seguridad e integridad del servicio y de sus usuarios.
        </p>
      </div>
    ),
  },
  {
    id: 'seguridad-retencion',
    title: 'Seguridad y conservación',
    tldr: 'Aplicamos medidas razonables de seguridad y conservamos datos solo el tiempo necesario.',
    body: (
      <div className="space-y-3">
        <p>
          Aplicamos medidas técnicas y organizativas razonables para proteger la información. Ningún sistema es
          completamente seguro, por lo que también recomendamos proteger tus credenciales y tu Parent ID.
        </p>
        <p>
          Conservamos los datos mientras la cuenta esté activa o mientras sean necesarios para operar el servicio,
          resolver incidencias y cumplir obligaciones legales. Puedes solicitar la eliminación de tu cuenta por los
          canales oficiales.
        </p>
      </div>
    ),
  },
  {
    id: 'tus-derechos',
    title: 'Tus derechos y contacto',
    tldr: 'Puedes pedir acceso, corrección o eliminación de tus datos usando los canales oficiales.',
    body: (
      <div className="space-y-3">
        <p>
          Según la normativa aplicable, puedes solicitar acceso, actualización o eliminación de tus datos personales,
          así como información sobre su tratamiento.
        </p>
        <p>
          Para ejercer estos derechos o hacer consultas de privacidad, usa los canales de contacto publicados en la
          página oficial de TrustLink Control.
        </p>
        <p className="text-muted-foreground">
          Esta política es un borrador operativo para la publicación del producto y no constituye asesoría legal.
        </p>
      </div>
    ),
  },
];
