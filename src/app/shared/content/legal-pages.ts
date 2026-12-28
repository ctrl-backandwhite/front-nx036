// Documentos legales: privacidad, cookies, aviso legal y desistimiento, en los 8 idiomas.
//
// Viven aquí y no en sitePages.ts porque tienen que decir cosas concretas y verificables —qué cookie,
// qué dato, a qué país, en cuántos días— y eso hay que poder revisarlo de un vistazo sin bucear entre
// el resto del contenido institucional. La revisión de julio de 2026 encontró que la privacidad decía
// que sólo se usan cookies técnicas mientras el banner ofrecía analítica y marketing: tres documentos
// describiendo tres realidades distintas. Todo lo de aquí describe lo que el código hace de verdad.

import type { DocContent } from './site-pages'

// 28-dic-2026: los precios llevan el IVA incluido (apartado «Precios, pagos e impuestos»). Tiene que coincidir con
// `nexadrop.legal.version` del servidor.
export const LEGAL_UPDATED = '2026-12-28'

// El aviso legal, las cookies y el desistimiento no cambiaron entonces.
const OTHER_LEGAL_UPDATED = '2026-08-15'

// La política de privacidad se revisó el 14-dic-2026 (app móvil, borrado de cuenta) y el 18-dic-2026 (la copia
// de los datos se pide por correo: ya no hay descarga desde el perfil). Va aparte de LEGAL_UPDATED
// porque esa es la versión de las CONDICIONES que se guarda al darse de alta, y no han cambiado.
export const PRIVACY_UPDATED = '2026-12-18'

// Datos identificativos del titular. El 61-2397623 es un EIN (Employer Identification Number) del IRS de
// Estados Unidos, no un NIF ni un «tax ID» genérico: los ocho idiomas de todos los documentos lo llaman EIN
// (lo exige documentos-legales-ocho-idiomas.spec.ts). La autoridad de protección de datos de referencia y la
// ley aplicable son las que dicen los textos: Wyoming, sin quitar al consumidor la protección imperativa de
// su país de residencia (Roma I, art. 6).
// TITULAR: NX036 LLC, sociedad de responsabilidad limitada de Wyoming (Estados Unidos), de un solo
// miembro y tratada como «disregarded entity» a efectos fiscales federales.
//
// El art. 10 de la LSSI y el art. 13 del RGPD obligan a publicar quién presta el servicio: denominación,
// identificador fiscal y domicilio. «NX036» es la marca; quien contrata y responde es la sociedad.
//
// ⚠ PENDIENTES ANTES DE OPERAR CON LA LLC COMO VENDEDORA:
//
//   1. EIN. RESUELTO el 21-oct-2026: el IRS asignó el 61-2397623 el 15-10-2026. La carta oficial
//      CP575 llega dentro de los 10 días hábiles siguientes y es la que sirve de verificación formal.
//   2. REPRESENTANTE EN LA UNIÓN (art. 27 del RGPD). El responsable del tratamiento es la sociedad, que
//      NO está establecida en la Unión, así que debe designar por escrito un representante que sí lo
//      esté y publicarlo aquí. Puede serlo la misma persona que figura como operador económico.
//
// OPERADOR ECONÓMICO (art. 16 del Reglamento (UE) 2023/988). Una sociedad de Wyoming no puede serlo: la
// norma exige estar ESTABLECIDO en la Unión. Lo cubre Jesús Enrique Finol Finol, persona física residente
// en Zaragoza, y sus datos se configuran en la pantalla de cumplimiento del admin — no aquí, porque son
// dato editable y no texto legal. Si esa residencia cambiara, habría que designar a alguien establecido
// en la Unión ANTES de seguir vendiendo allí: sin operador económico válido ningún producto puede
// venderse en el mercado europeo.
//
// La ley aplicable NO cambia por constituir en Wyoming: quien compra como consumidor desde la Unión
// conserva la protección de las normas imperativas de su país de residencia (Roma I, art. 6), porque la
// actividad se dirige a ese mercado. Los textos lo dicen expresamente y así debe seguir.
const CO = {
  /** Nombre comercial visible en la plataforma. */
  brand: 'NX036',
  /** Titular que contrata y responde. */
  name: 'NX036 LLC',
  taxId: '61-2397623',
  street: '30 N Gould St, Ste R, Sheridan, WY 82801',
  // El buzón de ATENCIÓN, no el de envío. Por aquí llegan los ejercicios de derechos del RGPD y los
  // desistimientos, así que tiene que ser uno que alguien lea: `no-reply@` habría hecho que esas
  // solicitudes se perdieran en silencio —y no atender una es un incumplimiento en sí mismo— y
  // `billing@` es específico de facturación. `support@` es el que ya recibe el formulario de contacto.
  email: 'support@nx036.com',
}

// El país del domicilio se escribe en cada idioma: «Estados Unidos» en el texto alemán o chino era un error.
const PAIS: Record<string, string> = {
  es: 'Estados Unidos', en: 'United States', pt: 'Estados Unidos', zh: '美国',
  fr: 'États-Unis', de: 'USA', it: 'Stati Uniti', nl: 'Verenigde Staten',
}
const addr = (lang: string): string => `${CO.street}, ${PAIS[lang]}`

// ========================================================================================= PRIVACIDAD
export const PRIVACY: Record<string, DocContent> = {
  es: {
    title: 'Política de privacidad', updated: PRIVACY_UPDATED,
    intro: 'Qué datos tuyos tratamos, para qué, con quién los compartimos y qué puedes exigirnos. Está escrita para poder comprobarse: si algo de aquí no se corresponde con lo que hacemos, es un error nuestro y queremos saberlo.',
    sections: [
      { h: 'Quién trata tus datos', p: [`Responsable: ${CO.name}, con EIN ${CO.taxId} y domicilio en ${addr('es')}, que opera bajo el nombre comercial ${CO.brand}. Para cualquier cuestión sobre privacidad o para ejercer tus derechos, escribe a ${CO.email}.`] },
      { h: 'Qué datos recogemos', p: ['De tu cuenta: nombre y apellidos, email, teléfono, empresa (si la indicas), país e idioma. De tus pedidos: dirección de envío y facturación, contenido del pedido e historial de pagos. De lo que publicas: las reseñas que escribes, con tu nombre visible y tu país. Del uso: dirección IP, país deducido de ella, dispositivo y páginas visitadas. No pedimos ni queremos datos de categorías especiales (salud, ideología, biometría).'] },
      { h: 'La app móvil y tu dispositivo', p: ['Si usas la app de NX036 para Android o iOS, además de lo anterior tratamos lo siguiente. Token de notificaciones push: un identificador de tu dispositivo que nos facilita el sistema de notificaciones (Firebase Cloud Messaging, de Google) y que usamos solo para enviarte avisos de tus pedidos y envíos; puedes desactivarlas en los ajustes de tu teléfono y el token se elimina al borrar tu cuenta.', 'Acceso con Google: si eliges entrar con tu cuenta de Google, recibimos tu nombre, tu correo y el identificador de esa cuenta, solo para identificarte y vincularla a tu cuenta de NX036.', 'Identificador de instalación y dispositivo: la app envía un identificador de instalación (X-Device-Id) y el modelo y sistema operativo de tu dispositivo (User-Agent). Los usamos para gestionar tus sesiones abiertas, permitirte cerrarlas y detectar accesos sospechosos: interés legítimo en la seguridad de tu cuenta.', 'Productos vistos y favoritos: guardamos el historial de productos que has visto y los que marcas como favoritos para mostrártelos en tu cuenta. Puedes quitarlos cuando quieras y se eliminan al borrar la cuenta.'] },
      { h: 'Para qué y con qué base legal', p: ['Para crear y gestionar tu cuenta, procesar y enviar tus pedidos, cobrarlos y atenderte: ejecución del contrato. Para cumplir con la facturación y la fiscalidad: obligación legal. Para prevenir el fraude y mantener la seguridad: interés legítimo. Para cookies no esenciales y comunicaciones comerciales: tu consentimiento, que puedes retirar cuando quieras.'] },
      { h: 'Con quién los compartimos', p: ['Con los proveedores que hacen falta para prestarte el servicio, cada uno como encargado del tratamiento y solo con lo imprescindible: pasarelas de pago (Stripe, PayPal), transporte y aduanas, correo electrónico e infraestructura. No vendemos tus datos ni los cedemos para publicidad de terceros.'] },
      { h: 'Pagos con tarjeta', p: ['Los pagos con tarjeta los procesa Stripe. Para prevenir el fraude, Stripe puede recoger datos de tu dispositivo y de tu navegador (como la dirección IP o identificadores del dispositivo) durante el pago, como responsable de ese tratamiento y según su propia política de privacidad (stripe.com/privacy).'] },
      { h: 'Tus datos salen de la Unión Europea', p: ['Los pedidos se envían desde China. Para que tu paquete llegue, el transportista necesita —y recibe— tu nombre, dirección completa, código postal, teléfono y email. Es una transferencia internacional a un país sin decisión de adecuación, amparada en que es necesaria para ejecutar el contrato de compraventa que tú mismo has solicitado (art. 49.1.b del RGPD) y respaldada por cláusulas contractuales tipo con el transportista. Sin esa transferencia no hay forma de entregarte el pedido.'] },
      { h: 'Cuánto tiempo los guardamos', p: ['Los datos de tu cuenta, mientras la mantengas abierta. Las facturas y los datos fiscales, los plazos que marca la normativa fiscal y mercantil aplicable (seis años), aunque cierres la cuenta: es una obligación que no podemos saltarnos. Los registros técnicos de seguridad, 12 meses. Cuando borras tu cuenta, todo lo demás se elimina o se anonimiza de forma irreversible.'] },
      { h: 'Qué puedes exigirnos', p: [
        'Acceder a tus datos, rectificarlos, suprimirlos, oponerte al tratamiento, pedir que se limite y llevártelos a otro servicio (portabilidad). También retirar cualquier consentimiento que hayas dado, sin que eso afecte a lo hecho antes.',
        `Puedes eliminar tu cuenta tú mismo desde tu perfil, sin pedir permiso a nadie. Para pedir una copia de tus datos o ejercer cualquier otro derecho, escribe a ${CO.email}: te responderemos en un mes.`,
        'Si crees que no hemos hecho bien nuestro trabajo, puedes reclamar ante la autoridad de protección de datos del país donde resides o trabajas, o de aquel donde crees que se produjo la infracción (art. 77 del RGPD); la lista de autoridades está en edpb.europa.eu. Puedes elegir la que te resulte más cómoda.',
      ] },
      { h: 'Cómo eliminar tu cuenta', p: [`Puedes eliminar tu cuenta tú mismo: desde la app (Cuenta → Seguridad → Eliminar mi cuenta) o desde tu perfil en la web, confirmándolo con un código que te enviamos por correo. Si no puedes acceder a ella, escribe a ${CO.email}. En la página siguiente explicamos paso a paso qué se borra y qué se conserva.`], links: [{ t: 'Cómo eliminar tu cuenta y tus datos', href: '/legal/account-deletion' }] },
      { h: 'Cookies', p: ['Usamos cookies técnicas necesarias para que la web funcione y, solo si lo consientes, cookies de analítica y marketing. Puedes cambiar o retirar tu decisión cuando quieras desde el enlace del pie de página. El detalle, cookie por cookie, está en la política de cookies.'] },
      { h: 'Decisiones automatizadas', p: ['No tomamos decisiones automatizadas que produzcan efectos jurídicos sobre ti ni te afecten significativamente. No hacemos elaboración de perfiles con esa finalidad.'] },
      { h: 'Menores', p: ['La plataforma no está dirigida a menores de edad y no creamos cuentas a sabiendas para ellos. Si detectamos una, la eliminamos.'] },
    ],
  },
  en: {
    title: 'Privacy policy', updated: PRIVACY_UPDATED,
    intro: 'What data of yours we process, what for, who we share it with, and what you can demand from us. It is written to be checked: if anything here does not match what we do, that is our mistake and we want to hear about it.',
    sections: [
      { h: 'Who processes your data', p: [`Controller: ${CO.name}, EIN ${CO.taxId}, address ${addr('en')}, trading as ${CO.brand}. For any privacy matter or to exercise your rights, write to ${CO.email}.`] },
      { h: 'What we collect', p: ['From your account: name and surname, email, phone, company (if given), country and language. From your orders: shipping and billing address, order contents and payment history. From what you publish: the reviews you write, with your display name and country. From usage: IP address, device and pages visited. We do not ask for and do not want special category data (health, beliefs, biometrics).'] },
      { h: 'The mobile app and your device', p: ['If you use the NX036 app on Android or iOS, we also process the following. Push notification token: an identifier of your device provided by the notification system (Google’s Firebase Cloud Messaging), which we use only to send you notices about your orders and shipments; you can turn them off in your phone settings, and the token is deleted when you delete your account.', 'Sign-in with Google: if you choose to sign in with your Google account, we receive your name, your email and that account’s identifier, only to identify you and link it to your NX036 account.', 'Installation identifier and device: the app sends an installation identifier (X-Device-Id) and your device model and operating system (User-Agent). We use them to manage your open sessions, let you close them and detect suspicious access: legitimate interest in the security of your account.', 'Viewed products and favourites: we keep the history of products you have viewed and the ones you mark as favourites to show them in your account. You can remove them at any time and they are deleted with your account.'] },
      { h: 'Why, and on what legal basis', p: ['To create and manage your account, process and ship your orders, charge for them and support you: performance of the contract. To comply with invoicing and tax law: legal obligation. To prevent fraud and keep the service secure: legitimate interest. For non-essential cookies and marketing messages: your consent, which you can withdraw at any time.'] },
      { h: 'Who we share it with', p: ['With the providers needed to serve you, each as a processor and only with what is strictly necessary: payment gateways (Stripe, PayPal), shipping and customs, email and infrastructure. We do not sell your data or hand it over for third-party advertising.'] },
      { h: 'Card payments', p: ['Card payments are processed by Stripe. To prevent fraud, Stripe may collect data from your device and browser (such as the IP address or device identifiers) during payment, as controller of that processing and under its own privacy policy (stripe.com/privacy).'] },
      { h: 'Your data leaves the European Union', p: ['Orders ship from China. For your parcel to arrive, the carrier needs — and receives — your name, full address, postcode, phone and email. This is an international transfer to a country without an adequacy decision, relying on it being necessary to perform the sales contract you yourself requested (GDPR art. 49.1.b) and backed by standard contractual clauses with the carrier. Without that transfer there is no way to deliver your order.'] },
      { h: 'How long we keep it', p: ['Your account data, for as long as you keep the account open. Invoices and tax records, for the periods the applicable tax and commercial law requires (six years), even if you close your account: that is an obligation we cannot waive. Technical security logs, 12 months. When you delete your account, everything else is erased or irreversibly anonymised.'] },
      { h: 'What you can demand from us', p: [
        'Access your data, correct it, erase it, object to processing, ask for it to be restricted, and take it to another service (portability). Also withdraw any consent you gave, without affecting what was done before.',
        `You can delete your account yourself from your profile, without asking anyone. To request a copy of your data or exercise any other right, write to ${CO.email}: we answer within one month.`,
        'If you think we have not done our job properly, you may complain to the data protection authority of the country where you live or work, or where you believe the infringement took place (GDPR art. 77); the list of authorities is at edpb.europa.eu. Whichever is easier for you.',
      ] },
      { h: 'How to delete your account', p: [`You can delete your account yourself: from the app (Account → Security → Delete my account) or from your profile on the web, confirming with a code we email you. If you cannot access it, write to ${CO.email}. The next page explains step by step what is erased and what is kept.`], links: [{ t: 'How to delete your account and data', href: '/legal/account-deletion' }] },
      { h: 'Cookies', p: ['We use technical cookies needed for the site to work and, only if you consent, analytics and marketing cookies. You can change or withdraw your decision at any time from the footer link. The detail, cookie by cookie, is in the cookie policy.'] },
      { h: 'Automated decisions', p: ['We make no automated decisions producing legal effects on you or significantly affecting you. We do no profiling for that purpose.'] },
      { h: 'Minors', p: ['The platform is not aimed at minors and we do not knowingly create accounts for them. If we find one, we delete it.'] },
    ],
  },
  pt: {
    title: 'Política de privacidade', updated: PRIVACY_UPDATED,
    intro: 'Que dados seus tratamos, para quê, com quem os partilhamos e o que nos pode exigir. Está escrita para poder ser verificada: se algo aqui não corresponder ao que fazemos, é um erro nosso e queremos saber.',
    sections: [
      { h: 'Quem trata os seus dados', p: [`Responsável: ${CO.name}, EIN ${CO.taxId}, com domicílio em ${addr('pt')}, que opera sob o nome comercial ${CO.brand}. Para qualquer questão de privacidade ou para exercer os seus direitos, escreva para ${CO.email}.`] },
      { h: 'Que dados recolhemos', p: ['Da sua conta: nome e apelidos, e-mail, telefone, empresa (se indicar), país e idioma. Das suas encomendas: morada de envio e faturação, conteúdo da encomenda e histórico de pagamentos. Do que publica: as avaliações que escreve, com o seu nome visível e o seu país. Da utilização: endereço IP, país deduzido, dispositivo e páginas visitadas. Não pedimos nem queremos dados de categorias especiais (saúde, convicções, biometria).'] },
      { h: 'A app móvel e o seu dispositivo', p: ['Se utiliza a app NX036 em Android ou iOS, tratamos também o seguinte. Token de notificações push: um identificador do seu dispositivo fornecido pelo sistema de notificações (Firebase Cloud Messaging, da Google), que usamos apenas para lhe enviar avisos das suas encomendas e envios; pode desativá-las nas definições do telemóvel e o token é eliminado ao apagar a conta.', 'Acesso com Google: se escolher entrar com a sua conta Google, recebemos o seu nome, o seu e-mail e o identificador dessa conta, apenas para o identificar e associá-la à sua conta NX036.', 'Identificador de instalação e dispositivo: a app envia um identificador de instalação (X-Device-Id) e o modelo e sistema operativo do seu dispositivo (User-Agent). Usamo-los para gerir as suas sessões abertas, permitir-lhe encerrá-las e detetar acessos suspeitos: interesse legítimo na segurança da sua conta.', 'Produtos vistos e favoritos: guardamos o histórico de produtos que viu e os que marca como favoritos para os mostrar na sua conta. Pode removê-los quando quiser e são eliminados com a conta.'] },
      { h: 'Para quê e com que base legal', p: ['Para criar e gerir a sua conta, processar e enviar encomendas, cobrá-las e atendê-lo: execução do contrato. Para cumprir a faturação e a fiscalidade: obrigação legal. Para prevenir fraude e manter a segurança: interesse legítimo. Para cookies não essenciais e comunicações comerciais: o seu consentimento, que pode retirar quando quiser.'] },
      { h: 'Com quem os partilhamos', p: ['Com os fornecedores necessários para lhe prestar o serviço, cada um como subcontratante e apenas com o indispensável: gateways de pagamento (Stripe, PayPal), transporte e alfândega, e-mail e infraestrutura. Não vendemos os seus dados nem os cedemos para publicidade de terceiros.'] },
      { h: 'Pagamentos com cartão', p: ['Os pagamentos com cartão são processados pela Stripe. Para prevenir fraude, a Stripe pode recolher dados do seu dispositivo e do navegador (como o endereço IP ou identificadores do dispositivo) durante o pagamento, como responsável por esse tratamento e segundo a sua própria política de privacidade (stripe.com/privacy).'] },
      { h: 'Os seus dados saem da União Europeia', p: ['As encomendas são enviadas da China. Para a sua encomenda chegar, a transportadora precisa — e recebe — do seu nome, morada completa, código postal, telefone e e-mail. É uma transferência internacional para um país sem decisão de adequação, fundada em ser necessária para executar o contrato de compra e venda que o próprio solicitou (art. 49.º, n.º 1, alínea b) do RGPD) e apoiada em cláusulas contratuais-tipo com a transportadora. Sem essa transferência não há forma de lhe entregar a encomenda.'] },
      { h: 'Durante quanto tempo os guardamos', p: ['Os dados da conta, enquanto a mantiver aberta. As faturas e dados fiscais, pelos prazos que a legislação fiscal e comercial aplicável impõe (seis anos), mesmo que encerre a conta: é uma obrigação que não podemos dispensar. Os registos técnicos de segurança, 12 meses. Quando apaga a conta, todo o resto é eliminado ou anonimizado de forma irreversível.'] },
      { h: 'O que nos pode exigir', p: [
        'Aceder aos seus dados, retificá-los, apagá-los, opor-se ao tratamento, pedir a sua limitação e levá-los para outro serviço (portabilidade). Também retirar qualquer consentimento dado, sem afetar o que foi feito antes.',
        `Pode eliminar a conta por si próprio a partir do seu perfil, sem pedir autorização a ninguém. Para pedir uma cópia dos seus dados ou exercer qualquer outro direito, escreva para ${CO.email}: respondemos no prazo de um mês.`,
        'Se considerar que não fizemos bem o nosso trabalho, pode reclamar junto da autoridade de controlo de proteção de dados do país onde reside ou trabalha, ou onde considera ter ocorrido a infração (art. 77.º do RGPD); a lista das autoridades está em edpb.europa.eu. A que lhe for mais cómoda.',
      ] },
      { h: 'Como eliminar a sua conta', p: [`Pode eliminar a conta por si próprio: na app (Conta → Segurança → Eliminar a minha conta) ou no seu perfil na web, confirmando com um código que lhe enviamos por e-mail. Se não conseguir aceder, escreva para ${CO.email}. A página seguinte explica passo a passo o que se apaga e o que se conserva.`], links: [{ t: 'Como eliminar a sua conta e os seus dados', href: '/legal/account-deletion' }] },
      { h: 'Cookies', p: ['Usamos cookies técnicos necessários ao funcionamento e, apenas se consentir, cookies de analítica e marketing. Pode alterar ou retirar a sua decisão quando quiser a partir da ligação no rodapé. O detalhe, cookie a cookie, está na política de cookies.'] },
      { h: 'Decisões automatizadas', p: ['Não tomamos decisões automatizadas com efeitos jurídicos sobre si nem que o afetem significativamente. Não fazemos definição de perfis com essa finalidade.'] },
      { h: 'Menores', p: ['A plataforma não se dirige a menores de idade e não criamos contas para eles conscientemente. Se detetarmos alguma, eliminamo-la.'] },
    ],
  },
  zh: {
    title: '隐私政策', updated: PRIVACY_UPDATED,
    intro: '我们处理您哪些数据、用于什么目的、与谁共享，以及您可以向我们主张什么。本政策写得可供核查：如有任何内容与我们的实际做法不符，那是我们的错误，请告知我们。',
    sections: [
      { h: '谁在处理您的数据', p: [`控制者：${CO.name}，EIN ${CO.taxId}，地址 ${addr('zh')}，商号 ${CO.brand}。任何隐私问题或行使权利，请发送邮件至 ${CO.email}。`] },
      { h: '我们收集哪些数据', p: ['账户信息：姓名、邮箱、电话、公司（如填写）、国家/地区与语言。订单信息：收货与账单地址、订单内容与支付记录。您发布的内容：您撰写的评价，含显示名称与国家/地区。使用信息：IP 地址、设备与访问页面。我们不索取也不需要特殊类别数据（健康、信仰、生物识别）。'] },
      { h: '移动应用与您的设备', p: ['如果您在 Android 或 iOS 上使用 NX036 应用，我们还会处理以下内容。推送通知令牌：由通知系统（Google 的 Firebase Cloud Messaging）提供的设备标识，仅用于向您发送订单与物流提醒；您可在手机设置中关闭通知，删除账户时该令牌一并删除。', '使用 Google 登录：若您选择使用 Google 账户登录，我们会收到您的姓名、邮箱及该账户的标识，仅用于识别您并将其关联到您的 NX036 账户。', '安装标识与设备信息：应用会发送安装标识（X-Device-Id）以及设备型号与操作系统（User-Agent）。我们用它们管理您已登录的会话、让您可以结束会话并发现可疑访问：基于保障账户安全的合法利益。', '浏览过的商品与收藏：我们保存您浏览过的商品记录和您标记的收藏，以便在您的账户中展示。您可随时移除，删除账户时一并删除。'] },
      { h: '目的与法律依据', p: ['创建和管理账户、处理与发运订单、收款及提供支持：履行合同。遵守开票与税务规定：法定义务。防范欺诈与保障安全：合法利益。非必要 Cookie 与营销信息：您的同意，可随时撤回。'] },
      { h: '与谁共享', p: ['仅与为您提供服务所必需的供应商共享，各自作为受托处理者且仅限必要范围：支付网关（Stripe、PayPal）、运输与海关、电子邮件与基础设施。我们不出售您的数据，也不将其提供给第三方用于广告。'] },
      { h: '银行卡支付', p: ['银行卡支付由 Stripe 处理。为防范欺诈，Stripe 可能在支付过程中收集您设备与浏览器的数据（如 IP 地址或设备标识），其作为该处理的责任方，依其自身隐私政策执行（stripe.com/privacy）。'] },
      { h: '您的数据会离开欧盟', p: ['订单从中国发出。为使包裹送达，承运人需要并会收到您的姓名、完整地址、邮编、电话与邮箱。这属于向无充分性认定国家的国际传输，依据是履行您本人请求的买卖合同所必需（GDPR 第 49 条第 1 款 b 项），并以与承运人签订的标准合同条款作为保障。没有该传输就无法为您送货。'] },
      { h: '保存多久', p: ['账户数据在您保持账户开通期间保存。发票与税务记录按适用的税务与商事法律要求的期限保存（六年），即使您注销账户亦然：这是我们无法免除的义务。技术安全日志保存 12 个月。您删除账户后，其余数据将被删除或不可逆匿名化。'] },
      { h: '您可以向我们主张什么', p: [
        '访问、更正、删除您的数据，反对处理，请求限制处理，以及将数据携带至其他服务（可携带权）。也可以撤回已作出的任何同意，且不影响此前已进行的处理。',
        `您可以在个人中心自行删除账户，无需任何人批准。如需获取您的数据副本或行使任何其他权利，请发送邮件至 ${CO.email}：我们将在一个月内答复。`,
        '若您认为我们未妥善履职，可向您居住地或工作地所在国家、或您认为违法行为发生地所在国家的数据保护监管机构投诉（GDPR 第 77 条）；监管机构名单见 edpb.europa.eu。以您方便者为准。',
      ] },
      { h: '如何删除账户', p: [`您可以自行删除账户：在应用中（账户 → 安全 → 删除我的账户）或在网页的个人中心，并通过我们发送到您邮箱的验证码确认。若无法登录，请发送邮件至 ${CO.email}。下一页将逐步说明哪些数据会被删除、哪些会被保留。`], links: [{ t: '如何删除您的账户与数据', href: '/legal/account-deletion' }] },
      { h: 'Cookies', p: ['我们使用网站运行所必需的技术性 Cookie；仅在您同意时，使用分析与营销 Cookie。您可随时通过页脚链接更改或撤回决定。逐项明细见 Cookie 政策。'] },
      { h: '自动化决策', p: ['我们不作出对您产生法律效果或重大影响的自动化决策，也不为此进行用户画像。'] },
      { h: '未成年人', p: ['本平台不面向未成年人，我们不会明知而为其创建账户。一经发现，即予删除。'] },
    ],
  },
  fr: {
    title: 'Politique de confidentialité', updated: PRIVACY_UPDATED,
    intro: 'Quelles données vous concernant nous traitons, pourquoi, avec qui nous les partageons et ce que vous pouvez exiger de nous. Elle est écrite pour être vérifiée : si quelque chose ici ne correspond pas à ce que nous faisons, c’est notre erreur et nous voulons le savoir.',
    sections: [
      { h: 'Qui traite vos données', p: [`Responsable : ${CO.name}, EIN ${CO.taxId}, dont le siège est situé à ${addr('fr')}, exerçant sous le nom commercial ${CO.brand}. Pour toute question de confidentialité ou pour exercer vos droits, écrivez à ${CO.email}.`] },
      { h: 'Ce que nous collectons', p: ['De votre compte : nom et prénom, e-mail, téléphone, société (le cas échéant), pays et langue. De vos commandes : adresse de livraison et de facturation, contenu de la commande et historique des paiements. De ce que vous publiez : les avis que vous rédigez, avec votre nom affiché et votre pays. De l’usage : adresse IP, appareil et pages visitées. Nous ne demandons ni ne souhaitons de données sensibles (santé, convictions, biométrie).'] },
      { h: 'L’application mobile et votre appareil', p: ['Si vous utilisez l’application NX036 sur Android ou iOS, nous traitons en plus ce qui suit. Jeton de notifications push : un identifiant de votre appareil fourni par le système de notifications (Firebase Cloud Messaging, de Google), que nous utilisons uniquement pour vous envoyer des alertes sur vos commandes et expéditions ; vous pouvez les désactiver dans les réglages de votre téléphone, et le jeton est supprimé à la suppression de votre compte.', 'Connexion avec Google : si vous choisissez de vous connecter avec votre compte Google, nous recevons votre nom, votre e-mail et l’identifiant de ce compte, uniquement pour vous identifier et le lier à votre compte NX036.', 'Identifiant d’installation et appareil : l’application envoie un identifiant d’installation (X-Device-Id) ainsi que le modèle et le système d’exploitation de votre appareil (User-Agent). Nous les utilisons pour gérer vos sessions ouvertes, vous permettre de les fermer et détecter les accès suspects : intérêt légitime à la sécurité de votre compte.', 'Produits consultés et favoris : nous conservons l’historique des produits que vous avez consultés et ceux que vous mettez en favoris pour vous les montrer dans votre compte. Vous pouvez les retirer à tout moment et ils sont supprimés avec le compte.'] },
      { h: 'Pourquoi, et sur quelle base légale', p: ['Créer et gérer votre compte, traiter et expédier vos commandes, les encaisser et vous assister : exécution du contrat. Respecter la facturation et la fiscalité : obligation légale. Prévenir la fraude et assurer la sécurité : intérêt légitime. Cookies non essentiels et messages commerciaux : votre consentement, retirable à tout moment.'] },
      { h: 'Avec qui nous les partageons', p: ['Avec les prestataires nécessaires au service, chacun comme sous-traitant et uniquement avec le strict nécessaire : passerelles de paiement (Stripe, PayPal), transport et douane, e-mail et infrastructure. Nous ne vendons pas vos données et ne les cédons pas à des fins publicitaires tierces.'] },
      { h: 'Paiements par carte', p: ['Les paiements par carte sont traités par Stripe. Pour prévenir la fraude, Stripe peut collecter des données de votre appareil et de votre navigateur (comme l’adresse IP ou des identifiants d’appareil) pendant le paiement, en tant que responsable de ce traitement et selon sa propre politique de confidentialité (stripe.com/privacy).'] },
      { h: 'Vos données quittent l’Union européenne', p: ['Les commandes sont expédiées depuis la Chine. Pour que votre colis arrive, le transporteur a besoin — et reçoit — de vos nom, adresse complète, code postal, téléphone et e-mail. Il s’agit d’un transfert international vers un pays sans décision d’adéquation, fondé sur sa nécessité pour exécuter le contrat de vente que vous avez vous-même demandé (art. 49.1.b du RGPD) et encadré par des clauses contractuelles types avec le transporteur. Sans ce transfert, aucune livraison n’est possible.'] },
      { h: 'Combien de temps nous les conservons', p: ['Les données de votre compte, tant qu’il reste ouvert. Les factures et données fiscales, pendant les délais prévus par la réglementation fiscale et commerciale applicable (six ans), même si vous fermez le compte : c’est une obligation à laquelle nous ne pouvons déroger. Les journaux techniques de sécurité, 12 mois. À la suppression de votre compte, tout le reste est effacé ou anonymisé de façon irréversible.'] },
      { h: 'Ce que vous pouvez exiger', p: [
        'Accéder à vos données, les rectifier, les effacer, vous opposer au traitement, en demander la limitation et les emporter vers un autre service (portabilité). Ainsi que retirer tout consentement donné, sans effet sur ce qui a précédé.',
        `Vous pouvez supprimer votre compte vous-même depuis votre profil, sans autorisation de personne. Pour demander une copie de vos données ou exercer tout autre droit, écrivez à ${CO.email} : nous répondons sous un mois.`,
        'Si vous estimez que nous avons mal fait notre travail, vous pouvez saisir l’autorité de protection des données du pays où vous résidez ou travaillez, ou de celui où la violation aurait eu lieu (art. 77 du RGPD) ; la liste des autorités figure sur edpb.europa.eu. Celle qui vous arrange le plus.',
      ] },
      { h: 'Comment supprimer votre compte', p: [`Vous pouvez supprimer votre compte vous-même : depuis l’application (Compte → Sécurité → Supprimer mon compte) ou depuis votre profil sur le web, en confirmant avec un code envoyé par e-mail. Si vous ne pouvez pas y accéder, écrivez à ${CO.email}. La page suivante explique pas à pas ce qui est effacé et ce qui est conservé.`], links: [{ t: 'Comment supprimer votre compte et vos données', href: '/legal/account-deletion' }] },
      { h: 'Cookies', p: ['Nous utilisons des cookies techniques nécessaires au fonctionnement et, seulement avec votre consentement, des cookies d’analyse et de marketing. Vous pouvez modifier ou retirer votre décision à tout moment depuis le lien en pied de page. Le détail, cookie par cookie, figure dans la politique de cookies.'] },
      { h: 'Décisions automatisées', p: ['Nous ne prenons aucune décision automatisée produisant des effets juridiques vous concernant ou vous affectant de manière significative. Aucun profilage à cette fin.'] },
      { h: 'Mineurs', p: ['La plateforme ne s’adresse pas aux mineurs et nous ne créons pas sciemment de comptes pour eux. Si nous en détectons un, nous le supprimons.'] },
    ],
  },
  de: {
    title: 'Datenschutzerklärung', updated: PRIVACY_UPDATED,
    intro: 'Welche deiner Daten wir verarbeiten, wozu, mit wem wir sie teilen und was du von uns verlangen kannst. Sie ist so geschrieben, dass man sie überprüfen kann: Wenn hier etwas nicht dem entspricht, was wir tun, ist das unser Fehler und wir wollen davon erfahren.',
    sections: [
      { h: 'Wer deine Daten verarbeitet', p: [`Verantwortlicher: ${CO.name}, EIN ${CO.taxId}, Anschrift ${addr('de')}, tätig unter dem Handelsnamen ${CO.brand}. Bei Datenschutzfragen oder zur Ausübung deiner Rechte schreibe an ${CO.email}.`] },
      { h: 'Welche Daten wir erheben', p: ['Aus deinem Konto: Vor- und Nachname, E-Mail, Telefon, Firma (falls angegeben), Land und Sprache. Aus deinen Bestellungen: Liefer- und Rechnungsadresse, Bestellinhalt und Zahlungshistorie. Aus dem, was du veröffentlichst: deine Bewertungen mit Anzeigename und Land. Aus der Nutzung: IP-Adresse, Gerät und besuchte Seiten. Besondere Datenkategorien (Gesundheit, Überzeugungen, Biometrie) fragen wir nicht ab und wollen wir nicht.'] },
      { h: 'Die mobile App und dein Gerät', p: ['Wenn du die NX036-App unter Android oder iOS nutzt, verarbeiten wir zusätzlich Folgendes. Push-Token: eine Kennung deines Geräts, die uns das Benachrichtigungssystem (Firebase Cloud Messaging von Google) liefert und die wir nur nutzen, um dir Hinweise zu deinen Bestellungen und Sendungen zu schicken; du kannst sie in den Telefoneinstellungen abschalten, und das Token wird beim Löschen deines Kontos entfernt.', 'Anmeldung mit Google: Wenn du dich mit deinem Google-Konto anmeldest, erhalten wir deinen Namen, deine E-Mail und die Kennung dieses Kontos, nur um dich zu identifizieren und es mit deinem NX036-Konto zu verknüpfen.', 'Installationskennung und Gerät: Die App sendet eine Installationskennung (X-Device-Id) sowie Modell und Betriebssystem deines Geräts (User-Agent). Wir nutzen sie, um deine offenen Sitzungen zu verwalten, dir deren Beenden zu ermöglichen und verdächtige Zugriffe zu erkennen: berechtigtes Interesse an der Sicherheit deines Kontos.', 'Angesehene Produkte und Favoriten: Wir speichern den Verlauf der von dir angesehenen Produkte und deine Favoriten, um sie dir in deinem Konto anzuzeigen. Du kannst sie jederzeit entfernen, und sie werden mit dem Konto gelöscht.'] },
      { h: 'Wozu und auf welcher Rechtsgrundlage', p: ['Konto anlegen und verwalten, Bestellungen abwickeln und versenden, abrechnen und dich betreuen: Vertragserfüllung. Rechnungsstellung und Steuerrecht: rechtliche Verpflichtung. Betrugsprävention und Sicherheit: berechtigtes Interesse. Nicht notwendige Cookies und Werbenachrichten: deine Einwilligung, jederzeit widerrufbar.'] },
      { h: 'Mit wem wir sie teilen', p: ['Mit den für den Service nötigen Dienstleistern, jeweils als Auftragsverarbeiter und nur mit dem Notwendigsten: Zahlungsdienste (Stripe, PayPal), Versand und Zoll, E-Mail und Infrastruktur. Wir verkaufen deine Daten nicht und geben sie nicht für Fremdwerbung weiter.'] },
      { h: 'Kartenzahlungen', p: ['Kartenzahlungen werden von Stripe verarbeitet. Zur Betrugsprävention kann Stripe während der Zahlung Daten deines Geräts und Browsers erheben (etwa die IP-Adresse oder Gerätekennungen), als Verantwortlicher dieser Verarbeitung und nach seiner eigenen Datenschutzerklärung (stripe.com/privacy).'] },
      { h: 'Deine Daten verlassen die Europäische Union', p: ['Bestellungen werden aus China versandt. Damit dein Paket ankommt, benötigt und erhält das Transportunternehmen deinen Namen, die vollständige Adresse, Postleitzahl, Telefonnummer und E-Mail. Das ist eine Übermittlung in ein Land ohne Angemessenheitsbeschluss, gestützt darauf, dass sie zur Erfüllung des von dir selbst gewünschten Kaufvertrags erforderlich ist (Art. 49 Abs. 1 lit. b DSGVO), abgesichert durch Standardvertragsklauseln mit dem Transportunternehmen. Ohne diese Übermittlung ist keine Zustellung möglich.'] },
      { h: 'Wie lange wir sie speichern', p: ['Kontodaten, solange du das Konto offen hältst. Rechnungen und Steuerdaten für die Fristen, die das anwendbare Steuer- und Handelsrecht vorschreibt (sechs Jahre), auch wenn du das Konto schließt: eine Pflicht, von der wir nicht abweichen können. Technische Sicherheitsprotokolle 12 Monate. Beim Löschen deines Kontos wird alles Übrige gelöscht oder unwiderruflich anonymisiert.'] },
      { h: 'Was du von uns verlangen kannst', p: [
        'Auskunft, Berichtigung, Löschung, Widerspruch gegen die Verarbeitung, Einschränkung und Mitnahme zu einem anderen Dienst (Datenübertragbarkeit). Ebenso den Widerruf jeder erteilten Einwilligung, ohne dass das Vorherige berührt wird.',
        `Du kannst dein Konto in deinem Profil selbst löschen, ohne jemanden zu fragen. Um eine Kopie deiner Daten anzufordern oder ein anderes Recht auszuüben, schreibe an ${CO.email}: Wir antworten innerhalb eines Monats.`,
        'Wenn du meinst, wir hätten unsere Arbeit nicht gut gemacht, kannst du dich bei der Datenschutzaufsichtsbehörde des Landes beschweren, in dem du wohnst oder arbeitest oder in dem der Verstoß stattgefunden haben soll (Art. 77 DSGVO); die Liste der Behörden findest du auf edpb.europa.eu. Ganz wie es dir leichter fällt.',
      ] },
      { h: 'So löschst du dein Konto', p: [`Du kannst dein Konto selbst löschen: in der App (Konto → Sicherheit → Mein Konto löschen) oder in deinem Profil im Web, bestätigt mit einem Code, den wir dir per E-Mail schicken. Wenn du keinen Zugang hast, schreibe an ${CO.email}. Die nächste Seite erklärt Schritt für Schritt, was gelöscht und was aufbewahrt wird.`], links: [{ t: 'So löschst du dein Konto und deine Daten', href: '/legal/account-deletion' }] },
      { h: 'Cookies', p: ['Wir verwenden technisch notwendige Cookies und, nur mit deiner Einwilligung, Analyse- und Marketing-Cookies. Du kannst deine Entscheidung jederzeit über den Link im Fußbereich ändern oder widerrufen. Die Einzelheiten, Cookie für Cookie, stehen in der Cookie-Richtlinie.'] },
      { h: 'Automatisierte Entscheidungen', p: ['Wir treffen keine automatisierten Entscheidungen mit rechtlicher Wirkung oder erheblicher Beeinträchtigung für dich. Kein Profiling zu diesem Zweck.'] },
      { h: 'Minderjährige', p: ['Die Plattform richtet sich nicht an Minderjährige, und wir legen für sie wissentlich keine Konten an. Entdecken wir eines, löschen wir es.'] },
    ],
  },
  it: {
    title: 'Informativa sulla privacy', updated: PRIVACY_UPDATED,
    intro: 'Quali tuoi dati trattiamo, per quale finalità, con chi li condividiamo e cosa puoi pretendere da noi. È scritta per poter essere verificata: se qualcosa qui non corrisponde a ciò che facciamo, è un nostro errore e vogliamo saperlo.',
    sections: [
      { h: 'Chi tratta i tuoi dati', p: [`Titolare: ${CO.name}, EIN ${CO.taxId}, con domicilio in ${addr('it')}, che opera con il nome commerciale ${CO.brand}. Per qualsiasi questione sulla privacy o per esercitare i tuoi diritti scrivi a ${CO.email}.`] },
      { h: 'Quali dati raccogliamo', p: ['Dal tuo account: nome e cognome, e-mail, telefono, azienda (se indicata), Paese e lingua. Dai tuoi ordini: indirizzo di spedizione e fatturazione, contenuto dell’ordine e storico dei pagamenti. Da ciò che pubblichi: le recensioni che scrivi, con il tuo nome visibile e il tuo Paese. Dall’utilizzo: indirizzo IP, dispositivo e pagine visitate. Non chiediamo né vogliamo dati particolari (salute, convinzioni, biometria).'] },
      { h: 'L’app mobile e il tuo dispositivo', p: ['Se usi l’app NX036 su Android o iOS, trattiamo inoltre quanto segue. Token delle notifiche push: un identificativo del tuo dispositivo fornito dal sistema di notifiche (Firebase Cloud Messaging, di Google), che usiamo solo per inviarti avvisi sui tuoi ordini e spedizioni; puoi disattivarle nelle impostazioni del telefono e il token viene eliminato quando cancelli l’account.', 'Accesso con Google: se scegli di accedere con il tuo account Google, riceviamo il tuo nome, la tua e-mail e l’identificativo di quell’account, solo per identificarti e collegarlo al tuo account NX036.', 'Identificativo di installazione e dispositivo: l’app invia un identificativo di installazione (X-Device-Id) e il modello e il sistema operativo del tuo dispositivo (User-Agent). Li usiamo per gestire le tue sessioni aperte, permetterti di chiuderle e rilevare accessi sospetti: legittimo interesse alla sicurezza del tuo account.', 'Prodotti visti e preferiti: conserviamo la cronologia dei prodotti che hai visto e quelli che segni come preferiti per mostrarteli nel tuo account. Puoi rimuoverli in qualsiasi momento e vengono eliminati con l’account.'] },
      { h: 'Perché e con quale base giuridica', p: ['Per creare e gestire il tuo account, elaborare e spedire gli ordini, incassarli e assisterti: esecuzione del contratto. Per adempiere agli obblighi di fatturazione e fiscali: obbligo di legge. Per prevenire frodi e garantire la sicurezza: legittimo interesse. Per i cookie non essenziali e le comunicazioni commerciali: il tuo consenso, revocabile in qualsiasi momento.'] },
      { h: 'Con chi li condividiamo', p: ['Con i fornitori necessari a erogare il servizio, ciascuno come responsabile del trattamento e solo con lo stretto indispensabile: gateway di pagamento (Stripe, PayPal), trasporto e dogana, e-mail e infrastruttura. Non vendiamo i tuoi dati né li cediamo per pubblicità di terzi.'] },
      { h: 'Pagamenti con carta', p: ['I pagamenti con carta sono elaborati da Stripe. Per prevenire le frodi, Stripe può raccogliere dati del tuo dispositivo e del browser (come l’indirizzo IP o identificativi del dispositivo) durante il pagamento, come titolare di quel trattamento e secondo la propria informativa sulla privacy (stripe.com/privacy).'] },
      { h: 'I tuoi dati escono dall’Unione europea', p: ['Gli ordini partono dalla Cina. Perché il pacco arrivi, il vettore ha bisogno — e riceve — di nome, indirizzo completo, CAP, telefono ed email. È un trasferimento internazionale verso un Paese privo di decisione di adeguatezza, fondato sulla necessità di eseguire il contratto di vendita che hai richiesto tu stesso (art. 49.1.b del GDPR) e sostenuto da clausole contrattuali tipo con il vettore. Senza quel trasferimento non c’è modo di consegnarti l’ordine.'] },
      { h: 'Per quanto tempo li conserviamo', p: ['I dati dell’account finché lo mantieni aperto. Le fatture e i dati fiscali per i termini previsti dalla normativa fiscale e commerciale applicabile (sei anni), anche se chiudi l’account: è un obbligo a cui non possiamo sottrarci. I log tecnici di sicurezza, 12 mesi. Quando elimini l’account, tutto il resto viene cancellato o anonimizzato in modo irreversibile.'] },
      { h: 'Cosa puoi pretendere da noi', p: [
        'Accedere ai tuoi dati, rettificarli, cancellarli, opporti al trattamento, chiederne la limitazione e portarli a un altro servizio (portabilità). Nonché revocare qualsiasi consenso prestato, senza pregiudizio per quanto già svolto.',
        `Puoi eliminare l’account da solo dal tuo profilo, senza chiedere il permesso a nessuno. Per richiedere una copia dei tuoi dati o esercitare qualsiasi altro diritto scrivi a ${CO.email}: rispondiamo entro un mese.`,
        'Se ritieni che non abbiamo svolto bene il nostro lavoro, puoi rivolgerti all’autorità di controllo per la protezione dei dati del Paese in cui risiedi o lavori, o in cui ritieni sia avvenuta la violazione (art. 77 del GDPR); l’elenco delle autorità è su edpb.europa.eu. Quella che ti è più comoda.',
      ] },
      { h: 'Come eliminare il tuo account', p: [`Puoi eliminare l’account da solo: dall’app (Account → Sicurezza → Elimina il mio account) o dal tuo profilo sul web, confermando con un codice che ti inviamo via email. Se non riesci ad accedere, scrivi a ${CO.email}. La pagina successiva spiega passo per passo cosa viene cancellato e cosa viene conservato.`], links: [{ t: 'Come eliminare il tuo account e i tuoi dati', href: '/legal/account-deletion' }] },
      { h: 'Cookie', p: ['Usiamo cookie tecnici necessari al funzionamento e, solo con il tuo consenso, cookie di analisi e marketing. Puoi modificare o revocare la tua decisione quando vuoi dal link nel piè di pagina. Il dettaglio, cookie per cookie, è nella cookie policy.'] },
      { h: 'Decisioni automatizzate', p: ['Non adottiamo decisioni automatizzate che producano effetti giuridici o che ti riguardino in modo significativo. Nessuna profilazione a tale scopo.'] },
      { h: 'Minori', p: ['La piattaforma non si rivolge a minori e non creiamo consapevolmente account per loro. Se ne rileviamo uno, lo eliminiamo.'] },
    ],
  },
  nl: {
    title: 'Privacybeleid', updated: PRIVACY_UPDATED,
    intro: 'Welke gegevens van jou we verwerken, waarvoor, met wie we ze delen en wat je van ons kunt eisen. Het is geschreven om gecontroleerd te worden: klopt iets hier niet met wat we doen, dan is dat onze fout en willen we het horen.',
    sections: [
      { h: 'Wie je gegevens verwerkt', p: [`Verwerkingsverantwoordelijke: ${CO.name}, EIN ${CO.taxId}, gevestigd te ${addr('nl')}, handelend onder de naam ${CO.brand}. Voor privacyvragen of om je rechten uit te oefenen, schrijf naar ${CO.email}.`] },
      { h: 'Welke gegevens we verzamelen', p: ['Uit je account: voor- en achternaam, e-mail, telefoon, bedrijf (indien opgegeven), land en taal. Uit je bestellingen: verzend- en factuuradres, bestelinhoud en betaalgeschiedenis. Uit wat je publiceert: de reviews die je schrijft, met je weergavenaam en land. Uit het gebruik: IP-adres, apparaat en bezochte pagina’s. We vragen geen bijzondere categorieën gegevens (gezondheid, overtuigingen, biometrie) en willen die ook niet.'] },
      { h: 'De mobiele app en je apparaat', p: ['Als je de NX036-app op Android of iOS gebruikt, verwerken we daarnaast het volgende. Pushmeldingstoken: een identificatie van je apparaat die het meldingssysteem (Firebase Cloud Messaging van Google) ons geeft en die we alleen gebruiken om je berichten over je bestellingen en zendingen te sturen; je kunt ze uitzetten in de instellingen van je telefoon en het token wordt verwijderd als je je account verwijdert.', 'Inloggen met Google: kies je ervoor in te loggen met je Google-account, dan ontvangen we je naam, je e-mail en de identificatie van dat account, alleen om je te identificeren en het aan je NX036-account te koppelen.', 'Installatie-ID en apparaat: de app stuurt een installatie-ID (X-Device-Id) en het model en besturingssysteem van je apparaat (User-Agent). We gebruiken ze om je openstaande sessies te beheren, je ze te laten beëindigen en verdachte toegang te herkennen: gerechtvaardigd belang bij de beveiliging van je account.', 'Bekeken producten en favorieten: we bewaren de geschiedenis van producten die je hebt bekeken en je favorieten om ze in je account te tonen. Je kunt ze op elk moment verwijderen en ze worden met het account gewist.'] },
      { h: 'Waarvoor en op welke rechtsgrond', p: ['Je account aanmaken en beheren, bestellingen verwerken en verzenden, innen en ondersteunen: uitvoering van de overeenkomst. Facturatie en belastingen: wettelijke verplichting. Fraudepreventie en beveiliging: gerechtvaardigd belang. Niet-essentiële cookies en commerciële berichten: jouw toestemming, altijd intrekbaar.'] },
      { h: 'Met wie we ze delen', p: ['Met de leveranciers die nodig zijn om je te bedienen, elk als verwerker en alleen met het strikt noodzakelijke: betaalproviders (Stripe, PayPal), transport en douane, e-mail en infrastructuur. We verkopen je gegevens niet en geven ze niet door voor advertenties van derden.'] },
      { h: 'Kaartbetalingen', p: ['Kaartbetalingen worden verwerkt door Stripe. Om fraude te voorkomen kan Stripe tijdens de betaling gegevens van je apparaat en browser verzamelen (zoals het IP-adres of apparaat-ID’s), als verantwoordelijke voor die verwerking en volgens zijn eigen privacybeleid (stripe.com/privacy).'] },
      { h: 'Je gegevens verlaten de Europese Unie', p: ['Bestellingen worden vanuit China verzonden. Om je pakket te bezorgen heeft de vervoerder je naam, volledige adres, postcode, telefoon en e-mail nodig — en ontvangt die ook. Dat is een internationale doorgifte naar een land zonder adequaatheidsbesluit, gebaseerd op de noodzaak om de door jou gevraagde koopovereenkomst uit te voeren (art. 49.1.b AVG) en ondersteund door modelcontractbepalingen met de vervoerder. Zonder die doorgifte is bezorging onmogelijk.'] },
      { h: 'Hoe lang we ze bewaren', p: ['Accountgegevens zolang je het account openhoudt. Facturen en fiscale gegevens gedurende de termijnen die het toepasselijke fiscale en handelsrecht voorschrijft (zes jaar), ook als je je account sluit: die plicht kunnen we niet omzeilen. Technische beveiligingslogs 12 maanden. Verwijder je je account, dan wordt al het overige gewist of onomkeerbaar geanonimiseerd.'] },
      { h: 'Wat je van ons kunt eisen', p: [
        'Inzage, correctie, wissing, bezwaar tegen verwerking, beperking en overdracht naar een andere dienst (dataportabiliteit). En het intrekken van elke gegeven toestemming, zonder gevolgen voor wat eerder gebeurde.',
        `Je kunt je account zelf verwijderen vanuit je profiel, zonder iemand om toestemming te vragen. Om een kopie van je gegevens op te vragen of een ander recht uit te oefenen: schrijf naar ${CO.email}; we antwoorden binnen een maand.`,
        'Vind je dat we ons werk niet goed hebben gedaan, dan kun je klagen bij de gegevensbeschermingsautoriteit van het land waar je woont of werkt, of waar de inbreuk volgens jou heeft plaatsgevonden (art. 77 AVG); de lijst van autoriteiten staat op edpb.europa.eu. Wat jou het beste uitkomt.',
      ] },
      { h: 'Je account verwijderen', p: [`Je kunt je account zelf verwijderen: in de app (Account → Beveiliging → Mijn account verwijderen) of in je profiel op het web, bevestigd met een code die we je mailen. Kun je er niet bij, schrijf dan naar ${CO.email}. De volgende pagina legt stap voor stap uit wat wordt gewist en wat wordt bewaard.`], links: [{ t: 'Je account en gegevens verwijderen', href: '/legal/account-deletion' }] },
      { h: 'Cookies', p: ['We gebruiken technisch noodzakelijke cookies en, alleen met jouw toestemming, analyse- en marketingcookies. Je kunt je keuze altijd wijzigen of intrekken via de link in de voettekst. De details, cookie voor cookie, staan in het cookiebeleid.'] },
      { h: 'Geautomatiseerde besluiten', p: ['We nemen geen geautomatiseerde besluiten met rechtsgevolgen voor jou of die je aanmerkelijk treffen. Geen profilering met dat doel.'] },
      { h: 'Minderjarigen', p: ['Het platform richt zich niet op minderjarigen en we maken bewust geen accounts voor hen aan. Vinden we er een, dan verwijderen we die.'] },
    ],
  },
}

// ========================================================================================= BORRADO DE CUENTA
// Página pública que exige Google Play en «Seguridad de los datos»: cómo se borra la cuenta y los datos,
// sin necesidad de sesión. Lo que dice aquí tiene que coincidir con la pantalla de baja (zona-de-peligro)
// y con la política de privacidad (plazo fiscal, correo de contacto).
export const ACCOUNT_DELETION: Record<string, DocContent> = {
  es: {
    title: 'Eliminar tu cuenta de NX036', updated: PRIVACY_UPDATED,
    intro: 'Cómo eliminar tu cuenta de la app y de la web de NX036, y qué pasa con tus datos. No tienes que justificarlo.',
    sections: [
      { h: 'Desde la app NX036', p: ['Abre la app NX036 e inicia sesión. Ve a Cuenta → Seguridad → Eliminar mi cuenta. Te enviaremos un código por correo electrónico: introdúcelo para confirmar. Al confirmarlo tu cuenta se cierra y no se puede deshacer.'] },
      { h: 'Desde la web', p: ['Inicia sesión en nx036.com, abre tu perfil y, al final de la página, en «Eliminar cuenta», pide el código que te llegará por correo y confírmalo. Si quieres una copia de tus datos, pídela antes escribiendo a support@nx036.com.'], links: [{ t: 'Ir a mi perfil', href: '/profile' }] },
      { h: 'Si no puedes acceder a tu cuenta', p: [`Escribe a ${CO.email} desde el correo con el que te registraste y dinos que quieres eliminar tu cuenta. Podemos pedirte algún dato para comprobar que eres tú. Te respondemos en un máximo de un mes.`] },
      { h: 'Qué se elimina', p: ['Tu nombre, correo, teléfono y empresa (los datos de tu cuenta quedan anonimizados), tus direcciones guardadas, tus favoritos, tu historial de productos vistos, tu cesta, tus avisos y preferencias, los tokens de notificaciones push de tus dispositivos y todas tus sesiones abiertas.'] },
      { h: 'Qué se conserva y durante cuánto tiempo', p: ['Las facturas y los datos fiscales de tus pedidos se conservan durante el plazo que exige la ley (seis años, según nuestra política de privacidad), aunque cierres la cuenta: es una obligación legal. Se guardan sin vincularlos a tus datos personales de la cuenta. Los registros técnicos de seguridad se conservan 12 meses.'], links: [{ t: 'Política de privacidad', href: '/legal/privacy' }] },
      { h: 'Saldo del monedero', p: ['Si tienes saldo en el monedero, úsalo o escríbenos antes de eliminar la cuenta: una vez eliminada ya no podrás acceder a él. Los movimientos del monedero se conservan como apuntes contables durante el plazo legal, sin datos que te identifiquen.'] },
    ],
  },
  en: {
    title: 'Delete your NX036 account', updated: PRIVACY_UPDATED,
    intro: 'How to delete your account from the NX036 app and website, and what happens to your data. You do not need to give a reason.',
    sections: [
      { h: 'From the NX036 app', p: ['Open the NX036 app and sign in. Go to Account → Security → Delete my account. We will email you a code: enter it to confirm. Once confirmed, your account is closed and this cannot be undone.'] },
      { h: 'From the website', p: ['Sign in at nx036.com, open your profile and, at the bottom of the page under “Delete account”, request the code that arrives by email and confirm it. If you want a copy of your data, ask for it first by writing to support@nx036.com.'], links: [{ t: 'Go to my profile', href: '/profile' }] },
      { h: 'If you cannot access your account', p: [`Write to ${CO.email} from the email address you registered with and tell us you want your account deleted. We may ask for some detail to check it is you. We answer within one month at most.`] },
      { h: 'What is deleted', p: ['Your name, email, phone and company (your account data is anonymised), your saved addresses, your favourites, your viewed-products history, your cart, your notices and preferences, the push notification tokens of your devices and all your open sessions.'] },
      { h: 'What is kept, and for how long', p: ['Invoices and tax data of your orders are kept for the period the law requires (six years, according to our privacy policy), even if you close the account: it is a legal obligation. They are kept without linking them to your personal account data. Technical security logs are kept for 12 months.'], links: [{ t: 'Privacy policy', href: '/legal/privacy' }] },
      { h: 'Wallet balance', p: ['If you have a wallet balance, use it or write to us before deleting the account: once deleted you can no longer access it. Wallet movements are kept as accounting records for the legal period, without data that identifies you.'] },
    ],
  },
  pt: {
    title: 'Eliminar a sua conta NX036', updated: PRIVACY_UPDATED,
    intro: 'Como eliminar a sua conta da app e do site da NX036, e o que acontece aos seus dados. Não precisa de justificar.',
    sections: [
      { h: 'A partir da app NX036', p: ['Abra a app NX036 e inicie sessão. Vá a Conta → Segurança → Eliminar a minha conta. Enviaremos um código por e-mail: introduza-o para confirmar. Ao confirmar, a conta é encerrada e não pode ser desfeita.'] },
      { h: 'A partir do site', p: ['Inicie sessão em nx036.com, abra o seu perfil e, no fim da página, em «Eliminar conta», peça o código que chegará por e-mail e confirme-o. Se quiser uma cópia dos seus dados, peça-a antes escrevendo para support@nx036.com.'], links: [{ t: 'Ir para o meu perfil', href: '/profile' }] },
      { h: 'Se não conseguir aceder à conta', p: [`Escreva para ${CO.email} a partir do e-mail com que se registou e diga-nos que quer eliminar a conta. Podemos pedir-lhe algum dado para confirmar que é você. Respondemos no prazo máximo de um mês.`] },
      { h: 'O que é eliminado', p: ['O seu nome, e-mail, telefone e empresa (os dados da conta ficam anonimizados), as moradas guardadas, os favoritos, o histórico de produtos vistos, o carrinho, os avisos e preferências, os tokens de notificações push dos seus dispositivos e todas as sessões abertas.'] },
      { h: 'O que se conserva e durante quanto tempo', p: ['As faturas e os dados fiscais das suas encomendas conservam-se durante o prazo exigido por lei (seis anos, segundo a nossa política de privacidade), mesmo que encerre a conta: é uma obrigação legal. Guardam-se sem as associar aos dados pessoais da conta. Os registos técnicos de segurança conservam-se 12 meses.'], links: [{ t: 'Política de privacidade', href: '/legal/privacy' }] },
      { h: 'Saldo da carteira', p: ['Se tem saldo na carteira, use-o ou escreva-nos antes de eliminar a conta: depois de eliminada já não poderá aceder a ele. Os movimentos da carteira conservam-se como registos contabilísticos durante o prazo legal, sem dados que o identifiquem.'] },
    ],
  },
  zh: {
    title: '删除您的 NX036 账户', updated: PRIVACY_UPDATED,
    intro: '如何在 NX036 应用和网站中删除账户，以及您的数据会如何处理。无需说明理由。',
    sections: [
      { h: '在 NX036 应用中', p: ['打开 NX036 应用并登录。进入 账户 → 安全 → 删除我的账户。我们会向您的邮箱发送验证码，输入验证码即可确认。确认后账户将被关闭，且无法撤销。'] },
      { h: '在网站上', p: ['登录 nx036.com，打开个人中心，在页面底部的“删除账户”处获取发送到邮箱的验证码并确认。如需您的数据副本，请先发送邮件至 support@nx036.com 索取。'], links: [{ t: '前往我的个人中心', href: '/profile' }] },
      { h: '如果无法登录账户', p: [`请使用注册时的邮箱发送邮件至 ${CO.email}，告知您希望删除账户。我们可能会要求您提供一些信息以核实身份。我们最迟会在一个月内答复。`] },
      { h: '会删除哪些数据', p: ['您的姓名、邮箱、电话和公司（账户数据将被匿名化）、已保存的地址、收藏、浏览过的商品记录、购物车、提醒与偏好、您设备的推送通知令牌，以及所有已登录的会话。'] },
      { h: '会保留哪些数据及保留多久', p: ['您订单的发票与税务数据会按法律要求的期限保存（根据我们的隐私政策为六年），即使您关闭账户也是如此：这是法定义务。保存时不会与您的账户个人数据相关联。技术安全日志保存 12 个月。'], links: [{ t: '隐私政策', href: '/legal/privacy' }] },
      { h: '钱包余额', p: ['如果您的钱包中有余额，请在删除账户前使用，或来信告知我们：账户删除后将无法再访问余额。钱包流水会作为会计记录在法定期限内保存，不含可识别您身份的数据。'] },
    ],
  },
  fr: {
    title: 'Supprimer votre compte NX036', updated: PRIVACY_UPDATED,
    intro: 'Comment supprimer votre compte depuis l’application et le site NX036, et ce qu’il advient de vos données. Vous n’avez pas à vous justifier.',
    sections: [
      { h: 'Depuis l’application NX036', p: ['Ouvrez l’application NX036 et connectez-vous. Allez dans Compte → Sécurité → Supprimer mon compte. Nous vous enverrons un code par e-mail : saisissez-le pour confirmer. Une fois confirmé, votre compte est fermé et cela ne peut pas être annulé.'] },
      { h: 'Depuis le site web', p: ['Connectez-vous sur nx036.com, ouvrez votre profil et, en bas de la page, sous « Supprimer le compte », demandez le code reçu par e-mail et confirmez-le. Si vous souhaitez une copie de vos données, demandez-la auparavant en écrivant à support@nx036.com.'], links: [{ t: 'Aller à mon profil', href: '/profile' }] },
      { h: 'Si vous ne pouvez pas accéder à votre compte', p: [`Écrivez à ${CO.email} depuis l’adresse e-mail avec laquelle vous vous êtes inscrit et dites-nous que vous souhaitez supprimer votre compte. Nous pouvons vous demander une information pour vérifier que c’est bien vous. Nous répondons sous un mois au plus.`] },
      { h: 'Ce qui est supprimé', p: ['Votre nom, e-mail, téléphone et société (les données du compte sont anonymisées), vos adresses enregistrées, vos favoris, votre historique de produits consultés, votre panier, vos alertes et préférences, les jetons de notifications push de vos appareils et toutes vos sessions ouvertes.'] },
      { h: 'Ce qui est conservé, et combien de temps', p: ['Les factures et les données fiscales de vos commandes sont conservées pendant la durée exigée par la loi (six ans, selon notre politique de confidentialité), même si vous fermez le compte : c’est une obligation légale. Elles sont conservées sans lien avec les données personnelles de votre compte. Les journaux techniques de sécurité sont conservés 12 mois.'], links: [{ t: 'Politique de confidentialité', href: '/legal/privacy' }] },
      { h: 'Solde du portefeuille', p: ['Si vous avez un solde dans le portefeuille, utilisez-le ou écrivez-nous avant de supprimer le compte : une fois supprimé, vous n’y aurez plus accès. Les mouvements du portefeuille sont conservés comme écritures comptables pendant la durée légale, sans données vous identifiant.'] },
    ],
  },
  de: {
    title: 'Dein NX036-Konto löschen', updated: PRIVACY_UPDATED,
    intro: 'So löschst du dein Konto in der NX036-App und auf der Website, und was mit deinen Daten geschieht. Du musst dich nicht rechtfertigen.',
    sections: [
      { h: 'In der NX036-App', p: ['Öffne die NX036-App und melde dich an. Gehe zu Konto → Sicherheit → Mein Konto löschen. Wir senden dir einen Code per E-Mail: gib ihn zur Bestätigung ein. Nach der Bestätigung ist dein Konto geschlossen, und das lässt sich nicht rückgängig machen.'] },
      { h: 'Auf der Website', p: ['Melde dich auf nx036.com an, öffne dein Profil und fordere unten auf der Seite unter „Konto löschen“ den Code an, der per E-Mail kommt, und bestätige ihn. Wenn du eine Kopie deiner Daten möchtest, fordere sie vorher per E-Mail an support@nx036.com an.'], links: [{ t: 'Zu meinem Profil', href: '/profile' }] },
      { h: 'Wenn du keinen Zugang zu deinem Konto hast', p: [`Schreibe an ${CO.email} von der E-Mail-Adresse, mit der du dich registriert hast, und teile uns mit, dass du dein Konto löschen möchtest. Wir können dich um eine Angabe bitten, um zu prüfen, dass du es bist. Wir antworten spätestens innerhalb eines Monats.`] },
      { h: 'Was gelöscht wird', p: ['Dein Name, deine E-Mail, Telefon und Firma (die Kontodaten werden anonymisiert), deine gespeicherten Adressen, deine Favoriten, dein Verlauf angesehener Produkte, dein Warenkorb, deine Hinweise und Einstellungen, die Push-Tokens deiner Geräte und alle offenen Sitzungen.'] },
      { h: 'Was aufbewahrt wird und wie lange', p: ['Rechnungen und steuerliche Daten deiner Bestellungen werden für die gesetzlich vorgeschriebene Dauer aufbewahrt (sechs Jahre laut unserer Datenschutzerklärung), auch wenn du das Konto schließt: Das ist eine gesetzliche Pflicht. Sie werden ohne Verknüpfung mit deinen persönlichen Kontodaten gespeichert. Technische Sicherheitsprotokolle werden 12 Monate aufbewahrt.'], links: [{ t: 'Datenschutzerklärung', href: '/legal/privacy' }] },
      { h: 'Guthaben im Wallet', p: ['Wenn du Guthaben im Wallet hast, nutze es oder schreibe uns, bevor du das Konto löschst: Nach der Löschung kommst du nicht mehr daran. Die Wallet-Buchungen werden für die gesetzliche Dauer als Buchhaltungsbelege aufbewahrt, ohne Daten, die dich identifizieren.'] },
    ],
  },
  it: {
    title: 'Elimina il tuo account NX036', updated: PRIVACY_UPDATED,
    intro: 'Come eliminare il tuo account dall’app e dal sito NX036, e cosa succede ai tuoi dati. Non devi giustificarti.',
    sections: [
      { h: 'Dall’app NX036', p: ['Apri l’app NX036 e accedi. Vai su Account → Sicurezza → Elimina il mio account. Ti invieremo un codice via e-mail: inseriscilo per confermare. Una volta confermato, l’account viene chiuso e l’operazione non può essere annullata.'] },
      { h: 'Dal sito web', p: ['Accedi a nx036.com, apri il tuo profilo e, in fondo alla pagina, sotto «Elimina account», richiedi il codice che arriva via e-mail e confermalo. Se vuoi una copia dei tuoi dati, richiedila prima scrivendo a support@nx036.com.'], links: [{ t: 'Vai al mio profilo', href: '/profile' }] },
      { h: 'Se non riesci ad accedere al tuo account', p: [`Scrivi a ${CO.email} dall’e-mail con cui ti sei registrato e dicci che vuoi eliminare l’account. Potremmo chiederti qualche dato per verificare che sei tu. Rispondiamo entro un mese al massimo.`] },
      { h: 'Cosa viene eliminato', p: ['Il tuo nome, e-mail, telefono e azienda (i dati dell’account vengono anonimizzati), i tuoi indirizzi salvati, i preferiti, la cronologia dei prodotti visti, il carrello, gli avvisi e le preferenze, i token delle notifiche push dei tuoi dispositivi e tutte le sessioni aperte.'] },
      { h: 'Cosa viene conservato e per quanto tempo', p: ['Le fatture e i dati fiscali dei tuoi ordini vengono conservati per il periodo richiesto dalla legge (sei anni, secondo la nostra informativa sulla privacy), anche se chiudi l’account: è un obbligo di legge. Sono conservati senza collegarli ai dati personali dell’account. I registri tecnici di sicurezza si conservano 12 mesi.'], links: [{ t: 'Informativa sulla privacy', href: '/legal/privacy' }] },
      { h: 'Saldo del portafoglio', p: ['Se hai un saldo nel portafoglio, usalo o scrivici prima di eliminare l’account: una volta eliminato non potrai più accedervi. I movimenti del portafoglio vengono conservati come scritture contabili per il periodo di legge, senza dati che ti identifichino.'] },
    ],
  },
  nl: {
    title: 'Je NX036-account verwijderen', updated: PRIVACY_UPDATED,
    intro: 'Hoe je je account in de NX036-app en op de website verwijdert, en wat er met je gegevens gebeurt. Je hoeft geen reden op te geven.',
    sections: [
      { h: 'In de NX036-app', p: ['Open de NX036-app en log in. Ga naar Account → Beveiliging → Mijn account verwijderen. We sturen je een code per e-mail: voer die in om te bevestigen. Na bevestiging is je account gesloten en dat kan niet ongedaan worden gemaakt.'] },
      { h: 'Op de website', p: ['Log in op nx036.com, open je profiel en vraag onderaan de pagina onder “Account verwijderen” de code aan die per e-mail komt en bevestig die. Wil je een kopie van je gegevens, vraag die dan eerst op via support@nx036.com.'], links: [{ t: 'Naar mijn profiel', href: '/profile' }] },
      { h: 'Als je niet bij je account kunt', p: [`Schrijf naar ${CO.email} vanaf het e-mailadres waarmee je je hebt geregistreerd en laat weten dat je je account wilt verwijderen. We kunnen je om een gegeven vragen om te controleren dat jij het bent. We antwoorden uiterlijk binnen een maand.`] },
      { h: 'Wat wordt verwijderd', p: ['Je naam, e-mail, telefoon en bedrijf (de accountgegevens worden geanonimiseerd), je opgeslagen adressen, je favorieten, je geschiedenis van bekeken producten, je winkelmand, je meldingen en voorkeuren, de pushtokens van je apparaten en al je openstaande sessies.'] },
      { h: 'Wat wordt bewaard en hoelang', p: ['Facturen en fiscale gegevens van je bestellingen worden bewaard gedurende de wettelijk vereiste termijn (zes jaar, volgens ons privacybeleid), ook als je het account sluit: dat is een wettelijke verplichting. Ze worden bewaard zonder koppeling aan je persoonlijke accountgegevens. Technische beveiligingslogs worden 12 maanden bewaard.'], links: [{ t: 'Privacybeleid', href: '/legal/privacy' }] },
      { h: 'Wallet-saldo', p: ['Heb je saldo in de wallet, gebruik het dan of schrijf ons voordat je het account verwijdert: na verwijdering kom je er niet meer bij. Wallet-boekingen worden als boekhoudkundige posten bewaard gedurende de wettelijke termijn, zonder gegevens die jou identificeren.'] },
    ],
  },
}

// ============================================================================================ COOKIES
// Cada fila describe una cookie que el código pone DE VERDAD. Antes la política hablaba de categorías
// en abstracto y mencionaba cookies de terceros para publicidad que no existen: la normativa exige el
// detalle (nombre, titular, finalidad, duración) y anunciar lo que no se usa es tan incorrecto como
// callar lo que sí.
export interface CookieRow { name: string; owner: string; purpose: string; duration: string; category: string }

export const TERMS: Record<string, DocContent> = {
  es: {
    title: 'Términos y condiciones de uso', updated: LEGAL_UPDATED,
    intro: 'Estos términos regulan el acceso y el uso de la plataforma NX036 y forman un contrato entre tú y nosotros. Léelos: al crear una cuenta declaras haberlos leído y aceptado. Están escritos para poder comprobarse — si algo de aquí no se corresponde con lo que hacemos, es un error nuestro y queremos saberlo.',
    sections: [
      { h: 'Quiénes somos', p: [`El titular de la plataforma es ${CO.name}, con EIN ${CO.taxId} y domicilio en ${addr('es')}, que opera bajo el nombre comercial NX036. Puedes escribirnos en cualquier momento a ${CO.email}.`] },
      { h: 'A quién se aplican estos términos', p: [
        'La plataforma la usan dos tipos de clientes muy distintos y no se les puede aplicar lo mismo, así que estos términos distinguen expresamente entre ambos:',
        'Eres CONSUMIDOR si compras para tu uso personal, fuera de cualquier actividad profesional o empresarial. Te amparan íntegramente los derechos de la normativa de consumo, y nada de este contrato los limita ni los sustituye. Las secciones que te reconocen esos derechos prevalecen sobre cualquier otra que pudiera contradecirlas.',
        'Eres EMPRESA O REVENDEDOR si actúas en el marco de una actividad profesional, lo que incluye a quien compra para revender, integra la plataforma con su propia tienda o usa nuestra API. En ese caso no te aplican los derechos de consumo —porque legalmente no eres consumidor— y sí te aplican las obligaciones específicas de la sección correspondiente.',
        'Si tienes dudas sobre en qué categoría estás, escríbenos antes de contratar. En caso de conflicto interpretativo, y cuando concurran indicios de ambas condiciones, se aplicará el régimen de consumidor por ser el más protector.',
      ] },
      { h: 'Qué es la plataforma y qué no es', p: [
        'NX036 es una plataforma tecnológica que da acceso a un catálogo de productos de proveedores, gestiona los pedidos y coordina su envío y su despacho aduanero.',
        'Cuando el pedido lo hace un consumidor en nuestro escaparate, actuamos como vendedor y respondemos como tal frente a él, con todo lo que eso implica.',
        'Cuando un revendedor usa la plataforma para servir pedidos a SUS clientes, la venta a esos clientes finales es suya, no nuestra: nosotros le vendemos a él y le prestamos el servicio logístico. Es él quien contrata con su comprador, quien emite su factura, quien atiende su postventa y quien responde de las obligaciones legales de esa venta.',
        'No fabricamos los productos. Cuando la normativa exige identificar a un operador económico o al fabricante, esa información figura en la ficha de cada producto y en la factura.',
      ] },
      { h: 'Tu cuenta', p: [
        'Para usar la plataforma necesitas una cuenta, ser mayor de edad y tener capacidad para contratar. Los datos que nos facilites deben ser veraces y estar al día; si dejan de serlo, actualízalos.',
        'Eres responsable de la confidencialidad de tus credenciales y de la actividad que se realice con tu cuenta. Si sospechas de un acceso no autorizado, avísanos de inmediato y cambia tu contraseña. Ofrecemos verificación en dos pasos y te recomendamos activarla.',
        'Una cuenta es personal e intransferible. No puedes cederla, revenderla ni compartir el acceso con terceros ajenos a tu organización.',
      ] },
      { h: 'Precios, pagos e impuestos', p: [
        'Los precios se muestran en la divisa que tengas activa, con el IVA incluido en los países donde nos encargamos de pagarlo. Antes de confirmar ves el total con el coste de envío, y ese es el importe que se te cobra.',
        'Los pagos se procesan a través de proveedores especializados (Stripe, PayPal) o con el saldo de tu monedero. No almacenamos los datos completos de tu tarjeta.',
        'Los precios pueden cambiar en cualquier momento, pero nunca con efecto retroactivo: el pedido ya confirmado mantiene el precio al que se confirmó. Las suscripciones se renuevan según el periodo contratado hasta que las canceles.',
        'En los países donde el IVA de importación se paga al recibir el paquete, el precio no lo incluye: te mostramos un importe estimado antes de pagar, no se suma al total y la cantidad exacta la fija la aduana. Los aranceles que cobremos nosotros se muestran antes de pagar. Si el destino exige trámites adicionales que dependan del destinatario, te lo indicaremos.',
      ] },
      { h: 'Pedidos, envíos y aduanas', p: [
        'Un pedido queda perfeccionado cuando lo confirmamos, no antes. Podemos rechazar o cancelar un pedido —devolviendo íntegramente lo cobrado— si el producto ha dejado de estar disponible, si hay un error manifiesto de precio, si el destino no es servible o si detectamos un uso fraudulento.',
        'Los plazos de entrega que mostramos son estimaciones basadas en la información del transportista, no compromisos de fecha cierta, salvo que expresamente se indique lo contrario.',
        'Los envíos internacionales están sujetos a los controles aduaneros del país de destino. Para que el paquete llegue, el transportista y las autoridades reciben los datos del destinatario y de la mercancía, tal y como se detalla en la política de privacidad.',
        'Algunos productos no pueden enviarse a determinados destinos por restricciones legales o del transportista. La plataforma no permite completar esos pedidos.',
        'En los envíos a la Unión Europea se liquida en aduana un arancel fijo por artículo. El transportista lo cobra al dar entrada al paquete y no lo reintegra después por ningún motivo. Si ejerces tu derecho de desistimiento, ese coste lo asumimos nosotros y no afecta a tu reembolso. Si la devolución se produce porque rechazas el paquete, porque la dirección facilitada es incorrecta o porque la entrega falla por causas que te sean imputables, el arancel se descuenta del importe a devolver.',
      ] },
      { h: 'Si eres consumidor: tus derechos', p: [
        `Tienes derecho a desistir del contrato en el plazo de CATORCE (14) días naturales desde que recibes el producto, sin necesidad de justificarlo y sin penalización. Puedes comunicárnoslo por cualquier medio inequívoco, incluido un correo a ${CO.email}. Los detalles y las excepciones legales están en nuestra política de desistimiento.`,
        'Los productos cuentan con la garantía legal de conformidad que reconoce la normativa de la Unión Europea (Directiva (UE) 2019/771): como mínimo DOS (2) años desde la entrega, y más si la ley de tu país de residencia la amplía (en España, por ejemplo, son TRES (3) años). Si el producto no es conforme, tienes derecho a su reparación o sustitución y, cuando proceda, a la rebaja del precio o a la resolución del contrato. Durante el primer año como mínimo —y durante más tiempo en los países cuya ley así lo prevé— se presume que la falta de conformidad ya existía en la entrega, de modo que no tienes que demostrarlo.',
        'Ninguna cláusula de estos términos limita, excluye ni condiciona estos derechos. Si alguna pudiera interpretarse en ese sentido, se tendrá por no puesta en lo que a ti respecta.',
        'Si algo no se ha resuelto a tu satisfacción, puedes acudir a una entidad de resolución alternativa de litigios (RAL) acreditada, a la red de Centros Europeos del Consumidor (ECC-Net) si compras desde otro país de la Unión, o a las autoridades de consumo de tu país de residencia.',
      ] },
      { h: 'Si eres empresa o revendedor: tus obligaciones', p: [
        'Cuando revendes a tus propios clientes, TÚ eres el vendedor frente a ellos. Te corresponde a ti informarles conforme a la normativa aplicable, emitir la factura, atender su desistimiento y su garantía legal, y cumplir las obligaciones fiscales de esa venta.',
        'Te comprometes a describir los productos de forma veraz y a no atribuirles características, certificaciones u orígenes que no tengan, así como a respetar los derechos de marca y de propiedad intelectual de terceros en tus materiales de venta.',
        'INDEMNIDAD. Nos mantendrás indemnes —a nosotros, a nuestro personal y a nuestros proveedores— frente a cualquier reclamación, sanción, daño o gasto, incluidos los honorarios razonables de defensa jurídica, que traiga causa de tu incumplimiento de estos términos, de la normativa aplicable a tu actividad, o de la relación entre tú y tus clientes finales. Esta obligación subsiste tras la terminación del contrato.',
        'Si integras la plataforma mediante nuestra API o nuestros conectores, respetarás los límites de uso publicados y no la emplearás para replicar el catálogo con fines ajenos a la reventa pactada.',
      ] },
      { h: 'Qué pasa si algo sale mal', p: [
        `Si el pedido no llega, llega dañado, llega incompleto o no se corresponde con lo pedido, comunícanoslo desde tu cuenta o escribiendo a ${CO.email}, indicando el número de pedido. Cuanto antes nos llegue, antes podremos reclamar al transportista, que tiene plazos propios.`,
        'Abriremos una incidencia y te informaremos de su curso. Según el caso, la solución será el reenvío del producto, su sustitución o el reembolso de lo pagado; cuando la responsabilidad sea del transportista, gestionaremos la reclamación con él.',
        'Los reembolsos se realizan al mismo medio de pago que usaste, salvo que acordemos otro. El plazo depende de tu entidad, no de nosotros, una vez emitida la orden.',
        'Si el problema es una interrupción del servicio o un error de la plataforma, comunícanoslo igual: las incidencias técnicas también se registran y se responden.',
      ] },
      { h: 'Nuestra responsabilidad', p: [
        'Respondemos del correcto cumplimiento de las obligaciones que asumimos en estos términos, conforme a la ley aplicable.',
        'NADA DE ESTE CONTRATO EXCLUYE NI LIMITA nuestra responsabilidad por dolo, por negligencia grave, por daños personales, por la responsabilidad derivada de productos defectuosos, ni por cualquier otra que la ley no permita excluir. Cualquier limitación de esta sección se entiende sujeta a ese límite.',
        'Frente a CLIENTES QUE NO SON CONSUMIDORES y en la máxima medida permitida por la ley: no respondemos del lucro cesante, la pérdida de negocio, de clientela, de datos o de oportunidad, ni de daños indirectos o consecuenciales; y nuestra responsabilidad total acumulada por cualquier reclamación queda limitada al importe que nos hayas abonado en los doce meses anteriores al hecho que la origine.',
        'No respondemos del uso que hagas de la plataforma en contra de estos términos o de la ley, ni de las obligaciones que te correspondan a ti frente a tus propios clientes.',
      ] },
      { h: 'Disponibilidad del servicio', p: [
        'Trabajamos para que la plataforma esté disponible de forma continuada, pero no garantizamos una disponibilidad ininterrumpida ni libre de errores. Puede haber paradas por mantenimiento, actualizaciones o causas ajenas a nosotros.',
        'Cuando el mantenimiento sea programado y vaya a afectar al servicio, procuraremos avisar con antelación razonable y realizarlo en las franjas de menor uso.',
        'Podemos modificar, suspender o retirar funcionalidades. Si una modificación te perjudica de forma sustancial y tienes una suscripción en vigor, podrás cancelarla con reembolso de la parte no consumida.',
      ] },
      { h: 'Uso aceptable y suspensión', p: [
        'No puedes usar la plataforma para fines ilícitos, para vulnerar derechos de terceros, para introducir código malicioso, para intentar acceder a datos o cuentas ajenas, ni para realizar ingeniería inversa, extracción masiva de datos o cualquier uso que degrade el servicio.',
        'Podemos suspender o cerrar una cuenta que incumpla estos términos o la ley, o cuando exista una sospecha fundada de fraude. Salvo que la urgencia o la ley lo impidan, te avisaremos antes e indicaremos el motivo, y podrás alegar lo que estimes oportuno.',
        'La suspensión no te libera de las cantidades ya devengadas ni afecta a los pedidos en curso, que se completarán o se reembolsarán según corresponda.',
      ] },
      { h: 'Propiedad intelectual', p: [
        'La plataforma, su software, su diseño, sus marcas y los contenidos que elaboramos son nuestros o de quienes nos han licenciado su uso. Tu cuenta te da derecho a usar el servicio, no a apropiarte de ninguno de esos elementos.',
        'Las imágenes y descripciones del catálogo se ponen a tu disposición para vender los productos adquiridos a través de la plataforma. Ese uso no te convierte en titular de derecho alguno sobre ellas ni te autoriza a emplearlas con otros fines.',
        'Los contenidos que tú aportes siguen siendo tuyos; al publicarlos nos concedes la licencia estrictamente necesaria para prestarte el servicio.',
      ] },
      { h: 'Fuerza mayor', p: [
        'No responderemos del incumplimiento o del retraso que traiga causa de circunstancias fuera de nuestro control razonable: catástrofes naturales, conflictos armados, disturbios, epidemias, huelgas ajenas a nuestra plantilla, decisiones de autoridades, cierres de fronteras o de aduanas, fallos generalizados de redes de telecomunicaciones o de suministro eléctrico.',
        'Si la circunstancia se prolonga más de treinta días, cualquiera de las partes podrá resolver el contrato afectado, con reembolso de lo pagado y no prestado. Esta cláusula no ampara la simple dificultad económica ni el encarecimiento de los costes.',
      ] },
      { h: 'Duración, baja y cancelación', p: [
        'El contrato está en vigor mientras mantengas tu cuenta. Puedes darte de baja cuando quieras desde tu perfil, sin dar explicaciones y sin penalización.',
        'La baja no cancela por sí sola una suscripción en curso ni los pedidos ya confirmados. Conservamos la documentación fiscal el tiempo que exige la ley, según se detalla en la política de privacidad.',
        'Las cláusulas que por su naturaleza deban sobrevivir a la terminación —indemnidad, responsabilidad, propiedad intelectual, ley aplicable y jurisdicción— seguirán en vigor.',
      ] },
      { h: 'Cambios en estos términos', p: [
        'Podemos modificar estos términos para adaptarlos a cambios legales, técnicos o del servicio. Publicaremos la nueva versión con su fecha y avisaremos por correo electrónico a todas las cuentas activas.',
        'Si no estás de acuerdo con la nueva versión, puedes darte de baja antes de que empiece a aplicarse. Los pedidos confirmados con anterioridad se rigen por la versión vigente cuando se confirmaron.',
      ] },
      { h: 'Nulidad parcial', p: ['Si una autoridad competente declara nula o inaplicable alguna cláusula, esa cláusula se sustituirá por otra válida de efecto equivalente en lo que la ley permita, y el resto del contrato seguirá siendo plenamente vigente.'] },
      { h: 'Ley aplicable y resolución de conflictos', p: [
        'Estos términos se rigen por la legislación del Estado de Wyoming (Estados Unidos), donde está constituida la sociedad titular, sin perjuicio de las normas imperativas que resulten aplicables.',
        'Si eres CONSUMIDOR, esta elección no te priva de la protección que te otorgan las normas imperativas de tu país de residencia habitual (Reglamento (CE) n.º 593/2008, «Roma I», art. 6). Si resides en la Unión Europea, podrás demandarnos ante los tribunales de tu domicilio y solo ante ellos podremos demandarte (Reglamento (UE) n.º 1215/2012, «Bruselas I bis»).',
        'Si NO eres consumidor, las partes se someten a los juzgados y tribunales competentes del Estado de Wyoming (Estados Unidos), con renuncia a cualquier otro fuero que pudiera corresponderles.',
        `Antes de acudir a los tribunales te pedimos que nos escribas a ${CO.email}: la mayoría de los problemas se resuelven así, y más rápido.`,
      ] },
    ],
  },
  en: {
    title: 'Terms and conditions of use', updated: LEGAL_UPDATED,
    intro: 'These terms govern access to and use of the NX036 platform and form a contract between you and us. Please read them: by creating an account you confirm you have read and accepted them. They are written to be checked — if anything here does not match what we actually do, that is our mistake and we want to hear about it.',
    sections: [
      { h: 'Who we are', p: [`The platform is operated by ${CO.name}, EIN ${CO.taxId}, with address at ${addr('en')}, trading under the name NX036. You can write to us at any time at ${CO.email}.`] },
      { h: 'Who these terms apply to', p: [
        'Two very different kinds of customer use the platform and the same rules cannot apply to both, so these terms distinguish between them expressly:',
        'You are a CONSUMER if you buy for your personal use, outside any professional or business activity. Consumer protection law applies to you in full, and nothing in this contract limits or replaces it. The sections recognising those rights prevail over any other that might contradict them.',
        'You are a BUSINESS OR RESELLER if you act within a professional activity, which includes buying to resell, integrating the platform with your own shop, or using our API. In that case consumer rights do not apply to you —because in law you are not a consumer— and the specific obligations of the relevant section do.',
        'If you are unsure which category you fall into, write to us before contracting. Where there is a dispute over interpretation, and indications of both conditions are present, the consumer regime will apply as the more protective one.',
      ] },
      { h: 'What the platform is and what it is not', p: [
        'NX036 is a technology platform that gives access to a catalogue of supplier products, manages orders and coordinates their shipping and customs clearance.',
        'When the order is placed by a consumer in our own storefront, we act as the seller and we answer as such, with everything that entails.',
        'When a reseller uses the platform to fulfil orders for THEIR customers, the sale to those end customers is theirs, not ours: we sell to the reseller and provide the logistics service. It is the reseller who contracts with their buyer, issues their invoice, handles their after-sales and answers for the legal obligations of that sale.',
        'We do not manufacture the products. Where the law requires an economic operator or the manufacturer to be identified, that information appears on each product page and on the invoice.',
      ] },
      { h: 'Your account', p: [
        'To use the platform you need an account, to be of legal age and to have capacity to contract. The details you give us must be truthful and up to date; if they stop being so, update them.',
        'You are responsible for keeping your credentials confidential and for the activity carried out with your account. If you suspect unauthorised access, tell us immediately and change your password. We offer two-step verification and we recommend enabling it.',
        'An account is personal and non-transferable. You may not assign it, resell it or share access with third parties outside your organisation.',
      ] },
      { h: 'Prices, payments and taxes', p: [
        'Prices are shown in your active currency, with VAT included in the countries where we take care of paying it. Before you confirm you see the total with shipping, and that is the amount you are charged.',
        'Payments are processed through specialised providers (Stripe, PayPal) or with your wallet balance. We do not store your full card details.',
        'Prices may change at any time, but never retroactively: an order already confirmed keeps the price at which it was confirmed. Subscriptions renew for the contracted period until you cancel them.',
        'In countries where import VAT is paid on delivery, the price does not include it: we show you an estimated amount before you pay, it is not added to the total, and customs sets the exact figure. Any duties we charge are shown before you pay. If the destination requires additional formalities from the recipient, we will tell you.',
      ] },
      { h: 'Orders, shipping and customs', p: [
        'An order is concluded when we confirm it, not before. We may reject or cancel an order —refunding in full what was charged— if the product is no longer available, if there is a manifest pricing error, if the destination cannot be served, or if we detect fraudulent use.',
        'Delivery times we display are estimates based on carrier information, not firm date commitments, unless expressly stated otherwise.',
        'International shipments are subject to the customs controls of the destination country. For the parcel to arrive, the carrier and the authorities receive the recipient\'s and the goods\' details, as set out in the privacy policy.',
        'Some products cannot be shipped to certain destinations because of legal or carrier restrictions. The platform does not allow such orders to be completed.',
        'Shipments to the European Union are charged a fixed per-item customs duty. The carrier collects it when the parcel is checked in and does not refund it afterwards for any reason. If you exercise your right of withdrawal, we absorb that cost and your refund is unaffected. If the return happens because you refuse the parcel, because the address you provided is incorrect, or because delivery fails for reasons attributable to you, the duty is deducted from the amount refunded.',
      ] },
      { h: 'If you are a consumer: your rights', p: [
        `You have the right to withdraw from the contract within FOURTEEN (14) calendar days of receiving the product, without giving any reason and without penalty. You may tell us by any unequivocal means, including an email to ${CO.email}. The details and the statutory exceptions are in our withdrawal policy.`,
        'Products carry the statutory guarantee of conformity recognised by European Union law (Directive (EU) 2019/771): at least TWO (2) years from delivery, and longer if the law of your country of residence extends it (in Spain, for example, it is THREE (3) years). If the product is not in conformity, you are entitled to have it repaired or replaced and, where appropriate, to a price reduction or to terminate the contract. For at least the first year —and for longer in the countries whose law so provides— the lack of conformity is presumed to have existed at delivery, so you do not have to prove it.',
        'No clause in these terms limits, excludes or conditions those rights. If any could be read that way, it shall be treated as not written as far as you are concerned.',
        'If something has not been resolved to your satisfaction, you may turn to an accredited alternative dispute resolution (ADR) body, to the European Consumer Centres Network (ECC-Net) if you buy from another EU country, or to the consumer authorities of your country of residence.',
      ] },
      { h: 'If you are a business or reseller: your obligations', p: [
        'When you resell to your own customers, YOU are the seller towards them. It is for you to inform them as the applicable law requires, to issue the invoice, to handle their withdrawal and statutory guarantee, and to meet the tax obligations of that sale.',
        'You undertake to describe the products truthfully and not to attribute to them characteristics, certifications or origins they do not have, and to respect third-party trademark and intellectual property rights in your sales materials.',
        'INDEMNITY. You shall hold us harmless —us, our staff and our suppliers— against any claim, penalty, damage or expense, including reasonable legal defence costs, arising from your breach of these terms, of the law applicable to your activity, or from the relationship between you and your end customers. This obligation survives termination of the contract.',
        'If you integrate the platform through our API or our connectors, you will respect the published usage limits and will not use it to replicate the catalogue for purposes other than the agreed resale.',
      ] },
      { h: 'What happens if something goes wrong', p: [
        `If the order does not arrive, arrives damaged, arrives incomplete or does not match what was ordered, tell us from your account or by writing to ${CO.email}, quoting the order number. The sooner we hear, the sooner we can claim against the carrier, who has deadlines of its own.`,
        'We will open an incident and keep you informed of its progress. Depending on the case, the remedy will be reshipment, replacement or refund of what you paid; where the carrier is responsible, we will handle the claim with them.',
        'Refunds are made to the same payment method you used, unless we agree otherwise. The timing depends on your bank, not on us, once the order has been issued.',
        'If the problem is a service interruption or a platform error, tell us just the same: technical incidents are logged and answered too.',
      ] },
      { h: 'Our liability', p: [
        'We are liable for properly performing the obligations we assume in these terms, in accordance with applicable law.',
        'NOTHING IN THIS CONTRACT EXCLUDES OR LIMITS our liability for wilful misconduct, gross negligence, personal injury, liability for defective products, or any other liability the law does not permit to be excluded. Any limitation in this section is subject to that boundary.',
        'Towards CUSTOMERS WHO ARE NOT CONSUMERS and to the fullest extent permitted by law: we are not liable for loss of profit, loss of business, of goodwill, of data or of opportunity, nor for indirect or consequential damages; and our total aggregate liability for any claim is limited to the amount you have paid us in the twelve months preceding the event giving rise to it.',
        'We are not liable for your use of the platform contrary to these terms or to the law, nor for the obligations that fall on you towards your own customers.',
      ] },
      { h: 'Service availability', p: [
        'We work to keep the platform continuously available, but we do not guarantee uninterrupted or error-free availability. There may be downtime for maintenance, updates or causes beyond our control.',
        'Where maintenance is scheduled and will affect the service, we will try to give reasonable notice and to carry it out during low-usage periods.',
        'We may modify, suspend or withdraw features. If a change substantially harms you and you hold a current subscription, you may cancel it with a refund of the unused portion.',
      ] },
      { h: 'Acceptable use and suspension', p: [
        'You may not use the platform for unlawful purposes, to infringe third-party rights, to introduce malicious code, to attempt to access other people\'s data or accounts, or to carry out reverse engineering, mass data extraction or any use that degrades the service.',
        'We may suspend or close an account that breaches these terms or the law, or where there is a well-founded suspicion of fraud. Unless urgency or the law prevents it, we will notify you beforehand stating the reason, and you may make whatever representations you see fit.',
        'Suspension does not release you from amounts already accrued, nor does it affect orders in progress, which will be completed or refunded as appropriate.',
      ] },
      { h: 'Intellectual property', p: [
        'The platform, its software, design, trademarks and the content we produce belong to us or to those who have licensed their use to us. Your account gives you the right to use the service, not to appropriate any of those elements.',
        'Catalogue images and descriptions are made available to you in order to sell the products acquired through the platform. That use does not make you the owner of any right over them nor authorise you to use them for other purposes.',
        'Content you contribute remains yours; by publishing it you grant us the licence strictly necessary to provide the service to you.',
      ] },
      { h: 'Force majeure', p: [
        'We will not be liable for failure or delay caused by circumstances beyond our reasonable control: natural disasters, armed conflict, civil unrest, epidemics, strikes outside our own workforce, decisions of authorities, border or customs closures, or widespread failures of telecommunications networks or of electricity supply.',
        'If the circumstance lasts more than thirty days, either party may terminate the affected contract, with a refund of what has been paid and not provided. This clause does not cover mere economic hardship or increased costs.',
      ] },
      { h: 'Duration, closing your account and cancellation', p: [
        'The contract is in force for as long as you keep your account. You may close it whenever you wish from your profile, without giving reasons and without penalty.',
        'Closing your account does not by itself cancel a current subscription or orders already confirmed. We keep tax documentation for as long as the law requires, as detailed in the privacy policy.',
        'Clauses which by their nature must survive termination —indemnity, liability, intellectual property, governing law and jurisdiction— will remain in force.',
      ] },
      { h: 'Changes to these terms', p: [
        'We may amend these terms to adapt them to legal, technical or service changes. We will publish the new version with its date and notify all active accounts by email.',
        'If you do not agree with the new version, you may close your account before it takes effect. Orders confirmed beforehand are governed by the version in force when they were confirmed.',
      ] },
      { h: 'Severability', p: ['If a competent authority declares any clause void or unenforceable, that clause will be replaced by a valid one of equivalent effect so far as the law allows, and the rest of the contract will remain fully in force.'] },
      { h: 'Governing law and dispute resolution', p: [
        'These terms are governed by the law of the State of Wyoming (United States), where the owning company is incorporated, without prejudice to any mandatory rules that may apply.',
        'If you are a CONSUMER, this choice does not deprive you of the protection afforded by the mandatory rules of your country of habitual residence (Regulation (EC) No 593/2008, “Rome I”, art. 6). If you live in the European Union, you may sue us in the courts of your domicile, and we may sue you only there (Regulation (EU) No 1215/2012, “Brussels I bis”).',
        'If you are NOT a consumer, the parties submit to the competent courts of the State of Wyoming (United States), waiving any other jurisdiction that might apply.',
        `Before going to court, please write to us at ${CO.email}: most problems are solved that way, and faster.`,
      ] },
    ],
  },
  pt: {
    title: 'Termos e condições de utilização', updated: LEGAL_UPDATED,
    intro: 'Estes termos regulam o acesso e a utilização da plataforma NX036 e formam um contrato entre si e nós. Leia-os: ao criar uma conta declara tê-los lido e aceite. Estão escritos para poderem ser verificados — se algo aqui não corresponder ao que fazemos, é um erro nosso e queremos sabê-lo.',
    sections: [
      { h: 'Quem somos', p: [`O titular da plataforma é ${CO.name}, com EIN ${CO.taxId} e domicílio em ${addr('pt')}, que opera sob o nome comercial NX036. Pode escrever-nos a qualquer momento para ${CO.email}.`] },
      { h: 'A quem se aplicam estes termos', p: [
        'A plataforma é utilizada por dois tipos de clientes muito diferentes e não se lhes pode aplicar o mesmo, pelo que estes termos distinguem expressamente entre ambos:',
        'É CONSUMIDOR se comprar para uso pessoal, fora de qualquer atividade profissional ou empresarial. Beneficia integralmente dos direitos da legislação de consumo, e nada neste contrato os limita ou substitui. As secções que lhe reconhecem esses direitos prevalecem sobre qualquer outra que possa contradizê-las.',
        'É EMPRESA OU REVENDEDOR se atuar no âmbito de uma atividade profissional, o que inclui quem compra para revender, integra a plataforma na sua própria loja ou usa a nossa API. Nesse caso não lhe aplicam os direitos de consumo —porque legalmente não é consumidor— e aplicam-se as obrigações específicas da secção correspondente.',
        'Se tiver dúvidas sobre em que categoria se enquadra, escreva-nos antes de contratar. Em caso de conflito interpretativo, e havendo indícios de ambas as condições, aplicar-se-á o regime de consumidor por ser o mais protetor.',
      ] },
      { h: 'O que é a plataforma e o que não é', p: [
        'A NX036 é uma plataforma tecnológica que dá acesso a um catálogo de produtos de fornecedores, gere as encomendas e coordena o seu envio e desalfandegamento.',
        'Quando a encomenda é feita por um consumidor na nossa loja, atuamos como vendedor e respondemos como tal perante ele, com tudo o que isso implica.',
        'Quando um revendedor usa a plataforma para servir encomendas aos SEUS clientes, a venda a esses clientes finais é dele, não nossa: nós vendemos-lhe a ele e prestamos-lhe o serviço logístico. É ele quem contrata com o seu comprador, quem emite a sua fatura, quem trata do pós-venda e quem responde pelas obrigações legais dessa venda.',
        'Não fabricamos os produtos. Quando a lei exige a identificação de um operador económico ou do fabricante, essa informação consta da ficha de cada produto e da fatura.',
      ] },
      { h: 'A sua conta', p: [
        'Para usar a plataforma precisa de uma conta, de ser maior de idade e de ter capacidade para contratar. Os dados que nos fornecer devem ser verdadeiros e estar atualizados; se deixarem de o ser, atualize-os.',
        'É responsável pela confidencialidade das suas credenciais e pela atividade realizada com a sua conta. Se suspeitar de um acesso não autorizado, avise-nos de imediato e altere a palavra-passe. Disponibilizamos verificação em duas etapas e recomendamos que a ative.',
        'Uma conta é pessoal e intransmissível. Não pode cedê-la, revendê-la nem partilhar o acesso com terceiros alheios à sua organização.',
      ] },
      { h: 'Preços, pagamentos e impostos', p: [
        'Os preços são apresentados na divisa que tiver ativa, com o IVA incluído nos países onde tratamos do seu pagamento. Antes de confirmar vê o total com o custo de envio, e é esse o valor cobrado.',
        'Os pagamentos são processados através de fornecedores especializados (Stripe, PayPal) ou com o saldo da sua carteira. Não armazenamos os dados completos do seu cartão.',
        'Os preços podem mudar a qualquer momento, mas nunca com efeito retroativo: a encomenda já confirmada mantém o preço a que foi confirmada. As subscrições renovam-se conforme o período contratado até as cancelar.',
        'Nos países onde o IVA de importação é pago ao receber a encomenda, o preço não o inclui: mostramos um valor estimado antes do pagamento, que não é somado ao total, e o montante exato é fixado pela alfândega. Os direitos aduaneiros que cobrarmos são mostrados antes do pagamento. Se o destino exigir formalidades adicionais a cargo do destinatário, indicá-lo-emos.',
      ] },
      { h: 'Encomendas, envios e alfândega', p: [
        'Uma encomenda fica concluída quando a confirmamos, não antes. Podemos recusar ou cancelar uma encomenda —devolvendo integralmente o cobrado— se o produto deixar de estar disponível, se houver um erro manifesto de preço, se o destino não for servível ou se detetarmos uma utilização fraudulenta.',
        'Os prazos de entrega que mostramos são estimativas baseadas na informação da transportadora, não compromissos de data certa, salvo indicação expressa em contrário.',
        'Os envios internacionais estão sujeitos aos controlos aduaneiros do país de destino. Para que a encomenda chegue, a transportadora e as autoridades recebem os dados do destinatário e da mercadoria, conforme detalhado na política de privacidade.',
        'Alguns produtos não podem ser enviados para determinados destinos por restrições legais ou da transportadora. A plataforma não permite concluir essas encomendas.',
        'Os envios para a União Europeia estão sujeitos a um direito aduaneiro fixo por artigo. A transportadora cobra-o à entrada da encomenda e não o devolve depois por motivo algum. Se exercer o seu direito de livre resolução, esse custo é assumido por nós e o seu reembolso não é afetado. Se a devolução ocorrer porque recusa a encomenda, porque a morada indicada está incorreta ou porque a entrega falha por causas que lhe sejam imputáveis, o direito aduaneiro é descontado do valor a reembolsar.',
      ] },
      { h: 'Se é consumidor: os seus direitos', p: [
        `Tem direito a resolver o contrato no prazo de CATORZE (14) dias corridos desde que recebe o produto, sem necessidade de justificação e sem penalização. Pode comunicá-lo por qualquer meio inequívoco, incluindo um e-mail para ${CO.email}. Os detalhes e as exceções legais estão na nossa política de livre resolução.`,
        'Os produtos beneficiam da garantia legal de conformidade reconhecida pelo direito da União Europeia (Diretiva (UE) 2019/771): no mínimo DOIS (2) anos desde a entrega, e mais se a lei do seu país de residência a alargar (em Espanha, por exemplo, são TRÊS (3) anos). Se o produto não estiver conforme, tem direito à sua reparação ou substituição e, quando aplicável, à redução do preço ou à resolução do contrato. Durante, pelo menos, o primeiro ano —e por mais tempo nos países cuja lei assim o preveja— presume-se que a falta de conformidade já existia na entrega, pelo que não tem de o demonstrar.',
        'Nenhuma cláusula destes termos limita, exclui ou condiciona estes direitos. Se alguma puder ser interpretada nesse sentido, ter-se-á por não escrita no que lhe diz respeito.',
        'Se algo não tiver sido resolvido a seu contento, pode recorrer a uma entidade de resolução alternativa de litígios (RAL) acreditada, à rede de Centros Europeus do Consumidor (ECC-Net) se comprar a partir de outro país da União, ou às autoridades de consumo do seu país de residência.',
      ] },
      { h: 'Se é empresa ou revendedor: as suas obrigações', p: [
        'Quando revende aos seus próprios clientes, É VOCÊ o vendedor perante eles. Cabe-lhe informá-los nos termos da lei aplicável, emitir a fatura, tratar da sua livre resolução e da garantia legal, e cumprir as obrigações fiscais dessa venda.',
        'Compromete-se a descrever os produtos de forma verdadeira e a não lhes atribuir características, certificações ou origens que não tenham, bem como a respeitar os direitos de marca e de propriedade intelectual de terceiros nos seus materiais de venda.',
        'INDEMNIZAÇÃO. Manter-nos-á indemnes —a nós, ao nosso pessoal e aos nossos fornecedores— perante qualquer reclamação, sanção, dano ou despesa, incluindo honorários razoáveis de defesa jurídica, que decorra do seu incumprimento destes termos, da lei aplicável à sua atividade, ou da relação entre si e os seus clientes finais. Esta obrigação subsiste após a cessação do contrato.',
        'Se integrar a plataforma através da nossa API ou dos nossos conectores, respeitará os limites de utilização publicados e não a usará para replicar o catálogo com fins alheios à revenda acordada.',
      ] },
      { h: 'O que acontece se algo correr mal', p: [
        `Se a encomenda não chegar, chegar danificada, chegar incompleta ou não corresponder ao pedido, comunique-nos a partir da sua conta ou escrevendo para ${CO.email}, indicando o número da encomenda. Quanto mais cedo soubermos, mais cedo podemos reclamar junto da transportadora, que tem prazos próprios.`,
        'Abriremos uma ocorrência e informá-lo-emos do seu andamento. Consoante o caso, a solução será o reenvio do produto, a sua substituição ou o reembolso do que pagou; quando a responsabilidade for da transportadora, trataremos da reclamação com ela.',
        'Os reembolsos são feitos para o mesmo meio de pagamento que usou, salvo acordo em contrário. O prazo depende da sua instituição, não de nós, uma vez emitida a ordem.',
        'Se o problema for uma interrupção do serviço ou um erro da plataforma, comunique-nos igualmente: as ocorrências técnicas também são registadas e respondidas.',
      ] },
      { h: 'A nossa responsabilidade', p: [
        'Respondemos pelo correto cumprimento das obrigações que assumimos nestes termos, nos termos da lei aplicável.',
        'NADA NESTE CONTRATO EXCLUI OU LIMITA a nossa responsabilidade por dolo, por negligência grosseira, por danos pessoais, pela responsabilidade decorrente de produtos defeituosos, nem por qualquer outra que a lei não permita excluir. Qualquer limitação desta secção entende-se sujeita a esse limite.',
        'Perante CLIENTES QUE NÃO SÃO CONSUMIDORES e na máxima medida permitida por lei: não respondemos por lucros cessantes, perda de negócio, de clientela, de dados ou de oportunidade, nem por danos indiretos ou consequenciais; e a nossa responsabilidade total acumulada por qualquer reclamação fica limitada ao montante que nos tenha pago nos doze meses anteriores ao facto que a origina.',
        'Não respondemos pelo uso que faça da plataforma contra estes termos ou a lei, nem pelas obrigações que lhe caibam a si perante os seus próprios clientes.',
      ] },
      { h: 'Disponibilidade do serviço', p: [
        'Trabalhamos para que a plataforma esteja disponível de forma contínua, mas não garantimos uma disponibilidade ininterrupta nem isenta de erros. Pode haver paragens por manutenção, atualizações ou causas alheias a nós.',
        'Quando a manutenção for programada e vier a afetar o serviço, procuraremos avisar com antecedência razoável e realizá-la nos períodos de menor utilização.',
        'Podemos modificar, suspender ou retirar funcionalidades. Se uma alteração o prejudicar de forma substancial e tiver uma subscrição em vigor, poderá cancelá-la com reembolso da parte não utilizada.',
      ] },
      { h: 'Utilização aceitável e suspensão', p: [
        'Não pode usar a plataforma para fins ilícitos, para violar direitos de terceiros, para introduzir código malicioso, para tentar aceder a dados ou contas alheias, nem para realizar engenharia inversa, extração massiva de dados ou qualquer uso que degrade o serviço.',
        'Podemos suspender ou encerrar uma conta que incumpra estes termos ou a lei, ou quando exista suspeita fundada de fraude. Salvo se a urgência ou a lei o impedirem, avisá-lo-emos antes indicando o motivo, e poderá alegar o que entender.',
        'A suspensão não o liberta das quantias já vencidas nem afeta as encomendas em curso, que serão concluídas ou reembolsadas conforme aplicável.',
      ] },
      { h: 'Propriedade intelectual', p: [
        'A plataforma, o seu software, o seu design, as suas marcas e os conteúdos que elaboramos são nossos ou de quem nos licenciou o seu uso. A sua conta dá-lhe o direito de usar o serviço, não de se apropriar de nenhum desses elementos.',
        'As imagens e descrições do catálogo são colocadas à sua disposição para vender os produtos adquiridos através da plataforma. Esse uso não o torna titular de qualquer direito sobre elas nem o autoriza a empregá-las com outros fins.',
        'Os conteúdos que contribuir continuam a ser seus; ao publicá-los concede-nos a licença estritamente necessária para lhe prestar o serviço.',
      ] },
      { h: 'Força maior', p: [
        'Não responderemos pelo incumprimento ou atraso decorrente de circunstâncias fora do nosso controlo razoável: catástrofes naturais, conflitos armados, distúrbios, epidemias, greves alheias ao nosso pessoal, decisões de autoridades, encerramento de fronteiras ou alfândegas, falhas generalizadas de redes de telecomunicações ou de fornecimento elétrico.',
        'Se a circunstância se prolongar por mais de trinta dias, qualquer das partes poderá resolver o contrato afetado, com reembolso do pago e não prestado. Esta cláusula não abrange a simples dificuldade económica nem o encarecimento dos custos.',
      ] },
      { h: 'Duração, cessação e cancelamento', p: [
        'O contrato vigora enquanto mantiver a sua conta. Pode encerrá-la quando quiser a partir do seu perfil, sem dar explicações e sem penalização.',
        'O encerramento não cancela por si só uma subscrição em curso nem as encomendas já confirmadas. Conservamos a documentação fiscal pelo tempo que a lei exige, conforme detalhado na política de privacidade.',
        'As cláusulas que pela sua natureza devam sobreviver à cessação —indemnização, responsabilidade, propriedade intelectual, lei aplicável e jurisdição— manter-se-ão em vigor.',
      ] },
      { h: 'Alterações a estes termos', p: [
        'Podemos modificar estes termos para os adaptar a alterações legais, técnicas ou do serviço. Publicaremos a nova versão com a sua data e avisaremos por e-mail todas as contas ativas.',
        'Se não concordar com a nova versão, pode encerrar a conta antes de esta começar a aplicar-se. As encomendas confirmadas anteriormente regem-se pela versão em vigor quando foram confirmadas.',
      ] },
      { h: 'Nulidade parcial', p: ['Se uma autoridade competente declarar nula ou inaplicável alguma cláusula, essa cláusula será substituída por outra válida de efeito equivalente no que a lei permitir, e o restante do contrato manter-se-á plenamente em vigor.'] },
      { h: 'Lei aplicável e resolução de conflitos', p: [
        'Estes termos regem-se pela lei do Estado do Wyoming (Estados Unidos), onde está constituída a sociedade titular, sem prejuízo das normas imperativas que resultem aplicáveis.',
        'Se for CONSUMIDOR, esta escolha não o priva da proteção que lhe conferem as normas imperativas do seu país de residência habitual (Regulamento (CE) n.º 593/2008, «Roma I», art. 6.º). Se residir na União Europeia, poderá demandar-nos nos tribunais do seu domicílio e só aí poderemos demandá-lo (Regulamento (UE) n.º 1215/2012, «Bruxelas I-A»).',
        'Se NÃO for consumidor, as partes submetem-se aos tribunais competentes do Estado do Wyoming (Estados Unidos), com renúncia a qualquer outro foro que lhes pudesse caber.',
        `Antes de recorrer aos tribunais, pedimos-lhe que nos escreva para ${CO.email}: a maioria dos problemas resolve-se assim, e mais depressa.`,
      ] },
    ],
  },
  zh: {
    title: '使用条款与条件', updated: LEGAL_UPDATED,
    intro: '本条款规定 NX036 平台的访问与使用，并构成您与我们之间的合同。请阅读：创建账户即表示您已阅读并接受本条款。本条款以可核查的方式撰写 —— 若此处内容与我们的实际做法不符，那是我们的错误，我们希望知晓。',
    sections: [
      { h: '我们是谁', p: [`平台的经营者为 ${CO.name}，美国联邦雇主识别号（EIN）${CO.taxId}，地址 ${addr('zh')}，以商号 NX036 开展经营。您可随时发送邮件至 ${CO.email} 与我们联系。`] },
      { h: '本条款适用于谁', p: [
        '使用平台的客户分为两类，情况差异很大，不能适用相同规则，因此本条款明确区分两者：',
        '如果您为个人使用而购买，且不属于任何职业或经营活动，则您是消费者。消费者保护法规完整适用于您，本合同的任何内容均不限制或取代该等法规。确认您上述权利的章节，其效力优先于任何可能与之冲突的其他章节。',
        '如果您在职业活动范围内行事，则您是企业或分销商，包括为转售而购买、将平台接入自有店铺或使用我们 API 的情形。在此情况下，消费者权利不适用于您 —— 因为在法律上您并非消费者 —— 而相应章节规定的特定义务适用于您。',
        '若您不确定属于哪一类，请在缔约前与我们联系。发生解释争议且同时存在两种身份迹象时，将适用保护力度更强的消费者规则。',
      ] },
      { h: '平台是什么，不是什么', p: [
        'NX036 是一个技术平台，提供供应商产品目录的访问，管理订单，并协调其运输与清关。',
        '当订单由消费者在我们自有店铺下单时，我们作为卖方行事，并以卖方身份对其承担相应责任。',
        '当分销商使用平台为其自己的客户履行订单时，对该等最终客户的销售属于分销商，而非我们：我们向分销商销售并提供物流服务。与买方缔约、开具发票、处理售后并承担该项销售法定义务的，是分销商本人。',
        '我们不生产产品。在法规要求标明经济经营者或制造商时，该信息载于每件产品的页面及发票之上。',
      ] },
      { h: '您的账户', p: [
        '使用平台需要账户，您须已成年并具有缔约能力。您提供的信息须真实且保持更新；若不再准确，请及时更新。',
        '您应对凭证的保密性及账户下发生的活动负责。若怀疑存在未经授权的访问，请立即通知我们并更改密码。我们提供两步验证，建议您启用。',
        '账户为个人所有且不可转让。您不得转让、转售账户，亦不得与您组织以外的第三方共享访问权限。',
      ] },
      { h: '价格、支付与税费', p: [
        '价格以您启用的币种显示，在由我们代缴增值税的国家，价格已含税。确认前您会看到含运费的总价，该金额即为实际收取的金额。',
        '支付通过专业服务商（Stripe、PayPal）或您的钱包余额处理。我们不存储您的完整银行卡信息。',
        '价格可能随时变动，但绝不溯及既往：已确认的订单保持其确认时的价格。订阅按所购周期自动续期，直至您取消。',
        '在收货时缴纳进口增值税的国家，价格不含该税：我们会在付款前显示预估金额，该金额不计入总价，确切数额由海关确定。由我们收取的关税会在付款前显示。若目的地要求收件人办理额外手续，我们会予以提示。',
      ] },
      { h: '订单、运输与海关', p: [
        '订单于我们确认时成立，在此之前不成立。若产品不再可供、存在明显价格错误、目的地无法配送，或我们发现欺诈性使用，我们可拒绝或取消订单，并全额退还已收款项。',
        '我们展示的送达时间为基于承运人信息的预估，除非明确另有说明，并非确定日期的承诺。',
        '国际运输须接受目的地国家的海关查验。为使包裹送达，承运人与主管机关会收到收件人及货物的相关信息，详见隐私政策。',
        '部分产品因法律或承运人限制，无法发往特定目的地。平台不允许完成此类订单。',
        '寄往欧盟的包裹须按件缴纳固定关税。承运人在包裹签入时收取，此后无论何种原因均不退还。若您行使撤回权，该费用由我们承担，不影响您的退款。若因您拒收包裹、提供的地址有误，或因可归责于您的原因导致派送失败而产生退货，该关税将从退款金额中扣除。',
      ] },
      { h: '若您是消费者：您的权利', p: [
        `您有权自收到产品之日起十四（14）个自然日内撤回合同，无需说明理由，亦无需承担违约金。您可通过任何明确方式告知我们，包括发送邮件至 ${CO.email}。细节与法定例外情形载于我们的撤回政策。`,
        '产品享有欧盟法律（第 (EU) 2019/771 号指令）规定的法定符合性保证：自交付之日起至少两（2）年，若您居住国的法律予以延长则更长（例如在西班牙为三（3）年）。若产品不符合约定，您有权要求修理或更换，并在适当情况下要求减价或解除合同。至少在第一年内（法律有规定的国家则更长），推定不符合情形在交付时即已存在，您无需举证。',
        '本条款的任何条文均不限制、排除或附条件限制上述权利。若某一条文可能被作此解释，则就您而言视为未订立。',
        '若某事项未能令您满意地解决，您可向经认可的替代性争议解决（ADR）机构、欧洲消费者中心网络（ECC-Net，适用于自欧盟其他国家购买的情形），或您居住国的消费者主管机关寻求帮助。',
      ] },
      { h: '若您是企业或分销商：您的义务', p: [
        '当您向自己的客户转售时，对他们而言您就是卖方。依适用法律向其提供信息、开具发票、处理其撤回权与法定保证，并履行该项销售的税务义务，均由您负责。',
        '您承诺如实描述产品，不为其标注并不具备的特性、认证或产地，并在销售材料中尊重第三方的商标与知识产权。',
        '补偿义务。因您违反本条款、违反适用于您经营活动的法规，或因您与最终客户之间的关系而产生的任何索赔、处罚、损害或费用（包括合理的法律抗辩费用），您应使我们、我们的员工及供应商免受损害。该义务在合同终止后继续有效。',
        '若您通过我们的 API 或连接器接入平台，您将遵守已公布的使用限额，不得将其用于复制目录以实现约定转售以外的目的。',
      ] },
      { h: '如果出现问题会怎样', p: [
        `若订单未送达、送达时受损、送达不完整或与所订不符，请通过您的账户或发送邮件至 ${CO.email} 告知我们，并注明订单号。我们越早获悉，就能越早向有自身时限的承运人提出索赔。`,
        '我们将开立事件工单并告知处理进展。视情形而定，解决方案为重新发货、更换或退还已付款项；责任在承运人时，由我们与其交涉索赔。',
        '退款退回您使用的同一支付方式，另有约定的除外。指令发出后，到账时间取决于您的开户机构，而非我们。',
        '若问题为服务中断或平台错误，同样请告知我们：技术事件也会被记录并予以回复。',
      ] },
      { h: '我们的责任', p: [
        '我们依照适用法律，对本条款中所承担义务的正确履行负责。',
        '本合同的任何内容均不排除或限制我们因故意、重大过失、人身伤害、缺陷产品责任，或法律不允许排除的任何其他责任而承担的责任。本节的任何限制均以该界限为前提。',
        '对于非消费者客户，在法律允许的最大范围内：我们不对利润损失、业务损失、客户损失、数据损失或机会损失负责，亦不对间接损失或后果性损失负责；且我们就任何索赔的累计责任总额，以引发该索赔的事件发生前十二个月内您向我们支付的金额为限。',
        '我们不对您违反本条款或法律使用平台的行为负责，亦不对您对自己客户所负的义务负责。',
      ] },
      { h: '服务可用性', p: [
        '我们致力于使平台持续可用，但不保证不间断或无差错的可用性。可能因维护、更新或我们无法控制的原因而中断。',
        '计划内维护将影响服务时，我们将尽力提前合理通知，并安排在使用较少的时段进行。',
        '我们可修改、暂停或下线功能。若某项变更对您造成实质性不利影响且您持有有效订阅，您可取消订阅并获得未使用部分的退款。',
      ] },
      { h: '可接受使用与账户暂停', p: [
        '您不得将平台用于非法目的、侵害第三方权利、植入恶意代码、试图访问他人数据或账户，亦不得进行逆向工程、大规模数据抓取或任何导致服务质量下降的使用。',
        '对于违反本条款或法律的账户，或存在合理欺诈嫌疑时，我们可暂停或关闭该账户。除非情况紧急或法律另有规定，我们会事先通知并说明理由，您可提出您认为适当的申辩。',
        '暂停不免除您已产生的应付款项，亦不影响进行中的订单，该等订单将视情况完成或退款。',
      ] },
      { h: '知识产权', p: [
        '平台及其软件、设计、商标以及我们制作的内容，归我们或向我们授予使用许可的人所有。您的账户赋予您使用服务的权利，而非占有上述任何要素的权利。',
        '目录中的图片与描述提供给您，用于销售通过平台购得的产品。该项使用不使您成为其任何权利的权利人，亦不授权您将其用于其他目的。',
        '您提供的内容仍属于您；发布时您授予我们为向您提供服务所严格必需的许可。',
      ] },
      { h: '不可抗力', p: [
        '对于超出我们合理控制范围的情形所导致的不履行或延迟，我们不承担责任：自然灾害、武装冲突、骚乱、疫情、非我方员工的罢工、主管机关的决定、边境或海关关闭、电信网络或电力供应的大范围故障。',
        '若该情形持续超过三十日，任何一方均可解除受影响的合同，并退还已付但未提供部分的款项。本条款不涵盖单纯的经济困难或成本上涨。',
      ] },
      { h: '期限、注销与终止', p: [
        '只要您保留账户，合同即持续有效。您可随时在个人资料页关闭账户，无需说明理由，亦无违约金。',
        '关闭账户本身不取消进行中的订阅，也不影响已确认的订单。税务文件我们按法律要求的期限保存，详见隐私政策。',
        '依其性质应在合同终止后继续有效的条款 —— 补偿义务、责任、知识产权、适用法律与管辖 —— 继续有效。',
      ] },
      { h: '本条款的变更', p: [
        '我们可修改本条款，以适应法律、技术或服务方面的变化。我们将公布注明日期的新版本，并通过电子邮件通知所有活跃账户。',
        '若您不同意新版本，可在其生效前关闭账户。此前已确认的订单，适用其确认时有效的版本。',
      ] },
      { h: '部分无效', p: ['若主管机关宣告某一条款无效或不可执行，则在法律允许的范围内，该条款将由具有同等效力的有效条款替代，合同其余部分继续完全有效。'] },
      { h: '适用法律与争议解决', p: [
        '本条款适用美国怀俄明州（Wyoming）法律（所有者公司在该州注册成立），但不影响可能适用的强制性规范。',
        '若您是消费者，该选择不剥夺您惯常居住地国家强制性规范给予您的保护（第 (EC) 593/2008 号条例，即“罗马 I”，第 6 条）。若您居住在欧盟，您可向您住所地法院起诉我们，而我们仅可在该地法院起诉您（第 (EU) 1215/2012 号条例，即“布鲁塞尔 I 条例（重订本）”）。',
        '若您并非消费者，双方服从美国怀俄明州有管辖权的法院管辖，并放弃其可能享有的任何其他管辖。',
        `在诉诸法院之前，请先发送邮件至 ${CO.email}：多数问题可以这样解决，而且更快。`,
      ] },
    ],
  },
  fr: {
    title: 'Conditions générales d’utilisation', updated: LEGAL_UPDATED,
    intro: 'Ces conditions régissent l’accès à la plateforme NX036 et son utilisation, et forment un contrat entre vous et nous. Lisez-les : en créant un compte, vous déclarez en avoir pris connaissance et les accepter. Elles sont écrites pour pouvoir être vérifiées — si quelque chose ici ne correspond pas à ce que nous faisons, c’est une erreur de notre part et nous voulons le savoir.',
    sections: [
      { h: 'Qui nous sommes', p: [`La plateforme est exploitée par ${CO.name}, EIN ${CO.taxId}, dont le siège est situé à ${addr('fr')}, exerçant sous le nom commercial NX036. Vous pouvez nous écrire à tout moment à ${CO.email}.`] },
      { h: 'À qui s’appliquent ces conditions', p: [
        'Deux types de clients très différents utilisent la plateforme et on ne peut pas leur appliquer les mêmes règles ; ces conditions distinguent donc expressément les deux :',
        'Vous êtes CONSOMMATEUR si vous achetez pour votre usage personnel, en dehors de toute activité professionnelle ou commerciale. Le droit de la consommation s’applique intégralement à vous, et rien dans ce contrat ne le limite ni ne le remplace. Les sections qui vous reconnaissent ces droits prévalent sur toute autre qui pourrait les contredire.',
        'Vous êtes ENTREPRISE OU REVENDEUR si vous agissez dans le cadre d’une activité professionnelle, ce qui inclut celui qui achète pour revendre, intègre la plateforme à sa propre boutique ou utilise notre API. Dans ce cas, les droits des consommateurs ne vous sont pas applicables —car vous n’êtes légalement pas un consommateur— et les obligations spécifiques de la section correspondante le sont.',
        'Si vous avez un doute sur votre catégorie, écrivez-nous avant de contracter. En cas de conflit d’interprétation, et lorsque des indices des deux qualités coexistent, le régime consommateur s’appliquera comme étant le plus protecteur.',
      ] },
      { h: 'Ce qu’est la plateforme et ce qu’elle n’est pas', p: [
        'NX036 est une plateforme technologique qui donne accès à un catalogue de produits de fournisseurs, gère les commandes et coordonne leur expédition et leur dédouanement.',
        'Lorsque la commande est passée par un consommateur sur notre propre boutique, nous agissons en qualité de vendeur et répondons comme tel envers lui, avec tout ce que cela implique.',
        'Lorsqu’un revendeur utilise la plateforme pour servir les commandes de SES clients, la vente à ces clients finaux est la sienne, pas la nôtre : nous lui vendons à lui et lui fournissons le service logistique. C’est lui qui contracte avec son acheteur, émet sa facture, assure son service après-vente et répond des obligations légales de cette vente.',
        'Nous ne fabriquons pas les produits. Lorsque la réglementation exige d’identifier un opérateur économique ou le fabricant, cette information figure sur la fiche de chaque produit et sur la facture.',
      ] },
      { h: 'Votre compte', p: [
        'Pour utiliser la plateforme, il vous faut un compte, être majeur et avoir la capacité de contracter. Les données que vous nous fournissez doivent être exactes et à jour ; si elles cessent de l’être, mettez-les à jour.',
        'Vous êtes responsable de la confidentialité de vos identifiants et de l’activité réalisée avec votre compte. Si vous soupçonnez un accès non autorisé, prévenez-nous immédiatement et changez votre mot de passe. Nous proposons la vérification en deux étapes et vous recommandons de l’activer.',
        'Un compte est personnel et incessible. Vous ne pouvez pas le céder, le revendre ni partager l’accès avec des tiers extérieurs à votre organisation.',
      ] },
      { h: 'Prix, paiements et taxes', p: [
        'Les prix sont affichés dans la devise que vous avez activée, TVA incluse dans les pays où nous nous chargeons de la payer. Avant de confirmer, vous voyez le total avec les frais de port, et c’est ce montant qui est débité.',
        'Les paiements sont traités par des prestataires spécialisés (Stripe, PayPal) ou avec le solde de votre portefeuille. Nous ne conservons pas les données complètes de votre carte.',
        'Les prix peuvent changer à tout moment, mais jamais rétroactivement : une commande déjà confirmée conserve le prix auquel elle a été confirmée. Les abonnements se renouvellent selon la période souscrite jusqu’à ce que vous les résiliiez.',
        'Dans les pays où la TVA à l’importation se règle à la réception, le prix ne la comprend pas : nous vous indiquons un montant estimé avant le paiement, il n’est pas ajouté au total et la douane fixe le montant exact. Les droits de douane que nous facturons sont affichés avant le paiement. Si la destination exige des formalités supplémentaires à la charge du destinataire, nous vous l’indiquerons.',
      ] },
      { h: 'Commandes, expéditions et douanes', p: [
        'Une commande est conclue lorsque nous la confirmons, pas avant. Nous pouvons refuser ou annuler une commande —en remboursant intégralement ce qui a été débité— si le produit n’est plus disponible, en cas d’erreur manifeste de prix, si la destination n’est pas desservie ou si nous détectons une utilisation frauduleuse.',
        'Les délais de livraison affichés sont des estimations fondées sur les informations du transporteur, non des engagements de date ferme, sauf mention expresse contraire.',
        'Les envois internationaux sont soumis aux contrôles douaniers du pays de destination. Pour que le colis arrive, le transporteur et les autorités reçoivent les données du destinataire et de la marchandise, comme détaillé dans la politique de confidentialité.',
        'Certains produits ne peuvent pas être expédiés vers certaines destinations en raison de restrictions légales ou du transporteur. La plateforme ne permet pas de finaliser ces commandes.',
        'Les envois vers l’Union européenne sont soumis à un droit de douane fixe par article. Le transporteur le perçoit à la prise en charge du colis et ne le rembourse ensuite pour aucun motif. Si vous exercez votre droit de rétractation, nous prenons ce coût à notre charge et votre remboursement n’est pas affecté. Si le retour intervient parce que vous refusez le colis, parce que l’adresse fournie est incorrecte ou parce que la livraison échoue pour des raisons qui vous sont imputables, ce droit est déduit du montant remboursé.',
      ] },
      { h: 'Si vous êtes consommateur : vos droits', p: [
        `Vous disposez d’un droit de rétractation de QUATORZE (14) jours calendaires à compter de la réception du produit, sans avoir à vous justifier et sans pénalité. Vous pouvez nous le signifier par tout moyen non équivoque, y compris un e-mail à ${CO.email}. Les modalités et les exceptions légales figurent dans notre politique de rétractation.`,
        'Les produits bénéficient de la garantie légale de conformité reconnue par le droit de l’Union européenne (directive (UE) 2019/771) : au minimum DEUX (2) ans à compter de la livraison, et davantage si la loi de votre pays de résidence l’allonge (en Espagne, par exemple, elle est de TROIS (3) ans). Si le produit n’est pas conforme, vous avez droit à sa réparation ou à son remplacement et, le cas échéant, à une réduction du prix ou à la résolution du contrat. Pendant la première année au moins —et plus longtemps dans les pays dont la loi le prévoit—, le défaut est présumé exister dès la livraison : vous n’avez pas à le prouver.',
        'Aucune clause de ces conditions ne limite, n’exclut ni ne conditionne ces droits. Si l’une pouvait être interprétée en ce sens, elle sera réputée non écrite en ce qui vous concerne.',
        'Si quelque chose n’a pas été résolu à votre satisfaction, vous pouvez vous adresser à un organisme de règlement extrajudiciaire des litiges (REL) agréé, au réseau des Centres européens des consommateurs (ECC-Net) si vous achetez depuis un autre pays de l’Union, ou aux autorités de consommation de votre pays de résidence.',
      ] },
      { h: 'Si vous êtes entreprise ou revendeur : vos obligations', p: [
        'Lorsque vous revendez à vos propres clients, C’EST VOUS le vendeur à leur égard. Il vous appartient de les informer conformément à la loi applicable, d’émettre la facture, de traiter leur rétractation et leur garantie légale, et de remplir les obligations fiscales de cette vente.',
        'Vous vous engagez à décrire les produits de manière véridique et à ne pas leur attribuer des caractéristiques, certifications ou origines qu’ils n’ont pas, ainsi qu’à respecter les droits de marque et de propriété intellectuelle de tiers dans vos supports de vente.',
        'GARANTIE D’INDEMNISATION. Vous nous garantirez —nous, notre personnel et nos fournisseurs— contre toute réclamation, sanction, dommage ou frais, y compris les honoraires raisonnables de défense juridique, résultant de votre manquement à ces conditions, à la réglementation applicable à votre activité, ou de la relation entre vous et vos clients finaux. Cette obligation survit à la fin du contrat.',
        'Si vous intégrez la plateforme via notre API ou nos connecteurs, vous respecterez les limites d’utilisation publiées et ne l’emploierez pas pour répliquer le catalogue à des fins étrangères à la revente convenue.',
      ] },
      { h: 'Que se passe-t-il si quelque chose ne va pas', p: [
        `Si la commande n’arrive pas, arrive endommagée, incomplète ou ne correspond pas à ce qui a été commandé, signalez-le-nous depuis votre compte ou en écrivant à ${CO.email}, en indiquant le numéro de commande. Plus tôt nous le savons, plus tôt nous pouvons réclamer auprès du transporteur, qui a ses propres délais.`,
        'Nous ouvrirons un incident et vous informerons de son avancement. Selon le cas, la solution sera la réexpédition du produit, son remplacement ou le remboursement de ce que vous avez payé ; lorsque la responsabilité incombe au transporteur, nous gérerons la réclamation avec lui.',
        'Les remboursements sont effectués sur le même moyen de paiement que celui utilisé, sauf accord contraire. Le délai dépend de votre établissement, pas de nous, une fois l’ordre émis.',
        'Si le problème est une interruption du service ou une erreur de la plateforme, signalez-le également : les incidents techniques sont aussi enregistrés et traités.',
      ] },
      { h: 'Notre responsabilité', p: [
        'Nous répondons de la bonne exécution des obligations que nous assumons dans ces conditions, conformément à la loi applicable.',
        'RIEN DANS CE CONTRAT N’EXCLUT NI NE LIMITE notre responsabilité en cas de dol, de faute lourde, de dommages corporels, de responsabilité du fait des produits défectueux, ni toute autre que la loi ne permet pas d’exclure. Toute limitation de cette section s’entend sous cette réserve.',
        'Envers les CLIENTS QUI NE SONT PAS CONSOMMATEURS et dans toute la mesure permise par la loi : nous ne répondons pas du manque à gagner, de la perte d’exploitation, de clientèle, de données ou d’opportunité, ni des dommages indirects ou consécutifs ; et notre responsabilité totale cumulée pour toute réclamation est limitée au montant que vous nous avez versé au cours des douze mois précédant le fait générateur.',
        'Nous ne répondons pas de l’usage que vous faites de la plateforme en violation de ces conditions ou de la loi, ni des obligations qui vous incombent envers vos propres clients.',
      ] },
      { h: 'Disponibilité du service', p: [
        'Nous œuvrons pour que la plateforme soit disponible en continu, mais nous ne garantissons pas une disponibilité ininterrompue ni exempte d’erreurs. Des arrêts peuvent survenir pour maintenance, mises à jour ou causes indépendantes de notre volonté.',
        'Lorsque la maintenance est programmée et affectera le service, nous nous efforcerons de prévenir dans un délai raisonnable et de l’effectuer aux heures de faible affluence.',
        'Nous pouvons modifier, suspendre ou retirer des fonctionnalités. Si une modification vous porte un préjudice substantiel et que vous avez un abonnement en cours, vous pourrez le résilier avec remboursement de la partie non consommée.',
      ] },
      { h: 'Utilisation acceptable et suspension', p: [
        'Vous ne pouvez pas utiliser la plateforme à des fins illicites, pour porter atteinte aux droits de tiers, pour introduire du code malveillant, pour tenter d’accéder à des données ou comptes d’autrui, ni pour procéder à de l’ingénierie inverse, à une extraction massive de données ou à tout usage qui dégrade le service.',
        'Nous pouvons suspendre ou fermer un compte qui enfreint ces conditions ou la loi, ou en cas de soupçon fondé de fraude. Sauf si l’urgence ou la loi l’empêche, nous vous préviendrons au préalable en indiquant le motif, et vous pourrez faire valoir vos observations.',
        'La suspension ne vous libère pas des sommes déjà dues et n’affecte pas les commandes en cours, qui seront exécutées ou remboursées selon le cas.',
      ] },
      { h: 'Propriété intellectuelle', p: [
        'La plateforme, son logiciel, son design, ses marques et les contenus que nous élaborons nous appartiennent ou appartiennent à ceux qui nous en ont concédé l’usage. Votre compte vous donne le droit d’utiliser le service, pas de vous approprier l’un de ces éléments.',
        'Les images et descriptions du catalogue sont mises à votre disposition pour vendre les produits acquis via la plateforme. Cet usage ne fait pas de vous le titulaire d’un quelconque droit sur elles et ne vous autorise pas à les employer à d’autres fins.',
        'Les contenus que vous apportez restent les vôtres ; en les publiant, vous nous concédez la licence strictement nécessaire à la fourniture du service.',
      ] },
      { h: 'Force majeure', p: [
        'Nous ne répondrons pas de l’inexécution ou du retard résultant de circonstances échappant à notre contrôle raisonnable : catastrophes naturelles, conflits armés, troubles civils, épidémies, grèves étrangères à notre personnel, décisions des autorités, fermetures de frontières ou de douanes, défaillances généralisées des réseaux de télécommunications ou de l’alimentation électrique.',
        'Si la circonstance se prolonge au-delà de trente jours, chacune des parties pourra résoudre le contrat concerné, avec remboursement de ce qui a été payé et non fourni. Cette clause ne couvre pas la simple difficulté économique ni le renchérissement des coûts.',
      ] },
      { h: 'Durée, clôture du compte et résiliation', p: [
        'Le contrat est en vigueur tant que vous conservez votre compte. Vous pouvez le clôturer quand vous le souhaitez depuis votre profil, sans justification et sans pénalité.',
        'La clôture n’annule pas à elle seule un abonnement en cours ni les commandes déjà confirmées. Nous conservons les documents fiscaux le temps exigé par la loi, comme détaillé dans la politique de confidentialité.',
        'Les clauses qui, par leur nature, doivent survivre à la fin du contrat —garantie d’indemnisation, responsabilité, propriété intellectuelle, loi applicable et juridiction— resteront en vigueur.',
      ] },
      { h: 'Modifications de ces conditions', p: [
        'Nous pouvons modifier ces conditions pour les adapter à des changements légaux, techniques ou de service. Nous publierons la nouvelle version avec sa date et préviendrons par e-mail tous les comptes actifs.',
        'Si vous n’acceptez pas la nouvelle version, vous pouvez clôturer votre compte avant qu’elle ne s’applique. Les commandes confirmées auparavant sont régies par la version en vigueur au moment de leur confirmation.',
      ] },
      { h: 'Nullité partielle', p: ['Si une autorité compétente déclare une clause nulle ou inapplicable, cette clause sera remplacée par une clause valable d’effet équivalent dans la mesure permise par la loi, et le reste du contrat demeurera pleinement en vigueur.'] },
      { h: 'Loi applicable et règlement des litiges', p: [
        'Ces conditions sont régies par le droit de l’État du Wyoming (États-Unis), où la société titulaire est constituée, sans préjudice des règles impératives applicables.',
        'Si vous êtes CONSOMMATEUR, ce choix ne vous prive pas de la protection que vous accordent les règles impératives de votre pays de résidence habituelle (règlement (CE) n° 593/2008, « Rome I », art. 6). Si vous résidez dans l’Union européenne, vous pourrez nous assigner devant les tribunaux de votre domicile, et nous ne pourrons vous assigner que devant eux (règlement (UE) n° 1215/2012, « Bruxelles I bis »).',
        'Si vous N’ÊTES PAS consommateur, les parties se soumettent aux tribunaux compétents de l’État du Wyoming (États-Unis), en renonçant à toute autre juridiction qui pourrait leur revenir.',
        `Avant de saisir les tribunaux, nous vous demandons de nous écrire à ${CO.email} : la plupart des problèmes se règlent ainsi, et plus vite.`,
      ] },
    ],
  },
  de: {
    title: 'Allgemeine Nutzungsbedingungen', updated: LEGAL_UPDATED,
    intro: 'Diese Bedingungen regeln den Zugang zur Plattform NX036 und ihre Nutzung und bilden einen Vertrag zwischen dir und uns. Lies sie: Mit der Erstellung eines Kontos erklärst du, sie gelesen und akzeptiert zu haben. Sie sind so geschrieben, dass man sie überprüfen kann — wenn hier etwas nicht dem entspricht, was wir tatsächlich tun, ist das unser Fehler und wir wollen davon wissen.',
    sections: [
      { h: 'Wer wir sind', p: [`Betreiber der Plattform ist ${CO.name}, EIN ${CO.taxId}, mit Anschrift ${addr('de')}, tätig unter dem Handelsnamen NX036. Du kannst uns jederzeit unter ${CO.email} schreiben.`] },
      { h: 'Für wen diese Bedingungen gelten', p: [
        'Die Plattform wird von zwei sehr unterschiedlichen Kundengruppen genutzt, für die nicht dasselbe gelten kann; deshalb unterscheiden diese Bedingungen ausdrücklich zwischen beiden:',
        'Du bist VERBRAUCHER, wenn du für deinen persönlichen Gebrauch kaufst, außerhalb jeder beruflichen oder gewerblichen Tätigkeit. Das Verbraucherrecht gilt für dich uneingeschränkt, und nichts in diesem Vertrag beschränkt oder ersetzt es. Die Abschnitte, die dir diese Rechte zuerkennen, gehen jedem anderen vor, der ihnen widersprechen könnte.',
        'Du bist UNTERNEHMEN ODER WIEDERVERKÄUFER, wenn du im Rahmen einer beruflichen Tätigkeit handelst; dazu zählt, wer zum Weiterverkauf kauft, die Plattform in seinen eigenen Shop einbindet oder unsere API nutzt. In diesem Fall gelten die Verbraucherrechte nicht für dich —weil du rechtlich kein Verbraucher bist— und die besonderen Pflichten des entsprechenden Abschnitts schon.',
        'Wenn du unsicher bist, welcher Kategorie du angehörst, schreib uns vor Vertragsschluss. Bei Auslegungsstreit und wenn Anhaltspunkte für beide Eigenschaften vorliegen, gilt die Verbraucherregelung als die schützendere.',
      ] },
      { h: 'Was die Plattform ist und was nicht', p: [
        'NX036 ist eine Technologieplattform, die Zugang zu einem Katalog von Lieferantenprodukten bietet, Bestellungen verwaltet und deren Versand und Zollabfertigung koordiniert.',
        'Wird die Bestellung von einem Verbraucher in unserem eigenen Shop aufgegeben, handeln wir als Verkäufer und haften ihm gegenüber als solcher, mit allem, was das bedeutet.',
        'Nutzt ein Wiederverkäufer die Plattform, um Bestellungen SEINER Kunden zu erfüllen, ist der Verkauf an diese Endkunden seiner, nicht unserer: Wir verkaufen an ihn und erbringen die Logistikleistung. Er ist es, der mit seinem Käufer den Vertrag schließt, seine Rechnung stellt, den Kundendienst übernimmt und für die gesetzlichen Pflichten dieses Verkaufs einsteht.',
        'Wir stellen die Produkte nicht her. Wo das Gesetz die Benennung eines Wirtschaftsakteurs oder des Herstellers verlangt, steht diese Angabe auf der Seite jedes Produkts und auf der Rechnung.',
      ] },
      { h: 'Dein Konto', p: [
        'Um die Plattform zu nutzen, brauchst du ein Konto, musst volljährig und geschäftsfähig sein. Die Daten, die du uns gibst, müssen wahr und aktuell sein; wenn sie es nicht mehr sind, aktualisiere sie.',
        'Du bist für die Vertraulichkeit deiner Zugangsdaten und für die mit deinem Konto ausgeführten Handlungen verantwortlich. Wenn du einen unbefugten Zugriff vermutest, sag uns sofort Bescheid und ändere dein Passwort. Wir bieten die Zwei-Schritt-Verifizierung an und empfehlen, sie zu aktivieren.',
        'Ein Konto ist persönlich und nicht übertragbar. Du darfst es weder abtreten noch weiterverkaufen noch den Zugang mit Dritten außerhalb deiner Organisation teilen.',
      ] },
      { h: 'Preise, Zahlungen und Steuern', p: [
        'Die Preise werden in deiner aktiven Währung angezeigt, inklusive Mehrwertsteuer in den Ländern, in denen wir sie für dich abführen. Vor der Bestätigung siehst du den Gesamtbetrag mit Versandkosten, und genau dieser Betrag wird berechnet.',
        'Zahlungen werden über spezialisierte Anbieter (Stripe, PayPal) oder mit deinem Guthaben abgewickelt. Wir speichern keine vollständigen Kartendaten.',
        'Preise können sich jederzeit ändern, aber nie rückwirkend: Eine bereits bestätigte Bestellung behält den Preis, zu dem sie bestätigt wurde. Abonnements verlängern sich um den gebuchten Zeitraum, bis du sie kündigst.',
        'In Ländern, in denen die Einfuhrumsatzsteuer bei der Zustellung bezahlt wird, ist sie nicht im Preis enthalten: Wir zeigen dir vor der Zahlung einen geschätzten Betrag, er wird nicht zum Gesamtbetrag addiert, und die genaue Höhe legt der Zoll fest. Zölle, die wir berechnen, werden vor der Zahlung angezeigt. Verlangt das Zielland zusätzliche Formalitäten vom Empfänger, teilen wir dir das mit.',
      ] },
      { h: 'Bestellungen, Versand und Zoll', p: [
        'Eine Bestellung kommt zustande, wenn wir sie bestätigen, nicht vorher. Wir können eine Bestellung ablehnen oder stornieren —unter vollständiger Rückerstattung des Berechneten—, wenn das Produkt nicht mehr verfügbar ist, bei einem offensichtlichen Preisfehler, wenn das Ziel nicht bedient werden kann oder wenn wir eine missbräuchliche Nutzung feststellen.',
        'Die angezeigten Lieferzeiten sind Schätzungen auf Grundlage der Angaben des Transportunternehmens, keine verbindlichen Termine, sofern nicht ausdrücklich anders angegeben.',
        'Internationale Sendungen unterliegen den Zollkontrollen des Bestimmungslandes. Damit das Paket ankommt, erhalten das Transportunternehmen und die Behörden die Daten des Empfängers und der Ware, wie in der Datenschutzerklärung dargelegt.',
        'Manche Produkte können wegen gesetzlicher Beschränkungen oder Vorgaben des Transportunternehmens nicht an bestimmte Ziele versandt werden. Die Plattform lässt solche Bestellungen nicht zu.',
        'Bei Sendungen in die Europäische Union wird ein fester Zoll pro Artikel erhoben. Das Transportunternehmen zieht ihn bei der Annahme des Pakets ein und erstattet ihn danach aus keinem Grund zurück. Wenn du dein Widerrufsrecht ausübst, übernehmen wir diese Kosten und deine Rückerstattung bleibt unberührt. Erfolgt die Rücksendung, weil du das Paket verweigerst, weil die angegebene Adresse falsch ist oder weil die Zustellung aus von dir zu vertretenden Gründen scheitert, wird der Zoll vom Erstattungsbetrag abgezogen.',
      ] },
      { h: 'Wenn du Verbraucher bist: deine Rechte', p: [
        `Du hast das Recht, innerhalb von VIERZEHN (14) Kalendertagen ab Erhalt der Ware ohne Angabe von Gründen und ohne Nachteile den Vertrag zu widerrufen. Du kannst uns das auf jedem eindeutigen Weg mitteilen, auch per E-Mail an ${CO.email}. Einzelheiten und die gesetzlichen Ausnahmen stehen in unserer Widerrufsbelehrung.`,
        'Für die Produkte gilt die gesetzliche Gewährleistung nach dem Recht der Europäischen Union (Richtlinie (EU) 2019/771): mindestens ZWEI (2) Jahre ab Lieferung, und länger, wenn das Recht deines Wohnsitzlandes sie verlängert (in Spanien zum Beispiel DREI (3) Jahre). Ist die Ware nicht vertragsgemäß, hast du Anspruch auf Nachbesserung oder Ersatzlieferung und, wo einschlägig, auf Minderung oder Rücktritt vom Vertrag. Mindestens im ersten Jahr —und in den Ländern, deren Recht dies vorsieht, länger— wird vermutet, dass der Mangel schon bei Lieferung vorlag; du musst ihn also nicht nachweisen.',
        'Keine Klausel dieser Bedingungen beschränkt, schließt aus oder bedingt diese Rechte. Sollte eine in diesem Sinne ausgelegt werden können, gilt sie dir gegenüber als nicht geschrieben.',
        'Wurde etwas nicht zu deiner Zufriedenheit gelöst, kannst du dich an eine anerkannte Stelle zur alternativen Streitbeilegung (AS-Stelle), an das Netz der Europäischen Verbraucherzentren (ECC-Net) bei Käufen aus einem anderen EU-Land oder an die Verbraucherbehörden deines Wohnsitzlandes wenden.',
      ] },
      { h: 'Wenn du Unternehmen oder Wiederverkäufer bist: deine Pflichten', p: [
        'Wenn du an deine eigenen Kunden weiterverkaufst, bist DU ihnen gegenüber der Verkäufer. Es obliegt dir, sie nach geltendem Recht zu informieren, die Rechnung zu stellen, ihren Widerruf und ihre gesetzliche Gewährleistung zu bearbeiten und die steuerlichen Pflichten dieses Verkaufs zu erfüllen.',
        'Du verpflichtest dich, die Produkte wahrheitsgemäß zu beschreiben und ihnen keine Eigenschaften, Zertifizierungen oder Herkünfte zuzuschreiben, die sie nicht haben, sowie in deinen Verkaufsunterlagen Marken- und Urheberrechte Dritter zu achten.',
        'FREISTELLUNG. Du stellst uns —uns, unsere Mitarbeitenden und unsere Lieferanten— von jeder Forderung, Sanktion, jedem Schaden oder Aufwand frei, einschließlich angemessener Kosten der Rechtsverteidigung, die auf deinem Verstoß gegen diese Bedingungen, gegen das für deine Tätigkeit geltende Recht oder auf dem Verhältnis zwischen dir und deinen Endkunden beruhen. Diese Pflicht besteht nach Vertragsende fort.',
        'Bindest du die Plattform über unsere API oder unsere Konnektoren ein, hältst du die veröffentlichten Nutzungsgrenzen ein und verwendest sie nicht, um den Katalog zu vervielfältigen zu anderen Zwecken als dem vereinbarten Weiterverkauf.',
      ] },
      { h: 'Was passiert, wenn etwas schiefgeht', p: [
        `Kommt die Bestellung nicht an, beschädigt an, unvollständig an oder entspricht sie nicht dem Bestellten, melde es uns über dein Konto oder per E-Mail an ${CO.email} unter Angabe der Bestellnummer. Je früher wir davon erfahren, desto eher können wir beim Transportunternehmen reklamieren, das eigene Fristen hat.`,
        'Wir eröffnen einen Vorgang und halten dich über den Verlauf auf dem Laufenden. Je nach Fall ist die Lösung ein erneuter Versand, ein Ersatz oder die Erstattung des Gezahlten; liegt die Verantwortung beim Transportunternehmen, führen wir die Reklamation mit ihm.',
        'Erstattungen erfolgen auf dasselbe Zahlungsmittel, das du verwendet hast, sofern nichts anderes vereinbart ist. Die Dauer hängt nach Auslösung der Anweisung von deinem Institut ab, nicht von uns.',
        'Ist das Problem eine Betriebsunterbrechung oder ein Fehler der Plattform, melde es genauso: Auch technische Vorfälle werden erfasst und beantwortet.',
      ] },
      { h: 'Unsere Haftung', p: [
        'Wir haften für die ordnungsgemäße Erfüllung der Pflichten, die wir in diesen Bedingungen übernehmen, nach Maßgabe des anwendbaren Rechts.',
        'NICHTS IN DIESEM VERTRAG SCHLIESST UNSERE HAFTUNG AUS ODER BESCHRÄNKT SIE bei Vorsatz, grober Fahrlässigkeit, Personenschäden, Haftung für fehlerhafte Produkte oder bei jeder anderen Haftung, deren Ausschluss das Gesetz nicht erlaubt. Jede Beschränkung dieses Abschnitts steht unter diesem Vorbehalt.',
        'Gegenüber KUNDEN, DIE KEINE VERBRAUCHER SIND, und im größtmöglichen gesetzlich zulässigen Umfang: Wir haften nicht für entgangenen Gewinn, Geschäfts-, Kundschafts-, Daten- oder Chancenverlust noch für mittelbare oder Folgeschäden; und unsere gesamte Haftung für jede Forderung ist auf den Betrag begrenzt, den du uns in den zwölf Monaten vor dem auslösenden Ereignis gezahlt hast.',
        'Wir haften nicht für deine Nutzung der Plattform entgegen diesen Bedingungen oder dem Gesetz noch für die Pflichten, die dir gegenüber deinen eigenen Kunden obliegen.',
      ] },
      { h: 'Verfügbarkeit des Dienstes', p: [
        'Wir arbeiten daran, dass die Plattform durchgehend verfügbar ist, garantieren aber keine unterbrechungs- oder fehlerfreie Verfügbarkeit. Es kann zu Ausfällen durch Wartung, Aktualisierungen oder Ursachen außerhalb unseres Einflusses kommen.',
        'Ist eine Wartung geplant und wird sie den Dienst beeinträchtigen, werden wir uns bemühen, angemessen vorher zu informieren und sie in Zeiten geringer Nutzung durchzuführen.',
        'Wir können Funktionen ändern, aussetzen oder einstellen. Beeinträchtigt dich eine Änderung wesentlich und hast du ein laufendes Abonnement, kannst du es unter Erstattung des nicht verbrauchten Teils kündigen.',
      ] },
      { h: 'Zulässige Nutzung und Sperrung', p: [
        'Du darfst die Plattform nicht für rechtswidrige Zwecke nutzen, nicht zur Verletzung von Rechten Dritter, nicht zum Einschleusen von Schadcode, nicht zum Versuch, auf fremde Daten oder Konten zuzugreifen, und nicht für Reverse Engineering, massenhaftes Auslesen von Daten oder jede Nutzung, die den Dienst beeinträchtigt.',
        'Wir können ein Konto sperren oder schließen, das gegen diese Bedingungen oder das Gesetz verstößt, oder bei begründetem Betrugsverdacht. Sofern Dringlichkeit oder Gesetz nicht entgegenstehen, informieren wir dich vorher unter Angabe des Grundes, und du kannst Stellung nehmen.',
        'Die Sperrung befreit dich nicht von bereits fälligen Beträgen und berührt laufende Bestellungen nicht, die je nach Fall ausgeführt oder erstattet werden.',
      ] },
      { h: 'Geistiges Eigentum', p: [
        'Die Plattform, ihre Software, ihr Design, ihre Marken und die von uns erstellten Inhalte gehören uns oder denen, die uns die Nutzung lizenziert haben. Dein Konto gibt dir das Recht, den Dienst zu nutzen, nicht, dir eines dieser Elemente anzueignen.',
        'Bilder und Beschreibungen des Katalogs werden dir zur Verfügung gestellt, um die über die Plattform erworbenen Produkte zu verkaufen. Diese Nutzung macht dich nicht zum Inhaber irgendeines Rechts daran und berechtigt dich nicht, sie zu anderen Zwecken zu verwenden.',
        'Von dir eingebrachte Inhalte bleiben deine; mit ihrer Veröffentlichung räumst du uns die zur Erbringung des Dienstes unbedingt erforderliche Lizenz ein.',
      ] },
      { h: 'Höhere Gewalt', p: [
        'Wir haften nicht für Nichterfüllung oder Verzug aufgrund von Umständen außerhalb unseres zumutbaren Einflussbereichs: Naturkatastrophen, bewaffnete Konflikte, Unruhen, Epidemien, Streiks außerhalb unserer Belegschaft, behördliche Entscheidungen, Grenz- oder Zollschließungen, großflächige Ausfälle von Telekommunikationsnetzen oder der Stromversorgung.',
        'Dauert der Umstand länger als dreißig Tage, kann jede Partei den betroffenen Vertrag beenden, unter Erstattung des Gezahlten und nicht Erbrachten. Diese Klausel erfasst weder bloße wirtschaftliche Schwierigkeiten noch Kostensteigerungen.',
      ] },
      { h: 'Laufzeit, Kontoschließung und Kündigung', p: [
        'Der Vertrag gilt, solange du dein Konto behältst. Du kannst es jederzeit in deinem Profil schließen, ohne Begründung und ohne Strafe.',
        'Die Schließung kündigt für sich genommen weder ein laufendes Abonnement noch bereits bestätigte Bestellungen. Steuerunterlagen bewahren wir so lange auf, wie das Gesetz es verlangt, wie in der Datenschutzerklärung dargelegt.',
        'Klauseln, die ihrer Natur nach das Vertragsende überdauern müssen —Freistellung, Haftung, geistiges Eigentum, anwendbares Recht und Gerichtsstand—, bleiben in Kraft.',
      ] },
      { h: 'Änderungen dieser Bedingungen', p: [
        'Wir können diese Bedingungen ändern, um sie an rechtliche, technische oder dienstbezogene Änderungen anzupassen. Wir veröffentlichen die neue Fassung mit ihrem Datum und informieren alle aktiven Konten per E-Mail.',
        'Bist du mit der neuen Fassung nicht einverstanden, kannst du dein Konto schließen, bevor sie greift. Zuvor bestätigte Bestellungen richten sich nach der bei ihrer Bestätigung geltenden Fassung.',
      ] },
      { h: 'Salvatorische Klausel', p: ['Erklärt eine zuständige Stelle eine Klausel für nichtig oder undurchsetzbar, wird sie im gesetzlich zulässigen Umfang durch eine wirksame Klausel gleicher Wirkung ersetzt; der übrige Vertrag bleibt vollumfänglich in Kraft.'] },
      { h: 'Anwendbares Recht und Streitbeilegung', p: [
        'Diese Bedingungen unterliegen dem Recht des Bundesstaats Wyoming (USA), in dem die Betreibergesellschaft gegründet ist, unbeschadet zwingender Vorschriften, die anwendbar sein können.',
        'Bist du VERBRAUCHER, nimmt dir diese Wahl nicht den Schutz, den dir die zwingenden Vorschriften deines gewöhnlichen Aufenthaltslandes gewähren (Verordnung (EG) Nr. 593/2008, „Rom I“, Art. 6). Wohnst du in der Europäischen Union, kannst du uns vor den Gerichten deines Wohnsitzes verklagen, und wir können dich nur dort verklagen (Verordnung (EU) Nr. 1215/2012, „Brüssel Ia“).',
        'Bist du KEIN Verbraucher, unterwerfen sich die Parteien den zuständigen Gerichten des Bundesstaats Wyoming (USA) und verzichten auf jeden anderen Gerichtsstand, der ihnen zustehen könnte.',
        `Bevor du vor Gericht gehst, schreib uns bitte an ${CO.email}: Die meisten Probleme lassen sich so lösen, und schneller.`,
      ] },
    ],
  },
  it: {
    title: 'Termini e condizioni d’uso', updated: LEGAL_UPDATED,
    intro: 'Questi termini regolano l’accesso alla piattaforma NX036 e il suo utilizzo e formano un contratto tra te e noi. Leggili: creando un account dichiari di averli letti e accettati. Sono scritti per poter essere verificati — se qualcosa qui non corrisponde a ciò che facciamo, è un nostro errore e vogliamo saperlo.',
    sections: [
      { h: 'Chi siamo', p: [`Il titolare della piattaforma è ${CO.name}, EIN ${CO.taxId}, con domicilio in ${addr('it')}, che opera con il nome commerciale NX036. Puoi scriverci in qualsiasi momento a ${CO.email}.`] },
      { h: 'A chi si applicano questi termini', p: [
        'La piattaforma è usata da due tipi di clienti molto diversi e non si può applicare loro lo stesso trattamento, perciò questi termini distinguono espressamente tra i due:',
        'Sei CONSUMATORE se acquisti per uso personale, al di fuori di qualsiasi attività professionale o imprenditoriale. La normativa a tutela dei consumatori ti si applica integralmente, e nulla in questo contratto la limita o la sostituisce. Le sezioni che ti riconoscono tali diritti prevalgono su qualsiasi altra che possa contraddirle.',
        'Sei IMPRESA O RIVENDITORE se agisci nell’ambito di un’attività professionale, il che include chi acquista per rivendere, integra la piattaforma nel proprio negozio o usa la nostra API. In tal caso i diritti dei consumatori non ti si applicano —perché giuridicamente non sei consumatore— e si applicano invece gli obblighi specifici della sezione corrispondente.',
        'Se hai dubbi sulla categoria in cui rientri, scrivici prima di contrattare. In caso di conflitto interpretativo, e in presenza di indizi di entrambe le condizioni, si applicherà il regime del consumatore in quanto più protettivo.',
      ] },
      { h: 'Che cos’è la piattaforma e che cosa non è', p: [
        'NX036 è una piattaforma tecnologica che dà accesso a un catalogo di prodotti di fornitori, gestisce gli ordini e ne coordina la spedizione e lo sdoganamento.',
        'Quando l’ordine è effettuato da un consumatore sul nostro negozio, agiamo come venditore e rispondiamo come tale nei suoi confronti, con tutto ciò che ne consegue.',
        'Quando un rivenditore usa la piattaforma per servire gli ordini dei SUOI clienti, la vendita a quei clienti finali è sua, non nostra: noi vendiamo a lui e gli forniamo il servizio logistico. È lui che contratta con il proprio acquirente, emette la propria fattura, cura il post-vendita e risponde degli obblighi di legge di quella vendita.',
        'Non fabbrichiamo i prodotti. Quando la normativa richiede di identificare un operatore economico o il fabbricante, tale informazione compare nella scheda di ogni prodotto e in fattura.',
      ] },
      { h: 'Il tuo account', p: [
        'Per usare la piattaforma ti serve un account, devi essere maggiorenne e avere la capacità di contrattare. I dati che ci fornisci devono essere veritieri e aggiornati; se smettono di esserlo, aggiornali.',
        'Sei responsabile della riservatezza delle tue credenziali e dell’attività svolta con il tuo account. Se sospetti un accesso non autorizzato, avvisaci subito e cambia la password. Offriamo la verifica in due passaggi e ti consigliamo di attivarla.',
        'Un account è personale e non trasferibile. Non puoi cederlo, rivenderlo né condividere l’accesso con terzi estranei alla tua organizzazione.',
      ] },
      { h: 'Prezzi, pagamenti e imposte', p: [
        'I prezzi sono mostrati nella valuta che hai attiva, con l’IVA inclusa nei paesi in cui ci occupiamo noi di pagarla. Prima di confermare vedi il totale con le spese di spedizione, ed è quello l’importo addebitato.',
        'I pagamenti sono elaborati tramite fornitori specializzati (Stripe, PayPal) o con il saldo del tuo portafoglio. Non conserviamo i dati completi della tua carta.',
        'I prezzi possono cambiare in qualsiasi momento, ma mai retroattivamente: un ordine già confermato mantiene il prezzo al quale è stato confermato. Gli abbonamenti si rinnovano secondo il periodo sottoscritto finché non li disdici.',
        'Nei paesi in cui l’IVA all’importazione si paga alla consegna, il prezzo non la include: ti mostriamo un importo stimato prima del pagamento, che non si somma al totale, e la cifra esatta la stabilisce la dogana. I dazi che addebitiamo noi sono mostrati prima del pagamento. Se la destinazione richiede formalità aggiuntive a carico del destinatario, te lo indicheremo.',
      ] },
      { h: 'Ordini, spedizioni e dogana', p: [
        'Un ordine si perfeziona quando lo confermiamo, non prima. Possiamo rifiutare o annullare un ordine —rimborsando integralmente quanto addebitato— se il prodotto non è più disponibile, in caso di errore manifesto di prezzo, se la destinazione non è servibile o se rileviamo un uso fraudolento.',
        'I tempi di consegna che mostriamo sono stime basate sulle informazioni del vettore, non impegni su una data certa, salvo diversa indicazione espressa.',
        'Le spedizioni internazionali sono soggette ai controlli doganali del Paese di destinazione. Perché il pacco arrivi, il vettore e le autorità ricevono i dati del destinatario e della merce, come dettagliato nell’informativa sulla privacy.',
        'Alcuni prodotti non possono essere spediti verso determinate destinazioni per restrizioni di legge o del vettore. La piattaforma non consente di completare tali ordini.',
        'Le spedizioni verso l’Unione europea sono soggette a un dazio fisso per articolo. Il vettore lo incassa al momento della presa in carico del pacco e non lo rimborsa in seguito per alcun motivo. Se eserciti il diritto di recesso, ci facciamo carico noi di quel costo e il tuo rimborso non ne risente. Se la restituzione avviene perché rifiuti il pacco, perché l’indirizzo fornito è errato o perché la consegna fallisce per cause a te imputabili, il dazio viene detratto dall’importo da rimborsare.',
      ] },
      { h: 'Se sei consumatore: i tuoi diritti', p: [
        `Hai diritto di recedere dal contratto entro QUATTORDICI (14) giorni di calendario dal ricevimento del prodotto, senza doverlo motivare e senza penalità. Puoi comunicarcelo con qualsiasi mezzo inequivoco, incluso un messaggio a ${CO.email}. I dettagli e le eccezioni di legge sono nella nostra politica di recesso.`,
        'I prodotti godono della garanzia legale di conformità riconosciuta dal diritto dell’Unione europea (direttiva (UE) 2019/771): almeno DUE (2) anni dalla consegna, e di più se la legge del tuo Paese di residenza la estende (in Spagna, ad esempio, sono TRE (3) anni). Se il prodotto non è conforme, hai diritto alla riparazione o alla sostituzione e, se del caso, alla riduzione del prezzo o alla risoluzione del contratto. Almeno nel primo anno —e più a lungo nei Paesi la cui legge lo prevede— si presume che il difetto esistesse già alla consegna, quindi non devi dimostrarlo.',
        'Nessuna clausola di questi termini limita, esclude o condiziona tali diritti. Se una potesse essere interpretata in tal senso, si avrà per non apposta per quanto ti riguarda.',
        'Se qualcosa non è stato risolto in modo soddisfacente, puoi rivolgerti a un organismo accreditato di risoluzione alternativa delle controversie (ADR), alla rete dei Centri europei dei consumatori (ECC-Net) se acquisti da un altro Paese dell’Unione, o alle autorità di tutela dei consumatori del tuo Paese di residenza.',
      ] },
      { h: 'Se sei impresa o rivenditore: i tuoi obblighi', p: [
        'Quando rivendi ai tuoi clienti, SEI TU il venditore nei loro confronti. Spetta a te informarli secondo la normativa applicabile, emettere la fattura, gestire il loro recesso e la garanzia legale, e adempiere agli obblighi fiscali di quella vendita.',
        'Ti impegni a descrivere i prodotti in modo veritiero e a non attribuire loro caratteristiche, certificazioni o origini che non hanno, nonché a rispettare i diritti di marchio e di proprietà intellettuale di terzi nei tuoi materiali di vendita.',
        'MANLEVA. Ci terrai indenni —noi, il nostro personale e i nostri fornitori— da qualsiasi pretesa, sanzione, danno o spesa, comprese le ragionevoli spese di difesa legale, derivanti dal tuo inadempimento di questi termini, della normativa applicabile alla tua attività, o dal rapporto tra te e i tuoi clienti finali. Tale obbligo sopravvive alla cessazione del contratto.',
        'Se integri la piattaforma tramite la nostra API o i nostri connettori, rispetterai i limiti d’uso pubblicati e non la userai per replicare il catalogo per finalità estranee alla rivendita pattuita.',
      ] },
      { h: 'Che cosa succede se qualcosa va storto', p: [
        `Se l’ordine non arriva, arriva danneggiato, arriva incompleto o non corrisponde a quanto ordinato, segnalacelo dal tuo account o scrivendo a ${CO.email}, indicando il numero d’ordine. Prima lo sappiamo, prima possiamo reclamare nei confronti del vettore, che ha tempi propri.`,
        'Apriremo una segnalazione e ti informeremo del suo andamento. A seconda del caso, la soluzione sarà la rispedizione del prodotto, la sua sostituzione o il rimborso di quanto pagato; quando la responsabilità è del vettore, gestiremo il reclamo con lui.',
        'I rimborsi avvengono sullo stesso mezzo di pagamento che hai usato, salvo diverso accordo. I tempi dipendono dal tuo istituto, non da noi, una volta emesso l’ordine.',
        'Se il problema è un’interruzione del servizio o un errore della piattaforma, segnalacelo lo stesso: anche gli incidenti tecnici vengono registrati e gestiti.',
      ] },
      { h: 'La nostra responsabilità', p: [
        'Rispondiamo del corretto adempimento degli obblighi che assumiamo in questi termini, secondo la legge applicabile.',
        'NULLA IN QUESTO CONTRATTO ESCLUDE O LIMITA la nostra responsabilità per dolo, colpa grave, danni alla persona, responsabilità da prodotto difettoso, né alcun’altra che la legge non consenta di escludere. Ogni limitazione di questa sezione si intende soggetta a tale limite.',
        'Verso CLIENTI CHE NON SONO CONSUMATORI e nella massima misura consentita dalla legge: non rispondiamo del lucro cessante, della perdita di affari, di clientela, di dati o di opportunità, né di danni indiretti o consequenziali; e la nostra responsabilità complessiva per qualsiasi pretesa è limitata all’importo che ci hai corrisposto nei dodici mesi precedenti il fatto che la origina.',
        'Non rispondiamo dell’uso che fai della piattaforma in violazione di questi termini o della legge, né degli obblighi che spettano a te verso i tuoi clienti.',
      ] },
      { h: 'Disponibilità del servizio', p: [
        'Lavoriamo perché la piattaforma sia disponibile con continuità, ma non garantiamo una disponibilità ininterrotta né esente da errori. Possono verificarsi fermi per manutenzione, aggiornamenti o cause a noi estranee.',
        'Quando la manutenzione è programmata e inciderà sul servizio, cercheremo di avvisare con ragionevole anticipo e di effettuarla nelle fasce di minor utilizzo.',
        'Possiamo modificare, sospendere o ritirare funzionalità. Se una modifica ti pregiudica in modo sostanziale e hai un abbonamento in corso, potrai disdirlo con rimborso della parte non fruita.',
      ] },
      { h: 'Uso accettabile e sospensione', p: [
        'Non puoi usare la piattaforma per fini illeciti, per violare diritti di terzi, per introdurre codice dannoso, per tentare di accedere a dati o account altrui, né per effettuare reverse engineering, estrazione massiva di dati o qualsiasi uso che degradi il servizio.',
        'Possiamo sospendere o chiudere un account che violi questi termini o la legge, o in presenza di fondato sospetto di frode. Salvo che l’urgenza o la legge lo impediscano, ti avviseremo prima indicando il motivo, e potrai far valere le tue ragioni.',
        'La sospensione non ti libera dagli importi già maturati né incide sugli ordini in corso, che saranno completati o rimborsati a seconda dei casi.',
      ] },
      { h: 'Proprietà intellettuale', p: [
        'La piattaforma, il suo software, il suo design, i suoi marchi e i contenuti che realizziamo sono nostri o di chi ce ne ha concesso l’uso. Il tuo account ti dà il diritto di usare il servizio, non di appropriarti di alcuno di tali elementi.',
        'Le immagini e le descrizioni del catalogo sono messe a tua disposizione per vendere i prodotti acquistati tramite la piattaforma. Tale uso non ti rende titolare di alcun diritto su di esse né ti autorizza a impiegarle per altri fini.',
        'I contenuti che apporti restano tuoi; pubblicandoli ci concedi la licenza strettamente necessaria a erogarti il servizio.',
      ] },
      { h: 'Forza maggiore', p: [
        'Non risponderemo dell’inadempimento o del ritardo dovuto a circostanze fuori dal nostro ragionevole controllo: catastrofi naturali, conflitti armati, disordini, epidemie, scioperi estranei al nostro personale, decisioni delle autorità, chiusure di frontiere o dogane, guasti generalizzati delle reti di telecomunicazione o della fornitura elettrica.',
        'Se la circostanza si protrae oltre trenta giorni, ciascuna parte potrà risolvere il contratto interessato, con rimborso di quanto pagato e non prestato. Questa clausola non copre la mera difficoltà economica né l’aumento dei costi.',
      ] },
      { h: 'Durata, chiusura dell’account e disdetta', p: [
        'Il contratto è in vigore finché mantieni il tuo account. Puoi chiuderlo quando vuoi dal tuo profilo, senza dare spiegazioni e senza penalità.',
        'La chiusura non annulla di per sé un abbonamento in corso né gli ordini già confermati. Conserviamo la documentazione fiscale per il tempo richiesto dalla legge, come dettagliato nell’informativa sulla privacy.',
        'Le clausole che per loro natura devono sopravvivere alla cessazione —manleva, responsabilità, proprietà intellettuale, legge applicabile e foro— resteranno in vigore.',
      ] },
      { h: 'Modifiche a questi termini', p: [
        'Possiamo modificare questi termini per adeguarli a cambiamenti normativi, tecnici o del servizio. Pubblicheremo la nuova versione con la sua data e avviseremo via e-mail tutti gli account attivi.',
        'Se non sei d’accordo con la nuova versione, puoi chiudere il tuo account prima che entri in vigore. Gli ordini confermati in precedenza sono regolati dalla versione vigente al momento della conferma.',
      ] },
      { h: 'Nullità parziale', p: ['Se un’autorità competente dichiara nulla o inapplicabile una clausola, questa sarà sostituita da una valida di effetto equivalente nei limiti consentiti dalla legge, e il resto del contratto resterà pienamente in vigore.'] },
      { h: 'Legge applicabile e risoluzione delle controversie', p: [
        'Questi termini sono regolati dalla legge dello Stato del Wyoming (Stati Uniti), dove è costituita la società titolare, fatte salve le norme imperative eventualmente applicabili.',
        'Se sei CONSUMATORE, questa scelta non ti priva della tutela accordata dalle norme imperative del tuo Paese di residenza abituale (regolamento (CE) n. 593/2008, «Roma I», art. 6). Se risiedi nell’Unione europea, potrai citarci davanti ai tribunali del tuo domicilio, e noi potremo convenirti solo davanti a essi (regolamento (UE) n. 1215/2012, «Bruxelles I bis»).',
        'Se NON sei consumatore, le parti si sottopongono ai tribunali competenti dello Stato del Wyoming (Stati Uniti), con rinuncia a ogni altro foro che potesse loro competere.',
        `Prima di rivolgerti ai tribunali ti chiediamo di scriverci a ${CO.email}: la maggior parte dei problemi si risolve così, e più in fretta.`,
      ] },
    ],
  },
  nl: {
    title: 'Algemene gebruiksvoorwaarden', updated: LEGAL_UPDATED,
    intro: 'Deze voorwaarden regelen de toegang tot en het gebruik van het NX036-platform en vormen een overeenkomst tussen jou en ons. Lees ze: door een account aan te maken verklaar je ze gelezen en aanvaard te hebben. Ze zijn zo geschreven dat je ze kunt controleren — klopt hier iets niet met wat we werkelijk doen, dan is dat onze fout en willen we het horen.',
    sections: [
      { h: 'Wie we zijn', p: [`Het platform wordt geëxploiteerd door ${CO.name}, EIN ${CO.taxId}, gevestigd te ${addr('nl')}, handelend onder de naam NX036. Je kunt ons altijd schrijven op ${CO.email}.`] },
      { h: 'Voor wie deze voorwaarden gelden', p: [
        'Het platform wordt gebruikt door twee heel verschillende soorten klanten, en voor hen kan niet hetzelfde gelden; daarom maken deze voorwaarden uitdrukkelijk onderscheid:',
        'Je bent CONSUMENT als je koopt voor persoonlijk gebruik, buiten enige beroeps- of bedrijfsmatige activiteit. Het consumentenrecht is volledig op jou van toepassing, en niets in deze overeenkomst beperkt of vervangt het. De secties die je die rechten toekennen gaan voor op elke andere die ze zou kunnen tegenspreken.',
        'Je bent ONDERNEMING OF WEDERVERKOPER als je handelt in het kader van een beroepsactiviteit, waaronder wie koopt om door te verkopen, het platform in de eigen winkel integreert of onze API gebruikt. In dat geval gelden de consumentenrechten niet voor jou —omdat je juridisch geen consument bent— en gelden wel de specifieke verplichtingen van de betreffende sectie.',
        'Twijfel je in welke categorie je valt, schrijf ons dan vóór het sluiten van de overeenkomst. Bij uitlegverschil, en wanneer er aanwijzingen voor beide hoedanigheden zijn, geldt het consumentenregime als het meest beschermende.',
      ] },
      { h: 'Wat het platform is en wat niet', p: [
        'NX036 is een technologieplatform dat toegang geeft tot een catalogus van producten van leveranciers, bestellingen beheert en de verzending en inklaring ervan coördineert.',
        'Wordt de bestelling geplaatst door een consument in onze eigen winkel, dan treden wij op als verkoper en zijn wij als zodanig jegens hem aansprakelijk, met alles wat daarbij hoort.',
        'Gebruikt een wederverkoper het platform om bestellingen van ZIJN klanten uit te voeren, dan is de verkoop aan die eindklanten de zijne, niet de onze: wij verkopen aan hem en verlenen hem de logistieke dienst. Hij is degene die met zijn koper contracteert, zijn factuur uitreikt, de nazorg verzorgt en instaat voor de wettelijke verplichtingen van die verkoop.',
        'Wij vervaardigen de producten niet. Waar de regelgeving vereist dat een marktdeelnemer of de fabrikant wordt geïdentificeerd, staat die informatie op de pagina van elk product en op de factuur.',
      ] },
      { h: 'Je account', p: [
        'Om het platform te gebruiken heb je een account nodig, moet je meerderjarig zijn en bekwaam om overeenkomsten te sluiten. De gegevens die je ons verstrekt moeten juist en actueel zijn; zijn ze dat niet meer, werk ze dan bij.',
        'Je bent verantwoordelijk voor de vertrouwelijkheid van je inloggegevens en voor de activiteit die met je account plaatsvindt. Vermoed je onbevoegde toegang, laat het ons dan meteen weten en wijzig je wachtwoord. We bieden verificatie in twee stappen en raden aan die in te schakelen.',
        'Een account is persoonlijk en niet overdraagbaar. Je mag het niet overdragen, doorverkopen of de toegang delen met derden buiten je organisatie.',
      ] },
      { h: 'Prijzen, betalingen en belastingen', p: [
        'Prijzen worden getoond in de valuta die je actief hebt, inclusief btw in de landen waar wij die voor je afdragen. Vóór bevestiging zie je het totaal met verzendkosten, en dat is het bedrag dat in rekening wordt gebracht.',
        'Betalingen worden verwerkt via gespecialiseerde aanbieders (Stripe, PayPal) of met het saldo van je portemonnee. We bewaren geen volledige kaartgegevens.',
        'Prijzen kunnen op elk moment wijzigen, maar nooit met terugwerkende kracht: een reeds bevestigde bestelling behoudt de prijs waartegen zij is bevestigd. Abonnementen verlengen volgens de afgesloten periode totdat je ze opzegt.',
        'In landen waar de btw bij invoer bij ontvangst wordt betaald, zit die niet in de prijs: we tonen je vóór betaling een geschat bedrag, dat niet bij het totaal wordt opgeteld, en de douane bepaalt het exacte bedrag. Invoerrechten die wij in rekening brengen worden vóór betaling getoond. Vraagt de bestemming aanvullende formaliteiten van de ontvanger, dan melden we dat.',
      ] },
      { h: 'Bestellingen, verzending en douane', p: [
        'Een bestelling komt tot stand wanneer wij haar bevestigen, niet eerder. We kunnen een bestelling weigeren of annuleren —met volledige terugbetaling van het in rekening gebrachte— als het product niet meer beschikbaar is, bij een kennelijke prijsfout, als de bestemming niet bediend kan worden of als we frauduleus gebruik vaststellen.',
        'De getoonde levertijden zijn schattingen op basis van informatie van de vervoerder, geen harde datumtoezeggingen, tenzij uitdrukkelijk anders vermeld.',
        'Internationale zendingen zijn onderworpen aan de douanecontroles van het land van bestemming. Opdat het pakket aankomt, ontvangen de vervoerder en de autoriteiten de gegevens van de ontvanger en van de goederen, zoals uiteengezet in het privacybeleid.',
        'Sommige producten kunnen wegens wettelijke of vervoerdersbeperkingen niet naar bepaalde bestemmingen worden verzonden. Het platform staat het afronden van zulke bestellingen niet toe.',
        'Voor zendingen naar de Europese Unie geldt een vast invoerrecht per artikel. De vervoerder int dit bij inname van het pakket en betaalt het daarna om geen enkele reden terug. Als je je herroepingsrecht uitoefent, nemen wij die kosten voor onze rekening en verandert er niets aan je terugbetaling. Vindt de retour plaats doordat je het pakket weigert, doordat het opgegeven adres onjuist is of doordat de bezorging mislukt door oorzaken die aan jou toe te rekenen zijn, dan wordt het invoerrecht in mindering gebracht op het terug te betalen bedrag.',
      ] },
      { h: 'Ben je consument: je rechten', p: [
        `Je hebt het recht de overeenkomst te herroepen binnen VEERTIEN (14) kalenderdagen na ontvangst van het product, zonder opgave van redenen en zonder boete. Je kunt ons dat op elke ondubbelzinnige wijze laten weten, ook per e-mail aan ${CO.email}. De details en de wettelijke uitzonderingen staan in ons herroepingsbeleid.`,
        'Op de producten rust de wettelijke conformiteitsgarantie van het recht van de Europese Unie (Richtlijn (EU) 2019/771): minimaal TWEE (2) jaar vanaf levering, en langer als het recht van je land van verblijf die termijn verlengt (in Spanje bijvoorbeeld DRIE (3) jaar). Is het product niet conform, dan heb je recht op herstel of vervanging en, waar van toepassing, op prijsvermindering of ontbinding van de overeenkomst. Minstens het eerste jaar —en langer in landen waar de wet daarin voorziet— wordt vermoed dat het gebrek al bij levering bestond, dus dat hoef je niet te bewijzen.',
        'Geen enkele clausule van deze voorwaarden beperkt, sluit uit of stelt voorwaarden aan die rechten. Zou er een in die zin kunnen worden uitgelegd, dan geldt zij ten aanzien van jou als niet geschreven.',
        'Is iets niet naar tevredenheid opgelost, dan kun je terecht bij een erkende instantie voor alternatieve geschillenbeslechting (ADR), bij het netwerk van Europese Consumentencentra (ECC-Net) als je vanuit een ander EU-land koopt, of bij de consumentenautoriteiten van je land van verblijf.',
      ] },
      { h: 'Ben je onderneming of wederverkoper: je verplichtingen', p: [
        'Verkoop je door aan je eigen klanten, dan ben JIJ jegens hen de verkoper. Het is aan jou hen te informeren volgens het toepasselijke recht, de factuur uit te reiken, hun herroeping en wettelijke garantie af te handelen en de fiscale verplichtingen van die verkoop na te komen.',
        'Je verbindt je ertoe de producten naar waarheid te beschrijven en er geen eigenschappen, certificeringen of herkomsten aan toe te schrijven die ze niet hebben, en in je verkoopmateriaal merk- en intellectuele-eigendomsrechten van derden te respecteren.',
        'VRIJWARING. Je vrijwaart ons —ons, ons personeel en onze leveranciers— tegen elke aanspraak, sanctie, schade of kosten, met inbegrip van redelijke kosten van juridische verdediging, die voortvloeien uit jouw schending van deze voorwaarden, van de op jouw activiteit toepasselijke regelgeving, of uit de verhouding tussen jou en je eindklanten. Deze verplichting blijft na het einde van de overeenkomst bestaan.',
        'Integreer je het platform via onze API of onze koppelingen, dan houd je je aan de gepubliceerde gebruikslimieten en gebruik je het niet om de catalogus te repliceren voor doeleinden buiten de afgesproken wederverkoop.',
      ] },
      { h: 'Wat gebeurt er als er iets misgaat', p: [
        `Komt de bestelling niet aan, beschadigd aan, onvolledig aan of komt zij niet overeen met wat is besteld, meld het ons dan via je account of per e-mail aan ${CO.email}, met vermelding van het bestelnummer. Hoe eerder we het weten, hoe eerder we kunnen reclameren bij de vervoerder, die eigen termijnen hanteert.`,
        'We openen een melding en houden je op de hoogte van het verloop. Afhankelijk van het geval is de oplossing herzending van het product, vervanging of terugbetaling van wat je hebt betaald; ligt de verantwoordelijkheid bij de vervoerder, dan handelen wij de claim met hem af.',
        'Terugbetalingen gebeuren op hetzelfde betaalmiddel dat je hebt gebruikt, tenzij anders afgesproken. De termijn hangt na het geven van de opdracht af van jouw bank, niet van ons.',
        'Is het probleem een storing van de dienst of een fout van het platform, meld het dan net zo goed: ook technische incidenten worden geregistreerd en beantwoord.',
      ] },
      { h: 'Onze aansprakelijkheid', p: [
        'Wij staan in voor de correcte nakoming van de verplichtingen die wij in deze voorwaarden op ons nemen, overeenkomstig het toepasselijke recht.',
        'NIETS IN DEZE OVEREENKOMST SLUIT ONZE AANSPRAKELIJKHEID UIT OF BEPERKT HAAR bij opzet, grove schuld, persoonlijk letsel, productaansprakelijkheid, of enige andere die de wet niet toestaat uit te sluiten. Elke beperking in deze sectie geldt onder dat voorbehoud.',
        'Jegens KLANTEN DIE GEEN CONSUMENT ZIJN en voor zover de wet dat toestaat: wij zijn niet aansprakelijk voor winstderving, verlies van omzet, van klanten, van gegevens of van kansen, noch voor indirecte of gevolgschade; en onze totale aansprakelijkheid voor welke aanspraak dan ook is beperkt tot het bedrag dat je ons in de twaalf maanden vóór de gebeurtenis hebt betaald.',
        'Wij zijn niet aansprakelijk voor jouw gebruik van het platform in strijd met deze voorwaarden of met de wet, noch voor de verplichtingen die op jou rusten jegens je eigen klanten.',
      ] },
      { h: 'Beschikbaarheid van de dienst', p: [
        'We werken eraan dat het platform doorlopend beschikbaar is, maar we garanderen geen ononderbroken of foutloze beschikbaarheid. Er kan uitval zijn door onderhoud, updates of oorzaken buiten ons bereik.',
        'Is onderhoud gepland en zal het de dienst raken, dan proberen we redelijk op voorhand te waarschuwen en het uit te voeren tijdens rustige uren.',
        'We kunnen functionaliteiten wijzigen, opschorten of intrekken. Benadeelt een wijziging je wezenlijk en heb je een lopend abonnement, dan kun je dat opzeggen met terugbetaling van het niet gebruikte deel.',
      ] },
      { h: 'Aanvaardbaar gebruik en opschorting', p: [
        'Je mag het platform niet gebruiken voor onrechtmatige doeleinden, om rechten van derden te schenden, om schadelijke code te introduceren, om te proberen toegang te krijgen tot andermans gegevens of accounts, noch voor reverse engineering, massale gegevensextractie of enig gebruik dat de dienst aantast.',
        'We kunnen een account opschorten of sluiten dat deze voorwaarden of de wet schendt, of bij gegronde verdenking van fraude. Tenzij spoed of de wet zich ertegen verzet, waarschuwen we je vooraf met opgave van de reden, en kun je aanvoeren wat je gepast acht.',
        'Opschorting ontslaat je niet van reeds verschuldigde bedragen en raakt lopende bestellingen niet, die naargelang het geval worden voltooid of terugbetaald.',
      ] },
      { h: 'Intellectuele eigendom', p: [
        'Het platform, de software, het ontwerp, de merken en de content die wij maken zijn van ons of van wie ons het gebruik ervan in licentie heeft gegeven. Je account geeft je het recht de dienst te gebruiken, niet om je een van die elementen toe te eigenen.',
        'Afbeeldingen en beschrijvingen uit de catalogus worden je ter beschikking gesteld om de via het platform verworven producten te verkopen. Dat gebruik maakt je geen rechthebbende erop en geeft je geen toestemming ze voor andere doeleinden te gebruiken.',
        'Content die jij aanlevert blijft van jou; door die te publiceren verleen je ons de licentie die strikt nodig is om je de dienst te leveren.',
      ] },
      { h: 'Overmacht', p: [
        'Wij zijn niet aansprakelijk voor niet-nakoming of vertraging als gevolg van omstandigheden buiten onze redelijke macht: natuurrampen, gewapende conflicten, onlusten, epidemieën, stakingen buiten ons eigen personeel, besluiten van autoriteiten, sluiting van grenzen of douane, grootschalige storingen van telecommunicatienetwerken of van de stroomvoorziening.',
        'Duurt de omstandigheid langer dan dertig dagen, dan kan elk van beide partijen de betrokken overeenkomst ontbinden, met terugbetaling van wat is betaald en niet geleverd. Deze bepaling dekt geen loutere economische tegenslag of kostenstijging.',
      ] },
      { h: 'Duur, opzegging en beëindiging', p: [
        'De overeenkomst geldt zolang je je account behoudt. Je kunt het sluiten wanneer je wilt via je profiel, zonder opgave van redenen en zonder boete.',
        'Sluiting zegt op zichzelf geen lopend abonnement op en raakt reeds bevestigde bestellingen niet. Fiscale documentatie bewaren we zolang de wet dat vereist, zoals uiteengezet in het privacybeleid.',
        'Bepalingen die naar hun aard het einde moeten overleven —vrijwaring, aansprakelijkheid, intellectuele eigendom, toepasselijk recht en bevoegde rechter— blijven van kracht.',
      ] },
      { h: 'Wijzigingen in deze voorwaarden', p: [
        'We kunnen deze voorwaarden wijzigen om ze aan te passen aan juridische, technische of dienstgerelateerde veranderingen. We publiceren de nieuwe versie met haar datum en waarschuwen alle actieve accounts per e-mail.',
        'Ben je het niet eens met de nieuwe versie, dan kun je je account sluiten voordat die van kracht wordt. Eerder bevestigde bestellingen vallen onder de versie die gold op het moment van bevestiging.',
      ] },
      { h: 'Gedeeltelijke nietigheid', p: ['Verklaart een bevoegde autoriteit een bepaling nietig of niet-afdwingbaar, dan wordt die bepaling voor zover de wet dat toestaat vervangen door een geldige met gelijkwaardig effect, en blijft de rest van de overeenkomst volledig van kracht.'] },
      { h: 'Toepasselijk recht en geschillenbeslechting', p: [
        'Deze voorwaarden worden beheerst door het recht van de staat Wyoming (Verenigde Staten), waar de vennootschap is opgericht, onverminderd dwingende regels die van toepassing kunnen zijn.',
        'Ben je CONSUMENT, dan ontneemt deze keuze je niet de bescherming van de dwingende regels van je land van gewone verblijfplaats (Verordening (EG) nr. 593/2008, “Rome I”, art. 6). Woon je in de Europese Unie, dan kun je ons dagvaarden voor de rechter van je woonplaats en kunnen wij jou alleen daar dagvaarden (Verordening (EU) nr. 1215/2012, “Brussel I-bis”).',
        'Ben je GEEN consument, dan onderwerpen partijen zich aan de bevoegde rechtbanken van de staat Wyoming (Verenigde Staten), met afstand van elk ander forum dat hun zou toekomen.',
        `Voordat je naar de rechter stapt, vragen we je ons te schrijven op ${CO.email}: de meeste problemen worden zo opgelost, en sneller.`,
      ] },
    ],
  },
}

/*
 * Lo que la web guarda en tu equipo, cookie a cookie y clave a clave.
 *
 * Se declara TODO el almacenamiento, no solo las cookies: el artículo 22.2 de la LSSI habla de
 * «dispositivos de almacenamiento y recuperación de datos», y eso incluye lo que se guarda con
 * `localStorage`. Declarar solo las cookies y callar el resto es describir media realidad.
 *
 * Revisado contra el código el 4-sep-2026. La versión anterior nombraba `nx-locale` y `nx-currency`,
 * que no existen —las claves reales llevan el prefijo `nx036-`—, y no mencionaba ni el carrito, ni la
 * sesión, ni el identificador de visitante de la afiliación.
 *
 * Los ocho idiomas (es, en, pt, zh, fr, de, it, nl), con las mismas filas y en el mismo orden: lo exige
 * `politica-de-cookies.spec.ts`. Los nombres de cookies y claves NO se traducen.
 */
export const COOKIE_TABLE: Record<string, CookieRow[]> = {
  es: [
    { name: 'nx_device', owner: 'Propia (cookie)', purpose: 'Reconocer el dispositivo para la seguridad de la sesión y avisarte de accesos nuevos.', duration: '1 año', category: 'Necesaria' },
    { name: 'nx036-locale · nx036-currency · nx036-theme', owner: 'Propia (cookie)', purpose: 'Recordar tu idioma, tu moneda y si prefieres el modo claro u oscuro, y poder servirte la página ya en tus preferencias desde el primer momento.', duration: '1 año', category: 'Necesaria' },
    { name: '__Host-nx_sesion · __Host-nx_csrf', owner: 'Propia (cookie)', purpose: 'Mantener tu sesión abierta sin pedirte la contraseña en cada página y comprobar que cada petición sale de nuestra web. No contienen ningún dato tuyo.', duration: '24 horas sin uso; 7 días como máximo', category: 'Necesaria' },
    { name: 'nx-salida-pendiente', owner: 'Propia (almacenamiento local)', purpose: 'Terminar de cerrar tu sesión si se cortó la conexión al salir.', duration: 'Hasta que se completa la salida', category: 'Necesaria' },
    { name: 'nx-cookie-consent', owner: 'Propia (almacenamiento local)', purpose: 'Recordar tu decisión sobre las cookies para no volver a preguntarte.', duration: 'Hasta que la cambias o borras los datos del sitio', category: 'Necesaria' },
    { name: 'nx036-cart-v2', owner: 'Propia (almacenamiento local)', purpose: 'Conservar tu cesta y tu lista de «guardar para más tarde» aunque cierres la pestaña.', duration: 'Hasta que vacías la cesta o borras los datos del sitio', category: 'Necesaria' },
    { name: 'nx036-country', owner: 'Propia (almacenamiento local)', purpose: 'Recordar tu país para calcular impuestos y aduanas sin volver a preguntártelo.', duration: 'Mientras dure la sesión de tu cuenta', category: 'Necesaria' },
    { name: 'nx036-country-view', owner: 'Propia (cookie)', purpose: 'Solo para cuentas de administración: recordar el país que se está mirando en el selector para ver los precios de ese mercado. El resto de personas no la usa.', duration: '1 año', category: 'Necesaria' },
    { name: 'nx036-aff-visitor', owner: 'Propia (almacenamiento local)', purpose: 'Identificador aleatorio que permite atribuir tu compra a quien te recomendó la tienda. No lleva ningún dato tuyo ni se cruza con tu cuenta salvo que compres.', duration: 'Hasta que borras los datos del sitio', category: 'Necesaria' },
    { name: 'nx036-catalog-view · nx036.welcome.v2 · nx036.avatar.* · nx036.chat.*', owner: 'Propia (almacenamiento local)', purpose: 'Recordar detalles de cómo usas la web: si prefieres ver el catálogo en cuadrícula o en lista, si ya te enseñamos la guía de bienvenida y dónde dejaste al asistente.', duration: 'Hasta que borras los datos del sitio', category: 'Necesaria' },
    { name: 'Sesión de pago', owner: 'Stripe / PayPal', purpose: 'Procesar el cobro y prevenir el fraude; solo se activan al ir a pagar.', duration: 'Según el proveedor', category: 'Necesaria' },
  ],
  en: [
    { name: 'nx_device', owner: 'First party (cookie)', purpose: 'Recognise the device for session security and alert you to new sign-ins.', duration: '1 year', category: 'Necessary' },
    { name: 'nx036-locale · nx036-currency · nx036-theme', owner: 'First party (cookie)', purpose: 'Remember your language, currency and light or dark mode, so the page can be served in your preferences from the very first moment.', duration: '1 year', category: 'Necessary' },
    { name: '__Host-nx_sesion · __Host-nx_csrf', owner: 'First party (cookie)', purpose: 'Keep you signed in without asking for your password on every page, and check that each request comes from our site. They contain no data about you.', duration: '24 hours without use; 7 days at most', category: 'Necessary' },
    { name: 'nx-salida-pendiente', owner: 'First party (local storage)', purpose: 'Finish signing you out if the connection dropped when you did.', duration: 'Until sign-out completes', category: 'Necessary' },
    { name: 'nx-cookie-consent', owner: 'First party (local storage)', purpose: 'Remember your cookie choice so we do not ask again.', duration: 'Until you change it or clear site data', category: 'Necessary' },
    { name: 'nx036-cart-v2', owner: 'First party (local storage)', purpose: 'Keep your basket and your saved-for-later list even if you close the tab.', duration: 'Until you empty the basket or clear site data', category: 'Necessary' },
    { name: 'nx036-country', owner: 'First party (local storage)', purpose: 'Remember your country to work out taxes and customs without asking again.', duration: 'For as long as your account session lasts', category: 'Necessary' },
    { name: 'nx036-country-view', owner: 'First party (cookie)', purpose: 'Administration accounts only: remember the country being viewed in the selector so prices of that market can be checked. Nobody else uses it.', duration: '1 year', category: 'Necessary' },
    { name: 'nx036-aff-visitor', owner: 'First party (local storage)', purpose: 'Random identifier that lets us credit your purchase to whoever referred you. It carries no data about you and is not linked to your account unless you buy.', duration: 'Until you clear site data', category: 'Necessary' },
    { name: 'nx036-catalog-view · nx036.welcome.v2 · nx036.avatar.* · nx036.chat.*', owner: 'First party (local storage)', purpose: 'Remember how you use the site: grid or list view, whether we already showed you the welcome guide, and where you left the assistant.', duration: 'Until you clear site data', category: 'Necessary' },
    { name: 'Payment session', owner: 'Stripe / PayPal', purpose: 'Process payment and prevent fraud; set only when you go to checkout.', duration: 'Per provider', category: 'Necessary' },
  ],
  pt: [
    { name: 'nx_device', owner: 'Própria (cookie)', purpose: 'Reconhecer o dispositivo para a segurança da sessão e avisá-lo de novos acessos.', duration: '1 ano', category: 'Necessária' },
    { name: 'nx036-locale · nx036-currency · nx036-theme', owner: 'Própria (cookie)', purpose: 'Lembrar o seu idioma, a sua moeda e se prefere o modo claro ou escuro, para lhe poder servir a página já com as suas preferências desde o primeiro momento.', duration: '1 ano', category: 'Necessária' },
    { name: '__Host-nx_sesion · __Host-nx_csrf', owner: 'Própria (cookie)', purpose: 'Manter a sua sessão iniciada sem lhe pedir a palavra-passe em cada página e verificar que cada pedido vem do nosso site. Não contêm nenhum dado seu.', duration: '24 horas sem utilização; 7 dias no máximo', category: 'Necessária' },
    { name: 'nx-salida-pendiente', owner: 'Própria (armazenamento local)', purpose: 'Acabar de terminar a sua sessão se a ligação falhou ao sair.', duration: 'Até a saída ficar concluída', category: 'Necessária' },
    { name: 'nx-cookie-consent', owner: 'Própria (armazenamento local)', purpose: 'Lembrar a sua decisão sobre os cookies para não voltar a perguntar.', duration: 'Até a alterar ou apagar os dados do site', category: 'Necessária' },
    { name: 'nx036-cart-v2', owner: 'Própria (armazenamento local)', purpose: 'Conservar o seu cesto e a sua lista de «guardar para mais tarde» mesmo que feche o separador.', duration: 'Até esvaziar o cesto ou apagar os dados do site', category: 'Necessária' },
    { name: 'nx036-country', owner: 'Própria (armazenamento local)', purpose: 'Lembrar o seu país para calcular impostos e alfândega sem voltar a perguntar.', duration: 'Enquanto durar a sessão da sua conta', category: 'Necessária' },
    { name: 'nx036-country-view', owner: 'Própria (cookie)', purpose: 'Apenas para contas de administração: lembrar o país que se está a consultar no seletor, para ver os preços desse mercado. As restantes pessoas não o utilizam.', duration: '1 ano', category: 'Necessária' },
    { name: 'nx036-aff-visitor', owner: 'Própria (armazenamento local)', purpose: 'Identificador aleatório que permite atribuir a sua compra a quem lhe recomendou a loja. Não contém nenhum dado seu nem se cruza com a sua conta, salvo se comprar.', duration: 'Até apagar os dados do site', category: 'Necessária' },
    { name: 'nx036-catalog-view · nx036.welcome.v2 · nx036.avatar.* · nx036.chat.*', owner: 'Própria (armazenamento local)', purpose: 'Lembrar detalhes de como utiliza o site: se prefere ver o catálogo em grelha ou em lista, se já lhe mostrámos o guia de boas-vindas e onde deixou o assistente.', duration: 'Até apagar os dados do site', category: 'Necessária' },
    { name: 'Sessão de pagamento', owner: 'Stripe / PayPal', purpose: 'Processar o pagamento e prevenir a fraude; só se ativam ao ir pagar.', duration: 'Conforme o fornecedor', category: 'Necessária' },
  ],
  zh: [
    { name: 'nx_device', owner: '自有（Cookie）', purpose: '识别设备，用于保障会话安全，并在出现新的登录时提醒您。', duration: '1 年', category: '必要' },
    { name: 'nx036-locale · nx036-currency · nx036-theme', owner: '自有（Cookie）', purpose: '记住您的语言、币种，以及您偏好浅色还是深色模式，以便从第一刻起就按您的偏好为您显示页面。', duration: '1 年', category: '必要' },
    { name: '__Host-nx_sesion · __Host-nx_csrf', owner: '自有（Cookie）', purpose: '保持您的登录状态，无需在每个页面都要求您输入密码，并核实每个请求均来自本网站。其中不含您的任何个人数据。', duration: '24 小时未使用即失效；最长 7 天', category: '必要' },
    { name: 'nx-salida-pendiente', owner: '自有（本地存储）', purpose: '如果您退出时网络中断，用于完成退出登录。', duration: '直至退出完成', category: '必要' },
    { name: 'nx-cookie-consent', owner: '自有（本地存储）', purpose: '记住您对 Cookie 的选择，以免再次询问。', duration: '直至您更改该选择或清除网站数据', category: '必要' },
    { name: 'nx036-cart-v2', owner: '自有（本地存储）', purpose: '即使您关闭标签页，也会保留您的购物车和“稍后购买”清单。', duration: '直至您清空购物车或清除网站数据', category: '必要' },
    { name: 'nx036-country', owner: '自有（本地存储）', purpose: '记住您所在的国家/地区，以便无需再次询问即可计算税费和海关费用。', duration: '在您的账户会话持续期间', category: '必要' },
    { name: 'nx036-country-view', owner: '自有（Cookie）', purpose: '仅限管理账户：记住在选择器中正在查看的国家/地区，以便查看该市场的价格。其他人不会使用它。', duration: '1 年', category: '必要' },
    { name: 'nx036-aff-visitor', owner: '自有（本地存储）', purpose: '随机标识符，用于将您的购买归属于向您推荐本店的人。它不包含您的任何数据，除非您下单，否则也不会与您的账户关联。', duration: '直至您清除网站数据', category: '必要' },
    { name: 'nx036-catalog-view · nx036.welcome.v2 · nx036.avatar.* · nx036.chat.*', owner: '自有（本地存储）', purpose: '记住您使用网站的一些细节：您偏好以网格还是列表查看商品目录、我们是否已向您展示欢迎指南，以及您上次使用助手的位置。', duration: '直至您清除网站数据', category: '必要' },
    { name: '支付会话', owner: 'Stripe / PayPal', purpose: '处理付款并防范欺诈；仅在您前往结账时启用。', duration: '视服务商而定', category: '必要' },
  ],
  fr: [
    { name: 'nx_device', owner: 'Propre (cookie)', purpose: 'Reconnaître l’appareil pour la sécurité de la session et vous avertir de toute nouvelle connexion.', duration: '1 an', category: 'Nécessaire' },
    { name: 'nx036-locale · nx036-currency · nx036-theme', owner: 'Propre (cookie)', purpose: 'Mémoriser votre langue, votre devise et votre préférence entre mode clair et mode sombre, afin de pouvoir vous servir la page dès le départ avec vos préférences.', duration: '1 an', category: 'Nécessaire' },
    { name: '__Host-nx_sesion · __Host-nx_csrf', owner: 'Propre (cookie)', purpose: 'Maintenir votre session ouverte sans vous demander votre mot de passe à chaque page et vérifier que chaque requête provient de notre site. Ils ne contiennent aucune donnée vous concernant.', duration: '24 heures sans utilisation ; 7 jours au maximum', category: 'Nécessaire' },
    { name: 'nx-salida-pendiente', owner: 'Propre (stockage local)', purpose: 'Terminer votre déconnexion si la connexion a été coupée à ce moment-là.', duration: 'Jusqu’à la fin de la déconnexion', category: 'Nécessaire' },
    { name: 'nx-cookie-consent', owner: 'Propre (stockage local)', purpose: 'Mémoriser votre choix concernant les cookies pour ne pas vous le redemander.', duration: 'Jusqu’à ce que vous la modifiiez ou effaciez les données du site', category: 'Nécessaire' },
    { name: 'nx036-cart-v2', owner: 'Propre (stockage local)', purpose: 'Conserver votre panier et votre liste « à garder pour plus tard » même si vous fermez l’onglet.', duration: 'Jusqu’à ce que vous vidiez le panier ou effaciez les données du site', category: 'Nécessaire' },
    { name: 'nx036-country', owner: 'Propre (stockage local)', purpose: 'Mémoriser votre pays pour calculer les taxes et les droits de douane sans vous le redemander.', duration: 'Tant que dure la session de votre compte', category: 'Nécessaire' },
    { name: 'nx036-country-view', owner: 'Propre (cookie)', purpose: 'Uniquement pour les comptes d’administration : mémoriser le pays consulté dans le sélecteur afin de vérifier les prix de ce marché. Les autres personnes ne l’utilisent pas.', duration: '1 an', category: 'Nécessaire' },
    { name: 'nx036-aff-visitor', owner: 'Propre (stockage local)', purpose: 'Identifiant aléatoire permettant d’attribuer votre achat à la personne qui vous a recommandé la boutique. Il ne contient aucune donnée vous concernant et n’est pas rattaché à votre compte, sauf si vous achetez.', duration: 'Jusqu’à ce que vous effaciez les données du site', category: 'Nécessaire' },
    { name: 'nx036-catalog-view · nx036.welcome.v2 · nx036.avatar.* · nx036.chat.*', owner: 'Propre (stockage local)', purpose: 'Mémoriser des détails sur votre utilisation du site : affichage du catalogue en grille ou en liste, si nous vous avons déjà présenté le guide de bienvenue et où vous avez laissé l’assistant.', duration: 'Jusqu’à ce que vous effaciez les données du site', category: 'Nécessaire' },
    { name: 'Session de paiement', owner: 'Stripe / PayPal', purpose: 'Traiter le paiement et prévenir la fraude ; elles ne sont activées que lorsque vous passez au paiement.', duration: 'Selon le prestataire', category: 'Nécessaire' },
  ],
  de: [
    { name: 'nx_device', owner: 'Eigene (Cookie)', purpose: 'Erkennt das Gerät für die Sicherheit der Sitzung und warnt dich bei neuen Anmeldungen.', duration: '1 Jahr', category: 'Notwendig' },
    { name: 'nx036-locale · nx036-currency · nx036-theme', owner: 'Eigene (Cookie)', purpose: 'Merkt sich deine Sprache, deine Währung und ob du den hellen oder dunklen Modus bevorzugst, damit die Seite von Anfang an mit deinen Einstellungen ausgeliefert werden kann.', duration: '1 Jahr', category: 'Notwendig' },
    { name: '__Host-nx_sesion · __Host-nx_csrf', owner: 'Eigene (Cookie)', purpose: 'Hält deine Sitzung offen, ohne dich auf jeder Seite nach dem Passwort zu fragen, und prüft, dass jede Anfrage von unserer Website kommt. Sie enthalten keine Daten über dich.', duration: '24 Stunden ohne Nutzung; höchstens 7 Tage', category: 'Notwendig' },
    { name: 'nx-salida-pendiente', owner: 'Eigene (lokaler Speicher)', purpose: 'Schließt deine Abmeldung ab, falls dabei die Verbindung abgebrochen ist.', duration: 'Bis die Abmeldung abgeschlossen ist', category: 'Notwendig' },
    { name: 'nx-cookie-consent', owner: 'Eigene (lokaler Speicher)', purpose: 'Merkt sich deine Entscheidung zu Cookies, damit wir nicht erneut fragen.', duration: 'Bis du sie änderst oder die Websitedaten löschst', category: 'Notwendig' },
    { name: 'nx036-cart-v2', owner: 'Eigene (lokaler Speicher)', purpose: 'Bewahrt deinen Warenkorb und deine Merkliste auf, auch wenn du den Tab schließt.', duration: 'Bis du den Warenkorb leerst oder die Websitedaten löschst', category: 'Notwendig' },
    { name: 'nx036-country', owner: 'Eigene (lokaler Speicher)', purpose: 'Merkt sich dein Land, um Steuern und Zoll zu berechnen, ohne erneut zu fragen.', duration: 'Solange deine Kontositzung dauert', category: 'Notwendig' },
    { name: 'nx036-country-view', owner: 'Eigene (Cookie)', purpose: 'Nur für Administrationskonten: merkt sich das im Auswahlmenü angezeigte Land, um die Preise dieses Marktes zu prüfen. Alle anderen nutzen es nicht.', duration: '1 Jahr', category: 'Notwendig' },
    { name: 'nx036-aff-visitor', owner: 'Eigene (lokaler Speicher)', purpose: 'Zufällige Kennung, mit der wir deinen Kauf demjenigen zuordnen können, der dir den Shop empfohlen hat. Sie enthält keine Daten über dich und wird nur mit deinem Konto verknüpft, wenn du kaufst.', duration: 'Bis du die Websitedaten löschst', category: 'Notwendig' },
    { name: 'nx036-catalog-view · nx036.welcome.v2 · nx036.avatar.* · nx036.chat.*', owner: 'Eigene (lokaler Speicher)', purpose: 'Merkt sich Details zur Nutzung der Website: ob du den Katalog als Raster oder Liste sehen möchtest, ob wir dir die Willkommensanleitung schon gezeigt haben und wo du den Assistenten verlassen hast.', duration: 'Bis du die Websitedaten löschst', category: 'Notwendig' },
    { name: 'Zahlungssitzung', owner: 'Stripe / PayPal', purpose: 'Verarbeitet die Zahlung und verhindert Betrug; wird nur aktiviert, wenn du zur Kasse gehst.', duration: 'Je nach Anbieter', category: 'Notwendig' },
  ],
  it: [
    { name: 'nx_device', owner: 'Propria (cookie)', purpose: 'Riconoscere il dispositivo per la sicurezza della sessione e avvisarti di nuovi accessi.', duration: '1 anno', category: 'Necessario' },
    { name: 'nx036-locale · nx036-currency · nx036-theme', owner: 'Propria (cookie)', purpose: 'Ricordare la tua lingua, la tua valuta e se preferisci la modalità chiara o scura, per poterti servire la pagina già con le tue preferenze fin dal primo momento.', duration: '1 anno', category: 'Necessario' },
    { name: '__Host-nx_sesion · __Host-nx_csrf', owner: 'Propria (cookie)', purpose: 'Mantenere aperta la tua sessione senza chiederti la password a ogni pagina e verificare che ogni richiesta provenga dal nostro sito. Non contengono alcun tuo dato.', duration: '24 ore senza utilizzo; 7 giorni al massimo', category: 'Necessario' },
    { name: 'nx-salida-pendiente', owner: 'Propria (archiviazione locale)', purpose: 'Completare l’uscita dall’account se la connessione si è interrotta in quel momento.', duration: 'Fino al completamento dell’uscita', category: 'Necessario' },
    { name: 'nx-cookie-consent', owner: 'Propria (archiviazione locale)', purpose: 'Ricordare la tua scelta sui cookie per non chiedertela di nuovo.', duration: 'Finché non la modifichi o cancelli i dati del sito', category: 'Necessario' },
    { name: 'nx036-cart-v2', owner: 'Propria (archiviazione locale)', purpose: 'Conservare il tuo carrello e la tua lista «salva per dopo» anche se chiudi la scheda.', duration: 'Finché non svuoti il carrello o cancelli i dati del sito', category: 'Necessario' },
    { name: 'nx036-country', owner: 'Propria (archiviazione locale)', purpose: 'Ricordare il tuo paese per calcolare imposte e dazi senza chiedertelo di nuovo.', duration: 'Finché dura la sessione del tuo account', category: 'Necessario' },
    { name: 'nx036-country-view', owner: 'Propria (cookie)', purpose: 'Solo per gli account di amministrazione: ricordare il paese che si sta consultando nel selettore per vedere i prezzi di quel mercato. Le altre persone non lo usano.', duration: '1 anno', category: 'Necessario' },
    { name: 'nx036-aff-visitor', owner: 'Propria (archiviazione locale)', purpose: 'Identificativo casuale che permette di attribuire il tuo acquisto a chi ti ha consigliato il negozio. Non contiene alcun tuo dato e non viene collegato al tuo account, salvo che tu acquisti.', duration: 'Finché non cancelli i dati del sito', category: 'Necessario' },
    { name: 'nx036-catalog-view · nx036.welcome.v2 · nx036.avatar.* · nx036.chat.*', owner: 'Propria (archiviazione locale)', purpose: 'Ricordare alcuni dettagli di come usi il sito: se preferisci vedere il catalogo a griglia o a elenco, se ti abbiamo già mostrato la guida di benvenuto e dove hai lasciato l’assistente.', duration: 'Finché non cancelli i dati del sito', category: 'Necessario' },
    { name: 'Sessione di pagamento', owner: 'Stripe / PayPal', purpose: 'Elaborare il pagamento e prevenire le frodi; si attivano solo quando vai a pagare.', duration: 'Secondo il fornitore', category: 'Necessario' },
  ],
  nl: [
    { name: 'nx_device', owner: 'Eigen (cookie)', purpose: 'Het apparaat herkennen voor de beveiliging van de sessie en je waarschuwen bij nieuwe aanmeldingen.', duration: '1 jaar', category: 'Noodzakelijk' },
    { name: 'nx036-locale · nx036-currency · nx036-theme', owner: 'Eigen (cookie)', purpose: 'Je taal, je valuta en je voorkeur voor de lichte of donkere modus onthouden, zodat de pagina vanaf het eerste moment met jouw voorkeuren kan worden getoond.', duration: '1 jaar', category: 'Noodzakelijk' },
    { name: '__Host-nx_sesion · __Host-nx_csrf', owner: 'Eigen (cookie)', purpose: 'Je sessie open houden zonder op elke pagina om je wachtwoord te vragen, en controleren of elk verzoek van onze website komt. Ze bevatten geen gegevens over jou.', duration: '24 uur zonder gebruik; maximaal 7 dagen', category: 'Noodzakelijk' },
    { name: 'nx-salida-pendiente', owner: 'Eigen (lokale opslag)', purpose: 'Je uitloggen afronden als de verbinding daarbij wegviel.', duration: 'Tot het uitloggen is afgerond', category: 'Noodzakelijk' },
    { name: 'nx-cookie-consent', owner: 'Eigen (lokale opslag)', purpose: 'Je keuze over cookies onthouden zodat we het niet opnieuw vragen.', duration: 'Tot je haar wijzigt of de sitegegevens wist', category: 'Noodzakelijk' },
    { name: 'nx036-cart-v2', owner: 'Eigen (lokale opslag)', purpose: 'Je winkelmand en je lijst «bewaren voor later» bewaren, ook als je het tabblad sluit.', duration: 'Tot je de winkelmand leegt of de sitegegevens wist', category: 'Noodzakelijk' },
    { name: 'nx036-country', owner: 'Eigen (lokale opslag)', purpose: 'Je land onthouden om belasting en douane te berekenen zonder het opnieuw te vragen.', duration: 'Zolang je accountsessie duurt', category: 'Noodzakelijk' },
    { name: 'nx036-country-view', owner: 'Eigen (cookie)', purpose: 'Alleen voor beheerdersaccounts: het land onthouden dat in de keuzelijst wordt bekeken, om de prijzen van die markt te controleren. Niemand anders gebruikt haar.', duration: '1 jaar', category: 'Noodzakelijk' },
    { name: 'nx036-aff-visitor', owner: 'Eigen (lokale opslag)', purpose: 'Willekeurige identificatie waarmee we je aankoop kunnen toeschrijven aan degene die je de winkel heeft aanbevolen. Ze bevat geen gegevens over jou en wordt alleen aan je account gekoppeld als je iets koopt.', duration: 'Tot je de sitegegevens wist', category: 'Noodzakelijk' },
    { name: 'nx036-catalog-view · nx036.welcome.v2 · nx036.avatar.* · nx036.chat.*', owner: 'Eigen (lokale opslag)', purpose: 'Details onthouden over hoe je de site gebruikt: of je de catalogus liever als raster of als lijst ziet, of we je de welkomstgids al hebben getoond en waar je de assistent hebt achtergelaten.', duration: 'Tot je de sitegegevens wist', category: 'Noodzakelijk' },
    { name: 'Betaalsessie', owner: 'Stripe / PayPal', purpose: 'De betaling verwerken en fraude voorkomen; worden alleen geactiveerd wanneer je naar de kassa gaat.', duration: 'Afhankelijk van de aanbieder', category: 'Noodzakelijk' },
  ],
}

const COOKIE_INTRO_ES = 'Usamos las cookies imprescindibles para que la web funcione y recuerde tus preferencias. Hoy NO cargamos cookies de analítica ni de publicidad: si algún día lo hacemos, no se activarán hasta que las aceptes y aparecerán en la tabla de abajo.'
const COOKIE_INTRO_EN = 'We use the cookies strictly needed for the site to work and remember your preferences. Today we load NO analytics or advertising cookies: if we ever do, they will not run until you accept them and they will appear in the table below.'

export const COOKIES: Record<string, DocContent> = {
  es: {
    title: 'Política de cookies', updated: OTHER_LEGAL_UPDATED,
    intro: COOKIE_INTRO_ES,
    sections: [
      { h: '¿Qué son?', p: ['Pequeños archivos que se guardan en tu dispositivo para recordar información entre visitas: que has iniciado sesión, en qué idioma navegas o qué moneda prefieres.'] },
      { h: 'Cuáles usamos exactamente', p: ['El detalle está en la tabla que acompaña a esta página: nombre, quién la pone, para qué sirve y cuánto dura. Todas las que usamos hoy son necesarias para el funcionamiento y por eso no requieren tu consentimiento.'] },
      { h: 'Analítica y marketing', p: ['Las categorías existen en el panel de preferencias, pero ahora mismo no hay ningún proveedor de analítica ni de publicidad cargado en la web. Si lo incorporamos, actualizaremos esta página y la cookie no se activará hasta que la aceptes.'] },
      { h: 'Cómo cambiar de opinión', p: ['Desde el enlace «Preferencias de cookies» del pie de página puedes volver a abrir el panel y aceptar, rechazar o ajustar por categoría cuando quieras. Retirar el consentimiento es tan fácil como darlo. También puedes borrar las cookies desde tu navegador.'] },
      { h: 'Si no aceptas', p: ['La web sigue funcionando con normalidad: puedes navegar, comprar y gestionar tu cuenta. Las cookies necesarias no se pueden desactivar porque sin ellas no hay sesión ni seguridad.'] },
    ],
  },
  en: {
    title: 'Cookie policy', updated: OTHER_LEGAL_UPDATED,
    intro: COOKIE_INTRO_EN,
    sections: [
      { h: 'What they are', p: ['Small files stored on your device to remember information between visits: that you are signed in, what language you browse in, or which currency you prefer.'] },
      { h: 'Exactly which ones we use', p: ['The detail is in the table on this page: name, who sets it, what it does and how long it lasts. Everything we use today is necessary for the site to work, which is why it does not require your consent.'] },
      { h: 'Analytics and marketing', p: ['The categories exist in the preferences panel, but right now there is no analytics or advertising provider loaded on the site. If we add one, we will update this page and the cookie will not run until you accept it.'] },
      { h: 'Changing your mind', p: ['The “Cookie preferences” link in the footer reopens the panel so you can accept, reject or adjust by category whenever you want. Withdrawing consent is as easy as giving it. You can also delete cookies from your browser.'] },
      { h: 'If you do not accept', p: ['The site keeps working normally: you can browse, buy and manage your account. Necessary cookies cannot be switched off because without them there is no session and no security.'] },
    ],
  },
  pt: {
    title: 'Política de cookies', updated: OTHER_LEGAL_UPDATED,
    intro: 'Utilizamos os cookies imprescindíveis para que o site funcione e se lembre das suas preferências. Hoje NÃO carregamos cookies de analítica nem de publicidade: se algum dia o fizermos, não serão ativados até que os aceite e aparecerão na tabela abaixo.',
    sections: [
      { h: 'O que são', p: ['Pequenos ficheiros que se guardam no seu dispositivo para lembrar informação entre visitas: que iniciou sessão, em que idioma navega ou que moeda prefere.'] },
      { h: 'Quais utilizamos exatamente', p: ['O detalhe está na tabela que acompanha esta página: nome, quem o coloca, para que serve e quanto dura. Todos os que utilizamos hoje são necessários para o funcionamento e, por isso, não requerem o seu consentimento.'] },
      { h: 'Analítica e marketing', p: ['As categorias existem no painel de preferências, mas neste momento não há nenhum fornecedor de analítica nem de publicidade carregado no site. Se o incorporarmos, atualizaremos esta página e o cookie não será ativado até que o aceite.'] },
      { h: 'Como mudar de opinião', p: ['A partir da ligação «Preferências de cookies» no rodapé pode voltar a abrir o painel e aceitar, rejeitar ou ajustar por categoria quando quiser. Retirar o consentimento é tão fácil como o dar. Também pode apagar os cookies no seu navegador.'] },
      { h: 'Se não aceitar', p: ['O site continua a funcionar normalmente: pode navegar, comprar e gerir a sua conta. Os cookies necessários não podem ser desativados porque, sem elas, não há sessão nem segurança.'] },
    ],
  },
  zh: {
    title: 'Cookie 政策', updated: OTHER_LEGAL_UPDATED,
    intro: '我们仅使用保障网站运行和记住您偏好所必需的 Cookie。目前我们不加载任何分析或广告 Cookie：若将来加载，在您接受之前不会启用，并且会列入下方的表格中。',
    sections: [
      { h: '什么是 Cookie', p: ['存储在您设备上的小型文件，用于在两次访问之间记住信息：例如您已登录、您使用的浏览语言或您偏好的币种。'] },
      { h: '我们具体使用哪些', p: ['详细信息见本页附带的表格：名称、设置方、用途和有效期。我们目前使用的全部 Cookie 都是网站运行所必需的，因此无需您的同意。'] },
      { h: '分析与营销', p: ['偏好设置面板中存在这些类别，但目前网站上没有加载任何分析或广告服务商。如果我们引入，将更新本页面，且在您接受之前该 Cookie 不会启用。'] },
      { h: '如何改变主意', p: ['您可以随时通过页脚的“Cookie 偏好设置”链接重新打开面板，按类别接受、拒绝或调整。撤回同意与给予同意一样简单。您也可以在浏览器中删除 Cookie。'] },
      { h: '如果您不接受', p: ['网站仍可正常使用：您可以浏览、购物和管理账户。必要 Cookie 无法关闭，因为没有它们就没有会话，也没有安全保障。'] },
    ],
  },
  fr: {
    title: 'Politique relative aux cookies', updated: OTHER_LEGAL_UPDATED,
    intro: 'Nous utilisons les cookies strictement nécessaires au fonctionnement du site et à la mémorisation de vos préférences. Aujourd’hui, nous ne chargeons AUCUN cookie d’analyse ni de publicité : si nous le faisons un jour, ils ne seront activés qu’après votre acceptation et figureront dans le tableau ci-dessous.',
    sections: [
      { h: 'Qu’est-ce que c’est ?', p: ['De petits fichiers enregistrés sur votre appareil pour mémoriser des informations d’une visite à l’autre : que vous êtes connecté(e), la langue dans laquelle vous naviguez ou la devise que vous préférez.'] },
      { h: 'Lesquels utilisons-nous exactement ?', p: ['Le détail figure dans le tableau qui accompagne cette page : nom, qui le dépose, à quoi il sert et combien de temps il dure. Tous ceux que nous utilisons aujourd’hui sont nécessaires au fonctionnement du site et ne requièrent donc pas votre consentement.'] },
      { h: 'Analyse et marketing', p: ['Ces catégories existent dans le panneau de préférences, mais aucun prestataire d’analyse ni de publicité n’est actuellement chargé sur le site. Si nous en ajoutons un, nous mettrons cette page à jour et le cookie ne sera pas activé avant votre acceptation.'] },
      { h: 'Comment changer d’avis', p: ['Depuis le lien « Préférences en matière de cookies » en pied de page, vous pouvez rouvrir le panneau et accepter, refuser ou ajuster par catégorie quand vous le souhaitez. Retirer son consentement est aussi simple que le donner. Vous pouvez également supprimer les cookies depuis votre navigateur.'] },
      { h: 'Si vous n’acceptez pas', p: ['Le site continue de fonctionner normalement : vous pouvez naviguer, acheter et gérer votre compte. Les cookies nécessaires ne peuvent pas être désactivés, car sans eux il n’y a ni session ni sécurité.'] },
    ],
  },
  de: {
    title: 'Cookie-Richtlinie', updated: OTHER_LEGAL_UPDATED,
    intro: 'Wir verwenden nur die Cookies, die für den Betrieb der Website und das Merken deiner Einstellungen unbedingt erforderlich sind. Derzeit laden wir KEINE Analyse- oder Werbe-Cookies: Sollte sich das ändern, werden sie erst aktiv, wenn du sie akzeptierst, und erscheinen in der Tabelle unten.',
    sections: [
      { h: 'Was sind Cookies?', p: ['Kleine Dateien, die auf deinem Gerät gespeichert werden, um Informationen zwischen Besuchen zu behalten: dass du angemeldet bist, in welcher Sprache du surfst oder welche Währung du bevorzugst.'] },
      { h: 'Welche wir genau verwenden', p: ['Die Einzelheiten stehen in der Tabelle auf dieser Seite: Name, wer sie setzt, wofür sie dient und wie lange sie gilt. Alle, die wir heute verwenden, sind für den Betrieb notwendig und erfordern daher deine Einwilligung nicht.'] },
      { h: 'Analyse und Marketing', p: ['Die Kategorien gibt es im Einstellungsfenster, doch derzeit ist auf der Website kein Analyse- oder Werbeanbieter geladen. Falls wir einen einbinden, aktualisieren wir diese Seite, und das Cookie wird erst aktiv, wenn du es akzeptierst.'] },
      { h: 'Deine Meinung ändern', p: ['Über den Link „Cookie-Einstellungen“ im Fußbereich kannst du das Fenster jederzeit erneut öffnen und je Kategorie akzeptieren, ablehnen oder anpassen. Die Einwilligung zu widerrufen ist so einfach, wie sie zu erteilen. Du kannst Cookies außerdem in deinem Browser löschen.'] },
      { h: 'Wenn du nicht akzeptierst', p: ['Die Website funktioniert weiterhin normal: Du kannst stöbern, einkaufen und dein Konto verwalten. Notwendige Cookies lassen sich nicht abschalten, weil es ohne sie weder Sitzung noch Sicherheit gibt.'] },
    ],
  },
  it: {
    title: 'Cookie policy', updated: OTHER_LEGAL_UPDATED,
    intro: 'Usiamo i cookie strettamente necessari al funzionamento del sito e a ricordare le tue preferenze. Oggi NON carichiamo cookie di analisi né pubblicitari: se un giorno lo faremo, non verranno attivati finché non li accetti e compariranno nella tabella qui sotto.',
    sections: [
      { h: 'Che cosa sono', p: ['Piccoli file che vengono salvati sul tuo dispositivo per ricordare informazioni tra una visita e l’altra: che hai effettuato l’accesso, in che lingua navighi o quale valuta preferisci.'] },
      { h: 'Quali usiamo esattamente', p: ['Il dettaglio è nella tabella che accompagna questa pagina: nome, chi lo imposta, a che cosa serve e quanto dura. Tutti quelli che usiamo oggi sono necessari al funzionamento e per questo non richiedono il tuo consenso.'] },
      { h: 'Analisi e marketing', p: ['Le categorie esistono nel pannello delle preferenze, ma al momento sul sito non è caricato alcun fornitore di analisi o di pubblicità. Se ne inseriremo uno, aggiorneremo questa pagina e il cookie non verrà attivato finché non lo accetti.'] },
      { h: 'Come cambiare idea', p: ['Dal link «Preferenze sui cookie» nel piè di pagina puoi riaprire il pannello e accettare, rifiutare o regolare per categoria quando vuoi. Revocare il consenso è facile come darlo. Puoi anche eliminare i cookie dal tuo browser.'] },
      { h: 'Se non accetti', p: ['Il sito continua a funzionare normalmente: puoi navigare, acquistare e gestire il tuo account. I cookie necessari non si possono disattivare perché senza di essi non ci sono né sessione né sicurezza.'] },
    ],
  },
  nl: {
    title: 'Cookiebeleid', updated: OTHER_LEGAL_UPDATED,
    intro: 'We gebruiken de cookies die strikt noodzakelijk zijn om de site te laten werken en je voorkeuren te onthouden. Op dit moment laden we GEEN analyse- of advertentiecookies: als we dat ooit doen, worden ze pas actief nadat je ze hebt geaccepteerd en verschijnen ze in de tabel hieronder.',
    sections: [
      { h: 'Wat zijn cookies', p: ['Kleine bestanden die op je apparaat worden opgeslagen om informatie tussen bezoeken te onthouden: dat je bent ingelogd, in welke taal je surft of welke valuta je verkiest.'] },
      { h: 'Welke we precies gebruiken', p: ['De details staan in de tabel bij deze pagina: naam, wie haar plaatst, waarvoor ze dient en hoe lang ze meegaat. Alles wat we nu gebruiken is noodzakelijk voor de werking van de site en vereist daarom geen toestemming.'] },
      { h: 'Analyse en marketing', p: ['De categorieën bestaan in het voorkeurenpaneel, maar op dit moment is er geen analyse- of advertentieaanbieder op de site geladen. Voegen we er een toe, dan werken we deze pagina bij en wordt de cookie pas actief nadat je haar hebt geaccepteerd.'] },
      { h: 'Van gedachten veranderen', p: ['Via de link «Cookievoorkeuren» in de voettekst open je het paneel opnieuw en kun je per categorie accepteren, weigeren of aanpassen wanneer je wilt. Toestemming intrekken is net zo eenvoudig als haar geven. Je kunt cookies ook via je browser verwijderen.'] },
      { h: 'Als je niet accepteert', p: ['De site blijft gewoon werken: je kunt bladeren, kopen en je account beheren. Noodzakelijke cookies kunnen niet worden uitgeschakeld, want zonder die is er geen sessie en geen beveiliging.'] },
    ],
  },
}

// ======================================================================================= AVISO LEGAL
// Exigido por el art. 10 de la LSSI-CE: quien vende por internet tiene que decir quién es, con datos
// comprobables. Es de lo primero que mira una inspección y de lo más fácil de verificar desde fuera.
export const LEGAL_NOTICE: Record<string, DocContent> = {
  es: {
    title: 'Aviso legal', updated: OTHER_LEGAL_UPDATED,
    intro: 'Información sobre quién presta este servicio, exigida por la normativa de comercio electrónico de la Unión Europea (Directiva 2000/31/CE y las normas nacionales que la transponen) y por el artículo 13 del RGPD.',
    sections: [
      { h: 'Titular del sitio', p: [
        `Titular: ${CO.name}`,
        'Forma jurídica: limited liability company (LLC) de un solo miembro, constituida en Wyoming, Estados Unidos',
        `Nombre comercial: ${CO.brand}`,
        `Identificación fiscal (EIN): ${CO.taxId}`,
        `Domicilio: ${addr('es')}`,
        `Correo electrónico de contacto: ${CO.email}`,
      ] },
      { h: 'Objeto', p: ['Este sitio permite comprar los productos publicados en el catálogo y, a los usuarios registrados como vendedores, importar productos y gestionar sus pedidos. El uso del sitio implica la aceptación de los términos de servicio.'] },
      { h: 'Propiedad intelectual', p: ['Los textos, el diseño y el software del sitio pertenecen a su titular o se usan con autorización. Las imágenes y descripciones de los productos proceden de los catálogos de los proveedores y pertenecen a sus respectivos titulares.'] },
      { h: 'Responsabilidad', p: ['Nos esforzamos por que la información del catálogo sea exacta y esté al día, pero procede en buena parte de terceros. Si detectas un error en una ficha, un precio o una imagen, escríbenos y lo corregimos.'] },
      { h: 'Reclamaciones', p: [`Puedes dirigir cualquier reclamación a ${CO.email}. Te responderemos por escrito. Como consumidor, conservas además el derecho de acudir a las autoridades de consumo de tu país de residencia, y puedes usar la red de Centros Europeos del Consumidor (ECC-Net) para reclamaciones transfronterizas dentro de la UE.`] },
      { h: 'Ley aplicable', p: ['Estas condiciones se rigen por la legislación del Estado de Wyoming (Estados Unidos), por ser donde está constituida la sociedad titular. Ahora bien: si compras como consumidor, esto NO te quita ni un ápice de la protección que te dan las normas imperativas del país donde resides. Como dirigimos nuestra actividad a tu mercado, el Reglamento (CE) 593/2008 (Roma I, art. 6) mantiene aplicables esas normas, y puedes demandarnos ante los tribunales de tu propio domicilio (Reglamento (UE) n.º 1215/2012).'] },
    ],
  },
  en: {
    title: 'Legal notice', updated: OTHER_LEGAL_UPDATED,
    intro: 'Information about who provides this service, as required by EU electronic-commerce rules (Directive 2000/31/EC as implemented in each member state) and by article 13 of the GDPR.',
    sections: [
      { h: 'Site owner', p: [
        `Owner: ${CO.name}`,
        'Legal form: single-member limited liability company (LLC), incorporated in Wyoming, USA',
        `Trading name: ${CO.brand}`,
        `Tax ID (EIN): ${CO.taxId}`,
        `Address: ${addr('en')}`,
        `Contact email: ${CO.email}`,
      ] },
      { h: 'Purpose', p: ['This site lets you buy the products listed in the catalogue and, for users registered as sellers, import products and manage their orders. Using the site implies acceptance of the terms of service.'] },
      { h: 'Intellectual property', p: ['The texts, design and software of the site belong to its owner or are used with permission. Product images and descriptions come from suppliers’ catalogues and belong to their respective owners.'] },
      { h: 'Liability', p: ['We work to keep catalogue information accurate and current, but much of it comes from third parties. If you spot an error in a listing, a price or an image, write to us and we will fix it.'] },
      { h: 'Complaints', p: [`You may send any complaint to ${CO.email}. We will reply in writing. As a consumer you also keep the right to turn to the consumer authorities of your country of residence, and you can use the European Consumer Centres Network (ECC-Net) for cross-border complaints within the EU.`] },
      { h: 'Applicable law', p: ['These terms are governed by the law of the State of Wyoming (USA), where the owning company is incorporated. That said: if you buy as a consumer, this takes nothing away from the protection given to you by the mandatory rules of your country of residence. Because we direct our activity at your market, Regulation (EC) 593/2008 (Rome I, art. 6) keeps those rules applicable, and you may sue us in the courts of your own domicile (Regulation (EU) No 1215/2012).'] },
    ],
  },
  pt: {
    title: 'Aviso legal', updated: OTHER_LEGAL_UPDATED,
    intro: 'Informação sobre quem presta este serviço, exigida pela legislação de comércio eletrónico da União Europeia (Diretiva 2000/31/CE e respetivas transposições nacionais) e pelo artigo 13.º do RGPD.',
    sections: [
      { h: 'Titular do sítio', p: [
        `Titular: ${CO.name}`,
        'Forma jurídica: sociedade de responsabilidade limitada (LLC) de um único membro, constituída no Wyoming, Estados Unidos',
        `Nome comercial: ${CO.brand}`,
        `Identificação fiscal (EIN): ${CO.taxId}`,
        `Domicílio: ${addr('pt')}`,
        `Correio eletrónico de contacto: ${CO.email}`,
      ] },
      { h: 'Objeto', p: ['Este sítio permite comprar os produtos publicados no catálogo e, aos utilizadores registados como vendedores, importar produtos e gerir as suas encomendas. A utilização do sítio implica a aceitação dos termos de serviço.'] },
      { h: 'Propriedade intelectual', p: ['Os textos, o design e o software do sítio pertencem ao seu titular ou são utilizados com autorização. As imagens e descrições dos produtos provêm dos catálogos dos fornecedores e pertencem aos respetivos titulares.'] },
      { h: 'Responsabilidade', p: ['Esforçamo-nos por que a informação do catálogo seja exata e esteja atualizada, mas provém em grande parte de terceiros. Se detetar um erro numa ficha, num preço ou numa imagem, escreva-nos e corrigimo-lo.'] },
      { h: 'Reclamações', p: [`Pode dirigir qualquer reclamação para ${CO.email}. Responder-lhe-emos por escrito. Enquanto consumidor, conserva ainda o direito de recorrer às autoridades de consumo do seu país de residência, e pode utilizar a rede de Centros Europeus do Consumidor (ECC-Net) para reclamações transfronteiriças na UE.`] },
      { h: 'Lei aplicável', p: ['Estas condições regem-se pela legislação do Estado do Wyoming (Estados Unidos), por ser onde está constituída a sociedade titular. No entanto: se comprar como consumidor, isto NÃO lhe retira nada da proteção conferida pelas normas imperativas do país onde reside. Como dirigimos a nossa atividade ao seu mercado, o Regulamento (CE) 593/2008 (Roma I, art. 6.º) mantém essas normas aplicáveis, e pode demandar-nos nos tribunais do seu próprio domicílio (Regulamento (UE) n.º 1215/2012).'] },
    ],
  },
  zh: {
    title: '法律声明', updated: OTHER_LEGAL_UPDATED,
    intro: '关于本服务提供者的信息，依据欧盟电子商务法规（第 2000/31/EC 号指令及各成员国将其转化为国内法的立法）以及 GDPR 第 13 条的要求披露。',
    sections: [
      { h: '网站所有者', p: [
        `所有者：${CO.name}`,
        '法律形式：单一成员有限责任公司（LLC），在美国怀俄明州（Wyoming）注册成立',
        `商号：${CO.brand}`,
        `美国联邦雇主识别号（EIN）：${CO.taxId}`,
        `地址：${addr('zh')}`,
        `联系邮箱：${CO.email}`,
      ] },
      { h: '用途', p: ['本网站可购买目录中发布的商品；注册为卖家的用户还可导入商品并管理其订单。使用本网站即表示接受服务条款。'] },
      { h: '知识产权', p: ['网站的文字、设计和软件归其所有者所有，或经授权使用。商品图片和描述来自供应商的目录，归各自权利人所有。'] },
      { h: '责任', p: ['我们努力保证目录信息准确、及时，但其中很大一部分来自第三方。如果您发现某个商品页面、价格或图片有误，请写信告知，我们会予以更正。'] },
      { h: '投诉', p: [`您可将任何投诉发送至 ${CO.email}。我们将以书面形式答复。作为消费者，您还保留向您居住国消费者主管机关投诉的权利，对于欧盟内部的跨境投诉，您也可以通过欧洲消费者中心网络（ECC-Net）处理。`] },
      { h: '适用法律', p: ['本条件适用美国怀俄明州（Wyoming）法律，因为所有者公司在该州注册成立。但需说明：如果您以消费者身份购买，这不会减少您居住国强制性规定赋予您的任何保护。由于我们的业务面向您所在的市场，第 (EC) 593/2008 号条例（“罗马 I”，第 6 条）使这些规定继续适用，您也可以向您住所地的法院起诉我们（第 (EU) 1215/2012 号条例）。'] },
    ],
  },
  fr: {
    title: 'Mentions légales', updated: OTHER_LEGAL_UPDATED,
    intro: 'Informations sur l’entité qui fournit ce service, exigées par la réglementation de l’Union européenne sur le commerce électronique (directive 2000/31/CE et ses transpositions nationales) et par l’article 13 du RGPD.',
    sections: [
      { h: 'Titulaire du site', p: [
        `Titulaire : ${CO.name}`,
        'Forme juridique : société à responsabilité limitée (LLC) à associé unique, constituée dans le Wyoming, États-Unis',
        `Nom commercial : ${CO.brand}`,
        `Identifiant fiscal (EIN) : ${CO.taxId}`,
        `Siège : ${addr('fr')}`,
        `Adresse e-mail de contact : ${CO.email}`,
      ] },
      { h: 'Objet', p: ['Ce site permet d’acheter les produits publiés au catalogue et, pour les utilisateurs inscrits comme vendeurs, d’importer des produits et de gérer leurs commandes. L’utilisation du site vaut acceptation des conditions de service.'] },
      { h: 'Propriété intellectuelle', p: ['Les textes, la conception et le logiciel du site appartiennent à son titulaire ou sont utilisés avec autorisation. Les images et descriptions des produits proviennent des catalogues des fournisseurs et appartiennent à leurs titulaires respectifs.'] },
      { h: 'Responsabilité', p: ['Nous nous efforçons de maintenir des informations de catalogue exactes et à jour, mais elles proviennent en grande partie de tiers. Si vous repérez une erreur dans une fiche, un prix ou une image, écrivez-nous et nous la corrigerons.'] },
      { h: 'Réclamations', p: [`Vous pouvez adresser toute réclamation à ${CO.email}. Nous vous répondrons par écrit. En tant que consommateur, vous conservez en outre le droit de saisir les autorités de consommation de votre pays de résidence, et vous pouvez recourir au réseau des Centres européens des consommateurs (ECC-Net) pour les réclamations transfrontalières au sein de l’UE.`] },
      { h: 'Loi applicable', p: ['Les présentes conditions sont régies par le droit de l’État du Wyoming (États-Unis), où la société titulaire est constituée. Cela dit : si vous achetez en tant que consommateur, cela ne vous retire strictement rien de la protection que vous accordent les règles impératives du pays où vous résidez. Comme nous dirigeons notre activité vers votre marché, le règlement (CE) 593/2008 (Rome I, art. 6) maintient ces règles applicables, et vous pouvez nous assigner devant les tribunaux de votre propre domicile (règlement (UE) n° 1215/2012).'] },
    ],
  },
  de: {
    title: 'Impressum', updated: OTHER_LEGAL_UPDATED,
    intro: 'Angaben dazu, wer diesen Dienst erbringt, wie sie das E-Commerce-Recht der Europäischen Union (Richtlinie 2000/31/EG und ihre nationalen Umsetzungen) und Artikel 13 DSGVO verlangen.',
    sections: [
      { h: 'Betreiber der Website', p: [
        `Betreiber: ${CO.name}`,
        'Rechtsform: Limited Liability Company (LLC) mit einem einzigen Gesellschafter, gegründet in Wyoming, USA',
        `Handelsname: ${CO.brand}`,
        `Steuerliche Identifikation (EIN): ${CO.taxId}`,
        `Anschrift: ${addr('de')}`,
        `Kontakt-E-Mail: ${CO.email}`,
      ] },
      { h: 'Zweck', p: ['Auf dieser Website kannst du die im Katalog veröffentlichten Produkte kaufen; als Verkäufer registrierte Nutzer können außerdem Produkte importieren und ihre Bestellungen verwalten. Mit der Nutzung der Website akzeptierst du die Nutzungsbedingungen.'] },
      { h: 'Geistiges Eigentum', p: ['Texte, Design und Software der Website gehören dem Betreiber oder werden mit Erlaubnis genutzt. Produktbilder und -beschreibungen stammen aus den Katalogen der Lieferanten und gehören den jeweiligen Rechteinhabern.'] },
      { h: 'Haftung', p: ['Wir bemühen uns, die Katalogangaben richtig und aktuell zu halten, sie stammen aber zu einem großen Teil von Dritten. Wenn du einen Fehler in einem Artikel, einem Preis oder einem Bild entdeckst, schreibe uns, und wir korrigieren ihn.'] },
      { h: 'Beschwerden', p: [`Beschwerden kannst du jederzeit an ${CO.email} richten. Wir antworten dir schriftlich. Als Verbraucher behältst du außerdem das Recht, dich an die Verbraucherbehörden deines Wohnsitzlandes zu wenden, und für grenzüberschreitende Beschwerden innerhalb der EU kannst du das Netz der Europäischen Verbraucherzentren (ECC-Net) nutzen.`] },
      { h: 'Anwendbares Recht', p: ['Diese Bedingungen unterliegen dem Recht des Bundesstaats Wyoming (USA), weil dort die Betreibergesellschaft gegründet ist. Aber: Kaufst du als Verbraucher, nimmt dir das nichts von dem Schutz, den dir die zwingenden Vorschriften deines Wohnsitzlandes gewähren. Da wir unsere Tätigkeit auf deinen Markt ausrichten, lässt die Verordnung (EG) Nr. 593/2008 (Rom I, Art. 6) diese Vorschriften anwendbar, und du kannst uns vor den Gerichten deines eigenen Wohnsitzes verklagen (Verordnung (EU) Nr. 1215/2012).'] },
    ],
  },
  it: {
    title: 'Note legali', updated: OTHER_LEGAL_UPDATED,
    intro: 'Informazioni su chi fornisce questo servizio, richieste dalla normativa dell’Unione europea sul commercio elettronico (direttiva 2000/31/CE e relativi recepimenti nazionali) e dall’articolo 13 del GDPR.',
    sections: [
      { h: 'Titolare del sito', p: [
        `Titolare: ${CO.name}`,
        'Forma giuridica: società a responsabilità limitata (LLC) con un unico socio, costituita nel Wyoming, Stati Uniti',
        `Nome commerciale: ${CO.brand}`,
        `Identificativo fiscale (EIN): ${CO.taxId}`,
        `Sede: ${addr('it')}`,
        `E-mail di contatto: ${CO.email}`,
      ] },
      { h: 'Oggetto', p: ['Questo sito consente di acquistare i prodotti pubblicati nel catalogo e, agli utenti registrati come venditori, di importare prodotti e gestire i propri ordini. L’uso del sito implica l’accettazione dei termini di servizio.'] },
      { h: 'Proprietà intellettuale', p: ['I testi, il design e il software del sito appartengono al titolare o sono utilizzati con autorizzazione. Le immagini e le descrizioni dei prodotti provengono dai cataloghi dei fornitori e appartengono ai rispettivi titolari.'] },
      { h: 'Responsabilità', p: ['Ci impegniamo affinché le informazioni del catalogo siano corrette e aggiornate, ma in buona parte provengono da terzi. Se noti un errore in una scheda, in un prezzo o in un’immagine, scrivici e lo correggiamo.'] },
      { h: 'Reclami', p: [`Puoi inviare qualsiasi reclamo a ${CO.email}. Ti risponderemo per iscritto. Come consumatore conservi inoltre il diritto di rivolgerti alle autorità di tutela dei consumatori del tuo Paese di residenza, e puoi usare la rete dei Centri europei dei consumatori (ECC-Net) per i reclami transfrontalieri all’interno dell’UE.`] },
      { h: 'Legge applicabile', p: ['Queste condizioni sono regolate dalla legge dello Stato del Wyoming (Stati Uniti), dove è costituita la società titolare. Detto questo: se acquisti come consumatore, ciò NON ti toglie nulla della tutela che ti riconoscono le norme imperative del Paese in cui risiedi. Poiché dirigiamo la nostra attività al tuo mercato, il Regolamento (CE) 593/2008 (Roma I, art. 6) mantiene applicabili tali norme, e puoi citarci davanti ai tribunali del tuo domicilio (regolamento (UE) n. 1215/2012).'] },
    ],
  },
  nl: {
    title: 'Juridische mededeling', updated: OTHER_LEGAL_UPDATED,
    intro: 'Informatie over wie deze dienst verleent, zoals vereist door de Europese regels voor elektronische handel (Richtlijn 2000/31/EG, zoals omgezet in de lidstaten) en door artikel 13 van de AVG.',
    sections: [
      { h: 'Eigenaar van de site', p: [
        `Eigenaar: ${CO.name}`,
        'Rechtsvorm: limited liability company (LLC) met één lid, opgericht in Wyoming, Verenigde Staten',
        `Handelsnaam: ${CO.brand}`,
        `Fiscale identificatie (EIN): ${CO.taxId}`,
        `Adres: ${addr('nl')}`,
        `Contact-e-mail: ${CO.email}`,
      ] },
      { h: 'Doel', p: ['Op deze site kun je de producten uit de catalogus kopen en kunnen gebruikers die als verkoper zijn geregistreerd producten importeren en hun bestellingen beheren. Door de site te gebruiken, aanvaard je de gebruiksvoorwaarden.'] },
      { h: 'Intellectueel eigendom', p: ['De teksten, het ontwerp en de software van de site zijn eigendom van de eigenaar of worden met toestemming gebruikt. Productafbeeldingen en -beschrijvingen komen uit de catalogi van leveranciers en zijn eigendom van hun respectieve rechthebbenden.'] },
      { h: 'Aansprakelijkheid', p: ['We doen ons best om de cataloguinformatie juist en actueel te houden, maar ze komt grotendeels van derden. Zie je een fout in een productpagina, een prijs of een afbeelding, schrijf ons dan en we herstellen die.'] },
      { h: 'Klachten', p: [`Je kunt elke klacht sturen naar ${CO.email}. We antwoorden schriftelijk. Als consument behoud je bovendien het recht je te wenden tot de consumentenautoriteiten van je land van verblijf, en voor grensoverschrijdende klachten binnen de EU kun je het netwerk van Europese Consumentencentra (ECC-Net) gebruiken.`] },
      { h: 'Toepasselijk recht', p: ['Deze voorwaarden worden beheerst door het recht van de staat Wyoming (Verenigde Staten), waar de eigenaar-vennootschap is opgericht. Maar: koop je als consument, dan ontneemt dit je niets van de bescherming die de dwingende regels van je land van verblijf je bieden. Omdat wij onze activiteit op jouw markt richten, houdt Verordening (EG) nr. 593/2008 (Rome I, art. 6) die regels van toepassing, en kun je ons dagvaarden voor de rechter van je eigen woonplaats (Verordening (EU) nr. 1215/2012).'] },
    ],
  },
}

// ==================================================================================== DESISTIMIENTO
// Directiva 2011/83/UE, aplicable en toda la UE. Informar de esto ANTES de comprar no es
// opcional, y no hacerlo no sólo se sanciona: amplía el plazo de desistimiento en DOCE MESES. Con
// envío desde China esa es una exposición económica que crece sola.
export const WITHDRAWAL: Record<string, DocContent> = {
  es: {
    title: 'Derecho de desistimiento y devoluciones', updated: OTHER_LEGAL_UPDATED,
    intro: 'Si compras como consumidor, tienes 14 días naturales para arrepentirte sin dar ninguna explicación. Aquí está cómo, hasta cuándo y qué pasa con tu dinero.',
    sections: [
      { h: 'Cuánto tiempo tienes', p: ['Catorce días naturales desde que tú o alguien que designes recibe el último producto del pedido. Es el plazo que garantiza la Directiva 2011/83/UE en toda la Unión Europea; si la norma de tu país es más favorable, se aplica la tuya. Si el pedido llega en varios envíos, el plazo cuenta desde el último. No tienes que justificar tu decisión ni pagar penalización alguna.'] },
      { h: 'Cómo desistir', p: [
        `Basta con que nos comuniques tu decisión de forma inequívoca antes de que venza el plazo: escríbenos a ${CO.email} indicando tu número de pedido, o usa el formulario que encontrarás más abajo. También puedes hacerlo desde el detalle del pedido en tu cuenta.`,
        'Para cumplir el plazo basta con que envíes la comunicación ANTES de que venza. No hace falta que el producto haya llegado ya de vuelta.',
      ] },
      { h: 'Devolver el producto', p: ['Tendrás que devolvernos el producto sin demora indebida y, en todo caso, en los 14 días naturales siguientes a comunicarnos tu decisión. Los costes directos de la devolución corren de tu cuenta; dado que los envíos salen de Asia, te diremos la dirección y el importe estimado en cuanto nos avises, para que decidas con la cifra delante.'] },
      { h: 'Cuándo recuperas tu dinero', p: [
        'Te devolveremos todos los pagos recibidos, incluidos los gastos de envío estándar, sin demora indebida y a más tardar 14 días naturales desde que nos comunicas el desistimiento. Podemos retener el reembolso hasta haber recibido el producto o hasta que nos pruebes que lo has enviado, lo que ocurra primero. El reembolso se hace por el mismo medio de pago que usaste, sin coste adicional.',
        'Un matiz sobre el arancel de aduanas en los envíos a la Unión Europea: el transportista lo cobra al dar entrada al paquete y no lo reintegra después. Si desistes, ese coste lo asumimos nosotros y recuperas todo lo que pagaste. Solo se descuenta cuando la devolución nace de una causa que te es imputable —rechazas el paquete, la dirección facilitada es incorrecta o la entrega falla por tu parte—, porque en esos casos el arancel ya está pagado y no se recupera.',
      ] },
      { h: 'Cuándo NO se aplica', p: ['La ley excluye algunos casos: productos hechos a medida o claramente personalizados, los que puedan deteriorarse rápidamente, y los precintados que no puedan devolverse por razones de higiene o salud si fueron desprecintados tras la entrega. Si un producto de tu pedido está en alguno de estos supuestos, te lo indicamos en su ficha antes de comprar.'] },
      { h: 'Si el producto llega defectuoso', p: ['Eso no es desistimiento sino falta de conformidad, y tienes garantía legal desde la entrega: como mínimo dos años en toda la UE (Directiva (UE) 2019/771), y más si tu país lo amplía — en España son tres. Escríbenos y lo resolvemos: reparación, sustitución, rebaja del precio o resolución del contrato. No te cuesta nada y no consume tu plazo de desistimiento.'] },
      { h: 'Formulario de desistimiento', p: [
        'Puedes copiar este texto y enviárnoslo por correo electrónico. No es obligatorio usarlo, pero facilita las cosas.',
        `A la atención de ${CO.name}, ${addr('es')}, ${CO.email}:`,
        'Por la presente le comunico que desisto de mi contrato de venta del siguiente bien: ______________________. Pedido número: ______________. Recibido el: ____/____/______. Nombre del consumidor: ______________________. Domicilio del consumidor: ______________________. Fecha: ____/____/______.',
      ] },
    ],
  },
  en: {
    title: 'Right of withdrawal and returns', updated: OTHER_LEGAL_UPDATED,
    intro: 'If you buy as a consumer, you have 14 calendar days to change your mind without giving any reason. Here is how, until when, and what happens to your money.',
    sections: [
      { h: 'How long you have', p: ['Fourteen calendar days from the day you, or someone you designate, receives the last item of the order. That is the period Directive 2011/83/EU guarantees across the European Union; if your country’s rules are more favourable, yours apply. If the order arrives in several shipments, the period runs from the last one. You do not have to justify your decision or pay any penalty.'] },
      { h: 'How to withdraw', p: [
        `Just tell us your decision unambiguously before the deadline: write to ${CO.email} quoting your order number, or use the form below. You can also do it from the order detail in your account.`,
        'To meet the deadline it is enough that you send the communication BEFORE it expires. The product does not need to have arrived back yet.',
      ] },
      { h: 'Returning the product', p: ['You must send the product back without undue delay and in any case within 14 calendar days of telling us your decision. The direct cost of returning it is yours; since shipments leave from Asia, we will give you the address and the estimated cost as soon as you tell us, so you can decide with the figure in front of you.'] },
      { h: 'When you get your money back', p: [
        'We will refund all payments received, including standard delivery costs, without undue delay and at the latest 14 calendar days after you tell us. We may withhold the refund until we receive the product or until you prove you have sent it, whichever comes first. Refunds go back to the same payment method you used, at no extra cost.',
        'One note about customs duty on shipments to the European Union: the carrier collects it when the parcel is checked in and does not refund it afterwards. If you withdraw, we absorb that cost and you get back everything you paid. It is only deducted when the return stems from a cause attributable to you — you refuse the parcel, the address you provided is incorrect, or delivery fails on your side — because in those cases the duty is already paid and cannot be recovered.',
      ] },
      { h: 'When it does NOT apply', p: ['The law excludes some cases: custom-made or clearly personalised goods, those liable to deteriorate rapidly, and sealed goods that cannot be returned for health or hygiene reasons once unsealed after delivery. If an item in your order falls under any of these, we say so on its page before you buy.'] },
      { h: 'If the product arrives faulty', p: ['That is not withdrawal but lack of conformity, and you have a legal guarantee from delivery: at least two years across the EU (Directive (EU) 2019/771), and longer where your country extends it — three years in Spain, for example. Write to us and we will sort it: repair, replacement, price reduction or termination. It costs you nothing and does not use up your withdrawal period.'] },
      { h: 'Withdrawal form', p: [
        'You can copy this text and email it to us. Using it is not compulsory, but it makes things easier.',
        `To ${CO.name}, ${addr('en')}, ${CO.email}:`,
        'I hereby give notice that I withdraw from my contract of sale of the following goods: ______________________. Order number: ______________. Received on: ____/____/______. Consumer name: ______________________. Consumer address: ______________________. Date: ____/____/______.',
      ] },
    ],
  },
  pt: {
    title: 'Direito de livre resolução e devoluções', updated: OTHER_LEGAL_UPDATED,
    intro: 'Se comprar como consumidor, tem 14 dias corridos para se arrepender sem dar qualquer explicação. Eis como, até quando e o que acontece ao seu dinheiro.',
    sections: [
      { h: 'Quanto tempo tem', p: ['Catorze dias corridos a contar da data em que o próprio ou um terceiro por si designado recebe o último produto da encomenda. É o prazo que a Diretiva 2011/83/UE garante em toda a União Europeia; se a norma do seu país for mais favorável, aplica-se a sua. Se a encomenda chegar em vários envios, o prazo conta a partir do último. Não tem de justificar a decisão nem pagar qualquer penalização.'] },
      { h: 'Como exercer o direito', p: [
        `Basta comunicar-nos a sua decisão de forma inequívoca antes de o prazo terminar: escreva para ${CO.email} indicando o número da encomenda, ou utilize o formulário que encontrará mais abaixo. Também pode fazê-lo a partir do detalhe da encomenda na sua conta.`,
        'Para cumprir o prazo basta enviar a comunicação ANTES de ele terminar. Não é necessário que o produto já tenha sido devolvido.',
      ] },
      { h: 'Devolver o produto', p: ['Terá de nos devolver o produto sem demora injustificada e, em qualquer caso, nos 14 dias corridos seguintes à comunicação da sua decisão. Os custos diretos da devolução ficam a seu cargo; como os envios saem da Ásia, indicar-lhe-emos a morada e o valor estimado logo que nos avise, para que decida com o número à frente.'] },
      { h: 'Quando recebe o dinheiro de volta', p: [
        'Reembolsaremos todos os pagamentos recebidos, incluindo os custos de envio padrão, sem demora injustificada e o mais tardar 14 dias corridos após nos comunicar a resolução. Podemos reter o reembolso até recebermos o produto ou até provar que o enviou, consoante o que ocorrer primeiro. O reembolso é feito pelo mesmo meio de pagamento que utilizou, sem custos adicionais.',
        'Uma precisão sobre o direito aduaneiro nos envios para a União Europeia: a transportadora cobra-o quando dá entrada ao pacote e não o reembolsa depois. Se exercer a livre resolução, esse custo é por nossa conta e recupera tudo o que pagou. Só é descontado quando a devolução resulta de uma causa que lhe seja imputável — recusa o pacote, a morada indicada está incorreta ou a entrega falha por sua parte —, porque nesses casos o direito aduaneiro já foi pago e não é recuperável.',
      ] },
      { h: 'Quando NÃO se aplica', p: ['A lei exclui alguns casos: produtos feitos por medida ou claramente personalizados, os que possam deteriorar-se rapidamente e os selados que não possam ser devolvidos por razões de higiene ou saúde se tiverem sido desselados após a entrega. Se um produto da sua encomenda se encontrar numa destas situações, indicamo-lo na respetiva ficha antes da compra.'] },
      { h: 'Se o produto chegar com defeito', p: ['Isso não é livre resolução mas falta de conformidade, e tem garantia legal desde a entrega: no mínimo dois anos em toda a UE (Diretiva (UE) 2019/771), e mais se o seu país a alargar — em Espanha são três. Escreva-nos e resolvemos: reparação, substituição, redução do preço ou resolução do contrato. Não lhe custa nada e não consome o seu prazo de livre resolução.'] },
      { h: 'Formulário de livre resolução', p: [
        'Pode copiar este texto e enviá-lo por correio eletrónico. Não é obrigatório utilizá-lo, mas facilita as coisas.',
        `À atenção de ${CO.name}, ${addr('pt')}, ${CO.email}:`,
        'Pela presente comunico que resolvo o meu contrato de compra e venda do seguinte bem: ______________________. Encomenda número: ______________. Recebida em: ____/____/______. Nome do consumidor: ______________________. Morada do consumidor: ______________________. Data: ____/____/______.',
      ] },
    ],
  },
  zh: {
    title: '撤回权与退货', updated: OTHER_LEGAL_UPDATED,
    intro: '如果您以消费者身份购买，自收货之日起有 14 个自然日可无需说明任何理由地改变主意。以下说明如何操作、截止时间以及款项如何处理。',
    sections: [
      { h: '您有多长时间', p: ['自您本人或您指定的人收到订单中最后一件商品之日起十四个自然日。这是第 2011/83/EU 号指令在整个欧盟范围内保证的期限；如果您所在国家的规定更有利，则适用您所在国家的规定。若订单分多次发货，期限自最后一次收货起算。您无需说明理由，也无需支付任何违约金。'] },
      { h: '如何撤回', p: [
        `只需在期限届满前以明确方式告知我们您的决定：请发送邮件至 ${CO.email} 并注明订单号，或使用下方的表格。您也可以在账户的订单详情中办理。`,
        '要遵守期限，只需在期限届满之前发出通知即可，无需商品已退回。',
      ] },
      { h: '退回商品', p: ['您须无不当延迟地将商品退还给我们，且无论如何不得晚于通知我们决定后的 14 个自然日。退货的直接费用由您承担；由于货物从亚洲发出，您告知我们后，我们会立即提供退货地址和预估费用，让您在看到具体金额后再做决定。'] },
      { h: '何时退款', p: [
        '我们将退还已收到的全部款项，包括标准运费，无不当延迟，且最迟在您通知我们撤回之日起 14 个自然日内。在收到商品或您证明已寄出商品之前（以较早者为准），我们可以暂缓退款。退款将原路退回您所使用的支付方式，不收取额外费用。',
        '关于寄往欧盟的包裹的关税，有一点需要说明：承运人在包裹签入时收取关税，事后不予退还。若您行使撤回权，这笔费用由我们承担，您支付的全部款项都会退还。仅当退货源于可归责于您的原因时才会扣除——例如您拒收包裹、您提供的地址有误或因您方原因导致投递失败——因为在这些情况下关税已经缴纳，无法追回。',
      ] },
      { h: '哪些情况不适用', p: ['法律排除了某些情形：按客户要求定制或明显个性化的商品、易于迅速变质的商品，以及出于卫生或健康原因不宜退货、且交付后已被拆封的密封商品。如果您订单中的某件商品属于上述情形，我们会在购买前于其商品页面注明。'] },
      { h: '商品到货有瑕疵怎么办', p: ['这不属于撤回，而是商品不符合约定，您自交付之日起享有法定保证：在整个欧盟至少两年（第 (EU) 2019/771 号指令），如果您所在国家延长了期限则更长——例如在西班牙为三年。请写信给我们，我们会处理：修理、更换、减价或解除合同。这不会让您承担任何费用，也不会占用您的撤回期限。'] },
      { h: '撤回表格', p: [
        '您可以复制以下文字并通过电子邮件发送给我们。使用它并非强制，但会更方便。',
        `致 ${CO.name}，${addr('zh')}，${CO.email}:`,
        '本人特此通知，撤回本人就以下商品订立的买卖合同：______________________。订单号：______________。收货日期：____/____/______。消费者姓名：______________________。消费者地址：______________________。日期：____/____/______。',
      ] },
    ],
  },
  fr: {
    title: 'Droit de rétractation et retours', updated: OTHER_LEGAL_UPDATED,
    intro: 'Si vous achetez en tant que consommateur, vous disposez de 14 jours calendaires pour vous rétracter sans donner aucune explication. Voici comment, jusqu’à quand et ce qu’il advient de votre argent.',
    sections: [
      { h: 'De combien de temps vous disposez', p: ['Quatorze jours calendaires à compter du jour où vous, ou un tiers que vous désignez, recevez le dernier produit de la commande. C’est le délai garanti par la directive 2011/83/UE dans toute l’Union européenne ; si la règle de votre pays est plus favorable, c’est la vôtre qui s’applique. Si la commande arrive en plusieurs envois, le délai court à partir du dernier. Vous n’avez pas à justifier votre décision ni à payer de pénalité.'] },
      { h: 'Comment vous rétracter', p: [
        `Il suffit de nous communiquer votre décision de manière non équivoque avant l’expiration du délai : écrivez-nous à ${CO.email} en indiquant votre numéro de commande, ou utilisez le formulaire ci-dessous. Vous pouvez aussi le faire depuis le détail de la commande dans votre compte.`,
        'Pour respecter le délai, il suffit d’envoyer la communication AVANT son expiration. Il n’est pas nécessaire que le produit nous soit déjà revenu.',
      ] },
      { h: 'Retourner le produit', p: ['Vous devrez nous renvoyer le produit sans retard excessif et, en tout état de cause, dans les 14 jours calendaires suivant la communication de votre décision. Les coûts directs du retour sont à votre charge ; comme les envois partent d’Asie, nous vous indiquerons l’adresse et le montant estimé dès que vous nous préviendrez, afin que vous décidiez chiffres en main.'] },
      { h: 'Quand vous récupérez votre argent', p: [
        'Nous vous rembourserons tous les paiements reçus, y compris les frais de livraison standard, sans retard excessif et au plus tard 14 jours calendaires après que vous nous avez communiqué votre rétractation. Nous pouvons différer le remboursement jusqu’à la réception du produit ou jusqu’à ce que vous prouviez l’avoir expédié, la première de ces éventualités prévalant. Le remboursement s’effectue par le même moyen de paiement que celui utilisé, sans frais supplémentaires.',
        'Une précision sur les droits de douane pour les envois vers l’Union européenne : le transporteur les perçoit à l’enregistrement du colis et ne les rembourse pas ensuite. Si vous vous rétractez, nous prenons ce coût à notre charge et vous récupérez tout ce que vous avez payé. Il n’est déduit que lorsque le retour a pour origine une cause qui vous est imputable — vous refusez le colis, l’adresse fournie est erronée ou la livraison échoue de votre fait —, car dans ces cas les droits de douane sont déjà payés et ne sont pas récupérables.',
      ] },
      { h: 'Quand cela NE s’applique PAS', p: ['La loi exclut certains cas : les produits confectionnés sur mesure ou nettement personnalisés, ceux susceptibles de se détériorer rapidement, et les produits scellés qui ne peuvent être renvoyés pour des raisons d’hygiène ou de santé s’ils ont été descellés après la livraison. Si un produit de votre commande relève de l’un de ces cas, nous l’indiquons sur sa fiche avant l’achat.'] },
      { h: 'Si le produit arrive défectueux', p: ['Il ne s’agit pas d’une rétractation mais d’un défaut de conformité, et vous bénéficiez d’une garantie légale dès la livraison : au minimum deux ans dans toute l’UE (directive (UE) 2019/771), et davantage si votre pays l’allonge — en Espagne, trois ans. Écrivez-nous et nous réglons cela : réparation, remplacement, réduction du prix ou résolution du contrat. Cela ne vous coûte rien et n’entame pas votre délai de rétractation.'] },
      { h: 'Formulaire de rétractation', p: [
        'Vous pouvez copier ce texte et nous l’envoyer par e-mail. Son utilisation n’est pas obligatoire, mais elle facilite les choses.',
        `À l’attention de ${CO.name}, ${addr('fr')}, ${CO.email} :`,
        'Je vous notifie par la présente ma rétractation du contrat de vente portant sur le bien suivant : ______________________. Commande n° : ______________. Reçue le : ____/____/______. Nom du consommateur : ______________________. Adresse du consommateur : ______________________. Date : ____/____/______.',
      ] },
    ],
  },
  de: {
    title: 'Widerrufsrecht und Rücksendungen', updated: OTHER_LEGAL_UPDATED,
    intro: 'Wenn du als Verbraucher kaufst, hast du 14 Kalendertage Zeit, es dir ohne Angabe von Gründen anders zu überlegen. Hier steht, wie, bis wann und was mit deinem Geld passiert.',
    sections: [
      { h: 'Wie viel Zeit du hast', p: ['Vierzehn Kalendertage ab dem Tag, an dem du oder ein von dir benannter Dritter die letzte Ware der Bestellung erhält. Das ist die Frist, die die Richtlinie 2011/83/EU in der gesamten Europäischen Union garantiert; ist die Regelung deines Landes günstiger, gilt deine. Kommt die Bestellung in mehreren Sendungen an, beginnt die Frist mit der letzten. Du musst deine Entscheidung weder begründen noch eine Vertragsstrafe zahlen.'] },
      { h: 'So widerrufst du', p: [
        `Es genügt, uns deine Entscheidung vor Ablauf der Frist eindeutig mitzuteilen: schreibe uns an ${CO.email} unter Angabe deiner Bestellnummer oder nutze das Formular weiter unten. Du kannst das auch über die Bestelldetails in deinem Konto tun.`,
        'Zur Wahrung der Frist genügt es, die Mitteilung VOR Fristablauf abzusenden. Die Ware muss noch nicht zurückgekommen sein.',
      ] },
      { h: 'Ware zurücksenden', p: ['Du musst die Ware unverzüglich und in jedem Fall binnen 14 Kalendertagen nach deiner Mitteilung an uns zurücksenden. Die unmittelbaren Kosten der Rücksendung trägst du; da die Sendungen aus Asien kommen, nennen wir dir die Adresse und den geschätzten Betrag, sobald du uns Bescheid gibst, damit du mit der Zahl vor Augen entscheiden kannst.'] },
      { h: 'Wann du dein Geld zurückbekommst', p: [
        'Wir erstatten alle erhaltenen Zahlungen, einschließlich der Standardlieferkosten, unverzüglich und spätestens 14 Kalendertage nach deiner Widerrufsmitteilung. Wir können die Erstattung zurückhalten, bis wir die Ware erhalten haben oder du nachgewiesen hast, dass du sie abgesandt hast, je nachdem, welcher Zeitpunkt der frühere ist. Die Erstattung erfolgt über dasselbe Zahlungsmittel, das du verwendet hast, ohne zusätzliche Kosten.',
        'Ein Hinweis zum Zoll bei Sendungen in die Europäische Union: Das Transportunternehmen erhebt ihn bei der Annahme des Pakets und erstattet ihn danach nicht. Widerrufst du, tragen wir diese Kosten und du erhältst alles zurück, was du bezahlt hast. Abgezogen wird er nur, wenn die Rücksendung auf einen Grund zurückgeht, den du zu vertreten hast — du verweigerst die Annahme, die angegebene Adresse ist falsch oder die Zustellung scheitert aus deinem Verantwortungsbereich —, denn in diesen Fällen ist der Zoll bereits bezahlt und nicht erstattungsfähig.',
      ] },
      { h: 'Wann es NICHT gilt', p: ['Das Gesetz schließt einige Fälle aus: nach Kundenspezifikation angefertigte oder eindeutig personalisierte Waren, schnell verderbliche Waren sowie versiegelte Waren, die aus Gründen der Hygiene oder des Gesundheitsschutzes nicht zur Rückgabe geeignet sind, wenn sie nach der Lieferung entsiegelt wurden. Fällt eine Ware deiner Bestellung unter einen dieser Fälle, weisen wir vor dem Kauf auf ihrer Produktseite darauf hin.'] },
      { h: 'Wenn die Ware mangelhaft ankommt', p: ['Das ist kein Widerruf, sondern ein Mangel, und ab Lieferung steht dir die gesetzliche Gewährleistung zu: mindestens zwei Jahre in der gesamten EU (Richtlinie (EU) 2019/771), und länger, wenn dein Land sie verlängert — in Spanien sind es drei. Schreibe uns, wir lösen es: Nachbesserung, Ersatzlieferung, Preisminderung oder Vertragsauflösung. Das kostet dich nichts und verbraucht nicht deine Widerrufsfrist.'] },
      { h: 'Widerrufsformular', p: [
        'Du kannst diesen Text kopieren und uns per E-Mail schicken. Die Verwendung ist nicht verpflichtend, erleichtert aber alles.',
        `An ${CO.name}, ${addr('de')}, ${CO.email}:`,
        'Hiermit widerrufe ich den von mir abgeschlossenen Vertrag über den Kauf der folgenden Ware: ______________________. Bestellnummer: ______________. Erhalten am: ____/____/______. Name des Verbrauchers: ______________________. Anschrift des Verbrauchers: ______________________. Datum: ____/____/______.',
      ] },
    ],
  },
  it: {
    title: 'Diritto di recesso e resi', updated: OTHER_LEGAL_UPDATED,
    intro: 'Se acquisti come consumatore, hai 14 giorni di calendario per ripensarci senza dare alcuna spiegazione. Ecco come, fino a quando e cosa succede ai tuoi soldi.',
    sections: [
      { h: 'Di quanto tempo disponi', p: ['Quattordici giorni di calendario dal giorno in cui tu, o un terzo da te designato, ricevi l’ultimo prodotto dell’ordine. È il termine garantito dalla direttiva 2011/83/UE in tutta l’Unione europea; se la norma del tuo Paese è più favorevole, si applica la tua. Se l’ordine arriva in più spedizioni, il termine decorre dall’ultima. Non devi motivare la tua decisione né pagare alcuna penale.'] },
      { h: 'Come recedere', p: [
        `Basta comunicarci la tua decisione in modo inequivocabile prima della scadenza del termine: scrivici a ${CO.email} indicando il numero d’ordine, oppure usa il modulo che trovi più sotto. Puoi farlo anche dal dettaglio dell’ordine nel tuo account.`,
        'Per rispettare il termine basta inviare la comunicazione PRIMA della scadenza. Non occorre che il prodotto ci sia già tornato.',
      ] },
      { h: 'Restituire il prodotto', p: ['Dovrai restituirci il prodotto senza ritardo ingiustificato e, in ogni caso, entro 14 giorni di calendario da quando ci hai comunicato la tua decisione. I costi diretti della restituzione sono a tuo carico; poiché le spedizioni partono dall’Asia, ti indicheremo l’indirizzo e l’importo stimato non appena ci avvisi, così potrai decidere con la cifra davanti.'] },
      { h: 'Quando riavrai i tuoi soldi', p: [
        'Ti rimborseremo tutti i pagamenti ricevuti, comprese le spese di spedizione standard, senza ritardo ingiustificato e al più tardi entro 14 giorni di calendario da quando ci comunichi il recesso. Possiamo trattenere il rimborso fino al ricevimento del prodotto o finché non dimostri di averlo spedito, a seconda di quale evento si verifichi per primo. Il rimborso avviene con lo stesso mezzo di pagamento che hai usato, senza costi aggiuntivi.',
        'Una precisazione sul dazio doganale nelle spedizioni verso l’Unione europea: il vettore lo riscuote all’ingresso del pacco e non lo rimborsa in seguito. Se recedi, quel costo lo assumiamo noi e ottieni indietro tutto ciò che hai pagato. Viene detratto solo quando il reso nasce da una causa a te imputabile — rifiuti il pacco, l’indirizzo fornito è errato o la consegna fallisce per causa tua —, perché in questi casi il dazio è già stato pagato e non è recuperabile.',
      ] },
      { h: 'Quando NON si applica', p: ['La legge esclude alcuni casi: prodotti confezionati su misura o chiaramente personalizzati, quelli che possono deteriorarsi rapidamente e quelli sigillati che non possono essere restituiti per motivi igienici o di salute se sono stati aperti dopo la consegna. Se un prodotto del tuo ordine rientra in uno di questi casi, lo indichiamo nella sua scheda prima dell’acquisto.'] },
      { h: 'Se il prodotto arriva difettoso', p: ['Non è un recesso ma un difetto di conformità, e hai la garanzia legale dalla consegna: almeno due anni in tutta l’UE (direttiva (UE) 2019/771), e di più se il tuo Paese la estende — in Spagna sono tre. Scrivici e risolviamo: riparazione, sostituzione, riduzione del prezzo o risoluzione del contratto. Non ti costa nulla e non consuma il tuo termine di recesso.'] },
      { h: 'Modulo di recesso', p: [
        'Puoi copiare questo testo e inviarcelo per e-mail. Non è obbligatorio usarlo, ma facilita le cose.',
        `All’attenzione di ${CO.name}, ${addr('it')}, ${CO.email}:`,
        'Con la presente comunico il recesso dal mio contratto di vendita del seguente bene: ______________________. Ordine numero: ______________. Ricevuto il: ____/____/______. Nome del consumatore: ______________________. Indirizzo del consumatore: ______________________. Data: ____/____/______.',
      ] },
    ],
  },
  nl: {
    title: 'Herroepingsrecht en retouren', updated: OTHER_LEGAL_UPDATED,
    intro: 'Als je als consument koopt, heb je 14 kalenderdagen om zonder opgave van redenen van je koop af te zien. Hier staat hoe, tot wanneer en wat er met je geld gebeurt.',
    sections: [
      { h: 'Hoeveel tijd je hebt', p: ['Veertien kalenderdagen vanaf de dag waarop jij, of een door jou aangewezen derde, het laatste product van de bestelling ontvangt. Dat is de termijn die Richtlijn 2011/83/EU in de hele Europese Unie garandeert; is de regeling in jouw land gunstiger, dan geldt die van jou. Komt de bestelling in meerdere zendingen aan, dan loopt de termijn vanaf de laatste. Je hoeft je beslissing niet te motiveren en betaalt geen boete.'] },
      { h: 'Zo herroep je', p: [
        `Het volstaat ons je beslissing vóór het verstrijken van de termijn ondubbelzinnig mee te delen: schrijf ons op ${CO.email} met je bestelnummer, of gebruik het formulier hieronder. Je kunt het ook doen via de bestelgegevens in je account.`,
        'Om de termijn te halen volstaat het de mededeling te verzenden VOORDAT hij verstrijkt. Het product hoeft nog niet terug te zijn.',
      ] },
      { h: 'Het product terugsturen', p: ['Je moet het product zonder onnodige vertraging en in elk geval binnen 14 kalenderdagen nadat je ons je beslissing hebt meegedeeld naar ons terugsturen. De directe kosten van het terugsturen zijn voor jou; omdat de zendingen uit Azië vertrekken, geven we je het adres en het geschatte bedrag zodra je ons verwittigt, zodat je met het bedrag voor ogen kunt beslissen.'] },
      { h: 'Wanneer je je geld terugkrijgt', p: [
        'Wij betalen alle ontvangen betalingen terug, inclusief de standaardverzendkosten, zonder onnodige vertraging en uiterlijk 14 kalenderdagen nadat je ons je herroeping hebt meegedeeld. We mogen de terugbetaling uitstellen tot we het product hebben ontvangen of tot je aantoont dat je het hebt verzonden, afhankelijk van welk moment het eerst valt. De terugbetaling gebeurt via hetzelfde betaalmiddel dat je hebt gebruikt, zonder extra kosten.',
        'Een kanttekening over de douanerechten bij zendingen naar de Europese Unie: de vervoerder int ze bij de inname van het pakket en betaalt ze daarna niet terug. Herroep je, dan nemen wij die kosten voor onze rekening en krijg je alles terug wat je hebt betaald. Ze worden alleen ingehouden wanneer de retour voortkomt uit een oorzaak die aan jou is toe te rekenen — je weigert het pakket, het opgegeven adres is onjuist of de levering mislukt door jouw toedoen —, omdat de douanerechten in die gevallen al zijn betaald en niet terug te krijgen zijn.',
      ] },
      { h: 'Wanneer het NIET geldt', p: ['De wet sluit enkele gevallen uit: op maat gemaakte of duidelijk gepersonaliseerde producten, producten die snel kunnen bederven, en verzegelde producten die om redenen van hygiëne of gezondheid niet kunnen worden teruggestuurd als de verzegeling na levering is verbroken. Valt een product in je bestelling onder een van deze gevallen, dan vermelden we dat op de productpagina vóór je koopt.'] },
      { h: 'Als het product defect aankomt', p: ['Dat is geen herroeping maar een gebrek aan conformiteit, en je hebt vanaf de levering wettelijke garantie: minimaal twee jaar in de hele EU (Richtlijn (EU) 2019/771), en langer als jouw land die verlengt — in Spanje drie. Schrijf ons en we lossen het op: herstel, vervanging, prijsvermindering of ontbinding van de overeenkomst. Het kost je niets en gaat niet ten koste van je herroepingstermijn.'] },
      { h: 'Herroepingsformulier', p: [
        'Je kunt deze tekst kopiëren en ons per e-mail sturen. Het gebruik ervan is niet verplicht, maar het maakt het makkelijker.',
        `Ter attentie van ${CO.name}, ${addr('nl')}, ${CO.email}:`,
        'Hierbij deel ik mee dat ik mijn overeenkomst voor de verkoop van het volgende goed herroep: ______________________. Bestelnummer: ______________. Ontvangen op: ____/____/______. Naam van de consument: ______________________. Adres van de consument: ______________________. Datum: ____/____/______.',
      ] },
    ],
  },
}
