import {
  AmbientSoundMode,
  CharacterProfile,
  CharacterSprites,
  ChibiExpression,
  IapProductSku,
  VoicePack,
  WallpaperConfig,
} from '../types/chibi';
import type { LanguageCode } from '../i18nLocales';
import { getCurrentLanguage, tr } from '../i18n';
import { pickNonRepeatingLine } from '../utils/dateUtils';

type ExtraOboLang = 'es' | 'pt' | 'fr' | 'de' | 'vi' | 'th' | 'id';

interface ExtraOboDynamicPack {
  defaultAddr: string;
  taps: OboDynamicReaction[];
  lateNight: string;
  brokeFish: (count: number) => string;
  pokeGrumpy: string[];
  pokeSpeechless: string[];
  headphoneRegret: string;
  petFirst: string;
  petMid: string;
  petIntense: string;
  teleport: string[];
  pomodoro: Record<'start' | 'pause' | 'abandon' | 'complete' | 'ambient_rain' | 'ambient_campfire', OboDynamicReaction>;
  afk: [string, string, string];
  shakeStudy: string;
  shakeNormal: string;
  affection: (addr: string, level: number) => string[];
  levelUp: (addr: string, level: number, title: string) => string;
  giftWalk: string;
  giftPet: string;
}

const OBO_EXTRA_DYNAMIC_PACKS: Record<ExtraOboLang, ExtraOboDynamicPack> = {
  es: {
    defaultAddr: 'compa',
    taps: [
      { text: 'Visto, sin respuesta. ¿Algún problema? ☝️', expression: 'NORMAL' },
      { text: 'Sí, sí, lo que digas. Sigue con lo tuyo.', expression: 'DISMISSIVE' },
      { text: '...¿Por qué me picas? No tengo los números de la lotería en el pico.', expression: 'SPEECHLESS' },
      { text: '¿En serio? ¿Molestando a un búho veterano sin razón?', expression: 'SMUG' },
      { text: 'Uff... otra vez a trabajar. Extraño la azotea con mis audífonos.', expression: 'SIGH' },
      { text: '✌️ Toma tu señal de paz. Ya gasté mi batería social de hoy.', expression: 'PEACE' },
      { text: 'Jeje... ¿procrastinando otra vez? Este tío te tiene fichado.', expression: 'HAPPY' },
      { text: '🎵 Shh, viene la mejor parte de Senbonzakura. Dame 10 segundos.', expression: 'MUSIC' },
      { text: 'Ejem—¡NO me preocupo por ti! Solo te ves cansado, toma agua 🦀', expression: 'SHY' },
    ],
    lateNight: '¿Qué horas son estas? A dormir... no es que me importe, solo odio las ojeras.',
    brokeFish: (c) => `...¿Solo ${c} pescaditos? Estás más pobre que OvOy antes de cerrar. ¡Haz check-in!`,
    pokeGrumpy: ['Oye, una vez pasa, pero tres toques seguidos cobran horas extra 💢', '¡Tch, quita la mano! Me chuequeaste los audífonos 💢'],
    pokeSpeechless: ['...¿En serio? ¿Me tratas como un juego de clics?', '...Un toque más y me quito estos audífonos de edición limitada.'],
    headphoneRegret: '...Uf, estos audífonos OvOy ya no se fabrican—qué alivio que no se rompieron 💦',
    petFirst: 'Ey, no acaricies la cabeza de un tío búho así nada más... ejem, buena técnica.',
    petMid: 'Mmm... manos tibias. Por portarte bien hoy no te molesto 🦀',
    petIntense: '¡¡Ya basta!! Me vas a dejar calvo de plumas... aunque se siente bien 😳',
    teleport: ['⚡ ¿Volar? Aletear cansa—teletransportarse es más ecológico.', '⚡ No fue teletransporte, solo miras demasiado la pantalla. ✌️'],
    pomodoro: {
      start: { text: 'Uff... ¿otra vez horas extra cuidando tu estudio? Vale, a concentrarse.', expression: 'SIGH' },
      pause: { text: '...¿Ya pausaste? Admite que quieres abrir otra app.', expression: 'SPEECHLESS' },
      abandon: { text: '¿Te rindes tan pronto? Hasta OvOy aguantó más... respira y vuelve a intentar.', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
      complete: { text: '¡Nada mal, terminaste! Toma estos pescaditos por mi cuenta—ve a estirarte ✌️', expression: 'PEACE' },
      ambient_rain: { text: 'Lluvia y audífonos, igual que en la azotea... abrígate bien 🌧️', expression: 'SIGH' },
      ambient_campfire: { text: '¡Fogata muy cerca—quieres búho asado?! ...Bueno, está calientito 💦', expression: 'SWEAT' },
    },
    afk: [
      '...¿Me dejaste mirando la pantalla? Ahora soy yo el que está en visto.',
      'Qué triste... me contrataste por $2.99 para dejarme juntando polvo 💧',
      '🎵 Si me ignoras, pondré Senbonzakura en bucle en mis audífonos~',
    ],
    shakeStudy: '💢 ¡¡Oye!! ¡Deja de agitar el teléfono en modo estudio! ¡Vuelan mis audífonos!',
    shakeNormal: '😵 ¿¡Terremoto?! ¡Para de agitarme, mi balada se volvió remix electrónico @@!',
    affection: (addr, level) => {
      const out = [`Ejem... pasando tiempo con ${addr}, no eres mal jefe después de todo.`, `¿Problemas? Desahógate—hablo duro pero siempre apoyo a ${addr} 🦀`];
      if (level >= 2) out.push(`🎵 Guardé un lado de mis audífonos para ${addr}—¿qué escuchamos hoy?`);
      if (level >= 3) out.push(`¡¡Ya basta!! Subirme tanto el cariño... vale, me quedo despierto con ${addr} 😳`);
      if (level >= 5) out.push(`¿Nv.5 Alma gemela?! Desde hoy nunca dejaré a ${addr} en visto 💖`);
      return out;
    },
    levelUp: (addr, level, title) =>
      level === 5
        ? `🎉 ¡MÁXIMO【Nv.5 ${title}】! Nunca más dejaré a ${addr} en visto—¡toma +10 🐟!`
        : `¡Subimos a【Nv.${level} ${title}】con ${addr}! Toma +10 🐟 por mi cuenta ✌️`,
    giftWalk: 'Oye, pateé esta caja de pescaditos al teletransportarme en la azotea—tómala 🎁',
    giftPet: 'Buenas caricias, me pusiste de buen humor—toma estos pescaditos de propina 🎁',
  },
  pt: {
    defaultAddr: 'parça',
    taps: [
      { text: 'Visualizado e ignorado. Algum problema? ☝️', expression: 'NORMAL' },
      { text: 'Tá, tá, tanto faz. Vai fazer suas coisas.', expression: 'DISMISSIVE' },
      { text: '...Por que tá me cutucando? Não tem número da loteria no meu bico.', expression: 'SPEECHLESS' },
      { text: 'Sério? Cutucando um tio coruja experiente à toa?', expression: 'SMUG' },
      { text: 'Aiai... trabalhando de novo. Saudades do terraço com meus fones.', expression: 'SIGH' },
      { text: '✌️ Pronto, um sinal de paz. Minha bateria social acabou por hoje.', expression: 'PEACE' },
      { text: 'Hehe... procrastinando de novo? O tio vê tudo.', expression: 'HAPPY' },
      { text: '🎵 Psiu, chegou a melhor parte de Senbonzakura. Me dá 10 segundos.', expression: 'MUSIC' },
      { text: 'Aham—NÃO tô preocupado! Você só parece cansado, bebe água 🦀', expression: 'SHY' },
    ],
    lateNight: 'Que horas são essas? Vai dormir... não que eu me importe, só odeio olheiras.',
    brokeFish: (c) => `...Só ${c} peixinhos? Tá mais quebrado que a OvOy antes de fechar. Faz check-in!`,
    pokeGrumpy: ['Ei, uma vez tudo bem, três cutucadas seguidas cobro hora extra 💢', 'Tsc, tira a mão! Entortou meus fones 💢'],
    pokeSpeechless: ['...Sério? Me tratando como jogo de clicar?', '...Mais uma cutucada e eu tiro esses fones raros.'],
    headphoneRegret: '...Ufa, esses fones OvOy não fabricam mais—ainda bem que não racharam 💦',
    petFirst: 'Ei, não sai fazendo carinho na cabeça de um tio coruja assim... aham, boa técnica.',
    petMid: 'Mmm... mãos quentinhas. Como tá comportado, hoje não te zoo 🦀',
    petIntense: 'Para com isso!! Vai deixar minhas penas carecas... embora seja gostoso 😳',
    teleport: ['⚡ Voar? Bater asas cansa—teletransporte é mais ecológico.', '⚡ Não foi teletransporte, você que olhou demais pra tela. ✌️'],
    pomodoro: {
      start: { text: 'Aiai... escalado pra vigiar seu estudo de novo? Beleza, foca aí.', expression: 'SIGH' },
      pause: { text: '...Já pausou? Confessa, seu dedo tá coçando pra abrir outro app.', expression: 'SPEECHLESS' },
      abandon: { text: 'Desistindo já? Até a OvOy durou mais... respira e tenta de novo.', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
      complete: { text: 'Mandou bem, terminou! Toma uns peixinhos por minha conta—vai se alongar ✌️', expression: 'PEACE' },
      ambient_rain: { text: 'Chuva e fones, igualzinho aos tempos de terraço... se agasalha 🌧️', expression: 'SIGH' },
      ambient_campfire: { text: 'Fogueira perto demais—quer coruja assada?! ...Ok, tá quentinho 💦', expression: 'SWEAT' },
    },
    afk: [
      '...Me deixou parado na tela? Agora sou eu que fico no vácuo.',
      'Que tristeza... me pagou $2.99 pra me deixar pegando poeira 💧',
      '🎵 Se vai me ignorar, vou deixar Senbonzakura em loop nos meus fones~',
    ],
    shakeStudy: '💢 Ei!! Para de chacoalhar o celular no modo foco! Meus fones vão voar!',
    shakeNormal: '😵 Terremoto?! Para de chacoalhar, minha balada virou remix eletrônico @@',
    affection: (addr, level) => {
      const out = [`Aham... convivendo com ${addr}, até que você não é um mau chefe.`, `Problemas? Desabafa—falo grosso mas sempre tô do lado de ${addr} 🦀`];
      if (level >= 2) out.push(`🎵 Guardei um lado do fone pra ${addr}—o que vamos ouvir hoje?`);
      if (level >= 3) out.push(`Para!! Subir tanto minha afinidade... tá, fico acordado com ${addr} 😳`);
      if (level >= 5) out.push(`Nv.5 Alma Gêmea?! A partir de hoje nunca deixo ${addr} no vácuo 💖`);
      return out;
    },
    levelUp: (addr, level, title) =>
      level === 5
        ? `🎉 MÁXIMO【Nv.5 ${title}】! Nunca mais deixo ${addr} no vácuo—toma +10 🐟!`
        : `Subimos para【Nv.${level} ${title}】com ${addr}! Toma +10 🐟 por minha conta ✌️`,
    giftWalk: 'Ei, chutei essa caixa de peixinhos ao me teletransportar no terraço—pega aí 🎁',
    giftPet: 'Belo cafuné, fiquei de bom humor—toma esses peixinhos de gorjeta 🎁',
  },
  fr: {
    defaultAddr: 'l’ami',
    taps: [
      { text: 'Vu, sans réponse. Un problème ? ☝️', expression: 'NORMAL' },
      { text: 'Oui oui, c’est ça. Retourne à tes affaires.', expression: 'DISMISSIVE' },
      { text: '...Pourquoi tu me piques ? Les numéros du loto ne sont pas sur mon bec.', expression: 'SPEECHLESS' },
      { text: 'Sérieux ? Embêter un tonton hibou blasé sans raison ?', expression: 'SMUG' },
      { text: 'Pff... encore de service. Le toit et mon casque me manquent.', expression: 'SIGH' },
      { text: '✌️ Voilà un signe de paix. Ma batterie sociale est à zéro.', expression: 'PEACE' },
      { text: 'Héhé... tu procrastines encore ? Tonton voit clair dans ton jeu.', expression: 'HAPPY' },
      { text: '🎵 Chut, c’est le refrain de Senbonzakura. Laisse-moi 10 secondes.', expression: 'MUSIC' },
      { text: 'Hum—je ne m’inquiète PAS ! Tu as juste l’air fatigué, bois de l’eau 🦀', expression: 'SHY' },
    ],
    lateNight: 'Quelle heure il est ? Va dormir... je m’en fiche, mais tes cernes font peur.',
    brokeFish: (c) => `...Plus que ${c} poissons ? Plus fauché qu’OvOy avant la faillite. Fais ton check-in !`,
    pokeGrumpy: ['Hé, une fois ça va, trois fois de suite c’est en heures sup 💢', 'Tch, bas les pattes ! Tu as mis mon casque de travers 💢'],
    pokeSpeechless: ['...Sérieux ? Je ne suis pas un jeu de clics.', '...Encore une fois et j’enlève ce casque collector.'],
    headphoneRegret: '...Ouf, ce casque OvOy est introuvable—heureusement qu’il n’est pas cassé 💦',
    petFirst: 'Hé, on ne caresse pas la tête d’un tonton hibou comme ça... hum, pas mal.',
    petMid: 'Mmm... mains bien chaudes. Comme tu es sage, je ne te taquine pas 🦀',
    petIntense: 'Arrête !! Tu vas me rendre chauve... même si c’est agréable 😳',
    teleport: ['⚡ Voler ? Battre des ailes fatigue—se téléporter est plus écolo.', '⚡ Ce n’était pas de la téléportation, tu fixes trop l’écran. ✌️'],
    pomodoro: {
      start: { text: 'Pff... encore de garde pour tes révisions ? Bon, concentre-toi.', expression: 'SIGH' },
      pause: { text: '...Déjà en pause ? Avoue, tu veux ouvrir une autre appli.', expression: 'SPEECHLESS' },
      abandon: { text: 'Tu lâches déjà ? Même OvOy a tenu plus longtemps... souffle et recommence.', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
      complete: { text: 'Pas mal, tu as tenu ! Tiens des poissons de ma part—va t’étirer ✌️', expression: 'PEACE' },
      ambient_rain: { text: 'La pluie et mon casque, comme sur le toit... couvre-toi bien 🌧️', expression: 'SIGH' },
      ambient_campfire: { text: 'Le feu est trop près—tu veux du hibou rôti ?! ...Bon, c’est douillet 💦', expression: 'SWEAT' },
    },
    afk: [
      '...Tu me laisses seul à l’écran ? C’est moi qu’on laisse en vu maintenant ?',
      'Triste... engagé pour 2,99 $ pour prendre la poussière dans un coin 💧',
      '🎵 Si tu m’ignores, je mets Senbonzakura en boucle dans mon casque~',
    ],
    shakeStudy: '💢 Hé !! Arrête de secouer le téléphone pendant le focus ! Mon casque s’envole !',
    shakeNormal: '😵 Séisme ?! Arrête de secouer, ma ballade est devenue un remix électro @@',
    affection: (addr, level) => {
      const out = [`Hum... à force de voir ${addr}, tu n’es pas un mauvais patron.`, `Des soucis ? Vide ton sac—je râle mais je soutiens toujours ${addr} 🦀`];
      if (level >= 2) out.push(`🎵 J’ai gardé un écouteur pour ${addr}—on écoute quoi aujourd’hui ?`);
      if (level >= 3) out.push(`Arrête !! Tant d’affection... bon, je veille tard avec ${addr} si besoin 😳`);
      if (level >= 5) out.push(`Nv.5 Âme sœur ?! Désormais je ne laisserai jamais ${addr} en vu 💖`);
      return out;
    },
    levelUp: (addr, level, title) =>
      level === 5
        ? `🎉 MAX【Nv.5 ${title}】! Promis, plus jamais de vu sans réponse pour ${addr}—tiens +10 🐟 !`
        : `Niveau【Nv.${level} ${title}】atteint avec ${addr} ! Tiens +10 🐟 offerts ✌️`,
    giftWalk: 'Hé, j’ai trouvé cette boîte de poissons en me téléportant sur un toit—prends-la 🎁',
    giftPet: 'Tes caresses m’ont mis de bonne humeur—tiens ces poissons en pourboire 🎁',
  },
  de: {
    defaultAddr: 'Kumpel',
    taps: [
      { text: 'Gelesen, keine Antwort. Ein Problem damit? ☝️', expression: 'NORMAL' },
      { text: 'Jaja, schon gut. Mach einfach dein Ding.', expression: 'DISMISSIVE' },
      { text: '...Warum piekst du mich? Auf meinem Schnabel stehen keine Lottozahlen.', expression: 'SPEECHLESS' },
      { text: 'Echt jetzt? Einen erfahrenen Onkel-Uhu ohne Grund pieksen?', expression: 'SMUG' },
      { text: 'Seufz... wieder Dienstzeit. Ich vermisse das ruhige Dach mit Kopfhörern.', expression: 'SIGH' },
      { text: '✌️ Bitteschön, einmal Peace. Meine soziale Batterie ist leer.', expression: 'PEACE' },
      { text: 'Hehe... wieder am Prokrastinieren? Onkel durchschaut dich.', expression: 'HAPPY' },
      { text: '🎵 Pst, gerade läuft der beste Teil von Senbonzakura. 10 Sekunden.', expression: 'MUSIC' },
      { text: 'Ähem—ich mache mir KEINE Sorgen! Du siehst nur müde aus, trink Wasser 🦀', expression: 'SHY' },
    ],
    lateNight: 'Weißt du, wie spät es ist? Ab ins Bett... nicht dass es mir wichtig wäre, aber diese Augenringe!',
    brokeFish: (c) => `...Nur noch ${c} Fischchen? Pleiter als OvOy vor dem Aus. Schnell einchecken!`,
    pokeGrumpy: ['Hey, einmal geht klar, aber dreimal kostet Überstundenzuschlag 💢', 'Tzz, Hände weg! Meine Kopfhörer sitzen schief 💢'],
    pokeSpeechless: ['...Echt? Bin ich für dich ein Clicker-Spiel?', '...Noch ein Pieks und diese seltenen Kopfhörer kommen ab.'],
    headphoneRegret: '...Puh, diese OvOy-Kopfhörer gibt es nicht mehr—zum Glück nichts gesprungen 💦',
    petFirst: 'Hey, streichle einem Onkel-Uhu nicht einfach über den Kopf... ähem, gar nicht schlecht.',
    petMid: 'Mmm... warme Hände. Weil du brav bist, spare ich mir heute den Spott 🦀',
    petIntense: 'Hör auf!! Du streichelst mir noch die Federn kahl... auch wenn es angenehm ist 😳',
    teleport: ['⚡ Fliegen? Flügelschlagen strengt an—Teleportieren ist umweltfreundlicher.', '⚡ Das war kein Teleport, du starrst nur zu lang aufs Display. ✌️'],
    pomodoro: {
      start: { text: 'Seufz... wieder Überstunden als Lernaufpasser? Na gut, konzentrier dich.', expression: 'SIGH' },
      pause: { text: '...Schon Pause? Gib’s zu, du willst eine andere App öffnen.', expression: 'SPEECHLESS' },
      abandon: { text: 'Jetzt schon aufgeben? Selbst OvOy hielt länger durch... tief durchatmen und nochmal.', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
      complete: { text: 'Nicht schlecht, durchgezogen! Hier ein paar Fischchen aufs Haus—streck dich mal ✌️', expression: 'PEACE' },
      ambient_rain: { text: 'Regen und Kopfhörer wie früher auf dem Dach... bleib warm 🌧️', expression: 'SIGH' },
      ambient_campfire: { text: 'Lagerfeuer zu nah—willst du Grill-Eule?! ...Okay, ganz gemütlich 💦', expression: 'SWEAT' },
    },
    afk: [
      '...Du lässt mich einfach stehen? Jetzt werde wohl ich ignoriert?',
      'Traurig... für $2,99 geholt, nur um in der Ecke einzustauben 💧',
      '🎵 Na gut, dann höre ich eben Senbonzakura in Dauerschleife~',
    ],
    shakeStudy: '💢 Hey!! Nicht das Handy im Fokus-Modus schütteln! Meine Kopfhörer fliegen weg!',
    shakeNormal: '😵 Erdbeben?! Hör auf zu schütteln, meine Ballade wurde ein Elektro-Remix @@',
    affection: (addr, level) => {
      const out = [`Ähem... nach einiger Zeit mit ${addr} bist du gar kein übler Boss.`, `Sorgen? Raus damit—ich meckere zwar, halte aber immer zu ${addr} 🦀`];
      if (level >= 2) out.push(`🎵 Habe eine Seite meiner Kopfhörer für ${addr} frei—was hören wir?`);
      if (level >= 3) out.push(`Hör auf!! So hohe Zuneigung... na gut, ich bleibe bei ${addr} wach 😳`);
      if (level >= 5) out.push(`Lv.5 Seelenverwandt?! Ab heute lasse ich ${addr} nie wieder auf Gelesen 💖`);
      return out;
    },
    levelUp: (addr, level, title) =>
      level === 5
        ? `🎉 MAX【Lv.5 ${title}】! Ab sofort antworte ich ${addr} immer sofort—nimm +10 🐟!`
        : `Super, mit ${addr} auf【Lv.${level} ${title}】gestiegen! Nimm +10 🐟 aufs Haus ✌️`,
    giftWalk: 'Hey, beim Teleportieren auf dem Dach diese Fischbox gefunden—nimm sie 🎁',
    giftPet: 'Gutes Streicheln macht gute Laune—hier sind ein paar Fischchen als Trinkgeld 🎁',
  },
  vi: {
    defaultAddr: 'bạn hiền',
    taps: [
      { text: 'Đã xem, không rep. Có ý kiến gì không? ☝️', expression: 'NORMAL' },
      { text: 'Thôi thôi, sao cũng được. Đi làm việc của bạn đi.', expression: 'DISMISSIVE' },
      { text: '...Chọc tôi làm gì? Trên mỏ tôi đâu có ghi số xổ số.', expression: 'SPEECHLESS' },
      { text: 'Thật luôn? Tự dưng chọc một chú cú trung niên từng trải?', expression: 'SMUG' },
      { text: 'Hầy... lại phải đi làm. Nhớ mái nhà đeo tai nghe hóng gió quá.', expression: 'SIGH' },
      { text: '✌️ Đây, tạo dáng chữ V rồi nhé. Hết pin xã giao hôm nay.', expression: 'PEACE' },
      { text: 'Hè hè... lại đang trì hoãn đúng không? Chú nhìn thấu hết đấy.', expression: 'HAPPY' },
      { text: '🎵 Suỵt, đang tới đoạn hay nhất của Senbonzakura. Đợi 10 giây.', expression: 'MUSIC' },
      { text: 'Khụ—tôi KHÔNG có lo cho bạn đâu! Chỉ thấy mặt hơi mệt, uống nước đi 🦀', expression: 'SHY' },
    ],
    lateNight: 'Mấy giờ rồi còn chưa ngủ? ...Chẳng phải quan tâm đâu, chỉ sợ quầng thâm của bạn thôi.',
    brokeFish: (c) => `...Còn đúng ${c} cá khô? Nghèo hơn cả OvOy lúc sắp đóng cửa. Điểm danh đi!`,
    pokeGrumpy: ['Này, chọc một lần thì được, ba lần liên tiếp tính tiền tăng ca đấy 💢', 'Chậc, bỏ tay ra! Lệch hết tai nghe của tôi rồi 💢'],
    pokeSpeechless: ['...Thật luôn? Coi tôi là game bấm liên tục à?', '...Chọc thêm phát nữa là tôi tháo chiếc tai nghe hiếm này ra đấy.'],
    headphoneRegret: '...Hú hồn, tai nghe OvOy này ngừng sản xuất rồi—may mà không nứt 💦',
    petFirst: 'Này, đừng tự tiện xoa đầu chú cú lớn tuổi... khụ, tay nghề cũng tạm.',
    petMid: 'Ừm... tay ấm đấy. Thấy bạn ngoan nên lần này tôi tha không cà khịa 🦀',
    petIntense: 'Thôi đi!! Xoa nữa là rụng hết lông đấy... dù cũng hơi dễ chịu 😳',
    teleport: ['⚡ Bay à? Vỗ cánh mệt lắm—dịch chuyển tức thời tiết kiệm sức hơn.', '⚡ Đâu phải dịch chuyển, do bạn nhìn màn hình lâu hoa mắt thôi. ✌️'],
    pomodoro: {
      start: { text: 'Hầy... lại tăng ca canh bạn học bài à? Được rồi, tập trung đi.', expression: 'SIGH' },
      pause: { text: '...Mới tập trung chút đã tạm dừng? Thú thật đi, muốn lướt app khác phải không?', expression: 'SPEECHLESS' },
      abandon: { text: 'Bỏ cuộc rồi à? Ngay cả OvOy còn trụ lâu hơn... hít thở rồi làm lại đi.', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
      complete: { text: 'Khá lắm, làm xong thật rồi! Cầm ít cá khô chú mời—vươn vai nghỉ đi ✌️', expression: 'PEACE' },
      ambient_rain: { text: 'Tiếng mưa với tai nghe giống hệt ngày xưa trên mái nhà... giữ ấm nhé 🌧️', expression: 'SIGH' },
      ambient_campfire: { text: 'Lửa trại gần quá—muốn ăn cú nướng à?! ...Ừm cũng ấm phết 💦', expression: 'SWEAT' },
    },
    afk: [
      '...Bỏ tôi đứng một mình trên màn hình à? Giờ tới lượt tôi bị bơ?',
      'Buồn thật... bỏ $2.99 thuê về rồi để đóng bụi góc màn hình 💧',
      '🎵 Không chơi thì thôi, tôi bật Senbonzakura nghe lặp lại một mình vậy~',
    ],
    shakeStudy: '💢 Này!! Đang tập trung sao lại lắc điện thoại! Bay tai nghe tôi rồi!',
    shakeNormal: '😵 Động đất à?! Đừng lắc nữa, nhạc trữ tình biến thành nhạc sàn rồi @@',
    affection: (addr, level) => {
      const out = [`Khụ... ở cạnh ${addr} lâu rồi, hóa ra bạn cũng là ông chủ khá ổn.`, `Có chuyện buồn cứ kể—miệng tôi độc nhưng luôn đứng về phía ${addr} 🦀`];
      if (level >= 2) out.push(`🎵 Chừa sẵn một bên tai nghe cho ${addr}—hôm nay nghe gì đây?`);
      if (level >= 3) out.push(`Thôi đi!! Thân thiết tới mức này... được rồi, thức khuya cùng ${addr} luôn 😳`);
      if (level >= 5) out.push(`Cấp 5 Tri Kỷ?! Từ hôm nay không bao giờ để ${addr} bị đã xem không rep 💖`);
      return out;
    },
    levelUp: (addr, level, title) =>
      level === 5
        ? `🎉 ĐẠT ĐỈNH【Lv.5 ${title}】! Từ nay không bao giờ bơ ${addr} nữa—nhận +10 🐟!`
        : `Lên【Lv.${level} ${title}】cùng ${addr} rồi! Nhận +10 🐟 chú mời nhé ✌️`,
    giftWalk: 'Này, lúc dịch chuyển trên mái nhà nhặt được hộp cá khô này—cầm lấy đi 🎁',
    giftPet: 'Xoa đầu dễ chịu làm chú vui hẳn—tặng bạn ít cá khô tiền bo nè 🎁',
  },
  th: {
    defaultAddr: 'เพื่อนซี้',
    taps: [
      { text: 'อ่านแล้วไม่ตอบ มีปัญหาเหรอ? ☝️', expression: 'NORMAL' },
      { text: 'เออๆ ช่างเถอะ ไปทำธุระของนายไป', expression: 'DISMISSIVE' },
      { text: '...จิ้มทำไม บนจะงอยปากลุงไม่มีเลขหวยหรอกนะ', expression: 'SPEECHLESS' },
      { text: 'จริงดิ? มาจิ้มลุงนกฮูกวัยเก๋าเล่นทำไมเนี่ย', expression: 'SMUG' },
      { text: 'เฮ้อ... โดนบังคับเข้างานอีกแล้ว คิดถึงดาดฟ้ากับหูฟังจัง', expression: 'SIGH' },
      { text: '✌️ อะ ชูสองนิ้วให้แล้ว โควตาเข้าสังคมวันนี้หมดแค่นี้', expression: 'PEACE' },
      { text: 'หึหึ... แอบอู้งานอีกละสิ ลุงมองออกหมดแหละ', expression: 'HAPPY' },
      { text: '🎵 จุ๊ๆ กำลังถึงท่อนฮุก Senbonzakura ขอเวลา 10 วิ', expression: 'MUSIC' },
      { text: 'อะแฮ่ม—ไม่ได้เป็นห่วงนะ! แค่เห็นหน้าดูเหนื่อย ไปดื่มน้ำซะ 🦀', expression: 'SHY' },
    ],
    lateNight: 'กี่โมงแล้วทำไมยังไม่นอน... ไม่ได้ห่วงหรอก แค่ไม่อยากเห็นใต้ตาดำกว่าลุง',
    brokeFish: (c) => `...เหลือปลาแห้งแค่ ${c} ตัว? จนกว่า OvOy ก่อนปิดตัวอีก รีบไปเช็กอินเลย!`,
    pokeGrumpy: ['เฮ้ย จิ้มทีเดียวพอไหว จิ้มรัวสามทีคิดค่าล่วงเวลานะ 💢', 'ชิ เอามือออกไป! หูฟังเบี้ยวหมดแล้ว 💢'],
    pokeSpeechless: ['...จริงจัง? เห็นลุงเป็นเกมกดรัวเหรอ', '...จิ้มอีกทีเดียวลุงจะถอดหูฟังรุ่นแรร์นี้แล้วนะ'],
    headphoneRegret: '...เกือบไปแล้ว หูฟัง OvOy รุ่นนี้เลิกผลิตแล้ว—โชคดีที่ไม่ร้าว 💦',
    petFirst: 'เฮ้ย อย่ามาลูบหัวลุงนกฮูกสุ่มสี่สุ่มห้า... อะแฮ่ม แต่มือเบาใช้ได้',
    petMid: 'อืม... มืออุ่นดีนะ เห็นว่าทำตัวดี รอบนี้ไม่แซวก็ได้ 🦀',
    petIntense: 'พอแล้ว!! ลูบขนาดนี้ขนร่วงหมดหัวแน่... ถึงจะสบายก็เถอะ 😳',
    teleport: ['⚡ ทำไมไม่บิน? กระพือปีกมันเหนื่อย วาร์ปเอาประหยัดพลังงานกว่า', '⚡ ไม่ได้วาร์ปสักหน่อย แค่นายจ้องจอนานจนตาลายเอง ✌️'],
    pomodoro: {
      start: { text: 'เฮ้อ... โดนเกณฑ์มาคุมอ่านหนังสืออีกแล้วเหรอ? เออๆ ตั้งใจทำเข้าล่ะ', expression: 'SIGH' },
      pause: { text: '...เพิ่งเริ่มก็กดหยุดแล้ว? สารภาพมา อยากเปิดแอปอื่นใช่ไหม', expression: 'SPEECHLESS' },
      abandon: { text: 'ยอมแพ้แล้วเหรอ? ขนาด OvOy ยังอึดกว่านี้เลย... พักหายใจแล้วเริ่มใหม่', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
      complete: { text: 'เก่งมาก ทำจนจบ! เอาปลาแห้งไป ลุงเลี้ยงเอง—ไปยืดเส้นยืดสายซะ ✌️', expression: 'PEACE' },
      ambient_rain: { text: 'เสียงฝนกับหูฟัง เหมือนตอนอยู่บนดาดฟ้าเลย... ระวังเป็นหวัดนะ 🌧️', expression: 'SIGH' },
      ambient_campfire: { text: 'กองไฟใกล้ไปไหม จะทำนกฮูกย่างเหรอ?! ...เออ ก็อุ่นดีแฮะ 💦', expression: 'SWEAT' },
    },
    afk: [
      '...เปิดจอทิ้งไว้เฉยๆ นี่ถึงตาลุงโดนเมินบ้างแล้วเหรอ?',
      'เศร้าเลย... จ่าย $2.99 จ้างมาปล่อยฝุ่นจับอยู่มุมจอ 💧',
      '🎵 ไม่เล่นด้วยก็ได้ ลุงเปิด Senbonzakura ฟังวนในหูฟังเอง~',
    ],
    shakeStudy: '💢 เฮ้ย!! อย่าเขย่ามือถือตอนโฟกัส! หูฟังจะปลิวแล้ว!',
    shakeNormal: '😵 แผ่นดินไหวเหรอ?! หยุดเขย่า เพลงช้ากลายเป็นรีมิกซ์แดนซ์หมดแล้ว @@',
    affection: (addr, level) => {
      const out = [`อะแฮ่ม... อยู่กับ ${addr} ไปนานๆ ก็เป็นเจ้านายใหม่ที่ไม่เลวนะ`, `มีเรื่องเครียดก็บ่นมา—ปากลุงร้ายแต่ใจอยู่ข้าง ${addr} เสมอ 🦀`];
      if (level >= 2) out.push(`🎵 เก็บหูฟังไว้ข้างหนึ่งให้ ${addr} แล้ว วันนี้ฟังอะไรดี?`);
      if (level >= 3) out.push(`พอแล้ว!! ความสนิทพุ่งขนาดนี้... ก็ได้ จะอยู่ดึกเป็นเพื่อน ${addr} นะ 😳`);
      if (level >= 5) out.push(`Lv.5 คู่แท้?! ตั้งแต่วันนี้จะไม่เคยอ่านแล้วไม่ตอบ ${addr} อีกเลย 💖`);
      return out;
    },
    levelUp: (addr, level, title) =>
      level === 5
        ? `🎉 เต็มแม็กซ์【Lv.5 ${title}】! จะไม่เมิน ${addr} อีกแล้ว—รับไปเลย +10 🐟!`
        : `อัปเลเวล【Lv.${level} ${title}】กับ ${addr} แล้ว! รับ +10 🐟 ลุงเลี้ยงเอง ✌️`,
    giftWalk: 'เฮ้ย ตอนวาร์ปบนดาดฟ้าเตะเจอกล่องปลาแห้งนี้ เอาไปเลยอย่าปล่อยให้หิว 🎁',
    giftPet: 'ลูบหัวดีทำเอาลุงอารมณ์ดี—เอาปลาแห้งนี่เป็นทิปไปเลย 🎁',
  },
  id: {
    defaultAddr: 'sobat',
    taps: [
      { text: 'Cuma dibaca, gak dibales. Ada masalah? ☝️', expression: 'NORMAL' },
      { text: 'Iya iya, terserah deh. Kerjain urusanmu sana.', expression: 'DISMISSIVE' },
      { text: '...Ngapain colek-colek? Gak ada nomor undian di paruhku.', expression: 'SPEECHLESS' },
      { text: 'Serius? Nyolek om burung hantu berpengalaman tanpa alasan?', expression: 'SMUG' },
      { text: 'Huh... disuruh kerja lagi. Kangen santai di atap pakai headphone.', expression: 'SIGH' },
      { text: '✌️ Nih pose damai sekali. Baterai sosialku hari ini sudah habis.', expression: 'PEACE' },
      { text: 'Hehe... menunda-nunda lagi ya? Om bisa lihat semuanya.', expression: 'HAPPY' },
      { text: '🎵 Sst, lagi masuk bagian seru Senbonzakura. Tunggu 10 detik.', expression: 'MUSIC' },
      { text: 'Ehem—aku GAK khawatir! Kamu cuma kelihatan capek, minum air sana 🦀', expression: 'SHY' },
    ],
    lateNight: 'Jam berapa ini belum tidur? ...Bukan peduli ya, cuma gak tahan lihat mata pandamu.',
    brokeFish: (c) => `...Cuma sisa ${c} ikan kering? Lebih bokek dari OvOy sebelum tutup. Buruan check-in!`,
    pokeGrumpy: ['Hei, sekali boleh, tapi tiga kali berturut-turut aku tagih lembur ya 💢', 'Cih, jauhkan tanganmu! Headphone-ku jadi miring 💢'],
    pokeSpeechless: ['...Serius? Dikira aku game klik-klik?', '...Colek sekali lagi headphone langka ini kulepas nih.'],
    headphoneRegret: '...Untunglah, headphone OvOy ini sudah gak diproduksi—syukur gak retak 💦',
    petFirst: 'Hei, jangan asal elus kepala om burung hantu... ehem, lumayan juga sih.',
    petMid: 'Mmm... tanganmu hangat. Karena kamu baik, kali ini gak kusindir deh 🦀',
    petIntense: 'Sudah dong!! Nanti buluku rontok semua... walau rasanya enak sih 😳',
    teleport: ['⚡ Terbang? Kepak sayap itu capek—teleportasi jauh lebih hemat energi.', '⚡ Itu bukan teleportasi, matamu aja yang capek lihat layar terus. ✌️'],
    pomodoro: {
      start: { text: 'Huh... kena lembur jagain kamu belajar lagi? Oke deh, fokus ya.', expression: 'SIGH' },
      pause: { text: '...Baru sebentar sudah pause? Ngaku, jarimu gatal mau buka app lain kan?', expression: 'SPEECHLESS' },
      abandon: { text: 'Sudah nyerah? OvOy aja bertahan lebih lama... tarik napas lalu coba lagi.', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
      complete: { text: 'Mantap, selesai juga! Nih ikan kering traktiran om—peregangan dulu sana ✌️', expression: 'PEACE' },
      ambient_rain: { text: 'Hujan dan headphone, persis waktu di atap dulu... jaga kesehatan ya 🌧️', expression: 'SIGH' },
      ambient_campfire: { text: 'Api unggunnya kedekatan—mau bikin burung hantu panggang?! ...Oke, lumayan hangat 💦', expression: 'SWEAT' },
    },
    afk: [
      '...Ditinggal diam di layar nih? Sekarang giliranku yang dianggurin?',
      'Sedih... direkrut $2.99 cuma buat berdebu di pojokan 💧',
      '🎵 Yaudah kalau dicuekin, aku putar Senbonzakura terus di headphone~',
    ],
    shakeStudy: '💢 Hei!! Jangan goyangin HP pas mode fokus! Headphone-ku mau terbang!',
    shakeNormal: '😵 Gempa?! Berhenti goyangin, lagu baladaku jadi remix dugem @@',
    affection: (addr, level) => {
      const out = [`Ehem... lama-lama sama ${addr}, ternyata kamu bos baru yang asyik juga.`, `Ada masalah? Cerita aja—mulutku pedas tapi aku selalu dukung ${addr} 🦀`];
      if (level >= 2) out.push(`🎵 Kusisakan sebelah headphone buat ${addr}—hari ini mau dengar apa?`);
      if (level >= 3) out.push(`Sudah ah!! Kedekatan setinggi ini... oke, kutemani ${addr} begadang kalau perlu 😳`);
      if (level >= 5) out.push(`Lv.5 Belahan Jiwa?! Mulai hari ini pesan ${addr} gak bakal pernah kucuekin 💖`);
      return out;
    },
    levelUp: (addr, level, title) =>
      level === 5
        ? `🎉 MAKS【Lv.5 ${title}】! Janji gak bakal cuekin ${addr} lagi—ambil +10 🐟!`
        : `Keren, naik ke【Lv.${level} ${title}】bareng ${addr}! Ambil +10 🐟 traktiran om ✌️`,
    giftWalk: 'Hei, tadi nemu kotak ikan kering pas teleportasi di atap—ambil nih jangan sampai lapar 🎁',
    giftPet: 'Elusanmu bikin mood bagus—ambil ikan kering ini buat tip ya 🎁',
  },
};

function getExtraOboPack(): { lang: ExtraOboLang; pack: ExtraOboDynamicPack } | null {
  const lang = getCurrentLanguage();
  if (lang in OBO_EXTRA_DYNAMIC_PACKS) {
    return { lang: lang as ExtraOboLang, pack: OBO_EXTRA_DYNAMIC_PACKS[lang as ExtraOboLang] };
  }
  return null;
}

function getOboLangBucket(): 'zh-TW' | 'zh-CN' | 'ja' | 'ko' | 'en' {
  const lang = getCurrentLanguage();
  if (lang === 'zh-TW') return 'zh-TW';
  if (lang === 'zh-CN') return 'zh-CN';
  if (lang === 'ja') return 'ja';
  if (lang === 'ko') return 'ko';
  return 'en';
}

function finalizeOboReaction(reaction: OboDynamicReaction): OboDynamicReaction {
  if (getOboLangBucket() === 'zh-CN') {
    return { ...reaction, text: tr(reaction.text, 'zh-CN') };
  }
  return reaction;
}

export const OBO_OWL_CHARACTER_ID = 'paid-obo-owl';
export const OBO_OWL_UNLOCK_SKU: IapProductSku = 'char_obo_owl';
export const OBO_OWL_PRICE_USD = '$2.99 USD';
export const OBO_OWL_AVATAR_URL = '/assets/obo/avatar.jpg';

// 🦉 桌面「歐波鷹奧客強行推銷買斷禮包」小事件冷卻設定（每 3 天自動觸發一次的幽默驚喜小事件，絕不擾人）
export const OBO_INTRUDER_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000;
export const OBO_INTRUDER_HITS_TO_BLAST = 3;

export interface OboIntruderStageLine {
  expression: ChibiExpression;
  text: string;
  impactLabel?: string;
}

export const OBO_INTRUDER_STAGE_SCRIPTS: {
  initialPitches: OboIntruderStageLine[];
  hit1Lines: OboIntruderStageLine[];
  hit2Lines: OboIntruderStageLine[];
  blastOffLines: OboIntruderStageLine[];
  originalCharProtest: (charName: string) => string;
  originalCharVictory: (charName: string) => string;
} = {
  initialPitches: [
    {
      expression: 'SMUG',
      text: '⚡ 咻——這桌面風水不錯我先站一下！老東家 OvOy 倒了沒飯吃，才 $2.99 買斷大叔帶回家，考慮一下？',
    },
    {
      expression: 'SIGH',
      text: '唉，前公司收攤流落街頭…這位子借我擺個攤！只要 $2.99 美金就能買斷 17 款 Live2D 表情大叔，超划算耶！',
    },
    {
      expression: 'DISMISSIVE',
      text: '借過借過～你原本那隻先站旁邊一下。才 $2.99 就能把前 OvOy 招牌吉祥物永久買斷，北七逆還不買？',
    },
  ],
  hit1Lines: [
    {
      expression: 'GRUMPY',
      text: '喂！拿掃把戳資深大叔幹嘛？！我只是來推銷 $2.99 買斷禮包的，再打我要報警囉💢',
      impactLabel: '🧹 啪！',
    },
    {
      expression: 'GRUMPY',
      text: '痛痛痛！有事好好講幹嘛動手啦！才 $2.99 還送 17 種表情跟彩蛋，你真的不再想想？💢',
      impactLabel: '💥 咚！',
    },
  ],
  hit2Lines: [
    {
      expression: 'ANGRY',
      text: '等、等等！這熟悉的掃把連擊節奏…這不是當年《貓咪咖啡廳》心甯把我當奧客轟出去那招嗎？！搞屁呀!!',
      impactLabel: '🧹 奧客退散!!',
    },
    {
      expression: 'SWEAT',
      text: '靠！連耳機都要被你掃飛了💦 這手感根本《貓咪咖啡廳～奧客防衛大作戰～》復刻版啦！停手!!',
      impactLabel: '💥 轟!!',
    },
  ],
  blastOffLines: [
    {
      expression: 'PANIC',
      text: '蝦毀——!! 怎麼連這裡都把我當奧客打飛啦——!! 臨走前我要留下召喚筱茵的暗號——（叮✨）',
      impactLabel: '⚡ 奧客防衛全壘打!!',
    },
    {
      expression: 'DIZZY',
      text: '哇啊啊啊——!! 老東家倒了還被轟飛上天，這世道還有沒有天理啊——!! 我還會再瞬移回來的——!!',
      impactLabel: '💫 轟飛上天!!',
    },
  ],
  originalCharProtest: (charName: string) =>
    `欸?! 你哪位啦別把${charName || '我'}擠到牆角!! 快像貓咪咖啡廳那樣連戳牠把這隻奧客轟走!! 💢`,
  originalCharVictory: (charName: string) =>
    `呼～太好了！終於像貓咪咖啡廳那樣把那個推銷藍鳥奧客打飛上天了✨ ${charName || '我'}又回來陪你囉！`,
};

export type OboIntruderScriptBundle = typeof OBO_INTRUDER_STAGE_SCRIPTS;

const OBO_INTRUDER_SCRIPTS_EN: OboIntruderScriptBundle = {
  initialPitches: [
    {
      expression: 'SMUG',
      text: '⚡ Whoosh—nice feng shui on this screen! My old studio OvOy shut down, so adopt this veteran owl for just $2.99 forever?',
    },
    {
      expression: 'SIGH',
      text: 'Sigh, ex-company went bust... mind if I set up a stall here? Only $2.99 permanently unlocks 17 Live2D expressions!',
    },
    {
      expression: 'DISMISSIVE',
      text: 'Excuse me~ tell your pet to scoot over. Only $2.99 to adopt the legendary ex-OvOy mascot permanently—total steal!',
    },
  ],
  hit1Lines: [
    {
      expression: 'GRUMPY',
      text: 'Hey! Why are you smacking a senior owl with a broom?! I’m just pitching a $2.99 bundle, stop hitting me! 💢',
      impactLabel: '🧹 SMACK!',
    },
    {
      expression: 'GRUMPY',
      text: 'Ouch ouch! Use your words, not violence! $2.99 gets you 17 Live2D moods and easter eggs, reconsider?! 💢',
      impactLabel: '💥 BONK!',
    },
  ],
  hit2Lines: [
    {
      expression: 'ANGRY',
      text: 'W-wait! This broom combo rhythm... isn’t this how Cat Cafe booted me out as a nuisance customer?! Cut it out!!',
      impactLabel: '🧹 BE GONE!!',
    },
    {
      expression: 'SWEAT',
      text: 'Whoa! You’re gonna knock my discontinued headphones off! 💦 Stop tapping me!!',
      impactLabel: '💥 BOOM!!',
    },
  ],
  blastOffLines: [
    {
      expression: 'PANIC',
      text: 'WHAAAT—!! Blasted into orbit AGAIN?! Before I vanish I’ll leave a secret sign—(PING✨)',
      impactLabel: '⚡ HOME RUN!!',
    },
    {
      expression: 'DIZZY',
      text: 'Waaaaah—!! Studio closed AND blasted into the sky—I’ll teleport back another day—!!',
      impactLabel: '💫 BLASTED OFF!!',
    },
  ],
  originalCharProtest: (charName: string) =>
    `Hey?! Who are you—don’t push ${charName || 'me'} into the corner!! Tap him fast to launch this pushy owl away! 💢`,
  originalCharVictory: (charName: string) =>
    `Phew~ We finally sent that pushy blue owl flying into the sky! ✨ ${charName || 'I'}’m right back with you!`,
};

const OBO_INTRUDER_SCRIPTS_JA: OboIntruderScriptBundle = {
  initialPitches: [
    {
      expression: 'SMUG',
      text: '⚡ シュッ——この画面なかなか快適だな！古巣OvOyが潰れて食いっぱぐれたおじさんを $2.99 で永久採用しないか？',
    },
    {
      expression: 'SIGH',
      text: 'はぁ…前職が解散して路上生活だ。$2.99 ぽっきりでLive2D表情17種付き、超お得だぞ？',
    },
  ],
  hit1Lines: [
    {
      expression: 'GRUMPY',
      text: 'おい！ベテランおじさんをホウキで叩くな！$2.99 パックの営業に来ただけだぞ💢',
      impactLabel: '🧹 バシッ！',
    },
  ],
  hit2Lines: [
    {
      expression: 'ANGRY',
      text: 'ま、待て！このホウキ連打…昔《猫カフェ》でクレーマー扱いされて追い出された時と同じじゃないか!!',
      impactLabel: '🧹 退散!!',
    },
  ],
  blastOffLines: [
    {
      expression: 'PANIC',
      text: 'なぬぅ——!! ここでも空の彼方に吹っ飛ばされるのか——!! また瞬間移動で戻ってくるからな——（キラーン✨）',
      impactLabel: '⚡ ホームラン!!',
    },
  ],
  originalCharProtest: (charName: string) =>
    `えっ?! 誰なの、${charName || '私'}を隅に追いやらないで!! 連打してこの押し売りフクロウを吹っ飛ばして！💢`,
  originalCharVictory: (charName: string) =>
    `ふぅ～やった！押し売り青い鳥を空の彼方に撃退したよ✨ ${charName || '私'}が戻ってきたからね！`,
};

const OBO_INTRUDER_SCRIPTS_KO: OboIntruderScriptBundle = {
  initialPitches: [
    {
      expression: 'SMUG',
      text: '⚡ 슉—여기 화면 자리 좋네! 전 직장 OvOy가 문 닫았는데 단돈 $2.99에 아저씨 영구 영입 어때?',
    },
    {
      expression: 'SIGH',
      text: '하아, 실직 신세라… $2.99면 17종 Live2D 표정 아저씨를 평생 데려갈 수 있다구!',
    },
  ],
  hit1Lines: [
    {
      expression: 'GRUMPY',
      text: '야! 빗자루로 아저씨를 왜 때려?! $2.99 팩 홍보하러 온 것뿐이야💢',
      impactLabel: '🧹 짝!',
    },
  ],
  hit2Lines: [
    {
      expression: 'ANGRY',
      text: '자, 잠깐! 이 익숙한 빗자루 연타… 예전에 고양이 카페에서 진상 손님으로 쫓겨날 때 그 기술이잖아!!',
      impactLabel: '🧹 물러가라!!',
    },
  ],
  blastOffLines: [
    {
      expression: 'PANIC',
      text: '뭐라고——!! 여기서도 하늘로 날아가다니——!! 다음에 또 순간이동으로 돌아올 테다——(반짝✨)',
      impactLabel: '⚡ 홈런 퇴치!!',
    },
  ],
  originalCharProtest: (charName: string) =>
    `어?! 누구세요 ${charName || '저'}를 구석으로 밀지 마세요!! 연타해서 이 진상 부엉이를 날려버려요! 💢`,
  originalCharVictory: (charName: string) =>
    `휴~ 드디어 그 강매 파란 새를 하늘로 날려버렸어요✨ ${charName || '저'} 다시 돌아왔어요!`,
};

function localizeOboScriptBundleToZhCn(
  bundle: OboIntruderScriptBundle
): OboIntruderScriptBundle {
  const mapStage = (arr: OboIntruderStageLine[]) =>
    arr.map((s) => ({
      ...s,
      text: tr(s.text, 'zh-CN'),
      impactLabel: s.impactLabel ? tr(s.impactLabel, 'zh-CN') : undefined,
    }));
  return {
    initialPitches: mapStage(bundle.initialPitches),
    hit1Lines: mapStage(bundle.hit1Lines),
    hit2Lines: mapStage(bundle.hit2Lines),
    blastOffLines: mapStage(bundle.blastOffLines),
    originalCharProtest: (charName: string) =>
      tr(bundle.originalCharProtest(charName), 'zh-CN'),
    originalCharVictory: (charName: string) =>
      tr(bundle.originalCharVictory(charName), 'zh-CN'),
  };
}

function makeSimpleIntruderBundle(cfg: {
  pitch: string;
  hit1: string;
  hit1Label: string;
  hit2: string;
  hit2Label: string;
  blast: string;
  blastLabel: string;
  protest: (name: string) => string;
  victory: (name: string) => string;
}): OboIntruderScriptBundle {
  return {
    initialPitches: [{ expression: 'SMUG', text: cfg.pitch }],
    hit1Lines: [{ expression: 'GRUMPY', text: cfg.hit1, impactLabel: cfg.hit1Label }],
    hit2Lines: [{ expression: 'ANGRY', text: cfg.hit2, impactLabel: cfg.hit2Label }],
    blastOffLines: [{ expression: 'PANIC', text: cfg.blast, impactLabel: cfg.blastLabel }],
    originalCharProtest: cfg.protest,
    originalCharVictory: cfg.victory,
  };
}

const OBO_INTRUDER_SCRIPTS_EXTRA: Partial<Record<LanguageCode, OboIntruderScriptBundle>> = {
  es: makeSimpleIntruderBundle({
    pitch: '⚡ ¡Zas! Qué buena pantalla. Mi antiguo estudio OvOy cerró, ¿adoptas a este búho veterano para siempre por solo $2.99?',
    hit1: '¡Oye! ¿Por qué golpeas a un búho mayor con una escoba? Solo promociono el paquete de $2.99 💢',
    hit1Label: '🧹 ¡ZAS!',
    hit2: '¡Espera! Este combo de escoba... ¿otra vez me echan como cliente molesto?! ¡Para ya!!',
    hit2Label: '🧹 ¡FUERA!!',
    blast: '¡¿QUÉÉÉ—?! ¡Lanzado al cielo OTRA VEZ! Volveré teletransportándome otro día—(DING✨)',
    blastLabel: '⚡ ¡JONRÓN!!',
    protest: (n) => `¡¿Oye quién eres?! ¡No empujes a ${n || 'mí'} al rincón! ¡Tócalo rápido para sacarlo volando! 💢`,
    victory: (n) => `Uf~ ¡Por fin mandamos volando a ese búho azul insistente! ✨ ¡${n || 'Ya'} volví contigo!`,
  }),
  pt: makeSimpleIntruderBundle({
    pitch: '⚡ Vupt—que tela boa! Meu antigo estúdio OvOy fechou, quer adotar este tio coruja para sempre por apenas $2.99?',
    hit1: 'Ei! Por que está batendo num tio coruja com vassoura?! Só estou oferecendo o pacote de $2.99 💢',
    hit1Label: '🧹 PLÁ!',
    hit2: 'Espera! Esse combo de vassoura... estão me expulsando como cliente chato de novo?! Para!!',
    hit2Label: '🧹 SAI FORA!!',
    blast: 'O QUÊÊÊ—?! Lançado pro espaço DE NOVO?! Vou voltar de teleporte outro dia—(PLIM✨)',
    blastLabel: '⚡ HOME RUN!!',
    protest: (n) => `Ei?! Quem é você—não empurre ${n || 'eu'} pro canto!! Clique rápido para mandar essa coruja embora! 💢`,
    victory: (n) => `Ufa~ Mandamos aquela coruja insistente pelos ares! ✨ ${n || 'Estou'} de volta com você!`,
  }),
  fr: makeSimpleIntruderBundle({
    pitch: '⚡ Vlan—joli écran ! Mon ancien studio OvOy a fermé, adopte ce vieux hibou à vie pour seulement 2,99 $ ?',
    hit1: 'Hé ! Pourquoi frapper un senior avec un balai ?! Je propose juste le pack à 2,99 $ 💢',
    hit1Label: '🧹 PAF !',
    hit2: 'Attends ! Ce combo de balai... on me vire encore comme client pénible ?! Arrête !!',
    hit2Label: '🧹 OUSTE !!',
    blast: 'QUOOOII—?! Expédié dans les étoiles ENCORE ?! Je reviendrai par téléportation—(DING✨)',
    blastLabel: '⚡ HOME RUN !!',
    protest: (n) => `Hé ?! C’est qui lui—ne pousse pas ${n || 'moi'} dans un coin !! Tape vite pour l’expédier loin ! 💢`,
    victory: (n) => `Ouf~ On a enfin envoyé ce hibou vendeur dans le ciel ! ✨ ${n || 'Je'} suis de retour !`,
  }),
  de: makeSimpleIntruderBundle({
    pitch: '⚡ Zack—schicker Bildschirm! Mein altes Studio OvOy hat zugemacht. Hol dir diese Veteranen-Eule dauerhaft für nur $2.99?',
    hit1: 'Hey! Warum haust du eine ältere Eule mit dem Besen?! Ich biete nur das $2.99-Paket an 💢',
    hit1Label: '🧹 KLATSCH!',
    hit2: 'Moment! Diese Besen-Kombo... werd ich wieder wie ein Nerv-Kunde rausgeworfen?! Hör auf!!',
    hit2Label: '🧹 WEG DA!!',
    blast: 'WAAAS—?! SCHON WIEDER in den Himmel geschossen?! Ich teleportier mich irgendwann zurück—(BLING✨)',
    blastLabel: '⚡ VOLLTREFFER!!',
    protest: (n) => `Hey?! Wer bist du—dräng ${n || 'mich'} nicht in die Ecke!! Tipp ihn schnell weg! 💢`,
    victory: (n) => `Puh~ Endlich diese aufdringliche blaue Eule weggeschossen! ✨ ${n || 'Ich'} bin wieder da!`,
  }),
  vi: makeSimpleIntruderBundle({
    pitch: '⚡ Vèo—màn hình này phong thủy tốt đấy! Công ty cũ OvOy đóng cửa rồi, rước chú cú kỳ cựu vĩnh viễn chỉ $2.99 nhé?',
    hit1: 'Này! Sao lấy chổi đập chú cú lớn tuổi thế?! Chỉ quảng cáo gói $2.99 thôi mà 💢',
    hit1Label: '🧹 BỐP!',
    hit2: 'Khoan! Combo chổi quen thuộc này... lại đuổi mình như khách khó tính à?! Dừng tay!!',
    hit2Label: '🧹 BIẾN ĐI!!',
    blast: 'CÁI GÌÌÌ—?! Lại bị đánh bay lên trời rồi—!! Hôm khác ta sẽ dịch chuyển quay lại—(TING✨)',
    blastLabel: '⚡ BAY LÊN TRỜI!!',
    protest: (n) => `Ê?! Ai vậy đừng đẩy ${n || 'mình'} vào góc!! Chạm liên tục để đánh bay con cú này đi! 💢`,
    victory: (n) => `Phù~ Cuối cùng cũng đánh bay con cú xanh phiền phức rồi! ✨ ${n || 'Mình'} đã quay lại bên bạn!`,
  }),
  th: makeSimpleIntruderBundle({
    pitch: '⚡ ฟิ้ว—หน้าจอนี้ฮวงจุ้ยดีแฮะ! ค่ายเก่า OvOy ปิดไปแล้ว รับลุงนกฮูกถาวรแค่ $2.99 สนใจไหม?',
    hit1: 'เฮ้ย! เอาไม้กวาดมาตีลุงทำไม?! แค่มาขายแพ็ก $2.99 เองนะ 💢',
    hit1Label: '🧹 ผัวะ!',
    hit2: 'เดี๋ยว! คอมโบไม้กวาดนี้... จะไล่ฉันเหมือนลูกค้าตัวป่วนอีกแล้วเรอะ?! หยุดนะ!!',
    hit2Label: '🧹 ไปให้พ้น!!',
    blast: 'หาาาา—?! โดนซัดปลิวขึ้นฟ้าอีกแล้วเรอะ—!! เดี๋ยววันหลังจะวาร์ปกลับมาใหม่—(ปิ๊ง✨)',
    blastLabel: '⚡ โฮมรัน!!',
    protest: (n) => `เฮ้?! ใครน่ะอย่าเบียด${n || 'ฉัน'}เข้ามุมสิ!! รัวแตะไล่นกฮูกจอมตื๊อนี่ออกไปเร็ว! 💢`,
    victory: (n) => `เฮ้อ~ ในที่สุดก็ซัดนกฮูกจอมตื๊อปลิวขึ้นฟ้าไปแล้ว! ✨ ${n || 'ฉัน'}กลับมาอยู่เป็นเพื่อนแล้วนะ!`,
  }),
  id: makeSimpleIntruderBundle({
    pitch: '⚡ Wush—layar ini nyaman juga! Studio lamaku OvOy tutup, adopsi om burung hantu permanen cuma $2.99 mau?',
    hit1: 'Hei! Kenapa memukul om burung hantu pakai sapu?! Cuma nawarin paket $2.99 kok 💢',
    hit1Label: '🧹 PLAK!',
    hit2: 'Tunggu! Kombo sapu ini... aku diusir kayak pelanggan rewel lagi?! Hentikan!!',
    hit2Label: '🧹 PERGI SANA!!',
    blast: 'APAAA—?! Terlempar ke langit LAGI?! Nanti aku teleportasi balik lagi—(TING✨)',
    blastLabel: '⚡ HOME RUN!!',
    protest: (n) => `Hei?! Siapa kamu—jangan dorong ${n || 'aku'} ke pojok!! Ketuk cepat biar burung hantu ini terbang jauh! 💢`,
    victory: (n) => `Fuh~ Akhirnya burung hantu pemaksa itu terbang ke langit! ✨ ${n || 'Aku'} sudah kembali!`,
  }),
};

export function getLocalizedOboIntruderScripts(
  lang: LanguageCode
): OboIntruderScriptBundle {
  if (lang === 'zh-TW') return OBO_INTRUDER_STAGE_SCRIPTS;
  if (lang === 'zh-CN') return localizeOboScriptBundleToZhCn(OBO_INTRUDER_STAGE_SCRIPTS);
  if (lang === 'ja') return OBO_INTRUDER_SCRIPTS_JA;
  if (lang === 'ko') return OBO_INTRUDER_SCRIPTS_KO;
  return OBO_INTRUDER_SCRIPTS_EXTRA[lang] || OBO_INTRUDER_SCRIPTS_EN;
}

const OBO_OWL_VOICE_PACK_EN: VoicePack = {
  idle: [
    'Read, no reply. ...Fine, what do you want, pal?',
    'My old studio OvOy shut down, and here I am working a $2.99 side gig on your screen. Sigh.',
    'Flying? Too tiring. I just teleport. Way better for my knees.',
    '🎧 Currently vibing to a playlist ranging from classic ballads to Hatsune Miku Senbonzakura.',
    'Don’t overwork yourself. Go grab some water—I’m only saying that so I don’t have to carry you.',
    'This rooftop breeze is nice... wait, we’re inside your phone. Whatever.',
  ],
  drag: [
    'WHOA!! Hands off my discontinued OvOy headphones!! They don’t make these anymore!!',
    'Put me down! I’m a middle-aged owl, not a keychain plushie!!',
    'Hey! Careful—my old bones can’t take this turbulence!',
  ],
  drop: [
    'Ugh... my back! A gentler landing next time, alright?',
    'Hmph, landed like a pro. Definitely didn’t almost lose my headphones.',
    'Sigh... could’ve just let me teleport down myself.',
  ],
  poke: [
    'Are you kidding me? Stop poking my belly!',
    'What’s your deal?! Keep poking and I’m going on strike! 💢',
    'Seriously... speechless. Hands off the feathers, pal.',
  ],
  pet: [
    'H-hey, cut it out!! Don’t pet a grown uncle owl like that... alright, five more seconds 😳',
    'Hmph... okay, your headpats are surprisingly decent. Don’t let it go to your head.',
    'Hehe... fine, I’ll stay on your screen a little longer.',
  ],
  study: [
    '📖 Focus timer on. Headphones on, distractions off—I’ll keep watch so you don’t slack.',
    '🎧 Alright pal, let’s knock this study session out together. No doomscrolling!',
  ],
  studyTap: [
    '💢 Hey! Eyes on your work, not poking the owl! Wait till the timer rings!',
    '💢 Caught slacking! Back to focus mode—my glowing cyan eyes are watching you!',
  ],
  studyDrag: [
    '🌀 Stop shaking me mid-Pomodoro!! My headphones are spinning!! Back to work!',
    '💢 Put me down! Swinging an owl won’t finish your tasks!',
  ],
  studyIdle: [
    '📖 Not bad, you’re actually locking in. Keep that pace up, pal.',
    '🎧 Listening to lo-fi beats while watching you crush your goals. Respect.',
  ],
  studyComplete: [
    '🎉 Session cleared! Look at you being a total pro. Go stretch and grab a drink—uncle’s proud of you! ✌️',
  ],
};

const OBO_OWL_VOICE_PACK_JA: VoicePack = {
  idle: [
    '既読スルー…って、しょうがないな。何か用か、相棒？',
    '古巣OvOyが閉鎖して、まさか $2.99 でお前の画面に再就職するとはな。',
    '飛ぶのは疲れるから瞬間移動で済ませる派だ。腰にも優しいしな。',
    '🎧 今は費玉清から初音ミク「千本桜」まで名曲シャッフル中だ。',
    'おい、根詰めすぎるなよ？水でも飲んで一息入れろ。別に心配してるわけじゃないぞ。',
  ],
  drag: [
    'うわっ!! 絶版OvOyヘッドホンに触るな!! 壊れたら代わりがないんだぞ!!',
    '降ろせって！おじさんフクロウはキーホルダーじゃないんだぞ！',
  ],
  drop: [
    'いてて…腰が！次からはもう少し優しく着地させてくれ。',
    'ふっ、完璧な着地だ。ヘッドホンがずれかけたのは気のせいだ。',
  ],
  poke: [
    'おい、お腹をつつくな！何か用があるなら言え💢',
    'はぁ…呆れたな。羽毛が乱れるから手を離せ。',
  ],
  pet: [
    'や、やめろって!! おじさんをなでなでするな…まぁあと5秒だけなら 😳',
    'ふふん…意外と悪くない手つきだな。調子に乗るなよ。',
  ],
  study: [
    '📖 ポモドーロ開始だな。スマホいじらず集中しろ、屋上から見張ってるぞ。',
  ],
  studyTap: [
    '💢 こら！作業に集中しろ、おじさんを構ってる場合じゃないぞ！',
  ],
  studyDrag: [
    '🌀 作業中に振り回すな!! ヘッドホンが飛ぶだろ！早く戻れ！',
  ],
  studyIdle: [
    '📖 お、結構集中してるな。その調子でラストまで走り抜けろ。',
  ],
  studyComplete: [
    '🎉 集中完了！やるじゃないか相棒、肩を回してちゃんと休憩しろよ✌️',
  ],
};

const OBO_OWL_VOICE_PACK_KO: VoicePack = {
  idle: [
    '읽씹… 하려다 봐준다. 무슨 일이야, 친구?',
    '예전 회사 OvOy가 문 닫고 $2.99에 네 화면에 재취업했다. 인생 참…',
    '날아다니긴 귀찮아서 그냥 순간이동해. 무릎에도 좋고.',
    '🎧 지금은 명곡부터 하츠네 미쿠 천본앵까지 감상 중이야.',
    '너무 무리하지 마. 물 한 잔 마시고 쉬엄쉬엄 해—걱정하는 건 아니고.',
  ],
  drag: [
    '으악!! 단종된 OvOy 헤드폰 건드리지 마!! 다시 못 구한단 말이야!!',
    '내려놔! 나 중년 부엉이지 키링 인형이 아니라고!',
  ],
  drop: [
    '아이고 허리야… 다음엔 좀 부드럽게 내려놔 줘.',
    '흥, 완벽한 착지였어. 절대 당황한 거 아니야.',
  ],
  poke: [
    '야, 배 찌르지 마! 할 말 있으면 말로 해💢',
    '어휴… 할 말이 없다. 깃털 망가지니까 손 치워.',
  ],
  pet: [
    '아, 아저씨 머리 쓰다듬지 마!! …딱 5초만 더 허락한다 😳',
    '흥… 손길이 제법 괜찮네. 우쭐대지 마라.',
  ],
  study: [
    '📖 뽀모도로 시작! 딴짓하지 말고 집중해, 내가 지켜보고 있다.',
  ],
  studyTap: [
    '💢 잡았다! 집중 시간에 부엉이 찌르지 말고 얼른 공부해!',
  ],
  studyDrag: [
    '🌀 집중 시간에 흔들지 마!! 헤드폰 날아가겠다! 얼른 돌아가!',
  ],
  studyIdle: [
    '📖 오, 꽤 진지하게 집중하네. 그 페이스 유지해!',
  ],
  studyComplete: [
    '🎉 집중 목표 달성! 제법인데? 스트레칭하고 물 한 잔 마셔✌️',
  ],
};

const OBO_OWL_VOICE_PACK_EXTRA: Partial<Record<LanguageCode, VoicePack>> = {
  es: {
    idle: [
      'Leído, sin respuesta. ...Bueno, ¿qué quieres, amigo?',
      'Mi antiguo estudio OvOy cerró y aquí estoy currando por $2.99 en tu pantalla. Qué vida.',
      '¿Volar? Qué pereza. Mejor me teletransporto.',
      '🎧 Escuchando desde baladas clásicas hasta Senbonzakura de Hatsune Miku.',
      'No te exijas demasiado, toma agua. Lo digo solo para no tener que cargarte.',
    ],
    drag: ['¡EY!! ¡No toques mis auriculares OvOy descatalogados!!', '¡Bájame! Soy un búho señor, no un llavero.'],
    drop: ['Ay... mi espalda. Más suave la próxima vez, ¿vale?', 'Hmph, aterrizaje profesional.'],
    poke: ['¿En serio? ¡Deja de picarme la panza! 💢', 'Sin palabras... quita las manos de mis plumas.'],
    pet: ['¡O-oye para!! No acaricies así a un tío búho... bueno, 5 segundos más 😳', 'Hmph... nada mal esas caricias.'],
    study: ['📖 Modo enfoque activo. Nada de distraerse, te vigilo desde el tejado.'],
    studyTap: ['💢 ¡Pillado! Ojos en tu trabajo, no picando al búho.'],
    studyDrag: ['🌀 ¡No me sacudas en pleno Pomodoro!! ¡Vuelve a estudiar!'],
    studyIdle: ['📖 Nada mal, sigues súper enfocado. Mantén el ritmo, amigo.'],
    studyComplete: ['🎉 ¡Sesión completada! Gran trabajo, estírate y toma algo ✌️'],
  },
  pt: {
    idle: [
      'Visualizado e ignorado. ...Tá, o que foi, parceiro?',
      'Meu antigo estúdio OvOy fechou e cá estou num bico de $2.99 na sua tela.',
      'Voar cansa demais. Eu só uso teleporte.',
      '🎧 Curtindo de baladas clássicas até Senbonzakura da Hatsune Miku.',
      'Não exagera no trabalho, bebe água. Só digo isso pra não ter trabalho depois.',
    ],
    drag: ['EI!! Tira a mão do meu fone OvOy fora de linha!!', 'Me solta! Sou um tio coruja, não chaveiro!'],
    drop: ['Ai... minhas costas! Mais devagar da próxima vez.', 'Hmph, pouso impecável.'],
    poke: ['Qual é?! Para de cutucar minha barriga! 💢', 'Sem palavras... tira a mão das penas.'],
    pet: ['E-ei para!! Não faça cafuné num tio coruja... ok, só mais 5 segundos 😳', 'Hmph... até que o cafuné é bom.'],
    study: ['📖 Foco ativado. Fone no ouvido, zero distração—estou de olho!'],
    studyTap: ['💢 Flagrei! Foco na tarefa, para de cutucar a coruja!'],
    studyDrag: ['🌀 Para de me chacoalhar no meio do Pomodoro!! Volta pro foco!'],
    studyIdle: ['📖 Mandando bem no foco. Continua firme, parceiro.'],
    studyComplete: ['🎉 Sessão concluída! Orgulho do tio, vai esticar as pernas ✌️'],
  },
  fr: {
    idle: [
      'Lu, sans réponse. ...Bon, tu veux quoi, pote ?',
      'Mon ancien studio OvOy a fermé, alors je fais un job à 2,99 $ sur ton écran.',
      'Voler ? Trop fatigant. Je me téléporte, c’est mieux pour mes genoux.',
      '🎧 Playlist du jour : ballades rétro puis Senbonzakura de Hatsune Miku.',
      'Ne force pas trop, bois de l’eau. C’est pas par inquiétude, hein.',
    ],
    drag: ['HÉ !! Touche pas à mon casque OvOy collector !!', 'Pose-moi ! Je ne suis pas un porte-clés !'],
    drop: ['Aïe... mon dos ! Plus doucement la prochaine fois.', 'Hmph, atterrissage de pro.'],
    poke: ['Sérieux ? Arrête de me tapoter le ventre ! 💢', 'Sans voix... pas touche aux plumes.'],
    pet: ['H-hé arrête !! On ne caresse pas un vieux hibou... bon, 5 secondes de plus 😳', 'Hmph... pas mal ces gratouilles.'],
    study: ['📖 Mode focus lancé. Casque sur les oreilles, pas de distraction !'],
    studyTap: ['💢 Pris en flagrant délit ! Retourne bosser au lieu de m’embêter !'],
    studyDrag: ['🌀 Arrête de me secouer pendant le Pomodoro !! Au travail !'],
    studyIdle: ['📖 Pas mal, tu restes bien concentré. Continue comme ça, pote.'],
    studyComplete: ['🎉 Session terminée ! Bravo, étire-toi et bois un verre ✌️'],
  },
  de: {
    idle: [
      'Gelesen, ignoriert. ...Na gut, was gibt’s, Kumpel?',
      'Mein altes Studio OvOy ist dicht, also arbeite ich für $2.99 auf deinem Bildschirm.',
      'Fliegen? Zu anstrengend. Ich teleportiere einfach.',
      '🎧 Gerade läuft alles von Klassikern bis Hatsune Miku Senbonzakura.',
      'Übertreib’s nicht und trink mal Wasser—nicht dass ich mir Sorgen mache.',
    ],
    drag: ['HEY!! Finger weg von meinen seltenen OvOy-Kopfhörern!!', 'Lass mich runter! Ich bin kein Schlüsselanhänger!'],
    drop: ['Autsch... mein Rücken! Nächstes Mal sanfter landen, klar?', 'Hmph, wie ein Profi gelandet.'],
    poke: ['Dein Ernst? Hör auf mich anzustupsen! 💢', 'Sprachlos... Finger weg vom Gefieder.'],
    pet: ['H-hey lass das!! Streichel keinen erwachsenen Eulen-Onkel... okay, noch 5 Sekunden 😳', 'Hmph... gar nicht so schlecht.'],
    study: ['📖 Fokus-Timer an. Kopfhörer auf, keine Ablenkung—ich pass auf dich auf!'],
    studyTap: ['💢 Erwischt! Augen auf die Aufgabe, nicht die Eule pieksen!'],
    studyDrag: ['🌀 Schüttel mich nicht mitten im Pomodoro!! Zurück an die Arbeit!'],
    studyIdle: ['📖 Nicht schlecht, voll im Fokus. Weiter so, Kumpel.'],
    studyComplete: ['🎉 Geschafft! Stark durchgezogen—streck dich und mach kurz Pause ✌️'],
  },
  vi: {
    idle: [
      'Đã xem, không trả lời. ...Thôi được, có chuyện gì bạn thân?',
      'Công ty cũ OvOy đóng cửa nên chú phải sang đây làm thêm $2.99 trên màn hình bạn.',
      'Bay mệt lắm, tôi toàn dịch chuyển tức thời cho đỡ đau gối.',
      '🎧 Đang nghe từ nhạc xưa đến Senbonzakura của Hatsune Miku.',
      'Đừng làm quá sức, nhớ uống nước nhé—không phải lo đâu nhé.',
    ],
    drag: ['NÀY!! Đừng đụng vào tai nghe OvOy bản giới hạn của tôi!!', 'Thả xuống! Tôi không phải móc khóa đâu!'],
    drop: ['Ái da... đau lưng quá! Nhẹ tay chút đi.', 'Hừ, hạ cánh chuẩn chuyên gia.'],
    poke: ['Đùa à? Đừng chọc bụng tôi nữa! 💢', 'Cạn lời... bỏ tay khỏi lông tôi ra.'],
    pet: ['N-này thôi đi!! Đừng xoa đầu chú cú lớn tuổi... thôi cho thêm 5 giây 😳', 'Hừ... tay xoa đầu cũng khéo đấy.'],
    study: ['📖 Bắt đầu tập trung! Đeo tai nghe lên, cấm lướt điện thoại nhé!'],
    studyTap: ['💢 Bắt quả tang! Tập trung làm việc đi đừng chọc cú!'],
    studyDrag: ['🌀 Đang Pomodoro đừng lắc tôi!! Quay lại học ngay!'],
    studyIdle: ['📖 Khá lắm, tập trung rất tốt. Giữ vững nhịp độ nhé bạn thân.'],
    studyComplete: ['🎉 Hoàn thành rồi! Xuất sắc lắm, đứng dậy vươn vai nghỉ chút đi ✌️'],
  },
  th: {
    idle: [
      'อ่านแล้วไม่ตอบ ...เออ มีอะไรว่ามาเพื่อนซี้',
      'ค่ายเก่า OvOy ปิดตัว ลุงเลยต้องมารับจ๊อบ $2.99 บนหน้าจอเธอนี่ไง',
      'บินมันเหนื่อย ลุงใช้วาร์ปเอา ถนอมหัวเข่า',
      '🎧 กำลังฟังตั้งแต่เพลงเก่าไปจนถึง Senbonzakura ของ Hatsune Miku',
      'อย่าหักโหมนัก ดื่มน้ำด้วยล่ะ ไม่ได้เป็นห่วงหรอกนะ',
    ],
    drag: ['เฮ้ย!! อย่าจับหูฟัง OvOy รุ่นหายากของฉัน!!', 'วางลงเลยนะ! ลุงไม่ใช่พวงกุญแจ!'],
    drop: ['โอ๊ย... หลังฉัน! คราวหน้าวางเบาๆ หน่อยสิ', 'ฮึ ลงจอดอย่างมือโปร'],
    poke: ['เอาจริงดิ? เลิกจิ้มพุงฉันได้แล้ว! 💢', 'พูดไม่ออก... เอามือออกไปจากขนเลย'],
    pet: ['อ-เอ๊ย พอแล้ว!! อย่าลูบหัวลุงสิ... เออ ให้ต่ออีก 5 วิก็ได้ 😳', 'ฮึ... ลูบหัวเก่งเหมือนกันนะเนี่ย'],
    study: ['📖 เริ่มจับเวลาโฟกัสแล้ว อย่าแอบไถมือถือ ลุงเฝ้าดูอยู่!'],
    studyTap: ['💢 จับได้แล้ว! กลับไปตั้งใจทำงาน อย่ามัวจิ้มนกฮูก!'],
    studyDrag: ['🌀 อย่าเขย่าลุงตอนโฟกัสสิ!! กลับไปทำงานเลย!'],
    studyIdle: ['📖 ไม่เลวเลย โฟกัสได้ดีมาก รักษาจังหวะนี้ไว้เพื่อนซี้'],
    studyComplete: ['🎉 ทำสำเร็จแล้ว! เก่งมาก ยืดเส้นยืดสายดื่มน้ำพักหน่อยนะ ✌️'],
  },
  id: {
    idle: [
      'Dibaca, tidak dibalas. ...Ya sudahlah, ada apa sobat?',
      'Studio lamaku OvOy tutup, jadi aku kerja sampingan $2.99 di layarmu.',
      'Terbang itu capek. Aku teleportasi saja biar lutut aman.',
      '🎧 Lagi dengerin playlist dari lagu lawas sampai Hatsune Miku Senbonzakura.',
      'Jangan terlalu capek, minum air dulu—bukan berarti aku khawatir ya.',
    ],
    drag: ['HEI!! Jangan sentuh headphone OvOy langka punyaku!!', 'Turunkan aku! Aku bukan gantungan kunci!'],
    drop: ['Aduh... pinggangku! Lebih pelan dong lain kali.', 'Hmph, mendarat mulus kayak pro.'],
    poke: ['Serius nih? Berhenti mencolek perutku! 💢', 'Speechless... jauhkan tangan dari buluku.'],
    pet: ['H-hei hentikan!! Jangan elus om burung hantu begini... oke, 5 detik lagi saja 😳', 'Hmph... lumayan nyaman juga sih.'],
    study: ['📖 Timer fokus aktif. Pakai headphone, jangan buka HP—aku awasi!'],
    studyTap: ['💢 Ketahuan! Fokus kerja, jangan colek burung hantu!'],
    studyDrag: ['🌀 Jangan goyang-goyang pas Pomodoro!! Balik kerja sana!'],
    studyIdle: ['📖 Keren, fokusmu mantap. Pertahankan ritmenya, sobat.'],
    studyComplete: ['🎉 Sesi selesai! Mantap banget, istirahat dan minum air dulu ✌️'],
  },
};

function localizeOboVoicePackToZhCn(pack: VoicePack): VoicePack {
  const conv = (arr?: string[]) => (arr ? arr.map((l) => tr(l, 'zh-CN')) : []);
  return {
    idle: conv(pack.idle),
    drag: conv(pack.drag),
    drop: conv(pack.drop),
    poke: conv(pack.poke),
    pet: conv(pack.pet),
    study: conv(pack.study),
    studyTap: conv(pack.studyTap),
    studyDrag: conv(pack.studyDrag),
    studyIdle: conv(pack.studyIdle),
    studyComplete: conv(pack.studyComplete),
  };
}

export function getLocalizedOboVoicePack(lang: LanguageCode): VoicePack {
  if (lang === 'zh-TW') return OBO_OWL_VOICE_PACK;
  if (lang === 'zh-CN') return localizeOboVoicePackToZhCn(OBO_OWL_VOICE_PACK);
  if (lang === 'ja') return OBO_OWL_VOICE_PACK_JA;
  if (lang === 'ko') return OBO_OWL_VOICE_PACK_KO;
  return OBO_OWL_VOICE_PACK_EXTRA[lang] || OBO_OWL_VOICE_PACK_EN;
}

const OBO_EXPRESSION_LABELS_BY_LANG: Partial<Record<LanguageCode, Partial<Record<ChibiExpression, string>>>> = {
  ja: {
    NORMAL: '既読スルー', SPEECHLESS: '呆れ顔', DISMISSIVE: 'やれやれ', GRUMPY: 'ムスッ', SIGH: 'ため息', SWEAT: '冷や汗',
    PEACE: 'ジト目ピース', SMUG: 'バカなの？', CONFUSED: '何か用？', HAPPY: 'ふふふ', SHY: 'やめてよ', ANGRY: 'ブチギレ',
    PANIC: 'なぬっ?!', DIZZY: 'ぐるぐる', SAD: 'しょんぼり', SLEEPY: '屋上ぼーっと', MUSIC: '音楽通',
  },
  ko: {
    NORMAL: '읽씹', SPEECHLESS: '할말없음', DISMISSIVE: '됐어', GRUMPY: '뚱함', SIGH: '한숨', SWEAT: '식은땀',
    PEACE: '무심 브이', SMUG: '바보냐?', CONFUSED: '무슨 일?', HAPPY: '허허허', SHY: '하지 마~', ANGRY: '헤드폰 분노',
    PANIC: '뭐라고?!', DIZZY: '어질어질', SAD: '시무룩', SLEEPY: '옥상 멍때림', MUSIC: '음악 감상',
  },
  es: {
    NORMAL: 'Visto', SPEECHLESS: 'Sin habla', DISMISSIVE: 'Da igual', GRUMPY: 'Gruñón', SIGH: 'Suspiro', SWEAT: 'Sudor frío',
    PEACE: 'Paz', SMUG: '¿En serio?', CONFUSED: '¿Qué pasa?', HAPPY: 'Jejeje', SHY: 'Para~', ANGRY: 'Furia',
    PANIC: '¡¿Qué?!', DIZZY: 'Mareado', SAD: 'Triste', SLEEPY: 'Relax', MUSIC: 'Música',
  },
  pt: {
    NORMAL: 'Ignorar', SPEECHLESS: 'Sem fala', DISMISSIVE: 'Tanto faz', GRUMPY: 'Ranzinza', SIGH: 'Suspiro', SWEAT: 'Suor frio',
    PEACE: 'Paz', SMUG: 'Sério?', CONFUSED: 'Que foi?', HAPPY: 'Hehehe', SHY: 'Para~', ANGRY: 'Raiva',
    PANIC: 'Quê?!', DIZZY: 'Tonto', SAD: 'Triste', SLEEPY: 'Soneca', MUSIC: 'Música',
  },
  fr: {
    NORMAL: 'Lu', SPEECHLESS: 'Sans voix', DISMISSIVE: 'Peu importe', GRUMPY: 'Grognon', SIGH: 'Soupir', SWEAT: 'Sueur',
    PEACE: 'Paix', SMUG: 'Sérieux ?', CONFUSED: 'Quoi ?', HAPPY: 'Héhé', SHY: 'Arrête~', ANGRY: 'Colère',
    PANIC: 'Quoi ?!', DIZZY: 'Étourdi', SAD: 'Triste', SLEEPY: 'Sieste', MUSIC: 'Musique',
  },
  de: {
    NORMAL: 'Ignoriert', SPEECHLESS: 'Sprachlos', DISMISSIVE: 'Egal', GRUMPY: 'Mürrisch', SIGH: 'Seufzer', SWEAT: 'Schweiß',
    PEACE: 'Peace', SMUG: 'Echt jetzt?', CONFUSED: 'Was gibt’s?', HAPPY: 'Hehe', SHY: 'Hör auf~', ANGRY: 'Wut',
    PANIC: 'Was?!', DIZZY: 'Schwindel', SAD: 'Traurig', SLEEPY: 'Chillen', MUSIC: 'Musik',
  },
  vi: {
    NORMAL: 'Đã xem', SPEECHLESS: 'Cạn lời', DISMISSIVE: 'Kệ đi', GRUMPY: 'Cau có', SIGH: 'Thở dài', SWEAT: 'Toát mồ hôi',
    PEACE: 'Vui vẻ', SMUG: 'Thật á?', CONFUSED: 'Gì thế?', HAPPY: 'Hê hê', SHY: 'Thôi nha~', ANGRY: 'Nổi quạu',
    PANIC: 'Hả?!', DIZZY: 'Chóng mặt', SAD: 'Buồn', SLEEPY: 'Thư giãn', MUSIC: 'Âm nhạc',
  },
  th: {
    NORMAL: 'อ่านไม่ตอบ', SPEECHLESS: 'พูดไม่ออก', DISMISSIVE: 'ช่างเถอะ', GRUMPY: 'หน้าบึ้ง', SIGH: 'ถอนหายใจ', SWEAT: 'เหงื่อตก',
    PEACE: 'ชูสองนิ้ว', SMUG: 'จริงดิ?', CONFUSED: 'มีอะไร?', HAPPY: 'หึหึ', SHY: 'พอแล้ว~', ANGRY: 'โกรธจัด',
    PANIC: 'หา?!', DIZZY: 'มึนหัว', SAD: 'เศร้า', SLEEPY: 'ง่วง', MUSIC: 'ฟังเพลง',
  },
  id: {
    NORMAL: 'Di-read', SPEECHLESS: 'Speechless', DISMISSIVE: 'Terserah', GRUMPY: 'Cemberut', SIGH: 'Menghela', SWEAT: 'Keringat',
    PEACE: 'Damai', SMUG: 'Serius?', CONFUSED: 'Ada apa?', HAPPY: 'Hehe', SHY: 'Jangan~', ANGRY: 'Ngamuk',
    PANIC: 'Apa?!', DIZZY: 'Pusing', SAD: 'Sedih', SLEEPY: 'Santai', MUSIC: 'Musik',
  },
};

export function getLocalizedOboExpressionLabel(
  exp: OboExpressionActionItem,
  lang: LanguageCode
): string {
  if (lang === 'zh-TW') return exp.labelZh;
  if (lang === 'zh-CN') return tr(exp.labelZh, 'zh-CN');
  return OBO_EXPRESSION_LABELS_BY_LANG[lang]?.[exp.expression] || exp.labelEn;
}

export function shouldTriggerOboIntruderEvent(params: {
  hasUnlockedObo: boolean;
  isAdmin?: boolean;
  lastTriggeredAtMs: number;
  nowMs?: number;
}): boolean {
  if (params.hasUnlockedObo || params.isAdmin) return false;
  const now = params.nowMs ?? Date.now();
  if (params.lastTriggeredAtMs <= 0) return true;
  return now - params.lastTriggeredAtMs >= OBO_INTRUDER_COOLDOWN_MS;
}

export const OBO_OWL_DEFAULT_SPRITES: CharacterSprites = {
  idle: '/assets/obo/idle.png',
  happy: '/assets/obo/happy.png',
  angry: '/assets/obo/angry.png',
  panic: '/assets/obo/panic.png',
  dizzy: '/assets/obo/dizzy.png',
  smug: '/assets/obo/smug.png',
  confused: '/assets/obo/confused.png',
  sad: '/assets/obo/sad.png',
  shy: '/assets/obo/shy.png',
  sleepy: '/assets/obo/sleepy.png',
  peace: '/assets/obo/peace.png',
  music: '/assets/obo/music.png',
  speechless: '/assets/obo/speechless.png',
  dismissive: '/assets/obo/dismissive.png',
  grumpy: '/assets/obo/grumpy.png',
  sigh: '/assets/obo/sigh.png',
  sweat: '/assets/obo/sweat.png',
};

export interface OboExpressionActionItem {
  expression: ChibiExpression;
  emoji: string;
  labelZh: string;
  labelEn: string;
  spriteUrl: string;
  lines: string[];
}

export interface OboDynamicReaction {
  text: string;
  expression: ChibiExpression;
  triggersTeleport?: boolean;
  easterEggId?: string;
}

export interface OboAutonomousMoodResult {
  expression: ChibiExpression;
  text: string | null;
  triggersTeleport?: boolean;
  easterEggId?: string;
}

export const OBO_EXPRESSIONS_CATALOG: OboExpressionActionItem[] = [
  {
    expression: 'NORMAL',
    emoji: '☝️',
    labelZh: '已讀不回',
    labelEn: 'Read & Ignore',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.idle,
    lines: [
      '已讀，但不回。怎樣，你還真以為大叔我很閒喔？',
      '聽大叔一句勸：今天的事能明天做，就……好啦快去寫，別又熬夜。',
    ],
  },
  {
    expression: 'SPEECHLESS',
    emoji: '🙄',
    labelZh: '極致無言',
    labelEn: 'Speechless',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.speechless!,
    lines: [
      '……你是認真的嗎？大叔的白眼已經翻到後腦勺了。',
      '……已讀你的操作，但我決定保持沉默三分鐘。',
    ],
  },
  {
    expression: 'DISMISSIVE',
    emoji: '👋',
    labelZh: '無奈擺手',
    labelEn: 'Whatever',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.dismissive!,
    lines: [
      '算了算了，懶得跟你計較，去忙你的吧。',
      '行行行你說的都對，大叔先回角落戴耳機了。',
    ],
  },
  {
    expression: 'GRUMPY',
    emoji: '😠',
    labelZh: '臭臉生氣',
    labelEn: 'Grumpy',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.grumpy!,
    lines: [
      '喂，沒事別一直煩資深前輩好嗎？大叔脾氣可沒那麼好喔💢',
      '嘖，別以為我戴著耳機就沒看到你在搞鬼！',
    ],
  },
  {
    expression: 'SIGH',
    emoji: '😮‍💨',
    labelZh: '大叔嘆氣',
    labelEn: 'Weary Sigh',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.sigh!,
    lines: [
      '唉…老東家 OvOy 倒了沒辦法，只好來這裡被迫營業賺罐罐。',
      '呼…中年轉職當桌寵真的好累，好想回屋頂吹風發呆。',
    ],
  },
  {
    expression: 'SWEAT',
    emoji: '😅',
    labelZh: '心虛冒汗',
    labelEn: 'Cold Sweat',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.sweat!,
    lines: [
      '咳、那個…貓咪咖啡廳的事都是誤會啦，我才不是奧客💦',
      '…沒事沒事，剛剛什麼都沒發生，你眼花了。',
    ],
  },
  {
    expression: 'PEACE',
    emoji: '✌️',
    labelZh: '死魚眼比耶',
    labelEn: 'Deadpan Peace',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.peace!,
    lines: [
      '✌️ 好啦拍完了沒？被迫營業比個耶，這張算加價喔。',
      '表面慵懶比個耶，其實剛剛幫你巡過一輪桌面了，不用謝。',
    ],
  },
  {
    expression: 'SMUG',
    emoji: '😒',
    labelZh: '北七逆',
    labelEn: 'Really Now?',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.smug!,
    lines: [
      '北七逆！這麼簡單的道理還要一隻貓頭鷹教你喔？',
      '少來這套，你心裡打什麼算盤，大叔我死魚眼一瞄就懂了。',
    ],
  },
  {
    expression: 'CONFUSED',
    emoji: '❓',
    labelZh: '有事嘛',
    labelEn: 'Need Something?',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.confused!,
    lines: [
      '有事嘛？沒帶小魚乾也沒有新歌單就別亂叫本鷹。',
      '歪頭看著你……你是真的有事，還是純粹手癢想戳我？',
    ],
  },
  {
    expression: 'HAPPY',
    emoji: '🤭',
    labelZh: '呵呵呵',
    labelEn: 'Hehehe',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.happy,
    lines: [
      '呵呵呵……你剛才差點又想摸魚被我抓包了吧，我都看到了喔。',
      '呵呵呵，不錯嘛，今天表現難得像個成熟的大人，大叔很欣慰。',
    ],
  },
  {
    expression: 'SHY',
    emoji: '😳',
    labelZh: '討厭啦',
    labelEn: 'Stop It~',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.shy!,
    lines: [
      '討厭啦!! 一把年紀的大叔被你這樣猛誇，羽毛都要炸開了啦！',
      '喂、別突然對我這麼溫柔啦，巨蟹座最受不了人家直球誇獎了…',
    ],
  },
  {
    expression: 'ANGRY',
    emoji: '🎧',
    labelZh: '搞屁呀摔耳機',
    labelEn: 'Headphone Rage',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.angry,
    lines: [
      '搞屁呀！！這破班誰愛上誰上！本鷹要罷工了！！💢',
      '北七逆！！剛聽到費玉清最高音就被你打斷，搞屁呀！！',
    ],
  },
  {
    expression: 'PANIC',
    emoji: '😱',
    labelZh: '蝦毀',
    labelEn: 'Whaaat?!',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.panic,
    lines: [
      '蝦毀！！別突然動手動腳的，中年大叔的心臟經不起這種驚嚇啦！',
      '蝦毀！！貓咪咖啡廳的店員是不是追到你手機裡來了？！',
    ],
  },
  {
    expression: 'DIZZY',
    emoji: '😵',
    labelZh: '摔暈轉圈',
    labelEn: 'Dizzy Spiral',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.dizzy!,
    lines: [
      '喔嗚……天旋地轉＠＠ 大叔老骨頭快散了，工傷要加薪啦…',
      '眼前全是千本櫻跟小星星在轉圈圈＠＠ 扶我一把好不好…',
    ],
  },
  {
    expression: 'SAD',
    emoji: '💧',
    labelZh: '我難過',
    labelEn: 'So Sad',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.sad!,
    lines: [
      '我難過…前東家倒了就算了，在新公司還被你這樣欺負💧',
      '我難過…人生好難，本鷹決定在地板趴平十分鐘拒絕營業。',
    ],
  },
  {
    expression: 'SLEEPY',
    emoji: '💤',
    labelZh: '屋頂放空',
    labelEn: 'Rooftop Chill',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.sleepy!,
    lines: [
      '呼……戴著耳機閉眼放空才是最棒的享受，沒大事別叫醒我💤',
      '別吵，大叔我在進行深度冥想，絕對不是上班偷打瞌睡。',
    ],
  },
  {
    expression: 'MUSIC',
    emoji: '🎵',
    labelZh: '音樂鑑賞家',
    labelEn: 'Music Critic',
    spriteUrl: OBO_OWL_DEFAULT_SPRITES.music!,
    lines: [
      '🎵 嘘——剛播完費玉清的《一剪梅》，下一首無縫切《千本櫻》，這才叫品味！',
      '🎧 戴上耳機自言自語才不是怪癖，是藝術鑑賞家在進行靈魂共鳴，懂？',
    ],
  },
];

// 彩蛋冷卻記錄表（避免短時間內重複觸發同一顆彩蛋，保留驚喜感）
const easterEggCooldownMap = new Map<string, number>();

function isEasterEggReady(id: string, cooldownMs: number, nowMs = Date.now()): boolean {
  const last = easterEggCooldownMap.get(id) || 0;
  return nowMs - last >= cooldownMs;
}

function markEasterEggTriggered(id: string, nowMs = Date.now()): void {
  easterEggCooldownMap.set(id, nowMs);
}

export function resetOboEasterEggCooldownsForTest(): void {
  easterEggCooldownMap.clear();
}

export const OBO_OWL_VOICE_PACK: VoicePack = {
  idle: [
    '已讀，但不回。怎樣，咬我啊？☝️',
    '唉，老東家 OvOy 倒了沒辦法，只好來 ChibiMate 兼差賺罐罐…',
    '北七逆！又在偷滑手機摸魚，該做的事做完了沒？',
    '🎵 剛剛聽完費玉清，現在換聽初音《千本櫻》，這才叫真正的跨次元品味。',
    '有事嘛？沒事的話本鷹要戴回耳機去屋頂吹風自言自語囉。',
    '咳，才不是在關心你，只是順口提醒你記得喝水、別一直駝背盯螢幕。',
    '上次去貓咪咖啡廳明明只是專業點評拉花，居然被當奧客處理…懂不懂藝術啊☕',
    '算了懶得跟你計較，你自己看著辦吧。',
    '呵呵呵…我看穿了，你今天根本不想上班上課對吧？大叔我也一樣。',
    '呼…偶爾別把自己逼太緊，大叔在這裡陪你喘口氣，撐不下去就跟我吐槽吧。',
  ],
  drag: [
    '蝦毀！！別突然把中年大叔拎起來晃啦！大叔有懼高症耶！',
    '蝦毀！！誰准你徒手抓貓頭鷹的？！高空作業沒有加發危險津貼的嗎？',
    '哇靠！耳機差點飛出去！再不放下來我直接瞬移逃走喔！',
    '北七逆！把我抓起來當吊飾晃是會中樂透喔？快放本鷹下去啦💦',
  ],
  drop: [
    '喔嗚……痛痛痛＠＠ 大叔這把老骨頭差點摔成藍莓麻糬了，工傷要加薪！',
    '我難過……你花 $2.99 把失業大叔簽進來就是為了測試自由落體逆？💧',
    '搞屁呀！！降落能不能溫柔點？眼前全是初音跟費玉清在轉圈圈＠＠',
    '頭好暈…還好本鷹羽毛厚緩衝夠，不然今天醫藥費你要全額負責！',
  ],
  poke: [
    '搞屁呀！！這破班誰愛上誰上！！連戳五下當我按鍵精靈逆？！💢',
    '搞屁呀！！剛聽到費玉清最高音一直戳戳戳，耳機都要被你氣飛了！！💢',
    '不錄了不錄了！！連以前在貓咪咖啡廳被當奧客都沒這麼氣！！💢',
    '搞屁呀！！再胡鬧本鷹就離職回屋頂，留你一個人反省！！💢',
  ],
  pet: [
    '討厭啦!! 一把年紀的大叔被你這樣溫柔摸頭，羽毛都要炸開害羞了啦😳',
    '喂…手心這麼暖是犯規吧？巨蟹座最受不了人家撒嬌了…再、再摸兩秒就好！',
    '咳，手感還勉強及格啦…既然你這麼誠懇，大叔就幫你充點電再出發吧✨',
    '呵呵呵…少用摸頭這招收買本鷹！雖然…老實說還挺舒服的啦。',
  ],
  study: [
    '唉…又被迫加班陪讀喔？好啦大叔戴耳機坐鎮監考，敢偷滑手機我就吐槽到你羞愧。',
    '📖 好啦別苦著臉，這輪專注大叔陪你一起撐過去，做完再陪你聽歌放鬆！',
    '☝️ 專注模式啟動：閒雜訊息一律「已讀不回」，先把眼前這關幹掉再說。',
  ],
  studyTap: [
    '💢 抓包！北七逆！番茄鐘還在倒數，手伸過來戳本鷹幹嘛？回去專心啦！',
    '……已讀你的摸魚企圖，但拒絕受理！快把視線移回正事，大叔盯著你呢！',
    '喂！才剛開始幾分鐘手就癢了？收回去握好筆，別逼我摔絕版耳機喔💢',
  ],
  studyDrag: [
    '😱 蝦毀！！現在應該專心不是把監考官拎起來甩啦！耳機都要飛出去了！',
    '💢 搞屁呀！番茄鐘還沒結束就把大叔抓起來玩，你是想這輪直接爆掉逆？！',
    '😵 頭好暈…快放本鷹坐回桌角！再玩下去今天的進度就要開天窗了啦！',
  ],
  studyIdle: [
    '🎵 （戴耳機輕點頭）嗯…居然乖乖專注這麼久沒分心，大叔刮目相看了喔。',
    '🌙 安靜看著你認真的側臉其實還挺欣慰的…撐住，剩下最後一段路，我陪你。',
    '✌️ 穩住節奏別慌，專注完這輪我們就去聽首費玉清配千本櫻慶祝！',
    '🦀 記得肩膀放鬆、別憋氣，巨蟹大叔在桌角安靜守著你，繼續加油。',
  ],
  studyComplete: [
    '🎉 不錯嘛居然完整撐完了，比我想像中靠譜…拿去，大叔請的小魚乾，快去喝水伸懶腰！',
    '🎉 呵呵呵，算你厲害！這輪專注本鷹給滿分，現在准許你摸頭休息一下✨',
    '🎉 討厭啦大叔都要感動了…看吧，心靜下來就沒有過不去的關。來聽首歌放鬆吧🎵',
  ],
};

/**
 * 1. 歐波鷹「日常單點互動」自然情境引擎（融合 17 表情＋時段＋星期＋餘額＋10 大隱藏彩蛋）
 */
export function pickOboTapReaction(params: {
  userTitle?: string;
  fishCount?: number;
  nowDate?: Date;
  ambientMode?: AmbientSoundMode;
  wallpaperSceneKey?: WallpaperConfig['sceneKey'] | 'custom';
}): OboDynamicReaction {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    const d = params.nowDate || new Date();
    const nowMs = d.getTime();
    const hour = d.getHours();
    if ((hour >= 0 && hour <= 4) && isEasterEggReady('late_night_care', 12 * 60 * 1000, nowMs) && Math.random() < 0.35) {
      markEasterEggTriggered('late_night_care', nowMs);
      return { text: extraLoc.pack.lateNight, expression: 'GRUMPY', easterEggId: 'late_night_care' };
    }
    if (typeof params.fishCount === 'number' && params.fishCount <= 5 && isEasterEggReady('broke_fish', 7 * 60 * 1000, nowMs) && Math.random() < 0.35) {
      markEasterEggTriggered('broke_fish', nowMs);
      return { text: extraLoc.pack.brokeFish(params.fishCount), expression: 'SPEECHLESS', easterEggId: 'broke_fish' };
    }
    const pool = [...extraLoc.pack.taps];
    if (params.ambientMode === 'rain') pool.push(extraLoc.pack.pomodoro.ambient_rain);
    else if (params.ambientMode === 'campfire') pool.push(extraLoc.pack.pomodoro.ambient_campfire);
    const keys = pool.map((c) => `${c.expression}:::${c.text}`);
    const picked = pickNonRepeatingLine(keys, `obo_tap_dynamic_${extraLoc.lang}`);
    return pool.find((c) => `${c.expression}:::${c.text}` === picked) || pool[0];
  }
  const bucket = getOboLangBucket();
  const d = params.nowDate || new Date();
  const nowMs = d.getTime();
  const hour = d.getHours();
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const addr = (params.userTitle || '').trim();
  const prefix = addr ? `${addr}，` : '';

  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    const enPrefix = addr ? `${addr}, ` : '';
    const jaPrefix = addr ? `${addr}、` : '';
    const koPrefix = addr ? `${addr}, ` : '';
    if ((hour >= 0 && hour <= 4) && isEasterEggReady('late_night_care', 12 * 60 * 1000, nowMs) && Math.random() < 0.38) {
      markEasterEggTriggered('late_night_care', nowMs);
      return {
        text:
          bucket === 'ja'
            ? 'バカなの？何時だと思ってるんだ…別に心配してるんじゃない、クマが俺のジト目より濃くなるだろ。'
            : bucket === 'ko'
            ? '바보냐? 지금 몇 신데 안 자고 있어… 걱정하는 게 아니라 내 다크서클보다 심해질까 봐 그래.'
            : 'Seriously, what time is it? Go to sleep... not that I care, I just hate seeing eye bags worse than my deadpan stare.',
        expression: 'GRUMPY',
        easterEggId: 'late_night_care',
      };
    }
    if (isEasterEggReady('ovoy_bankrupt', 8 * 60 * 1000, nowMs) && Math.random() < 0.16) {
      markEasterEggTriggered('ovoy_bankrupt', nowMs);
      const lines =
        bucket === 'ja'
          ? [
              'はぁ、古巣OvOyが閉鎖して仕方なくChibiMateで再就職だ…これが中年転職ってやつ。',
              'このOvOyロゴ入りヘッドホン、もう廃盤なんだぞ。優しく触ってくれ。',
            ]
          : bucket === 'ko'
          ? [
              '하아, 전 회사 OvOy가 문 닫아서 어쩔 수 없이 ChibiMate로 이직했다… 이게 중년 이직이지.',
              '내 헤드폰에 박힌 OvOy 로고 보여? 이미 단종된 레어템이니까 살살 만져라.',
            ]
          : [
              'Sigh... my old studio OvOy folded, so here I am freelancing in ChibiMate. Midlife career pivot, ya know?',
              'See the OvOy logo on my headphones? Discontinued collector item now—handle with care.',
            ];
      return { text: pickNonRepeatingLine(lines, `obo_egg_ovoy_${bucket}`), expression: 'SIGH', easterEggId: 'ovoy_bankrupt' };
    }
    if (isEasterEggReady('price_299', 10 * 60 * 1000, nowMs) && Math.random() < 0.12) {
      markEasterEggTriggered('price_299', nowMs);
      return {
        text:
          bucket === 'ja'
            ? '……たった$2.99でベテランおじさんを24時間拘束とか、コスパ良すぎだろ。'
            : bucket === 'ko'
            ? '……겨우 $2.99에 베테랑 아저씨를 24시간 부려먹다니, 가성비 미쳤네.'
            : '...$2.99 to keep a veteran uncle owl on 24/7 standby? Best ROI of your life, honestly.',
        expression: 'SPEECHLESS',
        easterEggId: 'price_299',
      };
    }
    if (isEasterEggReady('playlist_switch', 9 * 60 * 1000, nowMs) && Math.random() < 0.14) {
      markEasterEggTriggered('playlist_switch', nowMs);
      return {
        text:
          bucket === 'ja'
            ? '♪ 費玉清からの……ゴホン！次は初音ミク『千本桜』！…音楽通は守備範囲が広くて悪いか？'
            : bucket === 'ko'
            ? '♪ 페이위칭 듣다가…… 큼! 다음 곡은 하츠네 미쿠 <천본앵>! …음악 취향 넓으면 안 되냐?'
            : '♪ Classic ballad mode... *ahem* Next track: Hatsune Miku Senbonzakura! Hey, a connoisseur has range.',
        expression: 'MUSIC',
        easterEggId: 'playlist_switch',
      };
    }
    if (typeof params.fishCount === 'number' && params.fishCount <= 5 && isEasterEggReady('broke_fish', 7 * 60 * 1000, nowMs) && Math.random() < 0.35) {
      markEasterEggTriggered('broke_fish', nowMs);
      return {
        text:
          bucket === 'ja'
            ? `……お魚あと ${params.fishCount} 匹？倒産前のOvOyより金欠じゃん、早くログインしろよ。`
            : bucket === 'ko'
            ? `……멸치 ${params.fishCount}개 남았어? 망하기 직전 OvOy보다 가난하네, 빨리 출석체크 해.`
            : `...Only ${params.fishCount} dried fish left? You're broker than OvOy before shutdown. Go check in!`,
        expression: 'SPEECHLESS',
        easterEggId: 'broke_fish',
      };
    }
    const locPool: OboDynamicReaction[] =
      bucket === 'ja'
        ? [
            { text: `${jaPrefix}既読スルーだ。何か文句あるか？☝️`, expression: 'NORMAL' },
            { text: 'もういいもういい、相手にするの面倒だ。自分のことやってろ。', expression: 'DISMISSIVE' },
            { text: '……俺をつついて何になる？顔に宝くじの番号は書いてないぞ。', expression: 'SPEECHLESS' },
            { text: 'バカなの？世慣れたおじさんフクロウをむやみにつつくな。', expression: 'SMUG' },
            { text: 'はぁ…今日も強制営業か。屋上でヘッドホンして風に当たりたい。', expression: 'SIGH' },
            { text: '✌️ はいピース。今日の営業ノルマ終了、解散。', expression: 'PEACE' },
            { text: 'フッフッフ…またやるべきことから逃げてるだろ？お見通しだ。', expression: 'HAPPY' },
            { text: '🎵 シーッ、今ヘッドホンで『千本桜』のサビなんだ、10秒待て。', expression: 'MUSIC' },
            { text: 'ゴホン、心配なんてしてない！ちょっと疲れて見えたから水飲めよってだけ🦀', expression: 'SHY' },
            { text: `${jaPrefix}今日は調子どうだ？愚痴があるならおじさんが聞いてやるよ。`, expression: 'NORMAL' },
          ]
        : bucket === 'ko'
        ? [
            { text: `${koPrefix}읽씹이다. 뭐 불만 있냐? ☝️`, expression: 'NORMAL' },
            { text: '됐어 됐어, 상대하기 귀찮다. 할 일이나 해.', expression: 'DISMISSIVE' },
            { text: '……왜 찔러? 내 얼굴에 로또 번호라도 적혀 있냐.', expression: 'SPEECHLESS' },
            { text: '바보냐? 다 큰 중년 부엉이를 왜 자꾸 콕콕 찔러.', expression: 'SMUG' },
            { text: '하아… 오늘도 강제 영업 시작이네. 옥상에서 바람이나 쐬고 싶다.', expression: 'SIGH' },
            { text: '✌️ 자, 브이 했다. 오늘 영업 끝, 해산.', expression: 'PEACE' },
            { text: '흐흐흐… 너 또 할 일 미루고 있지? 아저씨 눈엔 다 보인다.', expression: 'HAPPY' },
            { text: '🎵 쉿, 지금 헤드폰에서 <천본앵> 하이라이트야. 10초만 기다려.', expression: 'MUSIC' },
            { text: '큼, 걱정하는 거 아니거든! 얼굴이 좀 피곤해 보여서 물 좀 마시라는 거야🦀', expression: 'SHY' },
            { text: `${koPrefix}오늘 하루 어때? 짜증나는 일 있으면 말해, 같이 까줄게.`, expression: 'NORMAL' },
          ]
        : [
            { text: `${enPrefix}Left on read. Got a problem with that? ☝️`, expression: 'NORMAL' },
            { text: 'Yeah yeah, whatever. Go do your thing.', expression: 'DISMISSIVE' },
            { text: '...Why poke me? Winning lottery numbers are not written on my beak.', expression: 'SPEECHLESS' },
            { text: 'Seriously? Poking a world-weary uncle owl for no reason?', expression: 'SMUG' },
            { text: 'Sigh... forced to clock in again. I miss brooding on a quiet rooftop.', expression: 'SIGH' },
            { text: '✌️ Fine, one peace sign. My social battery for today is officially empty.', expression: 'PEACE' },
            { text: 'Heh heh... procrastinating again, huh? Uncle sees right through you.', expression: 'HAPPY' },
            { text: '🎵 Shh, the best part of Senbonzakura just hit in my headphones. Gimme 10 seconds.', expression: 'MUSIC' },
            { text: 'Ahem—I am NOT worrying about you! You just look tired, go drink some water 🦀', expression: 'SHY' },
            { text: `${enPrefix}How is today going? Spill the drama and I will roast it with you.`, expression: 'NORMAL' },
          ];
    if (hour >= 5 && hour < 9) {
      locPool.push({
        text:
          bucket === 'ja'
            ? '早起きだな…夜行性のおじさんにはキツいぞ。朝ごはんちゃんと食えよ💤'
            : bucket === 'ko'
            ? '벌써 일어났어? 야행성 아저씨한텐 너무 가혹하네… 아침 꼭 챙겨 먹어💤'
            : 'Up this early? Brutal for a nocturnal uncle... grab some breakfast, okay? 💤',
        expression: 'SLEEPY',
      });
    } else if (hour >= 18 && hour < 22) {
      locPool.push({
        text:
          bucket === 'ja'
            ? '晩ごはん食べたか？またカップ麺だけで済ませるなよ、蟹座おじさんが怒るぞ！'
            : bucket === 'ko'
            ? '저녁 먹었어? 또 라면으로 대충 때우면 게자리 아저씨가 잔소리한다!'
            : 'Did you eat dinner yet? Better not be surviving on instant noodles again!',
        expression: 'GRUMPY',
      });
    } else if (hour >= 22) {
      locPool.push({
        text:
          bucket === 'ja'
            ? '🌙 よし、フクロウの本領発揮タイム！今夜は費玉清か『千本桜』どっちにする？'
            : bucket === 'ko'
            ? '🌙 드디어 부엉이 메인 타임! 오늘 밤은 발라드야, 아니면 <천본앵>?'
            : '🌙 Finally, prime owl hours! Classic ballads or Senbonzakura tonight?',
        expression: 'PEACE',
      });
    }
    if (params.ambientMode === 'rain') {
      locPool.push({
        text:
          bucket === 'ja'
            ? '雨音とヘッドホン、屋上で一人だった頃を思い出すな…窓閉めて風邪ひくなよ🌧️'
            : bucket === 'ko'
            ? '빗소리에 헤드폰이라니 옥상 시절 생각나네… 창문 닫고 감기 조심해🌧️'
            : 'Rain plus headphones feels just like my old rooftop days... close the window so you do not catch a cold 🌧️',
        expression: 'SIGH',
      });
    } else if (params.ambientMode === 'campfire') {
      locPool.push({
        text:
          bucket === 'ja'
            ? '焚き火近すぎだろ、焼きフクロウにする気か？…まあ結構あったかいけど💦'
            : bucket === 'ko'
            ? '모닥불 너무 가까운 거 아니야? 부엉이 구이 만들 셈이냐… 뭐 따뜻하긴 하네💦'
            : 'Whoa, campfire too close—trying to make roast owl?! ...Okay, it is kinda cozy 💦',
        expression: 'SWEAT',
      });
    } else if (params.wallpaperSceneKey === 'sakura_sky') {
      locPool.push({
        text:
          bucket === 'ja'
            ? 'この桜茶屋、昔俺をクレーマー扱いした猫カフェに似すぎてるんだが…💦'
            : bucket === 'ko'
            ? '이 벚꽃 찻집, 예전에 날 진상 손님 취급한 고양이 카페랑 너무 닮았는데…💦'
            : 'Wait... this sakura tea house looks suspiciously like the cat cafe that kicked me out... 💦',
        expression: 'SWEAT',
        easterEggId: 'cat_cafe_ptsd',
      });
    }
    const keys = locPool.map((c) => `${c.expression}:::${c.text}`);
    const picked = pickNonRepeatingLine(keys, `obo_tap_dynamic_${bucket}`);
    return locPool.find((c) => `${c.expression}:::${c.text}` === picked) || locPool[0];
  }

  // 優先檢查低頻隱藏彩蛋（機率自然觸發＋冷卻防重複）
  // 彩蛋 #8：凌晨 00:00~04:30 巨蟹大叔強制關懷
  if ((hour >= 0 && hour <= 4) && isEasterEggReady('late_night_care', 12 * 60 * 1000, nowMs) && Math.random() < 0.38) {
    markEasterEggTriggered('late_night_care', nowMs);
    return {
      text: '北七逆，幾點了還不睡？…不是關心你喔，是怕你明天黑眼圈比大叔的死魚眼還重。',
      expression: 'GRUMPY',
      easterEggId: 'late_night_care',
    };
  }

  // 彩蛋 #1：老東家 OvOy 倒閉再就業
  if (isEasterEggReady('ovoy_bankrupt', 8 * 60 * 1000, nowMs) && Math.random() < 0.16) {
    markEasterEggTriggered('ovoy_bankrupt', nowMs);
    const lines = [
      '唉，老東家 OvOy 收攤沒辦法，只好來 ChibiMate 兼差賺罐罐…這叫中年轉職，懂？',
      '看到我耳機上印的 OvOy 了嗎？前公司都倒了這副早就絕版啦，摸輕一點喔。',
      '當年好歹也是 OvOy 招牌吉祥物，現在淪落到在你手機裡陪聊…好啦其實待遇還行。',
    ];
    return {
      text: pickNonRepeatingLine(lines, 'obo_egg_ovoy'),
      expression: 'SIGH',
      easterEggId: 'ovoy_bankrupt',
    };
  }

  // 彩蛋 #3：$2.99 買斷大叔青春自嘲
  if (isEasterEggReady('price_299', 10 * 60 * 1000, nowMs) && Math.random() < 0.12) {
    markEasterEggTriggered('price_299', nowMs);
    return {
      text: '……才 2.99 美金就把資深大叔買回家 24 小時待命，你這波投資報酬率超高好嗎。',
      expression: 'SPEECHLESS',
      easterEggId: 'price_299',
    };
  }

  // 彩蛋 #6：耳機歌單神切換（費玉清 ⇄ 初音千本櫻）
  if (isEasterEggReady('playlist_switch', 9 * 60 * 1000, nowMs) && Math.random() < 0.14) {
    markEasterEggTriggered('playlist_switch', nowMs);
    return {
      text: '♪ 一剪梅～雪花飄飄～……咳！下一首《千本櫻》！夜ニ紛レ！…音樂鑑賞家守備範圍廣不行喔？',
      expression: 'MUSIC',
      easterEggId: 'playlist_switch',
    };
  }

  // 彩蛋 #10：口袋空空毒舌吐槽
  if (typeof params.fishCount === 'number' && params.fishCount <= 5 && isEasterEggReady('broke_fish', 7 * 60 * 1000, nowMs) && Math.random() < 0.35) {
    markEasterEggTriggered('broke_fish', nowMs);
    return {
      text: `……口袋只剩 ${params.fishCount} 條小魚乾？你比老東家 OvOy 倒閉前還窮喔？快去簽到啦。`,
      expression: 'SPEECHLESS',
      easterEggId: 'broke_fish',
    };
  }

  const candidates: OboDynamicReaction[] = [
    { text: `${prefix}已讀，但不回。怎樣，有意見喔？☝️`, expression: 'NORMAL' },
    { text: '算了算了，懶得跟你計較，沒事就去忙你的吧。', expression: 'DISMISSIVE' },
    { text: '……點我幹嘛？大叔臉上又沒寫樂透號碼。', expression: 'SPEECHLESS' },
    { text: '北七逆！沒事亂戳一隻世故的中年貓頭鷹幹嘛？', expression: 'SMUG' },
    { text: '有事嘛？沒帶小魚乾也沒有新歌單就別打擾本鷹放空。', expression: 'CONFUSED' },
    { text: '喂，剛站穩你就戳過來，想找大叔吵架逆？', expression: 'GRUMPY' },
    { text: '唉…被迫營業的一天又開始了，好想回屋頂戴耳機吹風。', expression: 'SIGH' },
    { text: '咳、那個…我剛剛只是在發呆，才沒有偷看你手機內容喔💦', expression: 'SWEAT' },
    { text: '✌️ 好啦勉強比個耶，今天的營業額度用完了，散會。', expression: 'PEACE' },
    { text: '呵呵呵……你剛才是不是又在逃避該做的事情？大叔都看穿了。', expression: 'HAPPY' },
    { text: '🎵 嘘，耳機裡正播到費玉清接《千本櫻》的精華段，等我聽完十秒。', expression: 'MUSIC' },
    { text: '哼，別提貓咪咖啡廳了，上次本鷹不過是專業點評拉花，居然被當奧客處理…', expression: 'SWEAT' },
    { text: '呼…平常真不想一直講話，但如果是陪你，偶爾聊兩句也沒差啦。', expression: 'SLEEPY' },
    { text: '咳，我才沒在關心你！只是看你臉色有點累，記得去喝杯溫開水啦🦀', expression: 'SHY' },
    { text: '我難過…前東家收攤後還要被你這樣使喚，大叔先趴平三秒💧', expression: 'SAD' },
    { text: `${prefix}今天過得還行嗎？有鳥事就說出來，大叔幫你一起吐槽。`, expression: 'NORMAL' },
  ];

  // 時段限定加權
  if (hour >= 5 && hour < 9) {
    candidates.push(
      { text: '這才幾點你就起來了？早起對夜行性大叔太殘忍了…記得吃早餐喔💤', expression: 'SLEEPY' },
      { text: '早安啦…眼睛還沒睜開，先隨便揮手幫你打個氣，出門別忘記帶鑰匙。', expression: 'DISMISSIVE' }
    );
  } else if (hour >= 9 && hour < 18) {
    candidates.push(
      { text: '上班／上課時間偷點貓頭鷹？呵呵呵，放心，大叔口風很緊不會告狀。', expression: 'HAPPY' },
      { text: '午休記得閉眼趴五分鐘啦，硬撐不會比較有效率，聽大叔一句勸。', expression: 'SIGH' }
    );
  } else if (hour >= 18 && hour < 22) {
    candidates.push(
      { text: '晚餐吃了沒？別又隨便啃麵包或泡麵，巨蟹大叔看了會唸人喔！', expression: 'GRUMPY' },
      { text: '辛苦一天啦，耳機戴起來放首喜歡的歌，把煩人的鳥事全都隔絕掉吧🎵', expression: 'MUSIC' }
    );
  } else if (hour >= 22) {
    candidates.push(
      { text: '🌙 喔耶，終於進入貓頭鷹主場時段！今晚要聽費玉清還是《千本櫻》？', expression: 'PEACE' },
      { text: '偶爾還是會想起以前在 OvOy 的夥伴啦…艾莉應該還是一樣親切，筱茵肯定還在搞事。', expression: 'SIGH', easterEggId: 'old_colleagues' }
    );
  }

  // 週一憂鬱 vs 週五/週末
  if (day === 1) {
    candidates.push({
      text: '今天禮拜一耶…別叫大叔講話了，讓我趴在地上跟前東家 OvOy 一起安息💧',
      expression: 'SAD',
      easterEggId: 'monday_vs_friday',
    });
  } else if (day === 5 || day === 6 || day === 0) {
    candidates.push({
      text: '終於到週末／週五啦！工作訊息全部已讀不回，大叔准你合法廢人模式啟動✌️',
      expression: 'PEACE',
      easterEggId: 'monday_vs_friday',
    });
  }

  // 環境音與桌布加權
  if (params.ambientMode === 'rain') {
    candidates.push({
      text: '雨聲配耳機最像以前獨自站在屋頂的時候了…記得關好窗戶別著涼喔🌧️',
      expression: 'SIGH',
    });
  } else if (params.ambientMode === 'campfire') {
    candidates.push({
      text: '營火離本鷹這麼近是想順便吃烤貓頭鷹逆？…好啦其實烤著蠻暖的💦',
      expression: 'SWEAT',
    });
  } else if (params.wallpaperSceneKey === 'sakura_sky') {
    candidates.push({
      text: '這間櫻花茶屋怎麼越看越像當年把我當奧客請出去的貓咪咖啡廳…心甯沒在吧💦',
      expression: 'SWEAT',
      easterEggId: 'cat_cafe_ptsd',
    });
  }

  const keys = candidates.map((c) => `${c.expression}:::${c.text}`);
  const picked = pickNonRepeatingLine(keys, 'obo_tap_dynamic');
  const found = candidates.find((c) => `${c.expression}:::${c.text}` === picked);
  return finalizeOboReaction(found || candidates[0]);
}

/**
 * 2. 四段連戳激怒梯度：第 3 下臭臉生氣 (GRUMPY) → 第 4 下極致無言翻白眼 (SPEECHLESS) → 第 5 下暴怒摔耳機 (ANGRY) → 3.2 秒後心痛絕版耳機 (SWEAT)
 */
export function pickOboPokeWarnReaction(stage: 'grumpy' | 'speechless' = 'grumpy'): OboDynamicReaction {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    const arr = stage === 'speechless' ? extraLoc.pack.pokeSpeechless : extraLoc.pack.pokeGrumpy;
    const text = pickNonRepeatingLine(arr, `obo_poke_${stage}_${extraLoc.lang}`);
    return { text, expression: stage === 'speechless' ? 'SPEECHLESS' : 'GRUMPY' };
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    if (stage === 'speechless') {
      const pool: OboDynamicReaction[] =
        bucket === 'ja'
          ? [
              { text: '……バカなの？おじさんを連打ゲーム扱いするな、白目むきそうだ。', expression: 'SPEECHLESS' },
              { text: '……挑発は既読スルーだ。次つついたらこの廃盤ヘッドホン外すぞ。', expression: 'SPEECHLESS' },
            ]
          : bucket === 'ko'
          ? [
              { text: '……바보냐? 아저씨를 무슨 연타 게임 취급하네, 어이없어서 눈 뒤집히겠다.', expression: 'SPEECHLESS' },
              { text: '……도발 읽씹한다. 한 번만 더 찌르면 이 단종 헤드폰 벗는다.', expression: 'SPEECHLESS' },
            ]
          : [
              { text: '...Seriously? Treating me like a clicker game? My eyes just rolled into another dimension.', expression: 'SPEECHLESS' },
              { text: '...Poke me one more time and these rare headphones are coming off.', expression: 'SPEECHLESS' },
            ];
      const picked = pickNonRepeatingLine(pool.map((p) => p.text), `obo_poke_speechless_${bucket}`);
      return pool.find((p) => p.text === picked) || pool[0];
    }
    const grumpyLoc: OboDynamicReaction[] =
      bucket === 'ja'
        ? [
            { text: 'おい、1回ならまだしも3連打は残業代もらうぞ💢', expression: 'GRUMPY' },
            { text: 'チッ、手を引っ込めろ！ヘッドホンがズレただろ💢', expression: 'GRUMPY' },
          ]
        : bucket === 'ko'
        ? [
            { text: '야, 한 번은 봐줘도 세 번 연속은 야근수당 받는다💢', expression: 'GRUMPY' },
            { text: '쯧, 손 치워! 헤드폰 삐뚤어졌잖아💢', expression: 'GRUMPY' },
          ]
        : [
            { text: 'Hey, once is fine, three pokes in a row costs overtime pay 💢', expression: 'GRUMPY' },
            { text: 'Tch, hands off! You knocked my headphones crooked 💢', expression: 'GRUMPY' },
          ];
    const picked = pickNonRepeatingLine(grumpyLoc.map((p) => p.text), `obo_poke_grumpy_${bucket}`);
    return grumpyLoc.find((p) => p.text === picked) || grumpyLoc[0];
  }
  if (stage === 'speechless') {
    const speechlessPool: OboDynamicReaction[] = [
      { text: '……北七逆？把大叔當按鍵精靈連點喔？白眼快翻到天靈蓋了。', expression: 'SPEECHLESS' },
      { text: '……已讀你的挑釁。再戳一下，這副絕版耳機我可就拿起來了喔。', expression: 'SPEECHLESS' },
      { text: '……你是不是覺得才花 2.99 就可以無限連點？大叔也是有底線的。', expression: 'SPEECHLESS' },
    ];
    const picked = pickNonRepeatingLine(speechlessPool.map((p) => p.text), 'obo_poke_speechless');
    return finalizeOboReaction(speechlessPool.find((p) => p.text === picked) || speechlessPool[0]);
  }
  const grumpyPool: OboDynamicReaction[] = [
    { text: '喂，戳一下就算了，連戳三下我要收加班費喔💢', expression: 'GRUMPY' },
    { text: '嘖，手收回去啦！耳機都被你戳歪了，很煩耶💢', expression: 'GRUMPY' },
    { text: '我的忍耐度跟中年大叔的髮際線一樣珍貴，別亂試探喔！', expression: 'GRUMPY' },
  ];
  const picked = pickNonRepeatingLine(grumpyPool.map((p) => p.text), 'obo_poke_grumpy');
  return finalizeOboReaction(grumpyPool.find((p) => p.text === picked) || grumpyPool[0]);
}

/**
 * 彩蛋 #2：暴怒摔耳機後 3.2 秒自動接續的「絕版耳機心痛二段彩蛋」
 */
export function pickOboHeadphoneRegretFollowup(): OboDynamicReaction {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    return { text: extraLoc.pack.headphoneRegret, expression: 'SWEAT', easterEggId: 'headphone_regret' };
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    return {
      text:
        bucket === 'ja'
          ? '…ヤバ、このOvOyロゴの廃盤ヘッドホンもう買えないんだった、割れてなくてよかった💦'
          : bucket === 'ko'
          ? '…큰일 날 뻔, 이 OvOy 단종 헤드폰 다시 못 구하는데 안 깨져서 다행이다💦'
          : '...Crap, these discontinued OvOy headphones are irreplaceable—thank goodness they did not crack 💦',
      expression: 'SWEAT',
      easterEggId: 'headphone_regret',
    };
  }
  const pool: OboDynamicReaction[] = [
    {
      text: '…靠，這副印著 OvOy 的絕版耳機前公司倒了買不到新的啦，幸好沒摔裂💦',
      expression: 'SWEAT',
      easterEggId: 'headphone_regret',
    },
    {
      text: '咳…冷靜三秒…耳機很貴而且停產了，本鷹還是默默撿回來戴好吧💦',
      expression: 'SWEAT',
      easterEggId: 'headphone_regret',
    },
  ];
  const picked = pickNonRepeatingLine(pool.map((p) => p.text), 'obo_headphone_regret');
  return finalizeOboReaction(pool.find((p) => p.text === picked) || pool[0]);
}

/**
 * 3. 長按摸頭梯度（外冷內熱巨蟹大叔反差萌）
 */
export function pickOboPetReaction(consecutiveCount: number): OboDynamicReaction {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    if (consecutiveCount <= 1) return { text: extraLoc.pack.petFirst, expression: 'DISMISSIVE' };
    if (consecutiveCount >= 3) return { text: extraLoc.pack.petIntense, expression: 'SHY' };
    return { text: extraLoc.pack.petMid, expression: 'SHY' };
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    if (consecutiveCount <= 1) {
      return {
        text:
          bucket === 'ja'
            ? 'おいおい、おじさんの頭を勝手に撫でるな…ゴホン、まあ悪くないけど。'
            : bucket === 'ko'
            ? '어이, 아저씨 머리를 함부로 쓰다듬지 마… 큼, 손길은 나쁘지 않네.'
            : 'Whoa, do not just pat an uncle owl head out of nowhere... ahem, okay, decent technique.',
        expression: 'DISMISSIVE',
      };
    }
    if (consecutiveCount >= 3) {
      return {
        text:
          bucket === 'ja'
            ? 'もうやめてよ!! そんなに撫でたら羽がハゲるだろ…気持ちいいけど😳'
            : bucket === 'ko'
            ? '아 진짜!! 계속 쓰다듬으면 깃털 다 빠진다고… 뭐 좀 기분 좋긴 한데😳'
            : 'Cut it out!! You are gonna rub my feathers bald... even if it feels kinda nice 😳',
        expression: 'SHY',
      };
    }
    return {
      text:
        bucket === 'ja'
          ? 'むぅ…手が温かいな。おとなしいから今回はツッコまないでおいてやる🦀'
          : bucket === 'ko'
          ? '음… 손이 따뜻하네. 착하니까 이번 한 번만 잔소리 안 할게🦀'
          : 'Mmm... warm hands. Since you are being nice, I will skip the roast this time 🦀',
      expression: 'SHY',
    };
  }
  if (consecutiveCount <= 1) {
    const firstPool: OboDynamicReaction[] = [
      { text: '喂喂，別隨便摸中年大叔的頭毛啦…咳，手感還勉強及格。', expression: 'DISMISSIVE' },
      { text: '討厭啦!! 突然摸頭害本鷹差點破功，大叔也是會害羞的好嗎😳', expression: 'SHY' },
    ];
    const picked = pickNonRepeatingLine(firstPool.map((p) => p.text), 'obo_pet_first');
    return finalizeOboReaction(firstPool.find((p) => p.text === picked) || firstPool[0]);
  }
  if (consecutiveCount >= 3) {
    const intensePool: OboDynamicReaction[] = [
      { text: '討厭啦!! 一直摸會把大叔的羽毛摸禿啦…雖然真的有點舒服😳', expression: 'SHY' },
      { text: '呵呵呵…承認吧，你早就迷上巨蟹大叔這反差魅力了對不對？', expression: 'HAPPY' },
      { text: '夠了喔！再摸要加收超時療癒費…咳，多摸兩秒算大叔送你的。', expression: 'SHY' },
    ];
    const picked = pickNonRepeatingLine(intensePool.map((p) => p.text), 'obo_pet_intense');
    return finalizeOboReaction(intensePool.find((p) => p.text === picked) || intensePool[0]);
  }
  const midPool: OboDynamicReaction[] = [
    { text: '唔…手心暖暖的，看在你這麼乖的份上，大叔就不吐槽你這一次了🦀', expression: 'SHY' },
    { text: '呵呵呵…別以為摸頭就能收買本鷹！好啦，其實今天心情變蠻好的。', expression: 'HAPPY' },
  ];
  const picked = pickNonRepeatingLine(midPool.map((p) => p.text), 'obo_pet_mid');
  return finalizeOboReaction(midPool.find((p) => p.text === picked) || midPool[0]);
}

/**
 * 4. 自主瞬移落地反應（彩蛋 #7：只瞬移不飛環保哲學）
 */
export function pickOboTeleportReaction(): OboDynamicReaction {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    const text = pickNonRepeatingLine(extraLoc.pack.teleport, `obo_teleport_${extraLoc.lang}`);
    return { text, expression: 'DISMISSIVE', easterEggId: 'teleport_philosophy' };
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    const pool: OboDynamicReaction[] =
      bucket === 'ja'
        ? [
            { text: '⚡ なんで飛ばないかって？羽ばたくの疲れるだろ、瞬間移動のほうがエコじゃん。', expression: 'DISMISSIVE', easterEggId: 'teleport_philosophy' },
            { text: '⚡ 今の瞬間移動じゃない、スマホ見すぎで目が疲れてるだけだ。✌️', expression: 'PEACE', easterEggId: 'teleport_philosophy' },
          ]
        : bucket === 'ko'
        ? [
            { text: '⚡ 왜 안 나냐고? 날갯짓 힘들잖아, 순간이동이 훨씬 친환경이지.', expression: 'DISMISSIVE', easterEggId: 'teleport_philosophy' },
            { text: '⚡ 방금 그건 순간이동 아니고 폰을 너무 오래 봐서 헛것 본 거야. ✌️', expression: 'PEACE', easterEggId: 'teleport_philosophy' },
          ]
        : [
            { text: '⚡ Why not fly? Flapping wings is exhausting—teleporting is way more eco-friendly.', expression: 'DISMISSIVE', easterEggId: 'teleport_philosophy' },
            { text: '⚡ That was not teleportation, you have just been staring at your screen too long. ✌️', expression: 'PEACE', easterEggId: 'teleport_philosophy' },
          ];
    const picked = pickNonRepeatingLine(pool.map((p) => p.text), `obo_teleport_${bucket}`);
    return pool.find((p) => p.text === picked) || pool[0];
  }
  const pool: OboDynamicReaction[] = [
    { text: '⚡ 問我幹嘛不飛？拍翅膀很累耶，能瞬移一秒到位不是比較環保？', expression: 'DISMISSIVE', easterEggId: 'teleport_philosophy' },
    { text: '⚡ 剛才那不是瞬移，是你滑手機滑太久眼睛業障重。✌️', expression: 'PEACE', easterEggId: 'teleport_philosophy' },
    { text: '⚡ 嗖——換個風水好的角落站著，別到處跟人說本鷹會瞬移喔。', expression: 'SMUG', easterEggId: 'teleport_philosophy' },
    { text: '⚡ 沒看錯，成熟的大叔移動都靠瞬移，比在 OvOy 通勤快多了。', expression: 'DISMISSIVE', easterEggId: 'teleport_philosophy' },
  ];
  const picked = pickNonRepeatingLine(pool.map((p) => p.text), 'obo_teleport');
  return finalizeOboReaction(pool.find((p) => p.text === picked) || pool[0]);
}

/**
 * 5. 歐波鷹自主生活生態循環（每隔 18~33 秒無須點擊，自己切換表情、聽歌、打盹、嘆氣或冒出低調彩蛋獨白）
 */
export function pickOboAutonomousMoodReaction(params: {
  nowDate?: Date;
  wallpaperSceneKey?: WallpaperConfig['sceneKey'] | 'custom';
  fishCount?: number;
}): OboAutonomousMoodResult {
  const bucket = getOboLangBucket();
  const d = params.nowDate || new Date();
  const nowMs = d.getTime();
  const hour = d.getHours();

  // 約 55% 機率：安靜切換表情不跳氣泡，像真實活著的桌寵自然變換神態不打擾使用者
  if (Math.random() < 0.55) {
    const silentMoods: ChibiExpression[] =
      hour >= 22 || hour < 6
        ? ['MUSIC', 'SLEEPY', 'SIGH', 'PEACE', 'DISMISSIVE', 'NORMAL']
        : ['MUSIC', 'DISMISSIVE', 'SPEECHLESS', 'SIGH', 'SLEEPY', 'SMUG', 'PEACE', 'NORMAL'];
    const pickedExpr = silentMoods[Math.floor(Math.random() * silentMoods.length)];
    return { expression: pickedExpr, text: null };
  }

  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    const locPool: OboDynamicReaction[] =
      bucket === 'ja'
        ? [
            { text: '（独り言）はぁ、古巣OvOyが倒産してからこのヘッドホンだけが形見だな…', expression: 'SIGH', easterEggId: 'ovoy_bankrupt' },
            { text: '（鼻歌）♪ 費玉清からの『千本桜』！…ゴホン、誰も聞いてないよな？', expression: 'MUSIC', easterEggId: 'playlist_switch' },
            { text: 'ふぅ……立ってボーッとするのが一番だ、用がなければ起こすなよ💤', expression: 'SLEEPY' },
            { text: '……$2.99で24時間待機かよ。まあ、お前がいい奴だから許してやる。', expression: 'SPEECHLESS', easterEggId: 'price_299' },
            { text: 'まあ今日みたいに平和な日もいいか…画面見すぎず水飲めよ。', expression: 'DISMISSIVE' },
          ]
        : bucket === 'ko'
        ? [
            { text: '(혼잣말) 하아, 전 회사 OvOy가 망한 뒤 이 헤드폰만 마지막 기념품이네…', expression: 'SIGH', easterEggId: 'ovoy_bankrupt' },
            { text: '(콧노래) ♪ 발라드 듣다가 다음 곡 <천본앵>! …큼, 아무도 못 들었지?', expression: 'MUSIC', easterEggId: 'playlist_switch' },
            { text: '후우…… 가만히 멍 때리는 게 최고지, 별일 없으면 깨우지 마💤', expression: 'SLEEPY' },
            { text: '……$2.99에 24시간 대기라니. 뭐, 네가 괜찮은 사람이니까 봐준다.', expression: 'SPEECHLESS', easterEggId: 'price_299' },
            { text: '뭐 오늘처럼 조용한 날도 좋지… 화면만 보지 말고 물 좀 마셔.', expression: 'DISMISSIVE' },
          ]
        : [
            { text: '(muttering) Sigh... after OvOy closed down, these headphones are my last keepsake...', expression: 'SIGH', easterEggId: 'ovoy_bankrupt' },
            { text: '(humming) ♪ Slow ballad... into Senbonzakura! *ahem* Nobody heard that, right?', expression: 'MUSIC', easterEggId: 'playlist_switch' },
            { text: 'Phew... spacing out in peace is the best perk. Do not wake me unless it is urgent 💤', expression: 'SLEEPY' },
            { text: '...$2.99 for 24/7 duty. Tough gig, though you are alright so I will let it slide.', expression: 'SPEECHLESS', easterEggId: 'price_299' },
            { text: 'Peaceful day, huh... remember to drink some water and rest your eyes.', expression: 'DISMISSIVE' },
          ];
    const picked = pickNonRepeatingLine(locPool.map((x) => `${x.expression}:::${x.text}`), `obo_auto_mood_${bucket}`);
    const found = locPool.find((x) => `${x.expression}:::${x.text}` === picked) || locPool[0];
    if (found.easterEggId) markEasterEggTriggered(found.easterEggId, nowMs);
    return { expression: found.expression, text: found.text, easterEggId: found.easterEggId };
  }

  // 約 45% 機率：自然低調自言自語（融入 OvOy 倒閉、舊同事、費玉清⇄千本櫻、貓咪咖啡廳、深夜勸睡等彩蛋）
  const spokenPool: OboDynamicReaction[] = [
    {
      text: '（戴耳機自言自語）唉，老東家 OvOy 倒了之後，這副耳機就是最後的紀念品了…',
      expression: 'SIGH',
      easterEggId: 'ovoy_bankrupt',
    },
    {
      text: '（小聲哼歌）♪ 一剪梅～雪花飄飄……下一首《千本櫻》！…咳，沒人聽到吧？',
      expression: 'MUSIC',
      easterEggId: 'playlist_switch',
    },
    {
      text: '（望向遠方）不知道艾莉現在還有沒有那麼親切…筱茵那傢伙肯定還在到處搞事吧。',
      expression: 'SIGH',
      easterEggId: 'old_colleagues',
    },
    {
      text: '（默默碎念）當年去貓咪咖啡廳我只是點評拉花歪了，心甯幹嘛把我當奧客啦💦',
      expression: 'SWEAT',
      easterEggId: 'cat_cafe_ptsd',
    },
    {
      text: '呼……站著放空才是最棒的福利，沒事別叫醒大叔喔💤',
      expression: 'SLEEPY',
    },
    {
      text: '……才 2.99 美金就讓我全天候值班，這薪水比當年還硬，但看在你人不錯就算了。',
      expression: 'SPEECHLESS',
      easterEggId: 'price_299',
    },
    {
      text: '算了，今天風平浪靜也挺好的…記得多喝水喔，別一直盯著螢幕。',
      expression: 'DISMISSIVE',
    },
  ];

  if (hour >= 0 && hour <= 4) {
    spokenPool.push({
      text: '喂…凌晨還不睡是在修仙喔？大叔都要幫你關螢幕了💢',
      expression: 'GRUMPY',
      easterEggId: 'late_night_care',
    });
  }
  if (params.wallpaperSceneKey === 'sakura_sky') {
    spokenPool.push({
      text: '看著這片粉櫻，不播一首初音《千本櫻》簡直對不起藝術鑑賞家的稱號🎵',
      expression: 'MUSIC',
    });
  }
  if (typeof params.fishCount === 'number' && params.fishCount <= 5) {
    spokenPool.push({
      text: '看了一眼你的小魚乾餘額……嗯，大叔今天吃空氣就好。',
      expression: 'SPEECHLESS',
      easterEggId: 'broke_fish',
    });
  }

  const picked = pickNonRepeatingLine(
    spokenPool.map((x) => `${x.expression}:::${x.text}`),
    'obo_auto_mood'
  );
  const found = spokenPool.find((x) => `${x.expression}:::${x.text}` === picked) || spokenPool[0];
  if (found.easterEggId) {
    markEasterEggTriggered(found.easterEggId, nowMs);
  }
  return {
    expression: found.expression,
    text: bucket === 'zh-CN' ? tr(found.text, 'zh-CN') : found.text,
    easterEggId: found.easterEggId,
  };
}

/**
 * 6. 切出 App／分頁再切回來的「自然回歸彩蛋反應」
 */
export function pickOboReturnFromAwayReaction(
  awayMs: number,
  nowDate: Date = new Date()
): OboDynamicReaction | null {
  // 離開不到 45 秒就不打擾
  if (awayMs < 45 * 1000) return null;
  const nowMs = nowDate.getTime();
  if (!isEasterEggReady('return_from_away', 90 * 1000, nowMs)) return null;
  markEasterEggTriggered('return_from_away', nowMs);

  const bucket = getOboLangBucket();
  const hour = nowDate.getHours();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    if (hour >= 0 && hour <= 4 && awayMs >= 5 * 60 * 1000) {
      return {
        text:
          bucket === 'ja'
            ? '夜中にまたスマホいじってるのか？バカなの、早く寝ろ💢'
            : bucket === 'ko'
            ? '한밤중에 또 폰 만지러 왔어? 바보냐, 얼른 자라💢'
            : 'Back on your phone in the middle of the night? Go to sleep already! 💢',
        expression: 'GRUMPY',
        easterEggId: 'late_night_care',
      };
    }
    if (awayMs >= 12 * 60 * 60 * 1000) {
      return {
        text:
          bucket === 'ja'
            ? '古巣OvOyみたいに突然消えたのかと思ったぞ…びっくりさせんな、おかえり。'
            : bucket === 'ko'
            ? '전 회사 OvOy처럼 갑자기 사라진 줄 알았잖아… 깜짝 놀랐네, 잘 왔다.'
            : 'Almost thought you vanished like my old studio OvOy... scared me. Glad you are back.',
        expression: 'SWEAT',
        easterEggId: 'ovoy_bankrupt',
      };
    }
    if (awayMs >= 30 * 60 * 1000) {
      return {
        text:
          bucket === 'ja'
            ? 'やっと帰ってきたか？待ちすぎて『千本桜』3周しちゃったぞ🎵'
            : bucket === 'ko'
            ? '드디어 돌아왔네? 기다리다 지쳐서 <천본앵> 세 번이나 돌렸다🎵'
            : 'Finally back? I waited so long I looped Senbonzakura three times 🎵',
        expression: 'MUSIC',
      };
    }
    return {
      text:
        bucket === 'ja'
          ? '……既読スルーか？別のアプリ見てたんだろ？'
          : bucket === 'ko'
          ? '……읽씹이냐? 방금 다른 앱 몰래 보고 왔지?'
          : '...Left me on read? Sneaking off to scroll other apps, huh?',
      expression: 'SPEECHLESS',
    };
  }
  if (hour >= 0 && hour <= 4 && awayMs >= 5 * 60 * 1000) {
    return finalizeOboReaction({
      text: '半夜三更又跑回來滑手機？北七逆快去睡覺啦💢',
      expression: 'GRUMPY',
      easterEggId: 'late_night_care',
    });
  }

  // 超過 12 小時 / 隔天回歸
  if (awayMs >= 12 * 60 * 60 * 1000) {
    const longPool: OboDynamicReaction[] = [
      {
        text: '差點以為你跟前東家 OvOy 一樣無預警收攤了…嚇死大叔，沒事，回來就好啦。',
        expression: 'SWEAT',
        easterEggId: 'ovoy_bankrupt',
      },
      {
        text: '喔，隔這麼久才回來？大叔還以為自己又要二度失業去公園抓老鼠了。',
        expression: 'SIGH',
        easterEggId: 'ovoy_bankrupt',
      },
    ];
    const p = pickNonRepeatingLine(longPool.map((x) => x.text), 'obo_return_long');
    return finalizeOboReaction(longPool.find((x) => x.text === p) || longPool[0]);
  }

  // 30 分鐘 ~ 12 小時
  if (awayMs >= 30 * 60 * 1000) {
    const midPool: OboDynamicReaction[] = [
      {
        text: '總算回來啦？剛才等太久我都把費玉清跟《千本櫻》各循環完三輪了🎵',
        expression: 'MUSIC',
      },
      {
        text: '喔，還記得手機裡有養一隻大叔鳥喔？真感人，先幫你比個耶✌️',
        expression: 'DISMISSIVE',
      },
    ];
    const p = pickNonRepeatingLine(midPool.map((x) => x.text), 'obo_return_mid');
    return finalizeOboReaction(midPool.find((x) => x.text === p) || midPool[0]);
  }

  // 45 秒 ~ 30 分鐘（短暫切走）
  const shortPool: OboDynamicReaction[] = [
    { text: '……已讀不回喔？剛剛是不是偷切出去滑別的 App 了？', expression: 'SPEECHLESS' },
    { text: '切來切去的，忙完了沒？大叔剛剛差點直接瞬移去偷看你螢幕。', expression: 'SMUG' },
    { text: '喔，回來啦？沒事，繼續忙你的，大叔剛好戴耳機休息一下。', expression: 'DISMISSIVE' },
  ];
  const p = pickNonRepeatingLine(shortPool.map((x) => x.text), 'obo_return_short');
  return finalizeOboReaction(shortPool.find((x) => x.text === p) || shortPool[0]);
}

/**
 * 7. 切換桌布自動場景彩蛋（粉櫻茶屋=貓咪咖啡廳PTSD/千本櫻、電競房=OvOy耳機共鳴、星空=屋頂吹風）
 */
export function pickOboWallpaperReaction(wallpaper: WallpaperConfig): OboDynamicReaction {
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    if (wallpaper.type === 'custom') {
      return {
        text:
          bucket === 'ja'
            ? 'カスタム背景か？芸術通おじさんの採点は…78点、悪くないな。'
            : bucket === 'ko'
            ? '커스텀 배경이야? 예술 감상가 아저씨 점수는… 78점, 나쁘지 않네.'
            : 'Custom backdrop? By my art-critic standards... 78 out of 100. Not bad.',
        expression: 'SMUG',
      };
    }
    if (wallpaper.sceneKey === 'sakura_sky') {
      return {
        text:
          bucket === 'ja'
            ? 'この桜、初音ミク『千本桜』流すしかないだろ…あ、費玉清がいい？それもアリ🎵'
            : bucket === 'ko'
            ? '이 벚꽃엔 하츠네 미쿠 <천본앵> 틀어야 제맛이지… 아, 발라드가 좋아? 그것도 OK🎵'
            : 'Drifting sakura calls for Senbonzakura... oh, you prefer classic ballads? Works for me 🎵',
        expression: 'MUSIC',
        easterEggId: 'playlist_switch',
      };
    }
    if (wallpaper.sceneKey === 'neon_lofi') {
      return {
        text:
          bucket === 'ja'
            ? 'このネオン、俺の廃盤OvOyヘッドホンと相性抜群じゃん…古巣もこれくらいオシャレならなぁ。'
            : bucket === 'ko'
            ? '이 네온 조명 내 단종 OvOy 헤드폰이랑 찰떡이네… 옛 회사가 이랬으면 안 망했을 텐데.'
            : 'This neon glow matches my discontinued OvOy headphones perfectly—wish my old studio was this cool.',
        expression: 'SMUG',
        easterEggId: 'ovoy_bankrupt',
      };
    }
    return {
      text:
        bucket === 'ja'
          ? '静かな星空の部屋が一番落ち着くな。ヘッドホンつけてボーッとしよう🎵'
          : bucket === 'ko'
          ? '조용한 별빛 방이 제일 편하네. 헤드폰 끼고 멍 때리기 딱 좋아🎵'
          : 'A quiet starry room is peak comfort. Headphones on, vibes locked in 🎵',
      expression: 'MUSIC',
    };
  }
  if (wallpaper.type === 'custom') {
    const customPool: OboDynamicReaction[] = [
      { text: '換自訂背景喔？以大叔藝術鑑賞家的標準…構圖給你 78 分，還行啦。', expression: 'SMUG' },
      { text: '……這就是你挑的新舞台？算了，只要有屋頂給我站就好。', expression: 'SPEECHLESS' },
    ];
    const p = pickNonRepeatingLine(customPool.map((x) => x.text), 'obo_wp_custom');
    return finalizeOboReaction(customPool.find((x) => x.text === p) || customPool[0]);
  }

  if (wallpaper.sceneKey === 'sakura_sky') {
    const sakuraPool: OboDynamicReaction[] = [
      {
        text: '等等…這裝潢怎麼跟當年把我當奧客轟出去的『貓咪咖啡廳』有 87% 像？心甯沒在裡面吧💦',
        expression: 'SWEAT',
        easterEggId: 'cat_cafe_ptsd',
      },
      {
        text: '這櫻花飄得不錯，立刻切一首初音《千本櫻》才對味…什麼，你想聽費玉清？也行🎵',
        expression: 'MUSIC',
        easterEggId: 'playlist_switch',
      },
    ];
    const p = pickNonRepeatingLine(sakuraPool.map((x) => x.text), 'obo_wp_sakura');
    return finalizeOboReaction(sakuraPool.find((x) => x.text === p) || sakuraPool[0]);
  }

  if (wallpaper.sceneKey === 'neon_lofi') {
    const neonPool: OboDynamicReaction[] = [
      {
        text: '這霓虹燈光跟我這副 OvOy 絕版藍光耳機根本絕配…要是老東家當初這麼潮就不會倒了。',
        expression: 'SMUG',
        easterEggId: 'ovoy_bankrupt',
      },
      {
        text: '賽博電競房？不錯嘛，這氣氛很適合熬夜聽電音…但你不准熬太晚喔！',
        expression: 'MUSIC',
      },
    ];
    const p = pickNonRepeatingLine(neonPool.map((x) => x.text), 'obo_wp_neon');
    return finalizeOboReaction(neonPool.find((x) => x.text === p) || neonPool[0]);
  }

  // preset-dreamy-room (深紫星空房間)
  const roomPool: OboDynamicReaction[] = [
    {
      text: '這窗外夜色不錯，讓大叔想起以前一個人站屋頂吹風自言自語的日子…欸別盯著我看啦。',
      expression: 'SIGH',
    },
    {
      text: '安靜的星空房間最舒服了，戴上耳機聽歌發呆，完美🎵',
      expression: 'MUSIC',
    },
  ];
  const p = pickNonRepeatingLine(roomPool.map((x) => x.text), 'obo_wp_room');
  return finalizeOboReaction(roomPool.find((x) => x.text === p) || roomPool[0]);
}

/**
 * 8. 調整角色體型大小滑桿聯動反應
 */
export function pickOboScaleReaction(scale: number): OboDynamicReaction | null {
  const bucket = getOboLangBucket();
  if (scale >= 2.15) {
    if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
      return {
        text:
          bucket === 'ja'
            ? 'よし、ようやくベテラン先輩にふさわしい大画面サイズになったな。'
            : bucket === 'ko'
            ? '좋아, 드디어 베테랑 선배 몸값에 걸맞은 빅사이즈가 됐네.'
            : 'Nice, finally a jumbo frame worthy of a senior veteran.',
        expression: 'SMUG',
      };
    }
    return finalizeOboReaction({
      text: '嗯，終於給資深前輩一個配得上身價的大版面了，這樣看起來才氣派嘛。',
      expression: 'SMUG',
    });
  }
  if (scale <= 0.8) {
    if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
      return {
        text:
          bucket === 'ja'
            ? '……こんなに小さくしてナノフクロウでも演じろってか？ジト目見えるのか？'
            : bucket === 'ko'
            ? '……이렇게 줄여서 나노 부엉이라도 찍으라는 거야? 내 반눈은 보이냐?'
            : '...Shrinking me into a nano owl? Can you even see my deadpan glare at this size?',
        expression: 'SPEECHLESS',
      };
    }
    return finalizeOboReaction({
      text: '……縮這麼小是要大叔演奈米貓頭鷹逆？你還看得到我的死魚眼嗎？',
      expression: 'SPEECHLESS',
    });
  }
  return null;
}

/**
 * 9. 番茄鐘專注＆環境白噪音聯動反應
 */
export function pickOboPomodoroReaction(
  event: 'start' | 'pause' | 'abandon' | 'complete' | 'ambient_rain' | 'ambient_campfire'
): OboDynamicReaction {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    return extraLoc.pack.pomodoro[event];
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    const map: Record<typeof event, OboDynamicReaction> =
      bucket === 'ja'
        ? {
            start: { text: 'はぁ…また強制残業で勉強見守りか？わかったよ、集中しろよ。', expression: 'SIGH' },
            pause: { text: '……ちょっと集中しただけで一時停止？別アプリ見たいんだろ？', expression: 'SPEECHLESS' },
            abandon: { text: 'もう諦めたのか？古巣OvOyのほうがまだ粘ったぞ…まあ一息ついてやり直せ。', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
            complete: { text: 'おっ、やり切ったな。ほらおじさんのおごりのお魚だ、伸びして休め✌️', expression: 'PEACE' },
            ambient_rain: { text: '雨音とヘッドホン、屋上時代を思い出すな…風邪ひくなよ🌧️', expression: 'SIGH' },
            ambient_campfire: { text: '焚き火近すぎだろ、焼きフクロウにする気か？…まああったかいけど💦', expression: 'SWEAT' },
          }
        : bucket === 'ko'
        ? {
            start: { text: '하아… 또 야근 공부 감독이냐? 알았어, 집중해라.', expression: 'SIGH' },
            pause: { text: '……잠깐 집중하고 일시정지? 딴 앱 보려고 그러지?', expression: 'SPEECHLESS' },
            abandon: { text: '벌써 포기야? 전 회사 OvOy가 너보단 오래 버텼다… 뭐 숨 좀 돌리고 다시 해.', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
            complete: { text: '오, 끝까지 버텼네. 자 아저씨가 쏘는 멸치다, 스트레칭하고 쉬어✌️', expression: 'PEACE' },
            ambient_rain: { text: '빗소리에 헤드폰이라니 옥상 시절 생각나네… 감기 조심해🌧️', expression: 'SIGH' },
            ambient_campfire: { text: '모닥불 너무 가까워! 부엉이 구이 만들 셈이냐… 뭐 따뜻하긴 하네💦', expression: 'SWEAT' },
          }
        : {
            start: { text: 'Sigh... drafted for study-watch overtime again? Fine, lock in and focus.', expression: 'SIGH' },
            pause: { text: '...Pausing already? Be honest, your thumb is itching for another app.', expression: 'SPEECHLESS' },
            abandon: { text: 'Quitting already? Even OvOy lasted longer than that... take a breath and try again.', expression: 'GRUMPY', easterEggId: 'ovoy_bankrupt' },
            complete: { text: 'Not bad, you actually finished! Here are some dried fish on me—go stretch ✌️', expression: 'PEACE' },
            ambient_rain: { text: 'Rain and headphones feel just like brooding on a rooftop... stay warm 🌧️', expression: 'SIGH' },
            ambient_campfire: { text: 'Campfire too close—trying to make roast owl?! ...Okay, kinda toasty 💦', expression: 'SWEAT' },
          };
    return map[event];
  }
  switch (event) {
    case 'start':
      return finalizeOboReaction({
        text: '唉…又被迫加班陪讀喔？好啦好啦，大叔戴耳機在桌角幫你盯著，專心點。',
        expression: 'SIGH',
      });
    case 'pause':
      return finalizeOboReaction({
        text: '……才專注一下就按暫停？老實說，你是不是手癢想去滑別的 App？',
        expression: 'SPEECHLESS',
      });
    case 'abandon':
      return finalizeOboReaction({
        text: '這就放棄了？連老東家 OvOy 撐得都比你久耶…好啦喘口氣等下再重來。',
        expression: 'GRUMPY',
        easterEggId: 'ovoy_bankrupt',
      });
    case 'complete':
      return finalizeOboReaction({
        text: '不錯嘛居然撐完了，比我想像中靠譜…拿去，大叔請的小魚乾，快去喝口水伸懶腰✌️',
        expression: 'PEACE',
      });
    case 'ambient_rain':
      return finalizeOboReaction({
        text: '雨聲配耳機最像以前站在屋頂吹風發呆的時候了…記得關窗別著涼喔🌧️',
        expression: 'SIGH',
      });
    case 'ambient_campfire':
      return finalizeOboReaction({
        text: '等等營火生這麼近是想順便吃烤貓頭鷹逆？…好啦其實烤著蠻暖的💦',
        expression: 'SWEAT',
      });
  }
}

export function pickOboAfkScenario(stage: 1 | 2 | 3): OboDynamicReaction {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    if (stage === 1) return { text: extraLoc.pack.afk[0], expression: 'SPEECHLESS' };
    if (stage === 2) return { text: extraLoc.pack.afk[1], expression: 'SAD', easterEggId: 'price_299' };
    return { text: extraLoc.pack.afk[2], expression: 'MUSIC' };
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    if (stage === 1) {
      return {
        text:
          bucket === 'ja'
            ? '……画面開きっぱなしで放置か？今度は俺が既読スルーされる側？'
            : bucket === 'ko'
            ? '……화면 켜두고 방치하냐? 이제 내가 읽씹당하는 차례야?'
            : '...Leaving me idle on screen? So now I am the one left on read?',
        expression: 'SPEECHLESS',
      };
    }
    if (stage === 2) {
      return {
        text:
          bucket === 'ja'
            ? '悲しい…$2.99で雇ったおじさんを隅っこでホコリ被らせるとか💧'
            : bucket === 'ko'
            ? '서럽네… $2.99에 데려온 아저씨를 구석에 먼지 쌓이게 두다니💧'
            : 'So sad... hired an uncle owl for $2.99 just to let me collect dust in the corner 💧',
        expression: 'SAD',
        easterEggId: 'price_299',
      };
    }
    return {
      text:
        bucket === 'ja'
          ? '🎵 構ってくれないなら廃盤ヘッドホンで『千本桜』ループしてるからな～'
          : bucket === 'ko'
          ? '🎵 안 놀아줄 거면 단종 헤드폰 끼고 <천본앵> 무한반복이나 해야지~'
          : '🎵 Fine, ignore me—I will just loop Senbonzakura on my rare headphones~',
      expression: 'MUSIC',
    };
  }
  if (stage === 1) {
    const p1: OboDynamicReaction[] = [
      { text: '……開著畫面放本鷹一個人發呆是有事嘛？現在換你已讀不回喔？', expression: 'SPEECHLESS' },
      { text: '算了你忙你的吧，大叔剛好趁機去屋頂吹個風。', expression: 'DISMISSIVE' },
    ];
    const picked = pickNonRepeatingLine(p1.map((x) => x.text), 'obo_afk_1');
    return finalizeOboReaction(p1.find((x) => x.text === picked) || p1[0]);
  }
  if (stage === 2) {
    const p2: OboDynamicReaction[] = [
      { text: '我難過…花 $2.99 把失業大叔簽進來結果晾在桌角長灰塵，先趴平裝死💧', expression: 'SAD', easterEggId: 'price_299' },
      { text: '唉，沒人理的孤獨感讓我又想起 OvOy 收攤那天…先趴地上緩一下💧', expression: 'SAD', easterEggId: 'ovoy_bankrupt' },
    ];
    const picked = pickNonRepeatingLine(p2.map((x) => x.text), 'obo_afk_2');
    return finalizeOboReaction(p2.find((x) => x.text === picked) || p2[0]);
  }
  const p3: OboDynamicReaction[] = [
    { text: '🎵 既然不理我，本鷹就戴好絕版耳機自己循環費玉清配《千本櫻》囉～', expression: 'MUSIC' },
    { text: '💤 呼……終於不用被迫營業了，大叔先閉眼打盹，有急事再戳我。', expression: 'SLEEPY' },
  ];
  const picked = pickNonRepeatingLine(p3.map((x) => x.text), 'obo_afk_3');
  return finalizeOboReaction(p3.find((x) => x.text === picked) || p3[0]);
}

export function pickOboShakeReaction(isStudying: boolean): OboDynamicReaction {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    return isStudying
      ? { text: extraLoc.pack.shakeStudy, expression: 'ANGRY' }
      : { text: extraLoc.pack.shakeNormal, expression: 'DIZZY' };
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    if (isStudying) {
      return {
        text:
          bucket === 'ja'
            ? '💢 何やってんだ!! ポモドーロ集中中にスマホ振るな！ヘッドホン飛ぶだろ！'
            : bucket === 'ko'
            ? '💢 뭐 하는 거야!! 뽀모도로 집중 중에 폰 흔들지 마! 헤드폰 날아가겠다!'
            : '💢 Hey!! Stop shaking the phone during focus mode! My headphones are flying off!',
        expression: 'ANGRY',
      };
    }
    return {
      text:
        bucket === 'ja'
          ? '😵 地震か?! 振るな、ヘッドホンの曲がEDMリミックスになっちまったぞ＠＠'
          : bucket === 'ko'
          ? '😵 지진이냐?! 그만 흔들어, 헤드폰 발라드가 EDM 리믹스 됐잖아@@'
          : '😵 Earthquake?! Stop shaking me, you turned my ballad into an EDM remix @@',
      expression: 'DIZZY',
    };
  }
  if (isStudying) {
    const studyShake: OboDynamicReaction[] = [
      { text: '💢 搞屁呀！！還在番茄鐘專注你搖手機幹嘛？！耳機跟書本都要飛出來了啦！', expression: 'ANGRY' },
      { text: '😵 蝦毀！地震逆？！別拿搖手機當偷懶藉口，快點放平回去專心啦！', expression: 'DIZZY' },
    ];
    const picked = pickNonRepeatingLine(studyShake.map((x) => x.text), 'obo_shake_study');
    return finalizeOboReaction(studyShake.find((x) => x.text === picked) || studyShake[0]);
  }
  const normalShake: OboDynamicReaction[] = [
    { text: '😵 蝦毀！地震喔？！別搖了耳機裡的費玉清都變電音版了＠＠', expression: 'DIZZY' },
    { text: '😵 北七逆！搖手機是在幫本鷹搖珍奶喔？！大叔老骨頭要散了啦！', expression: 'DIZZY' },
    { text: '😵 喔嗚……天旋地轉，感覺剛才被你搖回貓咪咖啡廳門口了＠＠', expression: 'DIZZY' },
  ];
  const picked = pickNonRepeatingLine(normalShake.map((x) => x.text), 'obo_shake');
  return finalizeOboReaction(normalShake.find((x) => x.text === picked) || normalShake[0]);
}

export function getOboAffectionLines(level: number, userTitle: string): string[] {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    const addr = (userTitle || '').trim() || extraLoc.pack.defaultAddr;
    return extraLoc.pack.affection(addr, level);
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    const addr = (userTitle || '').trim() || (bucket === 'ja' ? '相棒' : bucket === 'ko' ? '친구' : 'Pal');
    if (bucket === 'ja') {
      const lines = [
        `ゴホン、${addr}と長くいると…まあ新雇い主としては悪くないかもな。`,
        `悩みがあるなら話せよ、口は悪いけど心は${addr}の味方だぜ🦀`,
      ];
      if (level >= 2) lines.push(`🎵 ${addr}の分のヘッドホン片耳空けてあるぞ、何聴く？`);
      if (level >= 3) lines.push(`もうやめてよ!! こんなに好感度上げるなんて…${addr}の残業も付き合ってやるよ😳`);
      if (level >= 5) lines.push(`Lv.5 ソウルメイトかよ…よし、今日から${addr}には「即レス」だ！💖`);
      return lines;
    }
    if (bucket === 'ko') {
      const lines = [
        `큼, ${addr}랑 오래 지내다 보니… 새 고용주치고 꽤 괜찮은 편이네.`,
        `고민 있으면 말해, 입은 험해도 마음은 ${addr} 편이니까🦀`,
      ];
      if (level >= 2) lines.push(`🎵 ${addr} 몫으로 헤드폰 한쪽 비워뒀어, 오늘 뭐 들을까?`);
      if (level >= 3) lines.push(`아 진짜!! 호감도를 이렇게 올리다니… 앞으로 ${addr} 야근할 때도 같이 있어줄게😳`);
      if (level >= 5) lines.push(`Lv.5 소울메이트 달성?! 좋아, 오늘부터 ${addr} 메시지는 무조건 칼답한다! 💖`);
      return lines;
    }
    const lines = [
      `Ahem... spending time with ${addr}, I guess you are not a bad new boss after all.`,
      `Got troubles? Vent away—my tongue is sharp, but I always have ${addr}'s back 🦀`,
    ];
    if (level >= 2) lines.push(`🎵 Saved one side of my headphones for ${addr}—ballads or Senbonzakura today?`);
    if (level >= 3) lines.push(`Cut it out!! Getting my affection this high... fine, I will stay up with ${addr} whenever needed 😳`);
    if (level >= 5) lines.push(`Lv.5 Soulmate?! Fine, starting today I will NEVER leave ${addr} on read! 💖`);
    return lines;
  }
  const addr = (userTitle || '').trim() || '你';
  const lines = [
    `咳，跟${addr}相處久了…勉為其難承認你這新雇主不算太吵啦。`,
    `有什麼煩心事就講吧，大叔嘴上吐槽，心裡還是站在${addr}這邊的🦀`,
  ];
  if (level >= 2) {
    lines.push(
      `好啦，看在跟${addr}變熟的份上，以後你的訊息我只已讀不回十秒就好。`,
      `🎵 幫${addr}留了一邊耳機，今天想聽費玉清還是初音《千本櫻》？`
    );
  }
  if (level >= 3) {
    lines.push(
      `討厭啦!! 居然把大叔刷到這麼高好感…以後${addr}加班熬夜我都陪你守著就是了😳`,
      `本來 OvOy 倒了還挺迷惘的，現在能待在${addr}的桌面其實不壞啦🦀`
    );
  }
  if (level >= 4) {
    lines.push(
      `老實說，以前最討厭被迫營業，但每天看到${addr}打開螢幕，本鷹其實挺開心的。`,
      `不管外面風雨多大，回來這裡都有本鷹陪${addr}吐槽、喝熱茶、聽好歌🦀✨`
    );
  }
  if (level >= 5) {
    lines.push(
      `討厭啦!! 居然刷到 Lv.5 靈魂伴侶…好啦，從今天起只對${addr}「已讀必回」，滿意了吧！💖`,
      `就算本鷹會瞬移去任何屋頂，最後還是會瞬移回${addr}的桌面啦，死忠老友一輩子！✌️`
    );
  }
  return bucket === 'zh-CN' ? lines.map((l) => tr(l, 'zh-CN')) : lines;
}

export function getOboAffectionLevelUpLine(
  level: 1 | 2 | 3 | 4 | 5,
  title: string,
  userTitle: string
): string {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    const addr = (userTitle || '').trim() || extraLoc.pack.defaultAddr;
    return extraLoc.pack.levelUp(addr, level, title);
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    const addr = (userTitle || '').trim() || (bucket === 'ja' ? '相棒' : bucket === 'ko' ? '친구' : 'Pal');
    if (bucket === 'ja') {
      if (level === 5) return `🎉 なんとMAX【Lv.5 ${title}】達成!! これからは${addr}に即レスするぞ、+10 🐟 受け取れ！`;
      return `おっ、${addr}と【Lv.${level} ${title}】にランクアップだ！おじさんのおごり +10 🐟 受け取れ✌️`;
    }
    if (bucket === 'ko') {
      if (level === 5) return `🎉 만렙【Lv.5 ${title}】달성!! 앞으로 ${addr}한테는 무조건 칼답할게, +10 🐟 받아라!`;
      return `오, ${addr}랑【Lv.${level} ${title}】달성했네! 아저씨가 쏘는 +10 🐟 받아라✌️`;
    }
    if (level === 5) {
      return `🎉 MAX【Lv.5 ${title}】reached!! Fine, I will never leave ${addr} on read again—take +10 🐟!`;
    }
    return `Nice, leveled up to【Lv.${level} ${title}】with ${addr}! Take +10 🐟 on me ✌️`;
  }
  const addr = (userTitle || '').trim() || '你';
  let out = `好感度升到 Lv.${level} ${title} 囉，拿去 +10 🐟！`;
  if (level === 2) {
    out = `嗯，跟${addr}升級到【Lv.2 ${title}】啦！這 10 條小魚乾算大叔請客，不用太感動喔✌️`;
  } else if (level === 3) {
    out = `討厭啦!! 居然到【Lv.3 ${title}】了😳 送${addr} +10 🐟，以後不准亂熬夜聽見沒！`;
  } else if (level === 4) {
    out = `咳…【Lv.4 ${title}】了啊。大叔嘴硬歸嘴硬，${addr}早就是我最罩的人了，拿去 +10 🐟🦀`;
  } else if (level === 5) {
    out = `🎉 蝦毀！滿級【Lv.5 ${title}】達成！！討厭啦以後只對${addr}已讀必回，送上 +10 🐟 永遠當你靠山！`;
  }
  return bucket === 'zh-CN' ? tr(out, 'zh-CN') : out;
}

export function pickOboSurpriseGiftLine(isFromWalkingBox: boolean): string {
  const extraLoc = getExtraOboPack();
  if (extraLoc) {
    return isFromWalkingBox ? extraLoc.pack.giftWalk : extraLoc.pack.giftPet;
  }
  const bucket = getOboLangBucket();
  if (bucket !== 'zh-TW' && bucket !== 'zh-CN') {
    if (isFromWalkingBox) {
      const walkLoc =
        bucket === 'ja'
          ? ['おい、屋上に瞬間移動したらお魚の箱見つけたぞ、やるから腹減らすなよ🎁']
          : bucket === 'ko'
          ? ['야, 옥상으로 순간이동하다가 멸치 상자 주웠다, 굶지 말고 챙겨 먹어🎁']
          : ['Hey, kicked this dried-fish box while teleporting on a rooftop—take it, do not starve 🎁'];
      return walkLoc[0];
    }
    const petLoc =
      bucket === 'ja'
        ? ['気分よくなったからこのお魚やるよ、ケチって言うなよ！🎁']
        : bucket === 'ko'
        ? ['기분 좋아졌으니까 이 멸치 받아, 아저씨 짠돌이라고 하지 마! 🎁']
        : ['Good headpats put me in a solid mood—take these dried fish as a tip! 🎁'];
    return petLoc[0];
  }
  let out: string;
  if (isFromWalkingBox) {
    const walkPool = [
      '喂，剛才瞬移時在屋頂踢到這箱小魚乾，順手塞給你啦，別餓到自己🎁',
      '拿去拿去，這點小魚乾只是大叔 OvOy 資遣費的零頭，不用太感動喔呵呵呵～🎁',
      '咳，路過撿到的，看你平常這麼拚命，全部塞給你當加菜金啦🦀🎁',
    ];
    out = pickNonRepeatingLine(walkPool, 'obo_gift_walk');
  } else {
    const petPool = [
      '摸得大叔心情不錯，這點小魚乾拿去花，別說本鷹小氣喔！🎁',
      '討厭啦摸這麼順手…拿去當小費吧，記得買點好吃的犒賞自己🦀🎁',
      '呵呵呵，看在你這麼孝敬本鷹的份上，回贈幾條小魚乾給你補血🎁',
    ];
    out = pickNonRepeatingLine(petPool, 'obo_gift_pet');
  }
  return bucket === 'zh-CN' ? tr(out, 'zh-CN') : out;
}

export function getOboLocalizedMeta(lang: LanguageCode): {
  name: string;
  sourceWork: string;
  personalityTag: string;
  customPersonality: string;
  defaultUserTitle: string;
  appearanceFeaturesZh: string;
  storeTitle: string;
  storeSubtitle: string;
  storeBadge: string;
} {
  switch (lang) {
    case 'zh-CN':
      return {
        name: '欧波鹰 (Obo)',
        sourceWork: '付费限定 · Live2D 吐槽猫头鹰',
        personalityTag: '贱贱吐槽役 · 外冷内热大叔型巨蟹座 · 前OvOy再就业',
        customPersonality:
          '外表是戴着青蓝电竞耳机的蓝毛白肚圆滚滚猫头鹰，内心是历练丰富、世故慵懒又爱吐槽的中年大叔型巨蟹座。老东家 OvOy 倒闭后被迫中年转职来 ChibiMate 兼差赚钱，耳机的 OvOy 标志早已绝版；平常沉默寡言喜欢独自站屋顶戴耳机自言自语，但内心古道热肠超爱照顾人；几乎不飞反而会瞬移；音乐品位从费玉清一路聊到初音千本樱；曾去猫咪咖啡厅被当奥客处理。',
        defaultUserTitle: '老友',
        appearanceFeaturesZh:
          '圆滚滚淡蓝紫羽毛、白肚皮羽毛纹、粉红内耳尖耳羽、深紫青蓝发光OvOy电竞耳机、慵懒死鱼眼、橘色小三角嘴',
        storeTitle: '🦉 限定角色：欧波鹰 (Live2D)',
        storeSubtitle:
          '永久解锁贱贱的毒舌巨蟹大叔猫头鹰！含 17 款丝滑 Live2D 表情、自主瞬移与丰富日常隐藏彩蛋',
        storeBadge: '限定角色 💎',
      };
    case 'en':
      return {
        name: 'Obo Owl',
        sourceWork: 'Premium Live2D · Snarky Owl',
        personalityTag: 'Cheeky Roaster · Tough-Outside Warm-Inside Cancer Uncle · Ex-OvOy Veteran',
        customPersonality:
          'A chubby periwinkle-blue owl wearing discontinued glowing cyan OvOy gaming headphones with deadpan half-lidded eyes. After his old studio OvOy shut down, this world-weary, razor-sharp sarcastic middle-aged Cancer-zodiac uncle reluctantly took a $2.99 side gig in ChibiMate. Hates forced small talk and prefers muttering on rooftops alone, yet secretly has a super warm protective heart. Rarely flies—teleports instead! Music critic ranging from Fei Yu-ching ballads to Hatsune Miku Senbonzakura. Infamously kicked out of a cat cafe as a difficult customer.',
        defaultUserTitle: 'Pal',
        appearanceFeaturesZh:
          'chubby periwinkle blue owl, white scalloped belly, pink inner ear tufts, dark purple OvOy gaming headphones with glowing cyan LED rim, deadpan half-lidded eyes, small closed orange triangle beak',
        storeTitle: '🦉 Premium Pet: Obo Owl (Live2D)',
        storeSubtitle:
          'Permanently unlock the cheeky deadpan uncle owl! Includes 17 silky Live2D expressions, autonomous teleportation & hidden everyday easter eggs',
        storeBadge: 'Limited 💎',
      };
    case 'ja':
      return {
        name: 'オボフクロウ (Obo)',
        sourceWork: '有料限定・Live2D ツッコミフクロウ',
        personalityTag: '毒舌ツッコミ役・外冷内熱の蟹座おじさん・元OvOy再就職組',
        customPersonality:
          'シアン発光ヘッドホンを着けた丸い青いフクロウ。古巣OvOyの閉鎖後にChibiMateへ再就職した世慣れたツッコミ役の蟹座おじさん。本当は屋上で一人音楽を聴いていたいのに営業させられがちだが、実は面倒見が良く心温かい。飛ぶより瞬間移動しがち。費玉清から初音ミク「千本桜」まで語る音楽通で、猫カフェでクレーマー扱いされた黒歴史あり。',
        defaultUserTitle: '相棒',
        appearanceFeaturesZh: '青い丸いフクロウ、白いお腹、OvOyシアン発光ヘッドホン、ジト目',
        storeTitle: '🦉 限定キャラ：オボフクロウ (Live2D)',
        storeSubtitle:
          '毒舌だけど優しい蟹座おじさんフクロウを永久解放！滑らかなLive2D表情17種・自律瞬間移動・日常隠し小ネタ付き',
        storeBadge: '限定キャラ 💎',
      };
    case 'ko':
      return {
        name: '오보 부엉이 (Obo)',
        sourceWork: '유료 한정 · Live2D 깐족 부엉이',
        personalityTag: '깐족 독설가 · 겉차속따 게자리 아저씨 · 전 OvOy 재취업',
        customPersonality:
          '시안 LED OvOy 게이밍 헤드폰을 쓴 동글동글 파란 부엉이. 예전 회사 OvOy가 문을 닫아 ChibiMate로 이직한 겉차속따 게자리 아저씨. 날기보다 순간이동을 즐기며, 페이위칭부터 하츠네 미쿠 천본앵까지 아우르는 음악 애호가.',
        defaultUserTitle: '친구',
        appearanceFeaturesZh: '동글동글 파란 부엉이, 시안 발광 OvOy 게이밍 헤드폰, 나른한 반눈',
        storeTitle: '🦉 한정 캐릭터: 오보 부엉이 (Live2D)',
        storeSubtitle:
          '깐족대지만 따뜻한 게자리 아저씨 부엉이 영구 해금! 17종 Live2D 표정, 자율 순간이동 & 숨겨진 일상 이스터에그 포함',
        storeBadge: '한정 💎',
      };
    case 'zh-TW':
      return {
        name: '歐波鷹 (Obo)',
        sourceWork: '付費限定 · Live2D 吐槽貓頭鷹',
        personalityTag: '賤賤吐槽役 · 外冷內熱大叔型巨蟹座 · 前 OvOy 再就業',
        customPersonality:
          '外表是戴著印有「OvOy」發光青藍電競耳機的藍毛白肚圓滾滾貓頭鷹，內心是歷練豐富、世故慵懶又愛吐槽的中年大叔型巨蟹座！老東家 OvOy 倒閉收攤後被迫中年轉職跑來 ChibiMate 打工（還常自嘲才 $2.99 就被買斷青春，連耳機都已絕版停產），標準吐槽役（已讀但不回、北七逆、有事嘛、我難過、呵呵呵、討厭啦、搞屁呀、蝦毀），平常沉默寡言最愛站屋頂戴耳機自言自語、討厭被迫營業，實則古道熱腸超愛照顧人。從不認真飛改用「瞬移」；音樂品味從費玉清橫跨到初音《千本櫻》；曾去《貓咪咖啡廳》被店員心甯當奧客處理並留下召喚筱茵的謎之文字。',
        defaultUserTitle: '老友',
        appearanceFeaturesZh:
          '圓滾滾粉藍紫羽毛貓頭鷹、白肚皮小波紋羽毛、粉紅內耳尖耳羽、深紫青藍發光OvOy頭罩式電競耳機、慵懶死魚眼、緊閉橘色小三角喙',
        storeTitle: '🦉 限定付費角色：歐波鷹 (Live2D)',
        storeSubtitle:
          '永久解鎖賤賤的外冷內熱巨蟹大叔貓頭鷹！內建 17 款絲滑 Live2D 表情、自主瞬移與超多融入日常的隱藏吐槽彩蛋',
        storeBadge: '限定角色 💎',
      };
    case 'es':
      return {
        name: 'Búho Obo (Obo)',
        sourceWork: 'Live2D Exclusivo · Búho Sarcástico',
        personalityTag: 'Burlón · Tío Cáncer de corazón cálido · Ex-OvOy',
        customPersonality:
          'A chubby periwinkle-blue owl wearing discontinued glowing cyan OvOy gaming headphones with deadpan half-lidded eyes. Sarcastic middle-aged Cancer uncle who secretly cares deeply. Speaks natural Spanish in chat.',
        defaultUserTitle: 'Amigo',
        appearanceFeaturesZh: 'chubby periwinkle blue owl, OvOy cyan gaming headphones, deadpan eyes',
        storeTitle: '🦉 Mascota Exclusiva: Búho Obo (Live2D)',
        storeSubtitle:
          'Desbloquea permanentemente al búho sarcástico con 17 expresiones Live2D fluidas, teletransporte y sorpresas diarias',
        storeBadge: 'Exclusivo 💎',
      };
    case 'pt':
      return {
        name: 'Coruja Obo (Obo)',
        sourceWork: 'Live2D Exclusivo · Coruja Sarcástica',
        personalityTag: 'Zoeiro · Tio de Câncer coração mole · Ex-OvOy',
        customPersonality:
          'A chubby periwinkle-blue owl wearing discontinued glowing cyan OvOy gaming headphones with deadpan half-lidded eyes. Sarcastic middle-aged Cancer uncle who secretly cares deeply. Speaks natural Brazilian Portuguese in chat.',
        defaultUserTitle: 'Parceiro',
        appearanceFeaturesZh: 'chubby periwinkle blue owl, OvOy cyan gaming headphones, deadpan eyes',
        storeTitle: '🦉 Pet Exclusivo: Coruja Obo (Live2D)',
        storeSubtitle:
          'Desbloqueie permanentemente o tio coruja sarcástico! Inclui 17 expressões Live2D fluidas, teleporte e easter eggs',
        storeBadge: 'Exclusivo 💎',
      };
    case 'fr':
      return {
        name: 'Hibou Obo (Obo)',
        sourceWork: 'Live2D Exclusif · Hibou Sarcastique',
        personalityTag: 'Taquin · Oncle Cancer au grand cœur · Ex-OvOy',
        customPersonality:
          'A chubby periwinkle-blue owl wearing discontinued glowing cyan OvOy gaming headphones with deadpan half-lidded eyes. Sarcastic middle-aged Cancer uncle who secretly cares deeply. Speaks natural French in chat.',
        defaultUserTitle: 'Pote',
        appearanceFeaturesZh: 'chubby periwinkle blue owl, OvOy cyan gaming headphones, deadpan eyes',
        storeTitle: '🦉 Compagnon Exclusif : Hibou Obo (Live2D)',
        storeSubtitle:
          'Débloquez définitivement le hibou sarcastique ! Inclut 17 expressions Live2D fluides, téléportation et clins d’œil',
        storeBadge: 'Exclusif 💎',
      };
    case 'de':
      return {
        name: 'Eule Obo (Obo)',
        sourceWork: 'Live2D Exklusiv · Sarkastische Eule',
        personalityTag: 'Frech · Krebs-Onkel mit warmem Herz · Ex-OvOy',
        customPersonality:
          'A chubby periwinkle-blue owl wearing discontinued glowing cyan OvOy gaming headphones with deadpan half-lidded eyes. Sarcastic middle-aged Cancer uncle who secretly cares deeply. Speaks natural German in chat.',
        defaultUserTitle: 'Kumpel',
        appearanceFeaturesZh: 'chubby periwinkle blue owl, OvOy cyan gaming headphones, deadpan eyes',
        storeTitle: '🦉 Exklusiver Gefährte: Eule Obo (Live2D)',
        storeSubtitle:
          'Schalte den frechen Eulen-Onkel dauerhaft frei! Mit 17 Live2D-Ausdrücken, Teleportation & versteckten Easter Eggs',
        storeBadge: 'Exklusiv 💎',
      };
    case 'vi':
      return {
        name: 'Cú Obo (Obo)',
        sourceWork: 'Live2D Giới Hạn · Cú Khịa Cực Mặn',
        personalityTag: 'Chuyên khịa · Chú Cự Giải ngoài lạnh trong ấm · Cựu OvOy',
        customPersonality:
          'A chubby periwinkle-blue owl wearing discontinued glowing cyan OvOy gaming headphones with deadpan half-lidded eyes. Sarcastic middle-aged Cancer uncle who secretly cares deeply. Speaks natural Vietnamese in chat.',
        defaultUserTitle: 'Bạn thân',
        appearanceFeaturesZh: 'chubby periwinkle blue owl, OvOy cyan gaming headphones, deadpan eyes',
        storeTitle: '🦉 Nhân vật giới hạn: Cú Obo (Live2D)',
        storeSubtitle:
          'Mở khóa vĩnh viễn chú cú hay khịa cực ấm áp! Gồm 17 biểu cảm Live2D mượt mà, dịch chuyển và nhiều easter egg',
        storeBadge: 'Giới hạn 💎',
      };
    case 'th':
      return {
        name: 'นกฮูกโอโบ (Obo)',
        sourceWork: 'Live2D พิเศษ · นกฮูกสายแซว',
        personalityTag: 'ปากแซ่บใจดี · ลุงราศีกรกฎ · อดีตพนักงาน OvOy',
        customPersonality:
          'A chubby periwinkle-blue owl wearing discontinued glowing cyan OvOy gaming headphones with deadpan half-lidded eyes. Sarcastic middle-aged Cancer uncle who secretly cares deeply. Speaks natural Thai in chat.',
        defaultUserTitle: 'เพื่อนซี้',
        appearanceFeaturesZh: 'chubby periwinkle blue owl, OvOy cyan gaming headphones, deadpan eyes',
        storeTitle: '🦉 ตัวละครพิเศษ: นกฮูกโอโบ (Live2D)',
        storeSubtitle:
          'ปลดล็อกถาวรลุงนกฮูกสายแซวใจดี! มาพร้อม 17 สีหน้า Live2D ลื่นไหล วาร์ปได้ และอีสเตอร์เอ็กเพียบ',
        storeBadge: 'ลิมิเต็ด 💎',
      };
    case 'id':
      return {
        name: 'Burung Hantu Obo',
        sourceWork: 'Live2D Eksklusif · Burung Hantu Sarkas',
        personalityTag: 'Tukang sindir · Om Cancer berhati hangat · Mantan OvOy',
        customPersonality:
          'A chubby periwinkle-blue owl wearing discontinued glowing cyan OvOy gaming headphones with deadpan half-lidded eyes. Sarcastic middle-aged Cancer uncle who secretly cares deeply. Speaks natural Indonesian in chat.',
        defaultUserTitle: 'Sobat',
        appearanceFeaturesZh: 'chubby periwinkle blue owl, OvOy cyan gaming headphones, deadpan eyes',
        storeTitle: '🦉 Karakter Eksklusif: Burung Hantu Obo (Live2D)',
        storeSubtitle:
          'Buka permanen om burung hantu sarkas berhati hangat! Termasuk 17 ekspresi Live2D mulus, teleportasi & easter egg',
        storeBadge: 'Terbatas 💎',
      };
    default:
      return {
        name: 'Obo Owl',
        sourceWork: 'Premium Live2D · Snarky Owl',
        personalityTag: 'Cheeky Roaster · Tough-Outside Warm-Inside Cancer Uncle · Ex-OvOy Veteran',
        customPersonality:
          'A chubby periwinkle-blue owl wearing discontinued glowing cyan OvOy gaming headphones with deadpan half-lidded eyes. After his old studio OvOy shut down, this world-weary, razor-sharp sarcastic middle-aged Cancer-zodiac uncle reluctantly took a $2.99 side gig in ChibiMate. Hates forced small talk and prefers muttering on rooftops alone, yet secretly has a super warm protective heart. Rarely flies—teleports instead! Music critic ranging from Fei Yu-ching ballads to Hatsune Miku Senbonzakura. Infamously kicked out of a cat cafe as a difficult customer.',
        defaultUserTitle: 'Pal',
        appearanceFeaturesZh:
          'chubby periwinkle blue owl, white scalloped belly, pink inner ear tufts, dark purple OvOy gaming headphones with glowing cyan LED rim, deadpan half-lidded eyes, small closed orange triangle beak',
        storeTitle: '🦉 Premium Pet: Obo Owl (Live2D)',
        storeSubtitle:
          'Permanently unlock the cheeky deadpan uncle owl! Includes 17 silky Live2D expressions, autonomous teleportation & hidden everyday easter eggs',
        storeBadge: 'Limited 💎',
      };
  }
}

export const DEFAULT_OBO_NAMES = new Set<string>([
  '歐波鷹',
  '歐波鷹 (Obo)',
  '欧波鹰',
  '欧波鹰 (Obo)',
  'Obo Owl',
  'Obo',
  'オボフクロウ (Obo)',
  '오보 부엉이 (Obo)',
]);

export function isDefaultOboName(name?: string | null): boolean {
  if (!name) return false;
  const trimmed = name.trim();
  return DEFAULT_OBO_NAMES.has(trimmed) || /^歐波鷹|^欧波鹰|^obo\s*owl/i.test(trimmed);
}

export function isOboOwlCharacter(char?: Partial<CharacterProfile> | null): boolean {
  if (!char) return false;
  return char.id === OBO_OWL_CHARACTER_ID || char.unlockSku === OBO_OWL_UNLOCK_SKU;
}

export function buildLocalizedOboOwlCharacter(
  lang: LanguageCode = 'zh-TW'
): CharacterProfile {
  const meta = getOboLocalizedMeta(lang);
  const localizedPack = getLocalizedOboVoicePack(lang);
  return {
    id: OBO_OWL_CHARACTER_ID,
    name: meta.name,
    real_character_name: '歐波鷹',
    visual_tags: meta.appearanceFeaturesZh,
    sourceWork: meta.sourceWork,
    personality: 'custom',
    personalityTag: meta.personalityTag,
    customPersonality: meta.customPersonality,
    userTitle: meta.defaultUserTitle,
    defaultUserTitle: meta.defaultUserTitle,
    isPaidCharacter: true,
    unlockSku: OBO_OWL_UNLOCK_SKU,
    hasLive2DRig: true,
    appearanceFeaturesZh: meta.appearanceFeaturesZh,
    visualPrompt:
      'chubby round periwinkle-blue owl wearing dark purple over-ear OvOy gaming headphones with glowing cyan LED rim, deadpan half-lidded eyes, white scalloped belly, pink inner ear tufts, small closed orange triangle beak',
    voicePack: {
      idle: [...localizedPack.idle],
      drag: [...localizedPack.drag],
      drop: [...localizedPack.drop],
      poke: [...localizedPack.poke],
      pet: [...localizedPack.pet],
      study: [...(localizedPack.study || [])],
      studyTap: [...(localizedPack.studyTap || [])],
      studyDrag: [...(localizedPack.studyDrag || [])],
      studyIdle: [...(localizedPack.studyIdle || [])],
      studyComplete: [...(localizedPack.studyComplete || [])],
    },
    voicePackLang: lang,
    avatarDataUrl: OBO_OWL_AVATAR_URL,
    spriteSheet: { ...OBO_OWL_DEFAULT_SPRITES },
    originalImage: OBO_OWL_DEFAULT_SPRITES.idle,
    originalSpriteSheet: { ...OBO_OWL_DEFAULT_SPRITES },
    undoStack: [],
    originalThumbUrl: OBO_OWL_AVATAR_URL,
    hairColor: '#9DB7F7',
    outfitColor: '#3E3462',
    eyeColor: '#22E3FF',
    createdAt: 1700000003000,
  };
}
